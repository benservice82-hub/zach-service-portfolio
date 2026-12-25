// Kart physics. No graphics, no browser: runs the same in the game, in tests, or in a later simulator.
// Same model family as the Kart Science book: locked rear axle, no suspension, springy frame corners, steering jacks the inside rear up.
// Axes: x forward, y left, yaw anticlockwise. Wheels: 0 front-left, 1 front-right, 2 rear-left, 3 rear-right.
import {usefulLock} from './control.js?v=ad794b40';
export const G=9.81;
export const HONDA_CADET={
  m:108, L:.93, f:.42, h:.20, tf:.92, tr:.98, kf:14e3, kr:17e3, jk:.7, Iz:15,   // kg, m, front share, CoG height, tracks, frame stiffness N/m, jacking mm/deg, yaw inertia
  mu:1.56, s:.15, syp:.13, sxp:.12, muR:1.16, stR:1.4, C:1.4, roll:.02, CdA:.30,                     // tyre peak grip at 400 N, load sensitivity, slip at peak (side, drive), curve shape; muR, stR: the rears are far wider, so grippier and stiffer
  circ:.827, gear:69/20, Iax:5.5,                                                  // tyre rolling circumference m, sprockets, spinning mass seen at the tyre kg
  steerMax:.44, brakeMax:760,
  // drive force at the tyre v axle speed: measured from Zach's own acceleration, plus drag
  eng:[[0,300],[8,300],[14,300],[17.5,289],[19,270],[20.5,238],[22.5,227],[23.5,218],[24.5,200],[25.3,155],[26.5,50],[27.5,0],[60,-60]]
};
// The game's own version of the kart: the same chassis and tyres underneath, tuned to be fun. More shove out of corners, tyres that let go
// gently and keep pulling while they slide, and a slide you start with the brake and steer with the wheel. HONDA_CADET above stays true to life.
export const GAME_KART={...HONDA_CADET,mu:1.41,C:1.22,stR:1.05,stF:1.3,muF:1.05,muR:1.165,brakeMax:900,kf:18e3,kr:13e3,jk:.3,weave:12,bind:.12,rot:13,rotB:.085,hold:24,slow:[.11,.8,.8],arc:{turn:9,hold:7,angle:.41,carry:.72},sc:{help:.4,cs:.3,lock:.25,free:.95,sl:.7,damp:.45},
  eng:[[0,395],[6,392],[10,378],[14,350],[17.5,314],[19,288],[20.5,248],[22.5,232],[23.5,220],[24.5,200],[25.3,155],[26.5,50],[27.5,0],[60,-60]]};
export const SURF={tar:{mu:1,drag:0},kerb:{mu:1.05,drag:.013},conc:{mu:.95,drag:.002},dirt:{mu:.92,drag:.008},sausage:{mu:.68,drag:.14},grass:{mu:.5,drag:.11,bog:.08,choke:.55}};   // bog: the ground dragging the whole kart back; choke: share of the engine's shove lost in it. Both come in with speed
// how much brake the rear will take for a given share of the useful lock
const ROOM=[[0,2],[.16,1.6],[.24,1],[.4,.76],[.6,.6],[.8,.5],[1,.45]];export const brakeRoom=u=>lerpT(ROOM,u);
const lerpT=(T,x)=>{let i=1;while(i<T.length-1&&x>T[i][0])i++;const a=T[i-1],b=T[i],k=Math.min(1,Math.max(0,(x-a[0])/(b[0]-a[0])));return a[1]+(b[1]-a[1])*k};
const clamp=(x,a,b)=>x<a?a:x>b?b:x;
function solve3(A,r){ // tiny Gaussian elimination
  const M=[[...A[0],r[0]],[...A[1],r[1]],[...A[2],r[2]]];
  for(let i=0;i<3;i++){let p=i;for(let j=i+1;j<3;j++)if(Math.abs(M[j][i])>Math.abs(M[p][i]))p=j;[M[i],M[p]]=[M[p],M[i]];const d=M[i][i]||1e-9;
    for(let j=0;j<3;j++)if(j!==i){const k=M[j][i]/d;for(let q=i;q<4;q++)M[j][q]-=k*M[i][q]}}
  return [M[0][3]/M[0][0],M[1][3]/M[1][1],M[2][3]/M[2][2]];
}
export class Kart{
  constructor(P=GAME_KART){this.P={...P};this.aids=!P.sc; // the game kart has one handling model for everybody: no driver aids to switch
    this.grade=[0,0];this.lf=1;this.dirt=0;this.reset(0,0,0,0)}
  reset(x,y,yaw,v){Object.assign(this,{x,y,yaw,vx:v,vy:0,r:0,U:v,ax:0,ay:0,steer:0,thr:0,brk:0,rpm:0,N:[0,0,0,0],slip:[0,0,0,0],used:[0,0,0,0],lift:false,gap:[0,0,0,0],up:[0,0,0,0],off:0,dirt:0,slide:0,beta:0,lock:0,surf:['tar','tar','tar','tar'],dist:0})}
  loads(ax,ay,d){
    const p=this.P,a=(1-p.f)*p.L,b=p.f*p.L,X=[a,a,-b,-b],Y=[p.tf/2,-p.tf/2,p.tr/2,-p.tr/2],K=[p.kf,p.kf,p.kr,p.kr],J=[1,-1,0,0].map((q,i)=>q*p.jk*d*57.3/1000+this.up[i]*.55); // a wheel up on a kerb is pushed into it: that is the bite
    let act=[1,1,1,1],N=[0,0,0,0];
    for(let it=0;it<6;it++){
      const A=[[0,0,0],[0,0,0],[0,0,0]],R=[p.m*G*this.lf,-p.m*ax*p.h,-p.m*ay*p.h];
      for(let i=0;i<4;i++)if(act[i]){const e=[1,X[i],Y[i]];for(let q=0;q<3;q++){R[q]-=K[i]*J[i]*e[q];for(let w=0;w<3;w++)A[q][w]+=K[i]*e[q]*e[w]}}
      const u=solve3(A,R);let same=true;
      const nx=act.map((o,i)=>{const c=u[0]+u[1]*X[i]+u[2]*Y[i]+J[i];N[i]=o?Math.max(0,K[i]*c):0;this.gap[i]=Math.max(0,-c);const n=c>0?1:0;if(n!==o)same=false;return n});
      if(same||nx.reduce((q,w)=>q+w)<3)break;act=nx;
    }
    return N;
  }
  tyre(sx,sy,N,mu,syp=this.P.syp){const p=this.P;if(N<=1)return[0,0,0];const X=sx/p.sxp,Y=sy/syp,q=Math.hypot(X,Y)+1e-9,F=p.mu*mu*Math.pow(N/400,-p.s)*N*Math.sin(p.C*Math.atan(q*Math.tan(Math.PI/2/p.C)));return[F*X/q,F*Y/q,q]}
  // inp: steer -1..1 (left +), thr 0..1, brk 0..1.  surfAt(x,y) -> key of SURF
  step(dt,inp,surfAt){
    const p=this.P,a=(1-p.f)*p.L,b=p.f*p.L,c=Math.cos(this.yaw),s=Math.sin(this.yaw);
    const X=[a,a,-b,-b],Y=[p.tf/2,-p.tf/2,p.tr/2,-p.tr/2];
    this.thr+=clamp(inp.thr-this.thr,-dt*9,dt*6);this.brk+=clamp(inp.brk-this.brk,-dt*12,dt*9);
    const u0=Math.max(this.vx,1.5);
    let want=inp.steer*p.steerMax;
    const sc=p.sc||{help:.3,cs:.18,lock:.26,free:1,sl:.8,damp:.3},help=this.aids?1:sc.help;
    if(this.aids||p.arc){ // never turn the fronts past their best angle; catch the rear before it goes
      const af=Math.atan2(this.vy+this.r*a,u0),lim=p.syp*(p.arc?1.12:1.02),k=clamp((this.vx-3)/4,0,1);
      const hi=af+lim*(this.aids?1:1.9),lo=af-lim*(this.aids?1:1.9);want=want*(1-k)+clamp(want,lo,hi)*k;
      if(!p.arc){const ar=Math.atan2(this.vy-this.r*b,u0),ex=Math.abs(ar)-p.syp/p.stR*.95;if(ex>0)want+=Math.sign(ar)*ex*1.4*k}
      want=clamp(want,-p.steerMax,p.steerMax);
    }
    if(p.arc){ // is the driver asking for a slide? brake and turn together, then hold it on the wheel and the throttle
      const A=p.arc,v=Math.max(this.vx,0),u=clamp(inp.steer*p.steerMax/usefulLock(p,v),-1,1);this.want=u;this.beta=Math.atan2(this.vy,Math.max(v,3));
      const go=clamp((v-5)/4,0,1),same=u*-this.beta>0,over=this.brk-brakeRoom(Math.abs(u)),ask=over>0;
      if(ask)this.slide=Math.min(1,this.slide+dt*clamp(1.2+over*10,1.2,6)*go);else this.slide=Math.max(0,this.slide-dt*(Math.abs(u)<.16?4.2:!same&&Math.abs(this.beta)>.1?5:this.thr>.4?.42:1.6)-(go<.3?dt*3:0));
      const cs=this.aids?.75:sc.cs;if(this.slide>.05)want=want*(1-this.slide*cs)+clamp(-Math.atan2(-this.vy-this.r*a,Math.max(v,3))*.9,-p.steerMax,p.steerMax)*this.slide*cs}
    const slow=p.slow?clamp((18-this.vx)/7,0,1):0; // hairpin pace: the front end bites harder and the kart answers quicker
    this.steer+=clamp(want-this.steer,-dt*(p.arc?7:4.5),dt*(p.arc?7:4.5));
    const d=this.steer,N=this.N=this.loads(this.ax,this.ay,d);
    let Fx=0,Fy=0,Mz=0,offN=0,bog=0,choke=0;const w=[];
    for(let i=0;i<4;i++){
      const wx=this.x+c*X[i]-s*Y[i],wy=this.y+s*X[i]+c*Y[i],k=surfAt?surfAt(wx,wy):'tar';this.surf[i]=k;this.up[i]+=((surfAt?.h||0)*(k==='kerb'?1+.13*Math.sin(this.dist*12.1+i*2):1)-this.up[i])*Math.min(1,dt/.016);if(k==='grass')offN++;
      w.push({S:SURF[k],m:k==='grass'||k==='sausage'?1:(1-(this.aids?.04:.12)*this.dirt),u:this.vx-this.r*Y[i],v:this.vy+this.r*X[i]});
    }
    this.off=offN;this.dirt=offN?Math.min(1,this.dirt+dt*offN*.45):Math.max(0,this.dirt-dt/3.2); // grass on the tyres takes a few seconds to clean off
    const deep=offN?clamp((Math.hypot(this.vx,this.vy)-6)/9,0,1)*clamp(1-this.brk*4,0,1):0; // grass bogs the kart: nothing at walking pace, so it can still drive back on from rest, all of it from about 20 mph
    if(deep)for(let i=0;i<4;i++){bog+=(w[i].S.bog||0)*N[i];choke+=(w[i].S.choke||0)/4}
    // front
    for(let i=0;i<2;i++){const q=w[i],di=d+(i?-1:1)*.3*p.tf*d*d/p.L*Math.sign(1),cc=Math.cos(di),ss=Math.sin(di),lu=q.u*cc+q.v*ss,lv=-q.u*ss+q.v*cc,den=Math.max(Math.abs(lu),2.2);
      const f=this.tyre(0,-lv/den,N[i],q.S.mu*q.m*(p.muF||1)*(1+(p.slow?.[0]||0)*slow*(1-clamp((this.brk-.45)/.2,0,1))),p.syp/(p.stF||1));const rr=-(p.roll+q.S.drag)*N[i]*clamp(lu/1,-1,1);const fx=f[0]+rr,X1=fx*cc-f[1]*ss,Y1=fx*ss+f[1]*cc;Fx+=X1;Fy+=Y1;Mz+=X[i]*Y1-Y[i]*X1;this.slip[i]=f[2];}
    // rear: one axle speed U for both wheels; stiff, so step it implicitly
    let drive=lerpT(p.eng,Math.max(0,this.U))*this.thr*(!this.aids&&p.arc&&this.U>2.5?.70+.30*clamp((this.U-3.5)/6,0,1):1)-(1-this.thr)*clamp(this.U*3.2,0,60);
    if(choke&&drive>0)drive*=1-choke*deep;
    let brake=this.brk*p.brakeMax;
    const sR=p.syp/p.stR;const rear=U=>{let S=0;const o=[];for(let i=2;i<4;i++){const q=w[i],den=Math.max(Math.abs(q.u),2.2),f=this.tyre((U-this.vx-(q.u-this.vx)*(p.bind??1))/den,-q.v/den,N[i],q.S.mu*q.m*p.muR,sR);S+=f[0];o.push(f)}return[S,o]};
    if((this.aids||p.arc)&&this.brk>0){const lock=(this.vx-this.U)/Math.max(this.vx,2.2);if(p.arc)brake*=clamp(1-(lock-(this.aids?.13:sc.lock)-this.slide*(this.aids?.14:.2))/.12,0,1);else brake*=clamp(1-(lock-p.sxp*.55)/(p.sxp*.6),0,1)}
    this.lock=clamp((this.vx-this.U)/Math.max(this.vx,2.2),0,1);
    const [S0]=rear(this.U),e=.02,[S1]=rear(this.U+e),dS=Math.max(0,(S1-S0)/e);
    const br=this.U>.05?-brake:0;let U=this.U+dt*(drive+br-S0)/(p.Iax+dt*dS);if(this.brk>0&&U<0&&this.vx>=0)U=0;if(U<0&&this.thr===0)U=Math.min(0,U);this.U=U;
    const [,R]=rear(U);
    for(let i=2;i<4;i++){const f=R[i-2],rr=-(p.roll+w[i].S.drag)*N[i]*clamp(w[i].u,-1,1),fx=f[0]+rr;Fx+=fx;Fy+=f[1];Mz+=X[i]*f[1]-Y[i]*fx;this.slip[i]=f[2]}
    Fx-=.5*1.2*p.CdA*this.vx*Math.abs(this.vx);
    if(p.arc&&this.vx>1){ // a hand on the kart's shoulder: crisp turn-in, and a slide angle that follows the wheel instead of running away
      const A=p.arc,v=this.vx,path=this.ay/v,S=this.slide,onG=1-Math.min(1,offN/3)*.25,k=clamp((v-1)/3,0,1)*onG*help;
      const bT=-this.want*A.angle*S,rS=path+A.hold*(this.beta-bT),lim=1.06*p.mu*G/v,rN=clamp(v*Math.tan(clamp(this.steer,-.4,.4))/(p.L+.0045*v*v),-lim,lim);
      const str=this.brk>.3&&p.weave?1-clamp((Math.abs(this.want)-.18)/.22,0,1):0,free=clamp((Math.abs(this.beta)-.10)/.14,0,1)*(1-str),rT=str*this.beta*(5+22*this.lock)+rN*(1-S)*(1-free)+(S>0||free>0?rS*Math.max(S,free):0);
      Mz+=p.Iz*k*(this.aids?1:(1-free*sc.free)*(1-S*sc.sl))*(A.turn*(1+S*1.1+str*this.lock*9+(p.slow?.[1]||0)*slow*(1-str)))*(clamp(rT,-4,4)-this.r); // with help off the hand lets go once it slides
      // past the point where the fronts are giving all they have, more wheel swings the back round instead of scrubbing the nose wide. It fades as
      // the kart gets to a few degrees of slide, and under the brakes, so it turns the kart in and never spins it
      if(p.rot){const u=Math.abs(this.want),g=Math.sign(this.want||1),b=-this.beta*g,w=p.Iz*g*k*(1-S);
        Mz+=w*p.rot*(1+(p.slow?.[2]||0)*slow)*clamp((u-.5)/.45,0,1)*clamp((p.rotB-b)/.05,-.6,1)*(1-clamp((this.brk-.1)/.3,0,1));
        // easing the brake off into a corner must not throw it round: up to about half brake the back is caught as it steps out. Any harder and you are on your own
        Mz-=w*(p.hold||0)*clamp((b-.07)/.06,0,1.6)*clamp((this.brk-.08)/.1,0,1)*(1-clamp((this.brk-(p.holdB??.42))/.14,0,1))}
      // only for karts that ask for it: past a good healthy slide the back is eased round again, harder the further it goes, so it can be drifted and gathered up but does not swap ends
      if(p.save){const q=Math.abs(this.beta)-p.save[0];if(q>0)Mz+=p.Iz*k*(Math.sign(this.beta)*Math.min(q,.5)*p.save[1]-this.r*Math.min(1,q*6)*p.save[2])}
      if(p.weave&&this.brk>.3){const q=this.dist,hunt=Math.sin(q*.33+this.y*.05)*.62+Math.sin(q*.71+1.7)*.34+Math.sin(q*1.9)*.16,w8=clamp((this.brk-.3)/.7,0,1);Mz+=p.Iz*p.weave*w8*(1+2.5*this.lock)*hunt*clamp((v-3)/6,0,1)*(1-S)}
      // past the point of no return? there isn't one: the further round it gets, the harder it is pulled straight
      const over=Math.abs(this.beta)-A.angle*1.12;if(over>0&&this.aids)Mz+=p.Iz*(Math.sign(this.beta)*over*60-this.r*over*9)*clamp((v-1)/3,0,1);
      if(S>.05){const scrub=Math.abs(Fy*Math.sin(this.beta));Fx+=scrub*A.carry*S*(.35+.65*this.thr);Fy-=Math.sign(this.vy)*Math.min(Math.abs(this.vy)*60,p.m*2.2)*S*(this.aids?1:sc.damp)}
    }
    // the bog pulls straight back against the way the kart is moving, not at each wheel, so putting two wheels on does not yank it round
    if(bog){const sp=Math.hypot(this.vx,this.vy),f=bog*deep/(sp||1);Fx-=f*this.vx;Fy-=f*this.vy}
    const axb=Fx/p.m,ayb=Fy/p.m;
    const[gx,gy]=this.grade,still=Math.abs(this.vx)<.35&&this.thr<.02,gf=still?0:G*(gx*c+gy*s),gl=G*(gy*c-gx*s); // up and down hill, and camber
    this.vx+=dt*(axb-gf+this.r*this.vy);this.vy+=dt*(ayb-gl*(this.vx>1?1:0)-this.r*this.vx);this.r+=dt*Mz/p.Iz;
    if(this.vx<.3&&this.thr<.02){this.vx*=1-4*dt;this.vy*=1-8*dt;this.r*=1-8*dt}
    const k=1-Math.exp(-dt/.045);this.ax+=(axb-this.ax)*k;this.ay+=(ayb-this.ay)*k;
    this.yaw+=dt*this.r;const c2=Math.cos(this.yaw),s2=Math.sin(this.yaw);this.x+=dt*(this.vx*c2-this.vy*s2);this.y+=dt*(this.vx*s2+this.vy*c2);this.dist+=dt*Math.hypot(this.vx,this.vy);
    this.rpm=Math.max(1900,Math.max(this.thr>.1&&this.U<11?2900+this.thr*300:0,this.U/p.circ*60*p.gear));this.lift=Math.min(N[2],N[3])<=1;
  }
}
