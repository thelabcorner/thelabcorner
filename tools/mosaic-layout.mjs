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

function modes(p){return ["desktop","mobile",...(["phase","dither"].includes(p.motif)?["still"]:[])];}

function motif(n,still){
 const z="#52525b",m="#a1a1aa",h="#e4e4e7",d="#27272a";
 const l=(p,c=z,w=1.3)=>`<path d="${p}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
 const b=(x,y,w,t,c=z,r=4)=>`<rect x="${x}" y="${y}" width="${w}" height="${t}" rx="${r}" fill="none" stroke="${c}" stroke-width="1.3"/>`;
 const o=(x,y,r=2.5,c=m)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
 if(n==="agents")return b(12,15,136,110,d,8)+b(22,26,116,88)+l("M22 40H138M56 40V114")+[50,69,88].map((y,i)=>b(32,y,14,12,i===0?m:z,2)).join("")+l("M67 51H120M67 62H108M67 84H127M67 95H112")+l("M67 73H100",h,2.2)+o(129,33,2,h);
 if(n==="curves")return l("M18 99C47 7 112 132 142 40",h,1.8)+l("M25 31C62 105 107 10 134 110",m,1.5)+l("M18 99L47 7M112 132L142 40M25 31L62 105M107 10L134 110",d)+[[18,99],[47,7],[112,132],[142,40],[25,31],[62,105],[107,10],[134,110]].map(([x,y])=>b(x-2,y-2,4,4,m,1)).join("");
 if(n==="window")return b(13,20,134,100)+l("M13 36H147M39 36V120M39 98H147")+[22,29,36].map(x=>o(x,28,2)).join("")+b(53,46,64,47,m,0)+l("M55 54L80 49L111 65L105 88L63 87Z",h)+l("M80 49V87M55 54L105 88M63 87L111 65",m)+l("M21 48H31M21 59H31M21 70H31M21 81H31M21 92H31",m);
 if(n==="phase")return `<g fill="none" stroke="${z}" stroke-width="1.2"><circle cx="80" cy="70" r="45"/><circle cx="80" cy="70" r="31"/><path d="M22 70H138M80 12V128" stroke-dasharray="2 5"/></g><g transform="translate(80 70)"><g>${l("M0 0H45",m)}${o(45,0,4,h)}${still?"":'<animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="9s" repeatCount="indefinite"/>'}</g></g>`+o(80,70,3,h);
 if(n==="dither"){let s="";for(let y=18;y<=122;y+=4)for(let x=28;x<=132;x+=4){const X=x-80,Y=y-70,r=Math.hypot(X,Y),q=Math.abs(Math.sin(x*12.9898+y*78.233)*43758.5453)%1;if(Math.abs(r-38)<9&&q<.8){const v=.25+.75*(.5+.5*Math.cos(Math.atan2(Y,X)));s+=`<rect x="${x}" y="${y}" width="2.6" height="2.6" fill="${m}" opacity="${v.toFixed(2)}">${still?"":`<animate attributeName="opacity" values="${v.toFixed(2)};${(1.05-v*.8).toFixed(2)};${v.toFixed(2)}" dur="6s" repeatCount="indefinite"/>`}</rect>`;}}return s;}
 if(n==="transport")return b(14,47,42,46)+b(104,47,42,46)+l("M56 59H104M56 81H104",m)+l("M69 55L76 59L69 63M91 77L84 81L91 85",h,1.8)+o(35,70,5,h)+o(125,70,5,h)+l("M35 47V30H125V47M35 93V110H125V93",d);
 if(n==="pdf")return b(18,30,46,80)+b(96,30,46,80,m)+l("M25 41H55M25 50H52M25 59H56M25 83H55M25 91H49")+b(26,65,28,13,d,1)+l("M103 41H135M103 50H128M103 59H135M103 83H135M103 91H130",m)+b(104,65,29,13,m,1)+l("M66 70H93M87 64L93 70L87 76",h,1.7);
 if(n==="storage"){let s="";for(let i=0;i<4;i++)s+=l(`M29 ${39+i*18}L80 ${21+i*18}L131 ${39+i*18}L80 ${57+i*18}Z`,i===0?h:z);return s+l("M29 39V93M131 39V93M80 57V111",m);}
 if(n==="trie")return l("M80 22L48 52L30 85M48 52L63 85M80 22L112 52L96 85M112 52L130 85M30 85L20 114M30 85L42 114M96 85L84 114M96 85L107 114")+[[80,22],[48,52],[112,52],[30,85],[63,85],[96,85],[130,85],[20,114],[42,114],[84,114],[107,114]].map(([x,y],i)=>o(x,y,i===0?5:3,i===0||i===5?h:m)).join("");
 if(n==="codec")return [5,2,4,1,5,3,2,4,1,3,5,2].map((v,i)=>`<rect x="${20+i*10}" y="${96-v*10}" width="6" height="${v*10}" rx="1.3" fill="${i%3===0?m:z}"/>`).join("")+l("M17 104H143M20 34L60 44L85 52L116 67L140 71",d)+l("M103 23H140L132 15M140 23L132 31",h,1.5);
 if(n==="vacuum")return b(16,22,128,96)+l("M27 34V102H134")+l("M28 44C38 52 46 67 58 79S84 93 134 97",h,1.8)+l("M28 55H134M28 76H134",d)+o(58,79,3,h)+o(118,96,2.7,m)+l("M99 33H134M112 40H134",m);
 if(n==="chemistry")return b(22,20,116,100)+l("M22 41H138")+l("M35 87C49 87 48 58 64 58S82 87 98 87S117 66 126 61",h,1.7)+l("M35 98H126M35 50V98",d)+o(64,58,3,h)+o(98,87,3,m)+l("M35 31H54M91 31H126",m);
 if(n==="dimension")return l("M31 27H129M31 21V33M129 21V33M31 22L39 27L31 32M129 22L121 27L129 32",h,1.5)+b(31,46,98,53)+l("M42 59H117M42 73H104M42 86H111",m)+l("M24 112H136M24 107V117M136 107V117")+Array.from({length:8},(_,i)=>l(`M${31+i*14} 112v${i%2?5:8}`,m,1)).join("");
 if(n==="warp"){let s=l("M18 41H65V103H18Z")+l("M91 41Q115 28 142 41L136 103Q115 92 97 103Z",h,1.6)+l("M72 72H86M81 67L86 72L81 77",m,1.6);for(let j=1;j<4;j++){const y=41+j*15.5,x=18+j*11.75;s+=l(`M18 ${y}H65`,d)+l(`M${91+j*1.5} ${y}Q115 ${y-12+j} ${142-j*1.5} ${y}`,m)+l(`M${x} 41V103`,d)+l(`M${91+j*12.75} ${41-8*Math.sin(j*Math.PI/4)}L${97+j*9.75} ${103-7*Math.sin(j*Math.PI/4)}`,m);}return s;}
 throw Error(n);
}

function nativeText(r){return `<g id="${r.id}" data-box="${r.x} ${r.y} ${r.w} ${r.h}"><text x="${r.x}" y="${r.y+r.size}" font-family="Inter,Segoe UI,Arial,sans-serif" font-size="${r.size}" font-weight="${r.weight}" fill="${r.color}" letter-spacing="${r.spacing||0}">${esc(r.value)}</text></g>`;}

async function render(p,m,mode,typography=nativeText){
 const mobile=mode==="mobile",W=p.wide?(mobile?700:1100):(mobile?360:540),H=mobile?242:200,pad=mobile?22:30,scale=p.wide?(mobile?1.2:1.03):(mobile?.61:.84),ax=W-pad-160*scale-4,ay=mobile&&!p.wide?H-pad-140*scale:(H-140*scale)/2;
 const title=p.wide?(mobile?42:48):(mobile?(p.name.length>12?29:34):(p.name.length>12?35:40)),hw=mobile&&!p.wide?W-pad*2-12:ax-pad-16,fw=ax-pad-10;
 const label=p.footer?.[0]||(m?.authored?"last commit":"latest commit"),value=p.footer?.[1]||(m?m.date.slice(0,10).replaceAll("-",".")+" · "+m.sha.slice(0,7):"not publicly available");
 const rows=[{id:"name",x:pad,y:pad-5,w:hw,h:title+9,size:title,weight:600,color:"#f4f4f5",spacing:-1.45,value:p.name},{id:"description",x:pad,y:pad+title+7,w:hw,h:31,size:mobile?17:19,weight:400,color:"#a1a1aa",spacing:-.25,value:p.desc},{id:"commit-label",x:pad,y:H-pad-46,w:fw,h:20,size:13,weight:500,color:"#a1a1aa",value:label},{id:"commit-value",x:pad,y:H-pad-24,w:fw,h:23,size:16,weight:500,color:"#d4d4d8",spacing:-.1,value}];
 for(const r of rows)if(r.x<0||r.y<0||r.w<=0||r.x+r.w>W||r.y+r.h>H)throw Error("out of frame "+p.repo);
 return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="title desc"><title id="title">${esc(p.name)}</title><desc id="desc">${esc(p.desc+"; "+label+" "+value)}</desc><rect id="frame" x=".75" y=".75" width="${W-1.5}" height="${H-1.5}" rx="15" fill="#101010" stroke="#27272a" stroke-width="1.5"/>${(await Promise.all(rows.map(typography))).join("")}<g id="art" transform="translate(${ax} ${ay}) scale(${scale})">${motif(p.motif,mode!=="desktop")}</g><path d="M${W-29} 22h8v8m0-8l-10 10" fill="none" stroke="#71717a" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>\n`;
}

function readme(projects){
 const hero='<a href="https://thedabcorner.site"><picture><source media="(prefers-reduced-motion: reduce)" srcset="assets/profile-still.svg"><img src="assets/profile.svg" alt="jackson cummings — software · science · design" width="100%"></picture></a>';
 const pic=p=>`<a href="${p.url}"><picture><source media="(max-width: 600px)" srcset="${asset(p,"mobile")}">${modes(p).includes("still")?`<source media="(prefers-reduced-motion: reduce)" srcset="${asset(p,"still")}">`:""}<img src="${asset(p,"desktop")}" alt="${esc(p.name+" — "+p.desc)}" width="${p.wide?"100%":"49%"}"></picture></a>`;
 const rows=[hero];let r=[];for(const p of projects){if(p.wide){if(r.length){rows.push(r.join(" "));r=[];}rows.push(pic(p));}else{r.push(pic(p));if(r.length===2){rows.push(r.join(" "));r=[];}}}if(r.length)rows.push(r.join(" "));return rows.map(x=>`<p align="center">${x}</p>`).join("\n\n")+"\n";
}
export {asset,modes,render,readme};
