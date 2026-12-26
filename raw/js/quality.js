// Graphics levels, and the Auto setting that picks one from how fast frames really arrive.
// Medium is what a phone draws by default and High what a computer does, so Auto starts there and nobody's picture changes until it has to.
export const LEVELS=['low','med','high','ultra'];
const WEEK=6048e5;
// the old settings were 'full' and 'smooth'
export const gfxPref=v=>v==='smooth'?'low':v==='auto'||LEVELS.includes(v)?v:'auto';

export class Quality{
  constructor(store,touch,pref){this.store=store;this.touch=touch;this.pend=null;this.choose(pref)}
  get name(){return LEVELS[this.level]}
  get auto(){return this.pref==='auto'}
  // picked in the menu, or read at the start
  choose(pref){this.pref=pref;this.pend=this.trial=null;this.settled=false;this.good=0;const base=this.touch?1:2;
    if(!this.auto){this.level=LEVELS.indexOf(pref);this.top=this.level;return}
    const s=this.store.get('gfxAuto',null),ok=v=>Number.isInteger(v)&&v>=0&&v<=2;this.level=ok(s?.l)?s.l:base;
    // a level that once proved too slow is left alone for a week
    this.top=ok(s?.top)&&Date.now()-s.at<WEEK?Math.max(s.top,this.level):2;this.at=s?.at}
  save(){this.store.set('gfxAuto',{l:this.level,top:this.top,at:this.at||0})}
  // one reading of real frames a second, taken while driving. Changes are only asked for here: take() makes them, when it is safe
  measure(f){if(!this.auto||this.settled||this.pend!=null)return;const t=this.trial,l=this.level;
    if(t){this.trial=null;
      if(t.down){ // if drawing less made no difference, something else sets the pace (Low Power Mode holds a phone to 30), so go back and stay
        if(f<t.f*1.1){this.pend=t.from;this.settled=true;this.top=t.top;return}this.at=Date.now();this.save();if(f>=50)return}
      else if(f<50){this.pend=t.from;this.top=t.from;this.at=Date.now();return}
      else{this.save();return}}
    if(f<50){this.good=0;if(l>0){this.trial={from:l,f,down:true,top:this.top};this.top=l-1;this.pend=l-1}}
    // a screen never shows more than its own rate, so headroom can only be found by trying: several smooth readings in a row, then one step up
    else if(f>=57&&l<this.top){if(++this.good>=5){this.good=0;this.trial={from:l,f,down:false};this.pend=l+1}}
    else this.good=0}
  take(){const p=this.pend;if(p==null)return false;this.pend=null;this.level=p;if(!this.trial)this.save();return true}
  // everything that differs between the levels
  preset(dpr){const n=this.level,t=this.touch;
    if(n===0)return{low:true,pr:Math.min(dpr,1),msaa:0,shadow:0,ext:18,reach:.5,extras:false,cast:false};
    if(n===1)return{low:false,pr:Math.min(dpr,1.6),msaa:2,shadow:1024,ext:18,reach:1,extras:true,cast:false};
    if(n===2)return{low:false,pr:Math.min(dpr,2),msaa:4,shadow:4096,ext:36,reach:1.4,extras:true,cast:true};
    return{low:false,pr:t?Math.min(dpr,2.25):Math.min(Math.max(dpr,1.5),2.5),msaa:t?4:8,shadow:4096,ext:28,reach:1.6,extras:true,cast:true}}
}
