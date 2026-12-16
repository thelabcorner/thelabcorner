// Canonical hypercube, true 4D double rotation, fixed oblique camera.
import {writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
const TAU=2*Math.PI,W=160,H=140,period=7200,tolerance=.19;
const vertices=Array.from({length:16},(_,i)=>Array.from({length:4},(_,j)=>(i&(1<<j))?1:-1));
const edges=vertices.flatMap((_,i)=>[0,1,2,3].filter(j=>!(i&(1<<j))).map(j=>[i,i|(1<<j),j]));
const groups=[edges.filter(e=>e[2]===3),edges.filter(e=>e[2]!==3&&(e[0]&8)===0),edges.filter(e=>e[2]!==3&&(e[0]&8)!==0)];
function rotate(v,i,j,a){const c=Math.cos(a),s=Math.sin(a),x=v[i],y=v[j];v[i]=c*x-s*y;v[j]=s*x+c*y;}
function project(t){
 const a=TAU*(t%1);
 return vertices.map(v=>{
  const p=v.slice();rotate(p,0,3,a+.30);rotate(p,1,2,2*a+.22);
  const k=4.4/(4.4-p[3]),q=p.slice(0,3).map(x=>x*k);
  rotate(q,0,2,-.55);rotate(q,1,2,.38);
  const d=6.5/(6.5-q[2]);
  return [q[0]*d,-q[1]*d];
 });
}
const dense=Array.from({length:4097},(_,i)=>project(i/4096));
const maxX=Math.max(...dense.flatMap(v=>v.map(p=>Math.abs(p[0])))),maxY=Math.max(...dense.flatMap(v=>v.map(p=>Math.abs(p[1]))));
const scale=Math.min(69/maxX,62/maxY);
const at=t=>project(t).map(([x,y])=>[W/2+x*scale,H/2+y*scale]);
const fmt=v=>String(+v.toFixed(2));
let count=0,observed=Infinity,frames;
for(let n=24;n<=192;n+=8){
 const f=Array.from({length:n+1},(_,i)=>at(i/n));f[n]=f[0];
 let error=0;
 for(let k=0;k<n;k++)for(let j=1;j<16;j++){
  const u=j/16,p=at((k+u)/n);
  for(let i=0;i<16;i++)error=Math.max(error,Math.hypot(p[i][0]-(f[k][i][0]+u*(f[k+1][i][0]-f[k][i][0])),p[i][1]-(f[k][i][1]+u*(f[k+1][i][1]-f[k][i][1]))));
 }
 if(error+Math.SQRT2*.005<=tolerance){count=n+1;observed=error;frames=f;break;}
}
if(!frames)throw Error('geometry budget not reached');
const serialize=(v,e)=>e.map(([i,j])=>'M'+v[i].map(fmt).join(' ')+'L'+v[j].map(fmt).join(' ')).join('');
const style=[{stroke:'#777780',width:'.9'},{stroke:'#a1a1aa',width:'1.15'},{stroke:'#e4e4e7',width:'1.45'}];
const wire=groups.map((e,i)=>{
 const values=frames.map(f=>serialize(f,e));if(values[0]!==values.at(-1))throw Error('seam');
 return '<path id="tesseract-'+i+'" d="'+values[0]+'" fill="none" stroke="'+style[i].stroke+'" stroke-width="'+style[i].width+'" stroke-linecap="round" stroke-linejoin="round"><animate attributeName="d" dur="'+period/1000+'s" repeatCount="indefinite" calcMode="linear" values="'+values.join(';')+'"/></path>';
}).join('');
const payload={schema:2,method:'canonical 4D hypercube; XW and YZ plane rotations; 4D perspective then oblique 3D camera perspective',settings:{width:W,height:H,periodMs:period,tolerancePx:tolerance},geometry:{vertices:vertices.length,edges:edges.length,edgeGroups:groups.map(e=>e.length),keyframes:count,observedSampledResidualPx:observed,exactSerializedSeam:true},wire};
writeFileSync(resolve(import.meta.dirname,'phasor-motif-data.json'),JSON.stringify(payload,null,2)+'\n');
console.log(JSON.stringify(payload.geometry));
