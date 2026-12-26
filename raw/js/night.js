// After dark. The light every lamp throws, and what stands in its way, is worked out beforehand and kept as one small picture of the place seen from above:
// how bright the ground is, and which way the light comes from. The kart's own shadows are worked out live, one for each of the lamps nearest to it.
import * as THREE from 'three';
const SH=globalThis.matchMedia?.('(pointer:coarse)').matches?3:5;   // how many lamps cast the kart's shadow: fewer on a phone
export const NL=8,U={
  nMap:{value:null},nBox:{value:[new THREE.Vector4(0,0,1,1)]},nPar:{value:[new THREE.Vector4(2.2,0,99,1.5)]},   // brightest value; two levels in one picture; height where the upper one starts; how tight the beams are
  nL:{value:[...Array(NL)].map(()=>new THREE.Vector4(0,-99,0,0))},nA:{value:[...Array(NL)].map(()=>new THREE.Vector4(0,-1,0,0))},nK:{value:[new THREE.Vector4(0,-99,0,0)]}};
// lamps: xyz and strength in nL, the way it points and how far down it cuts off in nA. nK: the kart's place and heading
export let GLSL=`
uniform sampler2D nMap;uniform vec4 nBox[1],nPar[1],nL[${NL}],nA[${NL}],nK[1];
float nFall(int i,vec3 W,out vec3 l){vec3 e=nL[i].xyz-W;float D=length(e);l=e/D;float a=-dot(l,nA[i].xyz);return a<=.02||l.y<.02?0.:nL[i].w*pow(a,nPar[0].w)*l.y/(D*D)*40.;}
float nBx(vec3 o,vec3 d,vec3 a,vec3 b){vec3 t0=(a-o)/d,t1=(b-o)/d,m=min(t0,t1),M=max(t0,t1);return step(max(max(max(m.x,m.y),m.z),0.),min(min(M.x,M.y),M.z));}
float nSph(vec3 o,vec3 d,vec3 c,float r){vec3 q=o-c;float b=dot(q,d);return step(dot(q,q)-b*b,r*r)*step(b,0.);}
// does the kart stand between this spot and that lamp? its floor and pods, the seat and driver, the wheel and nose, and the helmet
float nHit(vec3 W,vec3 l){vec3 o=W-nK[0].xyz;float c=cos(nK[0].w),s=sin(nK[0].w);o=vec3(o.x*c-o.z*s,o.y,o.x*s+o.z*c);vec3 d=vec3(l.x*c-l.z*s,l.y,l.x*s+l.z*c)+1e-5;
 float h=max(nBx(o,d,vec3(-.90,.05,-.64),vec3(.86,.20,.64)),nBx(o,d,vec3(-.52,.18,-.34),vec3(-.08,.74,.34)));h=max(h,nBx(o,d,vec3(-.86,.18,-.52),vec3(-.44,.40,.52)));h=max(h,nBx(o,d,vec3(.18,.18,-.17),vec3(.62,.46,.17)));h=max(h,nBx(o,d,vec3(-.28,.70,-.20),vec3(-.08,.84,.20)));return max(h,nSph(o,d,vec3(-.16,.97,0.),.165));}
vec3 nMapAt(vec3 W){vec2 u=(W.xz-nBox[0].xy)/nBox[0].zw;if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)return vec3(0.,.5,.5);if(nPar[0].y>.5)u.y=u.y*.5+(W.y>nPar[0].z?.5:0.);return texture2D(nMap,u).rgb;}
// how much light falls on this spot, for a surface that faces along N
float nLight(vec3 W,vec3 N,float up){vec3 s=nMapAt(W);float E=s.r*s.r*nPar[0].x;vec2 g=(s.gb-.5)*2.;vec3 d=vec3(g.x,sqrt(max(.05,1.-dot(g,g))),-g.y);
 float L=E*mix(.20,1.,clamp(dot(N,d)/max(d.y,.4),0.,1.25));return L*(1.-smoothstep(5.,12.,up));}
float nShade(vec3 W,float L){vec3 q=W-nK[0].xyz;if(dot(q.xz,q.xz)>64.||abs(q.y)>2.2)return L;float k=0.;for(int i=0;i<${SH};i++){vec3 l;float e=nFall(i,W,l);if(e>.004)k+=e*nHit(W+vec3(0.,.012,0.),l);}return max(L-k*(nPar[0].y>1.5?1.5:1.),L*(nPar[0].y>1.5?.42:.10));}
// light laid down in flat steps with a soft-cut edge, cool white over a deep blue dark
vec3 nTone(float L){
// indoors by day: soft light from the roof, grey gloom where it cannot reach
if(nPar[0].y>1.5){float x=pow(L/(L+1.10),1.45)*1.50,f=x*8.,w=clamp(fwidth(f)*1.2,.10,.5),q=(floor(f)+smoothstep(.5-w,.5+w,fract(f)))/8.;x=mix(x,q,.35);vec3 c=mix(vec3(.040,.043,.064),vec3(.215,.220,.268),smoothstep(0.,.26,x));c=mix(c,vec3(.60,.60,.62),smoothstep(.20,.62,x));return mix(c,vec3(1.10,1.10,1.08),smoothstep(.55,1.12,x));}
float x=L/(L+(nPar[0].y>.5?.8:.72))*1.28,f=x*9.,w=clamp(fwidth(f)*1.2,.06,.5),q=(floor(f)+smoothstep(.5-w,.5+w,fract(f)))/9.;x=mix(x,q,.55);vec3 c=mix(vec3(.0085,.0095,.027),vec3(.17,.175,.27),smoothstep(0.,.30,x));c=mix(c,vec3(.74,.71,.70),smoothstep(.22,.62,x));return mix(c,vec3(1.72,1.62,1.40),smoothstep(.58,1.18,x));}
// lamps seen in a shiny floor: drawn out towards you
float nSpec(vec3 W,vec3 N,vec3 V,float p){float s=0.;for(int i=0;i<${NL};i++){vec3 l;float e=nFall(i,W,l);if(e<.001)continue;vec3 e0=nL[i].xyz-W;s+=pow(max(dot(N,normalize(l+V)),0.),p)*nL[i].w*(1.-smoothstep(14.,46.,length(e0)));}return s;}
`;
// a second picture, indoors only: the colour that the hall's own light tubes, windows and screens throw about. The tubes are kept apart from the rest, because they change colour
export const TUBE=new THREE.Color(.08,1,.27);
Object.assign(U,{nGl:{value:null},nGm:{value:new THREE.Vector3(1,1,1)},nSm:{value:new THREE.Color(1,.05,.02)},nTb:{value:TUBE.clone()}});
export let HUE=`
uniform sampler2D nGl;uniform vec3 nGm;uniform vec3 nTb,nSm;
vec3 nHue(vec3 W){vec2 u=(W.xz-nBox[0].xy)/nBox[0].zw;if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)return vec3(0.);u=clamp(u,.004,.996);float f=step(nPar[0].z,W.y),h=max(0.,W.y-f*2.7*step(W.x,-14.55)-2.1);u.y=u.y*.5+f*.5;vec3 a=texture2D(nGl,vec2(u.x*.5,u.y)).rgb;vec2 t=texture2D(nGl,vec2(u.x*.5+.5,u.y)).rg;vec3 q=(a*a*nGm.x+nTb*(t.r*t.r*nGm.y)+nSm*(t.g*t.g*nGm.z))*exp(-h*.40);return q/(1.+.55*max(q.r,max(q.g,q.b)));}
// brighter where the light is, and cooler in the dark than in it
vec3 nMood(vec3 c,float L){if(nPar[0].y>1.5)return c;float x=L/(L+.8);return c*mix(vec3(.74,.90,1.34),vec3(1.06,1.0,.91),smoothstep(.10,.62,x));}
`;
// ---------- blue hour, indoors: ten minutes after sunset. No sun left, only a deep blue sky through the glass with the last of the afterglow low down, and the hall's own lamps doing the work.
// nSun is the two walls with windows in, seen from inside, bright where there is glass: the shiny floor mirrors it
Object.assign(U,{nSun:{value:null},nGn:{value:null}});
export let DUSK='';
// how strongly a light shows in the ground, for a surface facing N, polished (a small) or worn (a large)
const SHINE=`
float glint(vec3 N,vec3 v,vec3 l,float a){vec3 h=normalize(v+l);float nl=max(dot(N,l),0.),nv=max(dot(N,v),.03),nh=max(dot(N,h),0.),vh=max(dot(v,h),0.),a2=a*a,e=nh*nh*(a2-1.)+1.,k=a*.5;return a2/(3.1416*e*e)*(.04+.96*pow(1.-vh,5.))*nl/((nl*(1.-k)+k)*(nv*(1.-k)+k)*4.);}
`;
export function dusk({x,z}){
  // each lamp keeps its pool but dies away sooner, so it gets properly dark between them
  GLSL=GLSL.replace('float E=s.r*s.r*nPar[0].x;','float E=s.r*s.r*nPar[0].x;E*=E/(E+3.)*1.02;');HUE=HUE.replace('return q/(1.+','q*=q/(q+.07);return q/(1.+');
  GLSL=GLSL.replace('vec3(.0085,.0095,.027)','vec3(.0095,.0135,.036)').replace('vec3(.17,.175,.27)','vec3(.155,.18,.30)').replace('vec3(1.72,1.62,1.40)','vec3(1.74,1.59,1.32)');
  DUSK=SHINE+`
const vec3 nDir=vec3(-.60,.27,-.75),nGlow=vec3(0.);
uniform sampler2D nSun;
float nPane(vec2 p,float lay,float b){vec2 u=vec2((p.x+34.)/70.,clamp(p.y/8.5,.002,.998)*.5+lay*.5);return u.x<0.||u.x>1.||p.y<0.||p.y>8.4?0.:texture2D(nSun,u,b).r;}
// the soft blue that the glass gives the floor, the air and whatever stands near it, and a little from the roof lights everywhere
vec3 nBlue(vec3 W){float a=max(0.,W.z-(${z.toFixed(2)})),b=max(0.,W.x-(${x.toFixed(2)}));return vec3(.075,.19,.56)*(exp(-a*.12)*smoothstep(0.,2.5,a)*smoothstep(20.,8.,abs(W.x))+exp(-b*.17)*smoothstep(0.,2.,b)*step(2.3,W.y)*.8)+vec3(.006,.014,.040)*step(2.3,W.y+3.*step(-14.4,W.x));}
`}
// the same hour out of doors: the floodlights rule, each with its own pool that dies away into a deep blue evening, and a breath of rose from where the sun went down
export const WEST=[-.90,0,.43];
export function duskOut(gn){U.nGn.value=gn;
  GLSL=GLSL.replace('vec3(.0085,.0095,.027)','vec3(.010,.0145,.038)').replace('vec3(.17,.175,.27)','vec3(.135,.16,.28)').replace('vec3(1.72,1.62,1.40)','vec3(1.80,1.70,1.50)').replace('float E=s.r*s.r*nPar[0].x;','float E=s.r*s.r*nPar[0].x;E*=E/(E+FALL)*1.12;'.replace('FALL','1.5'));
  DUSK=SHINE+`
const vec3 nDir=vec3(-.86,.30,.41),nGlow=vec3(.085,.034,.030);
uniform sampler2D nGn;
vec3 nBlue(vec3 W){return vec3(.020,.037,.092);}
`}
// ten minutes after sunset: amber on the horizon where it went down, rose and lilac over that, and then blue, deeper and deeper, with long thin clouds still catching the last of it. A new moon and the first star
export function duskSky(s){s.material=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,vertexShader:'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec3 p;float h(vec2 q){return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453);}float n(vec2 q,float w){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);float x0=mod(i.x,w),x1=mod(i.x+1.,w);return mix(mix(h(vec2(x0,i.y)),h(vec2(x1,i.y)),f.x),mix(h(vec2(x0,i.y+1.)),h(vec2(x1,i.y+1.)),f.x),f.y);}
void main(){vec3 d=normalize(p);float y=max(d.y,0.);vec3 g=normalize(vec3(${WEST.join(',')}));float s=dot(normalize(vec3(d.x,1e-4,d.z)),g)*.5+.5,w=s*s*s;
vec3 hz=mix(vec3(.235,.225,.400),vec3(.99,.56,.27),w),lo=mix(vec3(.225,.235,.440),vec3(.80,.36,.40),w),md=mix(vec3(.130,.175,.400),vec3(.400,.300,.540),w*.85),hi=vec3(.075,.115,.330),ze=vec3(.034,.056,.195);
vec3 c=mix(hz,lo,smoothstep(0.,.055,y));c=mix(c,md,smoothstep(.035,.17,y));c=mix(c,hi,smoothstep(.12,.42,y));c=mix(c,ze,smoothstep(.36,.95,y));
float a=atan(d.z,d.x);
// long thin clouds in three flat tones: lit from under towards the sunset, slate the other way
{vec2 q=vec2(a*3.1830989,sqrt(y+.0004)*15.);float k=n(q*vec2(.8,1.),16.)*.52+n(q*vec2(1.7,2.1)+4.,34.)*.30+n(q*vec2(4.1,4.6)+9.,82.)*.18,m=smoothstep(.015,.06,y)*smoothstep(.62,.26,y),v=k*m,e=fwidth(v)+.002;
vec3 k1=mix(vec3(.150,.170,.350),vec3(.66,.33,.44),w*smoothstep(.40,.06,y)),k2=mix(vec3(.215,.225,.420),vec3(1.,.56,.42),w*smoothstep(.34,.04,y));float c1=smoothstep(.505-e,.505+e,v),c2=smoothstep(.575-e,.575+e,v);c=mix(c,k1,c1*.80);c=mix(c,k2,c2*.85);}
{float sy=clamp(d.y,-1.,1.);vec2 u=vec2(a*22.,asin(sy)*22.),i=floor(u);float r=h(i+3.);vec2 o=u-i-vec2(.2+.6*h(i+9.),.2+.6*h(i+17.));o.x*=max(.2,sqrt(1.-sy*sy));float z=.020+.022*h(i+31.),w2=fwidth(u.y);c=mix(c,vec3(.78,.85,1.),(1.-smoothstep(z,z+w2,length(o)))*step(.90,r)*smoothstep(.30,.62,y)*(1.-w*.8)*.75);}
vec3 m=normalize(vec3(-.62,.40,.72));float md2=acos(clamp(dot(d,m),-1.,1.)),mw=fwidth(md2);c+=vec3(.045,.045,.075)*(1.-smoothstep(.10-mw,.10+mw,md2));vec3 m2=normalize(m+vec3(.010,.017,-.004));float mo=(1.-smoothstep(.027-mw,.027+mw,md2))*smoothstep(.0255-mw,.0255+mw,acos(clamp(dot(d,m2),-1.,1.)));c=mix(c,vec3(1.,.97,.88),mo);
vec3 ve=normalize(vec3(-.88,.26,.18));float vd=acos(clamp(dot(d,ve),-1.,1.)),vw=fwidth(vd);c=mix(c,vec3(1.,.98,.92),1.-smoothstep(.0035-vw*.5,.0035+vw,vd));
c=pow(c,vec3(2.2));gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}`})}
// every ordinary material in the scene takes its light from the picture instead of the sun
export function install(o={}){const C=THREE.ShaderChunk;Object.assign(THREE.ShaderLib.lambert.uniforms,U);
  C.lights_pars_begin+=`
#ifdef LAMBERT
${GLSL}${o.hue?HUE:''}${DUSK}
float nKL;
vec3 nAt(vec3 v){return cameraPosition+transpose(mat3(viewMatrix))*(-v);}
#endif
`;
  C.lights_fragment_end+=`
#ifdef LAMBERT
{vec3 B=diffuseColor.rgb,W=nAt(vViewPosition),Nw=normalize(transpose(mat3(viewMatrix))*normal);
#ifdef KARTY
// the kart is lit by the lamps around it, so the light runs over it as it goes by each one
vec3 K0=vec3(nK[0].x,nK[0].y+.4,nK[0].z);float E=nLight(K0,vec3(0.,1.,0.),0.),t=0.,u=0.;for(int i=0;i<${SH};i++){vec3 l;float e=nFall(i,K0,l);t+=e*(.10+.90*max(0.,dot(Nw,l))/max(.35,l.y));u+=e;}
artL=(t+.10*E*(.5+.5*Nw.y))/max(u+.10*E,.02)*.92;nKL=E+.06;
#else
float up=W.y-${(o.y0??0).toFixed(2)},L=nShade(W,nLight(W,Nw,up));reflectedLight.directDiffuse=B*${o.hue?'nMood(nTone(L),L)+(B*1.5+.012)*nHue(W)*(.55+.45*abs(Nw.y))':'nTone(L)'};reflectedLight.indirectDiffuse=vec3(0.);${DUSK?'reflectedLight.directDiffuse+=(B+.006)*nBlue(W)*(.55+.45*abs(Nw.y))+B*nGlow*max(0.,dot(Nw,nDir));':''}
#ifdef NROAD
{vec3 Vv=normalize(cameraPosition-W);float n0=fract(sin(dot(floor(W.xz*34.),vec2(127.1,311.7)))*43758.5453)-.5,vz=vViewPosition.z,fn=1.-smoothstep(5.,16.,vz);
#ifdef NWET
// a soaked road: every lamp is drawn out into a long bright streak towards you
vec2 h8=normalize(-Vv.xz),p8=vec2(-h8.y,h8.x);float up8=Vv.y/max(length(Vv.xz),.03),w1=sin(W.x*7.1+sin(W.z*5.3)*1.7)+sin(W.z*9.7+sin(W.x*6.1)*1.3),w2=n0;vec3 s8=vec3(0.);for(int i=0;i<${NL};i++){vec3 e8=nL[i].xyz-W;float l8=length(e8.xz),al=dot(e8.xz,h8);if(al<.2||l8>60.||nL[i].y<-50.)continue;float ac=dot(e8.xz,p8),y8=up8*al/max(e8.y,.5),wd=.16+.030*l8;ac+=w1*(.035+.012*l8)+w2*(.05+.022*l8);float a8=exp(-ac*ac/(wd*wd)),b8=exp(-ac*ac/(wd*wd*9.)),v8=smoothstep(.22,.85,y8+w1*.05)*(1.-smoothstep(1.4,4.2,y8+w1*.10));s8+=(vec3(1.15,1.12,1.04)*smoothstep(.35,.60,a8)+vec3(.24,.27,.36)*b8)*v8*(1.-smoothstep(30.,60.,l8));}
reflectedLight.directDiffuse+=s8*.62;
#else
${DUSK&&!o.hue?`
// tarmac under the lamps: the stones stand up and glint, the smooth driven line shines, and every ripple has a lit side and a dark one
{float fd=1.-smoothstep(9.,34.,vz);vec2 q1=mat2(.8,.6,-.6,.8)*W.xz;vec4 g0=texture2D(nGn,W.xz*2.3),g1=texture2D(nGn,q1*.47+.3),g2=texture2D(nGn,W.xz*.11+.6);vec2 t1=(g1.rg-.502);t1=vec2(.8*t1.x+.6*t1.y,-.6*t1.x+.8*t1.y);vec2 sl=(g0.rg-.502)*2.9+t1*1.9+(g2.rg-.502)*.8;vec3 Nn=normalize(Nw-vec3(sl.x,0.,sl.y)*fd);
float dk=smoothstep(.16,.05,dot(B,vec3(.3,.6,.1))),al=mix(mix(.17,.32,smoothstep(.36,.66,g1.b*.5+g2.b*.5)),.13,dk*.6);al=sqrt(al*al+.020*(1.-fd));float dn=0.,dd=0.;vec3 sp=vec3(0.);
for(int i=0;i<${NL};i++){vec3 l;float e=nFall(i,W,l);if(e<.002)continue;float D=length(nL[i].xyz-W),f=1.-smoothstep(26.,46.,D);dn+=e*f*max(dot(Nn,l),0.)/max(l.y,.05);dd+=e*f;sp+=vec3(1.,.97,.90)*(e/max(l.y,.12))*f*glint(Nn,Vv,l,al+.05/D);}
float rl=mix(1.,clamp(dn/max(dd,1e-4),.25,2.3),smoothstep(.02,.25,dd));reflectedLight.directDiffuse*=mix(1.,rl,.9);reflectedLight.directDiffuse+=sp*2.6/(1.+2.6*.75*sp.g);}`:`float s=nSpec(W,normalize(Nw+vec3(n0*.10*fn,0.,n0*.07*fn)),Vv,24.);reflectedLight.directDiffuse+=vec3(.46,.50,.62)*(.34*smoothstep(.04,1.,s)+.26*smoothstep(.50,.60,s)+.34*smoothstep(.92,1.02,s))*(L/(L+.10));`}
#endif
}
#endif
#endif
}
#endif
`}
// the lamps that matter just now: nearest to the kart first, then the next ones ahead of the camera
export function nearest(H,k,cam,ok){const x=k.x,z=k.z;for(const h of H)h.d=(h.x-x)**2+(h.z-z)**2;const S=(ok?H.filter(ok):[...H]).sort((a,b)=>a.d-b.d);const f=new THREE.Vector3();cam.getWorldDirection(f);const A=S.slice(0,5),B=S.slice(5).filter(h=>(h.x-cam.position.x)*f.x+(h.z-cam.position.z)*f.z>0).slice(0,NL-5);
  [...A,...B].forEach((h,i)=>{U.nL.value[i].set(h.x,h.y,h.z,h.I??1);U.nA.value[i].set(h.ax,h.ay,h.az,0)});for(let i=A.length+B.length;i<NL;i++)U.nL.value[i].set(0,-99,0,0);U.nK.value[0].set(k.x,k.y,k.z,k.h)}
// glowing points: a hard white middle and two flat rings round it. L: [x,y,z,size in metres,colour,how strong the rings are]
export function glows(scene,L,{far=900}={}){const n=L.length,g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3));g.setIndex([0,1,2,0,2,3]);const P=new Float32Array(n*4),C=new Float32Array(n*4),c=new THREE.Color();L.forEach(([x,y,z,s,col,k=1],i)=>{P.set([x,y,z,s],i*4);c.set(col);C.set([c.r,c.g,c.b,k],i*4)});g.setAttribute('p',new THREE.InstancedBufferAttribute(P,4));g.setAttribute('c',new THREE.InstancedBufferAttribute(C,4));g.instanceCount=n;
  const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendEquation:THREE.AddEquation,blendSrc:THREE.SrcAlphaFactor,blendDst:THREE.OneFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor,
    vertexShader:'attribute vec4 p,c;varying vec2 q;varying vec4 k;void main(){q=position.xy;k=c;vec4 v=viewMatrix*vec4(p.xyz,1.);float z=max(-v.z,.1),s=p.w*(1.+z*.012);v.xy+=q*s*4.;v.xyz*=1.-min(.05,.6/z);gl_Position=projectionMatrix*v;}',
    fragmentShader:'varying vec2 q;varying vec4 k;void main(){float r=length(q)*4.,w=fwidth(r)+.02;if(r>4.)discard;float a=1.-smoothstep(1.-w,1.+w,r),e=max(0.,1.-(r-1.)/3.),b=e*e*e*1.6,d=e*e*.8;vec3 c=mix(k.rgb,vec3(1.),a*.75);gl_FragColor=vec4(c,clamp(a+b*.16*k.a+d*.07*k.a,0.,1.));\n#include <colorspace_fragment>\n}'});
  const o=new THREE.Mesh(g,m);o.frustumCulled=false;o.renderOrder=6;scene.add(o);return o}
// the light tubes' own glow: a strip that always faces you, bright in the middle and gone by the edge
export function tubes(scene,T,w=.42,col=U.nTb){const P=[],Q=[],I=[];T.forEach((t,i)=>{for(const[y,s]of[[t.a-w,-1],[t.a-w,1],[t.b+w,1],[t.b+w,-1]]){P.push(t.x,y,t.z);Q.push(s,(y-(t.a+t.b)/2),(t.b-t.a)/2)}I.push(i*4,i*4+1,i*4+2,i*4,i*4+2,i*4+3)});
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('q',new THREE.Float32BufferAttribute(Q,3));g.setIndex(I);
  const m=new THREE.ShaderMaterial({uniforms:{nTb:col},transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendEquation:THREE.AddEquation,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor,
    vertexShader:`attribute vec3 q;varying vec3 v;void main(){vec3 d=normalize(vec3(cameraPosition.x-position.x,0.,cameraPosition.z-position.z));vec3 p=position+vec3(d.z,0.,-d.x)*q.x*${w.toFixed(2)}+d*.06;v=vec3(q.x*${w.toFixed(2)},q.y,q.z);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader:`varying vec3 v;uniform vec3 nTb;void main(){float r=length(vec2(v.x,max(abs(v.y)-v.z,0.)));float e=max(0.,1.-r/${w.toFixed(2)});gl_FragColor=vec4(nTb*(.30*e*e*e+.55*pow(e,9.)),1.);\n#include <colorspace_fragment>\n}`});
  const o=new THREE.Mesh(g,m);o.frustumCulled=false;o.renderOrder=6;scene.add(o);return o}
// night sky: deep blue, stars, a few thin dark clouds with a pale edge, a moon, and the glow of the town low down on one side
export function sky(s,{glow=[.8,0,.6],moon=[-.55,.42,-.72],wet=false}={}){s.material=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,vertexShader:'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec3 p;float h(vec2 q){return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453);}float n(vec2 q,float w){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);float x0=mod(i.x,w),x1=mod(i.x+1.,w);return mix(mix(h(vec2(x0,i.y)),h(vec2(x1,i.y)),f.x),mix(h(vec2(x0,i.y+1.)),h(vec2(x1,i.y+1.)),f.x),f.y);}
void main(){vec3 d=normalize(p);float y=max(d.y,0.);vec3 g=normalize(vec3(${glow.join(',')}));float gl=max(dot(normalize(vec3(d.x,0.,d.z)),g),0.);vec3 c=mix(vec3(.105,.105,.215),vec3(.045,.050,.135),smoothstep(0.,.26,y));c=mix(c,vec3(.020,.024,.080),smoothstep(.22,.85,y));c+=vec3(.15,.085,.07)*smoothstep(.15,0.,y)*(.25+.75*gl*gl);
float a=atan(d.z,d.x);vec2 q=vec2(a*3.1830989,y*9.);
${wet?'if(false)':''}{vec2 u=vec2(a*22.,asin(clamp(d.y,-1.,1.))*22./max(.35,1.)),i=floor(u);float r=h(i+3.);vec2 o=u-i-vec2(.2+.6*h(i+9.),.2+.6*h(i+17.));o.x*=max(.2,cos(asin(clamp(d.y,-1.,1.))));float z=r>.80?.030+.045*h(i+31.):0.;float w=fwidth(u.y);c=mix(c,vec3(.80,.86,1.),(1.-smoothstep(z,z+w,length(o)))*step(.80,r)*smoothstep(.05,.22,y));}
vec3 m=normalize(vec3(${wet?'0.,-1.,0.':moon.join(',')}));float md=acos(clamp(dot(d,m),-1.,1.)),mw=fwidth(md);c+=vec3(.05,.06,.11)*(1.-smoothstep(.115-mw,.115+mw,md));c+=vec3(.05,.06,.10)*(1.-smoothstep(.07-mw,.07+mw,md));float mo=1.-smoothstep(.034-mw,.034+mw,md);vec3 m2=normalize(m+vec3(.016,.012,.0));float sh=1.-smoothstep(.030-mw,.030+mw,acos(clamp(dot(d,m2),-1.,1.)));c=mix(c,mix(vec3(.95,.94,.86),vec3(.84,.83,.80),sh*.0),mo);
float k=n(q,20.)*.6+n(q*2.4+4.,48.)*.28+n(q*5.5,110.)*.12,hg=smoothstep(.02,.10,y)*smoothstep(.52,.22,y),v=k*hg,e=fwidth(v),cl=smoothstep(.53-e,.53+e,v);c=mix(c,mix(vec3(.125,.132,.25),vec3(.072,.078,.17),smoothstep(.56-e,.56+e,v)),cl*.85);${wet?'{float k9=n(vec2(q.x,sqrt(y)*9.),20.)*.6+n(vec2(q.x,sqrt(y)*9.)*2.4+4.,48.)*.4,e9=fwidth(k9)+.002;c=mix(vec3(.150,.150,.215),vec3(.060,.064,.120),smoothstep(0.,.40,y))+vec3(.16,.10,.07)*smoothstep(.20,0.,y)*(.3+.7*gl*gl);c=mix(c,c*.76,smoothstep(.50-e9,.50+e9,k9));c=mix(c,c*1.22,1.-smoothstep(.36-e9,.36+e9,k9));}':''}c=pow(c,vec3(2.2));gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}`})}
