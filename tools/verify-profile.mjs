import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {createRequire} from 'node:module';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const require=createRequire(resolve(root,'../SIEVE/package.json'));
const {chromium}=require('playwright-core'),{PNG}=require('pngjs');
const chrome=['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync);
const browser=await chromium.launch({executablePath:chrome,headless:true});
const out=resolve(root,'.preview');mkdirSync(out,{recursive:true});
const html='<!doctype html><html><head><meta charset="utf-8"><style>body{margin:0;padding:24px;background:#0d1117}img{display:block;width:100%;max-width:800px;margin:auto}</style></head><body><picture><source media="(prefers-reduced-motion: reduce)" srcset="../assets/profile-static.svg"><img src="../assets/profile.svg" alt="jackson cummings"></picture></body></html>';
writeFileSync(resolve(out,'index.html'),html);
const url=pathToFileURL(resolve(out,'index.html')).href;
function diff(a,b){const A=PNG.sync.read(a),B=PNG.sync.read(b);let changed=0,mae=0;for(let i=0;i<A.data.length;i+=4){const d=Math.max(...[0,1,2].map(k=>Math.abs(A.data[i+k]-B.data[i+k])));if(d>1)changed++;mae+=d;}return{changedPixels:changed,meanMaxChannelDifference:mae/(A.width*A.height),width:A.width,height:A.height};}
const evidence={};
try{
 for(const [name,width,reducedMotion] of [['desktop',848,'no-preference'],['reduced',848,'reduce'],['mobile',390,'no-preference']]){
  const p=await browser.newPage({viewport:{width,height:500},reducedMotion,deviceScaleFactor:1});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  await p.goto(url);const img=p.locator('img');await img.evaluate(i=>i.decode());const b=await img.boundingBox();
  const first=await img.screenshot({path:resolve(out,name+'-a.png')});await p.waitForTimeout(name==='mobile'?1200:3000);
  const second=await img.screenshot({path:resolve(out,name+'-b.png')});
  evidence[name]={...diff(first,second),bbox:b,errors};
  if(errors.length)throw Error(errors.join('; '));
  if(reducedMotion==='reduce'&&evidence[name].changedPixels!==0)throw Error('Reduced motion is not stable');
  if(reducedMotion==='no-preference'&&evidence[name].changedPixels===0)throw Error('Motion did not render');
  await p.close();
 }
}finally{await browser.close()}
writeFileSync(resolve(out,'verification.json'),JSON.stringify(evidence,null,2));
console.log(JSON.stringify(evidence,null,2));