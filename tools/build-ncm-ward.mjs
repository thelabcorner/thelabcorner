// Perceptual, weighted Ward clustering on the exact 120-sample opacity tracks.
// The authored cell geometry is unchanged. Candidate counts are evaluated
// against the published image, never chosen by structural counts alone.
import fs from 'node:fs';
import {resolve} from 'node:path';
const num=x=>String(Number(x.toFixed(4))).replace(/^(-?)0\./,'$1.');
const rectRE=/M(-?[\d.]+) (-?[\d.]+)h([\d.]+)v([\d.]+)h-([\d.]+)z/g;
function key(x,y){return Math.round((x-141)/6)+','+Math.round((y-129)/6)}
function build(source,targets){
 const maskStart=source.indexOf('<mask id="ncm-motion-coverage"'),maskEnd=source.indexOf('</mask>',maskStart);
 const a=source.indexOf('<g shape-rendering="crispEdges">',maskStart),b=source.indexOf('</g>',a);
 if(a<0||b<a||b>maskEnd)throw Error('coverage bounds');
 const motionStart=source.indexOf('<g id="ncm-batched-motion"'),motionEnd=source.indexOf('</g>',motionStart);
 const weights=new Map();
 const x0=105+(645-650)/.44-8,y0=74+25/.44-8,x1=105+(1100-650)/.44+8,y1=74+445/.44+8;
 for(const p of source.slice(motionStart,motionEnd).matchAll(/<path fill="#([a-f0-9]{6})" d="([^"]+)"\/>/g)){
  const luma=parseInt(p[1].slice(0,2),16),contrast=Math.abs(luma-16)/255;
  for(const m of p[2].matchAll(rectRE)){const [x,y,w,h]=m.slice(1,5).map(Number);
   if(x+w<x0||x>x1||y+h<y0||y>y1)continue;
   const k=key(x+w/2,y+h/2);weights.set(k,(weights.get(k)||0)+w*h*contrast*contrast);}
 }
 const nodes=[...source.slice(a,b).matchAll(/<path fill="white" fill-opacity="[^"]+" d="([^"]+)"><animate attributeName="fill-opacity" calcMode="linear" dur="[^"]+" repeatCount="indefinite" values="([^"]+)"\/><\/path>/g)].map(m=>{
  const samples=m[2].split(';').map(Number);if(samples.length!==239||samples.some((v,i)=>v!==samples[238-i]))throw Error('not symmetric');
  let w=0,n=0;for(const r of m[1].matchAll(rectRE)){const [x,y]=r.slice(1,3).map(Number);w+=weights.get(key(x+3,y+3))||0;n++;}
  return{v:Float64Array.from(samples.slice(0,120)),w:Math.max(.00001,w),d:[m[1]],n,active:true};
 });
 if(nodes.length!==485)throw Error('track count '+nodes.length);
 const n=nodes.length,dist=new Float64Array(n*n),totalWeight=nodes.reduce((s,x)=>s+x.w,0);let active=n,loss=0;
 for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){const a=nodes[i],b=nodes[j];let s=0;for(let k=0;k<120;k++){const d=a.v[k]-b.v[k];s+=d*d}dist[i*n+j]=dist[j*n+i]=s*a.w*b.w/(a.w+b.w);}
 const out={};
 function emit(){
  const style='<style>@keyframes ncm-ward-wave{from{fill-opacity:0}to{fill-opacity:1}}@supports(animation-timing-function:linear(0,1)){.ncm-ward{animation-name:ncm-ward-wave;animation-duration:'+(119/12)+'s;animation-iteration-count:infinite;animation-direction:alternate;animation-fill-mode:both}}@media(prefers-reduced-motion:reduce){.ncm-ward{animation:none}}</style>';
  const paths=nodes.filter(x=>x.active).map(x=>{
   const samples=Array.from(x.v,num),d=x.d.join('');
   if(samples.every(v=>v===samples[0]))return '<path fill="white" fill-opacity="'+samples[0]+'" d="'+d+'"/>';
   return '<path class="ncm-ward" fill="white" fill-opacity="'+samples[0]+'" d="'+d+'" style="animation-timing-function:linear('+samples.join(',')+')"/>';
  }).join('');
  const svg=(source.slice(0,a)+'<g shape-rendering="crispEdges">'+paths+source.slice(b)).replace('</desc>','</desc>'+style);
  out['ward'+active]={svg,report:{tracks:active,sourceTracks:n,weightedOpacityRMSE:Math.sqrt(loss/(totalWeight*120)),bytes:Buffer.byteLength(svg),cells:nodes.filter(x=>x.active).reduce((s,x)=>s+x.n,0),method:'perceptual Ward weighted by visible source area and squared luminance contrast'}};
 }
 const wanted=new Set(targets),min=Math.min(...targets);
 while(active>min){
  let bi=-1,bj=-1,best=Infinity;
  for(let i=0;i<n;i++)if(nodes[i].active)for(let j=i+1;j<n;j++)if(nodes[j].active&&dist[i*n+j]<best){best=dist[i*n+j];bi=i;bj=j;}
  if(bi<0)throw Error('merge unavailable');
  const x=nodes[bi],y=nodes[bj],wx=x.w,wy=y.w,w=wx+wy;
  for(let k=0;k<n;k++)if(k!==bi&&k!==bj&&nodes[k].active){
   const wk=nodes[k].w,d=((wx+wk)*dist[bi*n+k]+(wy+wk)*dist[bj*n+k]-wk*best)/(w+wk);
   dist[bi*n+k]=dist[k*n+bi]=Math.max(0,d);
  }
  for(let k=0;k<120;k++)x.v[k]=(wx*x.v[k]+wy*y.v[k])/w;
  x.w=w;x.d.push(...y.d);x.n+=y.n;y.active=false;active--;loss+=best;
  if(wanted.has(active))emit();
 }
 return out;
}
export {build as compileWard};
if(process.argv[1]&&resolve(process.argv[1])===resolve(import.meta.filename)){
 const dir=resolve(import.meta.dirname,'../.preview'),source=fs.readFileSync(resolve(dir,'ncm-maskpaint.svg'),'utf8');
 for(const [n,r] of Object.entries(build(source,[400,350,300,250]))){fs.writeFileSync(resolve(dir,'ncm-'+n+'.svg'),r.svg);fs.writeFileSync(resolve(dir,'ncm-'+n+'.json'),JSON.stringify(r.report,null,2));console.log(n,r.report);}
}
