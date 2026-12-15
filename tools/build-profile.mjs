import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import satori from 'satori';
import { DOMParser, XMLSerializer } from '@xmldom/xmldom';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const sibling = name => resolve(root, '..', name);
const phasorDir = resolve(process.env.PHASOR_DIR || sibling('Phasor'));
const sieveDir = resolve(process.env.SIEVE_DIR || sibling('SIEVE'));
const artworkDir = resolve(process.env.NCM_DIR || sibling('portfolio_v3/public/artwork'));
const { compileSvgAnimation } = await import(pathToFileURL(resolve(phasorDir, 'dist/index.js')).href);
const { compile, blueNoise } = await import(pathToFileURL(resolve(sieveDir, 'dist/index.js')).href);
const parse = x => new DOMParser().parseFromString(x, 'image/svg+xml');
const serializer = new XMLSerializer();
const xml = n => serializer.serializeToString(n);
const ns = 'http://www.w3.org/2000/svg';
const sha = v => createHash('sha256').update(v).digest('hex');
const git = p => execFileSync('git', ['-C',p,'rev-parse','HEAD'],{encoding:'utf8'}).trim();
const W=1100,H=420, PERIOD=12000;
const fontDir=process.env.INTER_FONT_DIR || 'C:/Windows/Fonts';
const fonts = [
  {name:'Inter',data:readFileSync(resolve(fontDir,'Inter-SemiBold.ttf')),weight:600,style:'normal'},
  {name:'Inter',data:readFileSync(resolve(fontDir,'Inter-Regular.ttf')),weight:400,style:'normal'}
];
const el=(type,style,children)=>({type,props:{style,children}});
const typography=await satori(
  el('div',{width:W,height:H,display:'flex',backgroundColor:'#101010',alignItems:'center',paddingLeft:58,fontFamily:'Inter'},
    el('div',{display:'flex',flexDirection:'column',gap:15,width:640},
      [el('div',{display:'flex',fontSize:60,fontWeight:600,letterSpacing:-3.7,color:'#f4f4f5',lineHeight:1.08},'jackson cummings'),
       el('div',{display:'flex',fontSize:23,fontWeight:400,letterSpacing:-0.45,color:'#a1a1aa',lineHeight:1.25},'software · science · design')])),
  {width:W,height:H,fonts,embedFont:true}
);
const base=readFileSync(resolve(artworkDir,'ncm-v32-ios-static-dark.svg'),'utf8');
const live=readFileSync(resolve(artworkDir,'ncm-v32-vector-live-dark.svg'),'utf8');
const d=parse(live), n=d.documentElement;
if(n.getAttribute('viewBox')!=='105 74 1050 1050')throw Error('Unexpected portrait geometry');
const sites=Array.from(n.getElementsByTagName('rect')).filter(e=>e.hasAttribute('data-ncm-site'));
if(sites.length!==1536)throw Error('Unexpected authored motion sites');
const seenSourceIds=new Map();
let sourceDuplicateIds=0;
for(const e of Array.from(n.getElementsByTagName('*'))){if(!e.hasAttribute('id'))continue;const id=e.getAttribute('id');const k=seenSourceIds.get(id)||0;seenSourceIds.set(id,k+1);if(k){e.setAttribute('id',id+'--source-duplicate-'+k);sourceDuplicateIds++;}}
const bins=16, templates=[];
for(let i=0;i<bins;i++){
  const phase=i/bins*2*Math.PI;
  const keyframes=Array.from({length:9},(_,j)=>{
    const f=j/8;
    // Exact resting baseline at the closed seam, slow traveling field.
    const v=1+0.22*Math.sin(Math.PI*f)**2*Math.sin(2*Math.PI*f+phase);
    return {offset:f,transform:'scale('+Number(v.toFixed(5))+')',opacity:Number((1-0.28*Math.sin(Math.PI*f)**2*(0.5+0.5*Math.sin(2*Math.PI*f+phase))).toFixed(5)),...(j<8?{easing:'ease-in-out'}:{})};
  });
  keyframes[0].transform=keyframes[8].transform='scale(1)';
  const result=compileSvgAnimation({svg:'<svg xmlns="'+ns+'" viewBox="0 0 2 2"><g id="site" transform="scale(1)" opacity="1"><rect x="0" y="0" width="1" height="1"/></g></svg>',tracks:[{target:{svgId:'site'},keyframes,timing:{duration:PERIOD,iterations:Infinity}}],options:{profile:'svg-image',mode:'exact-only'}});
  if(result.report.status!=='exact')throw Error('PHASOR refused motion');
  templates.push(Array.from(parse(result.svg).getElementsByTagName('*')).filter(e=>e.localName==='animateTransform'||e.localName==='animate'));
}
const make=(tag,attrs={})=>{const e=d.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));return e};
let count=0;
for(const rect of sites){
  const site=Number(rect.getAttribute('data-ncm-site'));
  // Deterministic spread across the approved original sites, bounded playback cost.
  if((Math.imul(site+1,2654435761)>>>0)%2!==0)continue;
  const x=+rect.getAttribute('x'),y=+rect.getAttribute('y'),w=+rect.getAttribute('width'),h=+rect.getAttribute('height');
  const cx=x+w/2,cy=y+h/2;
  const bin=((Math.floor((cx*.010+cy*.014)*bins/(2*Math.PI))%bins)+bins)%bins;
  const wrapper=make('g',{class:'ncm-live-site',transform:'translate('+cx.toFixed(4)+' '+cy.toFixed(4)+')'});
  const motion=make('g',{transform:'scale(1)'});
  const cell=rect.cloneNode(true);cell.setAttribute('x',String(-w/2));cell.setAttribute('y',String(-h/2));
  motion.appendChild(cell);for(const animation of templates[bin])motion.appendChild(d.importNode(animation,true));
  wrapper.appendChild(motion);
  const still=rect.cloneNode(true);still.setAttribute('class','ncm-static-site');still.setAttribute('display','none');
  rect.parentNode.insertBefore(wrapper,rect);
  rect.parentNode.insertBefore(still,rect);
  rect.parentNode.removeChild(rect);count++;
}
// Subtle monochrome wave, behind the original geometry, not a second illustration.
const field=compile({width:1050,height:1050,
  source:(x,y,t)=>{
    const p=t===1?0:t;
    const edge=Math.max(0,1-Math.hypot((x-815)/570,(y-500)/680));
    const wave=.5+.5*Math.sin(x*.016+y*.011-2*Math.PI*p);
    return edge*(.025+.16*wave**5);
  },
  cell:{pitch:12,fill:.31,shape:'square'},dither:{method:'custom',map:blueNoise(32,217)},palette:['transparent','#27272a'],motion:{duration:PERIOD,fps:8},requireLoopClosure:true,maxBytes:650000,objective:'playback'});
const fieldDoc=parse(field.svg);
const fieldGroup=make('g',{class:'ncm-field',transform:'translate(105 74)',opacity:'.42'});
for(const child of Array.from(fieldDoc.documentElement.childNodes))fieldGroup.appendChild(d.importNode(child,true));
const bg=Array.from(n.childNodes).find(e=>e.tagName==='rect');
n.insertBefore(fieldGroup,bg.nextSibling);
const art=Array.from(n.childNodes).filter(e=>e.nodeType===1&&!['title','desc'].includes(e.localName)).map(xml).join('');
const layout=Array.from(parse(typography).documentElement.childNodes).map(xml).join('');
const svg='<svg xmlns="'+ns+'" width="'+W+'" height="'+H+'" viewBox="0 0 '+W+' '+H+'" role="img" aria-labelledby="profile-title profile-desc"><title id="profile-title">jackson cummings</title><desc id="profile-desc">software, science and design. monochrome living vector portrait.</desc><defs><clipPath id="profile-frame"><rect x="1" y="1" width="'+(W-2)+'" height="'+(H-2)+'" rx="16"/></clipPath><clipPath id="profile-art"><rect x="645" y="0" width="455" height="420"/></clipPath></defs><g clip-path="url(#profile-frame)">'+layout+'<g clip-path="url(#profile-art)"><g transform="translate(650 -25) scale(.44) translate(-105 -74)">'+art+'</g></g></g><rect x=".5" y=".5" width="'+(W-1)+'" height="'+(H-1)+'" rx="16" fill="none" stroke="#27272a"/><style>@media (prefers-reduced-motion: reduce){.ncm-live-site,.ncm-field{display:none!important}.ncm-static-site{display:inline!important}}</style></svg>';
const doc=parse(svg), ids=new Set();
for(const e of Array.from(doc.getElementsByTagName('*'))){if(e.hasAttribute('id')){const id=e.getAttribute('id');if(ids.has(id))throw Error('duplicate id '+id);ids.add(id)}if(['script','foreignObject','image'].includes(e.localName))throw Error('forbidden element '+e.localName);for(const a of Array.from(e.attributes||[])){if(/^on/i.test(a.name)||(/(?:^|:)href$/.test(a.name)&&!a.value.startsWith('#')))throw Error('external or executable reference');}}
if(Buffer.byteLength(svg)>4_000_000)throw Error('SVG byte budget exceeded');
mkdirSync(resolve(root,'assets'),{recursive:true});
writeFileSync(resolve(root,'assets/profile.svg'),svg);
// A separate still is required for browsers that do not propagate the parent
// document's reduced-motion preference into standalone SVG image documents.
const stillSource=parse(base);
const stillIds=new Map();
for(const e of Array.from(stillSource.getElementsByTagName('*'))){
  if(!e.hasAttribute('id'))continue;
  const id=e.getAttribute('id'),k=stillIds.get(id)||0;
  stillIds.set(id,k+1);if(k)e.setAttribute('id',id+'--source-duplicate-'+k);
}
const stillArt=Array.from(stillSource.documentElement.childNodes).filter(e=>e.nodeType===1&&!['title','desc'].includes(e.localName)).map(xml).join('');
const stillSvg=svg.replace(art,stillArt).replace(/<style>[^<]*<\/style>/,'');
if(/<animate\w*\b/.test(stillSvg))throw Error('Still contains animation');
writeFileSync(resolve(root,'assets/profile-still.svg'),stillSvg);
const manifest={viewBox:[0,0,W,H],staticSourceSha256:sha(base),liveSourceSha256:sha(live),phasorCommit:git(phasorDir),sieveCommit:git(sieveDir),satoriFonts:fonts.map(f=>({name:f.name,weight:f.weight,sha256:sha(f.data)})),motion:{periodMs:PERIOD,authoredSites:sites.length,animatedSites:count,phaseBins:bins,originalWaveShader:false,sourceDuplicateIds},sieve:field.report,svgBytes:Buffer.byteLength(svg),svgSha256:sha(svg),stillSvgSha256:sha(stillSvg),stillSvgBytes:Buffer.byteLength(stillSvg)};
writeFileSync(resolve(root,'assets/profile-provenance.json'),JSON.stringify(manifest,null,2)+'\n');
console.log(JSON.stringify(manifest,null,2));
