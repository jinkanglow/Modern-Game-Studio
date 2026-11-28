import {createHash} from 'node:crypto';
const zero='0'.repeat(64);
export function extendHistory(head,record){if(typeof head!=='string'||!/^[a-f0-9]{64}$/.test(head))throw Error('history head');const encoded=JSON.stringify(record);if(encoded===undefined)throw Error('history record');return createHash('sha256').update('gso-history-v1\0').update(Buffer.from(head,'hex')).update(encoded).digest('hex');}
// Bounded recent-history projection; authoritative Journal remains the archive.
export class RecentHistory {
 #limit;#count=0;#head=zero;#recent=[];
 constructor(limit=5000){if(!Number.isSafeInteger(limit)||limit<1||limit>100000)throw Error('history capacity');this.#limit=limit;}
 append(record){const copy=structuredClone(record);const head=extendHistory(this.#head,copy);if(this.#count===Number.MAX_SAFE_INTEGER)throw Error('history count');this.#recent.push(copy);if(this.#recent.length>this.#limit)this.#recent.shift();this.#head=head;this.#count++;}
 snapshot(){return {schema:1,count:this.#count,head:this.#head,recent:structuredClone(this.#recent)};}
}
export function projectHistory(records,limit){const h=new RecentHistory(limit);for(const r of records)h.append(r);return h.snapshot();}
