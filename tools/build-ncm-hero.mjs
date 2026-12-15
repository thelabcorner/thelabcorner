import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
function compile(still,sites,{tile=4,frames=30,originalTile=1,originalFrames=120,sampler=null,collectScene=false}={}){
 const F=Math.fround,clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),fract=x=>F(x-Math.floor(x)),mod=x=>F(x-F(Math.floor(F(x*F(1/289)))*289)),perm=x=>mod(F(F(F(x*34)+1)*x)),mix=(a,b,t)=>F(F(a*F(1-t))+F(b*t)),fade=t=>F(F(F(t*t)*t)*F(F(t*F(F(t*6)-15))+10));
 function noise(x,y){
  const ix=Math.floor(x),iy=Math.floor(y),fx=fract(x),fy=fract(y),p=perm(mod(ix)),q=perm(mod(ix+1)),a=mod(iy),b=mod(iy+1);
  function g(i,j,dx,dy){let h=perm(F(i+j)),gx=F(F(fract(F(h*F(1/41)))*2)-1),gy=F(Math.abs(gx)-.5);gx=F(gx-Math.floor(F(gx+.5)));let n=F(F(1.79284291400159)-F(F(.85373472095314)*F(F(gx*gx)+F(gy*gy))));return F(F(F(gx*n)*dx)+F(F(gy*n)*dy));}
  return F(F(2.3)*mix(mix(g(p,a,fx,fy),g(p,b,fx,F(fy-1)),fade(fx)),mix(g(q,a,F(fx-1),fy),g(q,b,F(fx-1),F(fy-1)),fade(fx)),fade(fy)));
 }
 function fbm(x,y){let a=1,v=0;for(let i=0;i<4;i++){v=F(v+F(a*Math.abs(noise(x,y))));x=F(x*2.75);y=F(y*2.75);a=F(a*F(.30));}return v;}
 function sample(texel,time){const q=texel/4,x=F(F(F(q%175*6/1050)-.5)/F(.78)),y=F(F(F(Math.floor(q/175)*6/1050)-.5)/F(.78)),t=F(F(time)*F(.21)),z=fbm(F(x-t),F(y-t)),p=fbm(F(x+z),F(y+z)),v=clamp(F(F(F(p-.5)+.5)+F(-.045)),0,1),n=F(v*255);return Math.floor(n)+Math.round(fract(n)*255)/255;}
 function polygon(id){const d=still.match(new RegExp('<clipPath id="'+id+'"><path d="([^"]+)"'))?.[1];if(!d)throw Error(id);const ts=d.match(/[MCLZ]|-?\d+(?:\.\d+)?/g);let i=0,x=0,y=0,out=[];const num=()=>+ts[i++];while(i<ts.length){const c=ts[i++];if(c==="M"||c==="L"){x=num();y=num();out.push([x,y]);}else if(c==="C"){const a=[x,y],b=[num(),num()],c=[num(),num()],e=[num(),num()];for(let j=1;j<=96;j++){const t=j/96,k=1-t;out.push([k*k*k*a[0]+3*k*k*t*b[0]+3*k*t*t*c[0]+t*t*t*e[0],k*k*k*a[1]+3*k*k*t*b[1]+3*k*t*t*c[1]+t*t*t*e[1]]);}x=e[0];y=e[1];}else if(c!=="Z")throw Error(c);}return out;}
 const hp=polygon("cut-hair"),fp=polygon("cut-face"),np=polygon("cut-neck"),hood=polygon("cut-hoodie");
 const inside=(p,x,y)=>{let hit=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const [a,b]=p[i],[c,d]=p[j];if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)hit=!hit;}return hit;};
 const key=(x,y,w,h,f)=>[x,y,w,h,f].join("|"),keys=new Map(sites.map(([id,x,y,w,h,f,t])=>[key(x,y,w,h,f),t]));
 const hiddenStart=still.indexOf('<g id="v24-original-source-geometry"'),start=still.indexOf('<g id="v24-cell-reconstructed-portrait"'),open=still.indexOf(">",start)+1,end=still.indexOf('</g><g id="v27-restored-v13-hoodie"',open);
 if(hiddenStart<0||start<0||end<0)throw Error("source boundaries");
 const hidden=still.slice(hiddenStart,start),clip=hidden.match(/<clipPath id="pa-identity-silhouette-clip"[^>]*>[\s\S]*?<\/clipPath>/)?.[0];if(!clip)throw Error("missing source clip");
 const visible=still.slice(0,hiddenStart)+still.slice(start),ids=new Set([...hidden.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1])),refs=new Set([...visible.matchAll(/url\(#([^)]+)\)|(?:href|xlink:href)="#([^"]+)"/g)].map(m=>m[1]||m[2]));
 if([...refs].some(id=>ids.has(id)&&id!=="pa-identity-silhouette-clip"))throw Error("hidden reference");
 const prefix=still.slice(0,hiddenStart)+"<defs>"+clip+"</defs>"+still.slice(start,open),suffix=still.slice(end);
 const sceneTracks=new Map(),sceneCells=[],sceneStatic=[];const fmt=x=>String(Number(x.toFixed(3))).replace(/^(-?)0\./,"$1."),defs=[],buckets=[],tracks=new Map();let total=0,original=0,hair=0,changed=0;
 function track(texel,strict){
  const size=strict?originalTile:tile,q=texel/4,tx=q%175,ty=Math.floor(q/175);
  const t=4*(clamp(Math.floor(ty/size)*size+Math.floor(size/2),0,174)*175+clamp(Math.floor(tx/size)*size+Math.floor(size/2),0,174));
  const k=(strict?"s":"h")+t;if(tracks.has(k))return tracks.get(k);
  const n=strict?originalFrames:frames,values=Array.from({length:n},(_,i)=>sampler?sampler(t,i*10/n):sample(t,i*10/n)),rest=values[0];let prev=1,paint=1;
  const scales=values.map(x=>{const delta=(x-rest)/255;if(!strict)return Math.round(clamp(1-4.5*Math.abs(delta)+.35*Math.max(0,delta),.08,1.14)*50)/50;const s=clamp(1+delta*.145,.955,1.045);if(Math.abs(s-prev)>=.0008){paint=Number(s.toFixed(3));prev=s;}return paint;});
  const id="nt"+defs.length.toString(36),linear=n!==120;
  defs.push('<rect id="'+id+'" x="-.5" y="-.5" width="1" height="1"><animateTransform attributeName="transform" type="scale" calcMode="'+(linear?"linear":"discrete")+'" dur="10s" repeatCount="indefinite" values="'+(linear?[...scales,scales[0]]:scales).map(fmt).join(";")+'"/></rect>');tracks.set(k,id);if(collectScene)sceneTracks.set(id,{strict,scales});return id;
 }
 for(const m of still.slice(open,end).matchAll(/<path fill="(#[a-f0-9]+)" d="([^"]+)"[^>]*\/>/g)){
  const f=m[1],stat=[],use=[];let consumed=0;
  for(const a of m[2].matchAll(/M(-?[\d.]+) (-?[\d.]+)h([\d.]+)v([\d.]+)h-([\d.]+)z/g)){
   consumed+=a[0].length;total++;const x=+a[1],y=+a[2],w=+a[3],h=+a[4],cx=x+w/2,cy=y+h/2,k=key(x,y,w,h,f),strict=keys.has(k),extra=!strict&&inside(hp,cx,cy)&&!inside(fp,cx,cy)&&!inside(np,cx,cy)&&!inside(hood,cx,cy);
   if(!strict&&!extra){stat.push(a[0]);continue;}if(strict)original++;else hair++;
   const t=strict?keys.get(k):4*(clamp(Math.floor((1124-cy)/6),0,174)*175+clamp(Math.floor((cx-105)/6),0,174)),id=track(t,strict);changed++;
   if(collectScene)sceneCells.push({f,x,y,w,h,cx,cy,id,strict});else use.push('<use href="#'+id+'" transform="translate('+fmt(cx)+' '+fmt(cy)+') scale('+fmt(w)+' '+fmt(h)+')"/>');
  }
  if(consumed!==m[2].length)throw Error("unparsed path");
  if(collectScene)sceneStatic.push({f,paths:stat.join("")});else buckets.push('<g fill="'+f+'">'+(stat.length?'<path d="'+stat.join("")+'"/>':"")+use.join("")+'</g>');
 }
 if(total!==18594||original!==1536||hair!==7142||changed!==8678)throw Error(JSON.stringify({total,original,hair,changed}));
 if(collectScene)return {prefix,suffix,tracks:sceneTracks,cells:sceneCells,static:sceneStatic,sourceCells:total,originalSites:original,additionalHairSites:hair};
 const svg=prefix+"<defs>"+defs.join("")+"</defs>"+buckets.join("")+suffix;
 return {svg,report:{mode:sampler?"GPU sampled dense wave field":"CPU reconstruction of original wave GLSL equations; not GPU-certified",sourceCells:total,originalSites:original,additionalHairSites:hair,animatedCells:changed,sharedNativeTracks:defs.length,originalFrames,hairFrames:frames,originalTile,hairTile:tile,originalPlayback:originalFrames===120?"discrete":"interpolated",hairPlayback:frames===120?"discrete":"interpolated",durationSeconds:10,bytes:svg.length,hiddenNonpaintedSourceBytesRemoved:hidden.length}};
}
export {compile};
if(process.argv[1]&&resolve(process.argv[1])===resolve(import.meta.filename)){
 const root=resolve(import.meta.dirname,'..'),still=readFileSync(resolve(root,'assets/profile-still.svg'),'utf8'),sites=JSON.parse(readFileSync(resolve(root,'tools/ncm-authored-sites.json'),'utf8'));
 const r=compile(still,sites,process.argv.includes('--full')?{tile:1,frames:120,originalTile:1,originalFrames:120}:{tile:5,frames:60,originalTile:1,originalFrames:120});
 writeFileSync(resolve(root,'assets/profile.svg'),r.svg);writeFileSync(resolve(root,'assets/shader-provenance.json'),JSON.stringify(r.report,null,2)+'\n');console.log(r.report);
}
