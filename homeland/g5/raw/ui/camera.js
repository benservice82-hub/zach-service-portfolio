// The Camera screen: every part of the helmet camera on a slider, with the game itself running behind as the picture to judge by.
// The picture is drawn small and whole, so the edges and corners can be seen, and can be blown up to full size with a tap.
(()=>{
'use strict';
const TABS=[['Lens',['vig','fringe','centre','soft','tilt','high','view','lens','glare','smudge']],['Motion',['blur','edgeblur','shake','neck','turn','wobble']],['Picture',['ev','auto','punch','sat','warm','grain','gsize','noise','sharp','crush']],['Floor',['polish','relief']]];
const SAY={high:'All the way down sits it just over the steering wheel',tilt:'With the camera low, turn this up to look along the track',centre:'How much of the middle stays perfectly sharp',soft:'How soft it goes by the edge',fringe:'Colours pulling apart towards the edge',vig:'Darker corners',edgeblur:'More blur at the sides than in the middle',auto:'How far the camera brightens dark places',relief:'How rough the floor looks where light catches it'};
const SPOTS=(()=>{try{return JSON.parse(localStorage.getItem('raw.clay.track'))!=='bm'}catch(e){return true}})()?[40,180,300,430,560,640,760].map((s,i)=>['Spot '+(i+1),s]):[['Main straight',12],['Turn 2',66],['Under the deck',222],['Up the ramp',296],['Upper deck',448],['Blue corner',596],['Last bend',690]];
const HERE=(()=>{const g=(k,d)=>{try{return JSON.parse(localStorage.getItem('raw.clay.'+k)??'null')??d}catch(e){return d}},t=g('track','cp');return t==='bm'?'':t==='wh'?'.wh':t==='sc'?(g('time.sc','night')==='day'?'.sc.day':'.sc.night'):'.cp'})();   // each circuit's camera is kept apart: moving one never moves another
const KEY='raw.cam'+HERE,clamp=(x,a,b)=>x<a?a:x>b?b:x;
const store={get(){try{return JSON.parse(localStorage.getItem(KEY))||{}}catch(e){return{}}},set(v){try{localStorage.setItem(KEY,JSON.stringify(v))}catch(e){}}};
let D=null,U=null,G=null,START={},el=null,tab=0,spot=0,live=true,own=false,held=null,open=false,onChange=()=>{};
const $=s=>el.querySelector(s),pct=(k,v=D[k][1])=>Math.round((v-D[k][2])/(D[k][3]-D[k][2])*100);
const zero=k=>D[k][2]<0,show=k=>zero(k)?(v=>(v>0?'+':v<0?'−':'')+Math.abs(v))(Math.round(D[k][1]/(D[k][1]<0?-D[k][2]:D[k][3])*100)):String(pct(k));
const save=()=>{const o={};for(const k in START)if(Math.abs(D[k][1]-START[k])>1e-6)o[k]=+D[k][1].toFixed(4);store.set(o)};
const set=(k,v)=>{D[k][1]=clamp(v,D[k][2],D[k][3]);onChange(k)};
const text=()=>`KARTEL camera, ${{'.cp':'Clay Pigeon','.sc.day':'South Coast by day','.sc.night':'South Coast after dark'}[HERE]||'TeamSport'}, ${window.RAW_BUILD||'test'}\n`+TABS.flatMap(t=>t[1]).map(k=>`${k} ${+D[k][1].toFixed(3)}${Math.abs(D[k][1]-START[k])>1e-6?' *':''}`).join('\n');

function row(k){const p=pct(k),z=zero(k)?-D[k][2]/(D[k][3]-D[k][2])*100:0,s=(START[k]-D[k][2])/(D[k][3]-D[k][2])*100;
  return`<div class="cs" role="slider" tabindex="0" data-c="${k}" aria-label="${D[k][0]}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${p}"><span class="cl">${D[k][0]}</span><b>${show(k)}</b><i class="ct"><u style="left:${Math.min(p,z)}%;width:${Math.abs(p-z)}%"></u><s style="left:${s}%"></s><em style="left:${p}%"></em></i>${SAY[k]?`<small>${SAY[k]}</small>`:''}</div>`}
function drawTabs(){$('.ctabs').innerHTML=TABS.map(([n],i)=>`<button type="button" data-tab="${i}" aria-pressed="${i===tab}">${n}</button>`).join('');$('.clist').innerHTML=TABS[tab][1].map(row).join('');$('.clist').scrollTop=0}
function drawRow(k){const r=$(`[data-c="${k}"]`);if(!r)return;const p=pct(k),z=zero(k)?-D[k][2]/(D[k][3]-D[k][2])*100:0;r.querySelector('b').textContent=show(k);r.setAttribute('aria-valuenow',p);const u=r.querySelector('u'),m=r.querySelector('em');u.style.left=Math.min(p,z)+'%';u.style.width=Math.abs(p-z)+'%';m.style.left=p+'%'}
function drawBar(){$('[data-do=live]').textContent=live?'Freeze':'Drive';$('[data-do=live]').hidden=$('[data-do=spot]').hidden=!own;$('[data-do=spot]').textContent=SPOTS[spot][0]}

const DO={
  live(){live=!live;G.demo.freeze(!live);drawBar()},
  spot(){spot=(spot+1)%SPOTS.length;G.demo.jump(SPOTS[spot][1],!live);drawBar()},
  big(){document.body.classList.add('cambig')},
  reset(){for(const k in START)set(k,START[k]);save();drawTabs();say('Back to the starting settings')},
  copy(){const t=text(),ok=()=>say('Copied. Paste it into the chat'),no=()=>{const b=$('.cbox');b.hidden=false;const a=b.querySelector('textarea');a.value=t;a.focus();a.select()};navigator.clipboard?.writeText?navigator.clipboard.writeText(t).then(ok,no):no()},
  close(){$('.cbox').hidden=true},
  back(){leave();U.show(own?'title':'pause')}
};
let sayT=0;const say=t=>{const e=$('.csay');e.textContent=t;clearTimeout(sayT);sayT=setTimeout(()=>e.textContent='',3500)};
function compare(on){if(on===!!held)return;if(on){held={};for(const k in START){held[k]=D[k][1];set(k,START[k])}}else{for(const k in held)set(k,held[k]);held=null}}

function build(host){
  el=host;el.innerHTML=`<div class="cbar"><button type="button" class="btn" data-do="back">Back</button><button type="button" class="btn" data-do="live">Freeze</button><button type="button" class="btn" data-do="spot"></button><button type="button" class="btn" data-hold>Hold: before</button><button type="button" class="btn" data-do="big">Full size</button><button type="button" class="btn" data-do="reset">Reset</button><button type="button" class="btn primary" data-do="copy">Copy settings</button><p class="csay" role="status"></p></div>
  <div class="cpan"><div class="ctabs"></div><div class="clist"></div></div>
  <button type="button" class="cfull" aria-label="Back to the sliders"><span>Tap to go back to the sliders</span></button>
  <div class="cbox" hidden><p>Select all of this and copy it:</p><textarea readonly></textarea><button type="button" class="btn primary" data-do="close">Done</button></div>`;
  el.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.tab!=null){tab=+b.dataset.tab;drawTabs()}else if(b.classList.contains('cfull'))document.body.classList.remove('cambig');else if(b.dataset.do)DO[b.dataset.do]();});
  // before and after: press and hold
  const h=$('[data-hold]');h.addEventListener('pointerdown',e=>{try{h.setPointerCapture(e.pointerId)}catch(x){}compare(true)});for(const k of['pointerup','pointercancel','lostpointercapture'])h.addEventListener(k,()=>compare(false));
  // drag anywhere along a row: it moves from where it was, so a thumb never makes it jump
  let d=null;const L=$('.clist');
  L.addEventListener('pointerdown',e=>{const r=e.target.closest('.cs');if(!r)return;const k=r.dataset.c,p=G.gp(e);d={id:e.pointerId,k,r,x:p.x,y:p.y,v:D[k][1],w:r.clientWidth,on:e.pointerType==='mouse'};if(d.on)try{r.setPointerCapture(e.pointerId)}catch(x){}});
  L.addEventListener('pointermove',e=>{if(!d||e.pointerId!==d.id)return;const p=G.gp(e),dx=p.x-d.x;if(!d.on){if(Math.abs(dx)<5||Math.abs(p.y-d.y)>Math.abs(dx))return;d.on=true;d.x=p.x;try{d.r.setPointerCapture(e.pointerId)}catch(x){}d.r.classList.add('on');return}
    set(d.k,d.v+(p.x-d.x)/d.w*(D[d.k][3]-D[d.k][2]));drawRow(d.k)});
  const up=e=>{if(!d||e.pointerId!==d.id)return;d.r.classList.remove('on');if(d.on)save();d=null};L.addEventListener('pointerup',up);L.addEventListener('pointercancel',up);
  L.addEventListener('dblclick',e=>{const r=e.target.closest('.cs');if(r){set(r.dataset.c,START[r.dataset.c]);save();drawRow(r.dataset.c)}});
  L.addEventListener('keydown',e=>{const r=e.target.closest('.cs'),s={ArrowLeft:-1,ArrowRight:1}[e.key];if(!r||!s)return;const k=r.dataset.c;set(k,D[k][1]+s*(D[k][3]-D[k][2])*(e.shiftKey?.05:.01));save();drawRow(k);e.preventDefault();e.stopPropagation()});
}
function enter(from){if(open||!G?.demo||!D)return;open=true;own=from!=='pause';live=own;const st=document.body;st.classList.add('camon');st.classList.remove('cambig');
  if(own)G.demo.on(SPOTS[spot][1]);else G.demo.still(true);drawTabs();drawBar();$('.cbox').hidden=true}
function leave(){if(!open)return;compare(false);open=false;document.body.classList.remove('camon','cambig');if(own)G.demo.off();else G.demo.still(false)}

window.RAWCAM={
  // the camera's own list, once it has loaded: note where it starts, then put back what was changed before
  dials(d,cb){D=d;onChange=cb||onChange;START={};
    // a demo starts from somebody's own camera, and Reset goes back to it. The action camera keeps its own look
    const own=window.DEMO?.cam;if(own&&HERE===''){let a='';try{a=JSON.parse(localStorage.getItem('raw.clay.cam'))}catch(e){}if(a!=='action')for(const k in own)if(k in D)D[k][1]=own[k]}
    for(const k in D)START[k]=D[k][1];const s=store.get();for(const k in s)if(k in D&&isFinite(s[k]))D[k][1]=clamp(+s[k],D[k][2],D[k][3])},
  attach(ui,game){U=ui;G=game;const host=document.querySelector('#raw-ui [data-screen="camera"]');if(host&&!el)build(host)},
  enter,leave,get open(){return open},text,spots:SPOTS
};
})();
