// Exact-time encoding experiments on the canonical maskpaint output.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
const num=x=>String(Number(x)).replace(/^(-?)0\./,'$1.');
const duration=119/12;
export function cssAlternate(svg,{property='fill-opacity'}={}){
 if(!['opacity','fill-opacity'].includes(property))throw Error('invalid property');
 const re=/<path fill="white" fill-opacity="([^"]+)" d="([^"]+)"><animate attributeName="fill-opacity" calcMode="linear" dur="([^"]+)" repeatCount="indefinite" values="([^"]+)"\/><\/path>/g;
 let tracks=0,constant=0;
 const out=svg.replace(re,(all,initial,d,dur,values)=>{
  const a=values.split(';');if(a.length!==239||Math.abs(parseFloat(dur)-2*duration)>1e-9||a.some((v,i)=>v!==a[238-i]))throw Error('expected symmetric maskpaint');
  const forward=a.slice(0,120);tracks++;
  if(forward.every(v=>v===initial)){constant++;return '<path fill="white" fill-opacity="'+initial+'" d="'+d+'"/>';}
  return '<path class="ncm-css-wave" fill="white" fill-opacity="'+initial+'" d="'+d+'" style="animation-timing-function:linear('+forward.join(',')+')"/>';
 });
 if(tracks!==485)throw Error('unexpected track count '+tracks);
 const style='<style>@keyframes ncm-wave-css{from{'+property+':0}to{'+property+':1}}@supports(animation-timing-function:linear(0,1)){.ncm-css-wave{animation-name:ncm-wave-css;animation-duration:'+duration+'s;animation-iteration-count:infinite;animation-direction:alternate;animation-fill-mode:both}} @media(prefers-reduced-motion:reduce){.ncm-css-wave{animation:none}}</style>';
 const result=out.replace('</desc>','</desc>'+style);
 // The presentation fill-opacity must be unity when animating group opacity.
 // All tracks start at one, so this is valid for the canonical source.
 if(property==='opacity'&&[...svg.matchAll(re)].some(m=>Number(m[1])!==1))throw Error('non-unit initial opacity');
 return {svg:result,report:{tracks,constant,forwardSamples:120,serializedReverseSamples:0,property}};
}
function tagEnd(s,start){
 const first=s.indexOf('>',start);let depth=1;
 const re=/<\/?g\b[^>]*>/g;re.lastIndex=first+1;
 for(let m;(m=re.exec(s));){if(m[0].startsWith('</'))depth--;else if(!m[0].endsWith('/>'))depth++;if(depth===0)return re.lastIndex;}
 throw Error('unterminated group');
}
export function vectorCache(svg,{color=false}={}){
 const transform='<g transform="translate(650 -25) scale(.44) translate(-105 -74)">';
 const t=svg.indexOf(transform);if(t<0)throw Error('source transform');
 const a=svg.indexOf('<g id="v24-cell-reconstructed-portrait"',t),b=tagEnd(svg,a);
 const c=svg.indexOf('<g id="ncm-batched-motion"',b),d=tagEnd(svg,c);
 const e=tagEnd(svg,t)-4;
 const definitions=svg.slice(t+transform.length,a);
 const cache=(fragment,attrs='')=>{
  // The child is itself SVG vector geometry, not a raster image.
  const inner='<svg xmlns="http://www.w3.org/2000/svg" width="1254" height="1254" viewBox="0 0 1254 1254">'+definitions+fragment+'</svg>';
  return '<image x="0" y="0" width="1254" height="1254" '+attrs+' href="data:image/svg+xml;base64,'+Buffer.from(inner).toString('base64')+'"/>';
 };
 const front=svg.slice(d,e);
 // Only reuse defs, not the opaque background, for the foreground and color plane.
 const defsOnly=definitions.replace(/<rect x="0" y="0" width="1254" height="1254" fill="#101010" xmlns="http:\/\/www.w3.org\/2000\/svg"\/>/,'');
 const transparentCache=(fragment,attrs='')=>{
  const inner='<svg xmlns="http://www.w3.org/2000/svg" width="1254" height="1254" viewBox="0 0 1254 1254">'+defsOnly+fragment+'</svg>';
  return '<image x="0" y="0" width="1254" height="1254" '+attrs+' href="data:image/svg+xml;base64,'+Buffer.from(inner).toString('base64')+'"/>';
 };
 const dynamic=svg.slice(c,d);
 const maskedColor=color?transparentCache(dynamic.slice(dynamic.indexOf('>')+1,-4),'mask="url(#ncm-motion-coverage)" shape-rendering="crispEdges"'):dynamic;
 return {svg:svg.slice(0,a)+cache(svg.slice(a,b))+svg.slice(b,c)+maskedColor+transparentCache(front)+svg.slice(e),report:{nestedVectorImages:color?3:2}};
}
export function cropAndMinify(svg){
 const a=svg.indexOf('<g id="v24-cell-reconstructed-portrait"'),b=svg.indexOf('<g id="v27-restored-v13-hoodie"');
 if(a<0||b<a)throw Error('source bounds');
 // Inverse of translate(650,-25) scale(.44) translate(-105,-74),
 // plus a conservative eight-source-pixel guard around the visible clip.
 const x0=105+(645-650)/.44-8,y0=74+25/.44-8,x1=105+(1100-650)/.44+8,y1=74+445/.44+8;
 let removed=0,retained=0;
 const core=svg.slice(a,b).replace(/d="((?:M-?[\d.]+ -?[\d.]+h[\d.]+v[\d.]+h-[\d.]+z)+)"/g,(all,d)=>{
  let out='';
  for(const m of d.matchAll(/M(-?[\d.]+) (-?[\d.]+)h([\d.]+)v([\d.]+)h-([\d.]+)z/g)){
   const [x,y,w,h,back]=m.slice(1,6).map(Number);
   if(w!==back)throw Error('nonrectangular path');
   if(x+w<x0||x>x1||y+h<y0||y>y1){removed++;continue;}
   retained++;out+='M'+num(x)+' '+num(y)+'h'+num(w)+'v'+num(h)+'h-'+num(back)+'z';
  }
  return 'd="'+out+'"';
 });
 return {svg:svg.slice(0,a)+core+svg.slice(b),report:{removed,retained}};
}
export function stripHiddenStill(still){
 const a=still.indexOf('<g id="v24-original-source-geometry"'),b=still.indexOf('<g id="v24-cell-reconstructed-portrait"');
 if(a<0||b<=a)throw Error('source layer boundaries');
 const hidden=still.slice(a,b);
 const clip=hidden.match(/<clipPath id="pa-identity-silhouette-clip"[^>]*>[\s\S]*?<\/clipPath>/)?.[0];
 if(!clip||!/^<g[^>]*display="none"/.test(hidden))throw Error('hidden layer or clip contract');
 const visible=still.slice(0,a)+still.slice(b),ids=new Set([...hidden.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]));
 const refs=[...visible.matchAll(/url\(#([^)]+)\)|(?:href|xlink:href)="#([^"]+)"/g)].map(m=>m[1]||m[2]);
 if(refs.some(id=>ids.has(id)&&id!=='pa-identity-silhouette-clip'))throw Error('hidden referenced geometry');
 return {svg:still.slice(0,a)+'<defs>'+clip+'</defs>'+still.slice(b),report:{hiddenBytes:Buffer.byteLength(hidden)}};
}
if(process.argv[1]&&resolve(process.argv[1])===resolve(import.meta.filename)){
 const root=resolve(import.meta.dirname,'..'),preview=resolve(root,'.preview');mkdirSync(preview,{recursive:true});
 const source=readFileSync(process.argv[2]||resolve(root,'assets/profile.svg'),'utf8');
 const candidates={cssfill:cssAlternate(source),cssopacity:cssAlternate(source,{property:'opacity'}),crop:cropAndMinify(source),vectorcache:vectorCache(source),vectorcachecolor:vectorCache(source,{color:true})};
 candidates.csscrop=cssAlternate(candidates.crop.svg);
 for(const [name,r] of Object.entries(candidates)){
  writeFileSync(resolve(preview,'next-'+name+'.svg'),r.svg);
  console.log(name,Buffer.byteLength(r.svg),r.report);
 }
 try{const still=stripHiddenStill(readFileSync(resolve(root,'assets/profile-still.svg'),'utf8'));writeFileSync(resolve(preview,'next-still.svg'),still.svg);console.log('still',still.svg.length,still.report);}catch(e){console.error('still not generated:',e.message);}
}
