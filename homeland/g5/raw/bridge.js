// Joins the interface (raw/ui) to whichever track module is loaded. The module hands over window.RAWGAME
// (made by ui() in mkraw.py) and calls RAWBRIDGE.attach, .tick, .lap and .draw. A plain script, run before the module.
(()=>{
'use strict';
const DEMO=window.DEMO||null;   // the one-track demo (publish_demo.py): no loading screens, straight from black to the opening scene, and a name on the first visit
const U=window.RawUI,$=i=>document.getElementById(i),stage=$('stage');
const FILES={cp:'js/main.js',bm:'js/bm.js',sc:'js/sc.js',wh:'js/wh.js'},QUERY={clay:'cp',bournemouth:'bm',southcoast:'sc',warrington:'wh'};
const NAMES={cp:'Clay Pigeon',bm:'TeamSport Bournemouth',sc:'South Coast Karting',wh:'TeamSport Warrington'};
const SHARED=['ctl','feel','pedal','from','sound','music','fx','gfx','mp','cam'];
const clampN=(x,a,b)=>x<a?a:x>b?b:x;
const read=(k,d=null)=>{try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}};
const write=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const touch=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0&&innerWidth<1100&&!matchMedia('(any-pointer:fine)').matches;

const asked=/[?&]c=(bournemouth|clay|southcoast|warrington)\b/.exec(location.search)?.[1];
let here=asked?QUERY[asked]:read('raw.clay.track');const SET=window.RAW_SET||Object.keys(FILES);if(!SET.includes(here))here=SET[0];
if(asked||window.RAW_SET)write('raw.clay.track',here);

// ---------- settings: both copies agree before the track reads its own ----------
for(const k of SHARED){
  const old=read('raw.clay.'+k);
  if(read('raw.ui.'+k)==null&&old!=null)try{U.settings.set(k,old)}catch(e){}   // what was chosen before there was this menu
  write('raw.clay.'+k,U.settings.get(k));
}

// ---------- best laps: each track keeps its own, under the driver's name if this browser ever had one ----------
function bests(){const n=read('raw.clay.nick',''),s=n?'@'+String(n).toLowerCase():'';
  // the wet has its own, and so has the bright day, which is a second quicker: slicks and wets at Clay Pigeon, and each kart at South Coast
  const co=read('raw.clay.cond.cp'),cw=co==='wet'?read('raw.clay.tyre.cp')==='wet'?'raw.claywt.best':'raw.clayws.best':co==='bright'?'raw.clayb.best':'raw.clay.best';
  return{cp:read(cw+s),wh:read((window.RAW_HONDA?'raw.whh.best':'raw.wh.best')+s),bm:read((window.RAW_HONDA?'raw.bm3h.best':'raw.bm3.best')+s),...(h=>({sc:read(`raw.sc${h}.best`+s),scr:read(`raw.scr${h}.best`+s)}))((window.RAW_HONDA?'h':'')+(read('raw.clay.wet.sc')===true?'w':''))}}

window.RAW_HONDA=here!=='cp'&&U.settings.get('kart')==='honda';if(window.RAW_HONDA)write('raw.honda',1);
U.mount(stage);
const root=$('raw-ui'),boot=$('boot'),count=$('count');
U.settings.set('track',here);
U.setGrid(here!=='bm'&&here!=='wh');   // TeamSport always starts rolling
U.setBest(bests());
U.show('title');
root.inert=true;
$('bootname').textContent=NAMES[here];
// behind the loading bar: a studio shoot of Zach's Honda at the circuit that is about to load. The whole set first, soft boxes and all, then a detail or two (assets/studio/shoot.py makes them).
// each shot: picture, seconds, where it starts and ends [size, across %, down %]. Everything is set going at once, so it keeps drifting while the phone is busy building the track
// Only Clay Pigeon's opening picture has been taken so far. When the rest are in ui/img/load, put them back: sc st_sc_rear, st_sc_engine, st_sc_wheel; bm st_ts_front, st_ts_dash, st_ts_nose; cp st_cp_nose, st_cp_cups.
// Until then South Coast and TeamSport keep the pictures they had, set moving the same way.
const MV=[[[1.16,3.5,.5],[1.05,-2,0]],[[1.05,1.5,0],[1.13,-1.5,.5]],[[1.13,1.8,.5],[1.05,-1.5,0]],[[1.05,-1.5,0],[1.14,1.5,-.5]]],SETS={wh:['wh_main','wh_deck'],bm:['ts_green','ts_arcade','ts_rear','ts_ply'],honda:['honda_neon','honda_arcade','honda_ply'],day:['sc_day_turn','sc_day_pan'],night:['sc_night_rear','sc_night_front'],hday:['hs_day'],hnight:['hs_front','hs_rear']};
const SHOOT={cp:[['st_cp_wide',15,[1.17,3.5,.5],[1.04,-2,0]]],get sc(){const h=U.settings.get('kart')==='honda'?'h':'';return SHOOT.of(h+(read('raw.clay.time.sc','night')==='day'?'day':'night'))},get wh(){return SHOOT.of('wh')},get bm(){return SHOOT.of(U.settings.get('kart')==='honda'?'honda':'bm')},of(k){const L=SETS[k];return L.map((f,i)=>[f,L.length>1?i?4.6:6.2:15,...MV[i%4]])}};
const pix=document.createElement('div');pix.id='bootpix';boot.prepend(pix);let reel=[];
const photo=(k,over)=>{if(DEMO)return;for(const a of reel)a.cancel();reel=[];pix.replaceChildren();const n='raw.pic.'+k,[w,...D]=SHOOT[k]||[];if(!w)return;if(over){write(n,read(n,0)+1);return}
  const c=read(n,0)%D.length||0,L=[w,...D.slice(c),...D.slice(0,c)],X=.7,all=L.reduce((t,q)=>t+q[1],0),still=matchMedia('(prefers-reduced-motion: reduce)').matches,at=q=>`translate(${q[1]}%,${q[2]}%) scale(${q[0]})`;let t=0;
  L.forEach(([f,s,a,b],i)=>{const e=document.createElement('i'),src=`raw/ui/img/load/${f}.jpg`,m=new Image();e.style.transform=at(b);pix.append(e);if(still&&i)return;
    const o=x=>Math.min(1,x/all),go=()=>{e.style.backgroundImage=`url(${src})`};if(i)setTimeout(()=>{if(e.isConnected){m.onload=go;m.src=src}},500);else go();
    if(!still&&e.animate){reel.push(e.animate([{offset:0,transform:at(a)},{offset:o(t),transform:at(a)},{offset:o(t+s+X),transform:at(b)},{offset:1,transform:at(b)}],{duration:all*1000,iterations:1/0}));if(i)reel.push(e.animate([{offset:0,opacity:0},{offset:o(t),opacity:0},{offset:o(t+X),opacity:1},{offset:1,opacity:1}],{duration:all*1000,iterations:1/0}))}t+=s})};
photo(here);

let G=null,frames=0,booting=true,leaving=false,asking=false,tiltOk=true,pending=false,laps=[],top=0,flash='',flashT=0,goT=0,counting=false,drawn=0,drawMode='',dial=null;

function noTilt(){if(!tiltOk)return;tiltOk=false;U.setTilt(false);flash='Tilt is not available. Steer with your thumb';flashT=5}
const wantTilt=()=>touch&&tiltOk&&U.settings.get('ctl')==='tilt'&&!G.tilt.on;
function askTilt(){return G.tilt.start().then(ok=>{if(!ok)noTilt();return ok},()=>{noTilt();return false})}

// 'Camera effects' off: no vibration and no neck movement in the helmet view
function effects(){if(!dial)return;const on=U.settings.get('fx');dial.D.shake[1]=on?dial.shake:0;dial.D.neck[1]=on?dial.neck:0}

// start the run. Called inside the tap, so that sound, the tilt question and full screen are allowed
function begin(){
  G.snd.start();
  const grid=true;
  if(wantTilt()){
    asking=true;const w=askTilt();G.full();   // both asked for while the tap still counts
    w.then(()=>{if(!asking)return;asking=false;if(U.screen==='race')G.start(grid)});
    return;
  }
  if(touch)G.full();
  G.start(grid);
}
// begun by itself after a change of track: no tap yet, so sound, tilt and full screen wait for the next one
function beginAlone(){
  laps=[];top=0;pending=true;
  G.snd.start();
  if(wantTilt())G.tilt.start().catch(()=>{});
  U.show('race');G.start(true);
}
// A change of track, weather, light or kart loads the page again, and a page nobody has touched yet is kept silent by the phone. It used to go straight out on track like that, with no engine until a finger was lifted
// (Ben, 27 December: "menu sound works but when you load into a track there's no sound"). So unless sound is already allowed, the loading picture stays up and asks for a tap, and that tap starts everything: sound, tilt, full screen
async function goOut(){
  const in_=()=>{boot.hidden=true;boot.classList.remove('tap');root.inert=false;photo(here,true)},say=touch?'Tap to go out':'Click or press a key to go out';
  // is sound allowed yet? Asked with one that is thrown away, so that the real one is made inside the tap: an iPhone can leave one made too early silent for good
  let free=false;try{if(G.snd.cx)free=G.snd.cx.state==='running';else{const A=window.AudioContext||window.webkitAudioContext,t=new A();await Promise.race([t.resume().catch(()=>{}),new Promise(r=>setTimeout(r,350))]);free=t.state==='running';t.close?.().catch?.(()=>{})}}catch(e){}
  if(free){in_();beginAlone();return}
  $('lmsg').textContent=say;$('bar').firstElementChild.style.width='100%';boot.classList.add('tap');
  let done=false;const EV=['touchend','click','keydown'],go=e=>{if(done||e?.type==='keydown'&&(e.repeat||/^(Shift|Control|Alt|Meta|Tab)/.test(e.key)))return;done=true;for(const k of EV)removeEventListener(k,go,true);
    if(e?.type==='touchend'&&e.cancelable)e.preventDefault();   // or the click that follows lands on whatever is under the finger on track
    in_();laps=[];top=0;flash='';flashT=0;pending=false;U.show('race');if(e)begin();else beginAlone()};
  for(const k of EV)addEventListener(k,go,{capture:true,passive:false});
  // a controller's button is not a tap as far as the browser is concerned: it goes, and the sound joins at the first touch, click or key
  const pad=()=>{if(done)return;for(const g of navigator.getGamepads?.()||[])if(g?.buttons[0]?.pressed||g?.buttons[9]?.pressed){go();return}requestAnimationFrame(pad)};pad();
}
// and if the phone still holds the sound back in a race (a call, another app, a lock screen), or says it is playing while its clock stands still, say how to get it back
let quiet=0,clockAt=-1,stuck=false;setInterval(()=>{const cx=G?.snd.cx;if(!G||G.state.mode!=='run'||G.snd.on===false||document.hidden){quiet=0;clockAt=-1;return}
  const ok=cx&&cx.state==='running'&&cx.currentTime!==clockAt;stuck=!!cx&&cx.state==='running'&&!ok;clockAt=cx?cx.currentTime:-1;if(ok){quiet=0;return}
  if(++quiet===3||quiet%12===0){flash=touch?'Tap the screen for sound':'Click or press a key for sound';flashT=3}},700);
function unlock(e){
  const cx=G?.snd.cx;if(cx&&e.type!=='pointerdown'){if(stuck){stuck=false;cx.suspend().then(()=>cx.resume()).catch(()=>{})}else if(cx.state!=='running')cx.resume?.().catch?.(()=>{})}
  if(G&&G.state.mode==='run')G.snd.start();
  if(!pending||!G||e.type==='pointerdown')return;
  pending=false;G.snd.start();if(wantTilt())askTilt();if(touch)G.full();
}
for(const k of['pointerdown','pointerup','touchend','click','keydown'])addEventListener(k,unlock,{capture:true,passive:true});

function toTrack(k){
  write('raw.clay.track',k);try{sessionStorage.setItem('raw.autostart',k)}catch(e){}
  leaving=true;$('bootname').textContent=NAMES[k];photo(k);$('lmsg').textContent='';$('bar').firstElementChild.style.width='8%';boot.hidden=false;root.inert=true;count.hidden=true;
  setTimeout(()=>{G.release();location.search?location.replace(location.pathname):location.reload()},60);
}
const light=()=>{if(here==='cp')try{return(localStorage.getItem('raw.clay.cond.cp')||'"grey"')+(localStorage.getItem('raw.clay.tyre.cp')||'"slick"')+localStorage.getItem('raw.clay.cam')}catch(e){return''}try{return(localStorage.getItem('raw.clay.time.sc')||'"night"')+(localStorage.getItem('raw.clay.dir.sc')||'"cw"')+(localStorage.getItem('raw.clay.wet.sc')||'false')+localStorage.getItem('raw.clay.cam')}catch(e){return''}},lit=light();   // South Coast by day or after dark, and which way round, are chosen before it loads
U.on('start',({track})=>{if(!G)return;tourOff();dropScene();if(track!==here||((here==='sc'||here==='cp')&&light()!==lit)){toTrack(track);return}laps=[];top=0;flash='';flashT=0;pending=false;begin()});
U.on('pause',()=>{
  if(!G)return;
  const s=G.state;
  if(s.mode!=='run'){if(s.mode!=='pause'){asking=false;U.show('title')}return}
  G.pause();const p=G.state;
  U.show('pause',{track:here,lap:p.lapOn?laps.length+1:null,time:p.lapOn?p.lapT:null,best:p.best,lapVoided:p.lapOn&&!p.valid});
});
U.on('resume',()=>{if(!G)return;G.snd.start();if(wantTilt()){askTilt();G.full()}else if(touch)G.full();G.resume()});
U.on('restart',()=>{if(!G||G.state.mode==='menu')return;G.snd.start();flash='';flashT=0;G.start(false)});
U.on('best',()=>U.setBest(bests()));   // dry or wet, slicks or wets: each has its own best lap
U.on('quit',()=>{
  if(!G)return;asking=false;
  if(G.state.mode!=='menu')G.home();
  U.setBest(bests());count.hidden=true;
  if(laps.length)U.show('results',{track:here,laps:laps.slice(),topSpeed:top});
  else root.querySelector('[data-screen="title"] .primary')?.focus({preventScroll:true});   // going home took the focus away
});
// a change of kart is a fresh start: the page loads again with the other one
U.on('setting',({key})=>{if(key!=='kart'||leaving)return;leaving=true;if(DEMO){boot.style.transition='none';boot.style.opacity=1}const h=U.settings.get('kart')==='honda';if(here==='cp'){leaving=false;return}photo(here);$('bootname').textContent=h?'Zach’s Honda Cadet':here==='sc'?'The hire kart':'The TeamSport kart';$('lmsg').textContent='';$('bar').firstElementChild.style.width='8%';boot.hidden=false;root.inert=true;setTimeout(()=>location.reload(),350)});
U.on('setting',({key,value})=>{
  if(!SHARED.includes(key))return;
  write('raw.clay.'+key,value);if(!G||key==='cam')return;
  G.set(key,value);effects();drawn=0;
  if(key==='gfx'&&scene){dropScene();makeScene()}
  if(key==='ctl'&&value==='tilt'&&G.state.mode==='pause'&&wantTilt())askTilt();
});
U.on('screen',({name})=>{if(name!=='race')count.hidden=true;if(booting||!G)return;if(stageFor())makeScene();else{tourOff();dropScene()}});
U.on('camera',({from})=>{if(G){tourOff();dropScene();window.RAWCAM?.enter(from)}});
addEventListener('resize',()=>{drawn=0});

// ---------- the entrance behind the title: a live scene (entrance.js) drawn by the game's own renderer while the game's picture rests.
// The still stays up until the first good frame, and for good if the module is missing, fails, or the device is short of memory.
let scene=null,making=false,noScene=(navigator.deviceMemory||8)<=2||/[?&]noentrance\b/.test(location.search),kept=null,size='',was_=0,buzz=null,drawnScene=false;
const stageFor=()=>{const s=U.screen;return s==='title'||s==='board'||s==='settings'&&root.dataset.under!=='race'};
function keep(R){const s=R.getSize(new (window.CLAY.THREE.Vector2)());return{w:s.x,h:s.y,pr:R.getPixelRatio(),tm:R.toneMapping,ex:R.toneMappingExposure,cs:R.outputColorSpace,ac:R.autoClear,sh:R.shadowMap.enabled,col:R.getClearColor(new (window.CLAY.THREE.Color)()),a:R.getClearAlpha()}}
function restore(R,k){R.setRenderTarget(null);R.setPixelRatio(k.pr);R.setSize(k.w,k.h,false);R.toneMapping=k.tm;R.toneMappingExposure=k.ex;R.outputColorSpace=k.cs;R.autoClear=k.ac;R.shadowMap.enabled=k.sh;R.setClearColor(k.col,k.a);R.setScissorTest(false);R.setViewport(0,0,k.w,k.h)}
async function makeScene(){
  if(scene||making||noScene||!window.CLAY?.R||!stageFor())return;making=true;
  const R=window.CLAY.R;
  try{
    const m=await import('./entrance.js');
    if(!stageFor())return;
    kept=keep(R);
    scene=await m.makeEntrance({THREE:window.CLAY.THREE,R,low:touch,calm:matchMedia('(prefers-reduced-motion: reduce)').matches,quality:U.settings.get('gfx')});
    size='';was_=0;drawnScene=false;
    if(!stageFor())dropScene();
  }catch(e){console.warn('entrance',e);noScene=true;if(kept)restore(R,kept);kept=null}
  finally{making=false}
}
function dropScene(){
  if(!scene)return;const R=window.CLAY.R;
  try{scene.dispose()}catch(e){console.warn('entrance',e)}
  scene=null;buzz?.disconnect();buzz=null;U.setScene(false);
  if(kept){restore(R,kept);kept=null}drawn=0;
}
// ---------- the leaderboard (homeboard.js): a screen off the main menu, and best laps go up by themselves
let HB=null;
function homeBoard(){if(!G?.board)return;import('./homeboard.js').then(m=>m.homeBoard({U,G,cfg:window.RAW_BOARD,kart:()=>window.RAW_HONDA?'honda':'hire',touch})).then(b=>{HB=b;U.boardOn(true);setTimeout(()=>b.post(),4000)}).catch(e=>console.warn('board',e))}

// ---------- after the entrance: a slow look round the circuit (tour.js), with the quickest lap on the leaderboard going by. Then the entrance again.
const ENTRANCE=16,calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
let SPK=null;
let tour=null,ti=0,tt=0,te=0,leg='entrance',swap=0,asked_=false,was2=0;
const dip=document.createElement('div');dip.style.cssText='position:absolute;inset:0;background:#000;opacity:0;pointer-events:none;transition:opacity .5s ease';root.before(dip);
async function makeTour(){
  if(asked_||calm||/[?&]notour\b/.test(location.search)||here==='wh')return;
  asked_=true;
  try{const H=window.CLAY_HC;if(!H?.show||!G.lap)return;
    const m=await import('./tour.js'),v=m.VIEWS[here];if(!v)return;
    const [L]=await Promise.all([m.record(here,window.CLAY.T.n),H.show(true)]);H.show(false);
    if(L)G.lap.set(L);tour={H,long:m.LONG,views:v.map(x=>({...x,make:()=>m.view(x,window.CLAY)})),lap:L};
  }catch(e){console.warn('tour',e)}
}
function tourOn(){const R=window.CLAY.R;if(kept){restore(R,kept);kept=null}if(buzz)buzz.gain.value=0;leg='tour';tour.H.show(true);tour.was=tour.H.scale;tour.H.scale=Math.max(tour.H.scale,touch?.74:.95);tour.H.fit?.();U.setScene(true);nextView()}
function nextView(){const v=tour.views[ti%tour.views.length];ti++;tt=0;G.lap.at(v.pass,v.lead);tour.H.shot=v.make();tour.H.cut=true}
function tourOff(){if(leg!=='tour'){te=0;swap=0;dip.style.opacity=0;return}leg='entrance';te=0;swap=0;dip.style.opacity=0;tour.H.shot=null;tour.H.show(false);if(tour.was){tour.H.scale=tour.was;tour.H.fit?.()}tour.H.cut=true;if(!scene)U.setScene(false)}
// true: the game draws this frame; false: it has been drawn, or rests
function titlePicture(){
  const now=performance.now(),dt=was2?Math.min(.15,(now-was2)/1000):1/60;was2=now;
  const dark=f=>{swap+=dt;dip.style.opacity=1;if(swap>.55){swap=0;f();dip.style.opacity=0}};
  if(leg==='tour'){tt+=dt;
    if(tt>tour.long)dark(()=>{if(scene&&ti%tour.views.length===0){tourOff();const R=window.CLAY.R;kept=keep(R);size='';was_=0;scene.restart?.()}else nextView()});
    if(leg==='tour')return true}
  te+=dt;if(te>2.5)makeTour();
  if(tour&&te>(scene?scene.long||ENTRANCE:noScene?3:8))dark(tourOn);
  if(leg==='tour')return true;
  if(scene){drawScene();return false}
  return null}
function drawScene(){
  const now=performance.now(),dt=was_?Math.min(.1,(now-was_)/1000):1/60;was_=now;
  try{
    const w=stage.clientWidth,h=stage.clientHeight,k=w+'x'+h+':'+window.CLAY.R.domElement.width;
    if(k!==size){scene.resize(w,h);size=w+'x'+h+':'+window.CLAY.R.domElement.width}
    scene.draw(now/1000,dt);
    if(!drawnScene){drawnScene=true;U.setScene(true)}
    // the neon's buzz: through our own gain, so the Sound setting rules it
    const cx=U.music.context;
    if(cx&&!buzz){buzz=cx.createGain();buzz.gain.value=0;buzz.connect(cx.destination);scene.sound?.(cx,buzz)}
    if(buzz)buzz.gain.setTargetAtTime(U.settings.get('sound')&&!document.hidden?1:0,cx.currentTime,.05);
  }catch(e){console.warn('entrance',e);noScene=true;dropScene()}
}

// a hidden page draws nothing, so nothing would quieten the buzz: do it here
document.addEventListener('visibilitychange',()=>{if(document.hidden&&buzz)buzz.gain.value=0});

// ---------- gamepad in the menus: A presses what is in focus, Start pauses and carries on. Driving stays with the game ----------
let was={},held=0;
function padMenus(){
  if(root.inert)return;   // a question is open over the menus
  let a=false,b=false,s=false,x=0,y=0;for(const g of navigator.getGamepads?.()||[])if(g?.connected){const B=i=>!!g.buttons[i]?.pressed;a||=B(0);b||=B(1);s||=B(9);x=x||(B(15)?1:0)-(B(14)?1:0)||(Math.abs(g.axes[0])>.6?Math.sign(g.axes[0]):0);y=y||(B(13)?1:0)-(B(12)?1:0)||(Math.abs(g.axes[1])>.6?Math.sign(g.axes[1]):0)}
  const A=a&&!was.a,B=b&&!was.b,S=s&&!was.s,now=performance.now(),D=(x||y)&&(x!==was.x||y!==was.y?(held=now+380,true):now>held&&(held=now+130,true));was={a,b,s,x,y};if(!A&&!B&&!S&&!D)return;
  const scr=U.screen,press=q=>root.querySelector(q)?.click();
  if(scr==='race'){if(S)press('.tools [data-act="pause"]');return}
  if(S&&scr==='pause')return press('[data-screen="pause"] [data-act="resume"]');
  if(B&&scr!=='title')return dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',code:'Escape',bubbles:true}));
  const f=document.activeElement,here=f&&root.contains(f)&&f.tagName==='BUTTON'&&f.offsetParent?f:null;
  if(A)(here||root.querySelector(`[data-screen="${scr}"] .primary`))?.click();
  // the stick or the cross moves to the nearest button that way
  else if(D){const L=[...root.querySelectorAll('button')].filter(q=>q!==here&&!q.disabled&&q.offsetParent&&!q.closest('[hidden]')&&!q.closest('.tools')),m=q=>{const r=q.getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2]};if(!here)return(root.querySelector(`[data-screen="${scr}"] .primary`)||L[0])?.focus();const[p,q]=m(here);let best=null,d=1e9;for(const e of L){const[u,v]=m(e),along=x?(u-p)*x:(v-q)*y,off=x?Math.abs(v-q):Math.abs(u-p);if(along<4)continue;const c=along+off*2.4;if(c<d){d=c;best=e}}root.classList.add('kb');best?.focus()}
}

function ready(){
  let auto=null;try{auto=sessionStorage.getItem('raw.autostart');sessionStorage.removeItem('raw.autostart')}catch(e){}
  booting=false;if(DEMO){makeScene();homeBoard();import('./demo.js').then(m=>m.open({U,G,boot,root,seen:()=>drawnScene||noScene,post:()=>HB?.post(true)})).catch(e=>{console.warn('demo',e);boot.hidden=true;root.inert=false});return}
  if(auto!==here){boot.hidden=true;root.inert=false;photo(here,true)}makeScene();homeBoard();
  if(auto===here){goOut();return}
  root.querySelector('[data-screen="title"] .primary')?.focus({preventScroll:true});
}
function fail(){if(booting&&!G){$('lmsg').textContent='The track did not load. Check your connection and refresh.';boot.classList.add('failed')}}
addEventListener('unhandledrejection',fail);addEventListener('error',fail);

window.RAWBRIDGE={
  get scene(){return scene},tour:{get on(){return leg==='tour'},get t(){return tt},go(n){ti=n;nextView()},get lap(){return tour?.lap}},   // for pictures
  attach(game){
    G=game;U.setPointMap(G.gp);G.set('mp',U.settings.get('mp'));
    if(touch)G.tilt.probe().then(q=>{if(q==='no'&&!G.tilt.on){tiltOk=false;U.setTilt(false)}});
    import(here==='bm'?'../helmet/helmet.js':here==='wh'?'../helmet/helmet_wh.js':'./film.js').then(m=>{if(window.RAWCAM&&m.DIAL.vig){RAWCAM.dials(m.DIAL,k=>{if(k==='shake'||k==='neck')dial[k]=m.DIAL[k][1]});RAWCAM.attach(U,G)}dial={D:m.DIAL,shake:m.DIAL.shake[1],neck:m.DIAL.neck[1]};effects()}).catch(()=>{});
  },
  // once a frame
  tick(dt){
    if(leaving)return;
    if(booting){if(G&&++frames>=3)ready();return}
    padMenus();
    if(U.screen==='replay')HB?.step(dt);
    if(U.screen!=='race'){counting=false;goT=0;return}
    G.pad.steer=U.input.steer;G.pad.brake=U.input.brake;G.pad.go=U.input.throttle;   // every frame, so that nothing the phone does in between can lose a pedal
    const s=G.state,run=s.mode==='run';
    if(run&&s.cnt<=0)top=Math.max(top,s.mph);
    if(flashT>0)flashT-=dt;
    let lamps=0;   // 3,2,1 red lamps lit one by one; 4 is green
    if(run&&s.cnt>0){lamps=clampN(4-Math.ceil(s.cnt/.7),1,3);counting=true}
    else if(counting){counting=false;goT=.7;G.alert?.('GREEN\nFLAG','#3fdc6a')}
    if(goT>0){goT-=dt;lamps=4}
    if(count.dataset.n!==String(lamps)){count.dataset.n=lamps;count.innerHTML=lamps?'<i></i><i></i><i></i><span>'+(lamps===4?'Go':String(4-lamps))+'</span>':''}count.hidden=!lamps;
    if(!run)return;
    // TeamSport's music comes from the hall. By metre of the lap (800 to a lap): full in the open, easing off all the way along under the upstairs, a clear drop from halfway up the up ramp, low upstairs, and back up from the top of the down ramp to full at the hairpin after it (Ben, 27 December)
    {const q=window.CLAY?.me?.position;if(q&&HALLS[here]){const{LOUD,TONE,ROOM,near:NR,far:FR,at}=HALLS[here];let g=1,f=1160;try{const C=window.CLAY,n=C.D.n,i=((C.T.find(q.x,-q.z).i%n)+n)%n;SPK??=at.map(i=>C.T.pos((i+n)%n,C.D.line[(i+n)%n]));let d=1e9;for(const p of SPK)d=Math.min(d,Math.hypot(q.x-p.x,-q.z-p.y));const near=.34+.66*Math.pow(14/Math.max(d,14),1.3),w=i<NR[0]||i>FR[1]?1:i<NR[1]?(NR[1]-i)/(NR[1]-NR[0]):i<FR[0]?0:(i-FR[0])/(FR[1]-FR[0]);
      g=along(LOUD,i)*(1-w+w*near);f=along(TONE,i)*(1-.28*w*(1-near));if(C.snd)C.snd.room=along(ROOM,i)}catch(e){}U.music.spot(g,f)}}
    U.hud({time:s.lapOn?s.lapT:null,lap:s.lapOn?laps.length+1:null,last:s.last,best:s.best,delta:s.delta,speed:s.mph,message:flashT>0?flash:s.msg||null});
  },
  // a finished lap: keep it for the results and show its card
  lap({time,secs,valid,prev,sb,ref}){
    const sectors=secs.length>=3?[secs[0],secs[1]-secs[0],time-secs[1]]:[];
    laps.push({time,sectors,valid});
    if(U.screen!=='race')return;
    if(valid)setTimeout(()=>HB?.post(),50);
    const isBest=valid&&(prev==null||time<prev);{const sp=laps.slice(0,-1).reduce((m,l)=>l.valid?Math.min(m,l.time):m,Infinity);if(valid&&time<sp)G.alert?.(isBest?'FASTEST\nLAP':'BEST\nLAP',isBest?'#a63ff0':'#3fdc6a',isBest?'#fff':'#10231a',2600)}
    U.show('lap',{lap:laps.length,time,valid,isBest,best:isBest?time:prev,delta:prev==null?null:time-prev,
      sectors:sectors.map((x,i)=>({time:x,state:!sb||x<sb[i]-1e-6?'best':ref&&x<ref[i]?'faster':'slower'}))});
  },
  // should the 3D picture be drawn this frame? Always while driving. Behind the menus it rests (one in ten);
  // on the pause screen the last frame stays, redrawn only after a change of size or setting
  draw(mode){
    if(mode!==drawMode){drawMode=mode;drawn=0}
    if(!booting&&mode==='menu'&&!window.RAWCAM?.open&&stageFor()){const r=titlePicture();if(r!==null)return r}
    else if(leg==='tour'||te)tourOff();
    if(mode==='run'||booting||window.RAWCAM?.open||U.screen==='replay')return true;
    if(mode==='menu')return drawn++%10===0;
    return drawn++<3;
  }
};
// round the lap at TeamSport: how loud the hall's music is, how much of its top comes through, and how shut in the kart is (0 the open hall, 1 the low part under the upstairs)
function along(T,i){let k=1;while(k<T.length-1&&i>T[k][0])k++;const[a,x]=T[k-1],[b,y]=T[k],u=clampN((i-a)/(b-a),0,1);return x+(y-x)*u*u*(3-2*u)}
const HALLS={bm:{near:[110,130],far:[570,605],at:[-45,-15,15,45],
LOUD:[[0,1],[130,1],[215,.86],[308,.62],[328,.54],[346,.30],[365,.23],[498,.23],[514,.28],[545,.54],[605,1],[800,1]],TONE:[[0,1160],[130,1160],[215,980],[308,780],[328,700],[350,470],[498,470],[540,720],[605,1160],[800,1160]],ROOM:[[0,0],[140,0],[172,1],[318,1],[352,.62],[372,.72],[500,.72],[522,.30],[562,0],[800,0]]},
// Warrington: loud all through the big hall, dull and low under the deck, up a little on top of it but still well down, and back from the foot of the down ramp (Ben, 28 December)
wh:{near:[245,285],far:[612,655],at:[-90,-20,45,105,180],
LOUD:[[0,1],[235,1],[262,.84],[288,.52],[312,.26],[405,.23],[430,.30],[456,.40],[600,.42],[622,.60],[655,.90],[677,1],[800,1]],TONE:[[0,1160],[235,1160],[262,960],[290,680],[312,440],[410,440],[432,560],[456,700],[600,720],[630,920],[665,1160],[800,1160]],ROOM:[[0,0],[270,0],[300,1],[416,1],[440,.45],[460,.18],[600,.18],[640,0],[800,0]]}};
// the touch controls go straight into the game's pedals, read at every physics step
U.on('input',v=>{if(!G)return;G.pad.steer=v.steer;G.pad.brake=v.brake;G.pad.go=v.throttle});

const style=document.createElement('style');style.textContent=(/[?&]dials\b/.test(location.search)?'':'#hcd{display:none!important}')+
`#count{top:16%!important;display:flex;align-items:center;gap:clamp(8px,1.4cqw,16px);min-width:0;padding:10px 14px!important;background:rgba(10,12,15,.8)!important;font:800 clamp(30px,5cqw,56px)/1 "Oxanium","Barlow Semi Condensed",sans-serif!important}
#count i{width:clamp(22px,4cqw,44px);aspect-ratio:1;border-radius:50%;background:#2a1213;box-shadow:inset 0 0 0 2px rgba(0,0,0,.6)}
#count[data-n="1"] i:nth-child(-n+1),#count[data-n="2"] i:nth-child(-n+2),#count[data-n="3"] i{background:#ff3327;box-shadow:0 0 18px rgba(255,51,39,.75)}
#count[data-n="4"] i{background:#2fe07a;box-shadow:0 0 20px rgba(47,224,122,.8)}
#count span{min-width:1.5em;text-align:center}
#boot{background:#060809!important;overflow:hidden;justify-content:flex-end!important;align-items:flex-start!important;text-align:left!important;gap:clamp(5px,1.4cqh,12px)!important;padding:0 max(20px,3.2cqw) max(10px,3cqh)!important}#boot #bar{order:3;width:100%}#boot #lmsg:empty{display:none}#boot #lmsg{order:2}
#boot>*{position:relative}#bootpix{position:absolute!important;inset:0;overflow:hidden}#bootpix i{position:absolute;inset:0;background:center/cover no-repeat;will-change:transform,opacity}#bootpix::after{content:'';position:absolute;inset:0;background:linear-gradient(0deg,rgba(6,8,10,.86),rgba(6,8,10,.26) 30%,rgba(6,8,10,0) 55%)}
#bootname{margin:0;font:600 clamp(17px,2.4cqw,27px)/1.2 "Oxanium","Barlow Semi Condensed",sans-serif!important}`;document.head.append(style);   // the camera's tuning panel (G, or three fingers) is not for players
const script=document.createElement('script');script.type='module';script.src=FILES[here];script.onerror=fail;document.body.append(script);
})();

// the phone test: ?bench in the address (raw/bench.js)
if(/[?&]bench\b/.test(location.search))import('./bench.js').then(m=>m.bench()).catch(e=>console.error('bench',e));
