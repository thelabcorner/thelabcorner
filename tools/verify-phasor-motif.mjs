import fs from 'node:fs';
import {chromium} from 'playwright';
import {PNG} from 'pngjs';
import {createServer} from 'node:http';
import assert from 'node:assert/strict';
fs.mkdirSync('.preview',{recursive:true});
const variants=['phasor','phasor-mobile','phasor-still'];
const assets=Object.fromEntries(variants.map(n=>[n,fs.readFileSync('assets/projects/'+n+'.svg')]));
const server=createServer((q,r)=>{const n=q.url.slice(1);if(assets[n]){r.setHeader('Content-Type','image/svg+xml');return r.end(assets[n]);}r.end('<body style="margin:0;background:#0d1117"><img src="'+n.replace('preview/','/')+'" style="display:block;width:100%;height:auto"></body>');});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url='http://127.0.0.1:'+server.address().port;
const b=await chromium.launch({headless:true});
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
   const detail=await p.evaluate(()=>{const s=document.querySelector('svg'),art=s.querySelector('#art');s.pauseAnimations();const wire=s.querySelector('#tesseract'),cursor=s.querySelector('#playhead');const initial=wire.getAttribute('d');const sample=[];for(const t of [0,1.2,2.4,3.6,4.799,4.8]){s.setCurrentTime(t);const box=wire.getBBox();sample.push({t,x:cursor.x.animVal.value,wireBox:[box.x,box.y,box.width,box.height],point:[wire.getPointAtLength(0).x,wire.getPointAtLength(0).y]});}return {sample,initial,artBox:[art.getBBox().x,art.getBBox().y,art.getBBox().width,art.getBBox().height],animations:s.querySelectorAll('animate,animateTransform,animateMotion').length}});
   if(n==='phasor'){assert.equal(detail.animations,2);assert.ok(detail.sample[2].x>detail.sample[0].x+70);assert.ok(detail.sample[4].x>175);assert.ok(detail.sample[5].x<14);assert.ok(detail.sample.some((x,i)=>i&&x.point.some((v,j)=>Math.abs(v-detail.sample[0].point[j])>1)));}else assert.equal(detail.animations,0);
   for(const s of detail.sample){const [x,y,w,h]=s.wireBox;assert.ok(x>=0&&y>=0&&x+w<=110&&y+h<=76);}
   console.log(n,JSON.stringify({bytes:assets[n].length,changed,animations:detail.animations,samples:detail.sample,artBox:detail.artBox}));
  }finally{await p.close();}
 }
}finally{await b.close();await new Promise(r=>server.close(r))}
