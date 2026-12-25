// The arcade kart, for TeamSport only. Clay Pigeon keeps the physics kart in sim.js.
// It has a speed, a direction of travel, and an angle the nose hangs inside that direction. Grip never changes from one lap to the next: no warm-up, no wear.
//  - turn hard and the back hangs out a little by itself, more on the concrete than on the ply
//  - lift off mid-corner and the motor holds the kart back and the tail comes round, more on the concrete
//  - touch the brake while turning and it drops into a drift. Steer in to tighten and hang it out further, steer out to widen, let go to pull straight. Unwind the wheel on the throttle and it drives out of the slide
//  - it cannot spin: the further round it is, the harder it is brought back
//  - hold the brake once stopped and it backs up
import {Kart} from './sim.js?v=ad794b40';
import {usefulLock} from './control.js?v=ad794b40';
const clamp=(x,a,b)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t,sg=x=>x<0?-1:1;
// [concrete, ply]
export const ARC={grip:[10.0,11.8],nat:[.27,.13],deep:[.64,.46],drift:[13.7,14.1],brake:[9.5,10.8],scrub:[1.2,1.3],top:13.7,push:4.0,back:3.4,tight:2.15};
export class Arcade extends Kart{
  constructor(P){super(P);this.A={...ARC}}
  reset(x,y,yaw,v){super.reset(x,y,yaw,v);Object.assign(this,{S:0,side:1,bd:0,r_:0,pl:0,rev:0,hold:0,charge:0,boost:0})}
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
    const u=this.want=clamp(inp.steer*p.steerMax/usefulLock(p,Math.max(v,0)),-1,1),au=Math.abs(u);
    this.steer+=clamp(clamp(inp.steer*p.steerMax,-p.steerMax,p.steerMax)-this.steer,-dt*6,dt*6);
    // ---- in and out of a drift
    const go=clamp((v-4)/3,0,1);
    if(this.S<.3&&au>.12)this.side=sg(u);
    const in_=u*this.side,ask=this.brk>.18&&au>.28&&in_>0&&v>4.5,lift=inp.thr<.12&&!ask&&this.brk<.1&&au>.35&&in_>0&&v>5.5,out=this.thr>.5&&in_<.62;
    if(ask)this.S=Math.min(1,this.S+dt*(3.5+4*au));
    else if(lift)this.S+=clamp(lerp(.80,.45,this.pl)*clamp((au-.2)/.6,0,1)-this.S,-dt*.4,dt*2.4);
    else this.S=Math.max(0,this.S-dt*(in_>.14?(out?1.1:0):in_>-.3?3.6:7)-(1-go)*dt*4);
    const S=this.S;
    // ---- which way it goes
    let w; // turn rate of the path
    if(v>=0){const g=Math.min(f(A.grip)/Math.max(v,2),v/A.tight),e=Math.min(f(A.drift)/Math.max(v,2),v/A.tight);w=lerp(u*g,clamp(this.side*.28+u*.76,-1.04,1.04)*e,S);
      if(this.aim!=null&&au<.5&&v>3){let q=this.aim-(this.yaw-B);q=Math.atan2(Math.sin(q),Math.cos(q));if(Math.abs(q)<.7)w+=q*1.7*(1-au*2)*(1-S*.5)}} // hands nearly straight: it settles along the lane by itself
    else w=v*Math.tan(clamp(this.steer*1.15,-.5,.5))/p.L;
    // ---- how far the back hangs out
    const p0=this.yaw-B,T=v>0?go*lerp(u*au*f(A.nat)*(.55+.45*this.thr),this.side*f(A.deep)*clamp(.62+.40*in_,.12,1.02),S):0,k=lerp(95,62,S),z=lerp(16.5,12.5,S);
    this.bd+=dt*((T-B)*k-this.bd*z);this.bd=clamp(this.bd,-6,6);B=clamp(B+dt*this.bd,-1.25,1.25);
    // ---- how fast
    const old=v,hang=Math.abs(B),[gx,gy]=this.grade,ps=p0,hill=9.81*(gx*Math.cos(ps)+gy*Math.sin(ps))*.6;
    if(S>.6&&hang>.24&&v>5)this.charge=Math.min(1.6,this.charge+dt);else if(S<.35){if(this.charge>.55&&this.thr>.3)this.boost=.25+this.charge*.35;this.charge=0}
    this.boost=Math.max(0,this.boost-dt);const kick=this.boost>0?1.35:1,top=A.top*(kick>1?1.05:1);
    let F=0;
    if(this.rev){F=v>.1?-9:v>-A.back?-3.4*bk:0;if(v<-A.back)F=2}
    else{ if(v<0)F+=this.thr>.02?this.thr*7:Math.min(3,-v*4);
      else F+=this.thr*A.push*kick*clamp((top-v)/(top*.42),-.4,1);
      if(this.brk>.02)F-=Math.min(this.brk*1.25,1)*f(A.brake)*(1-S*.45)*(v>0?Math.min(1,v/.4):-Math.min(1,-v/.4));
      if(this.thr<.6&&v>0&&this.brk<.1)F-=Math.min(2.3,v*.7)*(1-this.thr/.6);   // the motor holding it back
      if(v>1)F-=(1-S)*au*au*f(A.scrub)*clamp(v/9,0,1)*.62+S*(.35+6.6*hang)*(out?.62:1)*clamp(v/9,0,1)}
    if(Math.abs(v)>.3||this.thr>.02||this.rev)F-=hill;
    v+=dt*F;if(!this.rev&&this.thr<.02&&old*v<0)v=0;if(this.brk>.02&&old>0&&v<0)v=0;
    // ---- put it back
    const psi=p0+dt*w,yaw=psi+B;
    this.r=this.r_=(yaw-this.yaw)/dt;this.yaw=yaw;this.vx=v*Math.cos(B);this.vy=-v*Math.sin(B);
    this.x+=dt*v*Math.cos(psi);this.y+=dt*v*Math.sin(psi);this.dist+=dt*Math.abs(v);
    const m=1-Math.exp(-dt/.05);this.ax+=((v-old)/dt-this.ax)*m;this.ay+=(w*v-this.ay)*m;this.U=Math.abs(v)*(this.brk>.6&&S>.2?.8:1);
    this.N=this.loads(this.ax,this.ay*.8,this.steer);
    this.beta=-B;this.slide=clamp(Math.max(S,(hang-.09)*3.2),0,1);this.lock=this.brk>.7&&v>3?.12:0;const sl=au>.9&&v>8?1.7:.6;this.slip=[sl,sl,hang*4,hang*4];
    this.off=0;this.dirt=0;this.rpm=Math.max(1900,Math.abs(v)/p.circ*60*p.gear);this.lift=Math.min(this.N[2],this.N[3])<=1;
  }
}
