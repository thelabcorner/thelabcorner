// Empirical, paired browser-image and controlled seek/render measurements.
// No rAF-only FPS claim: screenshot measurements include browser paint and readback.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {createServer} from 'node:http';
import {performance} from 'node:perf_hooks';
import {chromium} from 'playwright';
import {PNG} from 'pngjs';
const root=resolve(import.meta.dirname,'..'),preview=resolve(root,'.preview');
const baseline=process.argv[2];if(!baseline)throw Error('Usage: node tools/benchmark-ncm.mjs <previous.svg>');
const assets={legacy:readFileSync(baseline),stroke:readFileSync(resolve(root,'assets/profile.svg')),paint:readFileSync(resolve(preview,'ncm-paint.svg')),still:readFileSync(resolve(root,'assets/profile-still.svg'))};
const server=createServer((req,res)=>{
 const u=new URL(req.url,'http://127.0.0.1'),parts=u.pathname.split('/').filter(Boolean),name=parts[1],asset=assets[name];
 if(!asset){res.statusCode=404;return res.end();}
 res.setHeader('Cache-Control','no-store');
 if(parts[0]==='svg'){res.setHeader('Content-Type','image/svg+xml');return res.end(asset);}
 res.setHeader('Content-Type','text/html; charset=utf-8');
 const width=Number(u.searchParams.get('w'))||800;
 const css='<style>html,body{margin:0;background:#0d1117;overflow:hidden}img,svg{display:block;width:'+width+'px;height:auto}</style>';
 if(parts[0]==='inline')return res.end('<!doctype html>'+css+asset.toString('utf8'));
 if(parts[0]==='image')return res.end('<!doctype html>'+css+'<picture><source media="(prefers-reduced-motion: reduce)" srcset="/svg/still"><img src="/svg/'+name+'" alt="profile"></picture>');
 res.statusCode=404;res.end();
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({headless:true});
const round=x=>Number(x.toFixed(3));
const quantile=(a,q)=>{const b=[...a].sort((a,b)=>a-b);return b[Math.min(b.length-1,Math.ceil(q*b.length)-1)];};
const stats=a=>({n:a.length,medianMs:round(quantile(a,.5)),p95Ms:round(quantile(a,.95)),maxMs:round(Math.max(...a)),meanMs:round(a.reduce((x,y)=>x+y,0)/a.length)});
function diff(a,b){
 const x=PNG.sync.read(a),y=PNG.sync.read(b);if(x.width!==y.width||x.height!==y.height)throw Error('Raster dimensions differ');
 let sum=0,changed=0,roiSum=0,roiChanged=0,roiN=0;
 for(let i=0;i<x.data.length;i+=4){const d=Math.max(Math.abs(x.data[i]-y.data[i]),Math.abs(x.data[i+1]-y.data[i+1]),Math.abs(x.data[i+2]-y.data[i+2]));sum+=d;if(d>2)changed++;if((i/4)%x.width>=x.width*645/1100){roiSum+=d;roiN++;if(d>2)roiChanged++;}}
 return {changedPixels:changed,meanMaxChannelError:round(sum/(x.width*x.height)),portraitChangedPixels:roiChanged,portraitMeanMaxChannelError:round(roiSum/roiN),portraitPixelCount:roiN};
}
async function pageFor(width,dpr){return browser.newPage({viewport:{width,height:Math.ceil(width*420/1100)},deviceScaleFactor:dpr,reducedMotion:'no-preference'});}
async function seek(page,t){
 await page.evaluate(t=>{const svg=document.querySelector('svg');svg.setCurrentTime(t);},t);
 return page.screenshot({animations:'allow'});
}
const result={method:'Controlled inline SVG seeks with PNG screenshot capture; image-context motion and rAF responsiveness separately measured. Timings are not pure renderer FPS.',browser:browser.version(),variants:{},geometryChecks:[],imageChecks:[]};
try{
 for(const config of [{width:800,dpr:1},{width:342,dpr:2}]){
  const key=config.width+'@'+config.dpr;
  const names=['legacy','stroke','paint','still'],pages={};
  try{
   for(const name of names){const p=pages[name]=await pageFor(config.width,config.dpr);await p.goto(url+'/inline/'+name+'?w='+config.width);await p.evaluate(()=>{const svg=document.querySelector('svg');svg.pauseAnimations();svg.setCurrentTime(0);});}
   const staticZero=await seek(pages.still,0);
   for(const name of names.filter(x=>x!=='still')){
    const zero=await seek(pages[name],0),motion=diff(zero,await seek(pages[name],2.5)),rest=diff(staticZero,zero);
    if(motion.portraitChangedPixels<25)throw Error(name+' has insufficient visible motion at '+key);
    if(name!=='legacy'&&rest.portraitMeanMaxChannelError>8)throw Error(name+' deviates excessively from source at rest: '+JSON.stringify(rest));
    result.geometryChecks.push({key,name,rest,motion});
   }
   // Interleave variants and reverse ordering on the second round to reduce drift.
   const times=[.32,.73,1.11,1.8,2.4,3.2,4.1,5.1,6.0,7.2,8.1,9.1];
   const timings=Object.fromEntries(names.map(x=>[x,[]]));
   for(let roundIndex=0;roundIndex<2;roundIndex++)for(const t of times)for(const name of (roundIndex?names.slice().reverse():names)){
    const begin=performance.now();await seek(pages[name],t);timings[name].push(performance.now()-begin);
   }
   result.variants[key]=Object.fromEntries(names.map(name=>[name,{bytes:assets[name].length,seekAndCapture:stats(timings[name])}]));
  }finally{await Promise.all(Object.values(pages).map(p=>p.close()));}
  for(const name of ['legacy','stroke','paint']){
   const p=await pageFor(config.width,config.dpr);
   try{
    await p.goto(url+'/image/'+name+'?w='+config.width);const img=p.locator('img');await img.evaluate(e=>e.decode());
    const a=await p.screenshot();await p.waitForTimeout(1300);const b=await p.screenshot();const motion=diff(a,b);
    if(motion.portraitChangedPixels<25)throw Error('Animated image did not update: '+name+' '+key);
    const cadence=await p.evaluate(()=>new Promise(resolve=>{const gaps=[];let start,last;function tick(t){if(start===undefined){start=last=t;}else{gaps.push(t-last);last=t;}if(t-start<2400)requestAnimationFrame(tick);else resolve(gaps);}requestAnimationFrame(tick);}));
    result.variants[key][name].pageRaf=stats(cadence);
    result.imageChecks.push({name,key,motion});
   }finally{await p.close();}
  }
 }
 const reduced=await browser.newPage({viewport:{width:800,height:306},reducedMotion:'reduce'});
 await reduced.goto(url+'/image/stroke?w=800');await reduced.locator('img').evaluate(e=>e.decode());const a=await reduced.screenshot();await reduced.waitForTimeout(1100);const b=await reduced.screenshot();
 if(!a.equals(b))throw Error('Reduced-motion fallback changed');await reduced.close();
 result.reducedMotionVerified=true;
 for(const key of Object.keys(result.variants)){
  const v=result.variants[key];v.stroke.relativeToLegacy={medianRatio:round(v.stroke.seekAndCapture.medianMs/v.legacy.seekAndCapture.medianMs),p95Ratio:round(v.stroke.seekAndCapture.p95Ms/v.legacy.seekAndCapture.p95Ms)};
  v.paint.relativeToLegacy={medianRatio:round(v.paint.seekAndCapture.medianMs/v.legacy.seekAndCapture.medianMs),p95Ratio:round(v.paint.seekAndCapture.p95Ms/v.legacy.seekAndCapture.p95Ms)};
 }
 mkdirSync(preview,{recursive:true});writeFileSync(resolve(preview,'ncm-performance.json'),JSON.stringify(result,null,2)+'\n');
 console.log(JSON.stringify(result,null,2));
}finally{await browser.close();await new Promise(r=>server.close(r));}
