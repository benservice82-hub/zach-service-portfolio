// The one-track demo's front door (window.DEMO, made by publish_demo.py): black until the opening scene is really on the screen, then up it comes. On the first visit
// it asks who is driving, once the scene has had its moment.
import {badName,cleanName} from '../js/board.js';
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches,wait=ms=>new Promise(r=>setTimeout(r,ms));
export async function open({U,G,boot,root,seen,post}){
  later(root);
  // on the first visit the scene has the screen to itself: the menu comes with the name
  const first=!G.board.nick,hide=document.createElement('style');hide.textContent='#raw-ui[data-screen=title] .menu.list,#raw-ui[data-screen=title] .lastout{display:none!important}';if(first)document.head.append(hide);
  const t0=performance.now();while(!seen()&&performance.now()-t0<9000)await wait(60);
  await wait(250);   // the first frame or two of a scene can still be settling
  boot.style.transition=calm?'none':'opacity 1.5s ease';boot.style.opacity=0;boot.style.pointerEvents='none';root.inert=false;
  setTimeout(()=>{boot.hidden=true;boot.style.transition='none';boot.style.opacity='';boot.style.pointerEvents=''},calm?0:1600);
  if(!first){root.querySelector('[data-screen="title"] .primary')?.focus({preventScroll:true});return}
  await new Promise(done=>{let on=false;const go=e=>{if(on)return;on=true;clearTimeout(t);root.removeEventListener('click',tap,true);done(!!e)},tap=e=>{e.stopPropagation();e.preventDefault();go(e)},t=setTimeout(go,calm?600:3600);root.addEventListener('click',tap,true)});
  const n=await ask(root);G.board.setNick(n);hide.remove();post();root.querySelector('[data-screen="title"] .primary')?.focus({preventScroll:true});
}
// always landscape, like the game: it lives on the game's own stage, which is turned when the phone is held upright. The phone's keyboard would come up the other way round, so on a
// touch screen the keys are the game's own. With a real keyboard you just type
const KEYS=['1234567890','QWERTYUIOP','ASDFGHJKL','ZXCVBNM'];
function ask(root,was=''){return new Promise(done=>{
  const touch=matchMedia('(pointer:coarse)').matches,st=document.createElement('style'),F='"Barlow Semi Condensed","Arial Narrow",sans-serif';
  st.textContent=`#dname{--sl:max(20px,env(safe-area-inset-left,0px));--sr:max(20px,env(safe-area-inset-right,0px));--st:max(10px,env(safe-area-inset-top,0px));--sb:max(8px,env(safe-area-inset-bottom,0px));position:absolute;inset:0;z-index:18;box-sizing:border-box;padding:var(--st) var(--sr) var(--sb) var(--sl);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:clamp(6px,2.2cqh,16px);background:rgba(6,8,10,.80);color:#e9eae5;font-family:${F};opacity:0;transition:opacity .45s ease;touch-action:manipulation}
.r90 #dname{--sl:max(20px,env(safe-area-inset-top,0px));--sr:max(20px,env(safe-area-inset-bottom,0px));--st:max(10px,env(safe-area-inset-right,0px));--sb:max(8px,env(safe-area-inset-left,0px))}.r270 #dname{--sl:max(20px,env(safe-area-inset-bottom,0px));--sr:max(20px,env(safe-area-inset-top,0px));--st:max(10px,env(safe-area-inset-left,0px));--sb:max(8px,env(safe-area-inset-right,0px))}
#dname.on{opacity:1}#dname form{width:min(640px,100%);display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;column-gap:16px}#dname h2{margin:0;font:700 clamp(20px,6.4cqh,38px)/1.1 "Oxanium",${F};white-space:nowrap}#dname p{margin:0;font-size:clamp(14px,3.9cqh,18px);line-height:1.3;color:#b9bebf;grid-column:1/-1;padding-top:clamp(4px,1.4cqh,10px)}#dname p.bad{color:#ffb14a}
#dname input,#dname .f{box-sizing:border-box;width:100%;height:clamp(40px,12.6cqh,56px);padding:0 12px;border:0;border-bottom:2px solid #e9eae5;border-radius:0;background:rgba(255,255,255,.1);color:#fff;font:600 clamp(19px,5.6cqh,24px)/1 ${F};-webkit-user-select:text;user-select:text}#dname .f{display:flex;align-items:center;white-space:pre;overflow:hidden}#dname .f::after{content:"";flex:none;width:2px;height:55%;margin-left:2px;background:#fff;animation:dn-c 1.1s steps(1) infinite}@keyframes dn-c{50%{opacity:0}}
#dname button{border:0;border-radius:0;color:#e9eae5;background:rgba(255,255,255,.14);font:600 clamp(17px,5.4cqh,24px)/1 ${F};cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}#dname .go{height:clamp(40px,12.6cqh,56px);padding:0 26px;background:#e9eae5;color:#14171a;font-weight:700}#dname button:focus-visible,#dname input:focus-visible{outline:3px solid #6fd0ff;outline-offset:2px}
#dname .k{width:min(760px,100%);display:grid;gap:clamp(4px,1.3cqh,8px)}#dname .k div{display:flex;justify-content:center;gap:clamp(4px,.7cqw,8px)}#dname .k button{flex:0 1 9.3%;min-width:0;height:clamp(36px,12cqh,58px);padding:0}#dname .k .sp{flex:0 1 48%;font-size:clamp(14px,4cqh,18px);color:#b9bebf}#dname .k .w{flex:0 1 14%;font-size:clamp(14px,4.2cqh,19px)}#dname .k button:active{background:#e9eae5;color:#14171a}@media (prefers-reduced-motion:reduce){#dname{transition:none}#dname .f::after{animation:none}}`;
  const d=document.createElement('div');d.id='dname';d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');d.setAttribute('aria-labelledby','dn-h');const HINT='Your name goes on the leaderboard. A nickname is fine.';
  d.innerHTML=`<form novalidate autocomplete="off"><h2 id="dn-h">Who’s driving?</h2>${touch?'<div class="f" id="dn-i" role="status" aria-label="Your name so far"></div>':'<input id="dn-i" type="text" maxlength="16" aria-labelledby="dn-h" aria-describedby="dn-m" autocomplete="off" autocorrect="off" autocapitalize="words" spellcheck="false">'}<button class="go" type="submit">Go</button><p id="dn-m" role="status">${HINT}</p></form>`+
    (touch?'<div class="k">'+KEYS.map((r,n)=>`<div>${n===3?'<button type="button" class="w" data-k="-" aria-label="Dash">-</button>':''}${[...r].map(c=>`<button type="button" data-k="${c}">${c}</button>`).join('')}${n===3?'<button type="button" class="w" data-k="del" aria-label="Delete">Delete</button>':''}</div>`).join('')+'<div><button type="button" class="sp" data-k=" ">Space</button></div></div>':'');
  document.head.append(st);document.getElementById('stage').append(d);root.inert=true;requestAnimationFrame(()=>d.classList.add('on'));
  const i=d.querySelector('#dn-i'),m=d.querySelector('#dn-m');let v=was;const calmNote=()=>{m.textContent=HINT;m.classList.remove('bad')};
  // the first letter of each part is a capital, the rest are not
  const put=()=>{if(touch)i.textContent=v},press=k=>{calmNote();if(k==='del')v=v.slice(0,-1);else if(v.length<16&&(k!==' '||v&&!v.endsWith(' ')))v+=!v||/[ -]$/.test(v)?k:k.toLowerCase();put()};
  if(touch){put();d.addEventListener('click',e=>{const b=e.target.closest('[data-k]');if(b)press(b.dataset.k)})}else{i.value=was;i.addEventListener('input',calmNote);setTimeout(()=>i.focus(),60);d.addEventListener('click',e=>{if(e.target===d)i.focus()})}
  // its keys and touches are for typing, not for driving
  for(const k of['keydown','keyup','keypress','touchstart','touchmove','touchend','pointerdown','pointermove'])d.addEventListener(k,e=>e.stopPropagation());
  d.querySelector('form').addEventListener('submit',e=>{e.preventDefault();U_unlock();const n=cleanName(touch?v:i.value),bad=n?badName(n).replace('the nickname','your name').replace('nickname','name'):'Type a name first.';if(bad){m.textContent=bad;m.classList.add('bad');if(!touch)i.focus();return}
    if(!touch)i.blur();root.inert=false;d.classList.remove('on');setTimeout(()=>{d.remove();st.remove()},480);done(n)})})}
// changing it later, on the leaderboard, is the same box and the same keys
function later(root){if(!matchMedia('(pointer:coarse)').matches)return;const i=root.querySelector('#b-name');if(!i)return;i.readOnly=true;i.inputMode='none';i.addEventListener('click',async()=>{i.blur();const n=await ask(root,i.value);i.value=n;i.form.requestSubmit()})}
const U_unlock=()=>{try{window.RawUI.music.unlock()}catch(e){}};
