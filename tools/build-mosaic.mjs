import {readFileSync,writeFileSync,mkdirSync,renameSync,existsSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import satori from 'satori';
import {projects,asset,modes,render,readme} from './mosaic-layout.mjs';
const root=resolve(import.meta.dirname,'..'),path=x=>resolve(root,x),offline=process.argv.includes('--offline');
const cache=path('assets/projects/commits.json'),prior=existsSync(cache)?JSON.parse(readFileSync(cache,'utf8')):{};
const fonts=[400,500,600].map(weight=>({name:'Inter',weight,style:'normal',data:readFileSync(path('node_modules/@fontsource/inter/files/inter-latin-'+weight+'-normal.woff'))}));
async function get(url){const u=new URL(url);if(u.origin!=='https://api.github.com')throw Error('Unexpected metadata origin');const headers={'User-Agent':'profile-mosaic','Accept':'application/vnd.github+json'};if(process.env.GITHUB_TOKEN)headers.Authorization='Bearer '+process.env.GITHUB_TOKEN;const r=await fetch(u,{headers,redirect:'error',signal:AbortSignal.timeout(25000)});if(!r.ok)throw Error('GitHub API '+r.status+' '+u.pathname);return r.json();}
async function meta(p){if(p.private)return null;if(offline){if(!prior[p.repo])throw Error('Missing cache '+p.repo);return prior[p.repo];}const base='https://api.github.com/repos/thelabcorner/'+p.repo;const repo=await get(base);if(repo.private!==false)throw Error('Nonpublic project '+p.repo);let c=await get(base+'/commits?author=thelabcorner&per_page=1'),authored=true;if(!c.length){c=await get(base+'/commits?per_page=1');authored=false;}const v=c[0];if(!/^[a-f0-9]{40}$/.test(v?.sha)||!Number.isFinite(Date.parse(v?.commit?.committer?.date)))throw Error('Invalid commit '+p.repo);return {sha:v.sha,date:new Date(v.commit.committer.date).toISOString(),authored};}
async function outline(r){const {id,x,y,w,h,size,weight,color,value,spacing=0}=r;const tree={type:'div',props:{style:{display:'flex',width:w,height:h,alignItems:'flex-start',fontFamily:'Inter',fontSize:size,fontWeight:weight,color,letterSpacing:spacing,lineHeight:1.05,whiteSpace:'nowrap'},children:value}};const s=await satori(tree,{width:w,height:h,fonts,embedFont:true});let inner=s.replace(/^<svg\b[^>]*>/,'').replace(/<\/svg>\s*$/,'');inner=inner.replace(/id="([^"]+)"/g,(_,k)=>'id="'+id+'-'+k+'"').replace(/url\(#([^)]+)\)/g,(_,k)=>'url(#'+id+'-'+k+')').replace(/href="#([^"]+)"/g,(_,k)=>'href="#'+id+'-'+k+'"');return '<g id="'+id+'" data-box="'+[x,y,w,h].join(' ')+'" transform="translate('+x+' '+y+')">'+inner+'</g>';}
const only=process.argv.find(x=>x.startsWith("--project="))?.slice(10);
const selected=only?projects.filter(p=>p.repo.toLowerCase()===only.toLowerCase()):projects;if(!selected.length)throw Error("Unknown project "+only);
const data=only?{...prior}:{};for(const p of selected)data[p.repo]=await meta(p);
const files=new Map();for(const p of selected)for(const mode of modes(p))files.set(asset(p,mode),await render(p,data[p.repo],mode,outline));
if(!only)files.set('README.md',readme(projects));files.set('assets/projects/commits.json',JSON.stringify(data,null,2)+'\n');
for(const [name,body] of files){const dest=path(name);mkdirSync(dirname(dest),{recursive:true});if(existsSync(dest)&&readFileSync(dest,'utf8')===body)continue;writeFileSync(dest+'.tmp',body);renameSync(dest+'.tmp',dest);}
console.log('Generated '+selected.reduce((n,p)=>n+modes(p).length,0)+' outlined variants.');
