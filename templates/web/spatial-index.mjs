import {queue} from './spatial.mjs';
export class SpatialIndex {
  #cells=new Map(); #items=new Map();
  constructor(size=8){if(!Number.isFinite(size)||size<.01)throw Error('cell size');this.size=size;}
  #keys(x,y,w,h){const a=Math.floor(x/this.size)-1,b=Math.floor(y/this.size)-1,c=Math.floor((x+w)/this.size)+1,d=Math.floor((y+h)/this.size)+1;if(![a,b,c,d].every(Number.isSafeInteger)||(c-a+1)*(d-b+1)>100000)throw Error('cell bounds');const keys=[];for(let j=b;j<=d;j++)for(let i=a;i<=c;i++)keys.push(`${i}:${j}`);return keys;}
  upsert(item){const {id,x,y,r=0,layer}=item;if(!Number.isSafeInteger(id)||![x,y,r,layer].every(Number.isFinite)||r<0)throw Error('entity');const keys=this.#keys(x-r,y-r,(x+r)-(x-r),(y+r)-(y-r)),value=structuredClone({...item,r});this.remove(id);this.#items.set(id,{value,keys});for(const k of keys){if(!this.#cells.has(k))this.#cells.set(k,new Set());this.#cells.get(k).add(id);}}
  remove(id){const old=this.#items.get(id);if(!old)return false;for(const k of old.keys){const bucket=this.#cells.get(k);bucket.delete(id);if(!bucket.size)this.#cells.delete(k);}this.#items.delete(id);return true;}
  query(c){if(![c.x,c.y,c.vw,c.vh].every(Number.isFinite)||c.vw<0||c.vh<0)throw Error('viewport');const ids=new Set();for(const k of this.#keys(c.x,c.y,c.vw,c.vh))for(const id of this.#cells.get(k)??[])ids.add(id);return {candidates:ids.size,items:queue(c,[...ids].map(id=>this.#items.get(id).value)).map(v=>structuredClone(v))};}
  get sizeOfIndex(){return this.#items.size;}
}
