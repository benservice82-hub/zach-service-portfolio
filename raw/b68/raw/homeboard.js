// The leaderboard of KARTEL: Homeland. The same idea as Kart Attack's: your best clean lap goes up by itself under the name you drive as, one name has
// one place, a quicker lap replaces it, and the lap's recording goes up with it so that anyone can check it. It keeps lists of its own (hl_ for the hire
// kart, hh_ for Zach's Honda), so Kart Attack's times are never touched. The database's rules (board/homeland.rules) enforce all of it, not this file.
import {Board,badName,cleanName} from '../js/board.js';
const PX={hire:'hl_',honda:'hh_'};
const store={get:(k,d)=>{try{const v=localStorage.getItem('raw.'+k);return v==null?d:JSON.parse(v)}catch(e){return d}},set:(k,v)=>{try{localStorage.setItem('raw.'+k,JSON.stringify(v))}catch(e){}}};
export async function homeBoard({U,G,kart=()=>'hire',cfg,touch=false}){
  if(!cfg&&!window.DEMO?.board&&!location.pathname.includes('/raw/'))throw Error('no board beside this copy');
  const c=cfg||await(await fetch(window.DEMO?.board||location.pathname.split('/raw/')[0]+'/clay/data/board.json')).json();if(!c.project||!c.key)throw Error('no board');
  const made={};let sending=null,asked='',view=kart(),seen=0;
  const board=k=>{const b=made[k]??=new Board(store,{...c,px:PX[k]});if(b.nick_!==G.board.nick){b.nick_=G.board.nick;b.who(b.nick_)}return b};
  const off=e=>e.status===403||/40[13]/.test(e.message)?'The leaderboard isn’t switched on yet.':'No connection to the leaderboard. Your time is kept and goes up later.';
  const show=(o)=>U.board({kart:view,karts:true,name:G.board.nick,...o});
  // the list, and where this driver is on it
  let drawn='',list=[];
  async function look(k=view,quiet){view=k;const n=++seen,b=board(k),mine=G.board.best(k);if(!quiet){drawn='';show({state:'loading',best:mine?.t??null})}
    try{const r=G.board.nick?await b.load():{top:await b.top(),all:await b.count(),pos:null};if(n!==seen)return;
      list=r.top.filter(x=>!badName(x.n)).slice(0,10);
      const now=JSON.stringify([k,r.top,r.all,r.pos]);if(quiet&&now===drawn)return;drawn=now;
      show({state:'ready',rows:r.top.filter(x=>!badName(x.n)).slice(0,10).map(x=>({n:x.n,t:x.t,me:!!b.key&&x.k===b.key})),all:r.all,pos:r.pos,mine:b.ent?.t??null,own:b.own,best:mine?.t??null,msg:''})}
    catch(e){if(n===seen&&!quiet)show({state:'off',rows:[],msg:off(e),best:mine?.t??null})}}
  // the best clean lap goes up by itself: when it is set, and whenever the board is opened if it isn't there yet
  function post(again){const k=kart(),L=G.board.best(k),nick=G.board.nick;if(!L||!nick||sending)return sending;const b=board(k),m=b.me||{},q=k+b.key+L.t;
    if((m.off&&L.t>=m.off)||m.bad===L.t||(q===asked&&!again))return null;asked=q;
    return sending=(async()=>{const e=await b.entry();if(e&&L.t>=e.t)return false;
      await b.send(nick,m.i||'',L.t,L.lap,L.s);const r=await b.load().catch(()=>null);if(r?.pos)U.boardNote(r.pos,Math.max(r.all,r.pos));if(U.screen==='board')look(view);return true})()
      .catch(e=>{asked='';return false}).finally(()=>{sending=null;const M=G.board.best(k);if(M&&M.t<L.t)post()})}   // and a quicker lap set while that one was on its way follows it
  U.on('screen',({name})=>{if(name==='board'){if(on<0)view=kart();on=-1;look(view);post(true)}else if(name==='results')post(true)});
  U.on('board',({kart:k})=>look(k));
  U.on('boardname',({name})=>{const n=cleanName(name),bad=badName(n);if(bad){show({msg:bad,bad:true});return}G.board.setNick(n);asked='';show({msg:'Saved.'});Promise.resolve(post(true)).then(()=>look(view))});
  // the top three can be watched. The recording is fetched the first time and kept while the game is open
  let P=null,on=-1,busy=false,cam='side';const laps={};
  U.on('watch',async({i,next})=>{if(busy)return;const n=Math.min(3,list.length);if(next)i=(on+1)%n;const x=list[i],k=view;if(!x)return;busy=true;G.snd.start();if(!next)show({fetching:i});
    try{if(!P){const m=await import('./replay.js');P=m.player({U,G,touch})}const b=board(k),q=k+x.k+x.t;let rec=laps[q];if(!rec){rec=await b.lap(x.k);laps[q]=rec}
      if(U.screen!=='board'&&U.screen!=='replay')return;await P.start({kart:k,place:i+1,name:x.n,ms:x.t,lap:rec,cam,of:n,rows:list.slice(0,6).map(r=>({n:r.n,t:r.t}))});on=i;show({fetching:null,msg:''});if(U.screen!=='replay')U.show('replay')}
    catch(e){console.warn('replay',e);P?.stop();if(U.screen==='replay')U.show('board');show({fetching:null,msg:e.message==='recording'?'That lap’s recording can’t be played.':'Couldn’t fetch that lap. Check your connection.',bad:true})}finally{busy=false}});
  U.on('replaycam',({cam:c})=>{cam=c;P?.cam(c)});
  U.on('screen',({name})=>{if(name!=='replay')P?.stop()});
  // while the list is open it keeps itself up to date: somebody else's new time is there within seconds
  setInterval(()=>{if(U.screen==='board'&&!document.hidden&&!sending&&document.activeElement?.id!=='b-name')look(view,true)},10000);
  return{post,look,step(dt){P?.step(dt)}};
}
