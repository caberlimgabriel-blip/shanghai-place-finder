{
const $=i=>document.getElementById(i), store='shf.recent', Han=/[\u3400-\u9fff]/;
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/['’]/g,'').replace(/[^a-z0-9\u3400-\u9fff]+/g,' ').trim();
const words=s=>s.split(/\s+/).filter(Boolean);
// Filler words ignored in a search. Every place is in Shanghai, so the city name adds nothing.
const stop=new Set(words('de da do das dos o a os as the of in at to em no na para e and china shanghai xangai no.'));
const syn={aeroporto:'airport',estacao:'station',trem:'railway',train:'railway',templo:'temple',embaixada:'consulate',consulado:'consulate',rua:'road',avenida:'avenue',museu:'museum',parque:'park',jardim:'garden',torre:'tower',igreja:'church',catedral:'cathedral',universidade:'university',mercado:'market',ponte:'bridge',distrito:'district',ilha:'island',shopping:'mall',lago:'lake',mesquita:'mosque',rio:'river',estadio:'stadium',biblioteca:'library',teatro:'theatre',praca:'square',farmacia:'pharmacy',banheiro:'toilet',subway:'metro',sul:'south',norte:'north',leste:'east',oeste:'west'};

const all=PLACES.map(([type,zh,py,en,al,v,address,note])=>{
  const o={type,zh,py,en,v,address,note},p=norm(py),e=norm(en);
  return{o,en:e,joined:p.replace(/ /g,''),words:[...new Set(words([e,p,norm(al),type=='hotel'?'hotel':'',e.replace(/ /g,'')].join(' ')))]};
});

// ---- Roads: "1376 Nanjing West Road", "Nanjing Xi Lu 1376", "No. 8, Lane 2500, Xiupu Road" ----
const DIR={east:'e',e:'e',dong:'e',west:'w',w:'w',xi:'w',south:'s',s:'s',nan:'s',north:'n',n:'n',bei:'n',middle:'m',central:'m',mid:'m',m:'m',zhong:'m','1st':'1',first:'1',yi:'1','2nd':'2',second:'2',er:'2','3rd':'3',third:'3',san:'3','4th':'4',si:'4'};
const ZDIR={东:['e','dong'],西:['w','xi'],南:['s','nan'],北:['n','bei'],中:['m','zhong'],一:['1','yi'],二:['2','er'],三:['3','san'],四:['4','si']};
const RW=/^(road|rd|lu|street|st|jie|avenue|ave|av|blvd|dadao|highway|hwy|gonglu)$/;
const byKey=new Map(),byFull=new Map(),put=(m,k,r)=>m.has(k)?m.get(k).push(r):m.set(k,[r]);
for(const[zh,py,en]of ROADS){
  const full=norm(py.replace(/ \S+$/,'')).replace(/ /g,'');let z=zh.replace(/(大道|公路|路|街)$/,''),b=full,d='';
  while(z.length>1&&ZDIR[z.at(-1)]&&b.endsWith(ZDIR[z.at(-1)][1])){const[c,p]=ZDIR[z.at(-1)];d+=c;b=b.slice(0,-p.length);z=z.slice(0,-1)}
  const r={zh,py,en};put(byFull,full,r);if(d)put(byKey,b+'|'+[...d].sort().join(''),r);
  if(en){const f=norm(en).replace(/ /g,'');put(byFull,f,r)}
}
function roads(q){
  if(Han.test(q)){const m=q.replace(/\s/g,'').match(/^(?:上海市?)?(?:[\u3400-\u9fff]{2,3}区)?([\u3400-\u9fff]+?(?:大道|公路|路|街))(\d+弄)?(\d+号)?/);const r=m&&ROADS.find(x=>x[0]==m[1]);return r?[road({zh:r[0],py:r[1],en:r[2]},m[2],m[3])]:[]}
  let t=q.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f'’]/g,'').replace(/\b(20[01]\d{3})\b/g,' ');
  let lane='',num='';
  t=t.replace(/\blane\s*(\d+)|\b(\d+)\s*(?:long|nong)\b/,(m,a,b)=>(lane=a||b,' , '));
  let out=[];
  for(const part of [t.replace(/,/g,' '),...t.split(',')]){
    let w=words(part.replace(/[^a-z0-9]+/g,' ')).filter(x=>!/^(no|hao|number|china|shanghai|xangai|numero|n[ro])$/.test(x));
    const ri=w.findIndex(x=>RW.test(x)||x=='rua'||x=='avenida');const has=ri>=0;
    const nums=w.filter(x=>/^\d+[a-z]?$/.test(x));num=nums[0]||num;w=w.filter(x=>!/^\d+[a-z]?$/.test(x));
    w=w.filter(x=>!/district$|^qu$/.test(x)&&x!='rua'&&x!='avenida');
    const k=w.findIndex(x=>RW.test(x));                       // keep the name and one direction after the road word
    let nm=k>0?w.slice(0,k).concat(w[k+1]in DIR?[w[k+1]]:[]):w.filter(x=>!RW.test(x)); if(k==0)nm=w.slice(1);
    if(!nm.length||nm.length>6)continue;
    const full=nm.join('');out=[...(byFull.get(full)||[]),...(byFull.get(w.join(''))||[])];
    if(!out.length){const d=nm.filter((x,i)=>x in DIR&&!(nm.length==1)),b=nm.filter(x=>!(x in DIR));if(d.length&&b.length)out=byKey.get(b.join('')+'|'+d.map(x=>DIR[x]).sort().join(''))||[]}
    if(out.length){if(!has&&!num&&nm.length<1)out=[];break}
  }
  if(!num&&/\d/.test(t))num=(t.replace(/\b\d(st|nd|rd|th)\b/g,'').match(/\b\d+\b/)||[''])[0];
  return[...new Map(out.map(r=>[r.zh,r])).values()].map(r=>road(r,lane&&lane+'弄',num&&num.replace(/\D/g,'')+'号'));
}
function road(r,lane,num){
  const n=(lane||'')+(num||''),e=r.en||r.py.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ (Lu|Jie|Dadao|Gonglu)$/,(m,x)=>({Lu:' Road',Jie:' Street',Dadao:' Avenue',Gonglu:' Highway'})[x]).replace(/ (Dong|Xi|Nan|Bei|Zhong|Yi|Er|San|Si)(?= )/g,(m,x)=>' '+({Dong:'East',Xi:'West',Nan:'South',Bei:'North',Zhong:'Middle',Yi:'1st',Er:'2nd',San:'3rd',Si:'4th'})[x]);
  return{type:'road',zh:r.zh+n,py:r.py+(lane?' '+lane.replace('弄',' nòng'):'')+(num?' '+num.replace('号',' hào'):''),en:(num?num.replace('号',' '):'')+(lane?'Lane '+lane.replace('弄',', '):'')+e,v:1,address:'',note:n?'Street address. The number is the one you typed.':''};
}

// ---- Search ----
function near(a,b){ // true when the words differ by one letter
  if(Math.abs(a.length-b.length)>1)return false;let i=0,j=0,d=0;
  while(i<a.length&&j<b.length){if(a[i]==b[j]){i++;j++;continue}if(++d>1)return false;if(a.length>b.length)i++;else if(b.length>a.length)j++;else{i++;j++}}
  return d+(a.length-i)+(b.length-j)<=1;
}
let loose=false;
function search(q){
  loose=false;const n=norm(q);if(!n)return[];
  if(Han.test(q)){
    const z=q.replace(/\s/g,''),r=all.filter(p=>p.o.zh.includes(z)).sort((a,b)=>a.o.zh.length-b.o.zh.length).map(p=>p.o);
    if(r.some(p=>p.zh==z))return r;
    const rd=roads(q);if(rd.length)return[...rd,...r];
    return[...r,pasted(q.trim())];
  }
  let t=words(n).filter(x=>!stop.has(x));if(!t.length)t=words(n);
  const j=words(n).filter(x=>!stop.has(x)).join('')||n.replace(/ /g,'');
  const raw=words(n).filter(x=>x.length>2).map(x=>x=='xangai'?'shanghai':syn[x]||x);
  const rate=test=>{const r=[];all.forEach((p,i)=>{let s=-1;const hit=x=>p.words.some(w=>test(w,x)||(syn[x]&&test(w,syn[x])));
      if(t.every(hit))s=t.filter(x=>p.words.includes(x)||p.words.includes(syn[x])).length/t.length;
      else if(j.length>3&&p.joined.startsWith(j))s=.5;else if(j.length>5&&p.joined.includes(j))s=.4;
      if(s<0)return;if(p.en==n||p.joined==j||p.words.includes(j)&&t.length>1)s+=i<CUR?2:.5;
      if(i<CUR)s+=.6;if(raw.every(x=>p.words.includes(x)))s+=.3;r.push([s,i,p.o])});return r.sort((a,b)=>b[0]-a[0]||a[1]-b[1]).map(x=>x[2])};
  let r=rate((w,x)=>w.startsWith(x));
  const rw=words(n).some(x=>RW.test(x)||x=='rua'||x=='avenida'),dg=/\d/.test(n),rd=(rw||dg||!r.length||t.length==1&&t[0].length>4)?roads(q):[];
  const same=new Set(r.map(p=>p.zh));const rr=rd.filter(x=>!same.has(x.zh));
  r=(rd.length&&(dg&&!r.length||rw))?[...(dg?rr:[]),...r,...(dg?[]:rr)]:[...r,...rr];
  if(r.length)return r;
  r=rate((w,x)=>w.startsWith(x)||x.length>4&&near(w,x));
  if(!r.length&&t.length>1){ // most words match
    const s=[];all.forEach((p,i)=>{const c=t.filter(x=>x.length>2&&!(x in GENERIC)&&p.words.some(w=>w==x||w==syn[x])).length;if(c)s.push([c,i,p.o])});
    const top=Math.max(0,...s.map(x=>x[0]));r=s.filter(x=>x[0]==top).sort((a,b)=>a[1]-b[1]).map(x=>x[2]).slice(0,12);
  }
  loose=r.length>0;return r;
}
const GENERIC=Object.fromEntries(words('hotel road station airport museum park temple the inn international by restaurant metro and center centre plaza tower mall').map(x=>[x,1]));
const CUR=PLACES.findIndex(p=>p[0]=='metro');
function pasted(z){const py=window.pinyinPro?pinyinPro.pinyin(z,{nonZh:'consecutive'}):'';return{type:'own',zh:z,py,en:'Your text',v:1,address:'',note:'Not in the list. The pinyin was generated on this phone.'}}

// ---- Interface ----
const ico=n=>`<svg aria-hidden="true"><use href="#i-${n}"/></svg>`;                // fixed markup only, never data
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const zhEl=(t,c,x)=>{const e=el(t,c,x);e.lang='zh-CN';return e};
const btn=(c,i,label,on)=>{const b=el('button',c);b.type='button';b.innerHTML=ico(i);if(label)b.append(label);b.onclick=on;return b};
const read=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))||d}catch{return d}},write=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
const TABS=[['transit','Airports and trains'],['hotel','Hotels'],['metro','Metro'],['sight','Sights'],['area','Areas'],['shop','Shopping'],['food','Food'],['work','Work and study'],['health','Hospitals'],['help','Everyday'],['trip','Outside Shanghai']];
let recent=read(store,[]),saved=read('shf.saved',[]),seen=read('shf.seen',[]),view='find',tab='transit',query='',theme=0;
const same=(a,b)=>a.zh==b.zh&&(a.address||'')==(b.address||'');

// Top places: join the guide text to the place records
const byZh=new Map();all.forEach(p=>byZh.has(p.o.zh)||byZh.set(p.o.zh,p.o));
const INFO=new Map();
TOP.forEach(([,,,rows],t)=>rows.forEach(([zh,en,text,metro,m])=>INFO.set(zh,{en,text,m,theme:t,metro:metro&&byZh.get(metro+'站')})));
const topTotal=INFO.size;
const metroText=i=>i.m?(i.m<100?'next to the station':'about '+(i.m<1000?i.m+' m':(i.m/1000).toFixed(1)+' km')+' away'):'nearest station';
// Entry and booking. A place without an entry is a public street, park or shop: free, nothing to book.
const OPEN=['Free','Free, open to everyone.','n','No booking needed.',1];
const entry=zh=>ENTRY[zh]||OPEN;
const BOOK={n:'No booking',a:'Booking advised',r:'Booking required',u:'Booking not confirmed',x:''};
function chips(zh){const[p,,b,,ok]=entry(zh),d=el('span','chips');
  d.append(el('i',b=='x'?'c-need':!ok?'c-ask':/^Free/.test(p)?'c-free':'c-pay',ok?p:p=='Not confirmed'?'Price not confirmed':p+(/^May/.test(p)?'':', not confirmed')));
  if(BOOK[b])d.append(el('i',{n:'c-no',a:'c-adv',r:'c-need',u:'c-ask'}[b],BOOK[b]));return d}
function facts(zh){const[p,t,b,bt,ok]=entry(zh),d=el('div','facts');
  const f=(h,x,w)=>{const s=el('div');s.append(el('b','',h),el('span','',x));if(w)s.append(el('em','',w));d.append(s)};
  f('Entry',t,ok?'':'Not confirmed. Check before you go.');f(b=='x'?'Visiting':BOOK[b],bt);
  d.append(el('p','','One adult, in yuan. Checked '+CHECKED+'.'));return d}
// Road cycling: kept apart from Top places, so it is not counted or ticked there
const LEVEL={E:'Easy',M:'Moderate',H:'Hard'},spot=([zh,py,en],o)=>byZh.get(zh)||{type:o?'trip':'sight',zh,py,en,v:1,address:'',note:''};
const RIDE=new Map(RIDES.map(r=>[r[0],{en:r[2],out:r[3],text:r[4],opts:r[5],info:r[6],more:r[7],p:spot(r,r[3])}]));
const lvl=k=>el('i','l'+k,LEVEL[k]);
function rideChips(r){const d=el('span','chips'),n=r.opts.flatMap(o=>o[1].split(' to ').map(Number)),a=Math.min(...n),b=Math.max(...n);
  d.append(el('i','c-pay',(a==b?a:a+' to '+b)+' km'));for(const k of'EMH')if(r.opts.some(o=>o[3]==k))d.append(lvl(k));return d}
// Route map, drawn offline from MAPS. A dashed line is approximate
function mapSvg(k){const m=MAPS[k],t=m.t.map(([en,zh,x,y,s])=>{const mid=s!='l'&&s!='r',tx=s=='l'?x-7:s=='r'?x+7:Math.min(Math.max(x,54),300),ty=s=='t'?y-20:s=='b'?y+16:s=='c'?y:y-1;
    return (s=='c'?'':`<circle cx="${x}" cy="${y}" r="3.6"/>`)+`<text x="${tx}" y="${ty}" text-anchor="${mid?'middle':s=='l'?'end':'start'}"${s=='c'?' class="q"':''}>${en}<tspan x="${tx}" dy="12.5">${zh}</tspan></text>`}).join('');
  const line=m.r.map((r,i)=>`<path class="halo" d="${r.d}"/><path class="r${i}${r.f?'':' ap'}" d="${r.d}"/>`).reverse().join('');
  return `<svg class="map" viewBox="0 0 350 ${m.h}" role="img" aria-label="Route map"><path class="mg" d="${m.g}"/><path class="mw" fill-rule="evenodd" d="${m.w}"/><g class="ml"><path class="mb" d="${m.b}"/><path class="ma" d="${m.a}"/>${line}</g><g class="mt">${t}</g><g class="ms"><path d="M12 ${m.h-14}v4h${m.s[1]}v-4"/><text x="${17+m.s[1]}" y="${m.h-9}">${m.s[0]} km</text></g></svg>`}
function rideMap(r){const m=MAPS[r.p.zh],d=el('div','mapbox'),b=el('button','mapbtn');b.setAttribute('aria-label','Enlarge the map');b.innerHTML=mapSvg(r.p.zh);b.append(el('span','','Tap to enlarge'));b.onclick=()=>bigMap(r);d.append(b);
  for(const[i,x]of m.r.entries()){const l=el('div','leg');l.innerHTML=`<svg viewBox="0 0 34 6" class="map"><path class="r${i}${x.f?'':' ap'}" d="M2 3h30"/></svg>`;const t=el('div');t.append(el('b','',x.n+', '+x.km+' km'),el('span','',x.f?'Follows the roads named for this route.':'Approximate line. Claude joined the known places along real roads, so the usual route can differ.'));l.append(t);d.append(l)}
  return d}
function bigMap(r){const h=$('mapin');h.innerHTML=mapSvg(r.p.zh);$('big').showModal();h.scrollLeft=(h.scrollWidth-h.clientWidth)/2;h.scrollTop=(h.scrollHeight-h.clientHeight)/2}
function rideFacts(r){const d=el('div','facts');
  for(const[t,km,up,k]of r.opts){const s=el('div','opt'),x=el('div');x.append(el('b','',t),el('span','',km+' km'+(up?', '+up+' m of climbing':'')));s.append(x,lvl(k));d.append(s)}
  for(const[h,t]of r.info){const s=el('div');s.append(el('b','',h),el('span','',t));d.append(s)}return d}
const stationName=p=>p.en.replace(/ metro station$/,'');

// Theme pictures: a few flat shapes each, light from the right. a = ground, i = text, then the drawing.
const ART={
first:['#c8193f','#fff','<path d="M0 90V74h136v16z" fill="#7c1a3d"/><circle cx="68" cy="52" r="20" fill="#ff9d87"/><circle cx="68" cy="14" r="7" fill="#ff9d87"/><path d="M67 0h2v90h-2zM56 66l-10 24h4l11-22zM80 66l10 24h-4L75 68z" fill="#ffd3a6"/><path d="M74 33a20 20 0 0 1 13 25 34 34 0 0 0-13-25z" fill="#ffe7cf"/>'],
view:['#f58a6c','#3d0a22','<circle cx="98" cy="34" r="18" fill="#fff0cf"/><path d="M0 60q34-16 68 0t68 0v30H0z" fill="#c9415a"/><path d="M0 74q34-12 68 0t68 0v16H0z" fill="#8f1c42"/><path d="M22 60h48l-7 12H29zM34 60V48h20v12z" fill="#3d0a22"/><path d="M54 48h-6v12h6z" fill="#ffd3a6"/>'],
old:['#6b1637','#ffe3d2','<path d="M18 90V34h100v56z" fill="#a92a4c"/><path d="M10 34l58-26 58 26z" fill="#d8566a"/><path d="M46 90V56a22 22 0 0 1 44 0v34z" fill="#ffd3a6"/><path d="M52 90V58a16 16 0 0 1 32 0v32z" fill="#3d0a22"/><path d="M68 42v48" stroke="#ffd3a6" stroke-width="2"/><circle cx="63" cy="68" r="2" fill="#ffd3a6"/><circle cx="73" cy="68" r="2" fill="#ffd3a6"/>'],
walk:['#ffc27d','#3d0a22','<path d="M60 90h70L100 44h-8z" fill="#f58a6c"/><path d="M28 90V40h7v50zM112 90V52h5v38z" fill="#6b1637"/><path d="M32 6c22 0 32 14 28 26s-18 16-30 14S4 40 6 26 16 6 32 6z" fill="#0b7a68"/><path d="M44 9c12 4 18 13 16 23-2 8-9 12-16 13 6-12 6-24 0-36z" fill="#3fae93"/><path d="M114 30c12 0 17 8 15 15s-10 9-17 8-14-5-12-12 6-11 14-11z" fill="#0b7a68"/>'],
museum:['#0b5f6b','#fff','<path d="M34 28h68l-6 34c-3 12-53 12-56 0z" fill="#3fae93"/><path d="M88 28h14l-6 34c-1 5-9 8-18 9 8-12 11-28 10-43z" fill="#8fe0c8"/><path d="M28 20h80v9H28zM44 68l-5 22h8l4-20zM92 68l5 22h-8l-4-20z" fill="#0a3f49"/><path d="M34 18V6h10v14zM92 18V6h10v14z" fill="#8fe0c8"/><circle cx="56" cy="46" r="5" fill="#0a3f49"/><circle cx="80" cy="46" r="5" fill="#0a3f49"/>'],
art:['#ffd9d0','#3d0a22','<path d="M8 90V36h48v54z" fill="#c8193f"/><path d="M56 90V58h40v32z" fill="#f58a6c"/><path d="M96 90V22h32v68z" fill="#6b1637"/><circle cx="32" cy="62" r="14" fill="#ffc27d"/><path d="M62 90l14-24 14 24z" fill="#0b5f6b"/><path d="M104 32h16v16h-16z" fill="#ff9d87"/><path d="M104 56h16v34h-16z" fill="#a92a4c"/>'],
faith:['#e6a12c','#3d0a22','<path d="M36 90V66h64v24zM46 58V46h44v12zM56 36V26h24v10z" fill="#a92a4c"/><path d="M22 68q12-2 18-12h56q6 10 18 12zM34 47q10-2 15-11h38q5 9 15 11zM46 27q12-3 20-19h4q8 16 20 19z" fill="#6b1637"/><path d="M60 90V74h16v16z" fill="#ffe3b0"/><path d="M67 0h2v9h-2z" fill="#6b1637"/>'],
park:['#0b7a68','#fff','<path d="M0 90V70q40-14 136 0v20z" fill="#075145"/><path d="M68 70C44 62 32 44 34 32c14 4 24 12 28 22-2-14 0-26 6-36 6 10 8 22 6 36 4-10 14-18 28-22 2 12-10 30-34 38z" fill="#ff9d87"/><path d="M68 18c6 10 8 22 6 36 4-10 14-18 28-22 2 12-10 30-34 38 6-16 6-34 0-52z" fill="#ffd9d0"/><path d="M34 74c12-6 56-6 68 0-12 7-56 7-68 0z" fill="#3fae93"/>'],
town:['#1f7fa3','#fff','<path d="M0 90V64h136v26z" fill="#0d4a66"/><path d="M8 66q60-62 120 0h-34a26 24 0 0 0-52 0z" fill="#d9ecef"/><path d="M68 34q32 0 60 32h-34a26 24 0 0 0-26-22z" fill="#fff"/><path d="M42 66a26 24 0 0 0 52 0z" fill="#1a6382"/><path d="M52 72h36l-6 9H58z" fill="#3d0a22"/><path d="M60 72q8-13 20 0z" fill="#ffc27d"/>'],
fun:['#ff9d87','#3d0a22','<g fill="none" stroke="#6b1637" stroke-width="3"><circle cx="68" cy="46" r="34"/><path d="M68 12v68M34 46h68M44 22l48 48M92 22L44 70"/><path d="M68 46L46 90M68 46l22 44" stroke-width="4"/></g><g fill="#c8193f"><circle cx="68" cy="12" r="6"/><circle cx="102" cy="46" r="6"/><circle cx="34" cy="46" r="6"/></g><g fill="#0b7a68"><circle cx="44" cy="22" r="6"/><circle cx="92" cy="22" r="6"/><circle cx="92" cy="70" r="6"/><circle cx="44" cy="70" r="6"/></g><circle cx="68" cy="46" r="5" fill="#fff0cf"/>'],
eat:['#a92a4c','#fff','<path d="M16 62h104v28H16z" fill="#e6a12c"/><path d="M96 62h24v28H96z" fill="#ffc27d"/><path d="M12 56h112v8H12zM16 76h104v3H16z" fill="#6b1637"/><path d="M26 56c0-16 12-22 20-28 8 6 20 12 20 28z" fill="#ffe7dc"/><path d="M70 56c0-16 12-22 20-28 8 6 20 12 20 28z" fill="#ffe7dc"/><path d="M46 28c8 6 20 12 20 28H54c2-12-2-20-8-28zM90 28c8 6 20 12 20 28H98c2-12-2-20-8-28z" fill="#fff"/><path d="M46 32v11M40 37l3 8M52 37l-3 8M90 32v11M84 37l3 8M96 37l-3 8" stroke="#d9a493" stroke-width="2" fill="none"/>'],
night:['#2f0b1e','#ffe3d2','<path d="M0 0h30q8 50-14 90H0zM136 0h-30q-8 50 14 90h16z" fill="#c8193f"/><path d="M14 0h8q4 50-14 90H2Q22 50 14 0zM114 0h-8q-3 50 14 90h5q-20-45-11-90z" fill="#8f1c42"/><path d="M34 90l28-78h12l28 78z" fill="#6b1637"/><ellipse cx="68" cy="82" rx="32" ry="7" fill="#ffc27d"/><path d="M66 80V58l-10-12 3-2 9 9 9-9 3 2-10 12v22z" fill="#fff0cf"/><circle cx="68" cy="46" r="5" fill="#fff0cf"/>'],
ride:['#0d4a66','#fff','<path d="M0 90V70q30-26 62-10t74-22v52z" fill="#1f7fa3"/><path d="M0 90V82q60-16 136-6v14z" fill="#8fe0c8"/><g fill="none" stroke="#ffe7dc" stroke-width="3.500"><circle cx="44" cy="64" r="16"/><circle cx="94" cy="64" r="16"/></g><path d="M44 64l12-25h30l8 25M56 39l12 25H44M68 64l18-25M86 39l-3-9h10M50 34h12" fill="none" stroke="#ff9d87" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>'],
trip:['#ffd3a6','#3d0a22','<path d="M0 90V78h136v12z" fill="#6b1637"/><path d="M0 74V40h58c34 0 58 14 72 30 2 3 0 4-4 4z" fill="#fff"/><path d="M0 74v-8h125l5 4c2 3 0 4-4 4z" fill="#c8193f"/><path d="M74 46c20 3 32 9 42 16H86c-6 0-12-6-12-16zM10 48h14v11H10zM32 48h14v11H32zM54 48h12v11H54z" fill="#0b5f6b"/><path d="M0 78h136" stroke="#3d0a22" stroke-width="2"/>']};
const art=k=>`<svg viewBox="0 0 136 90" aria-hidden="true">${ART[k][2]}</svg>`;
const paint=(e,k)=>{e.style.setProperty('--tb',ART[k][0]);e.style.setProperty('--ti',ART[k][1])};

const remember=p=>{recent=[p,...recent.filter(r=>!same(r,p))].slice(0,60);write(store,recent)};
async function copy(text){
  try{await navigator.clipboard.writeText(text);return true}catch{
    const t=document.createElement('textarea');t.value=text;t.style.cssText='position:fixed;opacity:0';($('sheet').open?$('sheet'):document.body).append(t);t.select();
    let ok=false;try{ok=document.execCommand('copy')}catch{} t.remove();return ok;
  }
}
function toast(text,act,on,keep){const t=$('toast');([...document.querySelectorAll('dialog[open]')].pop()||document.body).append(t);t.replaceChildren(text);if(act){const b=el('button','',act);b.onclick=on;t.append(b)}t.classList.add('on');clearTimeout(toast.t);if(!keep)toast.t=setTimeout(()=>t.classList.remove('on'),2400)}
// Copy, then show it on the button itself for a moment
async function copyFrom(b,p,label){
  const ok=await copy(p.zh);if(ok)remember(p);
  if(!ok){toast('Copy was blocked. Press and hold the characters.');return}
  clearTimeout(b.tm);b.classList.add('ok');b.innerHTML=ico('check');if(label)b.append('Copied');else toast('Copied '+p.zh);
  b.tm=setTimeout(()=>{b.classList.remove('ok');b.innerHTML=ico('copy');if(label)b.append(label)},1800);
}
const warn=p=>p.v==2?'Found in one source only. Compare with your booking.':p.v===0?'Not confirmed in a source. Check before you go.':'';
function speak(p){const u=new SpeechSynthesisUtterance(p.zh);u.lang='zh-CN';u.rate=.8;const v=speechSynthesis.getVoices().find(v=>/^zh[-_]CN/i.test(v.lang));if(v)u.voice=v;speechSynthesis.cancel();speechSynthesis.speak(u)}
function driver(p){$('dz').textContent=p.zh;$('dp').textContent=p.py;$('da').textContent=p.address||'';$('card').showModal()}
// Amap: its own URL scheme opens the app. The web page is only for computers, or when the app does not open
const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform=='MacIntel'&&navigator.maxTouchPoints>1),droid=/Android/.test(navigator.userAgent);
const amapWord=p=>p.zh+(p.address&&p.zh.length<8?' '+p.address:'');
const amapWeb=p=>'https://uri.amap.com/search?keyword='+encodeURIComponent(amapWord(p))+(p.type=='trip'?'':'&city=310000');
const BOX='&lat1=31.88&lon1=120.85&lat2=30.67&lon2=122.05';
const amap=p=>ios?'iosamap://poi?sourceApplication=shanghaifinder&name='+encodeURIComponent(amapWord(p))+(p.type=='trip'?'':BOX)+'&dev=0':droid?'androidamap://poi?sourceApplication=shanghaifinder&keywords='+encodeURIComponent(amapWord(p))+(p.type=='trip'?'':BOX)+'&dev=0':amapWeb(p);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&$('toast').textContent.startsWith('If Amap'))$('toast').classList.remove('on')});
function amapLink(p){const m=el('a');m.href=amap(p);m.innerHTML=ico('map');m.append('Amap');
  if(!ios&&!droid){m.target='_blank';m.rel='noopener'}
  else m.onclick=()=>setTimeout(()=>{if(document.visibilityState=='visible'&&document.hasFocus())toast('If Amap did not open, it may not be installed.','Open website',()=>window.open(amapWeb(p),'_blank','noopener'),true)},2500);
  return m}
const toggle=(b,on)=>b.setAttribute('aria-pressed',on);

// The full place: characters, copy, actions, guide text
function card(p,ride){
  const r=ride||(INFO.has(p.zh)?null:RIDE.get(p.zh)),d=el('div','pl'),i=r?null:INFO.get(p.zh),w=warn(p);
  d.append(zhEl('div','z'+(p.zh.length>9?' long':''),p.zh),el('div','p',p.py),el('div','e',r?r.en:i?i.en:p.en));
  const c=btn('big','copy','Copy characters',()=>copyFrom(c,p,'Copy characters'));d.append(c);
  const a=el('div','acts'),m=amapLink(p);
  const s=btn('','save',saved.some(x=>same(x,p))?'Saved':'Save',()=>{const on=!saved.some(x=>same(x,p));saved=on?[p,...saved]:saved.filter(x=>!same(x,p));write('shf.saved',saved);toggle(s,on);s.lastChild.textContent=on?'Saved':'Save';if(view=='saved')renderSaved()});
  toggle(s,saved.some(x=>same(x,p)));
  if(window.speechSynthesis)a.append(btn('','say','Hear it',()=>speak(p)));
  a.append(btn('','taxi','Show driver',()=>driver(p)),m,s);if(a.children.length<4)a.style.gridTemplateColumns='repeat(3,1fr)';d.append(a);
  if(w||p.note)d.append(el('p',w?'note':'note info',w||p.note));
  if(i)d.append(el('p','d',i.text),facts(p.zh));
  if(r){d.append(el('p','d',r.text),rideMap(r),rideFacts(r));if(r.more.length){const u=el('ul','more');u.append(...r.more.map(m=>row(spot(m,r.out))));d.append(el('h2','','Also on this ride'),u)}}
  if(p.address){const l=el('div','line'),x=el('div','','Address');x.append(zhEl('b','',p.address));const k=btn('cp','copy','',async()=>{const ok=await copy(p.address);toast(ok?'Address copied':'Copy was blocked. Press and hold the text.')});k.setAttribute('aria-label','Copy address');l.append(x,k);l.firstChild.style.flex=1;d.append(l)}
  if(i&&i.metro){const l=el('div','line');l.innerHTML=ico('metro');const x=el('div','',i.m?'Nearest metro, '+metroText(i):'Nearest metro'),b=el('b','',stationName(i.metro)+' ');b.append(zhEl('span','',i.metro.zh));x.append(b,i.metro.py);
    const k=btn('cp','copy','',()=>copyFrom(k,i.metro));k.setAttribute('aria-label','Copy '+i.metro.en);l.append(x,k);d.append(l)}
  else if(i&&p.type!='trip'){const l=el('div','line');l.innerHTML=ico('taxi');l.append(el('div','','No metro station close by. Go by taxi, or check the route in Amap.'));d.append(l)}
  if(i){const b=btn('done','check','',()=>{const on=!seen.includes(p.zh);seen=on?[p.zh,...seen]:seen.filter(z=>z!=p.zh);write('shf.seen',seen);toggle(b,on);b.lastChild.textContent=on?'Visited':'Mark as visited';if(view=='top')renderTop(true);if(view=='saved')renderSaved()});
    b.innerHTML='<i>'+ico('check')+'</i>';b.append(el('span','',seen.includes(p.zh)?'Visited':'Mark as visited'));toggle(b,seen.includes(p.zh));d.append(b)}
  return d;
}
function open(p,r){const x=btn('shut','x','',()=>$('sheet').close());x.setAttribute('aria-label','Close');$('sbody').replaceChildren(card(p,r),x);$('sheet').open||$('sheet').showModal();$('sheet').scrollTop=0}
function copyBtn(p){const c=btn('cp','copy','',()=>copyFrom(c,p));c.setAttribute('aria-label','Copy '+p.en);return c}
function row(p,rm){
  const li=el('li'),b=el('button','pick'),i=INFO.get(p.zh);
  b.append(zhEl('b','',p.zh),el('span','',p.py),el('span','n',(i?i.en:p.en)+(p.address?', '+p.address:'')));b.onclick=()=>open(p);li.append(b,copyBtn(p));
  if(rm){const x=btn('rm','x','',rm);x.setAttribute('aria-label','Remove '+p.en);li.append(x)}
  return li;
}

// ---- Views ----
function render(){
  const has=!!norm(query);document.body.classList.toggle('q',has&&view=='find');$('clear').hidden=!query;$('home').hidden=has;$('none').hidden=true;let list,cap=40;
  if(has){
    list=search(query);const best=list[0];$('best').replaceChildren(...best?[card(best)]:[]);$('none').hidden=!!best;
    $('lh').hidden=list.length<2;$('lh').textContent=loose?'Other close names':'Or one of these '+(list.length-1);
    if(loose&&best)$('best').prepend(el('p','note info','No exact match. This is the closest name.'));
    list=list.slice(1);
  }else{
    $('best').replaceChildren();cap=60;$('lh').hidden=true;
    $('rec').hidden=!recent.length;$('reclist').replaceChildren(...recent.slice(0,3).map(p=>row(p)));
    $('tabs').replaceChildren(...TABS.map(([k,t])=>{const b=el('button','',t);toggle(b,k==tab);b.onclick=()=>{tab=k;render()};return b}));
    list=all.filter(p=>p.o.type==tab).map(p=>p.o);
  }
  $('list').replaceChildren(...list.slice(0,cap).map(p=>row(p)));
  $('more').hidden=list.length<=cap;$('more').textContent='Showing '+cap+' of '+list.length+'. Type a name to find the others.';
}
function rail(host,go){host.replaceChildren(...TOP.map(([k,t],i)=>{const b=el('button','tile');paint(b,k);b.innerHTML=art(k);b.prepend(t);b.onclick=()=>go(i);return b}))}
function renderTop(keep){
  const[k,t,s,rows]=TOP[theme],n=seen.filter(z=>INFO.has(z)).length;
  $('count').textContent=n?n+' of '+topTotal+' visited':topTotal+' places in '+TOP.length+' themes, all available offline';
  paint($('band'),k);$('tt').textContent=t;$('ts').textContent=s;$('ta').innerHTML=art(k);
  $('toplist').replaceChildren(...rows.map(([zh,en,text])=>{
    const p=byZh.get(zh),i=INFO.get(zh),li=el('li'),b=el('button','pick'),h=el('div','n',en);
    if(seen.includes(zh))h.append(el('em','','Visited'));
    b.append(h,zhEl('b','',zh),el('span','',p.py),el('span','t',text),chips(zh));
    if(i.metro){const m=el('span','m');m.innerHTML=ico('metro');m.append(stationName(i.metro)+(i.m?', '+metroText(i):''));b.append(m)}
    b.onclick=()=>open(p);li.append(b,copyBtn(p));return li}));
  $('next').textContent='Next: '+TOP[(theme+1)%TOP.length][1];
  if(!keep){const r=$('rail2'),c=r.children[theme];r.scrollLeft=c.offsetLeft-(r.clientWidth-c.offsetWidth)/2};
}
function renderRide(){
  const li=r=>{const l=el('li'),b=el('button','pick');b.append(el('div','n',r.en),zhEl('b','',r.p.zh),el('span','',r.p.py),el('span','t',r.text),rideChips(r));const m=el('span','m');m.innerHTML=ico('map');m.append('See the map');b.append(m);b.onclick=()=>open(r.p,r);l.append(b,copyBtn(r.p));return l};
  const all=[...RIDE.values()];for(const o of[0,1])$('ride'+o).replaceChildren(...all.filter(r=>r.out==o).map(li));
  $('ridenotes').replaceChildren(...RIDE_NOTES.flatMap(([h,t],i)=>{const o=[el('h3','',h),el('p','',t)];if(i==1){const u=el('ul');u.append(...RIDE_SHOPS.map(s=>row(spot(s))));o.push(u)}return o}));
}
function goTheme(i){theme=i;go('top');scrollTo(0,0)}
function renderSaved(){
  const out=[],sec=(t,items,empty)=>{out.push(el('h2','',t));if(!items.length)return out.push(el('p','empty',empty));const u=el('ul');u.append(...items);out.push(u)};
  sec('Your places',saved.map(p=>row(p)),'Open any place and tap Save. Your hotel is a good first one.');
  sec('Copied recently',recent.map(p=>row(p,()=>{recent=recent.filter(r=>r!==p);write(store,recent);renderSaved()})),'Places you copy will stay here.');
  const v=seen.filter(z=>INFO.has(z)).map(z=>byZh.get(z));sec('Visited',v.map(p=>row(p)),'Tick places in Top places as you go.');
  $('saved').replaceChildren(...out);
}
function go(v){
  view=v;for(const k of['find','top','ride','saved'])$('v-'+k).hidden=k!=v;$('hero').hidden=v!='find';
  for(const b of $('bar').children)b.dataset.v==v?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current');
  ({find:render,top:renderTop,ride:renderRide,saved:renderSaved})[v]();
}
paint($('rband'),'ride');$('ra').innerHTML=art('ride');rail($('rail1'),goTheme);rail($('rail2'),i=>{theme=i;renderTop();if($('band').getBoundingClientRect().top<0)scrollTo(0,0)});
$('next').onclick=()=>{theme=(theme+1)%TOP.length;renderTop();$('band').scrollIntoView()};
for(const b of $('bar').children)b.onclick=()=>{go(b.dataset.v);scrollTo(0,0)};
$('q').oninput=()=>{query=$('q').value;render()};
$('f').onsubmit=e=>{e.preventDefault();$('q').blur()};
$('clear').onclick=()=>{$('q').value=query='';render();$('q').focus()};
$('bx').onclick=()=>$('big').close();
$('dx').onclick=()=>$('card').close();
$('sheet').onclick=e=>{if(e.target==$('sheet'))$('sheet').close()};
for(const d of['sheet','card','big'])$(d).addEventListener('close',()=>{if($(d).contains($('toast')))($('sheet').open?$('sheet'):document.body).append($('toast'))});
$('sheet').onclose=()=>{if(view=='find'&&!norm(query))render()};
go('find');

const app=navigator.standalone||matchMedia('(display-mode: standalone)').matches;$('inst').hidden=!!app;
if('serviceWorker'in navigator&&location.protocol.startsWith('http')){
  const had=!!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(had)toast('A new version is ready.','Reload',()=>location.reload(),true)});
  navigator.serviceWorker.register('sw.js').then(()=>navigator.serviceWorker.ready).then(()=>$('off').textContent='Saved on this phone. It works without internet.').catch(()=>$('off').textContent='The offline copy could not be saved. Reload with internet.');
}else $('off').hidden=true;
window.finder={search,roads};
}
