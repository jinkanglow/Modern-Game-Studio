// Integer, in-memory resource ledger. Authority belongs to the caller.
const id=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(x);
const qty=x=>Number.isSafeInteger(x)&&x>0;
export class Economy {
 #shared=false; #resources; #accounts; #recipes; #balances=new Map(); #ledger=new Map();
 constructor({resources,accounts,recipes=[]},source){
  if(source instanceof Economy){this.#resources=source.#resources;this.#accounts=source.#accounts;this.#recipes=source.#recipes;this.#balances=source.#balances;this.#ledger=source.#ledger;this.#shared=source.#shared=true;return;}
  const registry=(rows,check)=>{const m=new Map();for(const r of rows){if(!id(r.id)||m.has(r.id)||!check(r))throw Error('registry');m.set(r.id,structuredClone(r));}return m};
  this.#resources=registry(resources,r=>qty(r.cap));this.#accounts=registry(accounts,r=>qty(r.capacity));
  this.#recipes=registry(recipes,r=>Array.isArray(r.inputs)&&r.inputs.length>0&&Array.isArray(r.outputs)&&r.outputs.length>0&&[...r.inputs,...r.outputs].every(x=>this.#resources.has(x.resource)&&qty(x.amount)));
  for(const a of this.#accounts.keys())this.#balances.set(a,new Map());
 }
 fork(){return new Economy({},this);}
 get revision(){return this.#ledger.size;}
 balance(a,r){if(!this.#accounts.has(a)||!this.#resources.has(r))throw Error('unknown account/resource');return this.#balances.get(a).get(r)||0;}
 snapshot(){return {balances:[...this.#balances].map(([a,m])=>[a,[...m].sort()]),ledger:structuredClone([...this.#ledger.values()])};}
 execute(command){
  const {id:tx,kind,account,resource,amount,to,recipe}=command;
  const fields={mint:['id','kind','account','resource','amount'],burn:['id','kind','account','resource','amount'],transfer:['id','kind','account','resource','amount','to'],craft:['id','kind','account','recipe']};
  if(!id(tx)||!Object.hasOwn(fields,kind)||Object.keys(command).sort().join('|')!==fields[kind].sort().join('|')||!this.#accounts.has(account))throw Error('command');
  const normalized=Object.fromEntries(Object.keys(command).sort().map(k=>[k,command[k]]));const signature=JSON.stringify(normalized);
  const prior=this.#ledger.get(tx);if(prior){if(JSON.stringify(prior.command)!==signature)throw Error('transaction conflict');return {status:'RETRY',record:structuredClone(prior)};}
  const legs=[];const leg=(a,r,d)=>{if(!this.#accounts.has(a)||!this.#resources.has(r)||!qty(Math.abs(d)))throw Error('leg');legs.push({account:a,resource:r,delta:d});};
  if(kind==='craft'){const def=this.#recipes.get(recipe);if(!def)throw Error('recipe');for(const x of def.inputs)leg(account,x.resource,-x.amount);for(const x of def.outputs)leg(account,x.resource,x.amount);}
  else {if(!qty(amount))throw Error('amount');leg(account,resource,kind==='mint'?amount:-amount);if(kind==='transfer'){if(to===account)throw Error('self transfer');leg(to,resource,amount);}}
  const draft=new Map([...this.#balances].map(([a,m])=>[a,new Map(m)]));
  for(const {account:a,resource:r,delta:d} of legs){const m=draft.get(a),n=(m.get(r)||0)+d;if(!Number.isSafeInteger(n)||n<0)throw Error('insufficient or overflow');m.set(r,n);}
  for(const [a,m] of draft){let total=0;for(const [r,n] of m){if(n>this.#resources.get(r).cap)throw Error('resource cap');total+=n;}if(!Number.isSafeInteger(total)||total>this.#accounts.get(a).capacity)throw Error('capacity');}
  const record={command:normalized,legs};if(this.#shared){this.#ledger=new Map(this.#ledger);this.#shared=false;}this.#balances=draft;this.#ledger.set(tx,record);return {status:'COMMITTED',record:structuredClone(record)};
 }
}
