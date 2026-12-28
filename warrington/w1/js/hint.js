// The first-go hint: once on a device, labels on the controls (or the keys, drawn) for five seconds or until one is touched.
// Words on a touch screen are drawn by CSS from data-t, so the iPhone's magnifying glass has nothing to pick up.
const $=i=>document.getElementById(i);
const KEYS=/^(arrow(up|down|left|right)|[wasd ])$/;
export function firstGo(store){
  const el=$('hint');let left=0,tips=[];
  const off=()=>{left=0;el.hidden=true};
  addEventListener('pointerdown',e=>{if(left&&e.pointerType!=='mouse'&&e.target.id==='c')off()},true);
  addEventListener('keydown',e=>{if(left&&KEYS.test(e.key.toLowerCase()))off()},true);
  // each label follows its control; with none to follow it has a place of its own
  const place=()=>{const H=el.parentNode.clientHeight,W=el.parentNode.clientWidth;for(const[t,id,where]of tips){const p=id&&$(id);
    if(where==='in'){t.style.left=p.offsetLeft+p.offsetWidth/2+'px';t.style.top=p.offsetTop+10+'px';t.style.maxWidth=p.offsetWidth-4+'px'}
    else if(where==='over'){t.style.left=p.offsetLeft+p.offsetWidth/2+'px';t.style.bottom=H-p.offsetTop+12+'px'}
    else{t.style.left=W*where[0]+'px';t.style.top=H*where[1]+'px'}}};
  return{
    show(touch,tilt,auto){
      if(window.CLAY_QUICK&&!window.CLAY_HINT||store.get('hint',false))return;store.set('hint',true);left=5;tips=[];el.replaceChildren();el.hidden=false;
      if(!touch){const k=(t,c='')=>`<kbd class="${c}">${t}</kbd>`,g=(keys,t)=>`<div>${keys}<span>${t}</span></div>`;
        el.innerHTML=`<div class="keys">${g(`<div class="cl">${['↑','←','↓','→'].map(x=>k(x)).join('')}</div>`,'Drive')}${g(`<div class="cl">${[...'WASD'].map(x=>k(x)).join('')}</div>`,'or these')}${g(k('Space','wide'),'Lock the rear')}${g(k('R'),'Restart')}${g(k('C'),'View')}${g(k('P'),'Pause')}</div>`;return}
      const add=(text,id,where)=>{const t=document.createElement('div');t.className='tip';t.dataset.t=text;el.append(t);tips.push([t,id,where])};
      if(tilt)add('Tilt to steer',null,[.5,.74]);else add('Slide to steer','steer','over');
      add('Slide up to brake harder','brake','in');
      if(auto)add('Throttle is automatic',null,[.5,tilt?.86:.56]);else add('Hold to go','go','in');
      place()},
    step(dt){if(left>0){if((left-=dt)<=0)off();else place()}}
  };
}
