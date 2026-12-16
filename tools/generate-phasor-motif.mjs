// Generate a checked-in, portable motion payload from the real Phasor compiler.
// Usage: node tools/generate-phasor-motif.mjs <Phasor checkout>
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
const repo=resolve(process.argv[2]||'../Phasor');
const {compileTesseractSvg,sampleTesseract}=await import(pathToFileURL(resolve(repo,'dist/procedural/tesseract.js')));
const {compileSvgAnimation}=await import(pathToFileURL(resolve(repo,'dist/index.js')));
const settings={width:110,height:76,scale:11.5,periodMs:4800,tolerancePx:.22,decimalDigits:2};
const geometry=compileTesseractSvg(settings);
const path=geometry.svg.match(/<path\b[\s\S]*?<\/path>/)?.[0];
if(!path||!path.includes('attributeName="d"'))throw Error('Missing procedural motion');
const initial=path.match(/\bd="([^"]+)"/)?.[1];
const knots=path.match(/keyTimes="([^"]+)"/)?.[1].split(';').map(Number);
if(!initial||!knots||knots.length!==geometry.report.outputKeyframes)throw Error('Invalid geometry payload');
let extrema=[Infinity,Infinity,-Infinity,-Infinity];
for(let i=0;i<=480;i++){const v=sampleTesseract(i*10,settings);for(let j=0;j<v.length;j+=2){extrema[0]=Math.min(extrema[0],v[j]);extrema[1]=Math.min(extrema[1],v[j+1]);extrema[2]=Math.max(extrema[2],v[j]);extrema[3]=Math.max(extrema[3],v[j+1]);}}
if(extrema[0]<3||extrema[1]<2||extrema[2]>107||extrema[3]>74)throw Error('Projection exceeds viewport: '+extrema);
const cursor=compileSvgAnimation({
 svg:'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 190 140"><rect id="playhead" x="13" y="108" width="1" height="24"/></svg>',
 tracks:[{target:{svgId:'playhead'},keyframes:[{offset:0,x:13,easing:'linear'},{offset:1,x:177}],timing:{duration:4800,iterations:Infinity,direction:'normal'}}],
 options:{mode:'exact-only',profile:'svg-image'}
});
const playhead=cursor.svg.match(/<animate\b[^>]*\battributeName="x"[^>]*\/>/)?.[0]||cursor.svg.match(/<animate\b[^>]*\battributeName="x"[^>]*><\/animate>/)?.[0];
if(!playhead)throw Error('Missing compiled timeline: '+cursor.svg);
const payload={compilerCommit:execFileSync('git',['rev-parse','HEAD'],{cwd:repo,encoding:'utf8'}).trim(),settings,geometry:geometry.report,knots,initial,wire:path.replace(/stroke="#2563eb"/,'stroke="#bfcad2"').replace(/stroke-width="1.5"/,'stroke-width=".75"'),playhead,extrema};
const dest=resolve(import.meta.dirname,'phasor-motif-data.json');
writeFileSync(dest,JSON.stringify(payload,null,2)+'\n');
console.log(JSON.stringify({compilerCommit:payload.compilerCommit,keyframes:knots.length,extrema,report:geometry.report,playhead},null,2));
