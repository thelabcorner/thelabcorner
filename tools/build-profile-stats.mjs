import fs from 'node:fs';
import {resolve} from 'node:path';
import satori from 'satori';
const root=resolve(import.meta.dirname,'..'),dir=resolve(root,'assets/stats');
const args=process.argv.slice(2);
const snapshot=resolve(root,args.find(x=>x.startsWith('--snapshot='))?.slice(11)||'assets/stats/snapshot.json');
const destination=resolve(root,args.find(x=>x.startsWith('--output='))?.slice(9)||'assets/stats');
const colors={bg:'#101010',border:'#27272a',panel:'#171719',line:'#303036',fg:'#f4f4f5',muted:'#a1a1aa',sub:'#85858f',waka:'#9ad6c2',git:'#b6c5e5',amber:'#d5b88c'};
const palette=['#b4d7ca','#829eac','#9ea2c0','#777b8e','#656d79','#555960'];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const n=v=>+v.toFixed(2);
const duration=s=>{const m=Math.round(s/60);return Math.floor(m/60)+'h '+String(m%60).padStart(2,'0')+'m'};
const concise=s=>s>=3600?duration(s):Math.round(s/60)+'m';
const box=(x,y,w,h,fill=colors.panel,stroke='none',r=8)=>'<rect x="'+n(x)+'" y="'+n(y)+'" width="'+n(w)+'" height="'+n(h)+'" rx="'+r+'" fill="'+fill+'" stroke="'+stroke+'"/>';
const line=(x,y,x2,y2,stroke=colors.line)=>'<path d="M'+x+' '+y+'L'+x2+' '+y2+'" stroke="'+stroke+'" fill="none"/>';
const fonts=[400,500,600].map(weight=>({name:'Inter',weight,style:'normal',data:fs.readFileSync(resolve(root,'node_modules/@fontsource/inter/files/inter-latin-'+weight+'-normal.woff'))}));
async function render(kind,data,mobile){
 const W=mobile?420:1100,H=mobile?440:270,pad=24,inner=W-2*pad,parts=[],jobs=[];
 function t(id,x,y,w,h,value,size=14,fill=colors.muted,weight=400,spacing=0){
  const index=parts.length;parts.push('');
  jobs.push((async()=>{
   const body=await satori({type:'div',props:{style:{display:'flex',width:w,height:h,alignItems:'flex-start',fontFamily:'Inter',fontSize:size,fontWeight:weight,color:fill,letterSpacing:spacing,lineHeight:1.15,whiteSpace:'nowrap'},children:String(value)}},{width:w,height:h,fonts,embedFont:true});
   let inner=body.replace(/^<svg\b[^>]*>/,'').replace(/<\/svg>\s*$/,'').replace(/id="([^"]+)"/g,(_,v)=>'id="'+id+'-'+v+'"').replace(/url\(#([^)]+)\)/g,(_,v)=>'url(#'+id+'-'+v+')').replace(/href="#([^"]+)"/g,(_,v)=>'href="#'+id+'-'+v+'"');
   parts[index]='<g id="'+id+'" data-box="'+[x,y,w,h].join(' ')+'" transform="translate('+x+' '+y+')">'+inner+'</g>';
  })());
 }
 const rect=(...a)=>parts.push(box(...a));
 const rule=(...a)=>parts.push(line(...a));
 const title=kind==='waka'?'wakatime':'github';
 const accent=kind==='waka'?colors.waka:colors.git;
 rect(.75,.75,W-1.5,H-1.5,colors.bg,colors.border,15);
 rect(pad,25,5,27,accent,'none',2);
 t('heading',pad+14,19,210,43,title,31,colors.fg,600,-1.1);
 const stale=data?.days&&Date.now()-Date.parse(data.end+'T23:59:59Z')>3*86400000;
 const zero=!!data?.days&&data.seconds===0;
 const status=kind==='waka'?(data?.days?(stale?'CACHED ACTIVITY':zero?'NO TRACKED ACTIVITY':'CODING ACTIVITY'):data?.archivedAt?'ARCHIVED DATA':'AWAITING DATA'):'PUBLIC PORTFOLIO';
 t('eyebrow',mobile?pad:W-205,mobile?62:27,mobile?inner:180,21,status,11,(data?.days&&!stale)||kind==='github'?colors.sub:colors.amber,600,.8);
 const sep=mobile?88:69;rule(pad,sep,W-pad,sep);
 if(kind==='waka'){
  const archived=!data?.days;
  const total=data?.seconds??data?.languages?.reduce((s,l)=>s+l.seconds,0);
  const leftX=pad,leftW=mobile?inner:278,midX=mobile?pad:326,midW=mobile?inner:344,rightX=mobile?pad:706,rightW=mobile?inner:370;
  t('metric-label',leftX,sep+13,leftW,19,archived?'Archived language time':'Tracked coding time · 7 days',12,colors.muted,500);
  t('metric',leftX,sep+34,leftW,62,total===undefined?'—':total===0?'0m':duration(total),mobile?43:48,colors.fg,600,-1.8);
  const date=data?.days?data.start+' — '+data.end:data?.archivedAt?'Snapshot · '+data.archivedAt:'Awaiting OAuth connection';
  t('date',leftX,sep+101,leftW,23,date,12,colors.sub);
  if(!mobile){rule(303,sep+15,303,H-25);rule(683,sep+15,683,H-25);}
  const cy=mobile?218:sep+15;
  if(data?.days){
   t('daily-title',midX,cy,midW,21,'Daily activity',13,colors.fg,500);
   const chartY=cy+28,chartH=mobile?56:94,barW=(midW-24)/7,max=Math.max(1,...data.days.map(d=>d.seconds));
   rule(midX,chartY+chartH,midX+midW,chartY+chartH);
   for(const [i,d] of data.days.entries()){
    const h=d.seconds/max*chartH,x=midX+i*(midW/7)+4;
    rect(x,chartY,barW-5,chartH,'#212326','none',3);
    if(h>0)rect(x,chartY+chartH-h,barW-5,h,accent,'none',3);
    t('day-'+i,x,chartY+chartH+5,barW,17,d.date.slice(8),10,colors.sub,500);
   }
  }else{
   t('daily-title',midX,cy,midW,22,'Daily activity',13,colors.fg,500);
   t('archive-note',midX,cy+29,midW,22,'Live refresh requires OAuth',13,colors.amber,500);
   if(!mobile)t('archive-note2',midX,cy+55,midW,22,'Historical language breakdown only',12,colors.sub);
  }
  const rows=data?.languages?.slice(0,mobile?3:5)||[];
  const ry=mobile? (data?.days?325:285):sep+15;
  // Mobile has three compact rows; desktop has five and a full chart.
  t('lang-title',rightX,ry,rightW,20,'Language breakdown',13,colors.fg,500);
  if(!rows.length){
   t('lang-empty',rightX,ry+29,rightW,22,zero?'No languages recorded':'No language data available',13,colors.muted,500);
   t('lang-empty-detail',rightX,ry+54,rightW,20,zero?'For this reporting period':'Waiting for source data',12,colors.sub);
  }
  const max=Math.max(1,...rows.map(l=>l.seconds));
  rows.forEach((l,i)=>{
   const y=ry+25+i*(mobile?22:25),lw=mobile?125:132,bw=rightW-lw-66;
   t('lang-'+i,rightX,y,lw,20,l.name.length>15?l.name.slice(0,14)+'…':l.name,12,colors.muted,500);
   rect(rightX+lw,y+5,bw,5,'#29292e','none',2);
   if(l.seconds>0)rect(rightX+lw,y+5,bw*l.seconds/max,5,palette[i],'none',2);
   t('dur-'+i,rightX+lw+bw+8,y,58,20,concise(l.seconds),12,colors.fg,500);
  });
 }else{
  const g=data||{},metrics=[['Public repos',g.publicRepos],['Original repos',g.originalRepos],['Stars earned',g.stars],['Pushed · 30d',g.recent]];
  const mX=pad,mY=sep+15,mW=mobile?inner:548,gap=8,cols=mobile?2:4,w=(mW-gap*(cols-1))/cols;
  metrics.forEach(([name,value],i)=>{
   const x=mX+i%cols*(w+gap),y=mY+Math.floor(i/cols)*76;
   rect(x,y,w,69,colors.panel,colors.border,8);
   t('m-label-'+i,x+10,y+8,w-20,18,name,11,colors.muted,500);
   t('m-val-'+i,x+10,y+25,w-20,39,value??'—',30,colors.fg,600,-1);
  });
  if(!mobile){t('github-scope',pad,mY+91,548,20,'Owned public repos · stars on originals · pushes to non-archived originals',12,colors.sub);
   t('github-date',pad,mY+115,548,20,g.asOf?'Updated '+g.asOf+'  ·  '+(g.forks??0)+' forks received':'Awaiting data',12,colors.sub);
   rule(597,sep+15,597,H-25);
  }
  const x=mobile?pad:620,y=mobile?sep+173:sep+15,w2=mobile?inner:W-pad-x;
  t('language-title',x,y,w2,22,'Primary languages · original repos',14,colors.fg,500);
  const langs=g.languages?.slice(0,5)||[],max=Math.max(1,...langs.map(l=>l.count));
  langs.forEach((l,i)=>{
   const yy=y+25+i*(mobile?22:25),lw=mobile?124:140,bw=w2-lw-45;
   t('repo-lang-'+i,x,yy,lw,19,l.name.length>16?l.name.slice(0,15)+'…':l.name,12,colors.muted,500);
   rect(x+lw,yy+5,bw,6,'#29292e','none',3);rect(x+lw,yy+5,bw*l.count/max,6,palette[i],'none',3);
   t('repo-count-'+i,x+lw+bw+10,yy,35,19,l.count,12,colors.fg,500);
  });
  if(mobile)t('github-date',pad,H-26,inner,20,g.asOf?'Public repos · '+g.asOf:'Awaiting data',11,colors.sub);
 }
 await Promise.all(jobs);
 const desc=kind==='waka'?(data?.days?'WakaTime '+data.start+' through '+data.end+': '+duration(data.seconds)+' tracked; '+(data.seconds===0?'no activity recorded':'daily activity and top languages') : 'Archived WakaTime language totals; live update unavailable'):'Public GitHub repository counts, stars, recent activity and primary languages';
 return '<svg xmlns="http://www.w3.org/2000/svg" width="'+W+'" height="'+H+'" viewBox="0 0 '+W+' '+H+'" role="img" aria-labelledby="title desc"><title id="title">'+esc(title)+'</title><desc id="desc">'+esc(desc)+'</desc>'+parts.join('')+'</svg>\n';
}
const data=JSON.parse(fs.readFileSync(snapshot,'utf8'));
fs.mkdirSync(destination,{recursive:true});
for(const kind of ['waka','github'])for(const mobile of [false,true]){
 const content=await render(kind,data[kind],mobile);fs.writeFileSync(resolve(destination,kind+(mobile?'-mobile':'')+'.svg'),content);
}
console.log('Generated four vector analytics cards.');
