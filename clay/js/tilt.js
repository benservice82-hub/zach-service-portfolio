// Steering by turning the phone like a wheel. Works out how far the screen's right-hand edge has dropped below level,
// so it doesn't matter how far back you lean the phone.
const rad=Math.PI/180;
export class Tilt{
  constructor(){this.on=false;this.roll=0;this.up=0;this.zero=0;this.seen=0;this.perm=null;this.state='unknown';this.angle=()=>0;this.fix=0;this.off=0;this.cen=-1e9;this.fn=e=>this.read(e)}
  // is it worth offering? 'yes', 'no', or 'ask'
  async probe(){
    if(typeof DeviceOrientationEvent==='undefined')return this.state='no';
    if(window.claude?.use){try{this.perm=await window.claude.use('permissions');const s=this.perm&&await this.perm.state('motion');this.state=!s||s==='unavailable'||s==='denied'?'no':s==='granted'?'yes':'ask';return this.state}catch(e){return this.state='no'}}
    return this.state='yes'}
  // call from a tap. Resolves true once readings arrive.
  async start(){
    if(this.on)return true;if(this.state==='no')return false;
    try{
      if(this.state==='ask'){await this.perm.request(['motion']);if(await this.perm.state('motion')!=='granted')return false;this.state='yes'}
      const E=window.DeviceOrientationEvent;if(typeof E?.requestPermission==='function'&&await E.requestPermission()!=='granted')return false
    }catch(e){return false}
    this.seen=0;addEventListener('deviceorientation',this.fn);
    for(let i=0;i<24&&!this.seen;i++)await new Promise(r=>setTimeout(r,50));
    if(!this.seen){removeEventListener('deviceorientation',this.fn);this.state='no';return false}
    return this.on=true}
  read(e){if(e.beta==null||e.gamma==null)return;const b=e.beta*rad,g=e.gamma*rad;
    const d=[Math.cos(b)*Math.sin(g),-Math.sin(b),-Math.cos(b)*Math.cos(g)];             // which way is down, in the phone's own axes
    // Browsers don't always say which way up the page is drawn, above all inside another page. Gravity does: if 'down' points
    // along the picture's side rather than its foot, the reported angle is out by a quarter turn, so correct it.
    const A=this.angle(),at=q=>{const a=q*rad;return[d[0]*Math.cos(a)-d[1]*Math.sin(a),d[0]*Math.sin(a)+d[1]*Math.cos(a)]};
    let[s,u]=at(A+this.fix);const now=performance.now(),settling=!this.seen||now-this.cen<150;
    if(Math.hypot(s,u)>.4&&Math.abs(s)>Math.abs(u)*(settling?1.2:2.2)){if(!this.off)this.off=now;
      if(settling||now-this.off>600){this.fix=[0,90,-90].reduce((b,q)=>at(A+q)[1]<at(A+b)[1]?q:b,0);this.zero=0;this.off=0;[s,u]=at(A+this.fix)}}else this.off=0;
    this.roll=Math.asin(Math.max(-1,Math.min(1,s)))/rad;this.up=u;this.seen++}
  centre(k=1){this.cen=performance.now();const z=Math.max(-30,Math.min(30,this.roll));this.zero+=(z-this.zero)*k}
  raw(range){return Math.max(-1,Math.min(1,-(this.roll-this.zero)/range))}                // left positive, like the rest of the game
}
export const RANGE={gentle:40,normal:31,quick:23};
