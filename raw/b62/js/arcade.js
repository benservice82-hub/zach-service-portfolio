// The arcade kart, for TeamSport only. Clay Pigeon keeps the physics kart in sim.js.
// It has a speed, a direction of travel, and an angle the nose hangs inside that direction. Grip never changes from one lap to the next: no warm-up, no wear.
//  - turn hard and the back hangs out a little by itself, more on the concrete than on the ply
//  - lift off mid-corner and the motor holds the kart back and the tail comes round, more on the concrete
//  - touch the brake while turning and it drops into a drift. Steer in to tighten and hang it out further, steer out to widen, let go to pull straight. Unwind the wheel on the throttle and it drives out of the slide
//  - it cannot spin: the further round it is, the harder it is brought back
//  - hold the brake once stopped and it backs up
// 26 December 2026, from Ben and Zach, who drive the real ones:
//  - the front bites about a tenth more, and the tail is a little loose
//  - full throttle with the wheel still turned spins the rear wheels: the push goes soft, the motor runs ahead, the tail eases out and the axle hops
//  - it never washes out at the front: ask for more turn than there is grip and the kart rotates instead, the back coming round and the speed coming off. Throttle holds the angle, easing it brings the tail back in
//  - two places are very slippery off the racing line (SLICK), and the left after the finish line can be thrown in without the brake (THROW)
//  - brake, or just lift, and the weight goes on to the front tyres: they bite, the back goes light, and the kart swings round about its nose. A light kart does it more and sooner (raw/honda.js)
import {Kart} from './sim.js';
import {usefulLock} from './control.js';
const clamp=(x,a,b)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t,sg=x=>x<0?-1:1;
// [concrete, ply]
export const ARC={grip:[9.2,10.85],nat:[.35,.20],deep:[.64,.46],drift:[12.9,13.3],brake:[9.5,10.8],scrub:[1.2,1.3],top:13.35,push:3.82,back:3.4,tight:2.15,load:[.12,.13],snap:2.2,bite:.09,nose:.42};   // load, snap, bite, nose: what weight going forward does (see step)
export const BITE=1.18;
// [from, to, which side is wide (+1 left, -1 right), grip lost there]: the wide part of the hairpin at the top of the ramp, and of the one by the pit exit
export const SLICK=[[364,414,1,.40],[662,708,-1,.40]],THROW=[772,783,20,32];
const sm=(x,a,b)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
// what the floor is like here: s metre mark, off and line metres left of the middle
export function floorAt(K,s,off,line){let mu=1;for(const[a,b,side,k]of SLICK)if(s>a&&s<b)mu=1-k*sm((off-line)*side,.7,1.9)*sm(s,a,a+8)*(1-sm(s,b-10,b));K.mu_=mu;
  const[a,b,c,d]=THROW;K.toss_=(s>a||s<d)?(s>400?sm(s,a,b):1-sm(s,c,d))*(1-sm(Math.abs(off-line),1.2,2.3)):0}
export class Arcade extends Kart{
  constructor(P){super(P);this.A={...ARC}}
  reset(x,y,yaw,v){super.reset(x,y,yaw,v);Object.assign(this,{S:0,side:1,bd:0,r_:0,pl:0,rev:0,hold:0,charge:0,boost:0,mu:1,mu_:1,toss:0,toss_:0,ws:0,ph:0,thud:0,wt:0})}
  step(dt,inp,surfAt){
    const p=this.P,A=this.A,c=Math.cos(this.yaw),s=Math.sin(this.yaw),a=(1-p.f)*p.L,b=p.f*p.L,X=[a,a,-b,-b],Y=[p.tf/2,-p.tf/2,p.tr/2,-p.tr/2];
    let ply=0;for(let i=0;i<4;i++){const k=surfAt?surfAt(this.x+c*X[i]-s*Y[i],this.y+s*X[i]+c*Y[i]):'floor';this.surf[i]=k;if(k==='ply')ply+=.25}
    this.pl+=(ply-this.pl)*Math.min(1,dt*9);const f=q=>lerp(q[0],q[1],this.pl);
    // pick up where the barriers left it
    let v=Math.hypot(this.vx,this.vy),d=this.vx<0?-1:1;let B=v>.25?Math.atan2(-this.vy*d,this.vx*d):0;this.bd+=clamp(this.r-this.r_,-4,4);v*=d;
    this.thr+=clamp(inp.thr-this.thr,-dt*10,dt*8);
    // backwards: the brake, held a moment longer once it has stopped
    const bk=inp.brk;if(bk<.12){this.hold=0;this.rev=0}else if(v<.35){this.hold+=dt;if(this.hold>.18)this.rev=1}
    const brk=this.rev?0:bk;this.brk+=clamp(brk-this.brk,-dt*14,dt*12);
    this.mu+=(this.mu_-this.mu)*Math.min(1,dt*7);this.toss+=(this.toss_-this.toss)*Math.min(1,dt*7);const mu=this.mu,toss=this.toss,mp=.58+.42*mu;   // off the line it is the back that lets go first: the front keeps most of its hold
    const u=this.want=clamp(BITE*inp.steer*p.steerMax/usefulLock(p,Math.max(v,0)),-1,1),au=Math.abs(u);
    this.steer+=clamp(clamp(inp.steer*p.steerMax,-p.steerMax,p.steerMax)-this.steer,-dt*6,dt*6);
    // ---- the weight: 0 sitting on the back, 1 all it can throw on to the nose
    const nim=A.nim||1,w0=this.wt,wq=v>1.5&&!this.rev?clamp(Math.min(1,this.brk*1.2)+(this.thr<.5?(1-this.thr/.5)*.55:0),0,1)*clamp((v-1.5)/4,0,1):0;this.wt+=(wq-w0)*(1-Math.exp(-dt*(wq>w0?13:8)*nim));const wt=this.wt,dw=Math.max(0,wt-w0);
    // ---- in and out of a drift
    const go=clamp((v-4)/3,0,1);
    if(this.S<.3&&au>.12)this.side=sg(u);
    const in_=u*this.side,ask=this.brk>.18&&au>.20&&in_>0&&v>4.5,lift=inp.thr<.12&&!ask&&this.brk<.1&&au>.22&&in_>0&&v>5,out=this.thr>.5&&in_<.62;
    // the fast left after the line: turn in hard, on the line, and it goes round in one long slide
    const flick=toss>.25&&au>.5&&in_>0&&v>6.5&&this.brk<.1;
    const rot=au>.55&&in_>0&&v>4?clamp((au-.55)/.40,0,1)*lerp(.52,.44,this.pl)*clamp((v-4)/2.5,0,1)*(.72+.28*this.thr):0;
    if(ask)this.S=Math.min(1,this.S+dt*(3.8+4.4*au)*nim);
    else if(flick)this.S+=clamp(.88*toss*clamp((au-.35)/.4,0,1)-this.S,-dt*.8,dt*3.0);
    else if(rot>this.S)this.S=Math.min(rot,this.S+dt*3.2);
    else if(lift)this.S+=clamp(lerp(.84,.70,this.pl)*clamp((au-.10)/.55,0,1)-this.S,-dt*.4,dt*3.2*nim);
    else this.S=Math.max(rot,this.S-dt*(in_>.14?(out?1.1:0):in_>-.3?3.6:7)*nim-(1-go)*dt*4);
    const S=this.S;
    // ---- the rear wheels spinning up: throttle hard down, wheel still turned, not yet up to speed
    const spin=this.rev||v<1.2?0:clamp((this.thr-.55)/.4,0,1)*clamp((au-.16)/.42,0,1)*clamp((11.2-v)/5,0,1)*lerp(.80,.58,this.pl)+(1-mu)*this.thr*1.1*clamp((v-1)/3,0,1);
    this.ws+=clamp(clamp(spin,0,1)-this.ws,-dt*2.6,dt*6);const ws=this.ws;
    if(ws>.3){const q=this.ph;this.ph=(q+dt*(8.5+v*.35))%1;if(this.ph<q)this.thud=ws}else this.ph=0;
    const hopk=ws>.3?Math.sin(this.ph*6.2832):0;
    // ---- which way it goes
    let w; // turn rate of the path
    if(v>=0){const g=Math.min(f(A.grip)*mp*(1+.07*ws)/Math.max(v,2),v/A.tight),e=Math.min(f(A.drift)*mp*(1+.45*toss)*(1+.05*ws)/Math.max(v,2),v/A.tight);w=lerp(u*g,clamp(this.side*.28+u*.76,-1.04,1.04)*e,S);
      if(this.aim!=null&&au<.5&&v>3){let q=this.aim-(this.yaw-B);q=Math.atan2(Math.sin(q),Math.cos(q));if(Math.abs(q)<.7)w+=q*1.7*(1-au*2)*(1-S*.5)}} // hands nearly straight: it settles along the lane by itself
    else w=v*Math.tan(clamp(this.steer*1.15,-.5,.5))/p.L;
    if(v>0)w*=1+A.bite*wt*clamp(au*2,0,1);   // the loaded front tyres bite
    // ---- how far the back hangs out
    const p0=this.yaw-B,T=v>0?go*lerp(u*au*f(A.nat)*(.55+.45*this.thr),this.side*f(A.deep)*clamp(.62+.40*in_,.12,1.02),S)+sg(Math.abs(B)>.05?B:u)*(ws*lerp(.17,.12,this.pl)*clamp(au*2.2,0,1)+(1-mu)*.62*clamp(au*1.6,0,1))+go*clamp(u*1.6,-1,1)*wt*f(A.load):0,k=lerp(95,62,S)*(A.quick||1),z=lerp(16.5,12.5,S)*Math.sqrt(A.quick||1);   // quick: how lively it is, for a lighter kart
    this.bd+=dt*((T-B)*k-this.bd*z+hopk*ws*3.2)+dw*u*A.snap*go;this.bd=clamp(this.bd,-6,6);const B0=B;B=clamp(B+dt*this.bd,-1.25,1.25);
    // ---- how fast
    const old=v,hang=Math.abs(B),[gx,gy]=this.grade,ps=p0,hill=9.81*(gx*Math.cos(ps)+gy*Math.sin(ps))*.6;
    if(S>.6&&hang>.24&&v>5)this.charge=Math.min(1.6,this.charge+dt);else if(S<.35){if(this.charge>.55&&this.thr>.3)this.boost=.25+this.charge*.35;this.charge=0}
    this.boost=Math.max(0,this.boost-dt);const kick=this.boost>0?1.35:1,top=A.top*(kick>1?1.05:1);
    let F=0;
    if(this.rev){F=v>.1?-9:v>-A.back?-3.4*bk:0;if(v<-A.back)F=2}
    else{ if(v<0)F+=this.thr>.02?this.thr*7:Math.min(3,-v*4);
      else F+=this.thr*A.push*kick*clamp((top-v)/(top*.42),-.4,1)*(1-ws*(.20+.13*hopk));
      if(this.brk>.02)F-=Math.min(this.brk*1.25,1)*f(A.brake)*(.35+.65*mu)*(1-S*.45)*(v>0?Math.min(1,v/.4):-Math.min(1,-v/.4));
      if(this.thr<.6&&v>0&&this.brk<.1)F-=Math.min(2.3,v*.7)*(1-this.thr/.6);   // the motor holding it back
      if(v>1)F-=(1-S)*au*au*f(A.scrub)*clamp(v/9,0,1)*.62+S*(.35+6.6*hang)*(A.drag||1)*(out?.62:1)*(1+.30*toss)*clamp(v/9,0,1)}
    if(Math.abs(v)>.3||this.thr>.02||this.rev)F-=hill;
    v+=dt*F;if(!this.rev&&this.thr<.02&&old*v<0)v=0;if(this.brk>.02&&old>0&&v<0)v=0;
    // ---- put it back
    const psi=p0+dt*w,yaw=psi+B;
    this.r=this.r_=(yaw-this.yaw)/dt;this.yaw=yaw;this.vx=v*Math.cos(B);this.vy=-v*Math.sin(B);
    this.x+=dt*v*Math.cos(psi)-A.nose*(Math.cos(psi+B)-Math.cos(psi+B0));this.y+=dt*v*Math.sin(psi)-A.nose*(Math.sin(psi+B)-Math.sin(psi+B0));   // it turns about its nose: the back goes out, the front stays put
    this.dist+=dt*Math.abs(v);
    const m=1-Math.exp(-dt/.05);this.ax+=((v-old)/dt-this.ax)*m;this.ay+=(w*v-this.ay)*m;this.U=Math.abs(v)*(this.brk>.6&&S>.2?.8:1)*(1+.20*ws)+ws*.5;
    this.N=this.loads(this.ax,this.ay*.8,this.steer);
    this.beta=-B;this.slide=clamp(Math.max(S,(hang-.09)*3.2,ws*.42,(1-mu)*1.2*clamp(v/5,0,1)),0,1);this.lock=this.brk>.7&&v>3?.12:0;const sl=au>.9&&v>8?1.7:.6;this.slip=[sl,sl,Math.max(hang*4,ws*2.1),Math.max(hang*4,ws*2.1)];
    this.off=0;this.dirt=0;this.rpm=Math.max(1900,this.U/p.circ*60*p.gear);this.lift=Math.min(this.N[2],this.N[3])<=1;
  }
}
