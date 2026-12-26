// The opening flights. byKeys follows a list of camera positions; lap flies the circuit itself like a racing drone, low over the track and leaning into the corners.
// fly() runs either one as the opening shot: same way in and out as the view from the air at Clay Pigeon.
const clamp=(x,a,b)=>x<a?a:x>b?b:x,ease=(a,b,t)=>{const u=clamp((t-a)/(b-a),0,1);return u*u*(3-2*u)};
// K: [seconds, x, y, height, looking at x, y, height, field of view, lean]
export const byKeys=K=>t=>{const n=K.length;t=clamp(t,0,K[n-1][0]);let i=0;while(i<n-2&&t>K[i+1][0])i++;const A=K[Math.max(0,i-1)],B=K[i],C=K[i+1],E=K[Math.min(n-1,i+2)],h=C[0]-B[0],u=(t-B[0])/h;
  return B.slice(1).map((b,k)=>{k++;const m0=i?(C[k]-A[k])/(C[0]-A[0])*h:0,m1=i<n-2?(E[k]-B[k])/(E[0]-B[0])*h:0;return(2*u**3-3*u*u+1)*b+(u**3-2*u*u+u)*m0+(3*u*u-2*u**3)*C[k]+(u**3-u*u)*m1})};
// from, to: places round the lap. lift(s, u): metres above the ground there. soft: how much the path is rounded off, in metres. ahead: how far on it looks
export const lap=({T,D,from,to,dur,lift,ground,soft=1.8,ahead=5,fov=78,lean=.4,off=()=>0})=>{const n=D.n,q=Math.max(1,Math.round(soft*2.2/T.ds)),W=[];for(let k=-q;k<=q;k++)W.push(Math.exp(-((k*T.ds/soft)**2)/2));const w=W.reduce((a,b)=>a+b),m=to-from+Math.ceil(ahead*1.6/T.ds)+4,X=[],Y=[],Z=[];
  for(let i=0;i<=m;i++){let a=0,b=0;for(let k=-q;k<=q;k++){const s=from+i+k,p=T.pos(s,off(((s%n)+n)%n));a+=p.x*W[k+q];b+=p.y*W[k+q]}X.push(a/w);Y.push(b/w)}for(let i=0;i<=m;i++)Z.push(ground(((from+i)%n+n)%n,X[i],Y[i]));
  const at=(A,s)=>{s=clamp(s,0,m-.001);const i=Math.floor(s),f=s-i;return A[i]*(1-f)+A[Math.min(m,i+1)]*f},flat=(A,s)=>(at(A,s-2/T.ds)+2*at(A,s)+at(A,s+2/T.ds))/4,L=to-from;
  return t=>{const u=clamp(t/dur,0,1),e=u<.08?u*u/.16:u>.9?.92-(1-u)*(1-u)/.2+.0:u-.04,s=clamp(e/.92,0,1)*L,b=s+ahead/T.ds,h0=lift(from+s,u),h1=lift(from+b,Math.min(1,u+.03)),x=at(X,s),y=at(Y,s),z=flat(Z,s)+h0,X1=at(X,b),Y1=at(Y,b),
    a0=Math.atan2(at(Y,s+2)-y,at(X,s+2)-x),a1=Math.atan2(at(Y,b+2)-Y1,at(X,b+2)-X1),k=Math.atan2(Math.sin(a1-a0),Math.cos(a1-a0));return[x,y,z,X1,Y1,flat(Z,b)+h1*.72,fov,clamp(k*lean,-.5,.5)]}};
export function fly({pose,dur,cam,size,calm,begin,done}){begin?.();let ln=0;return{on:false,t:0,go:false,side:0,over:false,step(dt){if(this.go&&!calm())this.t+=dt;const[x,y,h,a,b,c,f,r=0]=pose(this.t),[W,H]=size(),as=W/H;cam.position.set(x,h,-y);cam.up.set(0,1,0);cam.lookAt(a,c,-b);ln+=(r-ln)*Math.min(1,dt*5);if(ln)cam.rotateZ(ln);
    cam.fov=as>2?2*Math.atan(Math.tan(f*Math.PI/360)*2/as)*180/Math.PI:f;this.side+=((this.menu?1:0)-this.side)*(1-Math.exp(-dt*2.2));const w=as>1.25;if(this.side>.002)cam.setViewOffset(W,H,w?-W*.17*this.side:0,w?0:H*.12*this.side,W,H);else if(cam.view?.enabled)cam.clearViewOffset();cam.updateProjectionMatrix();cam.updateMatrixWorld();if(this.t>dur||(calm()&&this.menu))this.end()},
  end(){if(this.over)return;this.over=true;cam.clearViewOffset();done()}}}
