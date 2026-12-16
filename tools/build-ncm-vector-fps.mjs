// All-vector alternatives: remove the animation's coverage-mask pass,
// retain native source-colored paths and use shared CSS alternate playback.
import fs from 'node:fs';
import {resolve} from 'node:path';
import {cssAlternate,cropAndMinify} from './optimize-ncm-encoding.mjs';
function cssGroup(svg,{clip=false,opacity=false}={}){
 const prop=opacity?'opacity':'fill-opacity';
 const re=/<g fill-opacity="([^"]+)"><animate attributeName="fill-opacity" calcMode="linear" dur="([^"]+)" repeatCount="indefinite" values="([^"]+)"\/>/g;
 let tracks=0,constant=0;
 let out=svg.replace(re,(all,initial,dur,raw)=>{
  const a=raw.split(';');if(a.length!==239||a.some((v,i)=>v!==a[238-i]))throw Error('nonmirror track');
  tracks++;const f=a.slice(0,120);
  if(f.every(v=>v===initial)){constant++;return '<g fill-opacity="'+initial+'">';}
  if(opacity&&Number(initial)!==1)throw Error('non-unit initial opacity');
  return '<g class="ncm-group-wave" fill-opacity="'+initial+'" style="animation-timing-function:linear('+f.join(',')+')">';
 });
 if(tracks!==485)throw Error('group tracks '+tracks);
 const style='<style>@keyframes ncm-group-css{from{'+prop+':0}to{'+prop+':1}}@supports(animation-timing-function:linear(0,1)){.ncm-group-wave{animation-name:ncm-group-css;animation-duration:'+(119/12)+'s;animation-iteration-count:infinite;animation-direction:alternate;animation-fill-mode:both}}@media(prefers-reduced-motion:reduce){.ncm-group-wave{animation:none}}</style>';
 out=out.replace('</desc>','</desc>'+style);
 if(clip){
  const face=out.match(/<mask id="v24-outside-face"[^>]*><rect[^>]*\/><path d="([^"]+)" fill="#000000"\/><\/mask>/)?.[1];
  if(!face)throw Error('face mask');
  const def='<defs><clipPath id="ncm-direct-face" clipPathUnits="userSpaceOnUse"><path clip-rule="evenodd" d="M0 0h1254v1254h-1254z'+face+'"/></clipPath></defs>';
  const a=out.indexOf('<g id="ncm-batched-motion"');if(a<0)throw Error('motion root');
  out=out.slice(0,a)+def+out.slice(a).replace('mask="url(#v24-outside-face)"','clip-path="url(#ncm-direct-face)"');
 }
 return {svg:out,report:{tracks,constant,clip,property:prop}};
}
export function compileVectorFps({maskpaint,paint,runmask}){
 const v={directcss:cssGroup(paint),directclip:cssGroup(paint,{clip:true}),directopacity:cssGroup(paint,{opacity:true}),cssrun:cssAlternate(runmask)};
 v.directcrop={svg:cropAndMinify(v.directclip.svg).svg,report:{...v.directclip.report,crop:true}};
 v.cssruncrop={svg:cropAndMinify(v.cssrun.svg).svg,report:{...v.cssrun.report,crop:true}};
 return v;
}
if(process.argv[1]&&resolve(process.argv[1])===resolve(import.meta.filename)){
 const dir=resolve(import.meta.dirname,'../.preview');
 const input=Object.fromEntries(['maskpaint','paint','runmask'].map(n=>[n,fs.readFileSync(resolve(dir,'ncm-'+n+'.svg'),'utf8')]));
 for(const [n,r] of Object.entries(compileVectorFps(input))){
  fs.writeFileSync(resolve(dir,'ncm-'+n+'.svg'),r.svg);fs.writeFileSync(resolve(dir,'ncm-'+n+'.json'),JSON.stringify(r.report,null,2));console.log(n,r.svg.length,r.report);
 }
}
