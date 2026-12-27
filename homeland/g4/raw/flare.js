// What a small camera's lens makes of a lamp after dark, worked out from the two floodlit onboards and the night lap at South Coast that Ben sent on 27 December 2026. "All lights should do this to some extent".
// Nothing here is a stock flare. Each part is there because the films show it:
//  0 the lamp itself, burnt out, and drawn out into a squiggle by the shaking of the kart while the shutter is open (LED lamps flicker, so the squiggle is a string of beads)
//  1 the glow round it, cool at its edge, uneven because the glass is never clean. A lamp just out of the picture still throws this in
//  2,3 the round ghosts beside it: pale discs with a brighter rim, sitting towards the middle of the picture from the lamp, one whole and one only a crescent
//  4,5 their opposite numbers, fainter, on the far side of the middle
//  6 two short scratches on the housing that light up when a strong lamp catches them
//  7 one long soft smear, always at the same slant: the way a glove wiped the glass
//  8 specks of dirt and dried water near the lamp, too close to be sharp, so each one is a little disc
// Drawn at half size into a picture of its own, which the lens stage adds before the exposure, the grain and the rest (film.js)
import * as THREE from 'three';
import {WET} from './conditions.js';
const V3=THREE.Vector3,clamp=(x,a,b)=>x<a?a:x>b?b:x;
const SP=(()=>{let s=4242;const r=()=>(s=(s*16807)%2147483647)/2147483647;return[...Array(26)].map(()=>[(r()*2-1)*2.1,(r()*2-1)*.95,.016+.044*r()*r(),r()])})();
// lit: ask the picture itself whether a lamp is seen to burn (TeamSport, where they hang in shades)
export function flares({LIGHTS,LN,LENSG,nz,low,lit=false}){
  // LIGHTS: {p:[x,y,z], d:[aim]|null, c:[r,g,b], k: strength (a floodlight is 1), core: 0 if it is a tube and not a point, seen: 1 if it only counts while it is in the picture}
  const MAXF=low?4:6,M=LIGHTS.length*2+MAXF*7+2*SP.length,g=new THREE.InstancedBufferGeometry(),q=new THREE.PlaneGeometry(2,2);g.index=q.index;g.setAttribute('position',q.attributes.position);
  const at=(n,w)=>{const a=new THREE.InstancedBufferAttribute(new Float32Array(M*w),w);a.setUsage(THREE.DynamicDrawUsage);g.setAttribute(n,a);return a},iP=at('iP',4),iC=at('iC',4),iS=at('iS',4),u=v=>({value:v});
  const U={...LN,vp:u(new THREE.Matrix4()),v0:u(new THREE.Matrix4()),dp:u(null),nz:u(nz),asp:u(2),am:u(0),tm:u(0),sf:u(.5),uLum:u(lit?1:0)};
  const mat=new THREE.ShaderMaterial({uniforms:U,transparent:true,depthTest:false,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,side:THREE.DoubleSide,vertexShader:`precision highp float;
attribute vec4 iP,iC,iS;uniform mat4 vp,v0;uniform sampler2D dp;uniform float asp,am,sf,tm,uLum;varying vec2 q;varying vec4 c;varying vec4 s;varying vec2 mv,lp;varying float r0;
${LENSG}
vec3 scr(mat4 m,vec3 P){vec4 a=m*vec4(P,1.);if(a.w<.05)return vec3(9.,9.,-1.);return vec3(unbend(a.xy/a.w*tn)/as,a.w);}
void main(){gl_Position=vec4(9.,9.,9.,1.);vec3 a=scr(vp,iP.xyz);if(a.z<0.)return;float k=iC.w,E=iP.w,o=max(abs(a.x),abs(a.y))-1.;if(o>.75)return;
// is it in sight? A few looks at how far away the picture is round about it
float D=iS.y,V=0.,rr=uLum>.5?clamp(.16/D,.0044,.05):.0044;vec2 e=clamp(a.xy,-.985,.985)*.5+.5;for(int i=0;i<5;i++){vec2 w=i<1?vec2(0.):vec2(i<3?-1.:1.,i==1||i==3?-1.:1.)*vec2(rr/asp,rr);vec4 pc=textureLod(dp,e+w,0.);float z=pc.a*64.,h=z>=0.&&(z>D-2.5-D*.03||z>126.)?.2:0.;
// indoors a lamp in a deep shade can be there and not be seen to shine: only what is burning bright in the picture gets a flare
if(uLum>.5)h*=2.*smoothstep(.9,4.,max(pc.r,max(pc.g,pc.b)));V+=h;}V=min(V,1.);
V=mix(V,1.,smoothstep(.0,.16,o)*step(k<7.5?iS.w:0.,.5))*smoothstep(.75,.10,o);if(V*E<.0004)return;
lp=a.xy*vec2(asp,1.);vec3 b=scr(v0,iP.xyz);mv=b.z<0.?vec2(0.):(a.xy-b.xy)*vec2(asp,1.)*sf;float ml=length(mv);if(ml>.35)mv*=.35/ml;
vec2 at=lp;float hs=.1;vec2 sq=vec2(1.);float an=0.;r0=.01;
if(k<.5){r0=clamp(.0046+.078*sqrt(E),.0055,.070);hs=r0*3.2+max(abs(mv.x),abs(mv.y))*.6+am*.030;}
else if(k<1.5){hs=.10+1.05*sqrt(min(E,1.));}
else if(k<2.5){at=lp*.87;hs=.158;}
else if(k<3.5){at=lp*.60;hs=.150;}
else if(k<4.5){at=-lp*.80;hs=.125;}
else if(k<5.5){at=-lp*.36;hs=.050;}
else if(k<6.5){at=vec2(-.42*asp,.25)-lp*.03;hs=.17;an=-1.03;sq=vec2(1.,.42);}
else if(k<7.5){float sd=iS.x<.5?1.:-1.;an=.47;at=lp+vec2(cos(an),sin(an))*.40*sd;hs=.42;sq=vec2(1.,.24);}
else{at=vec2(iS.x*asp/2.1,iS.z);hs=r0=iP.w*0.+iS.w;vec2 z=at-lp;V*=exp(-dot(z,z)*4.2);}
q=position.xy*hs*sq*1.05;s=vec4(hs,iS.x,fract(iS.x*7.31),D);c=vec4(iC.rgb,E*V);float ca=cos(an),sa=sin(an);vec2 p=at+vec2(q.x*ca-q.y*sa,q.x*sa+q.y*ca);if(k>6.5&&k<7.5&&iS.x>.5)q.x=-q.x;
gl_Position=vec4(p/vec2(asp,1.),0.,1.);c.a=k>7.5?E*V:E*V;q=k>1.5&&k<5.5||k>7.5?q/hs:q;r0=k<.5?r0:-k;}`,
  fragmentShader:`precision highp float;uniform sampler2D nz;uniform float am,tm,asp;varying vec2 q;varying vec4 c;varying vec4 s;varying vec2 mv,lp;varying float r0;
void main(){vec3 o=vec3(0.);float k=-r0;
if(r0>0.){float A=0.;for(int i=0;i<16;i++){float t=(float(i)+.5)/16.-.5,h=s.y*40.;vec2 p=mv*t+am*vec2(.0055*sin(t*19.+h+tm*31.),.0125*sin(t*26.+h*1.7+tm*47.));float bd=.30+.70*pow(.5+.5*cos(t*25.),2.);vec2 d=q-p;float r=dot(d,d)/(r0*r0);A+=bd*(exp(-r*3.2)+.10*exp(-r*.75));}
 o=mix(c.rgb,vec3(1.),clamp(.15+c.a*8.,0.,.75))*A/16.*(.35+75.*pow(c.a,.80))*smoothstep(0.,.004,c.a);}
else if(k<1.5){float r=length(q),e=max(0.,1.-r/s.x);float n=texture2D(nz,(q+lp)*.23+.3).b*.6+texture2D(nz,(q+lp)*.71+.1).b*.4,a=atan(q.y,q.x),ry=texture2D(nz,vec2(a*.9+s.y,.37)).g;
 float g=1.5*exp(-r*15.)+.52*exp(-r*6.)*(.55+.9*n)+.17*exp(-r*2.2)*(.35+1.3*smoothstep(.30,.70,n))+.12*exp(-r*7.)*smoothstep(.52,.72,ry);
 o=mix(mix(c.rgb,vec3(1.),.6),c.rgb*vec3(.72,.98,1.),smoothstep(.02,.30,r))*g*e*sqrt(e)*c.a;}
else if(k<5.5){float x=length(q);if(x>1.)discard;float a=atan(q.y,q.x);vec2 tw=mat2(cos(x*2.),-sin(x*2.),sin(x*2.),cos(x*2.))*q;float t=texture2D(nz,tw*.34+k*.17).b*.6+texture2D(nz,vec2(a*.35,x*1.7)).g*.4,d=smoothstep(1.,.93,x),rm=smoothstep(.80,.955,x)*d,tl=dot(q/max(x,.01),normalize(lp+1e-4));
 if(k<2.5)o=c.rgb*vec3(.92,.98,1.)*(d*(.10+.55*smoothstep(.30,.75,t))+rm*(.30+.35*tl))*.13;
 else if(k<3.5)o=c.rgb*vec3(.95,1.,.96)*(rm*smoothstep(-.15,.75,-tl)*1.3+d*.10*smoothstep(-.2,.9,-tl))*.12;
 else if(k<4.5)o=c.rgb*vec3(.86,.90,1.)*(d*.5*smoothstep(.36,.70,t)+rm*.22)*.07;
 else o=c.rgb*vec3(.60,1.,.90)*d*(.4+.6*x)*.08;o*=c.a;}
else if(k<6.5){float w=.5+.5*q.x/.17,l=smoothstep(0.,.25,w)*smoothstep(1.,.55,w),b=.0045+.010*w;o=c.rgb*vec3(.97,1.,.94)*l*(exp(-pow((q.y-.018*w-.012)/b,2.))+.75*exp(-pow((q.y+.022*w+.010)/b,2.))+.10*exp(-q.y*q.y*900.))*.17*c.a;}
else if(k<7.5){float x=(q.x+.42)/.84,w=.012+.055*x,n=texture2D(nz,vec2(q.x*.5+lp.x*.1,q.y*5.+lp.y*.3)).b;o=c.rgb*vec3(.85,.97,1.)*exp(-pow(q.y/w,2.))*pow(max(1.-x,0.),1.4)*smoothstep(0.,.05,x)*(.4+1.1*smoothstep(.35,.65,n))*.55*c.a;}
else{float x=length(q);float d=smoothstep(1.,.80,x),n=texture2D(nz,q*.21+s.y).b;o=c.rgb*(d*(.35+.6*n)+smoothstep(.55,.85,x)*d*.5)*${WET?'.26':'.13'}*c.a;}
gl_FragColor=vec4(o,1.);}`});
  const mesh=new THREE.Mesh(g,mat);mesh.frustumCulled=false;const S=new THREE.Scene();S.add(mesh);const prev=new THREE.Matrix4(),vp=new THREE.Matrix4(),f=new V3(),b=new V3();let first=true,seen=0;
  const api={scene:S,mat,k:1,
    // cam: the lens (its matrix without the jitter in `P`); depth: the finished frame; run: on the helmet; am: how hard it shakes; open: how much of the time between two pictures the shutter is open
    step(cam,P,depth,{asp,am=0,run=true,open=.5,t=0}){vp.multiplyMatrices(P,cam.matrixWorldInverse);U.vp.value.copy(vp);U.v0.value.copy(first?vp:prev);prev.copy(vp);first=false;U.dp.value=depth;U.asp.value=asp;U.am.value=run?am:0;U.sf.value=open;U.tm.value=t%50;
      const e=cam.matrixWorld.elements,cx=e[12],cy=e[13],cz=e[14];f.set(-e[8],-e[9],-e[10]);let n=0;const A=[];
      const add=(l,E,k,x=l.id,y=l.D,z=0,w=l.seen?1:0)=>{const i=n++;iP.array[i*4]=l.p[0];iP.array[i*4+1]=l.p[1];iP.array[i*4+2]=l.p[2];iP.array[i*4+3]=E;iC.array[i*4]=l.c[0];iC.array[i*4+1]=l.c[1];iC.array[i*4+2]=l.c[2];iC.array[i*4+3]=k;iS.array[i*4]=x;iS.array[i*4+1]=y;iS.array[i*4+2]=z;iS.array[i*4+3]=w};
      for(let i=0;i<LIGHTS.length;i++){const l=LIGHTS[i],x=l.p[0]-cx,y=l.p[1]-cy,z=l.p[2]-cz,D=Math.sqrt(x*x+y*y+z*z)+.01,co=(x*f.x+y*f.y+z*f.z)/D;if(co<.12)continue;const w=l.d?-(x*l.d[0]+y*l.d[1]+z*l.d[2])/D:1,lobe=!l.d?1:lit?.12+.88*clamp((w-.30)/.35,0,1):.30+.70*clamp((w+.15)/.95,0,1);l.D=D;l.id??=(i*.6180339)%1;l.E=l.d?l.k*lobe/(1+D*D/150):l.k*.30/(.25+D*D/9e4);if(l.E>.0015)A.push(l)}
      A.sort((a,b)=>b.E-a.E);for(const l of A){if(l.core!==0)add(l,l.E,0);if(l.E>.008)add(l,l.E,1)}
      for(let i=0;i<Math.min(MAXF,A.length);i++){const l=A[i],E=l.E*clamp((l.E-(A[MAXF]?.E||0))/(l.E*.4),0,1);if(E<.01)continue;add(l,E,2);add(l,E,3);add(l,E,4);add(l,E,5);add(l,E,7,l.id);if(run){if(i<2)add(l,E,6);if(i<2)for(const s of SP)add(l,E,8,s[0],l.D,s[1],s[2])}}
      seen=n;g.instanceCount=n;iP.needsUpdate=iC.needsUpdate=iS.needsUpdate=true},get n(){return seen}};
  return api}
// the lamps that are not floodlights still have to be there to be seen: a bright point each, never smaller than a dot
export function points(LIGHTS){const L=LIGHTS.filter(l=>!l.d),n=L.length,g=new THREE.InstancedBufferGeometry(),q=new THREE.PlaneGeometry(2,2),a=new Float32Array(n*3),b=new Float32Array(n*3);g.index=q.index;g.setAttribute('position',q.attributes.position);L.forEach((l,i)=>{a.set(l.p,i*3);b.set(l.c.map(x=>x*(.6+9*Math.sqrt(l.k))),i*3)});g.setAttribute('iA',new THREE.InstancedBufferAttribute(a,3));g.setAttribute('iB',new THREE.InstancedBufferAttribute(b,3));g.instanceCount=n;
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({side:THREE.DoubleSide,vertexShader:`attribute vec3 iA,iB;varying vec2 q;varying vec3 c;varying float d;void main(){vec3 v=cameraPosition-iA;d=length(v);v/=d;vec3 r=normalize(cross(vec3(0.,1.,0.),v)),u=cross(v,r);float s=.07+d*.0011;c=iB;q=position.xy;gl_Position=projectionMatrix*viewMatrix*vec4(iA+(r*position.x+u*position.y)*s+v*.15,1.);}`,fragmentShader:`precision highp float;varying vec2 q;varying vec3 c;varying float d;void main(){float r=dot(q,q);if(r>1.)discard;gl_FragColor=vec4(c*(1.-.5*r),min(d/64.,1.99));}`}));m.frustumCulled=false;m.name='farheads';m.userData.keep=1;m.material.userData.raw=1;return m}
