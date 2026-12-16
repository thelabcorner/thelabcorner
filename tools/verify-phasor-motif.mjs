import fs from 'node:fs';
import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {PNG} from 'pngjs';
import assert from 'node:assert/strict';
fs.mkdirSync('.preview',{recursive:true});
const variants=['phasor','phasor-mobile','phasor-still'];
const assets=Object.fromEntries(variants.map(n=>[n,fs.readFileSync('assets/projects/'+n+'.svg')]));
const payload=JSON.parse(fs.readFileSync('tools/phasor-motif-data.json','utf8'));
assert.equal(payload.geometry.vertices,16);assert.equal(payload.geometry.edges,32);
const server=createServer((q,r)=>{
 const n=q.url.slice(1);
 if(assets[n]){r.setHeader('Content-Type','image/svg+xml');return r.end(assets[n]);}
 r.setHeader('Content-Type','text/html');r.end('<body style="margin:0;background:#0d1117"><img src="'+n.replace('preview/','/')+'" style="display:block;width:100%;height:auto"></body>');
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url='http://127.0.0.1:'+server.address().port,b=await chromium.launch({headless:true});
function diff(a,b){const x=PNG.sync.read(a),y=PNG.sync.read(b);let n=0;for(let i=0;i<x.data.length;i+=4)if(Math.max(Math.abs(x.data[i]-y.data[i]),Math.abs(x.data[i+1]-y.data[i+1]),Math.abs(x.data[i+2]-y.data[i+2]))>2)n++;return n;}
try{
 for(const n of variants){
  const w=n==='phasor-mobile'?360:540,h=n==='phasor-mobile'?242:200;
  const p=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:1});
  try{
   await p.goto(url+'/preview/'+n);await p.locator('img').evaluate(i=>i.decode());
   const a=await p.screenshot({path:'.preview/'+n+'-a.png'});await p.waitForTimeout(950);const c=await p.screenshot({path:'.preview/'+n+'-b.png'});
   const changed=diff(a,c);if(n==='phasor')assert.ok(changed>100);else assert.equal(changed,0);
   await p.setContent(assets[n].toString());
   const detail=await p.evaluate(()=>{
    const s=document.querySelector('svg'),art=s.querySelector('#art'),paths=[...art.querySelectorAll('path')];s.pauseAnimations();
    const values=paths.map(p=>p.querySelector('animate')?.getAttribute('values')?.split(';'));
    const samples=[];
    for(let i=0;i<=72;i++){
     s.setCurrentTime(i/10);
     const box=art.getBBox(),q=paths[0].getPointAtLength(0);
     samples.push({box:[box.x,box.y,box.width,box.height],point:[q.x,q.y]});
    }
    return {samples,pathCount:paths.length,animations:art.querySelectorAll('animate').length,seams:values.map(v=>!v||v[0]===v.at(-1)),frames:values.map(v=>v?.length||0),other:art.querySelectorAll('text,rect,circle,image,script').length};
   });
   assert.equal(detail.pathCount,3);assert.equal(detail.other,0);assert.ok(detail.seams.every(Boolean));
   if(n==='phasor'){
    assert.equal(detail.animations,3);assert.ok(detail.frames.every(f=>f===payload.geometry.keyframes));
    assert.ok(detail.samples.some(x=>Math.hypot(x.point[0]-detail.samples[0].point[0],x.point[1]-detail.samples[0].point[1])>10));
    assert.ok(Math.hypot(detail.samples.at(-1).point[0]-detail.samples[0].point[0],detail.samples.at(-1).point[1]-detail.samples[0].point[1])<.01);
   }else assert.equal(detail.animations,0);
   for(const x of detail.samples){const [x0,y0,w0,h0]=x.box;assert.ok(x0>=0&&y0>=0&&x0+w0<=160&&y0+h0<=140);}
   console.log(n,JSON.stringify({bytes:assets[n].length,changed,animations:detail.animations,frames:detail.frames,geometrySamples:detail.samples.length}));
  }finally{await p.close();}
 }
}finally{await b.close();await new Promise(r=>server.close(r))}
