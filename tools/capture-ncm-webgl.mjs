import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {chromium} from 'playwright';
import {compile} from './build-ncm-hero.mjs';
import {compilePerformance} from './build-ncm-performance.mjs';
import {cssAlternate,cropAndMinify,stripHiddenStill} from './optimize-ncm-encoding.mjs';
const root=resolve(import.meta.dirname,'..');
const shader=readFileSync(resolve(root,'tools/ncm-wave.frag'),'utf8');
const still=readFileSync(resolve(root,'assets/profile-still.svg'),'utf8');
const sites=JSON.parse(readFileSync(resolve(root,'tools/ncm-authored-sites.json'),'utf8'));
const browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
let capture;
try {
 const page=await browser.newPage();
 capture=await page.evaluate(({shader,texels})=>{
  const gl=document.createElement('canvas').getContext('webgl2',{alpha:false,antialias:false});
  if(!gl)throw Error('WebGL2 unavailable');
  gl.disable(gl.DITHER);
  const vertex='#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.0-1.0,0.0,1.0);}';
  function shaderObject(type,source){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;}
  function program(fragment){const p=gl.createProgram();gl.attachShader(p,shaderObject(gl.VERTEX_SHADER,vertex));gl.attachShader(p,shaderObject(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));gl.useProgram(p);const u=k=>gl.getUniformLocation(p,k);gl.uniform2f(u('uResolution'),1050,1050);
   for(const [k,v] of Object.entries({uCell:6,uWaveSpeed:.21,uWaveFrequency:2.75,uWaveAmplitude:.30,uScale:.78,uContrast:1,uBrightness:-.045,uRadius:.28,uStrength:.18,uIntro:1,uReach:4}))gl.uniform1f(u(k),v);
   gl.uniform1i(u('uEffect'),2);gl.uniform1i(u('uTrailCount'),0);gl.uniform1i(u('uRippleCount'),0);return p;}
  function target(w,h){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Framebuffer incomplete');return {f,w,h};}
  const dense=program(shader),denseTarget=target(175,175);
  const sparseSource=shader.replace('out vec4 outColor;','uniform highp usampler2D uPositions;\nout vec4 outColor;').replace('vec2 corner = (gl_FragCoord.xy - 0.5) * uCell;','vec2 corner = vec2(texelFetch(uPositions, ivec2(gl_FragCoord.xy), 0).rg) * uCell;');
  if(sparseSource===shader)throw Error('Sparse transform missing');
  const sparse=program(sparseSource),sparseTarget=target(64,24);
  const pos=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,pos);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RG16UI,64,24,0,gl.RG_INTEGER,gl.UNSIGNED_SHORT,Uint16Array.from(texels.flatMap(t=>[(t/4)%175,Math.floor(t/4/175)])));
  gl.useProgram(sparse);gl.uniform1i(gl.getUniformLocation(sparse,'uPositions'),0);
  const vao=gl.createVertexArray();gl.bindVertexArray(vao);
  function draw(p,t,time){gl.bindFramebuffer(gl.FRAMEBUFFER,t.f);gl.viewport(0,0,t.w,t.h);gl.useProgram(p);gl.uniform1f(gl.getUniformLocation(p,'uTime'),time);gl.drawArrays(gl.TRIANGLES,0,3);const bytes=new Uint8Array(t.w*t.h*4);gl.readPixels(0,0,t.w,t.h,gl.RGBA,gl.UNSIGNED_BYTE,bytes);if(gl.getError()!==gl.NO_ERROR)throw Error('WebGL readback failed');return bytes;}
  const frames=[];let mismatches=0;
  for(let i=0;i<120;i++){const a=draw(dense,denseTarget,i/12),b=draw(sparse,sparseTarget,i/12);
   for(let j=0;j<texels.length;j++){const t=texels[j];if(a[t]!==b[j*4]||a[t+1]!==b[j*4+1])mismatches++;}
   let raw='';for(let k=0;k<a.length;k+=8192)raw+=String.fromCharCode(...a.subarray(k,k+8192));frames.push(btoa(raw));
  }
  return {frames,mismatches,renderer:gl.getParameter(gl.RENDERER)};
 },{shader,texels:sites.map(s=>s[6])});
}finally{await browser.close();}
if(capture.mismatches)throw Error('Dense/sparse shader mismatches: '+capture.mismatches);
const frames=capture.frames.map(x=>Buffer.from(x,'base64'));
const sampler=(texel,time)=>{const f=frames[Math.round(time*12)];return f[texel]+f[texel+1]/255;};
const reference=compile(still,sites,{tile:1,frames:120,originalTile:1,originalFrames:120,sampler});
const proof={gpuVerified:true,shaderSha256:createHash('sha256').update(shader).digest('hex'),referenceComparisons:1536*120,denseSparseMismatches:capture.mismatches,gpuRenderer:capture.renderer,scope:'Actual WebGL2 dense/sparse field equivalence at 120 zero-cursor timestamps; not GPU-independent raster equivalence. Hair extension uses amplified field.'};
if(reference.svg.length>10000000)throw Error('Reference exceeds size budget');
const preview=resolve(root,'.preview');mkdirSync(preview,{recursive:true});
writeFileSync(resolve(root,'assets/profile-shader-reference.svg'),reference.svg);
writeFileSync(resolve(root,'assets/shader-reference-provenance.json'),JSON.stringify({...reference.report,...proof},null,2)+'\n');
const candidates={};
const publishCandidate=(mode,r,provenance)=>{
 if(Buffer.byteLength(r.svg)>2500000)throw Error("Performance hero exceeds size budget: "+mode);
 writeFileSync(resolve(preview,"ncm-"+mode+".svg"),r.svg);
 writeFileSync(resolve(preview,"ncm-"+mode+".json"),JSON.stringify(provenance,null,2)+"\n");
 candidates[mode]=provenance;
};
for(const mode of ['maskpaint','paint','stroke','runmask','compactmask','coarsemask','clipmask']){
 const r=compilePerformance(still,sites,{sampler,mode});
 if(r.svg.length>2500000)throw Error('Performance hero exceeds size budget: '+mode);
 const provenance={...r.report,...proof,structuralVerification:true,measuredFrameTime:false};
 publishCandidate(mode,r,provenance);
 if(mode==='maskpaint'){
  const crop=cropAndMinify(r.svg);
  for(const [name,encoded] of Object.entries({crop,cssfill:cssAlternate(r.svg),cssopacity:cssAlternate(r.svg,{property:'opacity'}),csscrop:cssAlternate(crop.svg)})){
   publishCandidate(name,encoded,{...provenance,renderer:name,bytes:Buffer.byteLength(encoded.svg),encoding:encoded.report,...(name==='csscrop'?{viewportCulling:crop.report}:{})});
  }
 }
}
const staticAsset=stripHiddenStill(still);
writeFileSync(resolve(root,'assets/profile-static.svg'),staticAsset.svg);
console.log(JSON.stringify({reference:reference.report,candidates,staticAsset:staticAsset.report,...proof},null,2));
