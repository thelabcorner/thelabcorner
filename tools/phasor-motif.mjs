import {readFileSync} from 'node:fs';
const data=JSON.parse(readFileSync(new URL('./phasor-motif-data.json',import.meta.url),'utf8'));
const ink='#e4e4e7',muted='#71717a',line='#36363c',soft='#52525b',accent='#b9d2dd',panel='#17171a';
const rect=(x,y,w,h,fill,stroke='none',rx=2)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+rx+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width=".7"/>';
const path=(d,stroke=line,w=.7,extra='')=>'<path d="'+d+'" fill="none" stroke="'+stroke+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round" '+extra+'/>';
const dot=(x,y,r,fill)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'"/>';
const label=(x,y,s,fill=muted,size=7,weight=500)=>'<text x="'+x+'" y="'+y+'" fill="'+fill+'" font-family="Inter,Arial,sans-serif" font-size="'+size+'" font-weight="'+weight+'">'+s+'</text>';
const diamond=(x,y,r=2.2,fill=accent)=>'<path d="M'+x+' '+(y-r)+'l'+r+' '+r+' -'+r+' '+r+' -'+r+' -'+r+'z" fill="'+fill+'"/>';
const fmt=n=>+n.toFixed(2);
export function phasorArt(still=false){
 // Motion is compiler output, not decorative free-running animation. The
 // timeline reads the actual serialized knot positions from the same payload.
 const wire=still?data.wire.replace(/<animate\b[^>]*\/>/g,''):data.wire;
 let s=rect(1,1,188,138,'#111113','#3a3a40',7)+rect(2,2,186,17,'#1d1d21','none',6)+path('M1 19H189');
 s+=dot(10,10,1.7,accent)+dot(16,10,1.7,soft)+dot(22,10,1.7,soft)+label(33,12.5,'motion studio', '#b5b5bc',7.5)+label(145,12.5,'SVG',accent,7.5,600);
 s+=rect(174,6,8,8,'none',soft,1)+path('M176 10h4m-2-2v4',muted,.6);
 // Viewport: 16 shared vertices and 32 projected edges.
 s+=rect(5,23,114,79,panel,line,3)+rect(123,23,62,79,panel,line,3);
 s+=path('M13 33H111M13 49H111M13 65H111M13 81H111M13 97H111M22 27V98M42 27V98M62 27V98M82 27V98M102 27V98','#26262a',.55);
 s+=path('M62 28V96M11 62H113','#44444a',.6,'stroke-dasharray="1.5 3"');
 s+=path('M10 33V28H15M109 28H114V33M10 92V97H15M109 97H114V92',soft,.8);
 s+='<g transform="translate(7 24.5)">'+wire+'</g>';
 s+=rect(9,27,22,11,'#1d1d21','#414148',2)+label(12,34.7,'4D',accent,7.2,600);
 s+=label(9,98,'perspective',muted,6.3)+dot(111,95,1.7,accent);
 // Compiler inspector: source keyframes -> native SVG output.
 s+=label(129,33,'WAAPI',ink,7.6,600)+path('M129 40H178',soft,.7);
 s+=diamond(132,40,2,muted)+diamond(153,40,2.4,accent)+diamond(175,40,2,muted);
 s+=path('M153 45V51M150 48L153 51L156 48',accent,.85);
 s+=rect(129,55,50,19,'#202024','#414148',2)+label(133,63.4,'&lt;animate&gt;',accent,7,600)+path('M133 68H159M162 68H174',soft,.9);
 s+=label(129,84,'16 vertices',muted,6.8)+label(129,94,'32 edges',muted,6.8);
 // A compact time ruler, one geometry channel and real compiler knots.
 s+=rect(5,106,180,28,'#161619',line,3)+path('M10 116H180M10 128H180','#303036',.65);
 for(let i=0;i<=24;i++){const x=fmt(13+i*164/24);s+=path('M'+x+' 108v'+(i%6===0?5:2.5),i%6===0?muted:soft,.6);}
 s+=path('M13 122H177',soft,.7);
 for(const t of data.knots){const x=fmt(13+t*164);s+=path('M'+x+' 120v4','#777982',.55);}
 for(let i=0;i<5;i++)s+=diamond(13+i*41,122,1.9,accent);
 s+=label(11,132,'0s',muted,5.8)+label(160,132,'4.8s',muted,5.8);
 s+='<rect id="playhead" x="13" y="108" width="1" height="24" rx=".5" fill="'+ink+'">'+(still?'':data.playhead)+'</rect>';
 return s;
}
