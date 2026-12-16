import {phasorArt} from './phasor-motif.mjs';
export const projects=[
  {
    "repo": "openfork",
    "name": "openfork",
    "desc": "ai development environment",
    "motif": "agents",
    "wide": true,
    "private": false,
    "footer": null,
    "url": "https://github.com/thelabcorner/openfork"
  },
  {
    "repo": "pathfinder",
    "name": "pathfinder",
    "desc": "curve geometry & topology",
    "motif": "curves",
    "wide": false,
    "private": false,
    "footer": null,
    "url": "https://github.com/thelabcorner/pathfinder"
  },
  {
    "repo": "COMTool",
    "name": "comtool",
    "desc": "native adobe automation",
    "motif": "window",
    "wide": false,
    "private": false,
    "footer": null,
    "url": "https://github.com/thelabcorner/COMTool"
  },
  {
    "repo": "Phasor",
    "name": "phasor",
    "desc": "a compiler for motion",
    "motif": "phase",
    "wide": false,
    "private": false,
    "footer": null,
    "url": "https://github.com/thelabcorner/Phasor"
  },
  {
    "repo": "SIEVE",
    "name": "sieve",
    "desc": "dithered vector motion",
    "motif": "dither",
    "wide": false,
    "private": false,
    "footer": null,
    "url": "https://github.com/thelabcorner/SIEVE"
  },
  {
    "repo": "vector-ipc",
    "name": "vector ipc",
    "desc": "native interprocess transport",
    "motif": "transport",
    "wide": false,
    "private": false,
    "footer": null,
    "url": "https://github.com/thelabcorner/vector-ipc"
  },
  {
    "repo": "silica",
    "name": "silica",
    "desc": "semantic document rendering",
    "motif": "pdf",
    "wide": false,
    "private": true,
    "footer": [
      "private repository",
      "access required"
    ],
    "url": "https://github.com/thelabcorner/silica"
  },
  {
    "repo": "esdb",
    "name": "esdb",
    "desc": "embedded persistence",
    "motif": "storage",
    "wide": false,
    "private": false,
    "footer": null,
    "url": "https://github.com/thelabcorner/esdb"
  },
  {
    "repo": "CIDARTHA",
    "name": "cidartha",
    "desc": "high-performance cidr lookup",
    "motif": "trie",
    "wide": false,
    "private": false,
    "footer": null,
    "url": "https://github.com/thelabcorner/CIDARTHA"
  },
  {
    "repo": "anvil",
    "name": "anvil",
    "desc": "lossless compression research",
    "motif": "codec",
    "wide": false,
    "private": false,
    "footer": null,
    "url": "https://github.com/thelabcorner/anvil"
  },
  {
    "repo": "stratavac",
    "name": "stratavac",
    "desc": "vacuum instrumentation",
    "motif": "vacuum",
    "wide": false,
    "private": false,
    "footer": null,
    "url": "https://github.com/thelabcorner/stratavac"
  },
  {
    "repo": "decarboxulator",
    "name": "decarboxulator",
    "desc": "scientific calculator studio",
    "motif": "chemistry",
    "wide": false,
    "private": false,
    "footer": null,
    "url": "https://github.com/thelabcorner/decarboxulator"
  },
  {
    "repo": "dimensional",
    "name": "dimensional",
    "desc": "units & dimensional analysis",
    "motif": "dimension",
    "wide": false,
    "private": true,
    "footer": [
      "live application",
      "dimensional.pages.dev"
    ],
    "url": "https://dimensional.pages.dev"
  },
  {
    "repo": "arcfit",
    "name": "arcfit.dev",
    "desc": "precision artwork warping",
    "motif": "warp",
    "wide": true,
    "private": true,
    "footer": [
      "live application",
      "arcfit.dev"
    ],
    "url": "https://arcfit.dev"
  }
];
function esc(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&apos;"}[c]));}

function asset(p,mode){return "assets/projects/"+p.repo.toLowerCase()+(mode==="desktop"?"":"-"+mode)+".svg";}

function modes(p){return ["desktop","mobile",...(["phase","dither","chemistry","warp"].includes(p.motif)?["still"]:[])];}

function arcfitArt(still){
 const ink="#e4e4e7",mid="#a1a1aa",muted="#52525b",faint="#303036",paper="#151518";
 const fmt=n=>Number(n.toFixed(3));
 const rect=(x,y,w,h,stroke,fill="none",r=0)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width=".85"/>`;
 const line=(d,c=muted,w=.85,extra="")=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
 const dot=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
 const source=([u,v])=>[36+72*u,37+70*v];
 const flat=([u,v])=>[150+112*u,37+70*v];
 const curved=([u,v])=>{const theta=(u-.5)*1.04,r=124-62*v;return [208+r*Math.sin(theta),157-r*Math.cos(theta)];};
 const poly=(a,b,n=16)=>Array.from({length:n+1},(_,i)=>a.map((v,j)=>v+(b[j]-v)*i/n));
 const chain=(...segments)=>segments.flatMap((s,i)=>i?s.slice(1):s);
 const path=(points,map,closed=false)=>points.map((p,i)=>(i?"L":"M")+map(p).map(fmt).join(" ")).join("")+(closed?"Z":"");
 const morph=(points,color,width,closed=false,fill="none")=>{
  const a=path(points,flat,closed),b=path(points,curved,closed);
  const motion=still?"":`<animate attributeName="d" values="${b};${b};${a};${b};${b}" keyTimes="0;.23;.48;.81;1" calcMode="spline" keySplines="0 0 1 1;.42 0 .58 1;.42 0 .58 1;0 0 1 1" dur="8s" repeatCount="indefinite"/>`;
  return `<path d="${b}" fill="${fill}" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round">${motion}</path>`;
 };
 const boundary=chain(poly([0,0],[1,0]),poly([1,0],[1,1]),poly([1,1],[0,1]),poly([0,1],[0,0]));
 let s=rect(1,1,278,138,"#34343a","#111113",7)+rect(2,2,276,16,"none","#1c1c20",6)+line("M1 18H279",faint);
 s+=dot(10,9,1.7,mid)+dot(16,9,1.7,muted)+dot(22,9,1.7,muted);
 s+=line("M35 9H61M68 9H83M229 9H246",muted,1.4)+rect(254,5,16,8,muted,"none",2);
 s+=rect(5,23,17,111,faint,paper,3)+line("M12 30L17 40L13 38L10 42Z",mid,.95)+line("M9 50H18V59H9ZM9 69L18 78M9 88H18M13.5 84V92",muted);
 s+=line("M27 29H274M27 121H274",faint,.65);
 for(let i=0;i<27;i++)s+=line(`M${30+i*9} 29v${i%5===0?-5:-2.5}`,muted,.55);
 // Source art: a flat label, registered to an explicit control lattice.
 s+=`<path d="${path(boundary,source,true)}" fill="#1b1b1e" stroke="${mid}" stroke-width="1"/>`;
 for(let i=1;i<6;i++)s+=line(path(poly([i/6,0],[i/6,1]),source),faint,.65);
 for(let i=1;i<4;i++)s+=line(path(poly([0,i/4],[1,i/4]),source),faint,.65);
 // The same three source artwork curves are transferred through the annular map.
 const design=[];
 design.push(chain(poly([.16,.69],[.39,.24]),poly([.39,.24],[.59,.62]),poly([.59,.62],[.83,.23])));
 design.push(chain(poly([.19,.82],[.42,.38]),poly([.42,.38],[.61,.75]),poly([.61,.75],[.82,.39])));
 design.push(poly([.17,.15],[.83,.15]));design.push(poly([.17,.89],[.83,.89]));
 for(let i=0;i<design.length;i++)s+=line(path(design[i],source),i<2?mid:muted,i===0?1.7:.9);
 for(const uv of [[0,0],[1,0],[1,1],[0,1]]){const [x,y]=source(uv);s+=rect(x-1.8,y-1.8,3.6,3.6,mid,"#151518",.45);}
 s+=line("M120 71H137M132 66L137 71L132 76",ink,1.25);
 // Destination: a true concentric annular sector rather than an arbitrary skew.
 s+=morph(boundary,ink,1.15,true,"#1b1b1e");
 for(let i=1;i<6;i++)s+=morph(poly([i/6,0],[i/6,1]),muted,.65);
 for(let i=1;i<4;i++)s+=morph(poly([0,i/4],[1,i/4]),muted,.65);
 for(let i=0;i<design.length;i++)s+=morph(design[i],i<2?ink:mid,i===0?1.7:.9);
 for(const uv of [[0,0],[1,0],[1,1],[0,1],[.5,0],[.5,1]]){
  const a=flat(uv),b=curved(uv),p=uv[0]===.5?1.5:2.1;
  const delta=still?"":`<animateTransform attributeName="transform" type="translate" values="${b.map(fmt).join(" ")};${b.map(fmt).join(" ")};${a.map(fmt).join(" ")};${b.map(fmt).join(" ")};${b.map(fmt).join(" ")}" keyTimes="0;.23;.48;.81;1" calcMode="spline" keySplines="0 0 1 1;.42 0 .58 1;.42 0 .58 1;0 0 1 1" dur="8s" repeatCount="indefinite"/>`;
  s+=`<g transform="translate(${b.map(fmt).join(" ")})">${rect(-p,-p,p*2,p*2,ink,"#151518",.35)}${delta}</g>`;
 }
 s+=line("M36 114H108M36 111V117M108 111V117",muted,.7)+line("M151 114H265M151 111V117M265 111V117",muted,.7);
 s+=line("M31 128H72M77 128H92M219 128H270",muted,1);
 return s;
}

function decarbArt(still){
 const ink="#e4e4e7",mid="#a1a1aa",muted="#52525b",faint="#303036",panel="#18181b";
 const r=(x,y,w,h,c=muted,f="none",rx=3)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${f}" stroke="${c}" stroke-width=".8"/>`;
 const l=(d,c=muted,w=.9,extra="")=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
 const text=(x,y,value,c=mid,size=8)=>`<text x="${x}" y="${y}" fill="${c}" font-family="Inter,Arial,sans-serif" font-size="${size}" font-weight="500" letter-spacing=".15">${value}</text>`;
 const dot=(x,y,c=mid)=>`<circle cx="${x}" cy="${y}" r="1.6" fill="${c}"/>`;
 let s=r(5,8,150,124,"#34343a","#111113",6)+r(6,9,148,15,"none","#1c1c20",5)+l("M5 24H155",faint);
 s+=dot(13,16,ink)+dot(19,16,muted)+dot(25,16,muted)+l("M36 16H68M126 16H145",muted,1.2);
 // A compact scientific instrument, not an empirical kinetic plot.
 s+=r(11,30,95,63,faint,panel,3)+r(112,30,37,63,faint,panel,3);
 s+=text(17,39,"conversion",mid,7)+l("M18 46V86H100",muted,.75);
 for(let y=51;y<86;y+=11)s+=l(`M19 ${y}H100`,faint,.55);
 for(let x=29;x<100;x+=13)s+=l(`M${x} 46V85`,faint,.55);
 s+=l("M19 49C32 51 38 58 49 66S73 82 100 83",mid,1.2,'stroke-dasharray="2.5 2"');
 s+=l("M19 83C33 81 39 72 49 65S73 50 100 48",ink,1.55);
 // Derive cursor ordinate from the same Bezier geometry that paints the trace.
 const segments=[[[19,83],[33,81],[39,72],[49,65]],[[49,65],[59,58],[73,50],[100,48]]];
 const cubic=(p,t,k)=>(1-t)**3*p[0][k]+3*(1-t)**2*t*p[1][k]+3*(1-t)*t*t*p[2][k]+t**3*p[3][k];
 const ordinate=x=>{const p=x<=49?segments[0]:segments[1];let lo=0,hi=1;for(let i=0;i<24;i++){const t=(lo+hi)/2;if(cubic(p,t,0)<x)lo=t;else hi=t;}return Number(cubic(p,(lo+hi)/2,1).toFixed(3));};
 const xs=Array.from({length:65},(_,i)=>32+53*(1-Math.abs(i/32-1)));
 const translate=xs.map(x=>Number((x-59).toFixed(3))+" 0").join(";"),ys=xs.map(ordinate).join(";");
 s+=`<g transform="translate(0 0)">${l("M59 45V86","#71717a",.8,'stroke-dasharray="2 2"')}<circle cx="59" cy="${ordinate(59)}" r="2.4" fill="${ink}" stroke="#111113" stroke-width=".7">${still?"":'<animate attributeName="cy" values="'+ys+'" dur="8s" repeatCount="indefinite"/>'}</circle>${still?"":'<animateTransform attributeName="transform" type="translate" values="'+translate+'" dur="8s" repeatCount="indefinite"/>'}</g>`;
 // The reaction outlet explicitly accounts for CO2; no numerical yield is implied.
 s+=text(118,39,"balance",mid,7)+text(118,49,"thca",mid,7)+r(118,53,25,4,faint,"#232326",1);
 s+=`<rect x="118" y="53" width="20" height="4" rx="1" fill="#71717a">${still?"":'<animate attributeName="width" values="20;5;20" dur="8s" repeatCount="indefinite"/>'}</rect>`;
 s+=text(118,66,"thc",ink,7)+r(118,70,25,4,faint,"#232326",1)+`<rect x="118" y="70" width="5" height="4" rx="1" fill="${ink}">${still?"":'<animate attributeName="width" values="5;20;5" dur="8s" repeatCount="indefinite"/>'}</rect>`;
 s+=text(118,84,"co₂",mid,7)+l("M135 81H143",mid,.75);
 s+=r(11,99,138,27,faint,panel,3);
 s+=r(17,105,37,15,muted,"#202024",2)+text(25,115,"thca",mid,8);
 s+=l("M54 112H74M70 108L74 112L70 116",ink,1);
 s+=r(79,105,29,15,"#71717a","#242428",2)+text(85,115,"thc",ink,8);
 s+=text(111,115,"+",muted,8)+r(120,105,23,15,muted,"#202024",2)+text(122,115,"co₂",mid,8);
 return s;
}

function motif(n,still){
 const z="#52525b",m="#a1a1aa",h="#e4e4e7",d="#27272a";
 const l=(p,c=z,w=1.3)=>`<path d="${p}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
 const b=(x,y,w,t,c=z,r=4)=>`<rect x="${x}" y="${y}" width="${w}" height="${t}" rx="${r}" fill="none" stroke="${c}" stroke-width="1.3"/>`;
 const o=(x,y,r=2.5,c=m)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
 if(n==="agents")return b(12,15,136,110,d,8)+b(22,26,116,88)+l("M22 40H138M56 40V114")+[50,69,88].map((y,i)=>b(32,y,14,12,i===0?m:z,2)).join("")+l("M67 51H120M67 62H108M67 84H127M67 95H112")+l("M67 73H100",h,2.2)+o(129,33,2,h);
 if(n==="curves")return l("M18 99C47 7 112 132 142 40",h,1.8)+l("M25 31C62 105 107 10 134 110",m,1.5)+l("M18 99L47 7M112 132L142 40M25 31L62 105M107 10L134 110",d)+[[18,99],[47,7],[112,132],[142,40],[25,31],[62,105],[107,10],[134,110]].map(([x,y])=>b(x-2,y-2,4,4,m,1)).join("");
 if(n==="window")return b(13,20,134,100)+l("M13 36H147M39 36V120M39 98H147")+[22,29,36].map(x=>o(x,28,2)).join("")+b(53,46,64,47,m,0)+l("M55 54L80 49L111 65L105 88L63 87Z",h)+l("M80 49V87M55 54L105 88M63 87L111 65",m)+l("M21 48H31M21 59H31M21 70H31M21 81H31M21 92H31",m);
 if(n==="phase")return phasorArt(still);
 if(n==="dither"){let s="";for(let y=18;y<=122;y+=4)for(let x=28;x<=132;x+=4){const X=x-80,Y=y-70,r=Math.hypot(X,Y),q=Math.abs(Math.sin(x*12.9898+y*78.233)*43758.5453)%1;if(Math.abs(r-38)<9&&q<.8){const v=.25+.75*(.5+.5*Math.cos(Math.atan2(Y,X)));s+=`<rect x="${x}" y="${y}" width="2.6" height="2.6" fill="${m}" opacity="${v.toFixed(2)}">${still?"":`<animate attributeName="opacity" values="${v.toFixed(2)};${(1.05-v*.8).toFixed(2)};${v.toFixed(2)}" dur="6s" repeatCount="indefinite"/>`}</rect>`;}}return s;}
 if(n==="transport")return b(14,47,42,46)+b(104,47,42,46)+l("M56 59H104M56 81H104",m)+l("M69 55L76 59L69 63M91 77L84 81L91 85",h,1.8)+o(35,70,5,h)+o(125,70,5,h)+l("M35 47V30H125V47M35 93V110H125V93",d);
 if(n==="pdf")return b(18,30,46,80)+b(96,30,46,80,m)+l("M25 41H55M25 50H52M25 59H56M25 83H55M25 91H49")+b(26,65,28,13,d,1)+l("M103 41H135M103 50H128M103 59H135M103 83H135M103 91H130",m)+b(104,65,29,13,m,1)+l("M66 70H93M87 64L93 70L87 76",h,1.7);
 if(n==="storage"){let s="";for(let i=0;i<4;i++)s+=l(`M29 ${39+i*18}L80 ${21+i*18}L131 ${39+i*18}L80 ${57+i*18}Z`,i===0?h:z);return s+l("M29 39V93M131 39V93M80 57V111",m);}
 if(n==="trie")return l("M80 22L48 52L30 85M48 52L63 85M80 22L112 52L96 85M112 52L130 85M30 85L20 114M30 85L42 114M96 85L84 114M96 85L107 114")+[[80,22],[48,52],[112,52],[30,85],[63,85],[96,85],[130,85],[20,114],[42,114],[84,114],[107,114]].map(([x,y],i)=>o(x,y,i===0?5:3,i===0||i===5?h:m)).join("");
 if(n==="codec")return [5,2,4,1,5,3,2,4,1,3,5,2].map((v,i)=>`<rect x="${20+i*10}" y="${96-v*10}" width="6" height="${v*10}" rx="1.3" fill="${i%3===0?m:z}"/>`).join("")+l("M17 104H143M20 34L60 44L85 52L116 67L140 71",d)+l("M103 23H140L132 15M140 23L132 31",h,1.5);
 if(n==="vacuum")return b(16,22,128,96)+l("M27 34V102H134")+l("M28 44C38 52 46 67 58 79S84 93 134 97",h,1.8)+l("M28 55H134M28 76H134",d)+o(58,79,3,h)+o(118,96,2.7,m)+l("M99 33H134M112 40H134",m);
 if(n==="chemistry")return decarbArt(still);
 if(n==="dimension")return l("M31 27H129M31 21V33M129 21V33M31 22L39 27L31 32M129 22L121 27L129 32",h,1.5)+b(31,46,98,53)+l("M42 59H117M42 73H104M42 86H111",m)+l("M24 112H136M24 107V117M136 107V117")+Array.from({length:8},(_,i)=>l(`M${31+i*14} 112v${i%2?5:8}`,m,1)).join("");
 if(n==="warp")return arcfitArt(still);
 throw Error(n);
}

function nativeText(r){return `<g id="${r.id}" data-box="${r.x} ${r.y} ${r.w} ${r.h}"><text x="${r.x}" y="${r.y+r.size}" font-family="Inter,Segoe UI,Arial,sans-serif" font-size="${r.size}" font-weight="${r.weight}" fill="${r.color}" letter-spacing="${r.spacing||0}">${esc(r.value)}</text></g>`;}

async function render(p,m,mode,typography=nativeText){
 const mobile=mode==="mobile",W=p.wide?(mobile?700:1100):(mobile?360:540),H=mobile?242:200,pad=mobile?22:30,artW=p.motif==="warp"?280:160,scale=p.motif==="warp"?(mobile?.86:1.10):p.motif==="chemistry"?(mobile?.61:.91):p.motif==="phase"?(mobile?.69:1.05):p.wide?(mobile?1.2:1.03):(mobile?.61:.84),ax=W-pad-artW*scale-4,ay=mobile&&!p.wide?H-pad-140*scale:(H-140*scale)/2;
 const title=p.wide?(mobile?42:48):(mobile?(p.name.length>12?29:34):(p.name.length>12?35:40)),hw=mobile&&!p.wide?W-pad*2-12:ax-pad-16,fw=ax-pad-10;
 const label=p.footer?.[0]||(m?.authored?"last commit":"latest commit"),value=p.footer?.[1]||(m?m.date.slice(0,10).replaceAll("-",".")+" · "+m.sha.slice(0,7):"not publicly available");
 const rows=[{id:"name",x:pad,y:pad-5,w:hw,h:title+9,size:title,weight:600,color:"#f4f4f5",spacing:-1.45,value:p.name},{id:"description",x:pad,y:pad+title+7,w:hw,h:31,size:mobile?17:19,weight:400,color:"#a1a1aa",spacing:-.25,value:p.desc},{id:"commit-label",x:pad,y:H-pad-46,w:fw,h:20,size:13,weight:500,color:"#a1a1aa",value:label},{id:"commit-value",x:pad,y:H-pad-24,w:fw,h:23,size:16,weight:500,color:"#d4d4d8",spacing:-.1,value}];
 for(const r of rows)if(r.x<0||r.y<0||r.w<=0||r.x+r.w>W||r.y+r.h>H)throw Error("out of frame "+p.repo);
 return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="title desc"><title id="title">${esc(p.name)}</title><desc id="desc">${esc(p.desc+"; "+label+" "+value)}</desc><rect id="frame" x=".75" y=".75" width="${W-1.5}" height="${H-1.5}" rx="15" fill="#101010" stroke="#27272a" stroke-width="1.5"/>${(await Promise.all(rows.map(typography))).join("")}<g id="art" transform="translate(${ax} ${ay}) scale(${scale})">${motif(p.motif,mode!=="desktop")}</g><path d="M${W-29} 22h8v8m0-8l-10 10" fill="none" stroke="#71717a" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>\n`;
}

function readme(projects){
 const hero='<a href="https://thedabcorner.site"><picture><source media="(prefers-reduced-motion: reduce)" srcset="assets/profile-static.svg"><img src="assets/profile.svg" alt="jackson cummings — software · science · design" width="100%"></picture></a>';
 const pic=p=>`<a href="${p.url}"><picture><source media="(max-width: 600px)" srcset="${asset(p,"mobile")}">${modes(p).includes("still")?`<source media="(prefers-reduced-motion: reduce)" srcset="${asset(p,"still")}">`:""}<img src="${asset(p,"desktop")}" alt="${esc(p.name+" — "+p.desc)}" width="${p.wide?"100%":"49%"}"></picture></a>`;
 const rows=[hero];let r=[];for(const p of projects){if(p.wide){if(r.length){rows.push(r.join(" "));r=[];}rows.push(pic(p));}else{r.push(pic(p));if(r.length===2){rows.push(r.join(" "));r=[];}}}if(r.length)rows.push(r.join(" "));rows.push('<a href="https://wakatime.com"><picture><source media="(max-width: 600px)" srcset="assets/stats/waka-mobile.svg"><img src="assets/stats/waka.svg" alt="WakaTime — tracked coding activity" width="100%"></picture></a>','<a href="https://github.com/thelabcorner?tab=repositories"><picture><source media="(max-width: 600px)" srcset="assets/stats/github-mobile.svg"><img src="assets/stats/github.svg" alt="GitHub — public portfolio metrics" width="100%"></picture></a>');return rows.map(x=>`<p align="center">${x}</p>`).join("\n\n")+"\n";
}
export {asset,modes,render,readme};
