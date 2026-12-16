import fs from 'node:fs';
import {resolve} from 'node:path';
const required=['800@1-hero','342@2-hero','1100@1-profile','342@2-profile'];
function evaluateFpsGate(reports,{configs=required,minFPSRatio=.95,maxGapRatio=1.10,minStreamRatio=.90}={}){
 if(!reports.length)throw Error('missing FPS reports');
 const geometric=a=>Math.exp(a.reduce((s,x)=>s+Math.log(x),0)/a.length);
 const checks=[];
 for(const key of configs){
  const ratios=[];
  for(const report of reports){
   const pair=report.configs?.[key],a=pair?.incumbent,b=pair?.proposed;
   if(!a||!b)throw Error('missing FPS pair '+key);
   if(report.assetHashes?.incumbent===undefined||report.assetHashes?.proposed===undefined)throw Error('missing asset hash');
   if(!a.trace||!b.trace||!a.stream||!b.stream)throw Error('missing frame evidence '+key);
   const nums=[a.trace.drawFPS,b.trace.drawFPS,a.trace.swapFPS,b.trace.swapFPS,a.trace.drawGap?.p95Ms,b.trace.drawGap?.p95Ms,a.stream.changedPayloadFPS,b.stream.changedPayloadFPS];
   if(nums.some(x=>!Number.isFinite(x)||x<=0))throw Error('invalid frame evidence '+key);
   if(a.trace.seconds<2||b.trace.seconds<2||a.trace.drawFrames<10||b.trace.drawFrames<10)throw Error('insufficient observation '+key);
   ratios.push({draw:b.trace.drawFPS/a.trace.drawFPS,swap:b.trace.swapFPS/a.trace.swapFPS,gap:b.trace.drawGap.p95Ms/a.trace.drawGap.p95Ms,stream:b.stream.changedPayloadFPS/a.stream.changedPayloadFPS});
  }
  const aggregate=Object.fromEntries(['draw','swap','gap','stream'].map(k=>[k,geometric(ratios.map(x=>x[k]))]));
  const pass=aggregate.draw>=minFPSRatio&&aggregate.swap>=minFPSRatio&&aggregate.gap<=maxGapRatio&&aggregate.stream>=minStreamRatio;
  checks.push({key,aggregate,ratios,pass});
 }
 const hashes=reports.map(r=>[r.assetHashes.incumbent,r.assetHashes.proposed].join(':'));
 if(new Set(hashes).size!==1)throw Error('mismatched benchmark asset hashes');
 return {pass:checks.every(x=>x.pass),checks,thresholds:{minFPSRatio,maxGapRatio,minStreamRatio},incumbentHash:reports[0].assetHashes.incumbent,proposedHash:reports[0].assetHashes.proposed};
}
export {evaluateFpsGate};
if(process.argv[1]&&resolve(process.argv[1])===resolve(import.meta.filename)){
 const paths=process.argv.slice(2);if(!paths.length)throw Error('Usage: node tools/verify-ncm-fps.mjs <report-a> <report-b>');
 const reports=paths.map(p=>JSON.parse(fs.readFileSync(p,'utf8')));
 const result=evaluateFpsGate(reports);
 fs.writeFileSync('.preview/ncm-fps-gate.json',JSON.stringify({result,reports},null,2)+'\n');
 console.log(JSON.stringify(result,null,2));
 if(!result.pass)process.exitCode=2;
}
