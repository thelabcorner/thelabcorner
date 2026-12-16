import fs from 'node:fs';
import {resolve} from 'node:path';
const root=resolve(import.meta.dirname,'..'),out=resolve(root,'assets/stats');
const args=process.argv.slice(2);
const day=d=>d.toISOString().slice(0,10);
const shift=(d,n)=>new Date(+d+n*86400000);
const dateParts=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:'America/Chicago',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts().map(x=>[x.type,x.value]));
const today=new Date(dateParts.year+'-'+dateParts.month+'-'+dateParts.day+'T00:00:00Z');
const end=shift(today,-1),start=shift(end,-6);
const safeNum=(v)=>Number.isFinite(v)&&v>=0?v:0;
const label=v=>String(v??'').replace(/[\x00-\x1f\x7f]/g,'').slice(0,60);
async function get(url,headers){
 const r=await fetch(url,{headers,redirect:'error',signal:AbortSignal.timeout(25000)});
 if(!r.ok)throw Error(new URL(url).hostname+' HTTP '+r.status);
 return r.json();
}
export function normalizeWaka(raw,startDate,endDate){
 if(!Array.isArray(raw.data)||raw.data.length!==7)throw Error('WakaTime did not return seven daily summaries');
 const dates=new Set(),langs=new Map();let total=0;
 const days=raw.data.map(d=>{
  const date=d.range?.date,seconds=d.grand_total?.total_seconds;
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||date<startDate||date>endDate||dates.has(date)||!Number.isFinite(seconds)||seconds<0||!Array.isArray(d.languages))throw Error('Invalid WakaTime summary');
  dates.add(date);total+=seconds;
  for(const l of d.languages){const name=label(l.name);if(name&&Number.isFinite(l.total_seconds)&&l.total_seconds>=0)langs.set(name,(langs.get(name)||0)+l.total_seconds);}
  return {date,seconds};
 }).sort((a,b)=>a.date.localeCompare(b.date));
 return {start:startDate,end:endDate,seconds:total,days,languages:[...langs].map(([name,seconds])=>({name,seconds})).sort((a,b)=>b.seconds-a.seconds||a.name.localeCompare(b.name)).slice(0,6)};
}
async function waka(){
 const key=process.env.WAKATIME_OAUTH_TOKEN;
 if(!key)throw Error('WakaTime OAuth token unavailable');
 const url=new URL('https://api.wakatime.com/api/v1/users/current/summaries');url.searchParams.set('start',day(start));url.searchParams.set('end',day(end));url.searchParams.set('timezone','America/Chicago');
 return normalizeWaka(await get(url,{Authorization:'Bearer '+key}),day(start),day(end));
}
export function normalizeGithub(repos,asOf){
 if(!Array.isArray(repos)||repos.some(r=>r.private!==false||r.owner?.login?.toLowerCase()!=='thelabcorner'))throw Error('Public owned repository scope violated');
 const original=repos.filter(r=>!r.fork),active=original.filter(r=>!r.archived),langs=new Map();
 for(const r of active)if(r.language){const n=label(r.language);langs.set(n,(langs.get(n)||0)+1);}
 const cutoff=+new Date(asOf+'T00:00:00Z')-30*86400000;
 return {asOf,publicRepos:repos.length,originalRepos:original.length,stars:original.reduce((s,r)=>s+safeNum(r.stargazers_count),0),forks:original.reduce((s,r)=>s+safeNum(r.forks_count),0),recent:active.filter(r=>Date.parse(r.pushed_at)>=cutoff).length,languages:[...langs].map(([name,count])=>({name,count})).sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name)).slice(0,5)};
}
async function github(){
 const headers={'User-Agent':'thelabcorner-profile-stats',Accept:'application/vnd.github+json'};
 if(process.env.GITHUB_TOKEN)headers.Authorization='Bearer '+process.env.GITHUB_TOKEN;
 const all=[];const ids=new Set();
 for(let page=1;page<=30;page++){
  const data=await get('https://api.github.com/users/thelabcorner/repos?type=owner&sort=full_name&direction=asc&per_page=100&page='+page,headers);
  if(!Array.isArray(data))throw Error('Invalid GitHub response');
  for(const r of data){if(ids.has(r.id))throw Error('Duplicate repository during pagination');ids.add(r.id);all.push(r);}
  if(data.length<100)return normalizeGithub(all,day(today));
 }
 throw Error('GitHub pagination limit reached');
}
if(process.argv[1]&&resolve(process.argv[1])===resolve(import.meta.filename)){
 fs.mkdirSync(out,{recursive:true});
 const p=resolve(out,'snapshot.json'),prior=fs.existsSync(p)?JSON.parse(fs.readFileSync(p,'utf8')):{schema:1};
 const next={...prior,schema:1};let failures=0;const statuses=[];
 for(const [name,fn] of [['waka',waka],['github',github]]){
  try{next[name]=await fn();console.log(name+' refreshed');statuses.push([name,'Fresh']);}catch(e){failures++;console.warn(name+' refresh failed: '+(e.message||'unknown error')+'; retaining prior aggregate if available');statuses.push([name,prior[name]?'Cached':'Unavailable']);if(process.env.GITHUB_ACTIONS==='true')console.log('::warning title=Analytics source unavailable::'+name+' refresh failed; '+(prior[name]?'using cached aggregate':'no cached aggregate'));}
 }
 fs.writeFileSync(p,JSON.stringify(next,null,2)+'\n');
 if(process.env.GITHUB_STEP_SUMMARY)fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,'## Analytics refresh\n\n| Source | State |\n| --- | --- |\n'+statuses.map(([name,state])=>'| '+name+' | '+state+' |').join('\n')+'\n');
 if(failures&&args.includes('--strict'))process.exitCode=1;
}
