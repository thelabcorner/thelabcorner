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
// Union touching/overlapping equal-height mask rectangles within a cohort.
// Coordinates are rounded exactly as in the original path serializer.
function mergeCoverage(parts,num){
 const rows=new Map();
 for(const [x,y] of parts){
  const xx=Number(num(x)),yy=Number(num(y));
  let row=rows.get(yy);if(!row){row=[];rows.set(yy,row);}row.push(xx);
 }
 const columns=new Map();
 for(const [y,row] of rows){
  row.sort((a,b)=>a-b);let start=row[0],end=start+6;
  const emit=()=>{const k=num(start)+" "+num(end);let ys=columns.get(k);if(!ys){ys=[];columns.set(k,ys);}ys.push(y);};
  for(let i=1;i<row.length;i++){const x=row[i];if(x<=end)end=Math.max(end,x+6);else{emit();start=x;end=x+6;}}
  emit();
 }
 const out=[];
 for(const [k,ys] of columns){
  const [x,right]=k.split(" ").map(Number),w=num(right-x);
  ys.sort((a,b)=>a-b);let start=ys[0],end=start+6;
  const emit=()=>out.push("M"+num(x)+" "+num(start)+"h"+w+"v"+num(end-start)+"h-"+w+"z");
  for(let i=1;i<ys.length;i++){const y=ys[i];if(y<=end)end=Math.max(end,y+6);else{emit();start=y;end=y+6;}}
  emit();
 }
 return {d:out.join(""),rectangles:out.length};
}
// Minimum-link piecewise linear approximation on the original sample grid.
// For each start, feasible endpoint slopes are constrained by every earlier
// sample's error interval. This is O(n²), including shortest-path DP.
function compactTrack(forward,num,tolerance=.0015){
 const a=forward.map(x=>Number(num(x))),n=a.length;
 const cost=new Int32Array(n).fill(n+1),parent=new Int32Array(n).fill(-1);cost[0]=1;
 for(let i=0;i<n-1;i++){
  let lo=-Infinity,hi=Infinity;
  for(let j=i+1;j<n;j++){
   const d=j-i,m=(a[j]-a[i])/d;
   if(m>=lo-1e-12&&m<=hi+1e-12&&cost[i]+1<cost[j]){cost[j]=cost[i]+1;parent[j]=i;}
   lo=Math.max(lo,(a[j]-a[i]-tolerance)/d);hi=Math.min(hi,(a[j]-a[i]+tolerance)/d);
   if(lo>hi+1e-12)break;
  }
 }
 const ix=[];for(let j=n-1;j>=0;j=parent[j]){ix.push(j);if(j===0)break;}ix.reverse();
 if(ix[0]!==0)throw Error("keyframe path");
 let maxError=0;
 for(let k=1;k<ix.length;k++){const i=ix[k-1],j=ix[k];for(let t=i;t<=j;t++)maxError=Math.max(maxError,Math.abs(a[t]-(a[i]+(a[j]-a[i])*(t-i)/(j-i))));}
 if(maxError>tolerance+1e-10)throw Error("keyframe error bound");
 const full=[...ix,...ix.slice(0,-1).reverse().map(i=>2*(n-1)-i)];
 const values=full.map(i=>num(a[i<n?i:2*(n-1)-i])).join(";");
 const keyTimes=full.map(i=>String(Number((i/(2*(n-1))).toFixed(9)))).join(";");
 const original=[...a,...a.slice(0,-1).reverse()].map(num).join(";");
 const compact=' values="'+values+'" keyTimes="'+keyTimes+'"';
 const raw=' values="'+original+'"';
 return compact.length<raw.length?{attrs:compact,keys:full.length,maxError}:{attrs:raw,keys:2*n-1,maxError:0};
}
function compilePerformance(still,sites,{sampler=null,hairTile=5,originalClusters=48,quantum=.25,mode="maskpaint",frames=120}={}){
 const maskMode=["maskpaint","runmask","compactmask","coarsemask","clipmask"].includes(mode),merge=maskMode&&mode!=="maskpaint",compact=mode==="compactmask"||mode==="coarsemask"||mode==="clipmask";
 if(mode==="coarsemask")hairTile=6;
 if(!["stroke","paint","maskpaint","runmask","compactmask","coarsemask","clipmask"].includes(mode)||frames!==120||hairTile<1||quantum<=0)throw Error("unsupported performance mode");
 const scene=compile(still,sites,{tile:hairTile,frames,originalTile:1,originalFrames:120,sampler,collectScene:true});
 const cluster=clusterOriginal(scene,originalClusters),groups=new Map(),colorPlane=new Map(),num=x=>String(Number(x.toFixed(4))).replace(/^(-?)0\./,"$1.");
 let sizeError=0,maxSizeError=0,points=0,pathCount=0,shapeCount=0,maskRectangles=0,keyframeCount=0,maxTemporalError=0,minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
 for(const cell of scene.cells){
  if(cell.w!==cell.h)throw Error("non-square authored cell");
  const id=cell.strict?"o"+cluster.clusters.get(cell.id):cell.id;
  let g=groups.get(id);if(!g){g={scales:cell.strict?Array.from(cluster.centroids[cluster.clusters.get(cell.id)]):scene.tracks.get(cell.id).scales,paths:new Map(),strict:cell.strict};groups.set(id,g);}
  const w=Math.max(quantum,Math.round(cell.w/quantum)*quantum),k=mode==="stroke"?cell.f+"|"+w:maskMode?"coverage":cell.f;
  let p=g.paths.get(k);if(!p){p={fill:cell.f,width:w,parts:[]};g.paths.set(k,p);}
  if(mode==="stroke"){
   p.parts.push("M"+num(cell.cx/w)+" "+num(cell.cy/w)+"h0");
   const err=Math.abs(w-cell.w);sizeError+=err;maxSizeError=Math.max(maxSizeError,err);
  }else if(maskMode){
   // The mask has a full lattice-cell footprint; the color plane retains
   // every original rect exactly. At unit scale no cell can be clipped.
   const size=6,xx=cell.cx-size/2,yy=cell.cy-size/2;
   p.parts.push(merge?[xx,yy]:"M"+num(xx)+" "+num(yy)+"h6v6h-6z");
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
  if(maskMode){
   if(g.paths.size!==1)throw Error("coverage cohort");const p=g.paths.values().next().value;
   const geometry=merge?mergeCoverage(p.parts,num):{d:p.parts.join(""),rectangles:p.parts.length};
   const temporal=compact?compactTrack(forward,num):{attrs:' values="'+values+'"',keys:2*frames-1,maxError:0};
   maskRectangles+=geometry.rectangles;keyframeCount+=temporal.keys;maxTemporalError=Math.max(maxTemporalError,temporal.maxError);
   animated.push('<path fill="white" fill-opacity="'+initial+'" d="'+geometry.d+'"><animate attributeName="fill-opacity" calcMode="linear" dur="'+duration+'s" repeatCount="indefinite"'+temporal.attrs+'/></path>');pathCount++;continue;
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
 if(maskMode){
  const face=still.match(/<mask id="v24-outside-face"[^>]*><rect[^>]*\/><path d="([^"]+)" fill="#000000"\/><\/mask>/)?.[1];if(!face)throw Error("face exclusion mask shape changed");
  const alpha=mode==="clipmask",x=num(minX-2),y=num(minY-2),w=num(maxX-minX+4),h=num(maxY-minY+4);
  const inverse=alpha?'<clipPath id="ncm-inverse-face" clipPathUnits="userSpaceOnUse"><path clip-rule="evenodd" d="M'+x+' '+y+'h'+w+'v'+h+'h-'+w+'z'+face+'"/></clipPath>':'';
  const mask='<defs>'+inverse+'<mask id="ncm-motion-coverage" maskUnits="userSpaceOnUse" maskContentUnits="userSpaceOnUse" mask-type="'+(alpha?'alpha':'luminance')+'" x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'"><g shape-rendering="crispEdges"'+(alpha?' clip-path="url(#ncm-inverse-face)"':'')+'>'+animated.join("")+'</g>'+(alpha?'':'<path d="'+face+'" fill="#000000"/>')+'</mask></defs>';
  const color=[...colorPlane].map(([fill,paths])=>'<path fill="'+fill+'" d="'+paths.join("")+'"/>').join("");
  svg=scene.prefix+body.join("")+'</g>'+mask+'<g id="ncm-batched-motion" mask="url(#ncm-motion-coverage)" shape-rendering="crispEdges">'+color+scene.suffix;
  shapeCount=pathCount+colorPlane.size+2;
 }else{
  svg=scene.prefix+body.join("")+'</g><g id="ncm-batched-motion" mask="url(#v24-outside-face)" shape-rendering="crispEdges" '+(mode==="stroke"?'fill="none" stroke-linecap="square" stroke-linejoin="miter"':'')+'>'+animated.join("")+scene.suffix;
 }
 if(points!==8678||groups.size!==animated.length||(svg.match(/<animate attributeName=/g)||[]).length!==groups.size||/<use href="#nt/.test(svg))throw Error("batch invariant");
 const report={mode:sampler?"GPU-sampled performance renderer":"CPU-sampled performance renderer",renderer:mode,sourceCells:scene.sourceCells,originalSites:scene.originalSites,additionalHairSites:scene.additionalHairSites,animatedCells:points,animatedProperties:groups.size,animatedCompoundPaths:pathCount,dynamicSceneElements:shapeCount,individualAnimatedInstances:0,sourceSampleFrames:frames,sampleRateHz:12,interpolation:"continuous linear",loop:"forward and exact time-reversal, no wrap discontinuity",durationSeconds:2*(frames-1)/12,hairTile,originalClusters:cluster.centroids.length,originalScaleMAE:cluster.mae,originalScaleRMSE:cluster.rmse,originalScaleMaxError:cluster.max,widthQuantum:mode==="stroke"?quantum:0,meanWidthErrorSourcePx:sizeError/points,maxWidthErrorSourcePx:maxSizeError,bytes:svg.length,gpuVerified:!!sampler,reference:"assets/profile-shader-reference.svg",animatedMaskPaths:maskMode?pathCount:0,maskRectangles,keyframeCount,maxTemporalError,staticColorPaths:maskMode?colorPlane.size:0,appearance:mode==="stroke"?"quantized square-cap geometry": "source-exact rect geometry; area-equivalent opacity modulation",limits:["Performance hero groups original cell trajectories; it is not frame-exact.","Hair retains spatially shared shader samples; no independent hair texel claim.","Browser frame-time certification is separate from structural counts."]};
 return {svg,report};
}
export {compilePerformance,mergeCoverage,compactTrack};
if(process.argv[1]&&resolve(process.argv[1])===resolve(import.meta.filename)){
 const root=resolve(import.meta.dirname,'..'),still=readFileSync(resolve(root,'assets/profile-still.svg'),'utf8'),sites=JSON.parse(readFileSync(resolve(root,'tools/ncm-authored-sites.json'),'utf8'));
 const r=compilePerformance(still,sites,{mode:process.argv.includes('--stroke')?'stroke':process.argv.includes('--paint')?'paint':'maskpaint'});const dest=process.argv.find(x=>x.startsWith('--output='))?.slice(9)||'assets/profile.svg';writeFileSync(resolve(root,dest),r.svg);if(dest==='assets/profile.svg')writeFileSync(resolve(root,'assets/shader-provenance.json'),JSON.stringify(r.report,null,2)+'\n');console.log(JSON.stringify(r.report,null,2));
}
