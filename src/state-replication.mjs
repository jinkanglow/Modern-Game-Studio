import {createHash} from 'node:crypto';
import {isDeepStrictEqual as equal} from 'node:util';
export const bytes=x=>Buffer.byteLength(JSON.stringify(x));
export const digest=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
export function delta(base,next){
 const campaign={...next.campaign};const history=campaign.history;delete campaign.history;
 if(!equal(base.campaign.history,history.slice(0,base.campaign.history.length))||!equal(base.receipts,next.receipts.slice(0,base.receipts.length)))throw Error('non append state');
 return {base:base.version,version:next.version,campaign,history:history.slice(base.campaign.history.length),receipts:next.receipts.slice(base.receipts.length),digest:digest(next)};
}
export function applyDelta(base,d){
 if(d.base!==base.version||!Number.isSafeInteger(d.version)||d.version<d.base||d.version>d.base+1||!Array.isArray(d.history)||!Array.isArray(d.receipts)||d.receipts.length!==d.version-d.base)throw Error('delta version');
 const campaign={...d.campaign,history:[...base.campaign.history,...d.history]};
 // Preserve snapshot property order for the JSON digest.
 const ordered=Object.fromEntries(Object.keys(base.campaign).filter(k=>Object.hasOwn(campaign,k)).map(k=>[k,campaign[k]]));for(const k of Object.keys(campaign))if(!Object.hasOwn(ordered,k))ordered[k]=campaign[k];
 const next={version:d.version,campaign:ordered,receipts:[...base.receipts,...d.receipts]};
 if(digest(next)!==d.digest)throw Error('delta digest');return next;
}
