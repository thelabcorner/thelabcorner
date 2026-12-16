// Measure actual Chromium compositor frame delivery; no screenshot calls
// during the trace. Separately sample delivered image content via CDP.
import fs from 'node:fs';
import {resolve} from 'node:path';
import {createServer} from 'node:http';
import {createHash} from 'node:crypto';
import {performance} from 'node:perf_hooks';
import {execFileSync} from 'node:child_process';
import os from 'node:os';
import {chromium} from 'playwright';
import {PNG} from 'pngjs';
const root=resolve(import.meta.dirname,'..'),preview=resolve(root,'.preview');
const options=process.argv.slice(2);
const allConfigs=[[800,1,'hero'],[342,2,'hero'],[1100,1,'profile'],[342,2,'profile'],[800,1,'inlineplay']];
const selected=options.find(x=>x.startsWith('--configs='))?.slice(10).split(',');
const configs=options.includes('--quick')?[allConfigs[0]]:selected?allConfigs.filter(([w,dpr,mode])=>selected.includes(w+'@'+dpr+'-'+mode)):allConfigs;
if(!configs.length)throw Error('No matching configurations');
const out=options.find(x=>x.startsWith('--output='))?.slice(9)||'.preview/fps-results.json';
const names=(options.find(x=>x.startsWith('--variants='))?.slice(11)||'incumbent,csscrop,atlas24,atlas30,atlas60,still').split(',');
const secs=Number(options.find(x=>x.startsWith('--seconds='))?.slice(10)||5);
if(!Number.isFinite(secs)||secs<2||secs>60)throw Error('trace duration must be 2–60 seconds');
const baseline=options.find(x=>x.startsWith('--baseline='))?.slice(11)||'assets/profile.svg';
const assets={incumbent:fs.readFileSync(resolve(root,baseline)),still:fs.readFileSync(resolve(root,'assets/profile-static.svg'))};
if(names.includes('proposed'))assets.proposed=fs.readFileSync(resolve(root,'assets/profile.svg'));
const controls={
 controlcss:Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="1100" height="420"><style>@keyframes a{from{opacity:.1}to{opacity:1}}rect{animation:a 2s infinite alternate linear}</style><rect x="650" y="20" width="400" height="380" fill="white"/></svg>'),
 controlsmil:Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="1100" height="420"><rect x="650" y="20" width="400" height="380" fill="white"><animate attributeName="opacity" values=".1;1;.1" dur="4s" repeatCount="indefinite"/></rect></svg>')
};
for(const n of names)if(controls[n])assets[n]=controls[n];
for(const n of names)if(!assets[n])assets[n]=fs.readFileSync(resolve(preview,n.startsWith('atlas')?'fps-'+n+'.svg':'ncm-'+n+'.svg'));
const readme=fs.readFileSync(resolve(root,'README.md'),'utf8');
const server=createServer((q,r)=>{
 const u=new URL(q.url,'http://localhost'),[kind,name]=u.pathname.slice(1).split('/');
 r.setHeader('Cache-Control','no-store');
 if(kind==='asset'){const s=assets[name];if(!s){r.statusCode=404;return r.end()}r.setHeader('Content-Type','image/svg+xml');return r.end(s);}
 if(kind==='card'){if(!/^[a-z0-9-]+\.svg$/.test(name)||!fs.existsSync(resolve(root,'assets/projects',name))){r.statusCode=404;return r.end()}r.setHeader('Content-Type','image/svg+xml');return r.end(fs.readFileSync(resolve(root,'assets/projects',name)))}
 if(!assets[name]){r.statusCode=404;return r.end()}
 const width=+u.searchParams.get('w')||800;
 r.setHeader('Content-Type','text/html');
 const css='<style>html,body{margin:0;background:#0d1117}body{width:'+width+'px}img,svg{max-width:100%;height:auto;vertical-align:middle}p{margin:0 0 16px}'+(kind==='profile'?'':'img,svg{display:block;width:100%}')+'</style>';
 const hero=(kind==='inline'||kind==='inlineplay')?assets[name].toString():'<img id="hero" src="/asset/'+name+'">';
 const profile=readme.replaceAll('assets/profile.svg','/asset/'+name).replaceAll('assets/profile-static.svg','/asset/still').replaceAll('assets/profile-still.svg','/asset/still').replaceAll('assets/projects/','/card/');
 r.end('<!doctype html>'+css+(kind==='profile'?profile:hero));
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
const channel=options.find(x=>x.startsWith('--channel='))?.slice(10)||(process.platform==='win32'?'chrome':'chromium');
const browser=await chromium.launch({headless:true,...(channel==='chromium'?{}:{channel})});
const result={browser:browser.version(),channel,platform:process.platform,os:os.release(),cpu:os.cpus()[0]?.model,logicalCPUs:os.cpus().length,commit:execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim(),assetHashes:Object.fromEntries(Object.entries(assets).map(([n,a])=>[n,createHash('sha256').update(a).digest('hex')])),traceSeconds:secs,method:'Actual compositor DrawFrame/Display::DrawAndSwap rates in a marked free-running CDP trace; separate screencast delivery and pixel evidence; headless Chrome, not physical scanout.',configs:{}};
const bcdp=await browser.newBrowserCDPSession();try{const i=await bcdp.send('SystemInfo.getInfo');result.gpu={devices:i.gpu.devices,featureStatus:i.gpu.featureStatus};}catch{}
const q=(a,p)=>a.length?[...a].sort((a,b)=>a-b)[Math.ceil(a.length*p)-1]:null;
const round=x=>x===null?null:+x.toFixed(3);
function gaps(times){return times.slice(1).map((t,i)=>(t-times[i])/1000)}
function durStats(a){return {n:a.length,medianMs:round(q(a,.5)),p95Ms:round(q(a,.95)),totalMs:round(a.reduce((s,x)=>s+x,0))}}
function diff(a,b){const x=PNG.sync.read(a),y=PNG.sync.read(b);if(x.width!==y.width||x.height!==y.height)throw Error('dimensions');let sum=0,changed=0,n=0;for(let i=0;i<x.data.length;i+=4){if((i/4)%x.width<x.width*645/1100)continue;const d=Math.max(Math.abs(x.data[i]-y.data[i]),Math.abs(x.data[i+1]-y.data[i+1]),Math.abs(x.data[i+2]-y.data[i+2]));sum+=d;changed+=d>2;n++;}return {roiMAE:sum/n,roiChanged:changed/n};}
async function load(p,n,w,mode){await p.goto(url+'/'+mode+'/'+n+'?w='+w);if(mode==='inline')await p.evaluate(async()=>{const s=document.querySelector('svg');s.pauseAnimations();const a=document.getAnimations();for(const x of a)x.pause();await Promise.all(a.map(x=>x.ready));s.setCurrentTime(0);for(const x of a)x.currentTime=0});else if(mode!=='inlineplay')await p.locator('img').evaluateAll(async a=>{await Promise.all(a.map(i=>i.decode()));});}
async function seek(p,t){await p.evaluate(t=>{document.querySelector('svg').setCurrentTime(t);for(const a of document.getAnimations())a.currentTime=t*1000},t);return p.screenshot();}
async function trace(p,c){
 let complete;const end=new Promise(r=>complete=r);c.once('Tracing.tracingComplete',complete);
 await c.send('Tracing.start',{transferMode:'ReturnAsStream',categories:'cc,viz,gpu,benchmark,blink.user_timing,devtools.timeline,disabled-by-default-devtools.timeline.frame'});
 await p.evaluate(()=>performance.mark('ncm-trace-start'));const start=performance.now();
 await p.waitForTimeout(secs*1000);
 await p.evaluate(()=>performance.mark('ncm-trace-end'));const wall=performance.now()-start;
 await c.send('Tracing.end');const e=await end;let raw='';for(;;){const x=await c.send('IO.read',{handle:e.stream});raw+=x.data;if(x.eof)break;}await c.send('IO.close',{handle:e.stream});
 const events=JSON.parse(raw).traceEvents;
 const begin=events.find(x=>x.name==='ncm-trace-start'),finish=events.find(x=>x.name==='ncm-trace-end');
 if(!begin||!finish||finish.ts<=begin.ts)throw Error('missing or invalid trace markers');
 const from=begin.ts,to=finish.ts,seconds=(to-from)/1e6;
 const a=events.filter(x=>x.ts>=from&&x.ts<to);
 const renderer=a.filter(x=>x.name==='DrawFrame'&&x.ph==='I');
 const trees=new Map();for(const x of renderer){const k=x.pid+':'+x.args?.layerTreeId;trees.set(k,(trees.get(k)||0)+1);}
 const tree=[...trees].sort((a,b)=>b[1]-a[1])[0]?.[0];
 const isTree=x=>x.pid+':'+x.args?.layerTreeId===tree;
 const draws=renderer.filter(isTree).map(x=>x.ts).sort((a,b)=>a-b);
 const begins=a.filter(x=>x.name==='BeginFrame'&&x.ph==='I'&&isTree(x)).map(x=>x.ts).sort((a,b)=>a-b);
 const swaps=a.filter(x=>x.name==='Graphics.Pipeline.DrawAndSwap'&&x.ph==='b').map(x=>x.ts).sort((a,b)=>a-b);
 const counts={};const states=a.filter(x=>x.name==='PipelineReporter'&&x.ph==='b'&&x.args?.frame_reporter);
 for(const x of states){const k=x.args.frame_reporter.state;counts[k]=(counts[k]||0)+1}
 // Do not deduplicate 64-bit trace IDs through JSON Number: precision is insufficient.
 const pd=tree?Number(tree.split(':')[0]):undefined;
 const paint=a.filter(x=>x.name==='Paint'&&x.ph==='X'&&x.pid===pd&&x.args?.data?.nodeName==='#document').map(x=>x.dur/1000);
 const raster=a.filter(x=>x.name==='RasterTask'&&x.ph==='X'&&x.pid===pd).map(x=>x.dur/1000);
 const d=gaps(draws),b=gaps(begins),s=gaps(swaps),expected=q(b,.5)||16.667;
 const late=d.filter(x=>x>1.5*expected).length;
 return {seconds:round(seconds),wallSeconds:round(wall/1000),traceEvents:a.length,rendererTree:tree||null,drawFrames:draws.length,drawFPS:round(draws.length/seconds),drawGap:durStats(d),beginFrames:begins.length,beginFPS:round(begins.length/seconds),beginIntervalMs:round(expected),swapFrames:swaps.length,swapFPS:round(swaps.length/seconds),swapGap:durStats(s),lateDrawGapFraction:d.length?round(late/d.length):null,expectedMissedIntervals:d.reduce((sum,x)=>sum+Math.max(0,Math.round(x/expected)-1),0),pipelineStates:counts,documentPaint:durStats(paint),rasterWork:durStats(raster)};
}
async function stream(p,c){
 let n=0,changes=0,last='',first,lastTs,bytes=0,errors=0;
 const handler=e=>{void c.send('Page.screencastFrameAck',{sessionId:e.sessionId}).catch(()=>errors++);const h=createHash('sha256').update(e.data).digest('hex');if(h!==last){changes++;last=h;}n++;bytes+=e.data.length;const t=e.metadata.timestamp;if(first===undefined)first=t;lastTs=t;};
 c.on('Page.screencastFrame',handler);
 const start=performance.now();await c.send('Page.startScreencast',{format:'jpeg',quality:65,maxWidth:800,maxHeight:900,everyNthFrame:1});
 await p.waitForTimeout(Math.min(secs,4)*1000);await c.send('Page.stopScreencast');const wall=(performance.now()-start)/1000;c.off('Page.screencastFrame',handler);
 return {delivered:n,changedPayloads:changes,wallSeconds:round(wall),deliveredFPS:round(n/wall),changedPayloadFPS:round(changes/wall),timestampSpan:round(lastTs-first||0),encodedBytes:bytes,ackErrors:errors};
}
try{
 for(const [w,dpr,mode] of configs){
  const key=w+'@'+dpr+'-'+mode,rec=result.configs[key]={};
  const p=await browser.newPage({viewport:{width:w,height:mode==='profile'?900:Math.ceil(w*420/1100)},deviceScaleFactor:dpr,reducedMotion:'no-preference'});
  const c=await p.context().newCDPSession(p);
  try{
   let anchors;
   if(mode==='hero'){
    await load(p,'incumbent',w,'inline');anchors=[];for(const t of [0,.73,2.5,5.1,8.9,119/12,13.2,18.7])anchors.push(await seek(p,t));
   }
   for(const n of names){
    const v=rec[n]={bytes:assets[n].length};
    if(mode==='hero'&&n!=='still'&&!controls[n]){
     await load(p,n,w,'inline');const checks=[];let i=0;for(const t of [0,.73,2.5,5.1,8.9,119/12,13.2,18.7])checks.push({t,...diff(anchors[i++],await seek(p,t))});
     v.fidelity={maxMAE:Math.max(...checks.map(x=>x.roiMAE)),maxChanged:Math.max(...checks.map(x=>x.roiChanged)),checks};
    }
    if(options.includes('--fidelity-only')||(options.includes('--skip-failed')&&v.fidelity&&(v.fidelity.maxMAE>1.5||v.fidelity.maxChanged>.15))){console.log(key,n,JSON.stringify({fidelity:v.fidelity&&{maxMAE:v.fidelity.maxMAE,maxChanged:v.fidelity.maxChanged},skippedTrace:true}));fs.writeFileSync(resolve(root,out),JSON.stringify(result,null,2));continue;}
    await load(p,n,w,mode);await p.waitForTimeout(1000);v.trace=await trace(p,c);
    await p.waitForTimeout(250);v.stream=await stream(p,c);
    console.log(key,n,JSON.stringify({fidelity:v.fidelity&&{maxMAE:v.fidelity.maxMAE,maxChanged:v.fidelity.maxChanged},trace:v.trace,stream:v.stream}));
    fs.writeFileSync(resolve(root,out),JSON.stringify(result,null,2));
   }
  }finally{await c.detach();await p.close();}
 }
}finally{await browser.close();await new Promise(r=>server.close(r));}
