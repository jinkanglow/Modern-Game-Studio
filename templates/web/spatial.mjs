const finite=(...v)=>v.every(Number.isFinite);
export function camera(w,h,pw,ph,zoom,x,y){if(!finite(w,h,pw,ph,zoom,x,y)||Math.min(w,h,pw,ph,zoom)<=0)throw Error('camera bounds');const scale=Math.min(pw/w,ph/h)*zoom,vw=pw/scale,vh=ph/scale;const axis=(n,size,view)=>view>=size?(size-view)/2:Math.max(0,Math.min(size-view,n-view/2));return {x:axis(x,w,vw),y:axis(y,h,vh),scale,vw,vh};}
export function screen(c,x,y){return {x:(x-c.x)*c.scale,y:(y-c.y)*c.scale};}
export function world(c,x,y){return {x:x/c.scale+c.x,y:y/c.scale+c.y};}
export function visible(c,x,y,r=0){return x+r>=c.x&&y+r>=c.y&&x-r<=c.x+c.vw&&y-r<=c.y+c.vh;}
export function queue(c,items){return items.filter(i=>visible(c,i.x,i.y,i.r)).sort((a,b)=>a.layer-b.layer||a.y-b.y||a.id-b.id);}
export function tiles(c,w,h){const out=[];for(let y=Math.max(0,Math.floor(c.y));y<Math.min(h,Math.ceil(c.y+c.vh));y++)for(let x=Math.max(0,Math.floor(c.x));x<Math.min(w,Math.ceil(c.x+c.vw));x++)out.push(y*w+x);return out;}
