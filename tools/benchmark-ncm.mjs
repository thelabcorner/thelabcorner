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
const candidates=['maskpaint','paint','stroke','runmask','compactmask','coarsemask','clipmask','crop','cssfill','cssopacity','csscrop'];const assets={legacy:readFileSync(baseline),incumbent:readFileSync(resolve(root,'assets/profile.svg')),...Object.fromEntries(candidates.map(n=>[n,readFileSync(resolve(preview,'ncm-'+n+'.svg'))])),still:readFileSync(resolve(root,'assets/profile-still.svg')),slimstill:readFileSync(resolve(root,'assets/profile-static.svg'))};
const server=createServer((req,res)=>{
 const u=new URL(req.url,'http://127.0.0.1'),parts=u.pathname.split('/').filter(Boolean),name=parts[1],asset=assets[name];
 if(!asset){res.statusCode=404;return res.end();}
 res.setHeader('Cache-Control','no-store');
 if(parts[0]==='svg'){res.setHeader('Content-Type','image/svg+xml');return res.end(asset);}
 res.setHeader('Content-Type','text/html; charset=utf-8');
 const width=Number(u.searchParams.get('w'))||800;
 const css='<style>html,body{margin:0;background:#0d1117;overflow:hidden}img,svg{display:block;width:'+width+'px;height:auto}</style>';
 if(parts[0]==='inline')return res.end('<!doctype html>'+css+asset.toString('utf8'));
 if(parts[0]==='image')return res.end('<!doctype html>'+css+'<picture><source media="(prefers-reduced-motion: reduce)" srcset="/svg/slimstill"><img src="/svg/'+name+'" alt="profile"></picture>');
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
 await page.evaluate(t=>{const svg=document.querySelector('svg');svg.setCurrentTime(t);for(const a of document.getAnimations())a.currentTime=t*1000;},t);
 return page.screenshot({animations:'allow'});
}
const result={method:'Single-active-document controlled SVG/CSS seeks with PNG screenshot capture, three balanced-order rounds; image-context motion and rAF responsiveness separately measured. Timings are not pure renderer FPS.',browser:browser.version(),variants:{},geometryChecks:[],imageChecks:[],incumbentFidelity:[],staticChecks:[]};
try{
 for(const config of [{width:800,dpr:1},{width:342,dpr:2}]){
  const key=config.width+'@'+config.dpr;
  const names=['legacy','incumbent',...candidates,'still'];
   const p=await pageFor(config.width,config.dpr);
   const load=async name=>{
    await p.goto(url+'/inline/'+name+'?w='+config.width);
    await p.evaluate(async()=>{
     const svg=document.querySelector('svg');svg.pauseAnimations();
     const a=document.getAnimations();for(const x of a)x.pause();
     await Promise.all(a.map(x=>x.ready));for(const x of a)x.currentTime=0;
     svg.setCurrentTime(0);
    });
   };
   try{
    await load('still');const staticZero=await seek(p,0);
    await load('slimstill');const reduced=await seek(p,0),error=diff(staticZero,reduced);
    // Compare the complete decoded screenshot, not just the thresholded count.
    const pass=PNG.sync.read(staticZero).data.equals(PNG.sync.read(reduced).data);
    result.staticChecks.push({key,sourceBytes:assets.still.length,servedBytes:assets.slimstill.length,error,pass});
    if(!pass)throw Error('Static fallback changed pixels at '+key);
    const phases=[0,.73,2.5,5.1,8.9,119/12,13.2,18.7,238/12];
    await load('incumbent');const anchors=[];
    for(const t of phases)anchors.push(await seek(p,t));
 for(const name of names.filter(x=>x!=='still')){
     await load(name);
     const zero=await seek(p,0),later=await seek(p,2.5),motion=diff(zero,later),rest=diff(staticZero,zero);
     const pass=motion.portraitChangedPixels>=25&&(name==='legacy'||name==='incumbent'||rest.portraitMeanMaxChannelError<=8);
     result.geometryChecks.push({key,name,rest,motion,pass});
     mkdirSync(preview,{recursive:true});writeFileSync(resolve(preview,'ncm-'+name+'-'+key+'-rest.png'),zero);writeFileSync(resolve(preview,'ncm-'+name+'-'+key+'-motion.png'),later);
     if((name==='legacy'||name==='incumbent')&&!pass)throw Error('Invalid baseline motion at '+key+': '+name);
     if(candidates.includes(name))for(let i=0;i<phases.length;i++){
      const t=phases[i],error=diff(anchors[i],await seek(p,t));
      const pass=error.portraitMeanMaxChannelError<=1.5&&error.portraitChangedPixels/error.portraitPixelCount<=.15;
      result.incumbentFidelity.push({key,name,time:t,error,pass});
     }
    }
    // Avoid background-tab throttling, tab-switch overhead and concurrent
    // renderer memory pressure: only one live document during timing.
    // Three balanced-order rounds, with a non-timed warmup after navigation.
    const times=[.41,1.32,2.14,4.31,6.52,8.03,10.23,16.63];
    const timings=Object.fromEntries(names.map(x=>[x,[]]));
    for(let ri=0;ri<3;ri++){
     const order=ri===0?names:ri===1?names.slice().reverse():[...names.slice(Math.floor(names.length/2)),...names.slice(0,Math.floor(names.length/2))];
  for(const name of order){
      await load(name);await seek(p,.11);
      for(const t of times){const begin=performance.now();await seek(p,t);timings[name].push(performance.now()-begin);}
     }
    }
    result.variants[key]=Object.fromEntries(names.map(name=>[name,{bytes:assets[name].length,seekAndCapture:stats(timings[name])}]));
   }finally{await p.close();}
for(const name of ['legacy','incumbent',...candidates]){
   const p=await pageFor(config.width,config.dpr);
   try{
    await p.goto(url+'/image/'+name+'?w='+config.width);const img=p.locator('img');await img.evaluate(e=>e.decode());
    const a=await p.screenshot();await p.waitForTimeout(1300);const b=await p.screenshot();const motion=diff(a,b);
    const pass=motion.portraitChangedPixels>=25;if((name==='legacy'||name==='incumbent')&&!pass)throw Error('Baseline image did not update: '+key+': '+name);
    const cadence=await p.evaluate(()=>new Promise(resolve=>{const gaps=[];let start,last;function tick(t){if(start===undefined){start=last=t;}else{gaps.push(t-last);last=t;}if(t-start<2400)requestAnimationFrame(tick);else resolve(gaps);}requestAnimationFrame(tick);}));
    result.variants[key][name].pageRaf=stats(cadence);
    result.imageChecks.push({name,key,motion,pass});
   }finally{await p.close();}
  }
 }
 const reduced=await browser.newPage({viewport:{width:800,height:306},reducedMotion:'reduce'});
 await reduced.goto(url+'/image/incumbent?w=800');await reduced.locator('img').evaluate(e=>e.decode());const a=await reduced.screenshot();await reduced.waitForTimeout(1100);const b=await reduced.screenshot();
 if(!a.equals(b))throw Error('Reduced-motion fallback changed');await reduced.close();
 result.reducedMotionVerified=true;
 const scores=[];
 for(const name of candidates){
  let logSum=0,incumbentLogSum=0,count=0;
  for(const key of Object.keys(result.variants)){
   const v=result.variants[key],m=v[name].seekAndCapture.medianMs/v.legacy.seekAndCapture.medianMs,p95=v[name].seekAndCapture.p95Ms/v.legacy.seekAndCapture.p95Ms;
   v[name].relativeToLegacy={medianRatio:round(m),p95Ratio:round(p95)};
   logSum+=Math.log(m)*.65+Math.log(p95)*.35;incumbentLogSum+=Math.log(v[name].seekAndCapture.medianMs/v.incumbent.seekAndCapture.medianMs)*.65+Math.log(v[name].seekAndCapture.p95Ms/v.incumbent.seekAndCapture.p95Ms)*.35;count++;
  }
  const valid=result.geometryChecks.filter(x=>x.name===name).every(x=>x.pass)&&result.imageChecks.filter(x=>x.name===name).every(x=>x.pass)&&result.incumbentFidelity.filter(x=>x.name===name).every(x=>x.pass);
  scores.push({name,valid,relativeScore:round(Math.exp(logSum/count)),relativeToIncumbent:round(Math.exp(incumbentLogSum/count))});
 }
 scores.sort((a,b)=>a.relativeScore-b.relativeScore);
 const incumbent={name:'incumbent',valid:true,relativeScore:1,relativeToIncumbent:1};
 const challenger=scores.find(x=>x.valid&&x.relativeToIncumbent<=.95&&Object.values(result.variants).every(v=>v[x.name].seekAndCapture.medianMs<=1.05*v.incumbent.seekAndCapture.medianMs&&v[x.name].seekAndCapture.p95Ms<=1.10*v.incumbent.seekAndCapture.p95Ms));
 const winner=challenger||incumbent;
 result.candidateScores=scores;result.selectedRenderer=winner.name==='incumbent'?JSON.parse(readFileSync(resolve(root,'assets/shader-provenance.json'),'utf8')).renderer:winner.name;result.retainedIncumbent=winner.name==='incumbent';
 mkdirSync(preview,{recursive:true});writeFileSync(resolve(preview,'ncm-performance.json'),JSON.stringify(result,null,2)+'\n');
 console.log(JSON.stringify(result,null,2));
 if(!winner)throw Error('All candidates failed visual fidelity or motion gate');
 // Retain the incumbent if the challenger is not at least 5% faster. The historical baseline is diagnostic only.
 if(winner.name==='incumbent'){
  console.log('Retaining published renderer: no challenger met fidelity and speed gates.');
 }else{
 const selected=winner.name,report=JSON.parse(readFileSync(resolve(preview,'ncm-'+selected+'.json'),'utf8'));
 writeFileSync(resolve(root,'assets/profile.svg'),assets[selected]);
 writeFileSync(resolve(root,'assets/shader-provenance.json'),JSON.stringify({...report,measuredFrameTime:false,measuredSeekCaptureLatency:true,benchmarkFile:'assets/ncm-performance.json',selectedRenderer:selected,relativeSeekCaptureScore:winner.relativeScore,relativeToIncumbent:winner.relativeToIncumbent,rendererSelection:'Incumbent retained unless a quality-qualified challenger improves weighted paired median/p95 seek+capture latency by at least 5% across desktop and mobile.'},null,2)+'\n');
 }
}finally{await browser.close();await new Promise(r=>server.close(r));}
