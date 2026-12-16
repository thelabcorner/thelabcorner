// Consolidate same-paint static stipple circles into disjoint vector paths.
// Identical-color source-over is commutative; overlapping circles stay in
// different batches so their independent coverage/opacity is preserved.
import fs from 'node:fs';
import {resolve} from 'node:path';
const num=x=>String(Number(x.toFixed(5))).replace(/^(-?)0\./,'$1.');
const re=/<circle cx="(-?[\d.]+)" cy="(-?[\d.]+)" r="([\d.]+)"( fill="#[a-f0-9]{6}"(?: opacity="[\d.]+")?)\/>/g;
function circlePath(x,y,r){return 'M'+num(x-r)+' '+num(y)+'a'+num(r)+' '+num(r)+' 0 1 0 '+num(2*r)+' 0a'+num(r)+' '+num(r)+' 0 1 0 -'+num(2*r)+' 0z';}
function batchCircles(svg,{margin=1.5,minRun=4}={}){
 let cursor=0,previousEnd=-1,run=[],style='',merged=0,paths=0,runs=0,maxRun=0;
 const pieces=[];
 function flush(){
  if(run.length<minRun){for(const m of run)pieces.push(m.raw);run=[];return;}
  // Greedy graph coloring with conservative bounding-box separation. For
  // each color class, query a spatial hash rather than all prior circles.
  const bins=[],cell=16;
  function region(c){return [Math.floor((c.x-c.r-margin)/cell),Math.floor((c.y-c.r-margin)/cell),Math.floor((c.x+c.r+margin)/cell),Math.floor((c.y+c.r+margin)/cell)];}
  for(const c of run){
   const [a,b,d,e]=region(c);let chosen;
   for(const bin of bins){
    let hit=false;
    for(let y=b;y<=e&&!hit;y++)for(let x=a;x<=d&&!hit;x++)for(const p of bin.grid.get(x+','+y)||[]){
     if(Math.abs(c.x-p.x)<c.r+p.r+margin&&Math.abs(c.y-p.y)<c.r+p.r+margin){hit=true;break;}
    }
    if(!hit){chosen=bin;break;}
   }
   if(!chosen){chosen={grid:new Map(),circles:[]};bins.push(chosen);}
   chosen.circles.push(c);
   for(let y=b;y<=e;y++)for(let x=a;x<=d;x++){const k=x+','+y;let l=chosen.grid.get(k);if(!l){l=[];chosen.grid.set(k,l);}l.push(c);}
  }
  if(bins.length>=run.length){for(const m of run)pieces.push(m.raw);run=[];return;}
  runs++;maxRun=Math.max(maxRun,run.length);
  for(const bin of bins){
   if(bin.circles.length===1){pieces.push(bin.circles[0].raw);continue;}
   const d=bin.circles.map(c=>circlePath(c.x,c.y,c.r)).join('');
   pieces.push('<path'+style+' d="'+d+'"/>');merged+=bin.circles.length;paths++;
  }
  run=[];
 }
 for(const m of svg.matchAll(re)){
  if(m.index!==previousEnd||m[4]!==style){flush();pieces.push(svg.slice(cursor,m.index));style=m[4];}
  run.push({x:+m[1],y:+m[2],r:+m[3],raw:m[0]});previousEnd=m.index+m[0].length;cursor=previousEnd;
 }
 flush();pieces.push(svg.slice(cursor));
 const out=pieces.join('');
 return {svg:out,report:{mergedCircles:merged,compoundPaths:paths,reducedElements:merged-paths,runs,maxRun,margin,sourceBytes:Buffer.byteLength(svg),bytes:Buffer.byteLength(out)}};
}
export {batchCircles};
if(process.argv[1]&&resolve(process.argv[1])===resolve(import.meta.filename)){
 const dir=resolve(import.meta.dirname,'../.preview');
 for(const [name,path] of [['batchcircle','../assets/profile.svg'],['batchrun','ncm-cssruncrop.svg'],['batchward','ncm-ward300.svg']]){
  const s=fs.readFileSync(resolve(dir,path),'utf8'),r=batchCircles(s);
  fs.writeFileSync(resolve(dir,'ncm-'+name+'.svg'),r.svg);fs.writeFileSync(resolve(dir,'ncm-'+name+'.json'),JSON.stringify(r.report,null,2));console.log(name,r.report);
 }
}
