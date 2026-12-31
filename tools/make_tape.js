// Draws the lock screen pictures and icons for tape/: node tools/make_tape.js (needs Playwright)
const {chromium}=require('playwright'),path=require('path'),OUT=path.join(__dirname,'../tape');
function runner(p,shirt){// jointed figure, angles from straight down, forwards is positive
 const a=2*Math.PI*p,P=(x,y,g,l)=>[x+Math.sin(g)*l,y+Math.cos(g)*l],hipY=560-14*Math.abs(Math.sin(a)),hip=[384,hipY],neck=[404,hipY-138];
 const leg=q=>{const t=.75*Math.sin(q)+.12,k=P(...hip,t,88),bend=.25+1.15*Math.max(0,Math.cos(q+.5)),f=P(...k,t-bend,88);return[k,f,P(...f,t-bend+1.45,30)]};
 const arm=q=>{const t=.8*Math.sin(q),e=P(neck[0]-3,neck[1]+14,t,60);return[e,P(...e,t+1.6,54)]};
 const L=(pts,c,w)=>`<polyline points="${pts.map(x=>x.map(v=>v.toFixed(1)).join()).join(' ')}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
 const sk='#a85c42',far='#7d4132',l1=leg(a),l2=leg(a+Math.PI),a1=arm(a+Math.PI),a2=arm(a),s=[neck[0]-3,neck[1]+14];
 const shorts=(l,c)=>L([hip,[hip[0]+(l[0][0]-hip[0])*.55,hip[1]+(l[0][1]-hip[1])*.55]],c,42),shoe=(l,c)=>L([l[1],l[2]],c,20);
 return`<ellipse cx="392" cy="748" rx="100" ry="11" fill="#000" opacity=".28"/>`+L([s,...a2],far,19)+L([hip,l2[0],l2[1]],far,26)+shorts(l2,'#160a1c')+shoe(l2,'#e8def8')+L([hip,l1[0],l1[1]],sk,28)+shorts(l1,'#2a1430')+shoe(l1,'#fff')
 +L([hip,neck],shirt,56)+L([[neck[0]-3,neck[1]-4],[neck[0]+6,neck[1]-32]],sk,22)+`<circle cx="${neck[0]+12}" cy="${neck[1]-62}" r="33" fill="${sk}"/><path d="M${neck[0]-22} ${neck[1]-60}a34 34 0 0 1 66-14q-34 2-42 26-10 22-24-12z" fill="#1c0a38"/><path d="M${neck[0]-20} ${neck[1]-70}q30-10 62-6" stroke="#ff9fc6" stroke-width="9" fill="none"/>`+L([s,...a1],sk,21)}
const LOOK=[['#0fb5ae','#ffd400','#ff7a1a','#e6227a','#3b1470'],['#e6227a','#0fb5ae','#ffd400','#ff7a1a','#2a0d57'],['#ffd400','#e6227a','#8a4be0','#0fb5ae','#2a0d57']];
const scene=(q,i,px,big)=>{const[a,b,c,d,e]=LOOK[q],o=260+Math.sin(i/12*2*Math.PI)*60,band=(y,col,h=78)=>`<path d="M-50 ${y+110}L820 ${y-110}V${y-110+h}L-50 ${y+110+h}z" fill="${col}"/>`;
 return`<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" viewBox="0 0 768 768" style="display:block"><rect width="768" height="768" fill="${a}"/>${band(o,b)}${band(o+76,c)}${band(o+152,d)}${band(o+228,e,900)}<g transform="${big?'translate(-66 -178) scale(1.16)':'translate(0 -40)'}">${runner((i*5%12)/12+.04,q===1?'#ffd400':'#e6227a').replace(/<ellipse[^>]*>/,'')}</g></svg>`};
(async()=>{const b=await chromium.launch(),p=await b.newPage(),shot=async(f,px,html,o)=>{await p.setViewportSize({width:px,height:px});await p.setContent('<body style="margin:0">'+html);await p.screenshot({path:path.join(OUT,f),...o})};
for(let q=0;q<3;q++)for(let i=0;i<12;i++)await shot(`art/${q}-${i}.jpg`,768,scene(q,i,768),{type:'jpeg',quality:82});
for(const n of[180,192,512])await shot(`runner-${n}.png`,n,scene(0,5,n,true));await b.close()})();
