import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {compile} from './build-ncm-hero.mjs';
function clusterOriginal(scene,K=48,iterations=9){
 const cells=scene.cells.filter(c=>c.strict),weights=new Map();
 for(const c of cells)weights.set(c.id,(weights.get(c.id)||0)+1);
 const input=[...weights].map(([id,weight])=>({id,weight,v:scene.tracks.get(id).scales}));
 const dim=input[0].v.length,step=2,n=input.length,K2=Math.min(K,n),centroids=[],used=new Set(),minimum=new Float64Array(n).fill(Infinity),assign=new Int32Array(n);
 const distance=(a,b)=>{let d=0;for(let j=0;j<dim;j+=step){const z=a[j]-b[j];d+=z*z;}return d;};
 let seed=input.reduce((best,a,i)=>a.weight>input[best].weight?i:best,0);
 for(let k=0;k<K2;k++){centroids.push(Float64Array.from(input[seed].v));used.add(seed);let max=-1,next=0;
  for(let i=0;i<n;i++){minimum[i]=Math.min(minimum[i],distance(input[i].v,centroids[k]));const score=minimum[i]*Math.sqrt(input[i].weight);if(!used.has(i)&&score>max){max=score;next=i;}}seed=next;
 }
 for(let t=0;t<iterations;t++){
  const sums=Array.from({length:K2},()=>new Float64Array(dim)),mass=new Float64Array(K2);let moved=0;
  for(let i=0;i<n;i++){let best=0,bd=Infinity;for(let j=0;j<K2;j++){const d=distance(input[i].v,centroids[j]);if(d<bd){bd=d;best=j;}}if(t===0||assign[i]!==best)moved++;assign[i]=best;mass[best]+=input[i].weight;for(let j=0;j<dim;j++)sums[best][j]+=input[i].v[j]*input[i].weight;}
  for(let k=0;k<K2;k++)if(mass[k])for(let j=0;j<dim;j++)centroids[k][j]=sums[k][j]/mass[k];
  if(!moved)break;
 }
 const clusters=new Map(input.map((a,i)=>[a.id,assign[i]]));let abs=0,sq=0,den=0,max=0;
 for(let i=0;i<n;i++){const a=input[i],b=centroids[assign[i]];for(let j=0;j<dim;j++){let d=Math.abs(a.v[j]-b[j]);abs+=d*a.weight;sq+=d*d*a.weight;den+=a.weight;max=Math.max(max,d);}}
 return {clusters,centroids,mae:abs/den,rmse:Math.sqrt(sq/den),max};
}
function compilePerformance(still,sites,{sampler=null,hairTile=5,originalClusters=48,quantum=.25,mode="maskpaint",frames=120}={}){
 if(!["stroke","paint","maskpaint"].includes(mode)||frames!==120||hairTile<1||quantum<=0)throw Error("unsupported performance mode");
 const scene=compile(still,sites,{tile:hairTile,frames,originalTile:1,originalFrames:120,sampler,collectScene:true});
 const cluster=clusterOriginal(scene,originalClusters),groups=new Map(),colorPlane=new Map(),num=x=>String(Number(x.toFixed(4))).replace(/^(-?)0\./,"$1.");
 let sizeError=0,maxSizeError=0,points=0,pathCount=0,shapeCount=0,minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
 for(const cell of scene.cells){
  if(cell.w!==cell.h)throw Error("non-square authored cell");
  const id=cell.strict?"o"+cluster.clusters.get(cell.id):cell.id;
  let g=groups.get(id);if(!g){g={scales:cell.strict?Array.from(cluster.centroids[cluster.clusters.get(cell.id)]):scene.tracks.get(cell.id).scales,paths:new Map(),strict:cell.strict};groups.set(id,g);}
  const w=Math.max(quantum,Math.round(cell.w/quantum)*quantum),k=mode==="stroke"?cell.f+"|"+w:mode==="maskpaint"?"coverage":cell.f;
  let p=g.paths.get(k);if(!p){p={fill:cell.f,width:w,parts:[]};g.paths.set(k,p);}
  if(mode==="stroke"){
   p.parts.push("M"+num(cell.cx/w)+" "+num(cell.cy/w)+"h0");
   const err=Math.abs(w-cell.w);sizeError+=err;maxSizeError=Math.max(maxSizeError,err);
  }else if(mode==="maskpaint"){
   // The mask has a full lattice-cell footprint; the color plane retains
   // every original rect exactly. At unit scale no cell can be clipped.
   const size=6,xx=cell.cx-size/2,yy=cell.cy-size/2;
   p.parts.push("M"+num(xx)+" "+num(yy)+"h6v6h-6z");
   let c=colorPlane.get(cell.f);if(!c){c=[];colorPlane.set(cell.f,c);}
   c.push("M"+num(cell.x)+" "+num(cell.y)+"h"+num(cell.w)+"v"+num(cell.h)+"h-"+num(cell.w)+"z");
   minX=Math.min(minX,xx);minY=Math.min(minY,yy);maxX=Math.max(maxX,xx+size);maxY=Math.max(maxY,yy+size);
  }else{
   p.parts.push("M"+num(cell.x)+" "+num(cell.y)+"h"+num(cell.w)+"v"+num(cell.h)+"h-"+num(cell.w)+"z");
  }
  points++;
 }
 const body=[];
 // Static source geometry remains independently cacheable; it no longer shares
 // the invalidation boundary of the animated stroke layer.
 for(const b of scene.static)if(b.paths)body.push('<path fill="'+b.f+'" d="'+b.paths+'"/>');
 const animated=[];
 for(const [id,g] of groups){
  // Ping-pong is the exact time reversal of the sampled nonperiodic field.
  // Endpoint appears once per turn: no discontinuity and no duplicated hold.
  const forward=g.scales.map(v=>mode==="stroke"?v:Math.min(1,v*v));
  const values=[...forward,...forward.slice(0,-1).reverse()].map(num).join(";");
  const duration=2*(frames-1)/12;
  const attr=mode==="stroke"?"stroke-width":"fill-opacity";
  const initial=num(forward[0]);
  const paths=[];
  if(mode==="maskpaint"){
   if(g.paths.size!==1)throw Error("coverage cohort");const p=g.paths.values().next().value;
   animated.push('<path fill="white" fill-opacity="'+initial+'" d="'+p.parts.join("")+'"><animate attributeName="fill-opacity" calcMode="linear" dur="'+duration+'s" repeatCount="indefinite" values="'+values+'"/></path>');pathCount++;continue;
  }
  for(const p of g.paths.values()){
   if(mode==="stroke")paths.push('<path stroke="'+p.fill+'" transform="scale('+num(p.width)+')" d="'+p.parts.join("")+'"/>');
   else paths.push('<path fill="'+p.fill+'" d="'+p.parts.join("")+'"/>');
   pathCount++;
  }
  animated.push('<g '+attr+'="'+initial+'"><animate attributeName="'+attr+'" calcMode="linear" dur="'+duration+'s" repeatCount="indefinite" values="'+values+'"/>'+paths.join("")+'</g>');
 }
 shapeCount=animated.length+pathCount;
 const originalOpen=scene.prefix.lastIndexOf('<g id="v24-cell-reconstructed-portrait"');
 if(originalOpen<0)throw Error("portrait root");
 // Keep source mask on separate siblings. This lets a browser reuse static
 // paths and removes thousands of animated use-element shadow trees.
 let svg;
 if(mode==="maskpaint"){
  const face=still.match(/<mask id="v24-outside-face"[^>]*><rect[^>]*\/><path d="([^"]+)" fill="#000000"\/><\/mask>/)?.[1];if(!face)throw Error("face exclusion mask shape changed");
  const mask='<defs><mask id="ncm-motion-coverage" maskUnits="userSpaceOnUse" maskContentUnits="userSpaceOnUse" mask-type="luminance" x="'+num(minX-2)+'" y="'+num(minY-2)+'" width="'+num(maxX-minX+4)+'" height="'+num(maxY-minY+4)+'"><g shape-rendering="crispEdges">'+animated.join("")+'</g><path d="'+face+'" fill="#000000"/></mask></defs>';
  const color=[...colorPlane].map(([fill,paths])=>'<path fill="'+fill+'" d="'+paths.join("")+'"/>').join("");
  svg=scene.prefix+body.join("")+'</g>'+mask+'<g id="ncm-batched-motion" mask="url(#ncm-motion-coverage)" shape-rendering="crispEdges">'+color+scene.suffix;
  shapeCount=pathCount+colorPlane.size+2;
 }else{
  svg=scene.prefix+body.join("")+'</g><g id="ncm-batched-motion" mask="url(#v24-outside-face)" shape-rendering="crispEdges" '+(mode==="stroke"?'fill="none" stroke-linecap="square" stroke-linejoin="miter"':'')+'>'+animated.join("")+scene.suffix;
 }
 if(points!==8678||groups.size!==animated.length||(svg.match(/<animate attributeName=/g)||[]).length!==groups.size||/<use href="#nt/.test(svg))throw Error("batch invariant");
 const report={mode:sampler?"GPU-sampled performance renderer":"CPU-sampled performance renderer",renderer:mode,sourceCells:scene.sourceCells,originalSites:scene.originalSites,additionalHairSites:scene.additionalHairSites,animatedCells:points,animatedProperties:groups.size,animatedCompoundPaths:pathCount,dynamicSceneElements:shapeCount,individualAnimatedInstances:0,sourceSampleFrames:frames,sampleRateHz:12,interpolation:"continuous linear",loop:"forward and exact time-reversal, no wrap discontinuity",durationSeconds:2*(frames-1)/12,hairTile,originalClusters:cluster.centroids.length,originalScaleMAE:cluster.mae,originalScaleRMSE:cluster.rmse,originalScaleMaxError:cluster.max,widthQuantum:mode==="stroke"?quantum:0,meanWidthErrorSourcePx:sizeError/points,maxWidthErrorSourcePx:maxSizeError,bytes:svg.length,gpuVerified:!!sampler,reference:"assets/profile-shader-reference.svg",animatedMaskPaths:mode==="maskpaint"?pathCount:0,staticColorPaths:mode==="maskpaint"?colorPlane.size:0,appearance:mode==="stroke"?"quantized square-cap geometry": "source-exact rect geometry; area-equivalent opacity modulation",limits:["Performance hero groups original cell trajectories; it is not frame-exact.","Hair retains spatially shared shader samples; no independent hair texel claim.","Browser frame-time certification is separate from structural counts."]};
 return {svg,report};
}
export {compilePerformance};
if(process.argv[1]&&resolve(process.argv[1])===resolve(import.meta.filename)){
 const root=resolve(import.meta.dirname,'..'),still=readFileSync(resolve(root,'assets/profile-still.svg'),'utf8'),sites=JSON.parse(readFileSync(resolve(root,'tools/ncm-authored-sites.json'),'utf8'));
 const r=compilePerformance(still,sites,{mode:process.argv.includes('--stroke')?'stroke':process.argv.includes('--paint')?'paint':'maskpaint'});const dest=process.argv.find(x=>x.startsWith('--output='))?.slice(9)||'assets/profile.svg';writeFileSync(resolve(root,dest),r.svg);if(dest==='assets/profile.svg')writeFileSync(resolve(root,'assets/shader-provenance.json'),JSON.stringify(r.report,null,2)+'\n');console.log(JSON.stringify(r.report,null,2));
}
