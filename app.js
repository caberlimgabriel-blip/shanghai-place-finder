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
const TABS=[['recent','Recent'],['sight','Sights'],['hotel','Hotels'],['metro','Metro'],['transit','Airports and trains'],['area','Areas'],['shop','Shopping'],['food','Food'],['work','Work and study'],['health','Hospitals'],['help','Everyday']];
let recent=[];try{recent=JSON.parse(localStorage.getItem(store))||[]}catch{}
let cur=null,tab=recent.length?'recent':'transit',query='';
const save=()=>{try{localStorage.setItem(store,JSON.stringify(recent))}catch{}};
const remember=p=>{recent=[p,...recent.filter(r=>r.zh!=p.zh||r.address!=p.address)].slice(0,60);save()};
async function copy(text,btn){
  let ok=false;
  try{await navigator.clipboard.writeText(text);ok=true}catch{
    const t=document.createElement('textarea');t.value=text;t.style.cssText='position:fixed;opacity:0';document.body.append(t);t.select();
    try{ok=document.execCommand('copy')}catch{} t.remove();
  }
  const old=btn.dataset.t||(btn.dataset.t=btn.textContent);btn.textContent=ok?'Copied':'Press and hold the text';
  clearTimeout(btn.tm);btn.tm=setTimeout(()=>btn.textContent=old,1800);
}
const warn=p=>p.v==2?'Found in one source only. Compare with your booking.':p.v===0?'Not confirmed in a source. Check before you go.':'';
function show(p){
  cur=p;$('found').hidden=!p;$('none').hidden=!!p;if(!p)return;
  $('zh').textContent=p.zh;$('zh').className=p.zh.length>9?'long':'';$('py').textContent=p.py;$('en').textContent=p.en;
  const w=warn(p);$('note').textContent=w||p.note||'';$('note').className=w?'w':'';
  $('addr').hidden=!p.address;$('az').textContent=p.address||'';$('src').hidden=true;
  $('amap').href='https://uri.amap.com/search?keyword='+encodeURIComponent(p.zh+(p.address&&p.zh.length<8?' '+p.address:''))+'&city=310000&callnative=1';
}
function row(p,rm){
  const li=document.createElement('li'),b=document.createElement('button'),z=document.createElement('b'),s=document.createElement('span'),e=document.createElement('span'),c=document.createElement('button');
  b.className='pick';z.lang='zh-CN';z.textContent=p.zh;s.textContent=p.py;e.textContent=p.en+(p.address?', '+p.address:'');b.append(z,s,e);b.onclick=()=>{show(p);scrollTo({top:0})};
  c.className='cp';c.textContent='Copy';c.setAttribute('aria-label','Copy '+p.en);c.onclick=()=>{remember(p);copy(p.zh,c)};li.append(b,c);
  if(rm){const x=document.createElement('button');x.className='rm';x.textContent='Remove';x.onclick=()=>{recent=recent.filter(r=>r!==p);save();render(false)};li.append(x)}
  return li;
}
function render(pick=true){
  const has=!!norm(query);$('clear').hidden=!query;$('tabs').hidden=has;let list,cap=40;
  if(has){
    list=search(query);if(pick)show(list[0]||null);
    $('lh').hidden=!loose&&list.length<2;$('lh').textContent=loose?'No exact match. Closest places:':list.length+' possible places, check which one is yours';if(list.length<2&&!loose)list=[];
  }else{
    if(!cur)show(recent[0]||all[0].o);cap=80;
    $('lh').hidden=tab!='recent'||recent.length>0;$('lh').textContent='Places you copy will stay here.';
    $('tabs').replaceChildren(...TABS.map(([k,t])=>{const b=document.createElement('button');b.textContent=t;b.setAttribute('aria-pressed',k==tab);b.onclick=()=>{tab=k;const x=$('tabs').scrollLeft;render(false);$('tabs').scrollLeft=x};return b}));
    list=tab=='recent'?recent:all.filter(p=>p.o.type==tab).map(p=>p.o);
  }
  $('list').replaceChildren(...list.slice(0,cap).map(p=>row(p,!has&&tab=='recent')));
  $('more').hidden=list.length<=cap;$('more').textContent='Showing '+cap+' of '+list.length+'. Type a name to find the others.';
}
$('q').oninput=()=>{query=$('q').value;render()};
$('f').onsubmit=e=>{e.preventDefault();$('q').blur()};
$('clear').onclick=()=>{$('q').value=query='';render();$('q').focus()};
$('copy').onclick=()=>{remember(cur);copy(cur.zh,$('copy'))};
$('acopy').onclick=()=>copy(cur.address,$('acopy'));
$('show').onclick=()=>{$('dz').textContent=cur.zh;$('dp').textContent=cur.py;$('da').textContent=cur.address||'';$('card').showModal()};
$('dx').onclick=()=>$('card').close();
if(!window.speechSynthesis)$('say').hidden=true;
else $('say').onclick=()=>{const u=new SpeechSynthesisUtterance(cur.zh);u.lang='zh-CN';u.rate=.8;const v=speechSynthesis.getVoices().find(v=>/^zh[-_]CN/i.test(v.lang));if(v)u.voice=v;speechSynthesis.cancel();speechSynthesis.speak(u)};
render();

const app=navigator.standalone||matchMedia('(display-mode: standalone)').matches;$('inst').hidden=!!app;
if('serviceWorker'in navigator&&location.protocol.startsWith('http')){
  navigator.serviceWorker.register('sw.js').then(()=>navigator.serviceWorker.ready).then(()=>$('off').textContent='Saved on this phone. It works without internet.').catch(()=>$('off').textContent='The offline copy could not be saved. Reload with internet.');
}else $('off').hidden=true;
window.finder={search,roads};
}
