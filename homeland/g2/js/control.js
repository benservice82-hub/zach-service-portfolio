// Turns a thumb, key or stick position into a steering angle. No browser needed, so it can be tested on its own.
// The whole travel covers only the lock that is useful at this speed: lots in the hairpin, a little on the straight.
export const FEEL={gentle:{travel:1.3,curve:1.75,rate:1.5,tau:.075},normal:{travel:1.05,curve:1.55,rate:2.1,tau:.05},quick:{travel:.8,curve:1.3,rate:3.2,tau:.03}};
// wheel angle that gives about 93% of full grip at each speed (m/s), measured from the kart model
const LOCK=[[0,.44],[6,.38],[9,.22],[12,.18],[15,.155],[18,.127],[21,.10],[25,.072],[30,.055]];
export const usefulLock=(P,v)=>{let i=1;while(i<LOCK.length-1&&v>LOCK[i][0])i++;const a=LOCK[i-1],b=LOCK[i],k=Math.min(1,Math.max(0,(v-a[0])/(b[0]-a[0])));return(a[1]+(b[1]-a[1])*k)*(P?.lock||1)}   // lock: a grippier day takes more of it;
export const travelPx=(w,h,feel)=>Math.min(170,Math.max(86,(h>w?w*.27:w*.15)))*FEEL[feel].travel;
const SLOW=.85;
export class Stick{
  constructor(){this.f=0;this.out=0}
  reset(){this.f=this.out=0}
  // raw -1..1 (left +). Returns the kart's steer input, -1..1 of full lock
  step(dt,raw,P,v,feel){const q=FEEL[feel];this.f+=(raw-this.f)*(1-Math.exp(-dt/q.tau));const a=Math.abs(this.f),d=.03,u=a<d?0:(a-d)/(1-d);
    // a slow corner needs far more lock, so the wheel turns faster there and the first part of the thumb's travel asks for more:
    // the same push gives the same bite in the hairpin as it does in the fast stuff
    const slow=Math.min(1,Math.max(0,(18-v)/7)),lock=usefulLock(P,v),want=Math.sign(this.f)*Math.pow(u,q.curve+(1-q.curve)*SLOW*slow)*lock/P.steerMax,m=dt*q.rate*Math.max(1,lock/.127);this.out+=Math.max(-m,Math.min(m,want-this.out));return this.out}
}
// The brake slider. The thumb can land anywhere: that gives firm braking, just short of locking the rear. Push up for more, ease down
// to trail it off. Near the bottom of the screen the way down is shortened, so that the brake can always be let right off.
export class Brake{
  constructor(){this.v=0;this.y=null}
  down(y,h){this.y=y;this.b=.65;this.up=62;this.dn=Math.min(88,Math.max(34,h-10-y));this.v=this.b}
  move(y){if(this.y==null)return;const d=this.y-y;let v=this.b+(d>0?d/this.up*(1-this.b):d/this.dn*this.b);
    if(v>1){this.y-=(v-1)*this.up/(1-this.b);v=1}else if(v<0){this.y+=-v*this.dn/this.b;v=0} // past either end the slider follows the thumb, so coming back works at once
    this.v=v<.03?0:v}
  up_(){this.y=null;this.v=0}
}
// Keys can't be half pressed: down holds firm braking and eases off when let go; space is everything at once, which locks the rear
export const keyBrake=(now,firm,full,dt)=>full?1:firm?(now<.8?Math.min(.8,Math.max(now,.35)+dt*3.6):Math.max(.8,now-dt*3)):Math.max(0,now-dt*(now>.5?5:2));
