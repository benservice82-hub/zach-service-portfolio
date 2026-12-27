// How much grip there is in the rain, metre by metre. No graphics, so the lines round each track can be worked out from the same numbers (t/wetline).
const clamp=(x,a,b)=>x<a?a:x>b?b:x,ANG=a=>Math.atan2(Math.sin(a),Math.cos(a));
// ---------- the kart. Wet tyres at Clay: tread to clear the water, so most of the grip is still there. The hire karts at South Coast stay on slicks
export const wetKart=(P,slick)=>({...P,mu:P.mu*(slick?WETMU.slick:WETMU.wets),muF:(P.muF||1)*1.09,brakeMax:P.brakeMax*(slick?.86:.80),...(P.weave?{weave:P.weave*.6}:{})});
export const WETMU={wets:.725,slick:.785};
// ---------- the ground. A soaked track is upside down: the dry line is polished rubber and the slipperiest place to be, worst from the inside kerb to the apex;
// the coarse clean tarmac round the outside is where the grip is. LV steps from polished to coarse, each a surface of its own
export const LV=24,LO=.80,HI=1.10,lv=m=>'w'+Math.round(clamp((m-LO)/(HI-LO),0,1)*LV);
export const wetSurf=S=>{for(let i=0;i<=LV;i++)S['w'+i]={mu:LO+(HI-LO)*i/LV,drag:.004};S.pud={mu:.66,drag:.075};S.kerb.mu=.70;S.conc.mu=.90;S.dirt.mu=.66;S.dirt.drag=.03;S.sausage.mu=.5;S.grass.mu=.40;S.grass.drag=.13};
// line, V: the dry line and its speeds. Gives (i, o) -> grip
export function grip(D,T,line=D.line,V=D.lineV){const n=D.n,q=Math.max(3,Math.round(3.2/T.ds)),turn=[...Array(n)].map((_,i)=>ANG(T.heading(i+q)-T.heading(i-q+n))/(2*q*T.ds)),
    soft=(A,m)=>{const w=Math.max(1,Math.round(m/T.ds));return A.map((_,i)=>{let a=0,b=0;for(let k=-w;k<=w;k++){const c=1+Math.cos(Math.PI*k/(w+1));a+=A[(i+k+n)%n]*c;b+=c}return a/b})},
    side=soft(turn.map(t=>clamp(t/.045,-1,1)),7),        // +1 in a left-hander: the outside is to the right
    k9=Math.round(9/T.ds),work=soft(turn.map((t,i)=>Math.max(clamp(Math.abs(t)/.05,0,1),clamp((V[i]-V[(i+k9)%n])/1.2,0,1),.35)),6);
  return(i,o)=>{const s=side[i],d=o-line[i],c=Math.abs(s),e=d*(s>0?-1:1),       // e: metres towards the outside of the corner
      w=e>0?.95:.95+c*1.3,polish=work[i]*Math.exp(-(e*e)/(w*w));
    return 1.02-.21*polish+.06*c*clamp((e-1)/1.6,0,1)-.05*c*clamp((-e-.4)/1.2,0,1)}}
// ---------- where it lies: pools on the insides of the corners, along the edges and in the dips. [x, y, turn, half length, half width]
export function pools(D,T,n,seed=11){let s=seed;const r=()=>(s=(s*16807)%2147483647)/2147483647,N=D.n,P=[];for(let k=0;k<n;k++){const i=Math.floor((k+.15+.7*r())/n*N),sd=r()<.5?1:-1,e=sd>0?D.l[i]:D.r[i],h=T.heading(i),big=r();let o=sd*(e-(.1+r()*.75));
    if(Math.abs(o-(D.dry?.[0]||D.line)[i])<1.15&&r()<.6)o=-o>0?Math.min(-o,D.l[i]-.5):Math.max(-o,-(D.r[i]-.5));const m=2+Math.floor(r()*3);for(let q=0;q<m;q++){const p=T.pos(i+(q-m/2)*(1.1+r()*1.5),o+(r()-.5)*.7);P.push([p.x,p.y,h+(r()-.5)*.35,.8+r()*1.3+big,.26+r()*.42+big*.22])}}return P}
