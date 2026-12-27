// Driving outdoors in the wet, on slicks or on wets. Built like TeamSport's kart (arcade.js), which Ben likes for the way it slides: it has a speed, a direction of travel, and an angle the nose hangs inside that direction,
// it can be hung out and gathered up, and it does not swap ends. What is different here:
//  - the speeds, the engine, the hills and the wind are the outdoor kart's own (sim.js)
//  - the ground: polished and slippery where everyone drives, better on the coarse tarmac round the outside (wetgrip.js); painted kerbs like soap; standing water, which floats the tyres off the road at speed; soaked grass
//  - the engine beats the back tyres. Floor it on slicks and they spin, the revs flare, the push goes soft and the tail walks out, in a straight line as well as in a corner. Feed it in and it hooks up
//  - everything takes a moment longer: the kart leans on the water before it turns
import {Kart} from './sim.js';
import {usefulLock} from './control.js';
const clamp=(x,a,b)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t,sg=x=>x<0?-1:1,look=(T,x)=>{let i=1;while(i<T.length-1&&x>T[i][0])i++;const a=T[i-1],b=T[i],k=clamp((x-a[0])/(b[0]-a[0]),0,1);return a[1]+(b[1]-a[1])*k};
// grip, drift: sideways hold in m/s², gripping and sliding. trac: how hard the back can push before it spins. brake. nat, deep: how far the tail hangs out by itself and in a slide (radians). step: how far wheelspin throws it out.
// lag: seconds before a turn takes hold. nim: how quickly it goes in and out of a slide. water: how much a puddle lifts it. scrub: speed lost to a turned wheel. drag: speed lost to a slide
export const TUNE={
  honda:{slick:{grip:8.9,drift:9.6,trac:3.15,brake:7.2,nat:.17,deep:.56,step:.27,lag:.12,nim:1.05,water:.85,scrub:.90,drag:.50,load:.15,snap:1.9,bite:.13,nose:.50,quick:.92,rot:.55},
         wets:{grip:10.7,drift:11.2,trac:4.0,brake:8.8,nat:.13,deep:.46,step:.20,lag:.075,nim:1.10,water:.45,scrub:1.0,drag:.60,load:.12,snap:1.9,bite:.14,nose:.50,quick:1.10,rot:.44}},
  hire:{slick:{grip:8.0,drift:8.4,trac:2.75,brake:6.0,nat:.13,deep:.44,step:.17,lag:.14,nim:.85,water:.85,scrub:1.0,drag:.66,load:.10,snap:1.3,bite:.09,nose:.42,quick:.80,rot:.46}}};
const MU={kerb:.74,conc:.92,dirt:.72,sausage:.50,grass:.44},DRAG={kerb:.25,dirt:.45,sausage:1.6,grass:1.15};
export class SlideKart extends Kart{
  constructor(P,tune){super(P);this.A={...tune};this.wet=1}
  // set by the track: grip(j,o) from wetgrip.js, and deep(x,y) 0..1, how far under water that spot is
  reset(x,y,yaw,v){super.reset(x,y,yaw,v);Object.assign(this,{S:0,side:1,bd:0,r_:0,rev:0,hold_:0,charge:0,boost:0,mF:1,mR:1,ws:0,sl:0,wt:0,w_:0,dep:0,ph:0})}
  step(dt,inp,surfAt){
    const p=this.P,A=this.A,c=Math.cos(this.yaw),s=Math.sin(this.yaw),a=(1-p.f)*p.L,b=p.f*p.L,X=[a,a,-b,-b],Y=[p.tf/2,-p.tf/2,p.tr/2,-p.tr/2];
    let v=Math.hypot(this.vx,this.vy),d=this.vx<0?-1:1;let B=v>.25?Math.atan2(-this.vy*d,this.vx*d):0;this.bd+=clamp(this.r-this.r_,-4,4);v*=d;const V=Math.abs(v);
    // ---- what each wheel stands on
    const m=[0,0],fl=clamp((V-7)/11,0,1);let off=0,drg=0,dep=0;
    for(let i=0;i<4;i++){const wx=this.x+c*X[i]-s*Y[i],wy=this.y+s*X[i]+c*Y[i],k=surfAt?surfAt(wx,wy):'tar';let g=MU[k]??(this.map&&surfAt?this.map(surfAt.j,surfAt.o):1),q=k==='grass'||!this.deep?0:this.deep(wx,wy);
      this.surf[i]=q>.45?'pud':k;if(k==='grass')off++;drg+=(DRAG[k]||0)*.25*(k==='grass'?clamp((V-2)/7,0,1):1)+q*.9*clamp(V/16,0,1.3)*.25;g*=1-q*.52*fl*A.water;dep+=q*.25;m[i>>1]+=g*.5;this.up[i]+=((surfAt?.h||0)*(k==='kerb'?1:0)-this.up[i])*Math.min(1,dt/.02)}
    const e=Math.min(1,dt*14);this.mF+=(m[0]-this.mF)*e;this.mR+=(m[1]-this.mR)*e;this.dep+=(dep-this.dep)*e;this.off=off;this.dirt=off?Math.min(1,this.dirt+dt*off*.5):Math.max(0,this.dirt-dt/2.2);
    const mF=this.mF*(1-.10*this.dirt),mR=this.mR*(1-.16*this.dirt),mu=.55*mF+.45*mR;
    // ---- the controls
    this.thr+=clamp(inp.thr-this.thr,-dt*10,dt*7);const bk=inp.brk;if(bk<.12){this.hold_=0;this.rev=0}else if(v<.35){this.hold_+=dt;if(this.hold_>.25)this.rev=1}
    this.brk+=clamp((this.rev?0:bk)-this.brk,-dt*12,dt*10);
    const u=this.want=clamp(1.12*inp.steer*p.steerMax/usefulLock(p,Math.max(v,0)),-1,1),au=Math.abs(u);
    const nim=A.nim,w0=this.wt,wq=v>1.5&&!this.rev?clamp(Math.min(1,this.brk*1.2)+(this.thr<.5?(1-this.thr/.5)*.5:0),0,1)*clamp((v-1.5)/5,0,1):0;this.wt+=(wq-w0)*(1-Math.exp(-dt*(wq>w0?11:7)*nim));const wt=this.wt,dw=Math.max(0,wt-w0);
    // ---- in and out of a slide: brake and turn, lift and turn, or ask for more than there is
    const go=clamp((v-4)/3,0,1);if(this.S<.3&&au>.12)this.side=sg(u);const in_=u*this.side,ask=this.brk>.16&&au>.18&&in_>0&&v>4.5,lift=inp.thr<.15&&!ask&&this.brk<.1&&au>.22&&in_>0&&v>5.5,out=this.thr>.5&&in_<.62;
    const rot=au>.55&&in_>0&&v>4?clamp((au-.55)/.40,0,1)*A.rot*clamp((v-4)/2.5,0,1)*(.70+.30*this.thr):0,pw=this.ws*clamp(in_*2.2,0,1)*.75;
    if(ask)this.S=Math.min(1,this.S+dt*(3.0+4.2*au)*nim);
    else if(Math.max(rot,pw)>this.S)this.S=Math.min(Math.max(rot,pw),this.S+dt*3.0*nim);
    else if(lift)this.S+=clamp(.80*clamp((au-.10)/.55,0,1)-this.S,-dt*.4,dt*2.8*nim);
    else this.S=Math.max(rot,this.S-dt*(in_>.14?(out?.85:0):in_>-.3?3.0:6)*nim-(1-go)*dt*4);
    const S=this.S,side=this.side;
    // ---- the engine against the back tyres. What the corner is using of them is not there to push with
    const G_=A.grip*mu,lat=clamp(Math.abs(this.w_)*V/Math.max(G_,.5),0,1),room=A.trac*mR*Math.sqrt(1-.80*lat*lat),eng=look(p.eng,Math.max(0,V+this.sl))/p.m,pull=this.rev||v<0?0:eng*this.thr*(off?1-.10*off:1),
      over=clamp((pull-room)/(room*.40+.12),0,1.25)*clamp(V/1.2+.35,0,1);
    this.ws+=clamp(clamp(over,0,1)-this.ws,-dt*(this.thr<.3?6:2.6),dt*4.6);const ws=this.ws;this.sl+=(ws*(3.2+.16*V)-this.sl)*(1-Math.exp(-dt*9));this.ph=(this.ph+dt*(5.5+V*.12))%1;
    // ---- which way it goes. It leans on the water before it takes
    let w;if(v>=0){const T=1.95+.02*v,g=Math.min(G_/Math.max(v,2),v/T),q=Math.min(A.drift*mu/Math.max(v,2),v/T),h=1-.30*clamp((mR-mF)*3,0,1)-.35*clamp(this.brk*1.25-.75,0,1)*(1-S);w=lerp(u*g*h,clamp(side*.28+u*.76,-1.04,1.04)*q,S)}else w=v*Math.tan(clamp(this.steer*1.15,-.5,.5))/p.L;
    if(v>0)w*=1+A.bite*wt*clamp(au*2,0,1);
    this.w_+=(w-this.w_)*(1-Math.exp(-dt/(v>0?A.lag*clamp(V/9,.25,1.25)*(1+.7*this.dep):.03)));w=this.w_;
    // ---- how far the back hangs out
    const fast=lerp(1,.66,clamp((V-13)/12,0,1)),wob=Math.sin(this.dist*.62)*.6+Math.sin(this.dist*1.37+1.1)*.4,way=Math.abs(B)>.04?sg(B):sg(u||wob),
      T=v>0?go*fast*lerp(u*au*A.nat*(.55+.45*this.thr)*(1+1.6*clamp(mF-mR,0,.4)),side*A.deep*clamp(.62+.42*in_,.12,1.04),S)+clamp(V/3,0,1)*ws*(way*A.step*clamp(.12+au*1.7,0,1)*(1-.45*S)+wob*.07)+go*clamp(u*1.6,-1,1)*wt*A.load*fast+clamp(this.brk*1.5-.9,0,.6)*go*wob*.22:0,
      k=lerp(62,46,S)*A.quick,z=lerp(12.5,9.8,S)*Math.sqrt(A.quick);
    this.bd+=dt*((T-B)*k-this.bd*z)+dw*u*A.snap*go;this.bd=clamp(this.bd,-5.5,5.5);const B0=B;B=clamp(B+dt*this.bd,-1.3,1.3);
    // ---- how fast
    const old=v,hang=Math.abs(B),[gx,gy]=this.grade,ps=this.yaw-B0,hill=9.81*(gx*Math.cos(ps)+gy*Math.sin(ps));let F=0;
    if(this.rev){F=v>.1?-6:v>-3.2?-3.0*bk:0;if(v<-3.2)F=2}
    else{ if(v<0)F+=this.thr>.02?this.thr*6:Math.min(3,-v*4);else F+=lerp(Math.min(pull,room),room*.90,clamp(ws*1.4,0,1));
      if(this.brk>.02)F-=Math.min(this.brk*1.25,1)*A.brake*(.3+.7*mu)*(1-S*.45)*(1-.16*clamp(this.brk*5-4,0,1))*(v>0?Math.min(1,v/.4):-Math.min(1,-v/.4));
      F-=(1-this.thr)*clamp(v*3.2,0,60)/p.m;
      if(v>0)F-=(p.roll*9.81+drg+.10*clamp(v/12,0,1))*Math.min(1,v/.5)+.6*p.CdA*v*v/p.m;
      if(v>1)F-=((1-S)*au*au*A.scrub*.55+S*(.25+4.9*hang)*A.drag*(out?.60:1)*mu)*clamp(v/9,0,1.15)}
    if(V>.3||this.thr>.02||this.rev)F-=hill*(V<.3?.5:1);
    v+=dt*F;if(!this.rev&&this.thr<.02&&old*v<0)v=0;if(this.brk>.02&&old>0&&v<0)v=0;
    // ---- put it back
    const psi=ps+dt*w,yaw=psi+B;this.r=this.r_=(yaw-this.yaw)/dt;this.yaw=yaw;this.vx=v*Math.cos(B);this.vy=-v*Math.sin(B);
    this.x+=dt*v*Math.cos(psi)-A.nose*(Math.cos(psi+B)-Math.cos(psi+B0));this.y+=dt*v*Math.sin(psi)-A.nose*(Math.sin(psi+B)-Math.sin(psi+B0));this.dist+=dt*Math.abs(v);
    // his hands: with the tail well out they go some of the way to meet it
    const st=clamp(inp.steer*p.steerMax*(1-.45*S*clamp(hang*2.4,0,1))-B*.55*clamp(hang*2.6-.25,0,1),-p.steerMax,p.steerMax);this.steer+=clamp(st-this.steer,-dt*5.5,dt*5.5);
    const f=1-Math.exp(-dt/.05);this.ax+=((v-old)/dt-this.ax)*f;this.ay+=(w*v-this.ay)*f;const jam=this.brk>.78&&v>3?1:0;this.U=Math.max(0,Math.abs(v)*(jam?.72:1)+this.sl);this.N=this.loads(this.ax,this.ay*.85,this.steer*.7);
    this.beta=-B;this.slide=clamp(Math.max(S,(hang-.09)*3,ws*.5),0,1);this.lock=jam?.20:0;const sf=au>.9&&v>8?1.7:.6;this.slip=[sf,sf,Math.max(hang*4,ws*2.4),Math.max(hang*4,ws*2.4)];
    this.rpm=Math.max(1900,Math.max(this.thr>.1&&this.U<11?2900+this.thr*300:0,this.U/p.circ*60*p.gear));this.lift=Math.min(this.N[2],this.N[3])<=1;
  }
}
