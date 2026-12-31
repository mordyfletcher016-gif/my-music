// Draws the lock screen pictures (3 places x 12 moments) and the app icons with scene.js: node tools/make_scenes.js (needs Playwright)
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');const ROOT=path.join(__dirname,'..');
(async()=>{const b=await chromium.launch(),p=await b.newPage();await p.addScriptTag({path:path.join(ROOT,'scene.js')});
const shot=async(file,w,px,beat,o,type)=>{const u=await p.evaluate(([w,px,beat,o,type])=>{const a=document.createElement('canvas');a.width=a.height=w;Arcade.draw(a.getContext('2d'),w,w,beat,o);const c=document.createElement('canvas');c.width=c.height=px;const x=c.getContext('2d');x.imageSmoothingEnabled=false;x.drawImage(a,0,0,px,px);return c.toDataURL(type,.9)},[w,px,beat,o,type]);fs.writeFileSync(path.join(ROOT,file),Buffer.from(u.split(',')[1],'base64'))};
for(let q=0;q<3;q++)for(let i=0;i<12;i++)await shot(`art/${q}-${i}.jpg`,96,768,i*2.25,{place:q,sky:[0,1,2,3][Math.floor(i/3)],size:1.7},'image/jpeg');
for(const n of[180,192,512])await shot(`runner-${n}.png`,n===180?36:32,n,0,{bare:true,sky:2,size:n===180?.95:.85},'image/png');
await b.close()})();
