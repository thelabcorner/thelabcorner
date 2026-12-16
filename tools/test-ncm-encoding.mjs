import test from 'node:test';
import assert from 'node:assert/strict';
import {cssAlternate,cropAndMinify,stripHiddenStill} from './optimize-ncm-encoding.mjs';
const wrap=inner=>'<svg xmlns="http://www.w3.org/2000/svg"><desc>test</desc>'+inner+'</svg>';
const values=Array.from({length:120},(_,i)=>i===0?'1':String(Number((.5+.5*Math.cos(i*.12)).toFixed(4))));
const wave=values=>'<path fill="white" fill-opacity="'+values[0]+'" d="M120 140h6v6h-6z"><animate attributeName="fill-opacity" calcMode="linear" dur="'+(238/12)+'s" repeatCount="indefinite" values="'+[...values,...values.slice(0,-1).reverse()].join(';')+'"/></path>';
test('CSS alternate retains every forward stop and exact reverse via alternate direction',()=>{
 const source=wrap(wave(values).repeat(484)+wave(Array(120).fill('1')));
 const r=cssAlternate(source);
 assert.equal(r.report.tracks,485);assert.equal(r.report.constant,1);
 const stops=[...r.svg.matchAll(/animation-timing-function:linear\(([^)]+)\)/g)].map(m=>m[1]);
 assert.equal(stops.length,485); // one @supports probe plus 484 tracks
 assert.equal(stops[1],values.join(','));
 assert.ok(r.svg.includes('animation-direction:alternate'));
 assert.ok(r.svg.includes('@supports(animation-timing-function:linear(0,1))'));
 assert.ok(r.svg.includes('@media(prefers-reduced-motion:reduce)'));
 assert.ok(!r.svg.includes('<animate '));
 assert.ok(r.svg.length<source.length*.7);
});
test('opacity alternative fails closed when starting fill opacity is not one',()=>{
 const v=values.slice();v[0]='.5';
 assert.throws(()=>cssAlternate(wrap(wave(v).repeat(485)),{property:'opacity'}),/non-unit/);
});
test('nonmirrored trajectories cannot silently lose reverse samples',()=>{
 const s=wrap(wave(values).repeat(485)).replace(/values="1;/,'values=".7;');
 assert.throws(()=>cssAlternate(s),/symmetric/);
});
test('crop culls only fully invisible rectangles and preserves exact decimals',()=>{
 const s=wrap('<g id="v24-cell-reconstructed-portrait"><path d="M0 0h6v6h-6zM120.00 140.10h6.00v6.00h-6.00zM91 130h6v6h-6z"/></g><g id="v27-restored-v13-hoodie"><path d="M0 0h6v6h-6z"/></g>');
 const r=cropAndMinify(s);
 assert.equal(r.report.removed,1);assert.equal(r.report.retained,2);
 assert.ok(r.svg.includes('M120 140.1h6v6h-6zM91 130h6v6h-6z'));
 assert.ok(r.svg.endsWith('<g id="v27-restored-v13-hoodie"><path d="M0 0h6v6h-6z"/></g></svg>'));
});
const hidden='<g id="v24-original-source-geometry" display="none"><defs><clipPath id="pa-identity-silhouette-clip"><path d="M0 0"/></clipPath></defs><path id="private" d="M0 0"/></g>';
test('static reduction retains required identity clip and rejects other hidden references',()=>{
 const v='<g id="v24-cell-reconstructed-portrait" clip-path="url(#pa-identity-silhouette-clip)"/>';
 const r=stripHiddenStill(wrap(hidden+v));
 assert.ok(!r.svg.includes('id="private"'));
 assert.ok(r.svg.includes('<clipPath id="pa-identity-silhouette-clip">'));
 assert.throws(()=>stripHiddenStill(wrap(hidden+v+'<use href="#private"/>')),/hidden referenced/);
 assert.throws(()=>stripHiddenStill(wrap(hidden.replace('display="none"','display="inline"')+v)),/hidden layer/);
});
