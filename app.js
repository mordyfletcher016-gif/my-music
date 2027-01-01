// The whole app. Both versions share it: index.html (arcade) and tape/index.html (workout tape). Each page sets SKIN first.
{
const SKIN=window.SKIN,KEY=SKIN.store;
const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';');
const fmt=s=>isFinite(s)?Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0'):'0:00';
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const ico=d=>`<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const I={play:'<path d="M7 4h3v2h3v2h3v2h3v4h-3v2h-3v2h-3v2H7z"/>',pause:'<path d="M6 4h4v16H6zM14 4h4v16h-4z"/>',prev:'<path d="M19 4h-3v2h-3v2h-3v2H8V4H5v16h3v-6h2v2h3v2h3v2h3z"/>',next:'<path d="M5 4h3v2h3v2h3v2h2V4h3v16h-3v-6h-2v2h-3v2H8v2H5z"/>',shuf:'<path d="M3 7h4l9 10h5M3 17h4l3-3.300M13 10.300 16 7h5M18 4l3 3-3 3M18 14l3 3-3 3"/>',rep:'<path d="M4 11V8a2 2 0 0 1 2-2h13M16 3l3 3-3 3M20 13v3a2 2 0 0 1-2 2H5M8 21l-3-3 3-3"/>',one:'<path d="M11 10.500l1.500-1V15"/>',like:'<path d="M5 5h5v2h4V5h5v3h2v5h-2v2h-2v2h-2v2h-2v2h-2v-2H9v-2H7v-2H5v-2H3V8h2z"/>',more:'<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3.500"/>'};
Object.assign(I,SKIN.icons);
$('ctl').innerHTML=`<button id="mini" aria-label="Show what is playing"><b id="mt"></b><small id="ma"></small></button><button class="ic" id="shuf" aria-label="Shuffle">${ico(I.shuf)}</button><button class="ic" id="prev" aria-label="Previous song">${ico(I.prev)}</button><button class="ic" id="play" aria-label="Play">${ico(I.play)}</button><button class="ic" id="next" aria-label="Next song">${ico(I.next)}</button><button class="ic" id="rep"></button>`;

// ---------- storage ----------
let idb=null;const mem=new Map();
const openDB=()=>new Promise(r=>{try{const q=indexedDB.open(KEY+'my-music',1);q.onupgradeneeded=()=>['songs','files','kv'].forEach(s=>q.result.createObjectStore(s));q.onsuccess=()=>r(q.result);q.onerror=q.onblocked=()=>r(null)}catch{r(null)}});
const tx=(store,mode,f)=>new Promise((ok,no)=>{const t=idb.transaction(store,mode),q=f(t.objectStore(store));t.oncomplete=()=>ok(q.result);t.onerror=t.onabort=()=>no(t.error||q.error)});
const put=async(s,k,v)=>{if(idb)return tx(s,'readwrite',o=>o.put(v,k));mem.set(s+k,v)};
const get=async(s,k)=>idb?tx(s,'readonly',o=>o.get(k)):mem.get(s+k);
const del=async(s,k)=>{if(idb)return tx(s,'readwrite',o=>o.delete(k));mem.delete(s+k)};
const saveSong=s=>!songs.includes(s)?Promise.resolve():put('songs',s.id,s).catch(()=>toast('Could not save that change'));
const saveLists=()=>put('kv','lists',lists).catch(()=>toast('Could not save your playlists'));

// ---------- pacer music: original tracks where one beat is one footstep ----------
// styles: name, where it comes from, download size in MB, then three colours for its record label
const VIBES={mix:['Original mix','Electronic',61],world:['World mix','All 16 styles',218],party:['Party','Big hooks',14,'#e6227a','#ffe600','#210d22'],pop:['Synth pop','80s style',14,'#7a1fa2','#7be9ff','#210d22'],disco:['Disco','70s style',14,'#ff8a1c','#4a148c','#fff'],cumbia:['Cumbia','Colombia',13,'#ffd23f','#c8102e','#fff'],amapiano:['Amapiano','South Africa',13,'#0b7a3b','#ffb81c','#210d22'],bollywood:['Bollywood','India',13,'#ff7a1c','#8a0f5c','#fff'],flamenco:['Flamenco','Spain',13,'#c8102e','#210d22','#ffd23f'],balkan:['Balkan','South-east Europe',13,'#1f4fa8','#ffd23f','#210d22'],highlife:['Highlife','Ghana',13,'#0b6e4f','#ffcf33','#210d22'],reggae:['Reggae','Jamaica',14,'#0b7a3b','#ffd23f','#210d22'],soca:['Soca','Trinidad',14,'#d8112f','#fff','#210d22'],afrobeats:['Afrobeats','Nigeria',14,'#ffd23f','#0a6b43','#fff'],samba:['Samba','Brazil',14,'#12924a','#ffe14d','#17307a'],salsa:['Salsa','Cuba',14,'#17479e','#ff8fa8','#210d22'],bhangra:['Bhangra','Punjab',14,'#ff8a1f','#c2185b','#fff'],arabic:['Arabic pop','Middle East',14,'#0f6e78','#f2cf8d','#210d22'],celtic:['Celtic reel','Ireland',14,'#0f5a3c','#ff9a3c','#210d22'],japan:['Festival drums','Japan',14,'#fff','#d0142c','#fff'],hiphop:['Hip-hop','United States',14,'#2b2b38','#8fd3ff','#210d22']};
const PACERS=[
{id:'100-a',bpm:100,t:'Slow Morning',dur:153.6},
{id:'100-b',bpm:100,t:'Park Bench',dur:153.6},
{id:'110-a',bpm:110,t:'Window Shopping',dur:157.1},
{id:'110-b',bpm:110,t:'Long Way Home',dur:157.1},
{id:'120-a',bpm:120,t:'Dog Walk',dur:160.0},
{id:'120-b',bpm:120,t:'Sunday Best',dur:160.0},
{id:'130-a',bpm:130,t:'First Light',dur:162.5},
{id:'130-b',bpm:130,t:'Porch Steps',dur:162.5},
{id:'135-a',bpm:135,t:'Easy Does It',dur:156.4},
{id:'135-b',bpm:135,t:'Paper Kites',dur:156.4},
{id:'140-a',bpm:140,t:'Loose Laces',dur:164.6},
{id:'140-b',bpm:140,t:'Milk Round',dur:164.6},
{id:'145-a',bpm:145,t:'Towpath',dur:158.9},
{id:'145-b',bpm:145,t:'Lemon Squash',dur:158.9},
{id:'150-a',bpm:150,t:'Second Wind',dur:153.6},
{id:'150-b',bpm:150,t:'Market Day',dur:153.6},
{id:'155-a',bpm:155,t:'Long Shadows',dur:161.0},
{id:'155-b',bpm:155,t:'Pocket Change',dur:161.0},
{id:'160-a',bpm:160,t:'Green Lights',dur:156.0},
{id:'160-b',bpm:160,t:'Bridge Repeat',dur:156.0},
{id:'165-a',bpm:165,t:'River Loop',dur:162.9},
{id:'165-b',bpm:165,t:'Hot Pavement',dur:162.9},
{id:'170-a',bpm:170,t:'Clean Air',dur:158.1},
{id:'170-b',bpm:170,t:'Rail Line',dur:158.1},
{id:'175-a',bpm:175,t:'Negative Split',dur:164.6},
{id:'175-b',bpm:175,t:'Arcade Mile',dur:164.6},
{id:'180-a',bpm:180,t:'One Eighty',dur:160.0},
{id:'180-b',bpm:180,t:'Fast Feet',dur:160.0},
{id:'185-a',bpm:185,t:'Downhill',dur:155.7},
{id:'185-b',bpm:185,t:'Tailwind',dur:155.7},
{id:'190-a',bpm:190,t:'Bell Lap',dur:161.7},
{id:'190-b',bpm:190,t:'Red Shoes',dur:161.7},
{id:'195-a',bpm:195,t:'Last Hundred',dur:157.5},
{id:'195-b',bpm:195,t:'Finish Line',dur:157.5},
{id:'210-a',bpm:210,t:'Final Kick',dur:164.6},
{id:'210-b',bpm:210,t:'Spikes On',dur:164.6},
{id:'225-a',bpm:225,t:'Photo Finish',dur:162.1},
{id:'225-b',bpm:225,t:'Lane Four',dur:162.1},
{id:'240-a',bpm:240,t:'Flat Out',dur:160.0},
{id:'240-b',bpm:240,t:'Starting Gun',dur:160.0},
{id:'reggae-100',bpm:100,t:'Veranda',dur:192.0,v:'reggae'},
{id:'reggae-115',bpm:115,t:'Easy Skanking Lane',dur:200.3,v:'reggae'},
{id:'reggae-135',bpm:135,t:'Kingston Morning',dur:199.1,v:'reggae'},
{id:'reggae-150',bpm:150,t:'One Drop Road',dur:192.0,v:'reggae'},
{id:'reggae-165',bpm:165,t:'Blue Mountain',dur:197.8,v:'reggae'},
{id:'reggae-180',bpm:180,t:'Yard to Yard',dur:192.0,v:'reggae'},
{id:'reggae-195',bpm:195,t:'Hellshire Sunset',dur:196.9,v:'reggae'},
{id:'reggae-215',bpm:215,t:'Negril Dash',dur:196.5,v:'reggae'},
{id:'reggae-240',bpm:240,t:'Champs Day',dur:192.0,v:'reggae'},
{id:'soca-100',bpm:100,t:'Beach Lime',dur:192.0,v:'soca'},
{id:'soca-115',bpm:115,t:'Doubles and Sun',dur:200.3,v:'soca'},
{id:'soca-135',bpm:135,t:'Savannah Sun',dur:199.1,v:'soca'},
{id:'soca-150',bpm:150,t:'Road March',dur:192.0,v:'soca'},
{id:'soca-165',bpm:165,t:'Pan Yard',dur:197.8,v:'soca'},
{id:'soca-180',bpm:180,t:'Maracas Bay',dur:192.0,v:'soca'},
{id:'soca-195',bpm:195,t:'Carnival Tuesday',dur:196.9,v:'soca'},
{id:'soca-215',bpm:215,t:'Jump Up',dur:196.5,v:'soca'},
{id:'soca-240',bpm:240,t:'Last Lap',dur:192.0,v:'soca'},
{id:'afrobeats-100',bpm:100,t:'Evening Breeze',dur:192.0,v:'afrobeats'},
{id:'afrobeats-115',bpm:115,t:'Bar Beach Stroll',dur:200.3,v:'afrobeats'},
{id:'afrobeats-135',bpm:135,t:'Lagos Lights',dur:199.1,v:'afrobeats'},
{id:'afrobeats-150',bpm:150,t:'Palm Wine Mile',dur:192.0,v:'afrobeats'},
{id:'afrobeats-165',bpm:165,t:'Third Mainland',dur:197.8,v:'afrobeats'},
{id:'afrobeats-180',bpm:180,t:'Harmattan',dur:192.0,v:'afrobeats'},
{id:'afrobeats-195',bpm:195,t:'Danfo Dash',dur:196.9,v:'afrobeats'},
{id:'afrobeats-215',bpm:215,t:'Eko Express',dur:196.5,v:'afrobeats'},
{id:'afrobeats-240',bpm:240,t:'Full Throttle',dur:192.0,v:'afrobeats'},
{id:'samba-100',bpm:100,t:'Cafezinho',dur:192.0,v:'samba'},
{id:'samba-115',bpm:115,t:'Calcadao',dur:200.3,v:'samba'},
{id:'samba-135',bpm:135,t:'Ladeira',dur:199.1,v:'samba'},
{id:'samba-150',bpm:150,t:'Copacabana Steps',dur:192.0,v:'samba'},
{id:'samba-165',bpm:165,t:'Bateria',dur:197.8,v:'samba'},
{id:'samba-180',bpm:180,t:'Sunday in Rio',dur:192.0,v:'samba'},
{id:'samba-195',bpm:195,t:'Avenida',dur:196.9,v:'samba'},
{id:'samba-215',bpm:215,t:'Passista',dur:196.5,v:'samba'},
{id:'samba-240',bpm:240,t:'Apoteose',dur:192.0,v:'samba'},
{id:'salsa-100',bpm:100,t:'Plaza Vieja',dur:192.0,v:'salsa'},
{id:'salsa-115',bpm:115,t:'Paseo',dur:200.3,v:'salsa'},
{id:'salsa-135',bpm:135,t:'Malecon',dur:199.1,v:'salsa'},
{id:'salsa-150',bpm:150,t:'Son del Paso',dur:192.0,v:'salsa'},
{id:'salsa-165',bpm:165,t:'Havana Heat',dur:197.8,v:'salsa'},
{id:'salsa-180',bpm:180,t:'Tumbao Express',dur:192.0,v:'salsa'},
{id:'salsa-195',bpm:195,t:'Azucar Run',dur:196.9,v:'salsa'},
{id:'salsa-215',bpm:215,t:'Fuego',dur:196.5,v:'salsa'},
{id:'salsa-240',bpm:240,t:'Descarga',dur:192.0,v:'salsa'},
{id:'bhangra-100',bpm:100,t:'Chai Stop',dur:192.0,v:'bhangra'},
{id:'bhangra-115',bpm:115,t:'Village Lane',dur:200.3,v:'bhangra'},
{id:'bhangra-135',bpm:135,t:'Punjab Sunrise',dur:199.1,v:'bhangra'},
{id:'bhangra-150',bpm:150,t:'Dhol Drive',dur:192.0,v:'bhangra'},
{id:'bhangra-165',bpm:165,t:'Mustard Fields',dur:197.8,v:'bhangra'},
{id:'bhangra-180',bpm:180,t:'Baisakhi',dur:192.0,v:'bhangra'},
{id:'bhangra-195',bpm:195,t:'Chaal',dur:196.9,v:'bhangra'},
{id:'bhangra-215',bpm:215,t:'Kabaddi',dur:196.5,v:'bhangra'},
{id:'bhangra-240',bpm:240,t:'Full Gallop',dur:192.0,v:'bhangra'},
{id:'arabic-100',bpm:100,t:'Mint Tea',dur:192.0,v:'arabic'},
{id:'arabic-115',bpm:115,t:'Old Town Walk',dur:200.3,v:'arabic'},
{id:'arabic-135',bpm:135,t:'Cedar Road',dur:199.1,v:'arabic'},
{id:'arabic-150',bpm:150,t:'Cairo Crossing',dur:192.0,v:'arabic'},
{id:'arabic-165',bpm:165,t:'Desert Lantern',dur:197.8,v:'arabic'},
{id:'arabic-180',bpm:180,t:'Souk Sprint',dur:192.0,v:'arabic'},
{id:'arabic-195',bpm:195,t:'Night in Amman',dur:196.9,v:'arabic'},
{id:'arabic-215',bpm:215,t:'Red Sand',dur:196.5,v:'arabic'},
{id:'arabic-240',bpm:240,t:'Falcon',dur:192.0,v:'arabic'},
{id:'celtic-100',bpm:100,t:'Harbour Mist',dur:192.0,v:'celtic'},
{id:'celtic-115',bpm:115,t:'Turf Road',dur:200.3,v:'celtic'},
{id:'celtic-135',bpm:135,t:'Cliffs of Clare',dur:199.1,v:'celtic'},
{id:'celtic-150',bpm:150,t:'Galway Reel',dur:192.0,v:'celtic'},
{id:'celtic-165',bpm:165,t:'Turf and Rain',dur:197.8,v:'celtic'},
{id:'celtic-180',bpm:180,t:'The Quick Hare',dur:192.0,v:'celtic'},
{id:'celtic-195',bpm:195,t:'Ceili Finish',dur:196.9,v:'celtic'},
{id:'celtic-215',bpm:215,t:'Stag Leap',dur:196.5,v:'celtic'},
{id:'celtic-240',bpm:240,t:'Wild Atlantic',dur:192.0,v:'celtic'},
{id:'japan-100',bpm:100,t:'Tea Garden',dur:192.0,v:'japan'},
{id:'japan-115',bpm:115,t:'Stone Path',dur:200.3,v:'japan'},
{id:'japan-135',bpm:135,t:'Lantern Festival',dur:199.1,v:'japan'},
{id:'japan-150',bpm:150,t:'River Drums',dur:192.0,v:'japan'},
{id:'japan-165',bpm:165,t:'Red Gate',dur:197.8,v:'japan'},
{id:'japan-180',bpm:180,t:'Matsuri',dur:192.0,v:'japan'},
{id:'japan-195',bpm:195,t:'Bullet Train',dur:196.9,v:'japan'},
{id:'japan-215',bpm:215,t:'Thunder Drums',dur:196.5,v:'japan'},
{id:'japan-240',bpm:240,t:'Lightning Gate',dur:192.0,v:'japan'},
{id:'hiphop-100',bpm:100,t:'Front Stoop',dur:192.0,v:'hiphop'},
{id:'hiphop-115',bpm:115,t:'Sunday Stroll',dur:200.3,v:'hiphop'},
{id:'hiphop-135',bpm:135,t:'Corner Cypher',dur:199.1,v:'hiphop'},
{id:'hiphop-150',bpm:150,t:'Boombox',dur:192.0,v:'hiphop'},
{id:'hiphop-165',bpm:165,t:'Brooklyn Steps',dur:197.8,v:'hiphop'},
{id:'hiphop-180',bpm:180,t:'Backpack',dur:192.0,v:'hiphop'},
{id:'hiphop-195',bpm:195,t:'Five Boroughs',dur:196.9,v:'hiphop'},
{id:'hiphop-215',bpm:215,t:'Subway Sprint',dur:196.5,v:'hiphop'},
{id:'hiphop-240',bpm:240,t:'Express Track',dur:192.0,v:'hiphop'},
{id:'party-100',bpm:100,t:'Block Party Stroll',dur:192.0,v:'party',ver:2},
{id:'party-115',bpm:115,t:'Hands Up High',dur:200.3,v:'party',ver:2},
{id:'party-135',bpm:135,t:'Make Some Noise',dur:199.1,v:'party',ver:2},
{id:'party-150',bpm:150,t:'Big Grin',dur:204.8,v:'party',ver:2},
{id:'party-165',bpm:165,t:'Lemonade Rush',dur:197.8,v:'party',ver:2},
{id:'party-180',bpm:180,t:'Rocket Shoes',dur:202.7,v:'party',ver:2},
{id:'party-195',bpm:195,t:'Confetti Cannon',dur:196.9,v:'party',ver:2},
{id:'party-215',bpm:215,t:'Turbo Smile',dur:196.5,v:'party',ver:2},
{id:'party-240',bpm:240,t:'Lightspeed Party',dur:200.0,v:'party',ver:2},
{id:'pop-100',bpm:100,t:'Cassette Summer',dur:192.0,v:'pop',ver:2},
{id:'pop-115',bpm:115,t:'Neon Postcard',dur:200.3,v:'pop',ver:2},
{id:'pop-135',bpm:135,t:'Rooftop Radio',dur:199.1,v:'pop',ver:2},
{id:'pop-150',bpm:150,t:'Polaroid Hearts',dur:204.8,v:'pop',ver:2},
{id:'pop-165',bpm:165,t:'Midnight Arcade',dur:197.8,v:'pop',ver:2},
{id:'pop-180',bpm:180,t:'Skyline Chase',dur:202.7,v:'pop',ver:2},
{id:'pop-195',bpm:195,t:'Electric Weekend',dur:196.9,v:'pop',ver:2},
{id:'pop-215',bpm:215,t:'Laser Tag',dur:196.5,v:'pop',ver:2},
{id:'pop-240',bpm:240,t:'Hyper Heart',dur:200.0,v:'pop',ver:2},
{id:'disco-100',bpm:100,t:'Velvet Stroll',dur:192.0,v:'disco',ver:2},
{id:'disco-115',bpm:115,t:'Mirror Ball Walk',dur:200.3,v:'disco',ver:2},
{id:'disco-135',bpm:135,t:'Platform Soles',dur:199.1,v:'disco',ver:2},
{id:'disco-150',bpm:150,t:'Glitter Lane',dur:204.8,v:'disco',ver:2},
{id:'disco-165',bpm:165,t:'Saturday Sprint',dur:197.8,v:'disco',ver:2},
{id:'disco-180',bpm:180,t:'Boogie Bolt',dur:202.7,v:'disco',ver:2},
{id:'disco-195',bpm:195,t:'Strobe Light',dur:196.9,v:'disco',ver:2},
{id:'disco-215',bpm:215,t:'Roller Rink',dur:196.5,v:'disco',ver:2},
{id:'disco-240',bpm:240,t:'Dancefloor Dash',dur:200.0,v:'disco',ver:2},
{id:'cumbia-110a',bpm:110,t:'Rio Magdalena',dur:192.0,v:'cumbia'},
{id:'cumbia-110b',bpm:110,t:'Patio de Abuela',dur:192.0,v:'cumbia'},
{id:'cumbia-140a',bpm:140,t:'Barranquilla Bounce',dur:205.7,v:'cumbia'},
{id:'cumbia-140b',bpm:140,t:'Noche de Sabado',dur:205.7,v:'cumbia'},
{id:'cumbia-170a',bpm:170,t:'Sombrero',dur:203.3,v:'cumbia'},
{id:'cumbia-170b',bpm:170,t:'Carnaval Costa',dur:203.3,v:'cumbia'},
{id:'cumbia-212a',bpm:212,t:'Vuelta Rapida',dur:199.2,v:'cumbia'},
{id:'cumbia-212b',bpm:212,t:'Candela',dur:199.2,v:'cumbia'},
{id:'amapiano-110a',bpm:110,t:'Soweto Sunset',dur:192.0,v:'amapiano'},
{id:'amapiano-110b',bpm:110,t:'Log Drum Lounge',dur:192.0,v:'amapiano'},
{id:'amapiano-140a',bpm:140,t:'Durban Drift',dur:205.7,v:'amapiano'},
{id:'amapiano-140b',bpm:140,t:'Joburg Nights',dur:205.7,v:'amapiano'},
{id:'amapiano-170a',bpm:170,t:'Taxi Rank',dur:203.3,v:'amapiano'},
{id:'amapiano-170b',bpm:170,t:'Shisa',dur:203.3,v:'amapiano'},
{id:'amapiano-212a',bpm:212,t:'Table Mountain',dur:199.2,v:'amapiano'},
{id:'amapiano-212b',bpm:212,t:'Sundown Dash',dur:199.2,v:'amapiano'},
{id:'bollywood-110a',bpm:110,t:'Mumbai Monsoon',dur:192.0,v:'bollywood'},
{id:'bollywood-110b',bpm:110,t:'Marigold',dur:192.0,v:'bollywood'},
{id:'bollywood-140a',bpm:140,t:'Filmi Fever',dur:205.7,v:'bollywood'},
{id:'bollywood-140b',bpm:140,t:'Rickshaw Boogie',dur:205.7,v:'bollywood'},
{id:'bollywood-170a',bpm:170,t:'Bombay Bassline',dur:203.3,v:'bollywood'},
{id:'bollywood-170b',bpm:170,t:'Silver Anklets',dur:203.3,v:'bollywood'},
{id:'bollywood-212a',bpm:212,t:'Wedding Rush',dur:199.2,v:'bollywood'},
{id:'bollywood-212b',bpm:212,t:'Bollywood Bolt',dur:199.2,v:'bollywood'},
{id:'flamenco-110a',bpm:110,t:'Sevilla Stroll',dur:192.0,v:'flamenco'},
{id:'flamenco-110b',bpm:110,t:'Orange Blossom',dur:192.0,v:'flamenco'},
{id:'flamenco-140a',bpm:140,t:'Plaza de Luz',dur:205.7,v:'flamenco'},
{id:'flamenco-140b',bpm:140,t:'Red Fan',dur:205.7,v:'flamenco'},
{id:'flamenco-170a',bpm:170,t:'Andalusian Express',dur:203.3,v:'flamenco'},
{id:'flamenco-170b',bpm:170,t:'Castanet',dur:203.3,v:'flamenco'},
{id:'flamenco-212a',bpm:212,t:'Tablao',dur:199.2,v:'flamenco'},
{id:'flamenco-212b',bpm:212,t:'Costa del Dash',dur:199.2,v:'flamenco'},
{id:'balkan-110a',bpm:110,t:'Danube Walk',dur:192.0,v:'balkan'},
{id:'balkan-110b',bpm:110,t:'Plum Orchard',dur:192.0,v:'balkan'},
{id:'balkan-140a',bpm:140,t:'Brass Wagon',dur:205.7,v:'balkan'},
{id:'balkan-140b',bpm:140,t:'Village Wedding',dur:205.7,v:'balkan'},
{id:'balkan-170a',bpm:170,t:'Sarajevo Swing',dur:203.3,v:'balkan'},
{id:'balkan-170b',bpm:170,t:'Copper Trumpet',dur:203.3,v:'balkan'},
{id:'balkan-212a',bpm:212,t:'Mountain Kolo',dur:199.2,v:'balkan'},
{id:'balkan-212b',bpm:212,t:'Runaway Tuba',dur:199.2,v:'balkan'},
{id:'highlife-110a',bpm:110,t:'Accra Morning',dur:192.0,v:'highlife'},
{id:'highlife-110b',bpm:110,t:'Palm Shade',dur:192.0,v:'highlife'},
{id:'highlife-140a',bpm:140,t:'Cape Coast',dur:205.7,v:'highlife'},
{id:'highlife-140b',bpm:140,t:'Sunday Kente',dur:205.7,v:'highlife'},
{id:'highlife-170a',bpm:170,t:'Kumasi Groove',dur:203.3,v:'highlife'},
{id:'highlife-170b',bpm:170,t:'Golden Trumpet',dur:203.3,v:'highlife'},
{id:'highlife-212a',bpm:212,t:'Black Star Sprint',dur:199.2,v:'highlife'},
{id:'highlife-212b',bpm:212,t:'Volta Rush',dur:199.2,v:'highlife'}].flatMap(x=>{const v=x.v||'mix',s={id:'pace-'+x.id,pace:x.bpm,file:x.id,ver:x.ver||1,vibe:v,title:x.t,artist:(v==='mix'?'':VIBES[v][0]+', ')+x.bpm+' steps a minute',album:'',dur:x.dur,added:0};return v==='mix'?[s]:[s,{...s,id:s.id+'~2',again:true}]});
let vibe='mix';const NOT_WORLD=['mix','party','pop','disco'];const pool=()=>PACERS.filter(s=>!s.again&&(vibe==='world'?!NOT_WORLD.includes(s.vibe):s.vibe===vibe));
let target=160;const SLOW=100,FAST=240;const level=n=>n<113?'Walk':n<128?'Brisk walk':n<142?'Gentle jog':n<157?'Easy run':n<172?'Steady run':n<187?'Quick run':n<203?'Very fast feet':n<222?'Sprint':'Flat out';
const gear=n=>n<130?'Walk':n<155?'Jog':n<190?'Regular':'Sprint';
const near=n=>pool().reduce((a,s)=>Math.abs(s.pace-n)<Math.abs(a-n)?s.pace:a,pool()[0].pace);

// ---------- art ----------
const PAL=[['#ff4a1c','#ffd23f','#210d22'],['#2b4bff','#ff9fc6','#fff'],['#ffd23f','#e0184f','#210d22'],['#7a1fa2','#ffb35c','#ffe6f0'],['#00a6a6','#ffe27a','#210d22'],['#e0184f','#9be3ff','#fff']];
const hash=s=>{let h=7;for(const c of s)h=Math.imul(h^c.charCodeAt(),16777619)>>>0;return h};
const drawn=(s,at='')=>{if(s.pace){const[a,b,t]=s.vibe!=='mix'?VIBES[s.vibe].slice(3):[SKIN.tiles[Math.max(0,Math.min(4,Math.floor((s.pace-100)/28)))]].map(([x,y])=>s.file.endsWith('b')?[y,x,SKIN.dark]:[x,y,'#fff'])[0];return`<svg ${at} viewBox="0 0 100 100" shape-rendering="crispEdges"><rect width="100" height="100" fill="${a}"/><rect x="10" y="10" width="80" height="80" fill="${b}"/><text x="51" y="62" text-anchor="middle" class="tn" fill="${t}">${s.pace}</text></svg>`}const h=hash(s.id),[a,b,c]=PAL[h%6],q=(h>>4)%5;
 const m=[`<circle cx="50" cy="58" r="30" fill="${b}"/><path d="M0 70h100v30H0z" fill="${c}"/>`,`<path d="M0 100 50 10l50 90z" fill="${b}"/><circle cx="72" cy="28" r="14" fill="${c}"/>`,`<path d="M0 25q25-25 50 0t50 0v18q-25 25-50 0T0 43zM0 65q25-25 50 0t50 0v18q-25 25-50 0T0 83z" fill="${b}"/><circle cx="50" cy="50" r="12" fill="${c}"/>`,`<path d="M12 12h34v76H12zM54 12h34v34H54z" fill="${b}"/><circle cx="71" cy="71" r="17" fill="${c}"/>`,`<path d="M50 50 0 0h50zM50 50l50-50v50zM50 50l50 50H50zM50 50 0 100V50z" fill="${b}"/><circle cx="50" cy="50" r="16" fill="${c}"/>`,`<circle cx="50" cy="50" r="38" fill="${b}"/><circle cx="66" cy="42" r="32" fill="${a}"/><path d="M12 82h76v6H12z" fill="${c}"/>`][q%6];
 return`<svg ${at} viewBox="0 0 100 100" shape-rendering="crispEdges"><rect width="100" height="100" fill="${a}"/>${m}</svg>`};
const covers=new Map(),cover=s=>{if(!s.cover)return s.offline?null:s.art||null;if(!covers.has(s.id))covers.set(s.id,URL.createObjectURL(new Blob([s.cover],{type:s.coverType})));return covers.get(s.id)};
const thumb=s=>cover(s)?`<img class="art" alt="" src="${cover(s)}">`:drawn(s,'class="art" aria-hidden="true"');

// ---------- reading tags ----------
function tags(buf){const u=new Uint8Array(buf),o={};if(u[0]!==73||u[1]!==68||u[2]!==51)return o;
 const v=u[3],ss=i=>(u[i]&127)<<21|(u[i+1]&127)<<14|(u[i+2]&127)<<7|u[i+3]&127,be=i=>((u[i]<<24)|(u[i+1]<<16)|(u[i+2]<<8)|u[i+3])>>>0;
 const end=Math.min(u.length,10+ss(6)),dec=(e,a)=>new TextDecoder(['windows-1252','utf-16','utf-16be','utf-8'][e]||'utf-8').decode(a);
 let p=10;if(u[5]&64)p+=v===4?ss(10):be(10)+4;
 const hl=v===2?6:10,name={TIT2:'title',TT2:'title',TPE1:'artist',TP1:'artist',TALB:'album',TAL:'album'};
 while(p+hl<end&&u[p]){const id=String.fromCharCode(...u.subarray(p,p+(v===2?3:4))),n=v===2?u[p+3]<<16|u[p+4]<<8|u[p+5]:v===4?ss(p+4):be(p+4);if(!n||p+hl+n>end)break;const d=u.subarray(p+hl,p+hl+n);
  if(name[id])o[name[id]]=dec(d[0],d.subarray(1)).split('\0')[0].trim();
  if((id==='APIC'||id==='PIC')&&!o.cover){let i=1,mt;if(v===2){mt=String.fromCharCode(...d.subarray(1,4))==='PNG'?'image/png':'image/jpeg';i=4}else{while(i<n&&d[i])i++;mt=String.fromCharCode(...d.subarray(1,i));i++}
   i++;if(d[0]===1||d[0]===2){while(i+1<n&&(d[i]||d[i+1]))i+=2;i+=2}else{while(i<n&&d[i])i++;i++}
   if(!mt.includes('/'))mt='image/'+(mt||'jpeg').toLowerCase();if(/^image\/(jpe?g|png|webp|gif)$/i.test(mt)&&n-i<3e6){o.cover=d.slice(i).buffer;o.coverType=mt}}
  p+=hl+n}
 return o}
const length=blob=>new Promise(r=>{const a=new Audio(),u=URL.createObjectURL(blob),end=v=>{clearTimeout(t);URL.revokeObjectURL(u);r(v)},t=setTimeout(()=>end(0),8000);a.preload='metadata';a.onloadedmetadata=()=>end(isFinite(a.duration)?a.duration:0);a.onerror=()=>end(-1);a.src=u});

// ---------- state ----------
let songs=[],lists=[],view='all',sort='added',query='',queue=[],base=[],pos=-1,shuffle=false,repeat='all',limit=200,ready=false,resume=0,token=0,speed=1;
const audio=new Audio();audio.preload='auto';
const byId=id=>songs.find(s=>s.id===id)||PACERS.find(s=>s.id===id),cur=()=>byId(queue[pos]);
const urls=new Map(),busy=new Map();
const url=s=>{if(urls.has(s.id))return Promise.resolve(urls.get(s.id));if(!busy.has(s.id))busy.set(s.id,(async()=>{try{let b;if(s.remote&&!s.offline){urls.set(s.id,s.remote.stream);return s.remote.stream}if(s.pace)b=await pacerBlob(s);else{const f=await get('files',s.id);if(!f)throw Error('missing');b=new Blob([f.buf],{type:f.type})}
 const u=URL.createObjectURL(b);urls.set(s.id,u);const mine=[...urls.keys()].filter(k=>k!==s.id&&k!==queue[pos]);if(mine.length>3){URL.revokeObjectURL(urls.get(mine[0]));urls.delete(mine[0])}return u}finally{busy.delete(s.id)}})());return busy.get(s.id)};
async function pacerBlob(s){const f=await get('files','pace-'+s.file).catch(()=>null);if(f?.v===s.ver)return new Blob([f.buf],{type:f.type});
 // a song that has been remade is fetched again; without a signal the old one still plays
 const x=await fetch(SKIN.root+'pacer/'+s.file+'.mp3'+(s.ver>1?'?v='+s.ver:'')).catch(()=>null);if(!x?.ok){if(f)return new Blob([f.buf],{type:f.type});throw Error('missing')}const buf=await x.arrayBuffer();if(idb)await put('files','pace-'+s.file,{buf,type:'audio/mpeg',v:s.ver}).then(()=>s.ver>1&&put('kv','pace-v'+s.ver+'-'+s.file,1)).catch(()=>{});return new Blob([buf],{type:'audio/mpeg'})}
// a pacer within 3 of the chosen number is nudged to match it exactly; the Speed control only affects other songs
// pacer songs are picked to be within this range of your steps, and bent to match exactly, pitch unchanged
const near1=s=>{const r=target/s.pace;return r>=.88&&r<=1.14};
// if you change speed during a song, that song (its load number is held) carries on however far it has to bend. Past these limits
// it counts two steps to a beat, or two beats to a step, so a foot still lands on the beat
let bent=-1;const fits=s=>near1(s)||bent===token;
const steps=s=>{const r=target/s.pace;return!fits(s)?1:r>1.75?2:r<.58?.5:1};
const rate=()=>{const s=cur();return s?.pace?(fits(s)?target/s.pace/steps(s):1):speed};
const by=s=>s?.pace?(s.vibe==='mix'?'':VIBES[s.vibe][0]+', ')+Math.round(s.pace*rate()*steps(s))+' steps a minute':s?.artist||'';
let glide=0;
function setRate(ms=0,from=audio.playbackRate){clearInterval(glide);const to=rate();audio.defaultPlaybackRate=to;if(!ms||Math.abs(to-from)<.002){audio.playbackRate=to;return}
 const t=Date.now();audio.playbackRate=from;glide=setInterval(()=>{const k=Math.min(1,(Date.now()-t)/ms);audio.playbackRate=from+(to-from)*k;if(k===1)clearInterval(glide)},100)}
const prefs=()=>{if(!ready)return;try{localStorage.setItem(KEY+'my-music',JSON.stringify({view,sort,query,queue,base,pos,shuffle,repeat,rate:speed,target,vibe,bent:bent===token,time:resume||audio.currentTime||0}))}catch{}};

// ---------- playing ----------
const start=()=>audio.play().catch(e=>{if(e.name==='NotAllowedError')toast('Ready. Press play to start')});
async function load(go,at=0){if(cur()?.pace)heard=[...heard.filter(x=>x!==queue[pos]),queue[pos]];const s=cur(),k=++token;resume=at;now();if(!s){audio.pause();audio.removeAttribute('src');audio.load();return}
 if(!urls.has(s.id)||!go)audio.pause();const set=u=>{if(k!==token)return;audio.src=u;watch(s);setRate();if(at)audio.addEventListener('loadedmetadata',()=>{if(k===token){audio.currentTime=at;resume=0}},{once:true});if(go){start();s.plays=(s.plays||0)+1;s.last=Date.now();saveSong(s)}prefs()};
 if(urls.has(s.id))set(urls.get(s.id));else try{set(await url(s))}catch{if(k===token)toast(s.pace?'Could not get that pacer track. Check your connection':'That song could not be opened')}
 const n=byId(queue[pos+1]);if(n)url(n).catch(()=>{})}
const mix=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
function playFrom(ids,id){base=[...ids];if(shuffle){queue=[id,...mix(ids.filter(x=>x!==id))];pos=0}else{queue=[...ids];pos=ids.indexOf(id)}load(true);render()}
function step(d,auto){if(!queue.length)return;if(d<0&&audio.currentTime>4){audio.currentTime=0;return}
 // a song bent this far has had its turn; don't come back round to it
 const s=cur();if(d>0&&s?.pace&&bent===token&&!near1(s)&&queue.length>1){base=base.filter(x=>x!==s.id);queue.splice(pos,1);pos--}
 let n=pos+d;if(n>=queue.length){if(repeat==='off'&&auto){pos=0;load(false);render();return}n=0}if(n<0)n=queue.length-1;pos=n;load(auto||!audio.paused||d!==0);render()}
function toggle(){if(!cur()){const v=shown();if(v.length)playFrom(v.map(s=>s.id),v[0].id);return}if(!audio.src){load(true);return}if(audio.paused)start();else{talk=false;audio.pause()}}
audio.onended=()=>{if(repeat==='one'){audio.currentTime=0;start()}else step(1,true)};
// Audius songs live on several servers. If one refuses, ask for the others and try them in turn, then move on
let tries={},misses=0,slow=0;
async function mirrors(s){const id=s.remote.stream.match(/\/tracks\/([^/]+)\/stream/)?.[1];if(!id)return[];const d=(await json(`${AU}tracks/${id}?${APP}`)).data?.stream;if(!d?.url)return[];const u=new URL(d.url);return[u.href,...(d.mirrors||[]).map(m=>{try{return new URL(u.pathname+u.search,m).href}catch{return''}})].filter(x=>x.startsWith('https:'))}
function watch(s){clearTimeout(slow);const k=token;if(s.remote&&!s.offline)slow=setTimeout(()=>{if(k===token&&!audio.paused&&audio.readyState<3)rescue()},10000)}
async function rescue(){const s=cur(),k=token,go=!audio.paused,at=audio.currentTime||resume;clearTimeout(slow);if(tries.k!==k)tries={k,list:await mirrors(s).catch(()=>[])};if(k!==token)return;
 const u=tries.list.shift();if(u){if(at)audio.addEventListener('loadedmetadata',()=>{if(k===token)audio.currentTime=at},{once:true});audio.src=u;setRate();watch(s);if(go||!audio.paused)start();return}
 tries={};if(!go)return;if(++misses<5&&queue.length>1){toast(s.title+' is not available right now. Trying the next song');step(1,true)}else{misses=0;audio.pause();toast('Could not play that. Check your connection or try another song')}}
audio.onplaying=()=>{animate();misses=0;clearTimeout(slow)};
audio.onerror=()=>{if(!audio.getAttribute('src'))return;if(cur()?.remote&&!cur().offline)rescue();else toast('This browser cannot play that file')};
audio.onplay=audio.onpause=()=>{const p=!audio.paused;document.body.classList.toggle('on',p);$('play').innerHTML=ico(p?I.pause:I.play);$('play').ariaLabel=$('disc').ariaLabel=p?'Pause':'Play';paceBtn();animate();tick();prefs();if('mediaSession'in navigator)navigator.mediaSession.playbackState=p?'playing':'paused'};
let drag=false;const fill=(e,p)=>e.style.setProperty('--p',p+'%');
function tick(){const s=cur(),d=audio.duration||s?.dur||0,t=audio.currentTime||0,f=d?Math.min(1,t/d):0;if(!drag){$('seek').value=f*1000;fill($('seek'),f*100);$('t0').textContent=fmt(t)}$('t1').textContent=fmt(d);$('rsong').textContent=s?s.title+(by(s)?', '+by(s):''):'';$('rplay').textContent=audio.paused?'Play':'Pause'}
let last=0,talk=false;audio.ontimeupdate=()=>{tick();coach();lockScreen();if(Date.now()-last>4000){last=Date.now();prefs()}};audio.onloadedmetadata=audio.onseeked=tick;
$('seek').oninput=e=>{drag=true;fill(e.target,e.target.value/10);$('t0').textContent=fmt((audio.duration||0)*e.target.value/1000)};
$('seek').onchange=e=>{drag=false;if(audio.duration)audio.currentTime=audio.duration*e.target.value/1000;tick()};
const SPEEDS=[.75,1,1.25,1.5,2],drawSpeed=()=>{$('speed').innerHTML=SPEEDS.map(v=>`<button data-s="${v}" aria-pressed="${v===speed}">${v}×</button>`).join('')};
$('speed').onclick=e=>{const b=e.target.closest('button');if(!b)return;speed=+b.dataset.s;for(const x of $('speed').children)x.ariaPressed=x===b;setRate();prefs()};
$('disc').onclick=toggle;
$('play').onclick=toggle;$('next').onclick=()=>step(1);$('prev').onclick=()=>step(-1);
$('shuf').onclick=()=>{shuffle=!shuffle;const id=queue[pos];if(id){if(shuffle){queue=[id,...mix(queue.filter(x=>x!==id))];pos=0}else{queue=base.filter(byId);if(!queue.includes(id))queue.unshift(id);pos=queue.indexOf(id)}}modes();render();prefs()};
$('rep').onclick=()=>{repeat={off:'all',all:'one',one:'off'}[repeat];modes();prefs()};
function modes(){$('shuf').ariaPressed=shuffle;$('rep').ariaPressed=repeat!=='off';$('rep').innerHTML=ico(I.rep+(repeat==='one'?I.one:''));$('rep').ariaLabel={off:'Repeat off',all:'Repeat all',one:'Repeat this song'}[repeat]}
// ---------- the runner: his feet land on the beat of the song, and each song has its own place ----------
const calm=matchMedia('(prefers-reduced-motion: reduce)'),wide=matchMedia('(min-width:680px)');let raf=0,seen='',ct=0,ctAt=0;
// iOS can leave currentTime and readyState stuck after the jump back into a song, with the music playing. So time is counted on from
// the last moment the song reported, and he runs whenever the music is not paused
audio.addEventListener('play',()=>ctAt=performance.now());
function beatNow(){const s=cur(),t=audio.currentTime||0,n=performance.now();if(t!==ct){ct=t;ctAt=n}const x=audio.paused?t:t+(n-ctAt)/1000*audio.playbackRate;return x*(s?.pace?s.pace*steps(s):target)/60}
let painted=0,away=document.hidden;
function paint(){raf=0;painted=performance.now();if(away||!$('runner').hidden)return;const tab=document.body.dataset.tab,s=cur(),go=!audio.paused,b=beatNow(),place=s?hash(s.id)%3:0,step=calm.matches?0:Math.floor(b*13),key=[tab,step,go,place,innerWidth,innerHeight].join();
 if(key!==seen){seen=key;for(const[id,on,size]of[['pscene',tab==='pace',1],['dscene',tab==='play'||wide.matches,2]]){const c=$(id);if(!on||!c?.clientWidth)continue;const k=id==='pscene'?3:Math.max(2,Math.round(c.clientWidth/120)),w=Math.round(c.clientWidth/k),h=id==='pscene'?Math.round(c.clientHeight/k):Math.round(w*.72);if(c.width!==w||c.height!==h){c.width=w;c.height=h}Arcade.draw(c.getContext('2d'),w,h,calm.matches?0:b,{place,sky:[2,1,0][place],run:go,size:size>1?w/76:1,tricks:go&&!calm.matches,fast:Math.max(0,Math.min(1,(target-110)/110))})}}
 if(!audio.paused&&!calm.matches&&$('dscene'))raf=requestAnimationFrame(paint)}
const animate=()=>{if(!raf)raf=requestAnimationFrame(paint)};addEventListener('resize',animate);
// iOS drops the waiting frame when the app is left, so on the way back (or if he is ever stuck) the old one is let go and a new one asked for
const wake=()=>{cancelAnimationFrame(raf);raf=0;seen='';animate()};document.addEventListener('visibilitychange',()=>{away=document.hidden;wake()});
// it can also go on saying the app is hidden after you are back, so focus or any touch counts as being here
for(const x of['pageshow','focus'])addEventListener(x,()=>{away=false;wake()});addEventListener('pointerdown',()=>{if(away){away=false;wake()}},true);
// and if frames do not come at all, he is drawn from a plain timer
setInterval(()=>{if(away&&!document.hidden)away=false;if(!away&&!audio.paused&&!calm.matches&&$('dscene')&&$('runner').hidden&&performance.now()-painted>80){cancelAnimationFrame(raf);paint()}},50);
// ---------- lock screen: real picture files, because iPhones ignore ones made in the page. A new one every 8 seconds of music ----------
let shot='';
function lockScreen(){const s=cur();if(!s||!('mediaSession'in navigator)||!window.MediaMetadata)return;
 const src=new URL(`art/${hash(s.id)%3}-${Math.floor((audio.currentTime||0)/8)%12}.jpg`,location.href).href,key=s.id+s.title+by(s)+src;if(key===shot)return;shot=key;
 navigator.mediaSession.metadata=new MediaMetadata({title:s.title,artist:by(s),album:s.album||'',artwork:[{src,sizes:'768x768',type:'image/jpeg'}]})}
function now(){const s=cur();$('nt').textContent=s?s.title:'Pick a song';$('na').textContent=s?[by(s),s.album].filter(Boolean).join(', '):'';paceBtn();$('mt').textContent=$('nt').textContent;$('ma').textContent=by(s);$('speed').hidden=!!s?.pace;$('kstep').hidden=!s?.pace;
 const cv=s&&cover(s);$('dart').hidden=!cv;if(cv)$('dart').src=cv;animate();
 lockScreen();tick()}
if('mediaSession'in navigator)for(const[k,f]of Object.entries({play:()=>audio.paused&&toggle(),pause:()=>{talk=false;audio.pause()},nexttrack:()=>step(1),previoustrack:()=>step(-1),seekto:d=>{audio.currentTime=d.seekTime}}))try{navigator.mediaSession.setActionHandler(k,f)}catch{}

// ---------- library ----------
const list=()=>lists.find(l=>'l-'+l.id===view);
function shown(){let a;if(view==='pace')a=pool();else if(view==='next')a=queue.slice(pos+1).map(byId).filter(Boolean);else if(list())a=list().ids.map(byId).filter(Boolean);else{a=songs.filter(s=>view!=='liked'||s.liked);const by=k=>(x,y)=>(x[k]||'').localeCompare(y[k]||'',undefined,{numeric:true});a.sort({title:by('title'),artist:(x,y)=>by('artist')(x,y)||by('title')(x,y),plays:(x,y)=>(y.plays||0)-(x.plays||0),added:(x,y)=>y.added-x.added}[sort])}
 const q=query.trim().toLowerCase();return q?a.filter(s=>[s.title,s.artist,s.album].join(' ').toLowerCase().includes(q)):a}
function render(){const l=list(),a=shown(),n=a.length,mins=Math.round(a.reduce((t,s)=>t+(s.dur||0),0)/60);
 const sc=$('tabs').scrollLeft;$('tabs').innerHTML=[['pace','Pacer'],['all','My songs'],['liked','Liked'],['next','Up next'],...lists.map(x=>['l-'+x.id,x.name])].map(([k,t])=>`<button data-v="${esc(k)}" aria-pressed="${view===k}">${esc(t)}</button>`).join('')+'<button data-new>New playlist</button>';$('tabs').scrollLeft=sc;$('pace').hidden=view!=='pace';
 $('head').innerHTML=`<span>${n} ${n===1?'song':'songs'}${mins?', '+mins+' min':''}</span>`+(l?'<button class="btn alt" data-h="ren">Rename</button><button class="btn alt" data-h="del">Delete</button>':view!=='next'&&view!=='pace'?`<select id="sort" aria-label="Sort songs">${[['added','Newest first'],['title','Title'],['artist','Artist'],['plays','Most played']].map(([k,t])=>`<option value="${k}"${sort===k?' selected':''}>${t}</option>`).join('')}</select>`:'');
 $('list').innerHTML=n?a.slice(0,limit).map(s=>`<li class="${s.id===queue[pos]?'cur':''}" data-id="${esc(s.id)}"><button class="song">${thumb(s)}<span><b>${esc(s.title)}</b><small>${view==='pace'&&vibe!=='world'?`${gear(s.pace)}, ${s.pace} steps a minute`:esc(s.artist||'Unknown artist')}${s.remote&&!s.offline?' (needs signal)':''}</small></span><time>${s.dur?fmt(s.dur):''}</time></button>${s.pace?'':`<button class="ic like" aria-label="Like" aria-pressed="${!!s.liked}">${ico(I.like)}</button>`}<button class="ic more" aria-label="More options">${ico(I.more)}</button></li>`).join('')+(n>limit?'<li><button class="btn alt" data-all>Show more songs</button></li>':''):
 `<li class="empty">${query?'No songs match your search.':view==='liked'?'Tap the heart on a song and it will show up here.':view==='next'?'Nothing is queued after this song.':l?'This playlist is empty. Open a song’s menu to add it here.':'No songs of your own yet. Tap Add music to choose files from this device.'}</li>`}
$('tabs').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.v){view=b.dataset.v;limit=200;render();prefs()}else ask('New playlist',[['name','Name','']],v=>{const l={id:uid(),name:v.name||'My playlist',ids:[]};lists.push(l);saveLists();view='l-'+l.id;render();prefs()})};
$('head').onchange=e=>{sort=e.target.value;render();prefs()};
$('head').onclick=e=>{const h=e.target.dataset.h,l=list();if(h==='ren')ask('Rename playlist',[['name','Name',l.name]],v=>{l.name=v.name||l.name;saveLists();render()});
 if(h==='del'){const i=lists.indexOf(l);lists.splice(i,1);view='all';saveLists();render();prefs();toast('Playlist deleted',()=>{lists.splice(i,0,l);view='l-'+l.id;saveLists();render();prefs()})}};
$('list').onclick=e=>{if(e.target.closest('[data-all]')){limit+=200;render();return}const li=e.target.closest('[data-id]');if(!li)return;const s=byId(li.dataset.id);
 if(e.target.closest('.like')){s.liked=!s.liked;saveSong(s);render()}else if(e.target.closest('.more'))menu(s);else if(e.target.closest('.song')){if(s.id===queue[pos]){if(audio.paused)toggle()}else if(s.pace&&view==='pace')playPace(s.pace,s.id);else if(view==='next'){pos=queue.indexOf(s.id,pos+1);load(true);render()}else playFrom(shown().map(x=>x.id),s.id);go('play')}};
$('q').oninput=e=>{query=e.target.value;limit=200;prefs();render()};

// ---------- songs saved earlier from Audius or the Internet Archive still play, and can still be downloaded ----------
const AU='https://api.audius.co/v1/',APP='app_name=MyMusicPlayer',saving=new Set();
const json=async u=>{const x=await fetch(u,{signal:AbortSignal.timeout?.(20000)});if(!x.ok)throw Error(x.status);return x.json()};
async function grab(s){if(saving.has(s.id)||s.offline)return;const had=songs.includes(s);if(had&&!s.remote.save)return;saving.add(s.id);render();let full=false;
 try{if(s.remote.save){toast('Saving '+s.title);try{const get1=async u=>{const x=await fetch(u);if(!x.ok)throw Error(x.status);const b=await x.arrayBuffer();if(b.byteLength<1000)throw Error('empty');return b};let buf=await get1(s.remote.stream).catch(()=>null);if(!buf)for(const u of await mirrors(s)){buf=await get1(u).catch(()=>null);if(buf)break}if(!buf)throw Error('missing');await put('files',s.id,{buf,type:'audio/mpeg'});s.offline=true}catch(e){full=e?.name==='QuotaExceededError'}
   if(s.offline&&s.art)try{const x=await fetch(s.art);if(x.ok&&/^image\//.test(x.headers.get('content-type')||'')){s.cover=await x.arrayBuffer();s.coverType=x.headers.get('content-type')}}catch{}}
  if(!had)s.added=Date.now();await put('songs',s.id,s);if(!had)songs.push(s);if(s.offline)urls.delete(s.id);
  toast(s.offline?'Saved. It plays with no signal':full?'Storage is full, so this song needs a signal to play':s.remote.save?'Added, but it could not be downloaded. It needs a signal to play':'Added. This one needs a signal to play')}
 catch{toast('Could not save that song')}finally{saving.delete(s.id);render()}}

// ---------- pacer controls ----------
// ---------- pace per km: worked out from steps and step length, or from GPS while a run is on ----------
// your own point: seconds per km at so many steps a minute. The dial bends from 15:00 at the slow end, through it, to 1:00 at the fast end
let mine={n:165,sec:404};try{const v=JSON.parse(localStorage.getItem(KEY+'my-pace')),old=+localStorage.getItem(KEY+'my-step');if(v?.n>0&&v.sec>=60)mine=v;else if(old>.4&&old<2)mine={n:165,sec:60000/(165*old)}}catch{}
let fixes=[],gps=null,kmT=0;
const paceAt=n=>n===mine.n?mine.sec:n<mine.n?mine.sec*(900/mine.sec)**((mine.n-n)/(mine.n-SLOW)):mine.sec*(60/mine.sec)**((n-mine.n)/(FAST-mine.n)),guess=()=>paceAt(target);
// the steps a minute that come closest to a pace
const stepsAt=sec=>{let b=SLOW;for(let n=SLOW;n<=FAST;n++)if(Math.abs(paceAt(n)-sec)<Math.abs(paceAt(b)-sec))b=n;return b};
const kmText=x=>x>0&&x<1200?fmt(Math.round(x)):'–:––';
// average speed over the last 15 seconds; null when there is no fresh GPS
function live(){const n=Date.now(),a=fixes.filter(f=>n-f.t<15000);if(gps===null||!a.length||n-a[a.length-1].t>10000)return null;const v=a.filter(f=>f.v>=0);if(v.length)return v.reduce((x,f)=>x+f.v,0)/v.length;const f=a[0],l=a[a.length-1];if(l.t-f.t<5000)return null;
 const q=Math.PI/180,x=(l.x-f.x)*q*Math.cos((l.y+f.y)/2*q),y=(l.y-f.y)*q;return Math.hypot(x,y)*6371000/((l.t-f.t)/1000)}
function drawKm(){const v=live(),on=v!==null,t=kmText(on?(v>.6?1000/v:0):guess());$('pk').textContent=$('rk').textContent=t;$('pkl').textContent=on?'live':'estimate';$('rkl').textContent=on?'/km live':'/km estimate'}
// ---------- map: OpenStreetMap pictures under a line of where you have been. The route is kept on this device ----------
const TS=170,NS='https://tile.openstreetmap.org/';let route=[],here=null,face=null,zoom=17,base0=null,mapT=new Map();try{route=JSON.parse(localStorage.getItem(KEY+'my-route'))||[]}catch{}
// a route point is [lat, lon, link, seconds into the run]. link: 0 = straight on, -1 = after a pause, more = metres run while GPS was off
const world=(y,x,z=zoom)=>{const n=TS*2**z,f=Math.sin(y*Math.PI/180);return[(x+180)/360*n,(.5-Math.log((1+f)/(1-f))/(4*Math.PI))*n]};
const apart=(a,b)=>{const q=Math.PI/180;return Math.hypot((b[1]-a[1])*q*Math.cos((a[0]+b[0])/2*q),(b[0]-a[0])*q)*6371000};
const saveRoute=()=>{try{localStorage.setItem(KEY+'my-route',JSON.stringify(route))}catch{}};
function located(c){here=[c.latitude,c.longitude];const last=route.at(-1),turn=Number.isFinite(c.heading)&&c.speed>.5;if(turn)face=c.heading;
 if(c.accuracy<=35&&R0.on){const e=ran()/1000,off=e-(R0.seen||0)/1000,gap=off>30?off*1000/guess():0,d=last?apart(last,here):99;if(d>=5||gap){if(last&&!turn&&d>=5){const a=world(last[0],last[1]),b=world(here[0],here[1]);face=Math.atan2(b[0]-a[0],a[1]-b[1])*180/Math.PI}
  const fresh=cut||!last;if(fresh&&gap)R0.extra=(R0.extra||0)+gap;route.push([+here[0].toFixed(5),+here[1].toFixed(5),fresh?-1:gap?Math.round(Math.max(gap,d)):0,Math.round(e)]);cut=false;if(route.length>6000)route=route.filter((p,i)=>i%2||p[2]);saveRoute()}R0.seen=ran();keep();drawDist()}
 drawMap()}
let cut=true;
// time at the end of a stretch with no GPS still counts, at your usual pace
function settle(){if(!R0.on)return;const off=(ran()-(R0.seen||0))/1000;if(off>30)R0.extra=(R0.extra||0)+off*1000/guess();R0.seen=ran()}
const metres=(a,extra=0)=>{let m=extra,est=extra;for(let i=1;i<a.length;i++){const l=a[i][2];if(l>0){m+=l;est+=l}else if(!l)m+=apart(a[i-1],a[i])}return{m,est}};
function drawDist(){const off=R0.on?(ran()-(R0.seen||0))/1000:0,{m,est}=metres(route,(R0.extra||0)+(off>30?off*1000/guess():0));$('rd').textContent=(m/1000).toFixed(2);$('rdl').textContent=est>50?'km, about':'km'}
function drawMap(jump){if($('runner').hidden)return;const at=here||route.at(-1);$('mmsg').hidden=!!at;$('mdot').toggleAttribute('hidden',!here);if(!at){for(const i of mapT.values())i.remove();mapT.clear();for(const i of['mp0','mp1','mgap'])$(i).removeAttribute('d');return}const box=$('map'),w=box.clientWidth/2,h=box.clientHeight/2,c=world(at[0],at[1]);
 if(!base0||Math.hypot(c[0]-base0[0],c[1]-base0[1])>20000){base0=c.map(Math.round);jump=true;for(const i of mapT.values())i.remove();mapT.clear()}
 box.classList.toggle('jump',!!jump);$('mlay').style.transform=`translate(${base0[0]-c[0]}px,${base0[1]-c[1]}px)`;$('mhead').style.display=face===null?'none':'';$('mdot').style.transform=`rotate(${face||0}deg)`;
 const want=new Set(),n=2**zoom;for(let x=Math.floor((c[0]-w-30)/TS);x<=(c[0]+w+30)/TS;x++)for(let y=Math.max(0,Math.floor((c[1]-h-30)/TS));y<=Math.min(n-1,(c[1]+h+30)/TS);y++){const k=zoom+'/'+(x%n+n)%n+'/'+y;want.add(k);if(mapT.has(k))continue;const i=new Image();i.alt='';i.style.left=x*TS-base0[0]+'px';i.style.top=y*TS-base0[1]+'px';i.onerror=()=>{i.remove();setTimeout(()=>{if(mapT.get(k)===i)mapT.delete(k)},15000)};i.src=NS+k+'.png';mapT.set(k,i);$('mtiles').append(i)}
 for(const[k,i]of mapT)if(!want.has(k)){i.remove();mapT.delete(k)}
 let d='',g='',q=null;for(const p of route){const a=world(p[0],p[1]),t=(a[0]-base0[0]).toFixed(1)+' '+(a[1]-base0[1]).toFixed(1);if(p[2]||!q){d+='M'+t;if(q)g+='M'+q+'L'+t}d+='L'+t;q=t}if(q&&here&&R0.on){const e=(c[0]-base0[0]).toFixed(1)+' '+(c[1]-base0[1]).toFixed(1);if(!cut)d+='L'+e}
 $('mp0').setAttribute('d',d);$('mp1').setAttribute('d',d);$('mgap').setAttribute('d',g)}
function zoomTo(z){z=Math.max(12,Math.min(18,z));if(z===zoom)return;zoom=z;base0=null;drawMap(true)}
$('min').onclick=()=>zoomTo(zoom+1);$('mout').onclick=()=>zoomTo(zoom-1);
const bigMap=o=>{$('map').classList.toggle('full',o);$('mopen').hidden=o;drawMap(true)};
$('mopen').onclick=()=>{if(here||route.length){bigMap(true);if(gps===null)track(true)}else{$('mmsg').textContent='Finding you…';track(true)}};$('mclose').onclick=()=>bigMap(false);addEventListener('resize',()=>drawMap(true));
function track(on){if(!on){if(gps!==null)navigator.geolocation.clearWatch(gps);gps=null;fixes=[];clearInterval(kmT);drawKm();return}
 if(gps!==null||!navigator.geolocation)return;gps=navigator.geolocation.watchPosition(p=>{const c=p.coords;if(c.accuracy<=100)located(c);if(c.accuracy>35||!R0.on)return;fixes.push({t:Date.now(),x:c.longitude,y:c.latitude,v:c.speed??-1});if(fixes.length>60)fixes.shift();drawKm()},e=>{if(!here)$('mmsg').textContent='Looking for a GPS signal…';if(e.code===1){track(false);here=null;$('mmsg').textContent='Turn on location to see the map';drawMap();toast('Location is off, so there is no map and your pace per km is an estimate')}},{enableHighAccuracy:true,maximumAge:0});kmT=setInterval(drawKm,2000)}
$('pkm').onclick=$('rkm').onclick=()=>{const v=live();let sec=Math.round((v>.6?1000/v:guess())/5)*5;dlg.innerHTML=`<h2>Set your pace</h2><p>When you run at ${target} steps a minute, how long does a kilometre take you? Copy it from your watch or running app.</p><div class="step"><button type="button" id="ka" aria-label="5 seconds faster"><i class="mn"></i></button><b id="kv" role="status"></b><button type="button" id="kb" aria-label="5 seconds slower">+</button></div><div class="row"><button class="btn alt" id="kx">Cancel</button><button class="btn" id="ks">Save</button></div>`;
 const d=n=>{sec=Math.max(60,Math.min(900,sec+n));$('kv').textContent=fmt(sec)+' /km'};d(0);hold('ka',()=>d(-5));hold('kb',()=>d(5));$('kx').onclick=()=>dlg.close();$('ks').onclick=()=>{mine={n:target,sec};try{localStorage.setItem(KEY+'my-pace',JSON.stringify(mine))}catch{}dlg.close();drawKm();toast('Saved. The estimate now matches you')};dlg.showModal()};
let swapT=0,swapN=0,waiting=false;
const paceBtn=()=>{const s=cur(),on=!!s?.pace&&!audio.paused;$('pgo').innerHTML=ico(on?I.pause:I.play);$('pgo').ariaLabel=on?'Pause':'Play this pace';$('psong').textContent=s?.pace?s.title:'';$('pprev').disabled=$('pnext').disabled=!s?.pace;$('ptr').classList.toggle('solo',!s?.pace);document.body.classList.toggle('pacing',!!s?.pace)};
$('pprev').innerHTML=ico(I.prev);$('pnext').innerHTML=ico(I.next);$('pprev').onclick=()=>step(-1);$('pnext').onclick=()=>step(1);
function drawPace(){$('kn').textContent=target+' steps a minute';$('pnum').textContent=target;$('pr').value=target;fill($('pr'),(target-SLOW)/(FAST-SLOW)*100);$('pl').textContent=level(target);const r=$('rpace');if(r)r.textContent=target+' steps a minute';drawKm()}
function startQueue(ids){base=[...ids];queue=[...ids];pos=0;if(repeat==='off'){repeat='all';modes()}load(true);render()}
// everything in this style that can bend to the chosen speed, the closest songs first, so it does not loop one song
const around=()=>{const t=near(target),P=pool(),w=vibe==='world',a=P.filter(s=>s.pace===t),b=mix(P.filter(s=>s.pace!==t&&(w?Math.abs(s.pace/target-1)<.07:near1(s))));return(w?mix([...a,...b]):[...a,...b]).map(s=>s.id)};
async function playPace(n,first){clearTimeout(swapT);const k=++swapN,was=cur()?.id;if(first)stopBuild();target=n;drawPace();const ids=around();if(first)ids.sort((a,b)=>(b===first)-(a===first));
 // the old song keeps playing until the new one is ready
 if(!audio.paused&&!urls.has(ids[0])){waiting=true;toast('Getting '+byId(ids[0]).title);await url(byId(ids[0])).catch(()=>{});if(k!==swapN)return;waiting=false;if(audio.paused||cur()?.id!==was)return}
 waiting=false;startQueue(ids)}
// what plays after this song, picked for the new pace
let heard=[];
function lineUp(){const id=queue[pos],ids=around().filter(x=>x!==id).sort((a,b)=>heard.indexOf(a)-heard.indexOf(b));queue=[id,...ids];base=[...queue];pos=0;if(ids[0])url(byId(ids[0])).catch(()=>{});if(view==='next')render();prefs()}
function setTarget(n){n=Math.max(SLOW,Math.min(FAST,Math.round(n)));if(n===target)return;target=n;drawPace();prefs();const s=cur();clearTimeout(swapT);if(!s?.pace)return;
 // only a song that has not really started is swapped for a closer one
 if(!waiting&&(near1(s)||!audio.paused||(resume||audio.currentTime)>1)){swapN++;bent=token;setRate(audio.paused?0:700);$('na').textContent=$('ma').textContent=by(s);tick();lockScreen();const nx=byId(queue[(pos+1)%queue.length]);if(!queue.some(i=>byId(i)?.pace===near(target))||nx?.pace&&(!near1(nx)||nx.pace!==near(target)&&nx.vibe===vibe))swapT=setTimeout(lineUp,500);return}
 swapT=setTimeout(()=>{if(!audio.paused)playPace(target);else{queue=around();base=[...queue];pos=0;load(false);render()}},400)}
// one tap is one step; holding keeps going
function hold(id,f){const b=$(id);let t=0,held=false;const stop=()=>{clearTimeout(t);t=0},go=()=>{held=true;f();t=setTimeout(go,90)};b.onpointerdown=()=>{held=false;stop();t=setTimeout(go,400)};b.onpointerup=b.onpointerleave=b.onpointercancel=stop;b.onclick=()=>{if(!held)f();held=false}}
// ---------- build up: speeds up in stages, then back down, on a clock that runs while music plays.
// Set in seconds per km (p); s holds the matching steps a minute ----------
let bu=null,buLast=null;try{const o=JSON.parse(localStorage.getItem(KEY+'my-build'))||{};buLast=o.last?.fast?o.last:null;if(o.bu?.p&&Date.now()-o.seen<3*36e5)bu={...o.bu,on:0}}catch{}
const buRan=()=>bu.ms+(bu.on?Date.now()-bu.on:0),keepBuild=()=>{try{localStorage.setItem(KEY+'my-build',JSON.stringify({last:buLast,bu:bu&&{...bu,ms:buRan(),on:0},seen:Date.now()}))}catch{}};
const stages=v=>{const a=[];for(let x=v.start;x>v.fast;x-=v.diff)a.push(x);return[...a,v.fast,...(v.down?a.reverse():[])]};
const buSpeed=n=>Math.max(SLOW,Math.min(FAST,bu.s[n]+bu.off));
const buPace=n=>bu.off?Math.round(paceAt(buSpeed(n))/5)*5:bu.p[n];
function buInfo(){const n=bu.n+1,left=fmt(Math.max(0,Math.ceil(bu.every*n-buRan()/1000)));if(n>=bu.s.length)return['Ends in',left];return[`${buSpeed(n)<target?'Down':'Up'} to ${fmt(buPace(n))} /km`,'in '+left]}
function drawBuild(){$('bt').hidden=!bu;$('pbest').hidden=!!bu;if(!bu)return;const[a,b]=buInfo();if($('bt').firstChild.textContent!==a)$('bt').firstChild.textContent=a;$('bt').lastChild.textContent=b}
function stopBuild(){if(!bu)return;bu=null;keepBuild();drawBuild();clock()}
function buTick(){if(!bu)return;
 if(target!==buSpeed(bu.n))bu.off=target-bu.s[bu.n];// speed changed by hand: the rest of the build up moves with it
 const n=Math.floor(buRan()/1000/bu.every);if(n>=bu.s.length){stopBuild();say('Build up done.');toast('Build up done');return}
 if(n!==bu.n){const x=buSpeed(n),up=x>target;bu.n=n;setTarget(x);keepBuild();say(`${up?'Speeding up':'Slowing down'} to ${words(buPace(n))} a kilometre.`)}else if(Date.now()-(buTick.at||0)>5000){buTick.at=Date.now();keepBuild()}
 drawBuild();if(!$('runner').hidden)drawPlan()}
audio.addEventListener('playing',()=>{if(bu&&!bu.on)bu.on=Date.now()});audio.addEventListener('pause',()=>{if(bu?.on){bu.ms=buRan();bu.on=0;keepBuild()}});audio.addEventListener('timeupdate',buTick);setInterval(buTick,500);
function startBuild(v){buLast=v;const p=stages(v),s=p.map(stepsAt);if(plan.iv)setPlan({iv:null});if(cur()?.pace&&!audio.paused&&!waiting)setTarget(s[0]);else playPace(s[0]);bu={p,s,every:v.every,off:0,n:0,ms:0,on:audio.paused?0:Date.now()};keepBuild();drawBuild();clock();toast(`Build up started at ${fmt(p[0])} /km`)}
function buildUp(){const f0=Math.max(60,Math.min(870,Math.round(guess()/15)*15)),v={fast:f0,start:Math.min(900,f0+90),diff:30,every:120,down:true,...buLast};
 const R={start:['Start at',x=>{v.start=Math.max(75,Math.min(900,v.start+x*15));v.fast=Math.min(v.fast,v.start-15)},fmt],fast:['Speed up to',x=>{v.fast=Math.max(60,Math.min(885,v.fast+x*15));v.start=Math.max(v.start,v.fast+15)},fmt],diff:['Change by',x=>{v.diff=Math.max(15,Math.min(300,v.diff+x*15))},fmt],every:['Change every',x=>{const q=v.every+(x<0?-1:0)>=120?30:10;v.every=Math.max(10,Math.min(1200,v.every+x*q))},fmt]};
 dlg.innerHTML=`<h2>Build up</h2><p class="credit">Pace in minutes per km</p>${Object.entries(R).map(([k,x])=>setRow('b'+k,x[0])).join('')}${seg('bk',[['y','Up, then down'],['n','Only up']],'y')}<p class="credit" id="bi"></p><div class="row"><button class="btn alt" id="bx">${bu?'Close':'Cancel'}</button>${bu?'<button class="btn alt" id="bstop">Stop</button>':''}<button class="btn" id="bok">${bu?'Restart':'Start'}</button></div>`;
 const d=()=>{for(const k in R)$('b'+k+'v').textContent=R[k][2](v[k]);for(const b of $('bk').children)b.ariaPressed=(b.dataset.k==='y')===v.down;const a=stages(v).map(fmt),m=a.length*v.every/60;$('bi').textContent=`${a.length>9?a.slice(0,4).join(', ')+' … '+a.slice(-3).join(', '):a.join(', ')} per km. ${m<1?'Under a minute':'About '+Math.round(m)+(Math.round(m)===1?' minute':' minutes')} in all.${plan.iv?' Intervals will be switched off.':''}`};
 for(const k in R){hold('b'+k+'m',()=>{R[k][1](-1);d()});hold('b'+k+'p',()=>{R[k][1](1);d()})}
 $('bk').onclick=e=>{const b=e.target.closest('button');if(b){v.down=b.dataset.k==='y';d()}};$('bx').onclick=()=>dlg.close();if(bu)$('bstop').onclick=()=>{dlg.close();stopBuild()};$('bok').onclick=()=>{dlg.close();startBuild(v)};d();dlg.showModal()}
function drawVibes(){$('vibes').innerHTML=Object.entries(VIBES).map(([k,[n,w]])=>`<button data-k="${k}" aria-pressed="${k===vibe}"><b>${n}</b><small>${w}</small></button>`).join('')}
$('vibes').onclick=e=>{const b=e.target.closest('button');if(!b||b.dataset.k===vibe)return;vibe=b.dataset.k;for(const x of $('vibes').children)x.ariaPressed=x===b;b.scrollIntoView({inline:'center',block:'nearest',behavior:'smooth'});render();savedPace();prefs();if(cur()?.pace&&!audio.paused)playPace(target)};
for(const[a,b]of['pm pp','km kp','rm rp'].map(x=>x.split(' '))){hold(a,()=>setTarget(target-1));hold(b,()=>setTarget(target+1))}$('pr').oninput=e=>setTarget(+e.target.value);$('pgo').onclick=()=>{const s=cur();if(s?.pace&&!audio.paused){talk=false;audio.pause()}else if(s?.pace&&audio.src&&fits(s)&&pool().some(x=>x.file===s.file))start();else playPace(target)};$('pup').onclick=$('bt').onclick=buildUp;
$('ptap').onclick=()=>{let t=[],v=0;audio.pause();dlg.innerHTML='<h2>Find my pace</h2><p>Jog on the spot and tap once for every footstep, left and right. Your steps a minute can match another runner’s even when your speeds are different.</p><button id="tap">Tap</button><p class="empty" id="tapr" role="status">Tap at least 8 times</p><div class="row"><button class="btn alt" id="tapx">Cancel</button><button class="btn" id="tapok" disabled>Use this pace</button></div>';
 const hit=()=>{const n=performance.now();if(t.length&&n-t.at(-1)>1500)t=[];t.push(n);t=t.slice(-17);$('tap').textContent=t.length<8?'Keep tapping':'Tap';if(t.length>=8){v=Math.round(6e4*(t.length-1)/(t.at(-1)-t[0]));$('tapr').textContent=v+' steps a minute'+(v<SLOW?'. The slowest pacer is '+SLOW:v>FAST?'. The fastest pacer is '+FAST:'');$('tapok').disabled=false}};
 $('tap').onpointerdown=hit;$('tap').onkeydown=e=>{if((e.key===' '||e.key==='Enter')&&!e.repeat){e.preventDefault();hit()}};$('tapx').onclick=()=>dlg.close();$('tapok').onclick=()=>{dlg.close();if(cur()?.pace&&!audio.paused)setTarget(v);else playPace(Math.max(SLOW,Math.min(FAST,v)))};dlg.showModal()};
let savingPace=false;
$('psave').onclick=async()=>{if(savingPace)return;savingPace=true;const b=$('psave'),P=pool(),name=VIBES[vibe][0];b.disabled=true;try{navigator.storage?.persist?.()}catch{}let bad=0;for(const[i,s]of P.entries()){$('psl').textContent=`Saving ${i+1} of ${P.length}`;try{await pacerBlob(s)}catch{bad++}}savingPace=false;await savedPace();toast(bad?bad+' tracks could not be saved. Try again':name+' is saved for offline')};
// the first version of a song has no key of its own; a remade one is marked in kv, so no song has to be read to find out
const isSaved=s=>(s.ver>1?tx('kv','readonly',o=>o.count('pace-v'+s.ver+'-'+s.file)):tx('files','readonly',o=>o.count('pace-'+s.file))).catch(()=>0);
async function savedPace(){if(savingPace)return;const P=pool(),v=vibe;let n=0;if(idb)for(const s of P)if(await isSaved(s))n++;if(v!==vibe||savingPace)return;const b=$('psave'),all=n===P.length;b.disabled=all||!idb;$('psl').textContent=all?'Saved offline':n?`Save ${P.length-n} more`:`Save, ${VIBES[vibe][2]} MB`}
$('rpace').onclick=()=>{const s=cur();if(!(s?.pace&&!audio.paused))playPace(target)};

// ---------- dialogs ----------
const dlg=$('dlg');dlg.onclick=e=>{if(e.target===dlg)dlg.close()};
function ask(title,fields,ok){dlg.innerHTML=`<form><h2>${esc(title)}</h2>${fields.map(([k,l,v])=>`<label>${l}<input type="text" id="f-${k}" name="${k}" maxlength="200" value="${esc(v)}"></label>`).join('')}<div class="row"><button type="button" class="btn alt">Cancel</button><button class="btn">Save</button></div></form>`;const f=dlg.firstChild;f.querySelector('[type=button]').onclick=()=>dlg.close();f.onsubmit=e=>{e.preventDefault();const v={};fields.forEach(([k])=>v[k]=f.elements[k].value.trim());dlg.close();ok(v)};if(!dlg.open)dlg.showModal();f.querySelector('input').select()}
function menu(s){const l=list(),i=l?l.ids.indexOf(s.id):-1,it=[['Play next',()=>{if(s.id===queue[pos])return;const at=queue.indexOf(s.id);if(at>=0){queue.splice(at,1);if(at<pos)pos--}queue.splice(pos+1,0,s.id);if(pos<0){pos=0;load(false)}render();prefs();toast('Plays next')}]];
 const move=d=>()=>{l.ids.splice(i,1);l.ids.splice(i+d,0,s.id);saveLists();render()};
 if(l){if(i>0)it.push(['Move up',move(-1)]);if(i<l.ids.length-1)it.push(['Move down',move(1)]);it.push(['Remove from this playlist',()=>{l.ids.splice(i,1);saveLists();render()}])}
 lists.filter(x=>x!==l&&!x.ids.includes(s.id)).forEach(x=>it.push(['Add to '+x.name,()=>{x.ids.push(s.id);saveLists();render();toast('Added to '+x.name)}]));
 if(s.remote?.save&&!s.offline)it.push(['Save for offline',()=>grab(s)]);it.push(['Add to a new playlist',()=>ask('New playlist',[['name','Name','']],v=>{lists.push({id:uid(),name:v.name||'My playlist',ids:[s.id]});saveLists();render()}),1]);if(!s.pace)it.push(['Edit details',()=>ask('Edit details',[['title','Title',s.title],['artist','Artist',s.artist],['album','Album',s.album]],v=>{Object.assign(s,v,{title:v.title||s.title});saveSong(s);render();now()}),1],['Delete from library',()=>remove(s)]);
 dlg.innerHTML=`<h2>${esc(s.title)}</h2>${it.map(([t],k)=>`<button class="item" data-k="${k}">${esc(t)}</button>`).join('')}<div class="row"><button class="btn alt">Close</button></div>`;
 dlg.querySelectorAll('button').forEach(b=>b.onclick=()=>{const x=it[b.dataset.k];if(!x?.[2])dlg.close();x?.[1]()});if(!dlg.open)dlg.showModal()}
async function remove(s){let f;try{f=await get('files',s.id);await del('songs',s.id);await del('files',s.id)}catch{toast('Could not delete that song');return}
 const was=lists.map(l=>[l,l.ids.indexOf(s.id)]),playing=!audio.paused,isCur=s.id===queue[pos];songs=songs.filter(x=>x!==s);lists.forEach(l=>l.ids=l.ids.filter(x=>x!==s.id));base=base.filter(x=>x!==s.id);const before=queue.slice(0,pos).filter(x=>x===s.id).length;queue=queue.filter(x=>x!==s.id);pos-=before;if(pos>=queue.length)pos=queue.length?0:-1;saveLists();if(isCur)load(playing);render();prefs();
 toast('Song deleted',async()=>{try{if(f)await put('files',s.id,f);await put('songs',s.id,s)}catch{toast('Could not bring it back');return}songs.push(s);was.forEach(([l,i])=>{if(i>=0)l.ids.splice(i,0,s.id)});saveLists();render()})}
let toastT;function toast(t,undo){clearTimeout(toastT);const b=$('toast');b.textContent=t;if(undo){const u=document.createElement('button');u.textContent='Undo';u.onclick=()=>{b.hidden=true;undo()};b.append(u)}b.hidden=false;toastT=setTimeout(()=>b.hidden=true,undo?8000:3500)}

// ---------- adding files ----------
async function addFiles(fs){fs=[...fs];if(!fs.length)return;let ok=0,dup=0,bad=0,full=false;try{navigator.storage?.persist?.()}catch{}
 for(const[i,f]of fs.entries()){if(!/^audio\//.test(f.type)&&!/\.(mp3|m4a|aac|wav|ogg|opus|flac|mp4|weba|webm)$/i.test(f.name)){bad++;continue}
  const src=f.name+'|'+f.size;if(songs.some(s=>s.src===src)){dup++;continue}toast(`Adding ${i+1} of ${fs.length}`);
  try{const dur=await length(f);if(dur<0){bad++;continue}const buf=await f.arrayBuffer();let t={};try{t=tags(buf)}catch{}
   const nm=f.name.replace(/\.[^.]+$/,'').replace(/_/g,' '),m=nm.match(/^(?:\d+[\s.-]+)?(.+?) - (.+)$/),s={id:uid(),title:t.title||(m?m[2]:nm),artist:t.artist||(m?m[1]:''),album:t.album||'',cover:t.cover,coverType:t.coverType,dur,added:Date.now(),src};
   await put('files',s.id,{buf,type:f.type||'audio/mpeg'});try{await put('songs',s.id,s)}catch(e){await del('files',s.id);throw e}songs.push(s);if(list()){list().ids.push(s.id);saveLists()}ok++;render()}
  catch(e){if(e?.name==='QuotaExceededError'){full=true;break}bad++}}
 if(ok&&view==='pace'&&(document.body.dataset.tab==='lib'||innerWidth>=680)){view='all';render();prefs()}
 toast([ok?`${ok} ${ok===1?'song':'songs'} added`:'',dup?`${dup} already here`:'',bad?`${bad} could not be played by this browser`:'',full?'Storage is full, delete some songs first':''].filter(Boolean).join('. '))}
$('add').onclick=()=>$('file').click();$('file').onchange=async e=>{const f=[...e.target.files];e.target.value='';await addFiles(f)};
let depth=0;addEventListener('dragenter',e=>{if(e.dataTransfer?.types.includes('Files')){depth++;document.body.classList.add('drop')}});addEventListener('dragleave',()=>{if(--depth<=0){depth=0;document.body.classList.remove('drop')}});addEventListener('dragover',e=>e.preventDefault());addEventListener('drop',e=>{e.preventDefault();depth=0;document.body.classList.remove('drop');addFiles(e.dataTransfer.files)});
addEventListener('keydown',e=>{if(e.target.closest('input,select,button,dialog')||dlg.open||!$('runner').hidden||e.ctrlKey||e.metaKey||e.altKey)return;const k=e.key;if(k===' '){e.preventDefault();toggle()}else if(k==='ArrowRight')audio.currentTime+=10;else if(k==='ArrowLeft')audio.currentTime-=10;else if(k==='n')step(1);else if(k==='p')step(-1);else if(k==='/'){e.preventDefault();$('q').focus()}});
addEventListener('pagehide',prefs);
const barRO=new ResizeObserver(()=>document.documentElement.style.setProperty('--bar',$('bar').offsetHeight+$('nav').offsetHeight+'px'));barRO.observe($('bar'));

// ---------- app tabs (phones) ----------
document.addEventListener('error',e=>{const i=e.target;if(i.tagName==='IMG'&&i.classList.contains('art')&&!i.dataset.f){i.dataset.f=1;i.src='runner-192.png'}},true);
const NAV=[['pace','Run','<circle cx="12" cy="13.500" r="7.500"/><path d="M12 9.500v4l2.500 2M9.500 2.500h5"/>'],['lib','Music','<path d="M9 18V5l11-2v13"/><circle cx="6.500" cy="18" r="2.500"/><circle cx="17.500" cy="16" r="2.500"/>'],['runs','My runs','<path d="M6 20c8 0 9-4 5-7s-2-8 7-8"/><circle cx="6" cy="20" r="1.500"/><circle cx="18" cy="5" r="1.500"/>']];
$('nav').innerHTML=NAV.map(([k,t,d])=>`<button data-t="${k}">${ico(d)}${t}</button>`).join('');
// Playing opens over the tab you came from. Each tab keeps its place, and Music remembers which list was open
let from='pace',music='pace';const kept={};
function go(t){const B=document.body.dataset,box=x=>x==='runs'?$('runs'):$('lib');if(B.tab&&B.tab!=='play')kept[B.tab]=box().scrollTop;if(B.tab==='runs')kept.runs=$('runs').scrollTop;if(t!=='play'){if(from==='lib')music=view;from=t}
 B.tab=t;$('runs').hidden=t!=='runs';$('nav').querySelectorAll('button').forEach(b=>b.dataset.t===from?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));animate();if(t==='pace')best();if(t==='play')return;
 const v=t==='pace'?'pace':t==='lib'?music:view;if(v!==view){view=v;limit=200;query='';$('q').value='';render();prefs()}box(t).scrollTop=kept[t]||0}
$('nav').onclick=e=>{const t=e.target.closest('button')?.dataset.t;if(t==='runs')showRuns();else if(t)go(t)};$('mini').onclick=$('psong').onclick=()=>go('play');$('dback').onclick=()=>go(from);
$('aboutb').onclick=()=>{dlg.innerHTML=`<h2>${SKIN.name}</h2><p>The pacer music is original, made for this app and played by computer-made instruments. The world styles are inspired by each tradition.</p><p>Songs you add and runs you save stay on this device only. Keep your original music files, and back up your runs in My runs.</p><p>Your location is used only during a run, for your pace and the map. The map pictures and place names come from OpenStreetMap, so it can tell which area you are looking at.</p><p class="credit">${esc($('aboutb').textContent.split(', ')[1])}</p><div class="row"><button class="btn">Close</button></div>`;dlg.querySelector('button').onclick=()=>dlg.close();dlg.showModal()};
for(const x of['gesturestart','gesturechange','dblclick'])document.addEventListener(x,e=>e.preventDefault(),{passive:false});

// ---------- run mode: the timer is stored as timestamps, so it stays right while the phone is locked ----------
let R0={on:0,ms:0},lock=null,tickT=0;try{R0={...R0,...JSON.parse(localStorage.getItem(KEY+'my-run'))}}catch{}
const ran=()=>R0.ms+(R0.on?Date.now()-R0.on:0),keep=()=>{try{localStorage.setItem(KEY+'my-run',JSON.stringify(R0))}catch{}};
let starting=false;cut=!R0.on;const hms=t=>{t=Math.floor(t);const h=Math.floor(t/3600),p=n=>String(n).padStart(2,'0');return h?h+':'+p(Math.floor(t/60)%60)+':'+p(t%60):Math.floor(t/60)+':'+p(t%60)};
function clock(){const t=Math.floor(ran()/1000);$('clock').textContent=hms(t);$('rend').disabled=t<1;if(R0.on&&!$('runner').hidden)drawDist();drawPlan();$('rgo').textContent=R0.on?'Pause run':t?'Resume run':'Start run';$('run').textContent=R0.on?'Run in progress':'Run mode';$('pstart').textContent=R0.on?'Run in progress':t?'Back to your run':SKIN.start}
async function awake(){const want=!$('runner').hidden&&$('wake').checked&&document.visibilityState==='visible';if(!want){lock?.release();lock=null;return}if(lock&&!lock.released)return;try{lock=await navigator.wakeLock.request('screen')}catch{}}
if(!navigator.wakeLock)$('wakel').hidden=true;
const openRun=o=>{$('runner').hidden=!o;document.documentElement.classList.toggle('running',o);document.body.style.overflow=o?'hidden':'';clearInterval(tickT);animate();if(!o){bigMap(false);if(!R0.on)track(false)}if(o){if(R0.on)track(true);requestAnimationFrame(()=>drawMap(true));drawDist();tickT=setInterval(clock,500);$('rexit').focus()}else document.activeElement?.blur();clock();tick();awake()};
$('run').onclick=()=>openRun(true);$('hruns').onclick=()=>showRuns();
$('pstart').onclick=()=>{openRun(true);wakeVoice();if(R0.on||ran()>=1000)return;starting=audio.paused;if(starting)$('pgo').onclick();$('rgo').onclick();starting=false};
$('rexit').onclick=()=>openRun(false);$('wake').onchange=awake;document.addEventListener('visibilitychange',()=>{clock();awake()});
const pauseRun=()=>{settle();R0.ms=ran();R0.on=0;track(false);keep();clock();drawMap();drawDist()};
$('rgo').onclick=()=>{if(R0.on){pauseRun();return}if(!ran()){route=[];saveRoute();R0={on:0,ms:0,goal:plan.goal,iv:plan.iv,base:target,ivAt:0};if(plan.iv)stopBuild()}cut=true;say(ran()?'Carry on.':'Let’s go.');R0.start??=Date.now();R0.seen=R0.ms;R0.on=Date.now();if(!here)$('mmsg').textContent='Finding you…';track(true);drawMap();drawDist();if(audio.paused&&!starting)toggle();keep();clock();coach()};
const clearRun=()=>{if(R0.iv&&R0.ph!=null)setTarget(R0.base);route=[];cut=true;saveRoute();R0={on:0,ms:0};keep();clock();drawMap();drawDist()};
// ---------- coach: a goal, intervals and spoken updates. Worked out from the run clock, so a reload or a locked phone cannot confuse it ----------
let plan={goal:null,iv:null,voice:true,last:{warm:5,fast:60,slow:120,rounds:8,up:15}};try{plan={...plan,...JSON.parse(localStorage.getItem(KEY+'my-plan'))}}catch{}
const TTS=window.speechSynthesis;$('voice').checked=plan.voice;$('voicel').hidden=$('pvoice').hidden=!TTS;const savePlan=()=>{try{localStorage.setItem(KEY+'my-plan',JSON.stringify(plan))}catch{}};
const setVoice=on=>{plan.voice=on;savePlan();if(on)say('Voice on.');else TTS?.cancel();clock()};$('voice').onchange=e=>setVoice(e.target.checked);$('pvoice').onclick=()=>setVoice(!plan.voice);
// some phones stop the music while a voice speaks, so it is started again afterwards
function say(t){if(!TTS||!plan.voice)return;try{const u=new SpeechSynthesisUtterance(t);u.lang=/^en/.test(navigator.language)?navigator.language:'en-US';if(!audio.paused)talk=true;u.onend=u.onerror=()=>{if(TTS.pending||!talk)return;talk=false;if(audio.paused)start()};say.u=u;TTS.speak(u)}catch{}}
const words=t=>{t=Math.round(t);const m=Math.floor(t/60),x=t%60,p=(n,w)=>n+' '+w+(n===1?'':'s');return[m?p(m,'minute'):'',x?p(x,'second'):''].filter(Boolean).join(' ')||'0 seconds'},kmWord=k=>k+(k===1?' kilometre':' kilometres');
const covered=()=>{const off=R0.on?(ran()-(R0.seen||0))/1000:0;return metres(route,(R0.extra||0)+(off>30?off*1000/guess():0)).m};
// phones only let a page speak once a tap has started a voice, so a silent one is played when an open run is reopened
const wakeVoice=()=>{if(R0.on&&TTS&&plan.voice&&!say.u)try{const u=say.u=new SpeechSynthesisUtterance('ok');u.volume=0;TTS.speak(u)}catch{}};
// which part of the intervals we are in: n counts parts, 0 = warm-up, odd = fast, even = easy, -1 = finished
function phase(){const v=R0.iv;if(!v)return null;const t=(ran()-(R0.ivAt||0))/1000-v.warm*60,c=v.fast+v.slow;if(t<0)return{n:0,left:-t};const k=Math.floor(t/c),x=t-k*c;if(k>=v.rounds)return{n:-1,left:0};return x<v.fast?{n:2*k+1,left:v.fast-x,round:k+1}:{n:2*k+2,left:c-x,round:k+1}}
const wanted=n=>Math.min(FAST,R0.base+(n>0&&n%2?R0.iv.up:0));
function coach(){if(!R0.on)return;const sec=ran()/1000,m=covered(),k=Math.floor(m/1000);
 if(k>(R0.km||0)){const one=k===(R0.km||0)+1,t=one?sec-(R0.kmAt||0):sec/m*1000;R0.km=k;R0.kmAt=sec;keep();say(`${kmWord(k)}. ${k===1?'':one?'Last one, ':'Average, '}${words(t)}.`)}
 const g=R0.goal;if(g){const f=(g.k==='km'?m/1000:sec/60)/g.n;if(f>=1&&!R0.won){R0.won=R0.half=1;keep();say(`Goal reached. ${g.k==='km'?kmWord(g.n):words(g.n*60)}. Well done.`)}else if(f>=.5&&!R0.half){R0.half=1;keep();say('Halfway to your goal.')}}
 const p=phase();if(p){if(R0.ph!=null&&target!==wanted(R0.ph))R0.base=Math.max(SLOW,target-(R0.ph>0&&R0.ph%2?R0.iv.up:0));
  if(p.n!==R0.ph){R0.ph=p.n;keep();setTarget(wanted(p.n));const v=R0.iv;say(p.n===0?`Warm up. ${words(p.left)}.`:p.n<0?'Intervals done. Nice and easy now.':p.n%2?`Round ${p.round} of ${v.rounds}. Fast, ${words(v.fast)}.`:`Easy, ${words(v.slow)}.`)}}}
setInterval(coach,1000);setInterval(()=>{if(R0.on&&$('runner').hidden)drawGoal()},500);
// time still to run, or the distance so far, for the corner of the Run page and the live run
const goalNow=g=>g.k==='km'?[covered()/1000>=g.n,(Math.floor(covered()/10)/100).toFixed(2)]:[ran()>=g.n*6e4,hms(Math.max(0,g.n*60-Math.floor(ran()/1000)))];
function drawGoal(){const g=ran()>=1000||R0.on?R0.goal:plan.goal,e=$('pg');e.hidden=!g;if(!g)return;const[done,v]=goalNow(g);e.firstChild.textContent=done?'Goal':g.k==='km'?'Distance':'Time left';e.children[1].textContent=done?'Done':v;e.lastChild.textContent=g.k==='km'?'of '+goalText(g):''}
const goalText=g=>!g?'None':g.k==='km'?g.n+' km':g.n+' min';
function drawPlan(){const g=R0.goal,p=ran()>0?phase():null;$('rplan').hidden=!g&&!p&&!bu;$('riv').hidden=!p&&!bu;if(bu&&!p)$('riv').textContent=buInfo().join(' ');$('rgbar').hidden=$('rgt').hidden=!g;if(p)$('riv').textContent=p.n<0?'Intervals done':`${p.n?p.n%2?'Fast':'Easy':'Warm up'} ${fmt(Math.ceil(p.left))}${p.round?', round '+p.round+' of '+R0.iv.rounds:''}`;
 if(g){const v=g.k==='km'?covered()/1000:ran()/6e4;$('rgbar').firstChild.style.width=Math.min(100,v/g.n*100)+'%';const[done,now]=goalNow(g);$('rgt').textContent=done?`Goal reached: ${goalText(g)}`:g.k==='km'?`${now} of ${goalText(g)}`:`${now} left of ${goalText(g)}`}
 drawGoal();
 $('voice').checked=plan.voice;$('pvoice').ariaChecked=plan.voice;$('pvoice').lastChild.textContent=plan.voice?'On':'Off';$('pgoal').lastChild.textContent=goalText(plan.goal);$('pint').lastChild.textContent=plan.iv?`${plan.iv.rounds} × ${fmt(plan.iv.fast)}`:'Off'}
// a change made in the middle of a run counts from that moment
function setPlan(o){if(o.iv)stopBuild();Object.assign(plan,o);savePlan();if(ran()>=1000){if('goal'in o){R0.goal=o.goal;R0.won=R0.half=0}if('iv'in o){if(R0.iv&&R0.ph!=null)setTarget(R0.base);R0.iv=o.iv;R0.base=target;R0.ivAt=ran();R0.ph=null}keep()}clock()}
const seg=(id,a,on)=>`<div class="seg" id="${id}">${a.map(([k,t])=>`<button type="button" data-k="${k}" aria-pressed="${k===on}">${t}</button>`).join('')}</div>`,setRow=(id,t)=>`<div class="set"><span>${t}</span><button type="button" id="${id}m" aria-label="${t}, less"><i class="mn"></i></button><b id="${id}v" role="status"></b><button type="button" id="${id}p" aria-label="${t}, more">+</button></div>`;
$('pg').onclick=$('pgoal').onclick=()=>{let k=plan.goal?.k||'none';const n={km:5,min:30};if(plan.goal)n[k]=plan.goal.n;dlg.innerHTML=`<h2>Goal</h2>${seg('gk',[['none','None'],['km','Distance'],['min','Time']],k)}<div id="gs">${setRow('g','Run for')}</div><div class="row"><button class="btn alt" id="gx">Cancel</button><button class="btn" id="gok">Save</button></div>`;
 const d=()=>{$('gs').hidden=k==='none';if(k!=='none')$('gv').textContent=goalText({k,n:n[k]});for(const b of $('gk').children)b.ariaPressed=b.dataset.k===k},add=x=>{n[k]=k==='km'?Math.max(.5,Math.min(100,n.km+x*.5)):Math.max(5,Math.min(600,n.min+x*5));d()};
 $('gk').onclick=e=>{const b=e.target.closest('button');if(b){k=b.dataset.k;d()}};hold('gm',()=>add(-1));hold('gp',()=>add(1));$('gx').onclick=()=>dlg.close();$('gok').onclick=()=>{dlg.close();setPlan({goal:k==='none'?null:{k,n:n[k]}})};d();dlg.showModal()};
$('pint').onclick=()=>{let on=plan.iv?'on':'off';const v={...plan.last,...plan.iv},R={rounds:['Rounds',1,30,1,x=>x],fast:['Fast for',10,900,0,fmt],slow:['Easy for',10,900,0,fmt],up:['Speed up by',5,60,5,x=>'+'+x],warm:['Warm up',0,30,1,x=>x?x+' min':'None']};
 dlg.innerHTML=`<h2>Intervals</h2>${seg('ik',[['off','Off'],['on','On']],on)}<div id="is">${Object.entries(R).map(([k,x])=>setRow('i'+k,x[0])).join('')}<p class="credit" id="it"></p></div><div class="row"><button class="btn alt" id="ix">Cancel</button><button class="btn" id="iok">Save</button></div>`;
 const d=()=>{$('is').hidden=on==='off';for(const b of $('ik').children)b.ariaPressed=b.dataset.k===on;for(const k in R)$('i'+k+'v').textContent=R[k][4](v[k]);$('it').textContent=`About ${Math.round(v.warm+v.rounds*(v.fast+v.slow)/60)} minutes in all. Pacer music speeds up and slows down for you. With your own songs you only hear the voice.`};
 for(const k in R){const[,lo,hi,st]=R[k],f=x=>{const q=st||(v[k]+(x<0?-1:0)>=120?30:10);v[k]=Math.max(lo,Math.min(hi,v[k]+x*q));d()};hold('i'+k+'m',()=>f(-1));hold('i'+k+'p',()=>f(1))}
 $('ik').onclick=e=>{const b=e.target.closest('button');if(b){on=b.dataset.k;d()}};$('ix').onclick=()=>dlg.close();$('iok').onclick=()=>{dlg.close();const same=on==='on'&&JSON.stringify(plan.iv)===JSON.stringify(v);if(!same)setPlan({last:v,iv:on==='on'?v:null})};d();dlg.showModal()};
// ---------- saved runs ----------
let runs=[],openId=null;const saveRuns=()=>put('kv','runs',runs);
const kms=m=>(m/1000).toFixed(2)+' km',paceOf=x=>x.m>=50?kmText(x.ms/x.m):'–:––',day=(t,o)=>new Date(t).toLocaleString(undefined,o);
async function placeName(p){const d=await json(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=14&lat=${p[0].toFixed(3)}&lon=${p[1].toFixed(3)}`),a=d.address||{};return[...new Set([a.leisure||a.park||a.suburb||a.neighbourhood||a.quarter||a.hamlet||a.road,a.city||a.town||a.village||a.municipality||a.county])].filter(Boolean).join(', ')}
$('rend').onclick=()=>{if(!ran())return;if(R0.on)pauseRun();const{m,est}=metres(route,R0.extra),start=R0.start||Date.now()-R0.ms,h=new Date(start).getHours(),walk=m>=50&&R0.ms/m>630,s=cur(),x={id:uid(),start,ms:R0.ms,m:Math.round(m),est:Math.round(est),extra:Math.round(R0.extra||0),place:'',spm:s?.pace?(R0.iv?R0.base:target):0,music:s?.pace?VIBES[s.vibe][0]:'',route:route.map(p=>[...p])};
 x.name=(h<5?'Night':h<12?'Morning':h<17?'Afternoon':h<21?'Evening':'Night')+(walk?' walk':' run');if(route.length)placeName(route[0]).then(p=>{x.place=p;const e=$('fplace');if(e)e.textContent=p;if(runs.includes(x))saveRuns()}).catch(()=>{});
 dlg.innerHTML=`<h2>Save this run?</h2><label>Name<input type="text" id="fname" maxlength="80" value="${esc(x.name)}"></label><p id="fplace"></p>${nums(x)}<div class="row"><button class="btn alt" id="fdel">Delete</button><button class="btn alt" id="fgo">Keep going</button><button class="btn hot" id="fsave">Save run</button></div>`;
 $('fgo').onclick=()=>{dlg.close();$('rgo').onclick()};
 $('fdel').onclick=()=>{dlg.close();const was=R0,path=route;clearRun();openRun(false);toast('Run deleted',()=>{openRun(true);R0=was;route=path;saveRoute();keep();clock();drawMap();drawDist()})};
 $('fsave').onclick=async()=>{x.name=$('fname').value.trim()||x.name;runs.unshift(x);try{navigator.storage?.persist?.()}catch{}try{await saveRuns()}catch{runs.shift();toast('Your phone is out of space, so the run is not saved yet. Free some up and tap Finish again');dlg.close();return}dlg.close();clearRun();openRun(false);showRuns(x.id);const nb=runs.length>1?bests().filter(b=>b.run===x).map(b=>b.name.toLowerCase()):[];toast(nb.length?'Run saved. New best: '+nb.join(', '):'Run saved')};dlg.showModal();$('fsave').focus()};
const nums=x=>`<div class="rnum"><div><b>${x.est>50?'about ':''}${(x.m/1000).toFixed(2)}</b><span>km</span></div><div><b>${hms(x.ms/1000)}</b><span>time</span></div><div><b>${paceOf(x)}</b><span>average per km</span></div>${x.spm?`<div><b>${x.spm}</b><span>steps a minute, ${esc(x.music)}</span></div>`:''}</div>`;
// time for each kilometre, from the route
function splits(x){if(x.est>x.m*.2||x.edited)return[];const a=x.route,out=[];let m=0,t0=0,next=1000;for(let i=1;i<a.length;i++){const l=a[i][2],d=l>0?l:l?0:apart(a[i-1],a[i]);if(!d)continue;while(m+d>=next){const t=a[i-1][3]+(a[i][3]-a[i-1][3])*(next-m)/d;out.push([String(out.length+1),t-t0]);t0=t;next+=1000}m+=d}
 const left=m-(next-1000);if(out.length&&left>=100)out.push([(left/1000).toFixed(1),(x.ms/1000-t0)/left*1000]);return out}
// personal bests. A kilometre under 2 minutes is a GPS jump or a car, not a run
function bests(){let km=null,five=null,far=null;for(const x of runs){if(x.m>=50&&x.est<=x.m*.2&&(!far||x.m>far.v))far={v:x.m,run:x};const a=splits(x).filter(v=>!v[0].includes('.')).map(v=>v[1]);a.forEach((v,i)=>{if(v>=120&&(!km||v<km.v))km={v,run:x};if(i>=4){const w=a.slice(i-4,i+1),t=w.reduce((p,q)=>p+q,0);if(Math.min(...w)>=120&&(!five||t<five.v))five={v:t,run:x}}})}
 return[km&&{name:'Fastest km',text:hms(Math.round(km.v)),run:km.run},five&&{name:'Fastest 5 km',text:hms(Math.round(five.v)),run:five.run},far&&{name:'Longest run',text:kms(far.v),run:far.run}].filter(Boolean)}
let day1=1;try{const l=new Intl.Locale(navigator.language);day1=(l.getWeekInfo?.()||l.weekInfo)?.firstDay??1}catch{}
const weekOf=(t,add=0)=>{const d=new Date(t);return new Date(d.getFullYear(),d.getMonth(),d.getDate()-(d.getDay()-day1+7)%7+add).getTime()},total=a=>({m:a.reduce((t,r)=>t+r.m,0),ms:a.reduce((t,r)=>t+r.ms,0),n:a.length}),count=n=>n+(n===1?' run':' runs');
function weekCard(){const w=weekOf(Date.now()),a=runs.filter(r=>weekOf(r.start)===w),t=total(a),p=total(runs.filter(r=>weekOf(r.start)===weekOf(w,-7))),D=Array.from({length:7},(_,i)=>{const d=weekOf(w,i);return{d,...total(a.filter(r=>new Date(r.start).toDateString()===new Date(d).toDateString()))}}),top=Math.max(1,...D.map(d=>d.m));
 return`<div class="card"><h3>This week</h3><div class="hero">${kms(t.m)}</div><p>${count(t.n)}, ${hms(t.ms/1000)}. Last week ${kms(p.m)}</p><div class="days">${D.map(d=>{const l=`${day(d.d,{weekday:'long'})}: ${d.n?kms(d.m)+', '+hms(d.ms/1000):'no run'}`;return`<button data-day="${l}" aria-label="${l}" title="${l}"><span class="${d.n?'':'z'}" style="height:${d.n?Math.max(6,d.m/top*72).toFixed(0):2}px"></span>${day(d.d,{weekday:'narrow'})}</button>`}).join('')}</div><p id="dayt" role="status">&nbsp;</p></div>`}
function runList(){let w=0,h='';const now=weekOf(Date.now()),o={day:'numeric',month:'short'};for(const r of[...runs].sort((a,b)=>b.start-a.start)){const k=weekOf(r.start);if(k!==w){w=k;const t=total(runs.filter(x=>weekOf(x.start)===k));h+=`<h3 class="wk">${k===now?'This week':k===weekOf(now,-7)?'Last week':day(k,o)+' to '+day(weekOf(k,6),o)}<span>${count(t.n)}, ${kms(t.m)}, ${hms(t.ms/1000)}</span></h3>`}h+=runRow(r)}return h}
const shape=x=>{if(x.route.length<2)return`<svg viewBox="0 0 60 60" aria-hidden="true"><path d="M8 34h12l6-14 9 24 6-10h11" fill="none" stroke="${SKIN.line}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;const q=x.route.map(p=>world(p[0],p[1],16)),X=q.map(p=>p[0]),Y=q.map(p=>p[1]),x0=Math.min(...X),x1=Math.max(...X),y0=Math.min(...Y),y1=Math.max(...Y),k=40/Math.max(x1-x0,y1-y0,1);return`<svg viewBox="0 0 60 60" aria-hidden="true"><path d="M${q.map(p=>(30+(p[0]-(x0+x1)/2)*k).toFixed(1)+' '+(30+(p[1]-(y0+y1)/2)*k).toFixed(1)).join('L')}" fill="none" stroke="${SKIN.line}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>`};
function stillMap(el,a){const w=el.clientWidth,h=el.clientHeight;let z=17,q,x0,x1,y0,y1;for(;;z--){q=a.map(p=>world(p[0],p[1],z));x0=Math.min(...q.map(p=>p[0]));x1=Math.max(...q.map(p=>p[0]));y0=Math.min(...q.map(p=>p[1]));y1=Math.max(...q.map(p=>p[1]));if(z<=3||x1-x0<=w-60&&y1-y0<=h-70)break}
 const L=(x0+x1)/2-w/2,T=(y0+y1)/2-h/2,n=2**z;let im='',d='',g='',last='';for(let x=Math.floor(L/TS);x*TS<L+w;x++)for(let y=Math.max(0,Math.floor(T/TS));y*TS<T+h&&y<n;y++)im+=`<img alt="" src="${NS}${z}/${(x%n+n)%n}/${y}.png" onerror="this.remove()" style="left:${(x*TS-L).toFixed(1)}px;top:${(y*TS-T).toFixed(1)}px">`;
 q.forEach((p,i)=>{const t=(p[0]-L).toFixed(1)+' '+(p[1]-T).toFixed(1);if(!i||a[i][2]){d+='M'+t;if(i)g+='M'+last+'L'+t}d+='L'+t;last=t});const dot=(p,c)=>`<circle cx="${(p[0]-L).toFixed(1)}" cy="${(p[1]-T).toFixed(1)}" r="7" fill="${c}" stroke="#fff" stroke-width="3"/>`;
 el.innerHTML=im+`<svg fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${d}" stroke="#fff" stroke-width="9"/><path d="${d}" stroke="#e01020" stroke-width="5"/><path d="${g}" stroke="#210d22" stroke-width="3" stroke-dasharray="1 8"/>${dot(q[0],'#17924a')}${dot(q.at(-1),'#210d22')}</svg><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a>`}
const runRow=r=>`<button class="rrow" data-r="${r.id}">${shape(r)}<span><b>${esc(r.name)}</b><small>${esc(day(r.start,{weekday:'short',day:'numeric',month:'short'}))}${r.place?', '+esc(r.place):''}</small><span class="n">${kms(r.m)}, ${hms(r.ms/1000)}, ${paceOf(r)} /km</span></span></button>`;
function showRuns(id=null){const x=runs.find(r=>r.id===id);openId=x?id:null;if(document.body.dataset.tab!=='runs')go('runs');$('runs').classList.toggle('one',!!x);$('runs').scrollTop=0;if(!x){const m=runs.reduce((t,r)=>t+r.m,0),t=runs.reduce((t,r)=>t+r.ms,0);
  $('rbody').innerHTML=`<h2>My runs</h2>`+(runs.length?`<p>${runs.length} ${runs.length===1?'run':'runs'}, ${kms(m)}, ${hms(t/1000)} in total</p>`+weekCard()+(b=>b.length?`<div class="bests">${b.map(v=>`<button data-r="${v.run.id}"><small>${v.name}</small><b>${v.text}</b></button>`).join('')}</div>`:'')(bests()):'')+backBox()+(runs.length?runList():'<p class="empty">No runs saved yet. Tap Finish at the end of a run and it will show up here.</p>');return}
 const sp=splits(x),slow=Math.max(...sp.map(v=>v[1]));
 $('rbody').innerHTML=`<h2>${esc(x.name)}</h2><p>${esc(day(x.start,{weekday:'long',day:'numeric',month:'long',year:'numeric',hour:'numeric',minute:'2-digit'}))}</p><p id="rplace">${esc(x.place)}</p>${x.route.length?'<div class="rmap"></div>':''}${nums(x)}${x.est>50?`<p>About ${kms(x.est)} of this is an estimate, because the phone was locked or had no GPS. Tap Edit if you know the real distance.</p>`:''}${sp.length?'<h2>Each kilometre</h2>'+sp.map(v=>`<div class="split"><span>${v[0]}</span><i style="width:${Math.max(8,v[1]/slow*100).toFixed(0)}%"></i><span>${kmText(v[1])}</span></div>`).join(''):''}<div class="row"><button class="btn alt" id="redit">Edit</button><button class="btn alt" id="rdel">Delete</button></div>`;
 if(x.route.length)stillMap($('rbody').querySelector('.rmap'),x.route);if(!x.place&&x.route.length)placeName(x.route[0]).then(p=>{x.place=p;saveRuns();if(openId===x.id)$('rplace').textContent=p}).catch(()=>{});
 $('redit').onclick=()=>ask('Edit run',[['name','Name',x.name],['place','Where',x.place],['km','Distance in km',(x.m/1000).toFixed(2)]],v=>{x.name=v.name||x.name;x.place=v.place;const k=parseFloat(v.km.replace(',','.'));if(k>0&&k<500&&Math.abs(k*1000-x.m)>=5){x.m=Math.round(k*1000);x.est=0;x.edited=true}saveRuns();showRuns(x.id)});
 $('rdel').onclick=()=>{const i=runs.indexOf(x);runs.splice(i,1);saveRuns();showRuns();toast('Run deleted',()=>{runs.splice(i,0,x);saveRuns();if(document.body.dataset.tab==='runs')showRuns()})}}
$('rbody').onclick=e=>{const k=e.target.closest('[data-b]')?.dataset.b;if(k==='save')backUp();if(k==='load')$('rfile').click();const dd=e.target.closest('[data-day]');if(dd){$('dayt').textContent=dd.dataset.day;for(const x of dd.parentNode.children)x.ariaPressed=x===dd}const b=e.target.closest('[data-r]');if(b)showRuns(b.dataset.r)};$('rback').onclick=()=>{if(openId)showRuns();else go('pace')};
// ---------- backup: one file with every run in it, saved wherever you choose ----------
let backed={};const sig=r=>r.name+'|'+r.m;
function backBox(){const n=runs.filter(r=>backed[r.id]!==sig(r)).length;return`<div class="bk"><p>${!runs.length?'Have a backup file? Bring your runs back.':n?`${n} ${n===1?'run is':'runs are'} not backed up`:'All runs backed up'}</p>${runs.length?'<button class="btn" data-b="save">Back up</button>':''}<button class="btn alt" data-b="load">Restore</button></div>`}
async function backUp(){const d=new Date(),name=`On Beat runs ${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`,text=JSON.stringify({app:'On Beat',kind:'runs',v:1,made:d.toISOString(),runs}),done=Object.fromEntries(runs.map(r=>[r.id,sig(r)]));
 const file=[['.json','application/json'],['.txt','text/plain']].map(([x,type])=>new File([text],name+x,{type})).find(f=>navigator.canShare?.({files:[f]}));
 if(file)try{await navigator.share({files:[file]})}catch(e){if(e.name!=='AbortError')toast('The backup could not be saved. Try again');return}
 else{const a=document.createElement('a'),u=URL.createObjectURL(new Blob([text],{type:'application/json'}));a.href=u;a.download=name+'.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000)}
 backed=done;put('kv','backed',backed).catch(()=>{});if(document.body.dataset.tab==='runs'&&!openId)showRuns();toast('Runs backed up')}
const best=()=>{const b=bests().find(x=>x.name==='Fastest km'),e=$('pbest');e.lastChild.textContent=b?b.text:'-:--';e.onclick=()=>showRuns(b?.run.id)};go('pace');
// a backup file could be damaged or changed, so every value is checked before it is used
function readRun(x){const n=v=>typeof v==='number'&&Number.isFinite(v)?v:0,t=(v,k)=>typeof v==='string'?v.slice(0,k):'';if(!x||typeof x!=='object'||!/^[a-z0-9]{6,40}$/.test(x.id)||!(n(x.ms)>0)||!(n(x.start)>0)||x.start>4e12)return null;
 const r={id:x.id,start:x.start,ms:x.ms,m:Math.max(0,n(x.m)),est:Math.max(0,n(x.est)),extra:Math.max(0,n(x.extra)),place:t(x.place,200),spm:Math.max(0,n(x.spm)),music:t(x.music,60),route:(Array.isArray(x.route)?x.route:[]).slice(0,10000).filter(p=>Array.isArray(p)&&p.length>=4&&p.slice(0,4).every(Number.isFinite)&&Math.abs(p[0])<=85&&Math.abs(p[1])<=180).map(p=>p.slice(0,4)),name:t(x.name,80)||'Run'};if(x.edited===true)r.edited=true;return r}
$('rfile').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;let got=[];try{if(f.size>1e8)throw 0;const d=JSON.parse(await f.text());if(d.app!=='On Beat'||!Array.isArray(d.runs))throw 0;got=d.runs.map(readRun).filter(Boolean)}catch{toast('That is not an On Beat backup file');return}
 const have=new Set(runs.map(r=>r.id)),fresh=got.filter(r=>!have.has(r.id)&&have.add(r.id)),was=runs;if(!fresh.length){toast(got.length?'Those runs are all here already':'There are no runs in that file');return}
 runs=[...runs,...fresh].sort((a,b)=>b.start-a.start);try{await saveRuns()}catch{runs=was;toast('Your phone is out of space, so the runs could not be restored');return}
 for(const r of fresh)backed[r.id]=sig(r);put('kv','backed',backed).catch(()=>{});showRuns();toast(fresh.length+(fresh.length===1?' run':' runs')+' restored')};
$('rplay').onclick=toggle;$('rnext').onclick=()=>step(1);$('rprev').onclick=()=>step(-1);clock();

// ---------- install and offline ----------
const standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone,iOS=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
// if iOS still leaves a strip below the app, keep the tabs as low as they can go
const probe=document.createElement('div');probe.style.cssText='position:fixed;inset:0;visibility:hidden;pointer-events:none;z-index:-1';document.body.append(probe);
const fit=()=>{const d=Math.max(screen.height,screen.width)-probe.getBoundingClientRect().bottom;document.documentElement.classList.toggle('strip',!!(standalone&&iOS&&matchMedia('(orientation:portrait)').matches&&d>20&&d<=110))};
for(const x of['resize','pageshow'])addEventListener(x,()=>setTimeout(fit,300));setTimeout(fit,1500);
let hush=0,offer=null;try{hush=localStorage.getItem(KEY+'no-install')}catch{}
if(!standalone&&!hush&&iOS){$('itext').textContent='Install before adding songs: in Safari, tap Share, then Add to Home Screen. Then open the app from its icon and add your music there.';$('inst').hidden=false}
addEventListener('beforeinstallprompt',e=>{e.preventDefault();offer=e;if(hush)return;$('itext').textContent='Install the app to open it from your home screen, even with no signal.';$('ibtn').hidden=false;$('inst').hidden=false});
$('ibtn').onclick=()=>{offer?.prompt();$('inst').hidden=true};$('iclose').onclick=()=>{$('inst').hidden=true;try{localStorage.setItem(KEY+'no-install','1')}catch{}};addEventListener('appinstalled',()=>$('inst').hidden=true);
if('serviceWorker'in navigator&&/^http/.test(location.protocol)){const first=!navigator.serviceWorker.controller;let fresh=false;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(!first&&!fresh&&audio.paused&&!dlg.open&&$('runner').hidden){fresh=true;location.reload()}});navigator.serviceWorker.register('sw.js').then(g=>{document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')g.update().catch(()=>{})})}).then(()=>navigator.serviceWorker.ready).then(()=>first&&toast('Ready to use offline')).catch(()=>toast('Offline mode could not be set up'))}

// ---------- boot ----------
(async()=>{modes();idb=await openDB();let p={};try{p=JSON.parse(localStorage.getItem(KEY+'my-music'))||{}}catch{}
 try{if(idb)songs=await tx('songs','readonly',o=>o.getAll());lists=await get('kv','lists')||[];runs=await get('kv','runs')||[];backed=await get('kv','backed')||{};
  // the six House Band fillers are gone from this version
  const old=songs.filter(x=>x.demo!=null);if(old.length){songs=songs.filter(x=>x.demo==null);for(const l of lists)l.ids=l.ids.filter(i=>!old.some(x=>x.id===i));for(const x of old)await del('songs',x.id);await put('kv','lists',lists)}}catch{toast('Your saved library could not be read')}
 if(!idb)$('note').hidden=false,$('note').textContent='This browser is blocking storage, so songs you add will be gone when you close the page.';
 view='pace';sort=['added','title','artist','plays'].includes(p.sort)?p.sort:'added';shuffle=!!p.shuffle;repeat=p.repeat||'all';
 if(SPEEDS.includes(p.rate))speed=p.rate;drawSpeed();
 const id=p.queue?.[p.pos];queue=(p.queue||[]).filter(byId);base=(p.base||[]).filter(byId);pos=queue.indexOf(id);if(p.target>=SLOW&&p.target<=FAST)target=p.target;if(VIBES[p.vibe])vibe=p.vibe;if(p.building&&pos>=0){queue=[id,...pool().filter(s=>s.pace===near(target)&&s.id!==id).map(s=>s.id)];base=[...queue];pos=0}if(pos<0&&!queue.length){queue=around();base=[...queue]}if(pos<0&&queue.length)pos=0;
 drawVibes();$('vibes').querySelector('[aria-pressed=true]')?.scrollIntoView({inline:'center',block:'nearest'});drawPace();savedPace();best();drawBuild();ready=true;document.fonts?.ready.then(animate);modes();render();if(p.bent)bent=token+1;await load(false,byId(id)?p.time:0);})();
}
