// Watching a leaderboard lap: the recording that went up with the time, driven again exactly as it was. Two cameras: from the side of the circuit, one after another like television,
// and from just behind, on the line he took. The kart is the one the lap was set in, whichever one is chosen in Settings. (Ben, 27 December: the top three.)
import {revs} from './honda.js';import {voice} from './voice.js';
const clamp=(x,a,b)=>x<a?a:x>b?b:x,lerp=(a,b,k)=>a+(b-a)*k,W=a=>Math.atan2(Math.sin(a),Math.cos(a));
// the recording is every fourth point of the lap: [version, thousandths, centimetres off the middle, tenths of a metre a second, hundredths of a radian]
export function open(lap,ms,N){const[,t_,o_,v_,y_]=lap,m=t_.length,up=(A,k,last,turn)=>Array.from({length:N},(_,i)=>{const a=Math.floor(i/4),f=i/4-a,p=A[a]/k,q=a+1<m?A[a+1]/k:last??A[0]/k;return p+(turn?W(q-p):q-p)*f}),
  g={T:ms/1000,t:up(t_,1000,ms/1000),o:up(o_,100),v:up(v_,10),y:up(y_,100,null,true)};
  return m*4>=N-4&&m*4<N+8&&g.T>5&&[g.t,g.o,g.v,g.y].every(a=>a.every(Number.isFinite))?g:null}
export function player({U,G,touch}){
  const C=window.CLAY,H=window.CLAY_HC,T=C.T,D=C.D,N=T.n,L=G.lap,
  // [until this metre of the lap, stands at, side, metres back from the edge, height, how wide]: the game's own places, with the cuts moved to where a post, a pillar or the tyres would have been in the way
  TV=[[14,772,1,.5,1.7,2.0],[51,29,1,.5,1.35,1.9],[120,87,1,.6,1.5,2.0],[186,159,1,.6,1.5,1.9],[242,214,1,.5,1.25,1.8],[300,272,1,.5,1.3,1.9],[362,354,1,.5,1.7,2.0],[416,394,-1,.5,2.35,2.0],[481,458,1,.5,1.1,1.9],[573,545,-1,.5,1.6,2.0],[622,601,1,.5,1.3,1.8],[661,641,-1,.5,1.2,1.8],[736,704,1,.5,1.5,1.9],[801,772,1,.5,1.7,2.0]];let R=null,V=null;
  const at=(i,back=0,up=0,o)=>{const s=i-back/T.ds,j=((Math.round(s)%N)+N)%N,p=T.pos(s,T.at(R.g.o,s));return o.set(p.x,(C.gz?C.gz(p.x,p.y,j):0)+up,-p.y)};
  const here=()=>L.idx(L.now(),R.g);
  // the side of the circuit: the places, heights and widths the game already had for it. A cut each time he comes into the next one's view
  const side=()=>{let c=-1,f=0;const q=new C.THREE.Vector3();return{kind:'title',step(t,dt,o){const s=here();let k=TV.findIndex(x=>s<x[0]);if(k<0)k=0;const[,a,sd,off,h,w]=TV[k];if(k===0)k=TV.length-1;const e=(sd>0?T.at(D.l,a):T.at(D.r,a))+off,p=T.pos(a,sd*e),cut=k!==c;c=k;
      o.pos.set(p.x,T.at(D.z,a)+h,-p.y);at(s,-.35,.36,q);if(cut){o.look.copy(q);H.cut=true}else o.look.lerp(q,1-Math.exp(-dt*9));
      const d=o.pos.distanceTo(o.look),z=clamp(2*Math.atan(w*1.25/Math.max(d,2.2))*57.3,16,72);f=cut?z:lerp(f,z,1-Math.exp(-dt*5));o.fov=f;o.roll=0}}};
  // behind: the camera runs on the line he took, so it never goes through a wall
  const behind=()=>{const p=new C.THREE.Vector3(),q=new C.THREE.Vector3();let one=true;return{kind:'title',step(t,dt,o){const s=here();at(s,2.7,1.22,p);at(s,-2.6,.35,q);if(one){o.pos.copy(p);o.look.copy(q);one=false;H.cut=true}
      o.pos.lerp(p,1-Math.exp(-dt*14));o.look.lerp(q,1-Math.exp(-dt*9));o.fov=74;o.roll=0}}};
  const CAM={side,behind};
  function cam(k){if(!R)return;R.cam=k;H.shot=CAM[k]();H.cut=true;U.replay({cam:k})}
  async function start({kart,place,name,ms,lap,cam:k='side',of=1}){
    const g=open(lap,ms,N);if(!g)throw Error('recording');await H.show(true,kart);
    const first=!R,was=R?.was??{lap:L.get(),scale:H.scale,ML:G.snd.ML};R={g,kart,was,thr:1};L.set(g);L.seek(-1.4);
    if(first){H.scale=Math.max(H.scale,touch?.70:.9);H.fit?.()}
    G.snd.start();G.snd.ML=kart==='hire'?.7:0;const own=!!window.RAW_HONDA;if(kart==='honda'&&!own&&!V){V=voice(G.snd,{track:'bm'});G.snd.voiced=false}
    U.replay({place,name,time:ms/1000,of});cam(k)}
  function step(dt){if(!R)return;const s=here(),v=T.at(R.g.v,s),a=(T.at(R.g.v,s+5)-T.at(R.g.v,s-3))/(8*T.ds)*v;R.thr=lerp(R.thr,a>-.5?1:0,1-Math.exp(-dt*10));
    L.play={v,thr:R.thr,kart:R.kart};if(V)V.set(revs(v/C.K.P.circ*60*C.K.P.gear,R.thr,0),R.thr,0,v,.03,R.kart==='honda',{kerb:0,slide:0,wall:0,ob:false});
    const t=L.now();U.replay({clock:t<0?0:t%R.g.T,mph:v*2.237})}
  function stop(){if(!R)return;const w=R.was;V?.set(1900,0,0,0,0,false,{});R=null;L.play=null;L.set(w.lap);H.shot=null;H.show(false);H.scale=w.scale;H.fit?.();H.cut=true;G.snd.ML=w.ML}
  return{start,step,stop,cam,get on(){return!!R}}}
