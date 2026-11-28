export const metrics=Object.freeze(['frameMs','simulationMs','renderMs','tiles','entities','effects']);
export class FrameMeter {
 #rows=[]; #capacity;
 constructor(capacity=600){if(!Number.isSafeInteger(capacity)||capacity<1||capacity>100000)throw Error('capacity');this.#capacity=capacity;}
 add(row){if(!row||metrics.some(k=>!Number.isFinite(row[k])||row[k]<0)||metrics.slice(3).some(k=>!Number.isSafeInteger(row[k])))throw Error('sample');this.#rows.push(Object.fromEntries(metrics.map(k=>[k,row[k]])));if(this.#rows.length>this.#capacity)this.#rows.shift();}
 summary(){return {samples:this.#rows.length,metrics:Object.fromEntries(metrics.map(k=>[k,describe(this.#rows.map(r=>r[k]))]))};}
 reset(){this.#rows=[];}
}
export function describe(values){if(!Array.isArray(values)||values.some(v=>!Number.isFinite(v)||v<0))throw Error('values');if(!values.length)return null;const a=[...values].sort((x,y)=>x-y),q=p=>a[Math.ceil(p*a.length)-1];return {p50:q(.5),p95:q(.95),p99:q(.99),max:a.at(-1)};}
export function budgetGate(summary,budget,minSamples=120){if(!Number.isSafeInteger(minSamples)||minSamples<1||!budget||!Object.keys(budget).length)throw Error('budget');const checks=Object.entries(budget).map(([key,limit])=>{const [metric,stat,...rest]=key.split('.');if(rest.length||!metrics.includes(metric)||!['p50','p95','p99','max'].includes(stat)||!Number.isFinite(limit)||limit<0)throw Error('budget field');const value=summary?.metrics?.[metric]?.[stat];return {key,limit,value:value??null,status:!Number.isSafeInteger(summary?.samples)||summary.samples<minSamples||!Number.isFinite(value)||value<0?'BLOCKED':value<=limit?'PASS':'FAIL'};});return {status:checks.some(c=>c.status==='FAIL')?'FAIL':checks.some(c=>c.status==='BLOCKED')?'BLOCKED':'PASS',checks};}
