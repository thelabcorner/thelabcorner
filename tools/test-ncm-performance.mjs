import test from 'node:test';
import assert from 'node:assert/strict';
import {mergeCoverage,compactTrack} from './build-ncm-performance.mjs';
const num=x=>String(Number(x.toFixed(4))).replace(/^(-?)0\./,'$1.');
test('rectangular coverage collapses in two dimensions',()=>{
 assert.deepEqual(mergeCoverage([[0,0],[6,0],[0,6],[6,6]],num),{d:'M0 0h12v12h-12z',rectangles:1});
 assert.equal(mergeCoverage([[0,0],[12,0]],num).rectangles,2);
 assert.equal(mergeCoverage([[0,0],[0,0],[3,0]],num).d,'M0 0h9v6h-9z');
});
test('run union preserves coverage across offset and overlapping rows',()=>{
 const cells=[[.5,0],[3.5,0],[.5,6],[3.5,6],[8.5,3],[20,0]];
 const out=mergeCoverage(cells,num).d;
 const rects=[...out.matchAll(/M(-?[\d.]+) (-?[\d.]+)h([\d.]+)v([\d.]+)h-([\d.]+)z/g)].map(m=>m.slice(1,5).map(Number));
 for(let y=-.25;y<13;y+=.5)for(let x=-.25;x<27;x+=.5){
  const source=cells.some(([a,b])=>x>=a&&x<a+6&&y>=b&&y<b+6);
  assert.equal(rects.some(([a,b,w,h])=>x>=a&&x<a+w&&y>=b&&y<b+h),source);
 }
});
function parse(r){
 const values=r.attrs.match(/values="([^"]+)"/)[1].split(';').map(Number);
 const times=r.attrs.match(/keyTimes="([^"]+)"/)?.[1].split(';').map(Number)||values.map((_,i)=>i/(values.length-1));
 return {values,times};
}
test('linear and constant tracks compact, with exact mirrored endpoints',()=>{
 for(const a of [Array(120).fill(.8),Array.from({length:120},(_,i)=>1-i*.005)]){
  const r=compactTrack(a,num),{values,times}=parse(r);
  assert.equal(r.keys,3);assert.deepEqual(times,[0,.5,1]);assert.equal(values[0],values.at(-1));assert.ok(r.maxError<=.0015);
 }
});
test('deterministic irregular tracks meet bound after key-time serialization',()=>{
 let seed=123;
 for(let run=0;run<100;run++){
  const a=Array.from({length:120},(_,i)=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return .5+.25*Math.sin(i*.05)+(seed/2**32-.5)*.004;});
  const r=compactTrack(a,num),{values,times}=parse(r);let j=1;
  for(let i=0;i<239;i++){
   const t=i/238;while(j<times.length-1&&times[j]<t)j++;
   const v=values[j-1]+(values[j]-values[j-1])*(t-times[j-1])/(times[j]-times[j-1]);
   assert.ok(Math.abs(v-Number(num(a[i<120?i:238-i])))<=.001501);
  }
  assert.equal(values[0],values.at(-1));assert.equal(times[0],0);assert.equal(times.at(-1),1);
 }
});