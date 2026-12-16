// Index-coded vector coverage: animate a small lookup table rather than
// hundreds of SVG style properties. No raster artwork or scripts in the SVG.
import fs from 'node:fs';
import {resolve} from 'node:path';
const num=x=>String(Number(x.toFixed(4))).replace(/^(-?)0\./,'$1.');
function compileLookup(source,channels=3,{mode='discrete'}={}){
 if(![2,3].includes(channels)||!['discrete','table'].includes(mode))throw Error('lookup configuration');
 const a=source.indexOf('<mask id="ncm-motion-coverage"'),b=source.indexOf('</mask>',a);
 const block=source.slice(a,b),start=block.indexOf('<g shape-rendering="crispEdges">'),end=block.indexOf('</g>',start);
 if(a<0||b<a||start<0||end<start)throw Error('mask bounds');
 const tracks=[...block.slice(start,end).matchAll(/<path fill="white" fill-opacity="[^"]+" d="([^"]+)"><animate attributeName="fill-opacity" calcMode="linear" dur="([^"]+)" repeatCount="indefinite" values="([^"]+)"\/><\/path>/g)].map(m=>({d:m[1],dur:m[2],v:m[3].split(';').map(Number)}));
 if(tracks.length!==485||tracks.some(t=>t.v.length!==239))throw Error('canonical tracks');
 const n=Math.ceil(tracks.length/channels),tables=Array.from({length:channels},()=>[]),paths=[];
 const tableSize=mode==='table'?256:n+1;
 for(let i=0;i<tracks.length;i++){
  const c=Math.floor(i/n),k=i%n+1,t=tracks[i];tables[c][k]=t.v;
  const rgb=[0,0,0];rgb[c]=mode==='table'?k:Math.min(255,Math.floor((k+.5)*256/tableSize));
  const fill='#'+rgb.map(x=>x.toString(16).padStart(2,'0')).join('');
  paths.push('<path fill="'+fill+'" d="'+t.d+'"/>');
 }
 const funcs=['R','G','B'].map((ch,c)=>{
  if(c>=channels)return '<feFunc'+ch+' type="linear" slope="0"/>';
  const frames=Array.from({length:239},(_,f)=>Array.from({length:tableSize},(_,k)=>num(tables[c][k]?.[f]||0)).join(' '));
  return '<feFunc'+ch+' type="'+mode+'" tableValues="'+frames[0]+'"><animate attributeName="tableValues" calcMode="linear" dur="'+tracks[0].dur+'" repeatCount="indefinite" values="'+frames.join(';')+'"/></feFunc'+ch+'>';
 }).join('');
 const dim=block.slice(0,block.indexOf('>')).match(/\bx="([^"]+)" y="([^"]+)" width="([^"]+)" height="([^"]+)"/);if(!dim)throw Error('mask dimensions');
 const filter='<filter id="ncm-coverage-lut" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" color-interpolation-filters="sRGB" x="'+dim[1]+'" y="'+dim[2]+'" width="'+dim[3]+'" height="'+dim[4]+'"><feComponentTransfer>'+funcs+'</feComponentTransfer><feColorMatrix type="matrix" values="1 1 1 0 0 1 1 1 0 0 1 1 1 0 0 0 0 0 1 0"/></filter>';
 const replacement=block.slice(0,start)+filter+'<g shape-rendering="crispEdges" filter="url(#ncm-coverage-lut)">'+paths.join('')+'</g>'+block.slice(end+4);
 const svg=source.slice(0,a)+replacement+source.slice(b);
 return{svg,report:{channels,mode,tracks:tracks.length,animatedProperties:channels,tableSize,bytes:Buffer.byteLength(svg),vector:true}};
}
export {compileLookup};
if(process.argv[1]&&resolve(process.argv[1])===resolve(import.meta.filename)){
 const dir=resolve(import.meta.dirname,'../.preview'),source=fs.readFileSync(resolve(dir,'ncm-maskpaint.svg'),'utf8');
 for(const [name,channels,mode] of [['lut2',2,'discrete'],['lut3',3,'discrete'],['luttable',2,'table']]){
  const r=compileLookup(source,channels,{mode});fs.writeFileSync(resolve(dir,'ncm-'+name+'.svg'),r.svg);fs.writeFileSync(resolve(dir,'ncm-'+name+'.json'),JSON.stringify(r.report,null,2));console.log(name,r.report);
 }
}
