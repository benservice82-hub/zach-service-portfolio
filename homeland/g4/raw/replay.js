// Watching a leaderboard lap: the recording that went up with the time, driven again exactly as it was. Two ways: as it would be on television,
// and from just behind, on the line he took. The kart is the one the lap was set in, whichever one is chosen in Settings. (Ben, 27 December: the top three.)
import {revs} from './honda.js';import {voice} from './voice.js';
const clamp=(x,a,b)=>x<a?a:x>b?b:x,lerp=(a,b,k)=>a+(b-a)*k,W=a=>Math.atan2(Math.sin(a),Math.cos(a));
// the recording is every fourth point of the lap: [version, thousandths, centimetres off the middle, tenths of a metre a second, hundredths of a radian]
export function open(lap,ms,N){const[,t_,o_,v_,y_]=lap,m=t_.length,up=(A,k,last,turn)=>Array.from({length:N},(_,i)=>{const a=Math.floor(i/4),f=i/4-a,p=A[a]/k,q=a+1<m?A[a+1]/k:last??A[0]/k;return p+(turn?W(q-p):q-p)*f}),
  g={T:ms/1000,t:up(t_,1000,ms/1000),o:up(o_,100),v:up(v_,10),y:up(y_,100,null,true)};
  return m*4>=N-4&&m*4<N+8&&g.T>5&&[g.t,g.o,g.v,g.y].every(a=>a.every(Number.isFinite))?g:null}
export function player({U,G,touch}){
  const C=window.CLAY,H=window.CLAY_HC,T=C.T,D=C.D,N=T.n,L=G.lap,
  // Filmed the way indoor championship racing is (Ben's footage of it, 27 December): a few people standing behind the tyres with a camera on a tripod, long shots, hard cuts. He is a long way off
  // when a shot begins and the camera does not move. Only when he is nearly on top of it does the operator swing with him, a beat late, and then follow him away.
  // [until this point of the lap, x, height, z]. The places were found by trying 2,500 spots in the building for how much of the lap each can see with nothing but a pillar in the way
  TV=[[8,12.61,1.65,-8.81],[148,-14.36,1.65,-4.87],[300,-13.93,1.65,8.5],[392,-28.81,4.35,-22.67],[552,-18.49,4.64,9.88],[696,17.45,2.0,.75],[801,12.61,1.65,-8.81]];let R=null,V=null;
  const at=(i,back=0,up=0,o)=>{const s=i-back/T.ds,j=((Math.round(s)%N)+N)%N,p=T.pos(s,T.at(R.g.o,s));return o.set(p.x,(C.gz?C.gz(p.x,p.y,j):0)+up,-p.y)};
  const here=()=>L.idx(L.now(),R.g),stage=document.getElementById('stage');
  const WIDE=54;   // degrees across, before he is close
  const side=()=>{let c=-1,yaw=0,pit=0,vy=0,vp=0,f=WIDE,pan=false;const E=new C.THREE.Vector3(),q=new C.THREE.Vector3(),A={},B={},
      aim=(time,o)=>{at(L.idx(time,R.g),-.35,.42,q);const x=q.x-E.x,z=q.z-E.z,h=Math.hypot(x,z);o.y=Math.atan2(z,x);o.p=Math.atan2(q.y-E.y,h);o.d=Math.hypot(h,q.y-E.y);return o};
    return{kind:'tv',step(t,dt,o){const s=here(),now=L.now();let k=TV.findIndex(x=>s<x[0]);if(k<0)k=TV.length-1;E.set(TV[k][1],TV[k][2],TV[k][3]);aim(now,A);
      if(c<0||k!==c&&TV[k][1]!==TV[c][1]){   // a cut: the frame is set so that he comes into it from the side he is on and has room to run
        H.cut=true;pan=false;vy=vp=0;f=WIDE;let m=0,n=0;for(let u=0;u<1.7;u+=.1){m+=W(aim(now+u,B).y-A.y);n++}const far=.27*WIDE/57.3;yaw=A.y+clamp(m/n,-far,far);pit=A.p-.045}
      c=k;const hf=f/57.3,vf=2*Math.atan(Math.tan(hf/2)/Math.max(1,stage.clientWidth/stage.clientHeight)),e=W(A.y-yaw),ep=A.p-pit;aim(now+.05,B);const wy=W(B.y-A.y)/.05,wp=(B.p-A.p)/.05;
      if(!pan&&(Math.abs(e)>.25*hf&&e*wy>0||Math.abs(ep)>.30*vf))pan=true;
      if(pan){   // late to start, quick to catch up, never dead centre
        const w=Math.abs(e)>.30*hf?11:6.2,n=Math.max(1,Math.ceil(dt/.008)),h=dt/n;for(let i=0;i<n;i++){vy+=(w*w*W(A.y-yaw)+1.6*w*(wy*.93-vy))*h;yaw+=vy*h;vp+=(49*(A.p-pit)+11*(wp*.9-vp))*h;pit+=vp*h}
        const r=W(A.y-yaw),lim=.37*hf;if(Math.abs(r)>lim)yaw=A.y-Math.sign(r)*lim;   // but never loses him altogether
        const want=clamp(2*Math.atan(2.7/A.d)*57.3,23,WIDE);f+=clamp(want-f,-13*dt,20*dt)}   // and the lens creeps in as he goes away
      const j=pan?.0022:.0007,a=yaw+(Math.sin(t*2.1+k)+.5*Math.sin(t*5.3+2*k))*j,b=pit+(Math.sin(t*1.7+3*k)+.5*Math.sin(t*4.4+k))*j*.8;
      o.pos.copy(E);o.look.set(E.x+Math.cos(a)*Math.cos(b),E.y+Math.sin(b),E.z+Math.sin(a)*Math.cos(b));o.fov=f;o.roll=0}}};
  // behind: the camera runs on the line he took, so it never goes through a wall
  const behind=()=>{const p=new C.THREE.Vector3(),q=new C.THREE.Vector3();let one=true;return{kind:'tv',step(t,dt,o){const s=here();at(s,2.7,1.22,p);at(s,-2.6,.35,q);if(one){o.pos.copy(p);o.look.copy(q);one=false;H.cut=true}
      o.pos.lerp(p,1-Math.exp(-dt*14));o.look.lerp(q,1-Math.exp(-dt*9));o.fov=74;o.roll=0}}};
  const CAM={side,behind};
  function cam(k){if(!R)return;R.cam=k;H.shot=CAM[k]();H.cut=true;U.replay({cam:k})}
  async function start({kart,place,name,ms,lap,cam:k='side',of=1,rows=[]}){
    const g=open(lap,ms,N);if(!g)throw Error('recording');await H.show(true,kart);
    const first=!R,was=R?.was??{lap:L.get(),scale:H.scale,ML:G.snd.ML};R={g,kart,was,thr:1};L.set(g);L.seek(k==='side'?g.t[TV[TV.length-2][0]]-g.T:-1.4);   // the first shot is a whole one
    if(first){H.scale=Math.max(H.scale,touch?.70:.9);H.fit?.()}
    G.snd.start();G.snd.ML=kart==='hire'?.7:0;const own=!!window.RAW_HONDA;if(kart==='honda'&&!own&&!V){V=voice(G.snd,{track:'bm'});G.snd.voiced=false}
    U.replay({place,name,time:ms/1000,of,kart,rows});cam(k)}
  function step(dt){if(!R)return;const s=here(),v=T.at(R.g.v,s),a=(T.at(R.g.v,s+5)-T.at(R.g.v,s-3))/(8*T.ds)*v;R.thr=lerp(R.thr,a>-.5?1:0,1-Math.exp(-dt*10));
    L.play={v,thr:R.thr,kart:R.kart};if(V)V.set(revs(v/C.K.P.circ*60*C.K.P.gear,R.thr,0),R.thr,0,v,.03,R.kart==='honda',{kerb:0,slide:0,wall:0,ob:false});
    const t=L.now();U.replay({clock:t<0?0:t%R.g.T,mph:v*2.237})}
  function stop(){if(!R)return;const w=R.was;V?.set(1900,0,0,0,0,false,{});R=null;L.play=null;L.set(w.lap);H.shot=null;H.show(false);H.scale=w.scale;H.fit?.();H.cut=true;G.snd.ML=w.ML}
  return{start,step,stop,cam,get on(){return!!R}}}
