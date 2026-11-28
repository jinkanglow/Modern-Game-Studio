import {Campaign} from '../templates/web/campaign.mjs';
import {extendHistory,projectHistory} from './history-commitment.mjs';
import {isDeepStrictEqual as equal} from 'node:util';
import {createHash} from 'node:crypto';
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
// Opt-in compact state. Full journal remains authoritative; this is not a journal replacement.
export class CampaignV2 {
 #game; #history; #limit;
 constructor(legacy=new Campaign().snapshot(),limit=64){
  this.#game=Campaign.restore(legacy);this.#history=projectHistory(legacy.history,limit);this.#limit=limit;this.#strip();
 }
 fork(){const c=new CampaignV2();c.#game=this.#game.fork();c.#history=structuredClone(this.#history);c.#limit=this.#limit;return c;}
 #strip(){const s=this.#game.snapshot();s.history=[];this.#game=Campaign.hydrate(s);}
 dispatch(command){const draft=this.#game.fork();draft.dispatch(command);const [record]=draft.takeHistory();if(this.#history.count>=Number.MAX_SAFE_INTEGER)throw Error('history count');const h={schema:1,count:this.#history.count+1,head:extendHistory(this.#history.head,record),recent:[...this.#history.recent,record].slice(-this.#limit)};this.#game=draft;this.#history=h;}
 aiView(){return this.#game.aiView();}
 marker(){return this.#game.marker();}
 snapshot(){const state=this.#game.snapshot();delete state.history;return {schema:2,limit:this.#limit,state,history:structuredClone(this.#history)};}
 // Trusted checkpoint hydration only; caller verifies journal binding.
 static hydrate(snapshot){const {schema,limit,state,history}=snapshot;if(schema!==2||!Number.isSafeInteger(limit)||limit<1||limit>100000||history?.schema!==1||!Number.isSafeInteger(history.count)||history.count<0||!/^[a-f0-9]{64}$/.test(history.head)||!Array.isArray(history.recent)||history.recent.length!==Math.min(limit,history.count))throw Error('v2 checkpoint shape');const c=new CampaignV2();c.#game=Campaign.hydrate({...state,history:[]});c.#history=structuredClone(history);c.#limit=limit;if(!equal(c.snapshot(),snapshot))throw Error('v2 checkpoint state');return c;}
 // Restore only against authoritative legacy replay, not an untrusted self-hashed snapshot.
 static restore(snapshot,legacy){const c=new CampaignV2(legacy,snapshot.limit);if(!equal(c.snapshot(),snapshot))throw Error('migration binding');return c;}
}
export function migrationEnvelope(legacy,limit=64){const state=new CampaignV2(legacy,limit).snapshot();const body={schema:2,legacyDigest:hash(legacy),state};return {body,digest:hash(body)};}
export function verifyMigration(envelope,legacy){if(envelope.body.schema!==2||hash(envelope.body)!==envelope.digest||hash(legacy)!==envelope.body.legacyDigest)throw Error('migration integrity');return CampaignV2.restore(envelope.body.state,legacy);}
