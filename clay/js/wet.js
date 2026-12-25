// Rain. For the outdoor tracks only. The track shines and mirrors what stands on it, water lies in the same places every time, the karts throw up spray,
// and there is less grip: least of all on the rubber of the dry racing line, on painted kerbs and in the puddles.
import * as THREE from 'three';
const clamp=(x,a,b)=>x<a?a:x>b?b:x;
// Ben, 25 Dec: no rain. The choice is off the menu and any saved one is ignored; everything below stays asleep
export const wanted=()=>false;
export * from './wetgrip.js?v=ad794b40';import {pools} from './wetgrip.js?v=ad794b40';
export class Water{
  // road: ways of drawing the tarmac on the plan; everything is in metres
  constructor(D,T,polys,touch,n){this.P=pools(D,T,n);const m=16,x0=this.x0=Math.min(...D.x)-m,x1=Math.max(...D.x)+m,y0=Math.min(...D.y)-m,y1=this.y1=Math.max(...D.y)+m,W=this.W=x1-x0,H=this.H=y1-y0,S=touch?1024:2048,k=S/Math.max(W,H),c=document.createElement('canvas');c.width=Math.ceil(W*k);c.height=Math.ceil(H*k);
    const x=c.getContext('2d'),f=(a,b)=>[(a-x0)*k,(y1-b)*k];x.fillStyle='#000';x.fillRect(0,0,c.width,c.height);x.fillStyle='#0f0';const N=D.n;for(const Q of polys){x.beginPath();Q.forEach((p,i)=>i?x.lineTo(...f(p[0],p[1])):x.moveTo(...f(p[0],p[1])));x.fill()}
    for(let i=0;i<N;i+=1){const a=T.pos(i,D.l[i]+.15),b=T.pos(i,-D.r[i]-.15),j=(i+2)%N,d=T.pos(j,-D.r[j]-.15),e=T.pos(j,D.l[j]+.15);x.beginPath();[a,b,d,e].forEach((p,q)=>q?x.lineTo(...f(p.x,p.y)):x.moveTo(...f(p.x,p.y)));x.fill()}
    x.globalCompositeOperation='lighter';for(const[a,b,t,l,w]of this.P){x.save();x.translate(...f(a,b));x.rotate(-t);x.scale(l*k*1.35,w*k*1.35);const g=x.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,'rgba(255,0,0,.95)');g.addColorStop(.55,'rgba(255,0,0,.70)');g.addColorStop(1,'rgba(255,0,0,0)');x.fillStyle=g;x.beginPath();x.arc(0,0,1,0,7);x.fill();x.restore()}
    const t=this.map=new THREE.CanvasTexture(c);t.flipY=false;t.colorSpace=THREE.NoColorSpace;t.anisotropy=4;this.box=new THREE.Vector4(x0,-y1,1/W,1/H);
    this.cell=new Map();for(const p of this.P){const K=Math.floor(p[0]/6)+','+Math.floor(p[1]/6);for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const q=(Math.floor(p[0]/6)+i)+','+(Math.floor(p[1]/6)+j);(this.cell.get(q)||this.cell.set(q,[]).get(q)).push(p)}}}
  at(x,y){const L=this.cell.get(Math.floor(x/6)+','+Math.floor(y/6));if(L)for(const[a,b,t,l,w]of L){const c=Math.cos(t),s=Math.sin(t),u=((x-a)*c+(y-b)*s)/l,v=((y-b)*c-(x-a)*s)/w;if(u*u+v*v<.9)return true}return false}}
// ---------- the shine: worked out over the finished picture, by following each ray of light back up off the ground until it meets something in the picture
export const uniforms=()=>({wm:{value:null},wb:{value:new THREE.Vector4()},lnd:{value:null},pv:{value:new THREE.Matrix4()},wk:{value:new THREE.Color()},wl:{value:0},wn:{value:0}});
export const GLSL=(land,touch)=>`
uniform sampler2D wm;uniform vec4 wb;uniform mat4 pv;uniform vec3 wk;uniform float wl,wn;${land}
float wh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float wv(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(wh(i),wh(i+vec2(1.,0.)),f.x),mix(wh(i+vec2(0.,1.)),wh(i+1.),f.x),f.y);}
vec3 wSky(vec3 r){return mix(wk*1.25,wk*.72,smoothstep(.02,.6,r.y));}
vec3 wetLook(vec3 k,float z,float a){
 float lm=dot(k,vec3(.3,.59,.11));vec3 k1=mix(vec3(lm),k,a>.5?.80:.94)*(wn>.5?vec3(.96,.97,1.):a>.5?vec3(.80,.85,.92):vec3(.92,.95,.99));
 if(z>200.||a<.04)return k1;
 vec4 fp=iv*vec4(u*2.-1.,1.,1.);vec3 dr=fp.xyz/fp.w-cp,P=cp+dr/nf.y*z;vec2 g=(P.xz-wb.xy)*wb.zw;float gh=lh(P.xz);
 vec3 gx=dFdx(P),gy=dFdy(P),gn=normalize(cross(gx,gy));if(abs(P.y-gh)>.38||abs(gn.y)<.80)return k1;
 vec4 w=(g.x<0.||g.y<0.||g.x>1.||g.y>1.)?vec4(0.):texture2D(wm,g);float fd=1.-smoothstep(120.,200.,z),fn=1.-smoothstep(10.,45.,z);
 float n0=wv(P.xz*.55),n1=wv(P.xz*1.9+7.),n2=wv(P.xz*7.3),road=smoothstep(.42,.58,w.g),pud=smoothstep(.40,.47,w.r+(n1-.5)*.34+(n2-.5)*.08)*road;
 vec3 N=normalize(vec3(lh(P.xz-vec2(1.2,0.))-lh(P.xz+vec2(1.2,0.)),2.4,lh(P.xz-vec2(0.,1.2))-lh(P.xz+vec2(0.,1.2))));
 // the ground itself: soaked, so darker and deeper
 vec3 k2=k1*mix(vec3(.74,.80,.74),mix(vec3(.56,.58,.64),vec3(.30,.32,.40),pud),road);
 // rings where the drops land
 float rg=0.;vec2 rn=vec2(0.);if(z<17.){for(int l=0;l<2;l++){float sc=l==0?3.1:5.3;vec2 q=P.xz*sc+float(l)*13.7,id=floor(q);float h=wh(id),t=tm*1.9+h*9.,ph=fract(t),on=step(.52,wh(id+floor(t)*1.7));vec2 e=fract(q)-.5-(vec2(wh(id+floor(t)*3.1),wh(id+floor(t)*5.3))-.5)*.4;float d=length(e),r0=ph*.42,wd=.030+.012*z*.3,b=(1.-smoothstep(0.,wd,abs(d-r0)))*(1.-ph)*on;rg+=b;rn+=e/max(d,.02)*b;}float f0=1.-smoothstep(9.,17.,z);rg*=f0;rn*=f0;}
 vec3 V=normalize(dr);float tw=sin(tm*2.3+P.x*3.)*.5+sin(tm*1.7+P.z*4.1)*.5;
 vec2 rough=(vec2(n2,wv(P.zx*7.3+3.))-.5)*mix(.11,.012,pud)*fn+(vec2(n1,n0)-.5)*mix(.09,.018,pud)+rn*mix(.05,.16,pud)+vec2(tw)*.004*pud;
 vec3 Np=normalize(N+vec3(rough.x,0.,rough.y)),r=reflect(V,Np);r.y=max(abs(r.y),.012);r=normalize(r);
 vec3 R0=wSky(r);
 if(wl<.5&&road+.0>.02){float t=.16,t0=0.;bool hit=false;vec2 hu=vec2(0.);float hz=0.;vec3 o=P+N*(.012+z*.0012);
  for(int i=0;i<${touch?18:26};i++){vec4 q=pv*vec4(o+r*t,1.);if(q.w<.05)break;vec2 s=q.xy/q.w*.5+.5;if(s.x<0.||s.x>1.||s.y>1.||s.y<0.)break;float zs=1./iz(s),dz=q.w-zs;if(dz>0.&&dz<max(.45,(t-t0)*1.6)&&zs<nf.y*.7){float a0=t0,b0=t;for(int j=0;j<${touch?4:5};j++){float md=(a0+b0)*.5;vec4 qm=pv*vec4(o+r*md,1.);vec2 sm=qm.xy/qm.w*.5+.5;if(qm.w>1./iz(sm))b0=md;else a0=md;s=sm;}hit=true;hu=s;break;}t0=t;t*=${touch?'1.42':'1.29'};}
  if(!hit){vec4 q=pv*vec4(P+r*900.,1.);vec2 s=q.xy/q.w*.5+.5;if(q.w>0.&&s.x>0.&&s.x<1.&&s.y>0.&&s.y<1.&&1./iz(s)>nf.y*.7){vec2 e=min(s,1.-s);R0=mix(R0,texture2D(c,s).rgb*(wn>.5?vec3(1.):vec3(.86,.89,.94)),smoothstep(0.,.06,min(e.x,e.y)));}}
  else{vec2 e=min(hu,1.-hu);R0=mix(R0,texture2D(c,hu).rgb*(wn>.5?vec3(1.):vec3(.84,.88,.93)),smoothstep(0.,.05,min(e.x,e.y)));}}
 float c1=max(dot(-V,N),0.),F=mix(.15,.94,pow(1.-c1,2.7));float st=.62+.38*smoothstep(.36,.60,n0*.6+n1*.4);
 F=mix(F*.10,mix(F*.70*st,min(.95,.34+F*1.05),pud),road);
 vec3 o2=mix(k2,R0,F);o2+=(wn>.5?wk*2.2:vec3(.55,.60,.66))*rg*mix(.07,.30,max(road*.6,pud));return mix(k1,o2,fd*a);}
`;
// ---------- an overcast sky: three greys laid over each other with a brushed edge, darkest overhead
export function sky(s){s.material=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,vertexShader:'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec3 p;float h(vec2 q){return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453);}float n(vec2 q,float w){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);float x0=mod(i.x,w),x1=mod(i.x+1.,w);return mix(mix(h(vec2(x0,i.y)),h(vec2(x1,i.y)),f.x),mix(h(vec2(x0,i.y+1.)),h(vec2(x1,i.y+1.)),f.x),f.y);}
void main(){vec3 d=normalize(p);float y=max(d.y,0.),a=atan(d.z,d.x);vec2 q=vec2(a*3.1830989,sqrt(y)*9.);float k=n(q,20.)*.55+n(q*2.3+4.,46.)*.29+n(q*5.1,102.)*.16,e=fwidth(k)+.002;vec3 c=mix(vec3(.80,.835,.86),vec3(.565,.61,.665),smoothstep(0.,.42,y));
c=mix(c,c*vec3(.86,.875,.90),smoothstep(.50-e,.50+e,k)*smoothstep(.03,.12,y));c=mix(c,c*vec3(.84,.855,.885),smoothstep(.60-e,.60+e,k)*smoothstep(.05,.18,y));c=mix(c,min(c*1.10,1.),(1.-smoothstep(.36-e,.36+e,k))*smoothstep(.03,.12,y));c=pow(c,vec3(2.2));gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}`})}
// ---------- the rain in the air: streaks in a box that goes along with you. Each is drawn from where a drop is to where it was a moment ago, so they lean back as you speed up
export function rain(scene,touch,{night=null}={}){const n=touch?520:1500,B=[26,11,26],g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,0,0,1,0,0,1,1,0,-1,1,0]),3));g.setIndex([0,1,2,0,2,3]);const S=new Float32Array(n*4);for(let i=0;i<n*4;i++)S[i]=Math.random();g.setAttribute('s',new THREE.InstancedBufferAttribute(S,4));g.instanceCount=n;
  const U={t:{value:0},o:{value:new THREE.Vector3()},v:{value:new THREE.Vector3()},w:{value:new THREE.Vector3(1.4,-9.5,.7)},hh:{value:1/700},a:{value:1},...(night||{})};
  const m=new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendEquation:THREE.AddEquation,blendSrc:THREE.SrcAlphaFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor,
    vertexShader:`attribute vec4 s;uniform float t,hh;uniform vec3 o,v,w;varying float al;varying float y;varying vec3 col;${night?'uniform sampler2D nMap;uniform vec4 nBox[1],nPar[1];':''}
void main(){vec3 B=vec3(${B.map(q=>q.toFixed(1)).join(',')}),W=w*(.85+.3*s.w);vec3 q=mod(s.xyz*B+W*t-o,B)-B*.5+vec3(0.,1.6,0.);vec3 P=o+q,rel=W-v;float L=.017+.010*s.w;vec4 a=viewMatrix*vec4(P,1.),b=viewMatrix*vec4(P-rel*L,1.);a.z=min(a.z,-.05);b.z=min(b.z,-.05);vec2 d=normalize(b.xy/-b.z-a.xy/-a.z+1e-5);float z=-a.z;vec4 e=mix(a,b,position.y);float wd=max(.0030+.0016*s.w,z*hh*.62);e.xy+=vec2(-d.y,d.x)*position.x*wd;gl_Position=projectionMatrix*e;y=position.y;al=smoothstep(.7,1.6,z)*(1.-smoothstep(9.,13.,z));
${night?'vec2 u=(P.xz-nBox[0].xy)/nBox[0].zw;float E=(u.x<0.||u.y<0.||u.x>1.||u.y>1.)?0.:texture2D(nMap,u).r;E=E*E*nPar[0].x;float q9=E/(E+.9);col=mix(vec3(.05,.055,.11),vec3(.86,.88,.95),q9);al*=.20+.80*q9;':'col=vec3(.70,.755,.81);'}}`,
    fragmentShader:'varying float al,y;varying vec3 col;uniform float a;void main(){float f=al*a*'+(night?'.46':'.54')+'*smoothstep(0.,.25,y)*(1.-.5*y);if(f<.01)discard;gl_FragColor=vec4(col,f);\n#include <colorspace_fragment>\n}'});
  const M=new THREE.Mesh(g,m);M.frustumCulled=false;M.renderOrder=7;M.name='rain';scene.add(M);const l=new THREE.Vector3(1e9,0,0),V=new THREE.Vector3();
  return{mesh:M,step(dt,cam,h){U.t.value=(U.t.value+dt)%1e4;const p=cam.position;if(dt>0&&l.distanceTo(p)<4)V.copy(p).sub(l).divideScalar(dt);else V.set(0,0,0);if(V.length()>40)V.setLength(40);U.v.value.lerp(V,.35);l.copy(p);U.o.value.copy(p);U.hh.value=1/h}}}
// ---------- spray off the tyres: soft brushed wisps that hang behind the kart, and drops flung out of the puddles. Each flies by itself once it is thrown
export function spray(scene,touch,{night=null}={}){const n=touch?170:420,g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3));g.setIndex([0,1,2,0,2,3]);
  const A=new THREE.InstancedBufferAttribute(new Float32Array(n*4),4),V=new THREE.InstancedBufferAttribute(new Float32Array(n*4),4),Z=new THREE.InstancedBufferAttribute(new Float32Array(n*4),4);for(const q of[A,V,Z])q.setUsage(THREE.DynamicDrawUsage);for(let i=0;i<n;i++)A.setW(i,-99);g.setAttribute('p0',A);g.setAttribute('v0',V);g.setAttribute('k0',Z);g.instanceCount=n;
  const U={t:{value:0},...(night||{})},m=new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendEquation:THREE.AddEquation,blendSrc:THREE.SrcAlphaFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneMinusSrcAlphaFactor,
    // p0: where, and when it was thrown. v0: how fast, and how long it lasts. k0: size, how much it grows, 0 wisp or 1 drop, a number of its own
    vertexShader:`attribute vec4 p0,v0,k0;uniform float t;varying vec2 q;varying vec4 k;varying vec3 col;${night?'uniform sampler2D nMap;uniform vec4 nBox[1],nPar[1];':''}
void main(){float a=t-p0.w,L=v0.w;if(a<0.||a>L){gl_Position=vec4(9.,9.,9.,1.);return;}float u=a/L,d=k0.z>.5?a:(1.-exp(-a*2.6))/2.6;vec3 P=p0.xyz+v0.xyz*d;P.y-=(k0.z>.5?4.9:.9)*a*a;P.y=max(P.y,p0.y-.04);float s=k0.x*(1.+k0.y*sqrt(u));vec4 e=viewMatrix*vec4(P,1.);vec3 ve=mat3(viewMatrix)*v0.xyz;vec2 dr=normalize(ve.xy+vec2(0.,.4));
vec2 c=position.xy;if(k0.z>.5){e.xy+=(dr*c.y*2.6+vec2(-dr.y,dr.x)*c.x)*s;}else{float r=k0.w*6.283+a*1.2;e.xy+=mat2(cos(r),sin(r),-sin(r),cos(r))*c*vec2(1.25,.9)*s;}
q=c;k=vec4(u,k0.z,k0.w,smoothstep(1.7,3.3,-e.z));gl_Position=projectionMatrix*e;
${night?'vec2 w=(P.xz-nBox[0].xy)/nBox[0].zw;float E=(w.x<0.||w.y<0.||w.x>1.||w.y>1.)?0.:texture2D(nMap,w).r;E=E*E*nPar[0].x;float x=E/(E+.8);col=mix(vec3(.03,.034,.07),vec3(.80,.81,.86),x);':'col=mix(vec3(.60,.655,.72),vec3(.86,.89,.92),k0.w);'}}`,
    fragmentShader:`varying vec2 q;varying vec4 k;varying vec3 col;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}
void main(){float r=length(q),a;if(k.y>.5)a=(1.-smoothstep(.6,1.,r))*.75;else{float w=n(q*2.3+k.z*40.)*.6+n(q*5.1+k.z*70.+3.)*.4,b=(1.-smoothstep(.15,1.,r))*1.25-(1.-w)*.95;a=(.55*smoothstep(.0,.42,b)+.30*smoothstep(.20,.26,b))*.62;}
a*=(1.-smoothstep(.35,1.,k.x))*smoothstep(0.,.06,k.x)*k.w;if(a<.01)discard;gl_FragColor=vec4(col,a);
#include <colorspace_fragment>
}`});const M=new THREE.Mesh(g,m);M.frustumCulled=false;M.renderOrder=6;M.name='spray';scene.add(M);let j=0,dirty=false;const R=Math.random;
  return{mesh:M,put(x,y,z,vx,vy,vz,life,size,grow,drop){A.setXYZW(j,x,y,z,U.t.value);V.setXYZW(j,vx,vy,vz,life);Z.setXYZW(j,size,grow,drop?1:0,R());j=(j+1)%n;dirty=true},
    // one wheel, once every fortieth of a second or so. w: which way the kart is going (world), q: how fast, 0 to 1
    wheel(x,y,z,wx,wz,q,rear,pud){const r=a=>(R()-.5)*a;if(R()<(rear?.95:.40)*(.15+q))for(let i=0;i<(rear&&!touch?2:1);i++)this.put(x+r(.12),y+.05,z+r(.12),wx*(.30+.25*R())+r(1.1),(.55+R()*1.5)*(.35+q)+(pud?1.1:0),wz*(.30+.25*R())+r(1.1),.32+R()*.35+q*.25,.07+R()*.07+q*.05,2.2+q*2.4,false);
      if(R()<(rear?.7:.4)*q+(pud?1:0))for(let i=0;i<(pud?5:1);i++)this.put(x,y+.04,z,wx*(.35+.4*R())+r(pud?4.2:1.4),1.0+R()*(pud?3.0:1.7)*(.4+q),wz*(.35+.4*R())+r(pud?4.2:1.4),.28+R()*.3,.007+R()*.010,0,true)},
    step(dt){U.t.value+=dt;if(dirty){A.needsUpdate=V.needsUpdate=Z.needsUpdate=true;dirty=false}}}}
