import fs from 'node:fs';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {normalizeWaka,normalizeGithub} from './collect-profile-stats.mjs';
const date='2026-12-14',days=Array.from({length:7},(_,i)=>({range:{date:'2026-12-'+String(8+i).padStart(2,'0')},grand_total:{total_seconds:3600*i},languages:[{name:'TypeScript',total_seconds:3600*i}],projects:[{name:'DO_NOT_PUBLISH'}]}));
const w=normalizeWaka({data:days},'2026-12-08',date);
const zero=normalizeWaka({data:days.map(d=>({...d,grand_total:{total_seconds:0},languages:[]}))},'2026-12-08',date);assert.equal(zero.seconds,0);assert.equal(zero.days.length,7);assert.deepEqual(zero.languages,[]);
assert.equal(w.seconds,75600);assert.equal(w.days.length,7);assert.ok(!JSON.stringify(w).includes('DO_NOT_PUBLISH'));assert.throws(()=>normalizeWaka({data:days.slice(1)},'2026-12-08',date));assert.throws(()=>normalizeWaka({data:[...days.slice(1),days[1]]},'2026-12-08',date));
const repo={owner:{login:'thelabcorner'},private:false,fork:false,archived:false,language:'TypeScript',pushed_at:'2026-12-10',stargazers_count:3,forks_count:1};
const g=normalizeGithub([repo,{...repo,fork:true,stargazers_count:99},{...repo,archived:true,pushed_at:'2026-12-10'}],date);assert.equal(g.publicRepos,3);assert.equal(g.originalRepos,2);assert.equal(g.stars,6);assert.equal(g.recent,1);assert.throws(()=>normalizeGithub([{...repo,private:true}],date));
const directory=process.argv.find(x=>x.startsWith('--dir='))?.slice(6)||'assets/stats';
const snapshot=process.argv.find(x=>x.startsWith('--snapshot='))?.slice(11)||directory+'/snapshot.json';
const snap=fs.existsSync(snapshot)?JSON.parse(fs.readFileSync(snapshot,'utf8')):null;
const b=await chromium.launch({headless:true});fs.mkdirSync('.preview',{recursive:true});
try{
 for(const name of ['waka','waka-mobile','github','github-mobile']){
  const source=fs.readFileSync(directory+'/'+name+'.svg','utf8');
  if(name.startsWith('waka')&&snap?.waka?.days&&snap.waka.seconds===0){assert.ok(source.includes('id="lang-empty"'));assert.ok(source.includes('no activity recorded'));}
  const width=name.endsWith('mobile')?420:1100,height=name.endsWith('mobile')?440:270;
  const p=await b.newPage({viewport:{width,height},deviceScaleFactor:1});
  try{
   await p.setContent('<style>body{margin:0}</style>'+source);
   const errors=await p.evaluate(()=>{
    const s=document.querySelector('svg'),W=s.viewBox.baseVal.width,H=s.viewBox.baseVal.height,err=[],ids=new Set();
    for(const e of s.querySelectorAll('[id]')){if(ids.has(e.id))err.push('duplicate '+e.id);ids.add(e.id);}
    for(const el of s.querySelectorAll('[data-box]')){
     const [x,y,w,h]=el.dataset.box.split(' ').map(Number),b=el.getBBox(),r=x+b.x+b.width,bot=y+b.y+b.height;
     if(b.x< -2||b.y< -2||b.x+b.width>w+2||b.y+b.height>h+2||x+b.x<0||y+b.y<0||r>W||bot>H)err.push({id:el.id,box:[x,y,w,h],bounds:[b.x,b.y,b.width,b.height]});
    }
    for(const e of s.querySelectorAll('script,foreignObject,image,animate,animateTransform,animateMotion'))err.push(e.tagName);
    return err;
   });assert.deepEqual(errors,[],name);
   await p.screenshot({path:'.preview/stats-'+name+'.png'});
   console.log(name+' bounds verified · '+Buffer.byteLength(source)+' bytes');
  }finally{await p.close();}
 }
}finally{await b.close();}
console.log('Stats normalization, privacy and SVG layout checks passed.');
