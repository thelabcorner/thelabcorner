// Experimental precomputed coverage atlas. Only the motion mask is sampled;
// the source-colored portrait, face, typography and geometry stay vector.
import fs from 'node:fs';
import {resolve} from 'node:path';
import {PNG} from 'pngjs';
const root=resolve(import.meta.dirname,'..');
export function compileAtlas(source,hz=60,{alpha=false}={}){
 if(![24,30,60].includes(hz))throw Error('unsupported cadence');
 const re=/<path fill="white" fill-opacity="[^"]+" d="([^"]+)"><animate attributeName="fill-opacity" calcMode="linear" dur="[^"]+" repeatCount="indefinite" values="([^"]+)"\/><\/path>/g;
 const tracks=[...source.matchAll(re)];
 if(tracks.length!==485)throw Error('expected canonical maskpaint source');
 const x0=138,y0=126,w=165,h=164,pitch=6,grid=new Int16Array(w*h).fill(-1);
 let cells=0,offgrid=0,maxOffset=0;
 const values=tracks.map((m,i)=>{
  const a=m[2].split(';').map(Number);
  if(a.length!==239||a.some((v,j)=>v!==a[238-j]))throw Error('track not symmetric');
  for(const r of m[1].matchAll(/M(-?[\d.]+) (-?[\d.]+)h6v6h-6z/g)){
   const x=+r[1],y=+r[2],gx=Math.round((x-x0)/pitch),gy=Math.round((y-y0)/pitch);
   const offset=Math.max(Math.abs(x-x0-gx*pitch),Math.abs(y-y0-gy*pitch));if(offset>.02)offgrid++;maxOffset=Math.max(maxOffset,offset);
   if(gx<0||gx>=w||gy<0||gy>=h||grid[gy*w+gx]>=0)throw Error('lattice collision');
   grid[gy*w+gx]=i;cells++;
  }return a.slice(0,120);
 });
 if(cells!==8678)throw Error('coverage cell count '+cells);
 const n=Math.round(119*hz/12)+1,cols=Math.ceil(Math.sqrt(n*h/w)),rows=Math.ceil(n/cols);
 const atlas=new PNG({width:cols*w,height:rows*h});
 const samples=new Uint8Array(tracks.length);
 for(let f=0;f<n;f++){
  const t=f*119/(n-1),i=Math.floor(t),mix=t-i;
  for(let k=0;k<values.length;k++)samples[k]=Math.round(255*(values[k][i]+(values[k][Math.min(i+1,119)]-values[k][i])*mix));
  const ox=f%cols*w,oy=Math.floor(f/cols)*h;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const k=grid[y*w+x],v=k<0?0:samples[k],p=((oy+y)*atlas.width+ox+x)*4;
   atlas.data[p]=atlas.data[p+1]=atlas.data[p+2]=v;atlas.data[p+3]=255;
  }
 }
 const png=PNG.sync.write(atlas,{colorType:0,inputColorType:6,inputHasAlpha:true,deflateLevel:9});
 const seq=[...Array(n).keys(),...Array.from({length:n-2},(_,i)=>n-2-i)];
 const vals=seq.map(f=>-(f%cols*w)+' '+(-Math.floor(f/cols)*h)).join(';');
 const dur=238/12;
 const img='<svg x="'+x0+'" y="'+y0+'" width="'+(w*pitch)+'" height="'+(h*pitch)+'" viewBox="0 0 '+w+' '+h+'" overflow="hidden"><image width="'+atlas.width+'" height="'+atlas.height+'" image-rendering="pixelated" href="data:image/png;base64,'+png.toString('base64')+'"><animateTransform attributeName="transform" type="translate" calcMode="discrete" dur="'+dur+'s" repeatCount="indefinite" values="'+vals+'"/></image></svg>';
 const a=source.indexOf('<mask id="ncm-motion-coverage"'),b=source.indexOf('</mask>',a);
 if(a<0||b<a)throw Error('mask bounds');
 const block=source.slice(a,b),start=block.indexOf('<g shape-rendering="crispEdges">'),end=block.indexOf('</g>',start);
 if(start<0||end<start)throw Error('mask group bounds');
 const svg=source.slice(0,a)+block.slice(0,start)+img+block.slice(end+4)+source.slice(b);
 return {svg,report:{hz,actualHz:(n-1)/(119/12),forwardFrames:n,loopFrames:seq.length,atlasWidth:atlas.width,atlasHeight:atlas.height,atlasPngBytes:png.length,svgBytes:Buffer.byteLength(svg),cells,offgrid,maxOffset,animatedTracks:1,vectorArtPreserved:true,coverageMaskRasterized:true}};
}
if(process.argv[1]&&resolve(process.argv[1])===resolve(import.meta.filename)){
 const s=fs.readFileSync(resolve(root,'.preview/ncm-maskpaint.svg'),'utf8');
 for(const hz of [24,30,60]){
  const r=compileAtlas(s,hz);fs.writeFileSync(resolve(root,'.preview/fps-atlas'+hz+'.svg'),r.svg);fs.writeFileSync(resolve(root,'.preview/fps-atlas'+hz+'.json'),JSON.stringify(r.report,null,2));console.log(JSON.stringify(r.report));
 }
}
