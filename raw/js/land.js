// The real shape of the ground, from the Environment Agency's one-metre survey, measured up and down from the start line.
let F=null,W=null;
const dec=g=>{const s=atob(g.z),b=new Uint8Array(s.length);for(let i=0;i<s.length;i++)b[i]=s.charCodeAt(i);const q=new Int16Array(b.buffer),z=new Float32Array(q.length);for(let i=0;i<z.length;i++)z[i]=q[i]/200;return{...g,z}};
export const land=J=>{F=dec(J.fine);W=dec(J.wide)};
const at=(g,x,y)=>{let u=(x-g.x0)/g.st,v=(y-g.y0)/g.st;u=u<0?0:u>g.nx-1.001?g.nx-1.001:u;v=v<0?0:v>g.ny-1.001?g.ny-1.001:v;const i=u|0,j=v|0,a=u-i,b=v-j,k=j*g.nx+i,z=g.z;return(z[k]*(1-a)+z[k+1]*a)*(1-b)+(z[k+g.nx]*(1-a)+z[k+g.nx+1]*a)*b};
export const H=(x,y)=>{const e=Math.min(x+124,124-x,y+172,172-y),k=e<=0?0:e>=10?1:e/10;return(k>0?at(F,x,y)*k:0)+(k<1?at(W,x,y)*(1-k):0)};
export const slope=(x,y,d=.6)=>[(H(x+d,y)-H(x-d,y))/(2*d),(H(x,y+d)-H(x,y-d))/(2*d)];
// the same ground as a texture, so walls and trunks know how far up from it they are
export const landTex=THREE=>{const n=256,m=288,x0=-280,y0=-320,sx=560/(n-1),sy=640/(m-1),a=new Uint16Array(n*m);for(let j=0;j<m;j++)for(let i=0;i<n;i++)a[j*n+i]=THREE.DataUtils.toHalfFloat(H(x0+i*sx,y0+j*sy));const t=new THREE.DataTexture(a,n,m,THREE.RedFormat,THREE.HalfFloatType);t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;
  return{t,glsl:`uniform sampler2D lnd;float lh(vec2 p){return texture2D(lnd,vec2((p.x+280.)/${sx.toFixed(6)}+.5,(-p.y+320.)/${sy.toFixed(6)}+.5)/vec2(${n}.,${m}.)).r;}\n`}};
