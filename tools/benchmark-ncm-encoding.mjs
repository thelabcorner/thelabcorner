import {readFileSync,writeFileSync} from 'node:fs';
import {createServer} from 'node:http';
import {performance} from 'node:perf_hooks';
import {chromium} from 'playwright';
import {PNG} from 'pngjs';
const names=['incumbent','cssfill','cssopacity','crop','csscrop','vectorcache','vectorcachecolor'];
const assets=Object.fromEntries(names.map(n=>[n,readFileSync(n==='incumbent'?'assets/profile.svg':'.preview/next-'+n+'.svg')]));
assets.still=readFileSync('assets/profile-still.svg');assets.slimstill=readFileSync('.preview/next-still.svg');
const server=createServer((req,res)=>{const u=new URL(req.url,'http://localhost'),[kind,name]=u.pathname.slice(1).split('/');const s=assets[name];if(!s){res.statusCode=404;return res.end()}
res.setHeader('Cache-Control','no-store');
if(kind==='svg'){res.setHeader('Content-Type','image/svg+xml');return res.end(s)}
res.setHeader('Content-Type','text/html');const w=+u.searchParams.get('w')||800;
const css='<style>html,body{margin:0;background:#0d1117;overflow:hidden}svg,img{display:block;width:'+w+'px;height:auto}</style>';
res.end('<!doctype html>'+css+(kind==='inline'?s.toString(): '<img src="/svg/'+name+'">'));});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({headless:true});
const phases=[0,.73,2.5,5.1,8.9,119/12,13.2,18.7,238/12];
function diff(a,b){const x=PNG.sync.read(a),y=PNG.sync.read(b);if(x.width!==y.width||x.height!==y.height)throw Error('dimensions');let sum=0,changed=0,max=0,roi=0,roiChanged=0,roiSum=0;for(let i=0;i<x.data.length;i+=4){const d=Math.max(...[0,1,2].map(j=>Math.abs(x.data[i+j]-y.data[i+j])));sum+=d;max=Math.max(max,d);changed+=d>2;if(i/4%x.width>=x.width*645/1100){roi++;roiSum+=d;roiChanged+=d>2;}}return{mae:sum/(x.width*x.height),changed,max,roiMAE:roiSum/roi,roiChanged:roiChanged/roi};}
function stats(a){const b=[...a].sort((a,b)=>a-b);return{n:a.length,median:b[Math.ceil(b.length*.5)-1],p95:b[Math.ceil(b.length*.95)-1],mean:a.reduce((s,x)=>s+x,0)/a.length}}
async function init(p,name,w,kind='inline'){await p.goto(url+'/'+kind+'/'+name+'?w='+w);if(kind==='inline')return p.evaluate(async()=>{const s=document.querySelector('svg');s.pauseAnimations();const a=document.getAnimations();for(const x of a)x.pause();await Promise.all(a.map(x=>x.ready));for(const x of a)x.currentTime=0;s.setCurrentTime(0);return a.length});await p.locator('img').evaluate(x=>x.decode());}
async function seek(p,t){await p.evaluate(t=>{document.querySelector('svg').setCurrentTime(t);for(const a of document.getAnimations())a.currentTime=t*1000},t);return p.screenshot({animations:'allow'});}
const report={browser:browser.version(),platform:process.platform,configs:{}};
try{for(const [w,dpr] of [[800,1],[342,2],[1100,2]]){
 const key=w+'@'+dpr,rec=report.configs[key]={};const p=await browser.newPage({viewport:{width:w,height:Math.ceil(w*420/1100)},deviceScaleFactor:dpr,reducedMotion:'no-preference'});
 try{
  const ref=[];await init(p,'incumbent',w);for(const t of phases)ref.push(await seek(p,t));
  for(const n of names){
   const cssAnimations=await init(p,n,w),checks=[];for(let i=0;i<phases.length;i++)checks.push({t:phases[i],...diff(ref[i],await seek(p,phases[i]))});
   const maxROI=Math.max(...checks.map(x=>x.roiMAE)),maxChanged=Math.max(...checks.map(x=>x.roiChanged)),worst=Math.max(...checks.map(x=>x.mae));
   rec[n]={bytes:assets[n].length,cssAnimations,maxROI,maxChanged,worst,pass:maxROI<=.25&&maxChanged<=.03,checks};console.log(key,n,JSON.stringify({cssAnimations,maxROI,maxChanged,worst,pass:rec[n].pass}));
  }
  await init(p,'still',w);const orig=await seek(p,0);await init(p,'slimstill',w);const test=await seek(p,0);rec.still={bytes:assets.still.length,slimBytes:assets.slimstill.length,diff:diff(orig,test)};
  if(w!==1100){
   // Single page, sequential candidate runs; interleave with baseline on each round.
   const eligible=names.filter(n=>rec[n].pass),timings=Object.fromEntries(eligible.map(n=>[n,[]]));
   for(let round=0;round<3;round++)for(const n of (round%2?eligible.slice().reverse():eligible)){
    await init(p,n,w);await seek(p,.11);
    for(const t of [.41,1.32,2.14,4.31,6.52,8.03,10.23,16.63]){const start=performance.now();await seek(p,t);timings[n].push(performance.now()-start);}
   }
   for(const n of eligible){rec[n].seekCapture=stats(timings[n]);await init(p,n,w,'image');const a=await p.screenshot();await p.waitForTimeout(1300);const b=await p.screenshot();rec[n].imageMotion=diff(a,b);console.log(key,n,'TIMING',JSON.stringify(rec[n].seekCapture),'IMAGE',rec[n].imageMotion.roiChanged);}
  }
 }finally{await p.close();}
 writeFileSync('.preview/next-results.json',JSON.stringify(report,null,2));
}
}finally{await browser.close();await new Promise(r=>server.close(r))}
