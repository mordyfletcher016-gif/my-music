// Draws the lock screen pictures (3 places x 12 moments) and the app icons with scene.js: node tools/make_scenes.js (needs Playwright)
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');const ROOT=path.join(__dirname,'..');
(async()=>{const b=await chromium.launch(),p=await b.newPage();await p.addScriptTag({path:path.join(ROOT,'scene.js')});
const shot=async(file,w,px,beat,o,type)=>{const u=await p.evaluate(([w,px,beat,o,type])=>{const a=document.createElement('canvas');a.width=a.height=w;Arcade.draw(a.getContext('2d'),w,w,beat,o);const c=document.createElement('canvas');c.width=c.height=px;const x=c.getContext('2d');x.imageSmoothingEnabled=false;x.drawImage(a,0,0,px,px);return c.toDataURL(type,.9)},[w,px,beat,o,type]);fs.writeFileSync(path.join(ROOT,file),Buffer.from(u.split(',')[1],'base64'))};
for(let q=0;q<3;q++)for(let i=0;i<12;i++)await shot(`art/${q}-${i}.jpg`,96,768,i*2.25,{place:q,sky:[0,1,2,3][Math.floor(i/3)],size:1.7},'image/jpeg');
// the icon: a runner in front of a sunset, on a 36 x 36 grid
await p.addScriptTag({content:`function icon(px){const N=36,c=document.createElement('canvas');c.width=c.height=N;const x=c.getContext('2d'),R=(a,b,w,h,col)=>{x.fillStyle=col;x.fillRect(Math.round(a),Math.round(b),Math.round(w),Math.round(h))};
const path=(q,t,col)=>{for(let k=1;k<q.length;k++){const[a,b]=q[k-1],[e,d]=q[k],n=Math.ceil(Math.max(Math.abs(e-a),Math.abs(d-b)))||1;for(let i=0;i<=n;i++)R(6+a+(e-a)*i/n-t/2,4+b+(d-b)*i/n-t/2,t,t,col)}};
['#3a1a78','#8a2a8c','#e8476a','#ffa14a'].forEach((k,i)=>R(0,i*8,N,9,k));for(let y=-13;y<13;y++)for(let i=-13;i<13;i++)if((i+.5)**2+(y+.5)**2<169)R(18+i,17+y,1,1,'#ffe600');
[21,24,27].forEach((y,i)=>R(0,y,N,1,i?'#ffa14a':'#e8476a'));R(0,31,N,5,'#1b0c40');R(0,31,N,1,'#ff5ca8');
path([[14,9],[18.5,12.5],[22.5,9.5]],2.6,'#d98a52');path([[11.5,17],[6.5,20],[1.5,18]],3.2,'#1f74c4');R(5,19.5,3,5,'#c9c9d8');path([[12,17],[18,19.5],[17.5,25]],3.4,'#3ba7ff');R(22,29,6,3,'#fff');path([[14.5,8.5],[12,16]],5,'#ff3131');path([[13.5,9],[7.5,11.5],[5,8]],2.6,'#ffb27a');
R(19,3,7,7,'#ffb27a');R(18,2,7,3,'#24104a');R(18,3,2,5,'#24104a');R(18,5,8,1.5,'#fff');R(15,5,3,1,'#fff');R(13,6,3,1,'#fff');
const big=document.createElement('canvas'),o=document.createElement('canvas');big.width=big.height=N*30;const y=big.getContext('2d');y.imageSmoothingEnabled=false;y.drawImage(c,0,0,N*30,N*30);o.width=o.height=px;const z=o.getContext('2d');z.imageSmoothingQuality='high';z.drawImage(px%N?big:c,0,0,px,px);if(!(px%N)){z.imageSmoothingEnabled=false;z.drawImage(c,0,0,px,px)}return o.toDataURL('image/png')}`});
for(const n of[180,192,512])fs.writeFileSync(path.join(ROOT,`runner-${n}.png`),Buffer.from((await p.evaluate(n=>icon(n),n)).split(',')[1],'base64'));
await b.close()})();
