// The title screen's slow look round the circuit. The hall is the star: each camera drifts a few metres and never follows anybody.
// The kart going by is the quickest lap on the leaderboard, driven again just as it was recorded.
const lerp=(a,b,k)=>a+(b-a)*k,ease=k=>k*k*(3-2*k);
// a view: the camera goes from one place to another while its eye goes from one point to another. Places are [metre of the lap, metres beyond the edge (+ left, - right, 0 the middle), height over the road]
export const VIEWS={bm:[
  {n:'start',   pass:30, lead:6.2,a:[8,-1.1,1.15],b:[17,-1.0,1.35],from:[52,0,.5],to:[60,0,.6],fov:66},
  {n:'under',   pass:215,lead:6.0,a:[238,1.0,1.0],b:[232,1.0,1.1],from:[196,0,.5],to:[206,0,.4],fov:68},
  {n:'climb',   pass:345,lead:7.0,a:[366,-.9,1.5],b:[360,-.9,1.3],from:[322,0,.7],to:[330,0,.6],fov:66},
  {n:'upstairs',pass:450,lead:6.0,a:[425,-.9,1.1],b:[431,-.9,1.2],from:[470,0,.8],to:[462,0,.7],fov:66},
  {n:'beam',    pass:530,lead:6.0,a:[572,-1.0,1.3],b:[566,-1.0,1.6],from:[535,0,.9],to:[528,0,1.1],fov:62},
  {n:'hall',    pass:606,lead:6.5,a:[548,-1.0,2.0],b:[556,-1.0,1.9],from:[604,0,.2],to:[618,0,.3],fov:72},
  {n:'wall',    pass:680,lead:6.0,a:[640,1.0,1.1],b:[648,1.0,1.3],from:[684,0,.7],to:[692,0,.8],fov:66},
]};
export const LONG=11.5;
export function view(v,{T,gz,THREE}){const N=T.n,V3=THREE.Vector3,j=i=>((Math.round(i)%N)+N)%N,at=([i,o,h])=>{const e=o>0?T.D.l[j(i)]+o:o<0?-T.D.r[j(i)]+o:0,p=T.pos(i,e),m=T.pos(i,0);return new V3(p.x,(gz?gz(m.x,m.y,j(i)):0)+h,-p.y)};
  const A=at(v.a),B=at(v.b),C=at(v.from),D=at(v.to);
  return{kind:'title',n:v.n,step(t,dt,o){const k=Math.min(1.25,t/LONG),q=lerp(k,ease(Math.min(1,k)),.35);o.pos.lerpVectors(A,B,q);o.look.lerpVectors(C,D,q);o.pos.y+=Math.sin(t*.5)*.006;o.fov=v.fov;o.roll=0}}}
// the quickest lap on this track's leaderboard. Only ever read, never written; the lap is kept so that it is there next time without a connection
const PX={cp:'',bm:'bm_',sc:'sc_'};
export async function record(track,N){const key='raw.record.'+track;let L=null;
  const open=r=>{const[,t_,o_,v_,y_]=r.lap,m=t_.length,w=a=>Math.atan2(Math.sin(a),Math.cos(a)),up=(A,k,last,turn)=>Array.from({length:N},(_,i)=>{const a=Math.floor(i/4),f=i/4-a,p=A[a]/k,q=a+1<m?A[a+1]/k:last??A[0]/k;return p+(turn?w(q-p):q-p)*f}),g={T:r.t/1000,t:up(t_,1000,r.t/1000),o:up(o_,100),v:up(v_,10),y:up(y_,100,null,true),n:r.n};
    return m*4>=N-4&&m*4<N+8&&g.T>5&&[g.t,g.o,g.v,g.y].every(a=>a.every(Number.isFinite))?g:null};
  try{const c=await(await fetch(window.DEMO?.board||location.pathname.split('/raw/')[0]+'/clay/data/board.json')).json();
    if(c.project&&c.key){const{Board}=await import('../js/board.js'),list=px=>new Board({get:(k,d)=>d,set(){}},{...c,px});let B,x;
      // Homeland's own quickest lap in this kart first; until there is one, Kart Attack's
      for(const px of track==='bm'?[window.RAW_HONDA?'hh_':'hl_',PX.bm]:[PX[track]]){B=list(px);[x]=await B.top(1).catch(()=>[]);if(x)break}
      if(x){let k=null;try{k=JSON.parse(localStorage.getItem(key))}catch(e){}if(!k||k.k!==x.k||k.t!==x.t){k={k:x.k,n:x.n,t:x.t,lap:await B.lap(x.k)};try{localStorage.setItem(key,JSON.stringify(k))}catch(e){}}L=open(k)}}}catch(e){}
  if(!L)try{L=open(JSON.parse(localStorage.getItem(key)))}catch(e){}
  return L}
