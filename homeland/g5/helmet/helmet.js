// Helmet cam (beta): TeamSport Bournemouth as a small camera on a kart driver's helmet would film it.
// Only loaded when that view is chosen. It takes over the materials, the light, the camera and the picture; the driving and the timing are not touched.
import * as THREE from 'three';
import {LOOKS,outside,shots} from '../raw/rig.js';
import {cockpit,COCKV,cockF} from '../raw/cockpit.js';
import {alfano} from '../raw/honda.js';
import {feel} from '../raw/pad.js';
const HONDA=!!window.RAW_HONDA;   // Zach's own kart, chosen in Settings: it sits lower, so the camera does too
import {tsScreen} from '../raw/tsscreen.js';
import {model} from '../raw/pack.js';
import {rings} from './rings.js';
const D='helmet/',V3=THREE.Vector3,clamp=(x,a,b)=>x<a?a:x>b?b:x,lerp=(a,b,k)=>a+(b-a)*k;
// every effect has a dial. Press G (or tap with three fingers) to see them
export const DIAL={ // name, where it starts, lowest, highest
 tilt:['Camera tilt',0.095,-.15,.50],high:['Camera height',-0.04,window.RAW_HONDA?-.22:-.45,.20],view:['Lens width',1.03,.7,1.3],lens:['Fisheye bend',0.748,0,1.5],vig:['Vignette',0.803,0,1],fringe:['Colour fringing',0.647,0,1],centre:['Sharp middle',0.633,0,.9],soft:['Soft edges',0.604,0,1],glare:['Lamp glare',1.609,0,4],smudge:['Smudges on the lens',1,0,5],
 blur:['Motion blur',1.797,0,3],edgeblur:['Extra blur at the edges',0.802,0,1],shake:['Vibration',1.496,0,3],neck:['Head movement',1.511,0,2.5],turn:['Looking into corners',1,0,2],wobble:['Rolling shutter',1,0,5],
 ev:['Exposure',0.796,-2,2],auto:['Auto exposure',0.357,0,1],punch:['Contrast',1,0,2.5],sat:['Colour',0.805,0,2],warm:['Warmth',0.096,-1,1],grain:['Film grain',0.298,0,1],gsize:['Grain size',0.202,0,1],noise:['Noise in the shadows',2.51,0,5],sharp:['Sharpening',1.5,0,4],crush:['Video compression',0.987,0,5],
 clear:['Clear middle',.45,0,1],polish:['Floor shine',0.829,.2,2],relief:['Floor bumps',1,0,2]};
// the action camera, in the hall (Settings, Camera): wider and more bent, a sharp middle with soft fringed edges, a shutter that is still slow because it is dark, and an exposure that hunts between the lamps. The first camera is not touched by any of this
const said=(k,d)=>{try{return JSON.parse(localStorage.getItem('raw.clay.'+k)??'null')??d}catch(e){return d}};
const CAM=said('cam','classic')==='action'&&said('track','cp')==='bm'?1:0;
if(CAM)for(const[k,v]of Object.entries({view:1.12,lens:1.02,vig:.34,fringe:.52,centre:.50,soft:.72,glare:1.25,smudge:.45,blur:1.45,edgeblur:.72,wobble:1.6,auto:.66,punch:1.14,sat:.90,warm:.0,grain:.25,noise:2.1,sharp:1.6,crush:.80}))DIAL[k][1]=v;
const dec=(s,T)=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return T?new T(u.buffer):u};
const gun=async(s,T)=>new T(await new Response(new Blob([dec(s)]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());

// ---------- the light, shared by everything
const LIGHT=`
uniform highp sampler3D air;uniform sampler2D nz;uniform samplerCube env;uniform float uLv,uEnv;uniform vec4 uClip;uniform vec3 zn;
#ifdef MAINP
const float uPass=0.;
#else
uniform float uPass;
#endif

uniform sampler2D sh0,sh1;uniform mat4 sm0,sm1;uniform vec4 sl0,sl1;uniform vec4 kt;uniform vec3 kp;uniform vec4 lp[4];
#define PI 3.14159265
vec3 dc(vec3 e){vec3 p=pow(e,vec3(2.2));return p/max(1.-p,vec3(.004));}
vec3 lin(vec3 c){return c*c*(c*.305+.682)+c*.0125;}
float hsh(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float zone(vec3 P){return mix(P.y>2.55?zn.z:zn.y,zn.x,smoothstep(-16.,-12.4,P.x));}
vec3 airAt(vec3 P,float d){vec3 u=vec3((P.x+32.5)/61.,(P.z+25.5)/51.,(d*4.+clamp(uLv,0.,3.)+.5)/24.);return dc(texture(air,u).rgb)*zone(P);}
vec3 amb(vec3 P,vec3 n){vec3 w=n*n;return airAt(P,n.x>0.?0.:1.)*w.x+airAt(P,n.y>0.?2.:3.)*w.y+airAt(P,n.z>0.?4.:5.)*w.z;}
float ggx(vec3 n,vec3 v,vec3 l,float a){vec3 h=normalize(v+l);float nh=max(dot(n,h),0.),nl=max(dot(n,l),0.),nv=max(dot(n,v),.02),a2=a*a,d=nh*nh*(a2-1.)+1.;return a2/(PI*d*d)*nl/(4.*mix(nl*nv,.5*(nl+nv),.35)+.02);}
vec3 envR(vec3 r,float ro){return uEnv>.5?min(textureLod(env,r,clamp(ro*7.,0.,5.5)).rgb,vec3(60.)):vec3(0.);}
float fres(float nv,float f0,float ro){return f0+(max(1.-ro,f0)-f0)*pow(1.-clamp(nv,0.,1.),5.);}
// shadows of the kart, soft because a lamp has a size
float lit(sampler2D s,mat4 m,vec3 P,vec3 n,float soft){vec4 q=m*vec4(P+n*.012,1.);if(q.w<=0.)return 1.;vec3 c=q.xyz/q.w*.5+.5;if(any(lessThan(c.xy,vec2(.01)))||any(greaterThan(c.xy,vec2(.99))))return 1.;
 float a=hsh(gl_FragCoord.xy)*6.283,k=0.;const int T=SHT;for(int i=0;i<T;i++){float r=sqrt((float(i)+.5)/float(T)),t=a+float(i)*2.39996;vec2 o=vec2(cos(t),sin(t))*r*soft;k+=step(c.z-.00025,texture2D(s,c.xy+o).r);}return k/float(T);}
// how much a lamp gives here, in the same units as the baked light
float give(vec4 L,vec3 P,vec3 n){vec3 e=L.xyz-P;float d2=dot(e,e),d=sqrt(d2);vec3 l=e/d;return L.w/(PI*PI)*max(dot(n,l),0.)*max(l.y,0.)/d2;}
// take away from the baked light what the kart is standing in the way of
vec3 stood(vec3 B,vec3 P,vec3 n,float soft){vec3 b=B;float t=max(B.r,max(B.g,B.b))+1e-4,g0=min(give(sl0,P,n),t*.7),g1=min(give(sl1,P,n),t*.7),k=1.;if(g0>.002)k-=g0/t*(1.-lit(sh0,sm0,P,n,soft));if(g1>.002)k-=g1/t*(1.-lit(sh1,sm1,P,n,soft));return b*max(k,.10);}
// under and beside the kart less of the hall can be seen
float under(vec3 P){vec2 d=P.xz-kt.xy;if(abs(P.y-kp.y)>.5||dot(d,d)>9.)return 1.;vec2 q=vec2(d.x*kt.z+d.y*kt.w,-d.x*kt.w+d.y*kt.z);q.x-=.02;vec2 b=abs(q)-vec2(.74,.42);float s=length(max(b,0.))+min(max(b.x,b.y),0.);float a=mix(.10,1.,smoothstep(-.22,.12,s))*mix(.62,1.,smoothstep(0.,.75,s));
 // the low strip round it: a tight dark line where it hangs just clear of the floor, dimmer inside than out
 {float e=(length(vec2(max(q.x-.58,0.)/.645,q.y/.662))-1.)*.65;e=max(e,-.80-q.x);a*=1.-.62*exp(-e*e/(e<0.?.012:.0022));a*=mix(.70,1.,smoothstep(-.06,.10,e));}
 for(int i=0;i<4;i++){vec2 w=q-vec2(i<2?.66:-.495,(i==0||i==2)?.48:-.48);w=abs(w)-vec2(.03,.05);a*=mix(.30,1.,smoothstep(0.,.10,length(max(w,0.))));}return a;}

#ifdef MAINP
#define clipIt(P)
#else
void clipIt(vec3 P){if(uPass>.5&&uPass<1.5&&dot(uClip.xyz,P)<uClip.w)discard;}
#endif

`;
const VS_=`varying vec3 vP;`;
// the hall's own lights, each a short bright line. ga: one end and how thick; gb: the other end and how much it counts just now; gc: its strength and colour
const LAMPS_=`uniform vec4 ga[NG],gb[NG];uniform vec3 gc[NG];
// what they add as shine (returned) and how much brighter or darker the relief makes the plain light (rel)
vec3 streaks(vec3 P,vec3 g,vec3 n,vec3 V,float al,float nv,out float rel){vec3 r=reflect(-V,n),s=vec3(0.);float d1=.02,d0=.02;for(int i=0;i<NG;i++){if(gb[i].w<=0.)continue;vec3 a=ga[i].xyz-P,b=gb[i].xyz-P,e=b-a;float re=dot(r,e),q=clamp((dot(r,a)*re-dot(a,e))/max(dot(e,e)-re*re,1e-3),0.,1.);vec3 l=a+e*q;float up=dot(l,g);if(up<.05)continue;
 float o=1.;if(ga[i].y>2.75&&P.y<2.5){float x=P.x+(ga[i].x-P.x)*(2.6-P.y)/(ga[i].y-P.y);o=smoothstep(-14.9,-13.9,x);}o*=gb[i].w;
 vec3 l0=normalize(l);float k0=gc[i].g*o/dot(l,l);d0+=k0*max(dot(g,l0),0.);d1+=k0*max(dot(n,l0),0.);
 vec3 c=dot(l,r)*r-l;l+=c*clamp(ga[i].w/max(length(c),1e-4),0.,1.);float D2=dot(l,l);l*=inversesqrt(D2);vec3 h=normalize(l+V);float nh=max(dot(n,h),0.),vh=max(dot(V,h),0.),a2=al*al,k=nh*nh*(a2-1.)+1.,D=a2/(PI*k*k)*(.042+.958*pow(1.-vh,5.))/(4.*max(nv,.08)+.10);s+=gc[i]*(D/D2*o*smoothstep(0.,.15,dot(g,l)));}
 rel=clamp(d1/d0,.35,1.9);return s/(1.+max(s.r,max(s.g,s.b))*.16);}
`;
// the floor's shine. Every light in the hall counts. The plan round the camera is cut into slices like a cake, and each slice carries a list of the lights that can
// shine back along it (which light, its bearing, how wide its shine spreads, how much it counts), so a spot on the floor only asks the few that matter to it
const FLOORL_=`uniform highp sampler2D tg,ts;
vec3 shine(vec3 P,vec3 g,vec3 n,vec3 V,float al,float nv){vec3 r=reflect(-V,n),s=vec3(0.);float az=atan(P.z-cameraPosition.z,P.x-cameraPosition.x);int c=int(floor((az/6.2831853+.5)*float(NS)));c=clamp(c,0,NS-1);
for(int i=0;i<NK;i++){vec4 q0=texelFetch(ts,ivec2(i,c),0);if(q0.w<=0.)break;float da=abs(az-q0.y);da=min(da,6.2831853-da);float wi=smoothstep(1.,.5,da/q0.z)*q0.w;if(wi<=0.)continue;
 int id=int(q0.x+.5);vec4 A=texelFetch(tg,ivec2(0,id),0);vec3 B=texelFetch(tg,ivec2(1,id),0).xyz,C=texelFetch(tg,ivec2(2,id),0).rgb,a=A.xyz-P,b=B-P,e=b-a;float re=dot(r,e),q=clamp((dot(r,a)*re-dot(a,e))/max(dot(e,e)-re*re,1e-3),0.,1.);vec3 l=a+e*q;if(dot(l,g)<.05)continue;
 float o=wi;if(A.y>2.75&&P.y<2.5){float x=P.x+(A.x-P.x)*(2.6-P.y)/(A.y-P.y);o*=smoothstep(-14.9,-13.9,x);}
 vec3 c1=dot(l,r)*r-l;l+=c1*clamp(A.w/max(length(c1),1e-4),0.,1.);float D2=dot(l,l);l*=inversesqrt(D2);vec3 h=normalize(l+V);float nh=max(dot(n,h),0.),vh=max(dot(V,h),0.),a2=al*al,k=nh*nh*(a2-1.)+1.,D=a2/(PI*k*k)*(.042+.958*pow(1.-vh,5.))/(4.*max(nv,.08)+.10);s+=C*(D/D2*o*smoothstep(0.,.15,dot(g,l)));}
return s/(1.+max(s.r,max(s.g,s.b))*.16);}
// how much brighter or darker the relief makes the plain light, from the lamps close by
float lift(vec3 P,vec3 g,vec3 n){float d1=.02,d0=.02;for(int i=0;i<NG;i++){if(gb[i].w<=0.)continue;vec3 l=(ga[i].xyz+gb[i].xyz)*.5-P;float D2=dot(l,l),o=1.;l*=inversesqrt(D2);if(ga[i].y>2.75&&P.y<2.5){float x=P.x+l.x/max(l.y,.05)*(2.6-P.y);o=smoothstep(-14.9,-13.9,x);}float k0=gc[i].g*o*gb[i].w/D2;d0+=k0*max(dot(g,l),0.);d1+=k0*max(dot(n,l),0.);}return clamp(d1/d0,.35,1.9);}
`;
// ---------- the two floors
const FLOORV=`varying vec3 vP;varying vec3 vN;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vN=normal;gl_Position=projectionMatrix*viewMatrix*w;}`;
const FLOORF=`precision highp float;varying vec3 vP,vN;uniform sampler2D ta,tn,tl,td,td2,rf;uniform vec4 box;uniform vec2 px,pf;uniform vec4 rw,pl;uniform float polish,uFar,rk,rlf;
${LIGHT}
${LAMPS_}
${FLOORL_}
void main(){vec3 V=cameraPosition-vP;float d=length(V);V/=d;
${'' /* underside of the ply is another material's business */}
vec2 uv=(vP.xz-box.xy)/box.zw,lu=(vP.xz+vec2(33.,29.))/vec2(67.,59.);vec3 c=lin(texture2D(ta,uv).rgb);vec3 t=texture2D(tn,uv).rgb;float ro=t.r;vec2 sl=(t.gb-.502)*vec2(.77,.77);
float near=1.-smoothstep(3.,WOODF,d);vec2 p=vP.xz;
#if WOOD
vec3 n1=texture2D(nz,p*vec2(1.7,.16)).rgb,n2=texture2D(nz,p*vec2(.31,.11)+.3).rgb,n3=texture2D(nz,p*3.1).rgb;c*=1.+((n1.g-.5)*.20+(n3.g-.5)*.12)*near+(n2.b-.5)*.12;ro+=.05+(n2.b-.5)*.30+(n1.g-.5)*.10*near;sl+=(n1.rg-.5)*vec2(.022,.008)*near;
#else
float bare=smoothstep(.36,.52,ro);vec2 q=mat2(.8,.6,-.6,.8)*p;{float bl=smoothstep(.02,.30,(c.b-c.r)/max(c.b,.02)-.18);if(bl>.01&&bl<.995&&near>.01){float k=texture2D(nz,q*1.35+.11).b*.5+texture2D(nz,p*4.3).g*.3+texture2D(nz,q*11.).b*.2,m=smoothstep(-.05,.05,bl-.5+(k-.5)*1.1);vec3 pc=vec3(.018,.115,.315),cc=vec3(.215,.205,.190);c=max(c+(m-bl)*(pc-cc)*near,vec3(.01));c*=1.-.13*near*(1.-abs(2.*clamp(smoothstep(-.11,.11,bl-.5+(k-.5)*1.1),0.,1.)-1.));}}vec3 g1=texture2D(td,p*.83).rgb*2.,g2=texture2D(td2,q*1.1).rgb*2.,n1=texture2D(nz,q*1.9).rgb,n2=texture2D(nz,p*.17).rgb,n3=texture2D(nz,q*.55+.4).rgb;
c*=mix(vec3(1.),mix(g1,g2,bare),near);c*=1.+(n2.b-.5)*.20+(n3.b-.5)*.16;c*=1.+n1.r*.025*near;{float lm=dot(c,vec3(.3,.59,.11)),bw=smoothstep(.02,.10,c.b-c.r);c=mix(mix(vec3(lm)*vec3(.985,1.,.985),c,.42),c,bw);}
ro+=(n2.b-.5)*.20+(n3.b-.5)*.18+(g1.g-1.)*.22*near+n1.r*.03*near;sl+=(n1.gb-.5)*.014*near*(1.+3.*bare)+(n3.bg-.5)*vec2(.012,.008);
#endif
ro=clamp((ro-.055)/max(polish,.05),.10,.95);sl*=1.-smoothstep(12.,34.,d);
vec3 n=normalize(normalize(vN)-vec3(sl.x,0.,sl.y));vec3 g=normalize(vN);if(dot(g,V)<0.){g=-g;n=-n;}
vec3 L=dc(texture2D(tl,lu).rgb)*zone(vP);float un=under(vP);
if(uPass<.5)L=stood(L,vP,vec3(0.,1.,0.),SOFT);L*=un;L*=clamp(1.+dot(sl,vec2(.6,.8))*3.,.4,1.8);
float nv=max(dot(n,V),.0);vec3 o=c*L*.92;
// polish: what stands on the floor and hangs above it, upside down, sharper close to where it touches
if(uPass<1.5){float F=fres(nv,.042,ro)*.64;vec3 R=vec3(0.);float on=rk*(1.-smoothstep(.10,.30,abs(dot(pl.xyz,vP)-pl.w)));vec3 r=reflect(-V,n);r.y=abs(r.y);
 if(uPass<.5&&on>0.){vec2 s=gl_FragCoord.xy*pf*rw.zw+rw.xy;vec2 off=-sl*vec2(.30,.6)/max(d*.35,.6);float h0=textureLod(rf,s,2.5).a,far=clamp(h0*64.,.02,60.);float w=(ro*ro*1.45+.008)*(far/(far+d));w=max(w,.0012);float lod=clamp(log2(w/px.y*.75*REFK),0.,6.);vec3 a=vec3(0.);float W=0.;
  for(int i=0;i<RT;i++){float f=(float(i)+.5)/float(RT)*2.-1.,k=exp(-f*f*2.2);vec2 z=s+off+vec2(f*w*.12,f*w*1.15);a+=min(textureLod(rf,z,lod).rgb,vec3(42.))*k;W+=k;}R=a/W;}
 if(on<1.){vec3 e=envR(r,ro);R=mix(e*.8,R,on);}
 #if WOOD
 F*=.20;
 #endif
 o=o*(1.-F)+R*F*mix(.35,1.,un);
 if(uPass<.5){float fd=1.-smoothstep(7.,26.,d);vec2 rs=sl*1.7;{float q9=length(rs);rs*=.095*tanh(q9/.12)/max(q9,1e-4);}
 #if WOOD
 vec3 g3=texture2D(nz,p*vec2(9.,.7)).rgb;rs+=(g3.rg-.5)*vec2(.16,.03)*near;float al=mix(.36,clamp(ro*ro*1.4,.22,.66),.55);
 #else
 vec2 p2=mat2(.8,.6,-.6,.8)*p,p3=mat2(.34,.94,-.94,.34)*p;vec3 g3=(texture2D(nz,p2*7.3).rgb+texture2D(nz,p3*4.9+.2).rgb)*.5,g4=(texture2D(nz,p3*2.17+.4).rgb+texture2D(nz,p2*1.31+.7).rgb)*.5;g3=(g3-.5)*1.35+.5;g4=(g4-.5)*1.35+.5;rs+=((g3.gb-.5)*.17*near+(g4.rg-.5)*.10*fd)*(.45+1.3*smoothstep(.22,.5,ro));float al=mix(.10,clamp(ro*ro*1.35,.035,.46),.72);
 #endif
 rs*=fd*rlf;vec3 ns=normalize(vec3(-rs.x,1.,-rs.y)+vec3(vN.x,0.,vN.z)/max(vN.y,.5));{vec3 dn=fwidth(ns);float va=min(.10,dot(dn,dn)*.30);al=sqrt(al*al+va);}float rel=lift(vP,g,ns);vec3 st=shine(vP,g,ns,V,al,nv);o*=mix(1.,rel,.85*fd);
 #if WOOD
 st*=.62;
 #endif
 o+=st*mix(.35,1.,un)*polish*GSTR;}}
gl_FragColor=vec4(o,d/64.);}`;
// ---------- the building
const HALLV=`attribute vec4 pk;attribute vec2 u2;attribute vec2 l2;attribute vec4 cl;varying vec3 vP,vC;varying vec2 vU,vL;varying float vK;
void main(){vP=pk.xyz*40.;vK=floor(pk.w*32767.+.5);vU=u2*80.;vL=l2;vC=cl.rgb*cl.rgb;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`;
const HALLF=`precision highp float;varying vec3 vP,vC;varying vec2 vU,vL;varying float vK;uniform sampler2D tl;uniform float time;uniform vec3 tube,simc;
${LIGHT}
${LAMPS_}
uniform sampler2D th,tv;
float ln(float v,float p,float w){float f=fwidth(v);return (1.-smoothstep(w,w+f*1.3,abs(fract(v/p+.5)-.5)*p))*clamp(1.-f/(p*.4),0.,1.);}
vec3 race(vec2 p,float sd){float hz=.56,d=hz-p.y;vec3 c=mix(vec3(.62,.80,.98),vec3(.16,.42,.88),smoothstep(hz,1.,p.y));if(d>0.){float z=.09/(d+.006),x=(p.x-.5-.1*sin(time*.5+sd)*d)/(d*1.35),b=step(.5,fract(z*1.3+time*3.6));c=mix(vec3(.10,.30,.08),vec3(.13,.36,.10),b);c=mix(c,mix(vec3(.75,.04,.05),vec3(.9),b),step(abs(x),1.16));c=mix(c,vec3(.13),step(abs(x),1.));}return c;}
void main(){clipIt(vP);int K=int(vK+.5);
#ifdef FENCE
if(K==13){vec2 g=abs(fract(vU/.115)-.5)*.115,f=fwidth(vU);float a=max(1.-smoothstep(.005,.005+f.x,.0575-g.x),1.-smoothstep(.005,.005+f.y,.0575-g.y));if(max(f.x,f.y)>.05){if(hsh(gl_FragCoord.xy)>.16)discard;}else if(a<.45)discard;}
#endif

vec3 dx=dFdx(vP),dy=dFdy(vP),n=normalize(cross(dx,dy)),V=cameraPosition-vP;float d=length(V);V/=d;if(dot(n,V)<0.)n=-n;vec3 gn=n;
vec3 T=normalize(vec3(-n.z,0.,n.x)+vec3(1e-4,0.,0.)),B=cross(n,T);
float near=1.-smoothstep(4.,18.,d);vec3 a1=texture2D(nz,vU*.21).rgb,a2=texture2D(nz,vU*1.3+.37).rgb,a3=texture2D(nz,vU*vec2(.55,.09)+.2).rgb,a4=texture2D(nz,vec2(vU.x*1.7,vU.y*.13)).rgb;
vec3 c=vC,E=vec3(0.);float ro=.62,f0=.04;vec2 b=vec2(0.);
if(K==1){                       // painted brick, two coats of white over old dirt
 float rw=floor(vU.y/.15),a=vU.x+mod(rw,2.)*.225,h=hsh(vec2(floor(a/.45),rw));float mx=max(ln(vU.y,.15,.007),ln(a,.45,.007));c=vec3(.62,.615,.585)*(1.+.10*(h-.5));c*=1.-.42*mx;c*=1.+.22*(a1.b-.5)+.20*(a2.g-.5)*near;
 float ed=(fract(vU.y/.15+.5)-.5);b.y=-sign(ed)*.5*smoothstep(.16,.03,abs(ed))*near;b+=(a2.gb-.5)*.35*near;
 float gr=smoothstep(1.3,.0,vP.y)*step(vP.y,2.6);c=mix(c,vec3(.10,.095,.088),gr*smoothstep(.30,.72,a1.b)*.6);c*=1.-.22*smoothstep(.56,.80,a4.b);c=mix(c,c*vec3(.80,.72,.55),smoothstep(.55,.70,a1.b)*.55);c=mix(c,vec3(.33,.24,.18),smoothstep(.72,.76,a2.g*.6+a1.b*.4)*.8);ro=.55;}
else if(K==2){                  // the barrier: thick dark rubber board, bolted. Scarred where karts hit it, rubbed smooth where they lean on it
 vec3 ht=texture2D(th,vec2((vP.x+33.)/67.,clamp((vP.z+29.)/59.,.002,.998)*.5+(vP.y>2.2?.5:0.))).rgb;float hs=ht.r,hp=ht.g;
 float t=vU.y,h=hsh(vec2(floor(vU.x/4.8),3.)),j=ln(vU.x,4.8,.007);c=mix(vec3(.029,.031,.030),vec3(.036,.038,.036),h)*(1.+.35*(a1.b-.5));
 float s1=texture2D(nz,vec2(vU.x*.055,t*1.9+h)).b,s2=texture2D(nz,vec2(vU.x*.17+.3,t*4.7)).g,s3=texture2D(nz,vec2(vU.x*.62,t*9.+h)).r,s4=texture2D(nz,vec2(vU.x*.09+.7,t*3.1+.4)).g,s5=texture2D(nz,vec2(vU.x*1.9,t*1.9)).b,zone=smoothstep(.02,.07,t)*(1.-smoothstep(.27,.40,t));
 float ru=smoothstep(.50,.66,s1*.45+s2*.55),bk=smoothstep(.57,.66,s4*.7+s5*.3);
  // the band at bumper height takes it all
 float band=smoothstep(.05,.11,t)*(1.-smoothstep(.27,.34,t)),nx=texture2D(nz,vec2(vU.x*.035+.2,t*.4)).b,big=smoothstep(.62-.34*hs,.70-.30*hs,s2*.62+s4*.38),go=smoothstep(.70-.30*hs,.76-.28*hs,s3*.30+s1*.40+s5*.30),pz=band*smoothstep(.12,.75,hp+.30*(nx-.5));
 c=mix(c,vec3(.092,.094,.088),ru*zone*(.18+.60*hs));c=mix(c,vec3(.118,.119,.111),big*band*hs*.80);c=mix(c,vec3(.009),bk*zone*(.25+.65*max(hs,hp)));c=mix(c,vec3(.018,.085,.215),smoothstep(.60-.10*ht.b,.68-.08*ht.b,s4*.45+s2*.55)*band*(.10+.85*ht.b));
 c+=vec3(.15,.15,.14)*smoothstep(.50,.95,s3)*band*near*(.12+.9*hs);c=mix(c,vec3(.006),go*band*hs*.9);c=mix(c,vec3(.017,.018,.018),pz*.85);
 float wv=(texture2D(nz,vec2(vU.x*.16+.4,.3)).b-.5)*.16,sw=texture2D(nz,vec2(vU.x*.075+.13,(t+wv)*2.3)).b,sf=mix(texture2D(nz,vec2(vU.x*.46+.6,(t+wv*2.2)*5.)).g,texture2D(nz,vec2(vU.x*.30+.6,(t+wv*1.6)*11.)).g,.4),sh=texture2D(nz,vec2(vU.x*.8,(t+wv)*30.)).r;
 float sm=smoothstep(.47,.70,sw)*(.25+.75*smoothstep(.38,.66,sf)),bh=smoothstep(.02,.09,t)*(1.-smoothstep(.30,.41,t));
 c=mix(c,vec3(.215,.210,.196),sm*bh*.80*(1.-.75*pz));c+=vec3(.16,.158,.148)*smoothstep(.46,.72,sf)*smoothstep(.02,.35,sh)*bh*near*(.35+.65*sm)*(1.-.6*pz);
 c=mix(c,vec3(.052,.050,.046),smoothstep(.37,.45,t)*(.20+.5*a1.b)*.6);c=mix(c,vec3(.085,.080,.070),smoothstep(.09,.0,t)*(.45+.6*s5));c*=1.-.35*smoothstep(.56,.80,a4.b);
 vec2 q=vec2(abs(fract(vU.x/1.2+.25)-.5)*1.2,abs(abs(t-.21)-.11));float w=max(fwidth(vU.x),.001),rb=length(q),bo=(1.-smoothstep(.012,.012+w,rb))*step(w,.03),wa=(1.-smoothstep(.021,.021+w,rb))*step(w,.03);c*=1.-.45*wa;c=mix(c,vec3(.30,.29,.27)*(.6+.8*a2.g),bo);c=mix(c,vec3(.16,.085,.045),wa*smoothstep(.0,.06,.21-t)*.25);c*=1.-.8*j;
 ro=mix(mix(.46,.68,max(ru*zone*.7,big*hs)),.76,smoothstep(.36,.45,t)*.7)-.05*s3;ro=mix(ro,.17+.14*s1,pz*.92);f0=mix(mix(.045,.065,pz),.5,bo);b=vec2((a2.g-.5)*.12+(s5-.5)*.10,(s2-.5)*(.22+.5*hs)+(s3-.2)*(.08+.30*hs)-go*band*hs*.8)*near*(1.-.75*pz);b.x+=(nx-.5)*.35*hs;b.x+=sin(vU.x*1.9+h*9.)*.035;}
else if(K==3){float f=ln(vP.x,.34,.10);c=vec3(.30,.305,.32)*(1.-.45*f)*(1.+.3*(a1.b-.5));b.x=(fract(vP.x/.34)-.5)*.35*near;c=mix(c,c*vec3(.8,.62,.45),smoothstep(.6,.75,a3.b)*.6);ro=.5;}
else if(K==4){c=vec3(.52,.515,.49)*(1.+.24*(a1.b-.5));c=mix(c,c*vec3(.78,.68,.50),smoothstep(.50,.72,a3.b)*.8);c*=1.-.5*ln(vU.y,1.45,.03);c*=1.-.30*ln(vU.x,1.07,.012);b.x=sin(vU.x/.183*6.283)*.10*near;ro=.6;}
else if(K==5){c=mix(vec3(.90,.70,.05),vec3(.016),step(.5,fract((vU.x+vU.y)/.42)));c*=1.-.35*smoothstep(.5,.7,a2.g);ro=.42;}
else if(K==6){float w=min(c.r,min(c.g,c.b));c=vec3(0.);E=w>.7?(vP.y>4.?vec3(1.,.93,.82)*210.:vec3(1.,.90,.74)*44.):vC*2.6;if(w>.7&&vP.y<1.4)E=vC*1.6;}
else if(K==7){vec2 pn=floor(vU/vec2(.31,.29)),pf=fract(vU/vec2(.31,.29));float bar=max(ln(vU.x,.31,.011),ln(vU.y,.29,.011)),h=hsh(pn+floor(vP.x*.7)),e=max(abs(pf.x-.5),abs(pf.y-.5));vec3 g=mix(vec3(.26,.36,.62),vec3(.10,.21,.60),smoothstep(-.05,.30,-V.y+(h-.5)*.06));g*=(.7+.5*h)*(1.-.5*smoothstep(.45,.7,a1.b))*mix(1.,.55,smoothstep(.36,.5,e+.15*(a2.g-.5)));E=g*1.15*(1.-bar);c=vec3(.05)*bar;ro=.16;}
else if(K==8){c=vec3(.016)+vec3(.02)*smoothstep(.45,.7,a2.g);b=vec2(a2.g-.5,a2.b-.5)*.55*near+(a1.gb-.5)*.7;ro=.36;}
else if(K==18){float w=texture2D(nz,vU*vec2(.35,.9)).b,w2=texture2D(nz,vU*vec2(1.7,.6)+.3).g;c=vC*(.80+.35*w)*(1.-.25*smoothstep(.5,.8,a1.b));b=vec2(w-.5,w2-.5)*.30;ro=.42;f0=.035;}
else if(K==17){float rb=sin(vU.y*160.)*.5+.5,du=smoothstep(.6,1.,n.y)*smoothstep(.3,.7,a2.b);c=mix(vec3(.014,.014,.0155),vec3(.033,.032,.031),a1.b)*(1.-.35*rb*near)+vec3(.036,.033,.029)*du;b.y=(rb-.5)*.25*near;b+=(a2.gb-.5)*.12*near;ro=.40+.28*du;f0=.045;}
else if(K==9){c=vec3(0.);E=mix(tube,vec3(1.),.18)*9.;}
else if(K==10){float e=abs(vU.x-.5)*2.;c=vec3(.02);E=simc*(.4+1.4*smoothstep(.2,1.,e));}
else if(K==11){c=vec3(0.);ro=.1;   // the sims' own screens show a road; the televisions above them show a replay: our own trackside cameras at Clay Pigeon, 63 small pictures on one sheet, eight a second
 if(vP.x>29.5&&vP.y>1.6){float f=floor(mod(time*8.,63.));vec2 s=clamp(vU,.014,.986),uv=vec2((mod(f,8.)+s.x)/8.,1.-(floor(f/8.)+1.-s.y)/8.);vec3 q=texture2D(tv,uv).rgb;E=q*q*1.6;}
 else E=race(vU,vC.r*9.)*1.3;}
else if(K==12){        // the restaurant upstairs, seen from down here in the dark hall: black glass, a few warm lamps hanging a little way in, and the hall itself in the pane
 vec3 dr=-V;c=vec3(.004);ro=.05;f0=.12;b=vec2(0.);E=vec3(.0016,.0012,.0010);
 // each cluster: three soft ovals of light, some way behind the glass, so they slide across it as he drives by
 for(int i=0;i<2;i++){float dp=i<1?1.4:3.6,cw=i<1?1.45:1.05;vec3 h=vP+dr*(dp/max(abs(dr.x),.14));float px=max(fwidth(h.z),fwidth(h.y)),id=floor(h.z/cw),r1=hsh(vec2(id,float(i)*7.+3.)),r2=hsh(vec2(id+.5,float(i)*3.+9.));if(r1<.26)continue;
  vec2 q=vec2(h.z-(id+.36+.28*r2)*cw,h.y-(i<1?5.20:5.58)-.18*(r2-.5));float a=0.;
  for(int k=0;k<3;k++){float f=float(k);vec2 o=q-vec2((f-1.)*(.11+.05*r1),.045*sin(f*2.3+r2*6.));vec2 s=vec2(.075+.02*r1,.030)+px*.7;a+=exp(-dot(o/s,o/s))*(.0024/(s.x*s.y));}
  E+=mix(vec3(1.,.40,.09),vec3(1.,.56,.20),r2)*(a*(i<1?2.6:1.5)+(i<1?.055:.03)*exp(-dot(q*vec2(1.,1.8),q*vec2(1.,1.8))*9.));}
#ifndef MAINP
 if(uPass>.5)E*=min(1.,(uPass<1.5?.5:5.)/max(E.r,.01));
#endif
}
else if(K==13){c=vec3(.05);}
else if(K==14){float s=fract(vU.y/.095);c=vec3(.13,.14,.155)*(1.+.4*(a1.b-.5));b.y=(s-.5)*1.1*near;c*=1.-.5*ln(vU.y,.095,.008);c=mix(c,vec3(.16,.12,.085),smoothstep(.6,.74,a4.b)*.6);ro=.42;f0=.2;}
else if(K==15){float g8=texture2D(nz,vec2(vU.x*.10,vU.y*.03)).b;E=mix(vec3(.055,.10,.27),vec3(.10,.17,.40),g8)*mix(1.,.45,smoothstep(.45,.70,a3.b))*(1.-.6*ln(vU.y+.2,1.45,.05))*(1.-.12*ln(vU.x,.183,.03));c=vec3(.12);ro=.35;}
else if(K==16){float o1=a2.g,o2=texture2D(nz,vU.yx*2.3).b;c=vec3(.40,.30,.18)*(.75+.5*o1);c=mix(c,c*vec3(.6,.5,.4),smoothstep(.55,.6,o2)*.6);c=mix(c,vec3(.05),smoothstep(.55,.70,a3.b)*.35);ro=.7;}
else {float l=max(c.r,max(c.g,c.b));c*=1.+.30*(a1.b-.5)+.16*(a2.g-.5)*near;c=mix(c,vec3(l)*vec3(.55,.52,.48)+.02,smoothstep(.56,.80,a2.b*.5+a1.b*.5)*.40);c+=vec3(.06)*a2.r*near*step(.03,l);ro=mix(.60,.42,step(l,.12));b=(a2.gb-.5)*.12*near;}
n=normalize(n+T*b.x+B*b.y);
vec3 L=dc(texture2D(tl,vL).rgb)*zone(vP);if(uPass<.5&&d<9.&&vP.y-kp.y<1.4)L=stood(L,vP,gn,SOFT);
{vec3 up=normalize(vec3(.15,1.,.1));L*=clamp(1.+(dot(n,up)-dot(gn,up))*.9,.35,1.7);}
if(uPass>.5&&(K==9||(K==6&&vP.y>2.2)))E*=uPass<1.5?0.:min(1.,9./max(E.r,.01));else if(uPass>.5&&uPass<1.5)E=min(E,vec3(7.));vec3 o=c*L+E;
if(uPass<.5&&K!=6&&K!=9){vec3 r=reflect(-V,n);float F=fres(max(dot(n,V),0.),f0,ro);vec3 e=mix(amb(vP,r)*1.1,envR(r,ro),smoothstep(9.,2.,length(vP.xz-kp.xz))*.75);o=o*(1.-F)+e*F*clamp(dot(L,vec3(.4))+.25,0.,1.)*(K==2?mix(1.25,.55,smoothstep(.2,.45,ro)):1.);}
if(uPass<.5&&K==2){float rel,nv2=max(dot(n,V),0.);vec3 st=streaks(vP,gn,n,V,clamp(ro*ro,.03,.5),nv2,rel);o*=mix(1.,rel,.7*near);o+=st*mix(.85,.22,smoothstep(.22,.55,ro))*mix(.6,1.,near);}
gl_FragColor=vec4(o,d/64.);}`;
// ---------- small things in great number: the tyres in the barriers, the helmets on their shelves
// the tyres close by are drawn again rounder (FINE): every point still takes its light from the two baked points either side of it
const MANYV=`attribute vec3 co;attribute vec3 ic;uniform sampler2D tl;uniform vec2 ts;uniform vec3 nk;varying vec3 vP,vN,vL,vQ,vC;varying float vI;
vec3 lt(int v,int i){vec3 p=pow(texelFetch(tl,ivec2(v,i),0).rgb,vec3(2.2));return p/max(1.-p,vec3(.004));}
attribute float iid;
#if FINE
attribute vec3 pr;
void main(){int I=int(iid+.5);vL=mix(lt(int(pr.x+.5),I),lt(int(pr.y+.5),I),pr.z);
#else
void main(){int I=int(iid+.5);vL=lt(gl_VertexID,I);
#endif
vI=float(I);vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vP=w.xyz;vN=mat3(instanceMatrix)*normal;vQ=position+vec3(vI*.37,0.,0.);vC=co*ic;gl_Position=projectionMatrix*viewMatrix*w;
#if TYRE && !FINE
vec2 q=instanceMatrix[3].xz-nk.xy;if(dot(q,q)<nk.z)gl_Position=vec4(2.,2.,2.,1.);
#endif
}`;
const MANYF=`precision highp float;varying vec3 vP,vN,vL,vQ,vC;varying float vI;
${LIGHT}
${LAMPS_}
void main(){clipIt(vP);vec3 V=cameraPosition-vP;float d=length(V);V/=d;vec3 n=normalize(vN);if(dot(n,V)<0.)n=-n;float near=1.-smoothstep(3.,14.,d);
#if TYRE
vec3 o0=vQ-vec3(vI*.37,0.,0.);float r=length(o0.xy),z=o0.z,id=hsh(vec2(vI,7.));vec3 a=texture2D(nz,vP.xy*2.3+vP.z).rgb,b=texture2D(nz,vP.zy*.9+vP.x*.7).rgb,e2=texture2D(nz,vec2(atan(o0.y,o0.x)*.9+id,r*1.6+z)).rgb;
vec3 c=mix(vec3(.0155,.0155,.017),vec3(.025,.0245,.024),smoothstep(.25,1.,b.b))*(.80+.4*id);float fw=fwidth(r)+fwidth(z),wall=smoothstep(.10,.075,TH-abs(z))*step(r,RT_*.985),vis=(1.-smoothstep(.006,.03,fw));
float rib=sin(r*210.)*.5+.5,g=1.-smoothstep(.006,.011,abs(abs(z)-TH*.38)),g0=1.-smoothstep(.005,.010,abs(z));float tr=(1.-wall)*vis;c*=1.-.62*max(g,g0)*tr;c*=1.-.22*rib*wall*vis;c+=vec3(.022,.021,.020)*smoothstep(.55,.75,e2.g)*wall*.8;
float du=smoothstep(.45,.98,n.y)*smoothstep(.30,.75,b.g*.6+a.b*.4);c+=vec3(.040,.037,.032)*du;c=mix(c,vec3(.10,.097,.090),smoothstep(.72,.80,e2.b*.6+a.g*.4)*.25*near);c*=1.+.5*(a.g-.5)*near;float ro=.40+.10*(b.b-.5)+.05*tr+.26*du+.10*(a.g-.5);n=normalize(n+(a-.5)*.14*near+vec3(0.,0.,(rib-.5)*.10*wall*vis));
#else
vec3 a=texture2D(nz,vP.zy*1.7).rgb;vec3 c=vC*(1.-.25*a.g);float ro=.24,du=0.;
#endif
vec3 L=vL*zone(vP);if(uPass<.5&&d<7.&&abs(vP.y-kp.y)<1.5)L=stood(L,vP,n,SOFT);vec3 o=c*L;
if(uPass<.5&&d<26.){vec3 r=reflect(-V,n);float nv=max(dot(n,V),0.),F=fres(nv,.045,ro)+TYRE_S*.055*pow(1.-nv,2.5);o=o*(1.-F)+mix(amb(vP,r),envR(r,ro),smoothstep(8.,2.,length(vP.xz-kp.xz))*.7)*F*clamp(dot(L,vec3(.6))+.12,0.,1.);
#if TYRE
if(d<15.){float rel;o+=streaks(vP,n,n,V,ro*ro,nv,rel)*(1.-.75*du)*clamp(dot(L,vec3(1.3))+.10,0.,1.)*.85*smoothstep(15.,9.,d);}
#endif
}
gl_FragColor=vec4(o,d/64.);}`;
// ---------- the kart and whoever is in it
const KARTV=`#include <common>
varying vec3 vP,vN,vO,vON,vC;varying vec2 vU;uniform vec3 col;
void main(){
#include <beginnormal_vertex>
#include <begin_vertex>
vec4 w=modelMatrix*vec4(transformed,1.);vP=w.xyz;vN=mat3(modelMatrix)*objectNormal;vO=position;vON=normal;vU=uv;vC=col;
#ifdef USE_VC
vC*=color;
#endif
gl_Position=projectionMatrix*viewMatrix*w;}`;
const KARTF=`precision highp float;varying vec3 vP,vN,vO,vON,vC;varying vec2 vU;uniform sampler2D map;uniform float hasMap,sp;
${LIGHT}
vec3 tri(vec3 p,vec3 n,float s){vec3 w=abs(n);w/=w.x+w.y+w.z;return texture2D(nz,p.zy*s).rgb*w.x+texture2D(nz,p.xz*s+.3).rgb*w.y+texture2D(nz,p.xy*s+.6).rgb*w.z;}
void main(){clipIt(vP);vec3 V=cameraPosition-vP;float d=length(V);V/=d;vec3 n=normalize(vN);if(dot(n,V)<0.)n=-n;vec3 g=n;
vec3 c=vC;if(hasMap>.5)c*=texture2D(map,vU).rgb;float l=max(c.r,max(c.g,c.b));vec3 a=tri(vO,vON,2.1),b=tri(vO,vON,9.);float ro=.5,f0=.04;
bool cl=KIND==3;
#if KIND==2&&LEG
cl=vU.x>.342&&vU.x<.655&&vU.y>.310&&vU.y<.456;   // his legs are drawn on the same sheet as the bodywork
#endif
if(cl){vec2 w=vO.xy*900.;float we=sin(vO.x*1500.)*sin(vO.y*1500.+vO.z*900.),nr=1.-smoothstep(.5,1.6,d);ro=.92;c=mix(c,vec3(dot(c,vec3(.3,.6,.1))),.24);c*=1.+.14*we*nr+.34*(a.b-.5);float fo=b.b*.6+a.g*.4;c*=mix(.72,1.06,smoothstep(.34,.60,fo));c=mix(c,c*.62+vec3(.016,.015,.013),smoothstep(.50,.72,a.b)*.6);n=normalize(n+(a-.5)*.34+(b-.5)*.42);}
else{
#if KIND==0                     // black plastic, painted steel, rubber trim
ro=.52+.25*(a.b-.5);c=mix(c,vec3(l)*.8+.010,.25);c+=vec3(.05)*smoothstep(.35,1.,a.r)*.15;if(TY>.5&&l<.09){ro=.80;c=vec3(.021,.0205,.020)+vec3(.020)*smoothstep(.40,.72,b.b);n=normalize(n+(b-.5)*.16);}c=mix(c,c*.8+vec3(.020,.018,.016),smoothstep(.50,.80,a.b)*.3);n=normalize(n+(b-.5)*.05);
#elif KIND==1                   // coloured bodywork: glossy once, now scuffed along its edges
ro=.24+.34*smoothstep(.42,.68,a.b)+.10*a.r;c=mix(c,vec3(dot(c,vec3(.3,.6,.1))),.10);c=mix(c,c*.62+vec3(.03),smoothstep(.50,.72,a.b)*.5);c+=vec3(.16)*a.r*a.r*.35;c=mix(c,vec3(.05,.046,.042),smoothstep(.28,.05,vP.y-kp.y)*.55*smoothstep(.3,.6,b.b));n=normalize(n+(a-.5)*.020);
#elif KIND==2                   // stickers and number panels
ro=.30+.22*(a.b-.3);c=mix(c,vec3(dot(c,vec3(.3,.6,.1))),.08);c*=1.-.20*smoothstep(.46,.70,a.b);c+=vec3(.08)*a.r*a.r*(1.-l)*.5;n=normalize(n+(a-.5)*.018);
#elif KIND==4                   // tyres
ro=.78;c=vec3(.028,.027,.027)+vec3(.022)*smoothstep(.42,.7,b.b);n=normalize(n+(b-.5)*.14);
#endif
}
float up=.5+.5*n.y,un=mix(.34,1.,smoothstep(.02,.42,vP.y-kp.y+(n.y>.2?.16:0.)));
vec3 L=amb(vP,n);if(uPass<.5)L=stood(L,vP+g*.004,n,SOFT*1.3);L*=un;vec3 o=c*L;
if(uPass<.5){vec3 r=reflect(-V,n);float nv=max(dot(n,V),0.),F=fres(nv,f0,ro);vec3 e=envR(r,ro);
if(cl){e=amb(vP,n)*.9;F=.05+.22*pow(1.-nv,3.);}
float occ=mix(.18,1.,smoothstep(-.35,.25,r.y))*un;o=o*(1.-F)+e*F*occ;
float k0=lit(sh0,sm0,vP+g*.004,n,SOFT*1.3);
if(!cl)for(int i=0;i<3;i++){vec3 q=lp[i].xyz-vP;float D2=dot(q,q),D=sqrt(D2);q/=D;o+=vec3(1.,.93,.82)*lp[i].w/(PI*D2)*max(q.y,0.)*ggx(n,V,q,ro*ro+.02)*f0*1.4*mix(.8,k0,step(distance(lp[i].xyz,sl0.xyz),.05))*step(.1,D);}
}
gl_FragColor=vec4(o,-d/64.);}`;
// the new kart, gloves and arms, in the same light as everything else in the hall
const SHADE=`vec3 SHADE(vec3 P,vec3 n,vec3 g,vec3 V,vec3 c,float ro,float me,float occ,float d,float cloth){c=lin(c);float un=mix(.34,1.,smoothstep(.02,.42,P.y-kp.y+(n.y>.2?.16:0.)))*occ;vec3 L=amb(P,n);if(uPass<.5)L=stood(L,P+g*.004,n,SOFT*1.3);L*=un;vec3 f=mix(vec3(.04),c,me);vec3 o=c*(1.-me)*L;if(uPass>.5)return c*L;float nv=max(dot(n,V),0.);vec3 r=reflect(-V,n);if(cloth>.5)return o*(1.+.3*pow(1.-nv,3.))+amb(P,n)*un*(.012+.10*pow(1.-nv,3.));vec3 F=f+(max(vec3(1.-ro),f)-f)*pow(1.-nv,5.);float ho=mix(.18,1.,smoothstep(-.35,.25,r.y))*un;o=o*(1.-F)+envR(r,ro)*F*ho;float k0=lit(sh0,sm0,P+g*.004,n,SOFT*1.3);for(int i=0;i<3;i++){vec3 q=lp[i].xyz-P;float D2=dot(q,q),D=sqrt(D2);q/=D;o+=vec3(1.,.93,.82)*lp[i].w/(PI*D2)*max(q.y,0.)*ggx(n,V,q,ro*ro+.02)*f*1.4*mix(.8,k0,step(distance(lp[i].xyz,sl0.xyz),.05))*step(.1,D)*occ;}return o;}`;
const SIGNV=`varying vec2 vU;varying vec3 vP,vN;void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vN=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*w;}`;
const SIGNF=`precision highp float;varying vec2 vU;varying vec3 vP,vN;uniform sampler2D map;uniform vec3 col;uniform float hasMap;
${LIGHT}
void main(){clipIt(vP);vec4 t=hasMap>.5?texture2D(map,vU):vec4(1.);if(t.a<.02)discard;vec3 n=normalize(cross(dFdx(vP),dFdy(vP)));if(dot(n,cameraPosition-vP)<0.)n=-n;float s=vP.y>2.6?2.6:0.;vec3 a=texture2D(nz,vP.xy*.4+vP.z*.4).rgb;gl_FragColor=vec4(t.rgb*col*.8*(1.-.25*smoothstep(.5,.7,a.b))*amb(vP+n*.8,n),t.a);}`;

// ---------- what a small action camera does to a picture, in the order it does it
export const FSV='varying vec2 q;void main(){q=uv;gl_Position=vec4(position.xy,0.,1.);}';
// from the lens picture to the flat one the scene is drawn in, and back
export const LENSG=`uniform vec2 as,tn;uniform float th,uBar,uFit,bq[8],uq[6];
// (uFit: the same two curves as short sums, worked out once by fitLens below. They land within a twentieth of a point of the true ones and cost a phone a fraction as much)
vec2 bend(vec2 p,float k){if(uFit>.5){float x=dot(p,p)*(k*k)*1.594388-1.;return p*k*(bq[0]+x*(bq[1]+x*(bq[2]+x*(bq[3]+x*(bq[4]+x*(bq[5]+x*(bq[6]+x*bq[7])))))));}
 float r=length(p),a=th*r*k,f=mix(tan(th)*r*k,tan(min(a,1.45)),uBar);return r<1e-4?p*mix(tan(th),th,uBar):p/r*f;}
vec2 unbend(vec2 v){if(uFit>.5){float x=inversesqrt(1.+dot(v,v))*3.-2.;return v*(uq[0]+x*(uq[1]+x*(uq[2]+x*(uq[3]+x*(uq[4]+x*uq[5])))));}
 float f=length(v);if(f<1e-5)return v/th;float T=tan(th),r;if(uBar>.995&&uBar<1.005)r=atan(f)/th;else if(uBar<.005)r=f/T;else{r=mix(f/T,atan(f)/th,min(uBar,1.));for(int i=0;i<4;i++){float a=min(th*r,1.45),c=tan(a);r-=(mix(T*r,c,uBar)-f)/mix(T,th*(1.+c*c),uBar);}}return v/f*r;}
`;
// least squares: the bend as a sum in the square of the distance from the middle, and its opposite as a sum in the cosine of the angle
export function fitLens(LN){const th=LN.th.value,u=LN.uBar.value,key=th.toFixed(5)+'_'+u.toFixed(4);if(LN.key===key)return;LN.key=key;LN.uFit.value=0;if(th>1.3||u<.005||u>1.2)return;
  const solve=(x,y,n)=>{const A=Array.from({length:n},()=>new Float64Array(n+1));for(let i=0;i<x.length;i++){const p=[1];for(let k=1;k<n;k++)p.push(p[k-1]*x[i]);for(let a=0;a<n;a++){for(let b=0;b<n;b++)A[a][b]+=p[a]*p[b];A[a][n]+=p[a]*y[i]}}
    for(let c=0;c<n;c++){let m=c;for(let r=c+1;r<n;r++)if(Math.abs(A[r][c])>Math.abs(A[m][c]))m=r;[A[c],A[m]]=[A[m],A[c]];for(let r=0;r<n;r++)if(r!==c){const f=A[r][c]/A[c][c];for(let k=c;k<=n;k++)A[r][k]-=f*A[c][k]}}return A.map((r,i)=>r[n]/r[i])};
  const T=Math.tan(th),X=[],B=[],Y=[],U=[];for(let i=1;i<=900;i++){const r=i/900*1.12,f=(1-u)*T*r+u*Math.tan(Math.min(th*r,1.45));X.push(r*r*1.594388-1);B.push(f/r);Y.push(3/Math.sqrt(1+f*f)-2);U.push(r/f)}
  const b=solve(X,B,8),q=solve(Y,U,6);let worst=0;for(let i=0;i<900;i++){let s=0,t=0;for(let k=7;k>=0;k--)s=s*X[i]+b[k];for(let k=5;k>=0;k--)t=t*Y[i]+q[k];const r=(i+1)/900*1.12;if(r<1.03)worst=Math.max(worst,Math.abs(s-B[i])*r/T,Math.abs(t-U[i])*B[i]*r)}
  if(!(worst<2e-4))return;LN.bq.value.set(b);LN.uq.value.set(q);LN.uFit.value=1}
// 0. many frames make one: every frame is drawn a hair's breadth to one side of the last, and here they are laid over each other, already in the shape the lens gives.
// The middle, which the lens stretches, is drawn on its own at twice the detail (ti). What moved is followed; what no longer agrees is let go
// other karts move by themselves: a point inside one of their boxes is taken back to where that kart was in the last picture (rvI: into the kart's own space now; rvM: from where it is to where it was)
export const MV=globalThis.window?.KPC?8:4;
export const MOVED=`uniform int rvN;uniform mat4 rvI[${MV}],rvM[${MV}];
vec3 moved(vec3 P){for(int i=0;i<${MV};i++){if(i>=rvN)break;vec3 l=(rvI[i]*vec4(P,1.)).xyz;if(l.x>-.85&&l.x<1.32&&l.y>.025&&l.y<1.2&&abs(l.z)<.8)return(rvM[i]*vec4(P,1.)).xyz;}return P;}
`;
export const JOINF=`precision highp float;varying vec2 q;uniform sampler2D t,ti,t2,h;uniform vec2 rs,ri,r2,jo,ji,j2,hr;uniform vec4 inr,in2;uniform mat4 iv,pv,km;uniform vec3 cp;uniform float k,rst;
${LENSG}
${MOVED}
vec3 tm(vec3 c){return c/(1.+max(c.r,max(c.g,c.b))*.7);}vec3 it(vec3 c){return c/max(1.-max(c.r,max(c.g,c.b))*.7,.004);}
vec3 yc(vec3 c){return vec3(dot(c,vec3(.25,.5,.25)),dot(c,vec3(.5,0.,-.5)),dot(c,vec3(-.25,.5,-.25)));}vec3 cy(vec3 c){return vec3(c.x+c.y-c.z,c.x+c.z,c.x-c.y-c.z);}
#define GATHER(T,R,PLUS) vec3 fx=c0.x+.5+vec3(-1.,0.,1.)-s.x,fy=c0.y+.5+vec3(-1.,0.,1.)-s.y,ex=exp(-sh*fx*fx),ey=exp(-sh*fy*fy);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){if(PLUS&&x!=0&&y!=0)continue;ivec2 u=clamp(ivec2(c0)+ivec2(x,y),ivec2(0),ivec2(R)-1);vec4 e=texelFetch(T,u,0);if(!(e.r+e.g+e.b<4000.))e.rgb=vec3(.02);vec3 v=yc(tm(max(e.rgb,vec3(0.))));float d2=fx[x+1]*fx[x+1]+fy[y+1]*fy[y+1],w=ex[x+1]*ey[y+1];A+=v*w;Wt+=w;m1+=v;m2+=v*v;mn=min(mn,v);mx=max(mx,v);if(abs(e.a)<abs(D))D=e.a;nd=min(nd,d2);}
void main(){vec2 p=(q*2.-1.)*as,n=bend(p,1.)/tn;vec3 A=vec3(0.),m1=vec3(0.),m2=vec3(0.),mn=vec3(9.),mx=vec3(-9.);float Wt=1e-4,D=2.,nd=9.,sh,g;
 vec2 z=(n-inr.xy)/inr.zw,z2=(n-in2.xy)/in2.zw,fn=vec2(length(dFdx(n)),length(dFdy(n)));float eye=0.,seam=.985-.07*fract(52.9829189*fract(dot(gl_FragCoord.xy+ji*413.,vec2(.06711056,.00583715)))),fr=0.;
 if(max(abs(z2.x),abs(z2.y))<seam){vec2 s=(z2*.5+.5+j2)*r2,c0=floor(s);g=clamp(dot(fn/in2.zw*.25,r2),.25,1.3);sh=clamp(.95/(g*g),2.1,6.5);GATHER(t2,r2,false);eye=1.;}
 else if(max(abs(z.x),abs(z.y))<seam){vec2 s=(z*.5+.5+ji)*ri,c0=floor(s);g=clamp(dot(fn/inr.zw*.25,ri),.25,1.3);sh=clamp(.95/(g*g),2.1,6.5);GATHER(ti,ri,false)}
 else{vec2 s=(n*.5+.5+jo)*rs,c0=floor(s);g=clamp(dot(fn*.25,rs),.25,1.3);sh=clamp(.95/(g*g),2.1,6.5);if(inr.x<8.){fr=1.;GATHER(t,rs,true)}else{GATHER(t,rs,false)}}
 // a point drawn right where this one is counts for a lot, one drawn beside it for little: that is what lets detail finer than the drawing build up
 float pk=exp(-1.5*nd/(g*g));
 vec3 cur=A/Wt;vec4 w=iv*vec4(n,1.,1.);vec3 P=cp+normalize(w.xyz/w.w-cp)*abs(D)*64.;if(D<0.)P=(km*vec4(P,1.)).xyz;else P=moved(P);vec4 b=pv*vec4(P,1.);vec2 o=unbend(b.xy/b.w*tn)/as*.5+.5;
 if(rst>.5||b.w<=0.||o.x<0.||o.y<0.||o.x>1.||o.y>1.){gl_FragColor=vec4(it(max(cy(cur),vec3(0.))),D);return;}
 // the last picture, read sharply; out at the edges, where the lens is soft anyway, simply
 vec3 H;if(fr>.5)H=max(texture2D(h,o).rgb,vec3(0.));else{vec2 sp=o*hr,t1=floor(sp-.5)+.5,f=sp-t1,w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w12=w1+w2,o12=(t1+w2/w12)/hr,o0=(t1-1.)/hr,o3=(t1+2.)/hr;
 H=texture2D(h,vec2(o12.x,o0.y)).rgb*w12.x*w0.y+texture2D(h,vec2(o0.x,o12.y)).rgb*w0.x*w12.y+texture2D(h,o12).rgb*w12.x*w12.y+texture2D(h,vec2(o3.x,o12.y)).rgb*w3.x*w12.y+texture2D(h,vec2(o12.x,o3.y)).rgb*w12.x*w3.y;
 float hw=w12.x*w0.y+w0.x*w12.y+w12.x*w12.y+w3.x*w12.y+w12.x*w3.y;vec3 hc=texture2D(h,o).rgb;H=max(H/hw,vec3(0.));H=clamp(H,hc*.6,hc*1.6+.01);}
 vec3 y=yc(tm(H)),nn=vec3(fr>.5?5.:9.),me=m1/nn,sg=sqrt(max(m2/nn-me*me,vec3(0.))),lo=max(mn,me-sg*1.35),hi=min(mx,me+sg*1.35);lo=min(lo,cur);hi=max(hi,cur);
 vec3 ce=(lo+hi)*.5,ex=(hi-lo)*.5+1e-4,dv=y-ce,ab=abs(dv/ex);float ma=max(ab.x,max(ab.y,ab.z));if(ma>1.)y=ce+dv/ma;
 // where he looks each frame has points enough of its own, so when things move the past counts for less and is not smeared by being carried along
 float sp2=length((o-q)*hr),al=mix(k*.16,k*1.9,pk);if(D<0.)eye=0.;al=mix(al,max(al,mix(.12,.45,eye)),smoothstep(mix(6.,2.,eye),mix(60.,18.,eye),sp2*1080./hr.y));gl_FragColor=vec4(it(max(cy(mix(y,cur,clamp(al,0.,1.))),vec3(0.))),D);}`;
// 2. light spilling about inside the lens
export const DOWNF=`precision highp float;varying vec2 q;uniform sampler2D t;uniform vec2 px;uniform float thr;vec3 g(vec2 o){vec3 c=texture2D(t,q+o*px).rgb;if(!(c.r+c.g+c.b<4000.))c=vec3(0.);c=clamp(c,vec3(0.),vec3(220.));if(thr>0.){float m=max(c.r,max(c.g,c.b));c*=max(0.,m-thr)/max(m,1e-4);}return c;}vec4 k(vec2 o,float w){vec3 c=g(o);w*=thr>0.?1./(1.+max(c.r,max(c.g,c.b))*.08):1.;return vec4(c*w,w);}void main(){if(thr>0.){vec4 s=k(vec2(0.),.25)+k(vec2(-1.,-1.),.125)+k(vec2(1.,-1.),.125)+k(vec2(-1.,1.),.125)+k(vec2(1.,1.),.125)+k(vec2(-2.,0.),.0625)+k(vec2(2.,0.),.0625)+k(vec2(0.,-2.),.0625)+k(vec2(0.,2.),.0625);gl_FragColor=vec4(s.rgb/s.w,1.);return;}gl_FragColor=vec4(g(vec2(0.))*.25+(g(vec2(-1.,-1.))+g(vec2(1.,-1.))+g(vec2(-1.,1.))+g(vec2(1.,1.)))*.125+(g(vec2(-2.,0.))+g(vec2(2.,0.))+g(vec2(0.,-2.))+g(vec2(0.,2.)))*.0625,1.);}`;
export const UPF=`precision highp float;varying vec2 q;uniform sampler2D t,t2;uniform vec2 px;uniform float k;void main(){vec3 s=texture2D(t,q).rgb*.25;for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.);s+=texture2D(t,q+o*px).rgb*.125+texture2D(t,q+(i<2?vec2(o.y*1.4,0.):vec2(0.,o.y*1.4))*px).rgb*.0625;}gl_FragColor=vec4(texture2D(t2,q).rgb*(1.-k)+s*k,1.);}`;
export const LUMF=`precision highp float;varying vec2 q;uniform sampler2D t;void main(){vec3 c=texture2D(t,q).rgb;if(!(c.r+c.g+c.b<4000.))c=vec3(.05);float l=dot(clamp(c,vec3(0.),vec3(6.)),vec3(.2126,.7152,.0722));vec2 d=(q-vec2(.5,.45))*vec2(1.5,1.7);gl_FragColor=vec4(log2(l+.0006)*exp(-dot(d,d)*1.4),exp(-dot(d,d)*1.4),0.,1.);}`;
export const ADAPTF=`precision highp float;uniform sampler2D t,t2;uniform float k;void main(){vec2 l=textureLod(t,vec2(.5),6.).rg;float a=l.x/max(l.y,1e-4),b=texture2D(t2,vec2(.5)).r;if(!(a>-14.&&a<8.))a=-3.;if(!(b>-14.&&b<8.))b=a;gl_FragColor=vec4(mix(b,a,k),0.,0.,1.);}`;
// 1 and 3. the shutter (everything but his own kart smears by how far it moved while it was open), the lens, then the sensor
export const LENSF=`precision highp float;varying vec2 q;uniform sampler2D t,gl,ex,nz,sm;uniform vec2 res,px;uniform mat4 iv,pv;uniform vec3 cp;uniform float amt,uEd,uCl,uFr,uGl,uSm,uAuto,uNo,uPu,ev,tm,uVi,uCe,uSo,uSa,uWa;uniform vec4 wob[3];
${LENSG}
${MOVED}
float h1(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
// how far this point of the picture moved while the shutter was open. Nothing for his own kart, nor right beside it
vec2 went(vec2 s,vec4 c){if(amt<.01||c.a<0.||min(min(texture2D(t,s+vec2(px.x,0.)).a,texture2D(t,s-vec2(px.x,0.)).a),min(texture2D(t,s+vec2(0.,px.y)).a,texture2D(t,s-vec2(0.,px.y)).a))<0.)return vec2(0.);
 vec4 w=iv*vec4(bend((s*2.-1.)*as,1.)/tn,1.,1.);vec3 r=normalize(w.xyz/w.w-cp);vec4 p=pv*vec4(moved(cp+r*c.a*64.),1.);if(p.w<=0.)return vec2(0.);float er=length((s*2.-1.)*as),eg=1.+uEd*3.*smoothstep(.45,1.05,er);vec2 v=(s-(unbend(p.xy/p.w*tn)/as*.5+.5))*amt*eg*mix(uCl,1.,smoothstep(.22,.80,er));float l=length(v),lm=.09*mix(1.,eg,.6);return l>lm?v*lm/l:v;}
void main(){vec2 p=(q*2.-1.)*as;
 // read out a line at a time, so a shake bends the picture
 float row=(.5-q.y)*.014;vec2 w=vec2(0.);for(int i=0;i<3;i++)w+=wob[i].xy*(sin(wob[i].z*(tm+row)+wob[i].w)-sin(wob[i].z*tm+wob[i].w));p+=w;
 float r=length(p);vec2 s0=p/as*.5+.5;float ed=smoothstep(uCe,1.04,r);vec4 c0=texture2D(t,s0);if(!(c0.r+c0.g+c0.b<4000.))c0.rgb=vec3(.02);vec2 v=went(s0,c0);float vl=length(v);vec3 c=max(c0.rgb,vec3(0.));
 float jt=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
 if(ed<.002){if(vl>=.0007){vec3 A=vec3(0.);float n=0.;for(int i=0;i<BC;i++){vec4 e=textureLod(t,s0+v*((float(i)+.5+jt)/float(BC)-.5),0.);float k=e.a<0.?0.:1.;if(!(e.r+e.g+e.b<4000.)){e.rgb=vec3(0.);k=0.;}A+=min(e.rgb,vec3(120.))*k;n+=k;}if(n>0.)c=max(A/n,vec3(0.));}}
 else{   // towards the edges the smear and the lens's soft, coloured rim are the same handful of looks at the picture
  float f=uFr*(.0014*r*r+.021*ed*ed),so=uSo*.0135*ed*(.35+.65*ed),a0=fract(52.9829189*fract(dot(gl_FragCoord.xy+fract(tm*3.1)*331.,vec2(.00583715,.06711056))))*6.283,kx=smoothstep(.0007,.006,vl),hi=.22*smoothstep(0.,.25,ed);if(vl<.0007){v=vec2(0.);jt=0.;}vec3 A=vec3(0.),Z=vec3(1e-4);vec2 rd=p/max(r,1e-3),dr=vec2(cos(a0),sin(a0));
  for(int i=0;i<BT;i++){float u=(float(i)+.5+jt)/float(BT)-.5,m=(mod(float(i)*float(BP),float(BT))+.5)/float(BT),k=m*2.-1.;vec2 o=dr*sqrt(fract(m*3.7+.13))*so;dr=mat2(-.737369,.675490,-.675490,-.737369)*dr;o+=rd*dot(o,rd)*.6;vec3 wt=vec3(smoothstep(-.35,.9,k),1.-abs(k)*.85,smoothstep(-.35,.9,-k));
   vec4 e=textureLod(t,(p+o)*(1.+f*k)/as*.5+.5+v*u,0.);if(!(e.r+e.g+e.b<4000.)){e.rgb=vec3(0.);wt*=0.;}else if(e.a<0.)wt*=1.-kx;vec3 q9=min(max(e.rgb,vec3(0.)),vec3(120.));A+=q9/(1.+q9*hi)*wt;Z+=wt;}if(Z.g>.01){A/=Z;c=A/max(1.-A*hi,vec3(.04));}}
 vec3 g=texture2D(gl,s0).rgb;float sd=texture2D(sm,q*vec2(.55,.32)+.21).b*.6+texture2D(sm,q*vec2(1.7,1.1)+.6).b*.4;c=c*(1.-.05*uGl)+g*uGl*(.055+uSm*.20*smoothstep(.50,.72,sd));
 {float v=smoothstep(.22,1.08,r);c*=1.-uVi*.86*v*v*(1.15-.15*v);}
 float e=exp2(ev)*exp2(-mix(-2.6,clamp(texture2D(ex,vec2(.5)).r,-6.5,1.5),uAuto))*.092;c*=e;
 // the sensor: grain where it is dark, coloured blotches the camera has half cleaned up, and a hard ceiling
 vec2 gp=floor(gl_FragCoord.xy/max(1.,res.y/900.));float t1=fract(tm*7.13)*91.;float n=h1(gp+t1)+h1(gp*1.7+t1*1.3)-1.;vec3 bl=texture2D(sm,gp/310.+vec2(fract(tm*3.7),fract(tm*5.3))).rgb-.5;vec3 ng=vec3(n)*.6+vec3(bl.g,-(bl.g+bl.b)*.5,bl.b)*1.1;
 float ga=sqrt(clamp(e*.55,.05,9.));c=max(vec3(0.),c+ng*uNo*.0135*ga*sqrt(c*.55+.010)*2.2);
 c=min(c,vec3(3.));c=c*(1.+c*.12)/(1.+c*.47);c=min(c,vec3(1.));
 vec3 d=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(.41667))-.055,step(.0031308,c));
 vec3 pu=d*d*(3.-2.*d);d=max(vec3(0.),d-.030*uPu)/(1.-.030*uPu);pu=d*d*(3.-2.*d);d=mix(d,pu,.50*uPu);float y=dot(d,vec3(.3,.59,.11));d=mix(vec3(y),d,(1.06+.05*uPu)*uSa);d*=1.+uWa*vec3(.10,.01,-.13);d=d*vec3(.972,.980,.970)+vec3(.013,.016,.015);
 gl_FragColor=vec4(d,1.);}`;
// 4. what its processor does before it writes the file
export const FILEF=`precision highp float;varying vec2 q;uniform sampler2D t,ts,gt;uniform vec2 res,sr;uniform float uSh,uCr,fast,uGr,uGs,uCe,uSo,tm;float h2(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
// (sr: the size the picture was made at. It is finished at the size of the glass itself, and where he looks it is enlarged with a sharp kernel; a browser left to do that smears it)
vec3 cr(vec2 u){vec2 sp=u*sr,t1=floor(sp-.5)+.5,f=sp-t1,w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w12=w1+w2,o12=(t1+w2/w12)/sr,o0=(t1-1.)/sr,o3=(t1+2.)/sr;vec4 a=vec4(texture2D(t,vec2(o12.x,o0.y)).rgb,1.)*w12.x*w0.y+vec4(texture2D(t,vec2(o0.x,o12.y)).rgb,1.)*w0.x*w12.y+vec4(texture2D(t,o12).rgb,1.)*w12.x*w12.y+vec4(texture2D(t,vec2(o3.x,o12.y)).rgb,1.)*w3.x*w12.y+vec4(texture2D(t,vec2(o12.x,o3.y)).rgb,1.)*w12.x*w3.y;return clamp(a.rgb/a.a,0.,1.);}
void main(){vec2 px=1./res;float er=length((q*2.-1.)*vec2(res.x/res.y,1.)/length(vec2(res.x/res.y,1.)));vec3 c=sr.y<res.y*.985&&er<.72?cr(q):texture2D(t,q).rgb;float s=max(1.,res.y/1080.);vec3 b=(texture2D(t,q+vec2(px.x,0.)*s*1.3).rgb+texture2D(t,q-vec2(px.x,0.)*s*1.3).rgb+texture2D(t,q+vec2(0.,px.y)*s*1.3).rgb+texture2D(t,q-vec2(0.,px.y)*s*1.3).rgb)*.25;float h=dot(c-b,vec3(.3,.59,.11));c=mix(c,c*.2+b*.8,smoothstep(.52,.74,er)*min(1.,uSo*2.));   // out where the lens is soft, neighbours are shared: a lamp there is a smooth glow, not a scatter of coloured points
 vec3 lo=textureLod(ts,q,.2).rgb;float B=floor(12.*s);vec2 bq=(floor(gl_FragCoord.xy/B)+.5)*B*px;vec3 bm=textureLod(ts,bq,1.6).rgb;float y=dot(lo,vec3(.3,.59,.11)),dk=smoothstep(.34,.06,y),de=length(c-lo);float edge=smoothstep(.10,.22,de);
 float k=clamp((dk*.55+fast*.55)*(1.-edge),0.,1.)*uCr*mix(.28,1.,smoothstep(.25,.85,er));   // the middle gets most of the file, the edges least
c+=h*(1.05*uSh)*(1.-.5*k)*(1.-.85*smoothstep(uCe,1.,er)*min(1.,uSo*2.));
 float yc=dot(c,vec3(.3,.59,.11)),yl=mix(y,dot(bm,vec3(.3,.59,.11)),.22);float Y=mix(yc,yl,clamp(k*.55,0.,.9));vec3 ch=mix(c-yc,lo-y,clamp(.45*uCr,0.,1.));vec3 o=clamp(vec3(Y)+ch,0.,1.);
 if(uGr>0.){float gs=max(1.,res.y/720.)*(.75+2.6*uGs),t1=floor(fract(tm*.317)*4096.);vec4 G=textureLod(gt,gl_FragCoord.xy/(gs*64.)+vec2(h2(vec2(t1,1.)),h2(vec2(t1,2.))),0.)-.5;float a=G.a*1.6,yy=dot(o,vec3(.3,.59,.11));vec3 cg=G.rgb;o+=(a+cg*.35)*uGr*.30*(.30+1.1*yy*(1.-yy)*2.)*(1.-.55*smoothstep(.75,1.,yy));}
 gl_FragColor=vec4(clamp(o,0.,1.),1.);}`;
// film grain, drawn once: four sheets of soft random spots that tile. In alpha the coarse spots with finer ones on top, in red, green and blue a slightly larger, coloured lot
let GRAIN=null;export const grainPic=THREE=>{if(GRAIN)return GRAIN;const N=256,d=new Uint8Array(N*N*4),sheet=(c,seed)=>{const v=new Float32Array(c*c);let s=seed;for(let i=0;i<c*c;i++){s=(s*16807)%2147483647;v[i]=s/2147483647}return(x,y)=>{const u=x*c/N,w=y*c/N,i=Math.floor(u),j=Math.floor(w);let f=u-i,g=w-j;f=f*f*(3-2*f);g=g*g*(3-2*g);const a=(p,q)=>v[(q%c)*c+p%c];return a(i,j)*(1-f)*(1-g)+a(i+1,j)*f*(1-g)+a(i,j+1)*(1-f)*g+a(i+1,j+1)*f*g-.5}},A=sheet(64,911),B=sheet(128,77),C=[1,2,3].map(k=>sheet(51,5000+k*313));
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const k=(y*N+x)*4;for(let c=0;c<3;c++)d[k+c]=Math.round((C[c](x+.5,y+.5)+.5)*255);d[k+3]=Math.max(0,Math.min(255,Math.round(((A(x+.5,y+.5)+.55*B(x+.5,y+.5))/1.6+.5)*255)))}
  const t=new THREE.DataTexture(d,N,N);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=t.magFilter=THREE.LinearFilter;t.generateMipmaps=false;t.needsUpdate=true;return GRAIN=t};
// the finished picture at a quarter of the size: four looks, each between four points, are the same sixteen points averaged
export const QUARF=`precision highp float;varying vec2 q;uniform sampler2D t;uniform vec2 px;void main(){gl_FragColor=(texture2D(t,q+px)+texture2D(t,q-px)+texture2D(t,q+vec2(px.x,-px.y))+texture2D(t,q+vec2(-px.x,px.y)))*.25;}`;
export const PLAINF=`precision highp float;varying vec2 q;uniform sampler2D t;uniform float ev;void main(){vec3 c=texture2D(t,q).rgb*exp2(ev);c=c*(1.+c*.03)/(1.+c*.75);vec3 d=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(.41667))-.055,step(.0031308,c));gl_FragColor=vec4(clamp(d,0.,1.),1.);}`;

// ---------- the microphone
export const micFor=snd=>{const cx=snd?.cx;if(!cx||!snd.out)return null;try{
    const node=(k,o)=>{const n=cx['create'+k]();for(const a in o)n[a]?.value!==undefined?n[a].value=o[a]:n[a]=o[a];return n},flt=(type,frequency,Q=.7,gain=0)=>node('BiquadFilter',{type,frequency,Q,gain});
    const I=node('Gain',{gain:1}),line=[flt('highpass',45),flt('lowshelf',170,.7,8),flt('peaking',360,1.1,1),flt('peaking',820,1.4,-3),flt('lowpass',2000,.6),flt('lowpass',3600,.5)],sat=node('WaveShaper',{}),agc=node('DynamicsCompressor',{threshold:-30,ratio:9,attack:.012,release:.42,knee:10}),O=node('Gain',{gain:.72});
    {const n=1024,c=new Float32Array(n);for(let i=0;i<n;i++){const x=i/(n-1)*2-1;c[i]=Math.tanh(x*1.7)/Math.tanh(1.7)}sat.curve=c}
    let a=I;for(const f of line){a.connect(f);a=f}a.connect(sat);sat.connect(agc);agc.connect(O);O.connect(cx.destination);
    // a little of the hall still finds its way in round the edges
    const air=node('Gain',{gain:.10}),ah=flt('highpass',1500);I.connect(ah);ah.connect(air);air.connect(O);
    for(const s of[snd.out,snd.fx]){s.disconnect();s.connect(I)}
    const nz_=(f,to)=>{const s=cx.createBufferSource(),g=node('Gain',{gain:0});s.buffer=snd.nb;s.loop=true;s.connect(f);f.connect(g);g.connect(to);s.start(0,Math.random()*2);return{f,g}};
    return{cx,I,O,S:snd,w1:nz_(flt('lowpass',150,.9),sat),w2:nz_(flt('bandpass',420,.6),sat),hiss:nz_(flt('highpass',1800,.4),O),g:[.5,.5],t:[.5,.5],k:0}}catch(e){console.error('mic',e);return{dead:true}}};
export const micSet=(mic,dt,{v,on:on_,kick,calm})=>{const t=mic.cx.currentTime,on=on_?1:0,q=clamp(v/13,0,1.15);
    for(const i of[0,1]){if(Math.random()<(i?.10:.05))mic.t[i]=Math.random();mic.g[i]+=(mic.t[i]-mic.g[i])*(i?.30:.12)}
    mic.w1.g.gain.setTargetAtTime(on*.45*q*q*(.25+1.1*mic.g[0]*mic.g[0]),t,.035);mic.w1.f.frequency.setTargetAtTime(95+110*q+60*mic.g[1],t,.06);mic.w2.g.gain.setTargetAtTime(on*.045*q*q*(.3+mic.g[1]),t,.05);mic.hiss.g.gain.setTargetAtTime(on*.0035,t,.1);if(mic.S?.ML<1)mic.O.gain.setTargetAtTime(.72/(1+(.26-.025*(clamp(v,6,12)-6))*(.45+.55*(mic.S.th??0))*(1-mic.S.ML)/.3),t,.12);
    // knocks: the housing taps against the shell
    mic.k-=dt;if(on&&kick>.5&&mic.k<=0&&!calm){mic.k=.09;const o=mic.cx.createOscillator(),g=mic.cx.createGain(),a=clamp(kick*.10,.03,.24);o.frequency.setValueAtTime(74+Math.random()*30,t);o.frequency.exponentialRampToValueAtTime(38,t+.08);g.gain.setValueAtTime(a,t);g.gain.exponentialRampToValueAtTime(.001,t+.10);o.connect(g);g.connect(mic.I);o.start(t);o.stop(t+.12)}};

export async function make({R,scene,cam,me,LAMPS,U,touch,calm,quality,opt,K,T,gz,marks,snd,tune,ring,inDeck,karts}){
  const low=touch,TL=new THREE.TextureLoader(),get=(n,o={})=>new Promise((ok,no)=>TL.load(D+n,t=>{if(low&&o.an&&!o.rep&&t.image.width>1400){const c=document.createElement('canvas');c.width=Math.round(t.image.width*.72);c.height=Math.round(t.image.height*.72);c.getContext('2d').drawImage(t.image,0,0,c.width,c.height);t.image=c}t.flipY=false;t.colorSpace=THREE.NoColorSpace;t.anisotropy=o.an??1;if(o.rep)t.wrapS=t.wrapT=THREE.RepeatWrapping;if(o.near){t.minFilter=t.magFilter=THREE.NearestFilter;t.generateMipmaps=false}else if(o.flat){t.minFilter=THREE.LinearFilter;t.generateMipmaps=false}ok(t)},undefined,no)),an=low?4:16;
  const J=await fetch(D+'hall.json').then(q=>q.json()),[lF,lP,lH,lA,lT,lM,fa,fn,pa,pn,ag,sl,nz,hT]=await Promise.all([get('l_floor.jpg',{flat:1}),get('l_ply.jpg',{flat:1}),get('l_hall.webp',{flat:1}),get('l_air.png',{near:1}),get('l_tyres.png',{near:1}),get('l_helmets.png',{near:1}),get('floor_a.jpg',{an}),get('floor_n.jpg',{an}),get('ply_a.jpg',{an}),get('ply_n.jpg',{an}),get('agg.jpg',{an,rep:1}),get('slab.jpg',{an,rep:1}),get('nz.jpg',{an:low?2:8,rep:1}),get('hits.webp',{flat:1})]);
  // the light in the air, as a block that can be looked up anywhere
  const air=(()=>{const c=document.createElement('canvas'),w=61,h=51,n=24;c.width=w;c.height=h*n;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(lA.image,0,0);const t=new THREE.Data3DTexture(new Uint8Array(x.getImageData(0,0,w,h*n).data.buffer),w,h,n);t.format=THREE.RGBAFormat;t.minFilter=t.magFilter=THREE.LinearFilter;t.unpackAlignment=4;t.needsUpdate=true;return t})();
  const HF=THREE.HalfFloatType,rt=(w,h,o={})=>new THREE.WebGLRenderTarget(w,h,{type:HF,depthBuffer:false,...o}),env0=new THREE.WebGLCubeRenderTarget(4,{type:HF}),EN=low?64:window.KPC?192:96,envT=new THREE.WebGLCubeRenderTarget(EN,{type:HF,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter}),cube=new THREE.CubeCamera(.15,70,envT);
  const SS=low?512:window.KPC?2048:1024,shT=[0,1].map(()=>{const t=rt(SS,SS,{type:THREE.UnsignedByteType,depthBuffer:true});t.depthTexture=new THREE.DepthTexture(SS,SS,THREE.UnsignedIntType);return t}),shC=[0,1].map(()=>new THREE.PerspectiveCamera(30,1,.5,14));
  const v4=()=>new THREE.Vector4(),G={zn:{value:new V3(1.85,.74,.82)},air:{value:air},nz:{value:nz},env:{value:env0.texture},uPass:{value:0},uLv:{value:0},uEnv:{value:0},uClip:{value:v4()},sh0:{value:shT[0].depthTexture},sh1:{value:shT[1].depthTexture},sm0:{value:new THREE.Matrix4()},sm1:{value:new THREE.Matrix4()},sl0:{value:v4()},sl1:{value:v4()},kt:{value:v4()},kp:{value:new V3()},lp:{value:[v4(),v4(),v4(),v4()]},time:U.time,tube:U.nTb||{value:new THREE.Color(.08,1,.27)},simc:U.nSm||{value:new THREE.Color(1,.05,.03)}};
  const NG=low?7:10,NS=72,NK=low?22:28,gA=[...Array(NG)].map(()=>new THREE.Vector4()),gB=[...Array(NG)].map(()=>new THREE.Vector4()),gC=[...Array(NG)].map(()=>new V3()),GL=[...J.lamps.map(l=>l.t==='strip'?{a:[l.x-.7,l.y,l.z],b:[l.x+.7,l.y,l.z],r:.05,c:[6.6,5.94,4.9]}:{a:[l.x-.05,l.y,l.z],b:[l.x+.05,l.y,l.z],r:.19,c:[26,24.2,21.3]}),...J.tubes.map(q=>({a:[q.x,q.a+.05,q.z],b:[q.x,q.b-.05,q.z],r:.028,tube:1}))].map(l=>({...l,x:(l.a[0]+l.b[0])/2,z:(l.a[2]+l.b[2])/2}));
  // the lights and the slices, as two small pictures the floor reads
  GL.forEach((l,i)=>l.id=i);const GN=GL.slice();const gD=new Float32Array(GL.length*12),sD=new Float32Array(NK*NS*4),ftex=(d,w,h)=>{const q=new THREE.DataTexture(d,w,h,THREE.RGBAFormat,THREE.FloatType);q.minFilter=q.magFilter=THREE.NearestFilter;q.generateMipmaps=false;q.needsUpdate=true;return q},tG=ftex(gD,3,GL.length),tS=ftex(sD,NK,NS),slc=[...Array(NS)].map(()=>[]);
  for(const l of GL){gD.set([...l.a,l.r,...l.b,0,...(l.c||[0,0,0]),0],l.id*12);l.top=Math.max(l.a[1],l.b[1]);l.pw=l.tube?1.6:l.c[1]*(l.r>.1?1:1.4)}
  const defs={NG,NS,NK,GSTR:'.62',SHT:low?6:14,SOFT:low?'.010':'.012',RT:low?5:9,REFK:low?'.30':'.5'},mat=(vertexShader,fragmentShader,uniforms,defines={},o={})=>{const m=new THREE.ShaderMaterial({vertexShader,fragmentShader,uniforms:{...G,...uniforms},defines:{...defs,...defines},side:THREE.DoubleSide,...o});TWIN.add(m);return m},TWIN=new WeakSet(),twins=new WeakMap(),
   twin=m=>{let q=twins.get(m);if(!q){q=new THREE.ShaderMaterial({vertexShader:m.vertexShader,fragmentShader:m.fragmentShader,defines:{...m.defines,MAINP:1},side:m.side,transparent:m.transparent,vertexColors:m.vertexColors,polygonOffset:m.polygonOffset,polygonOffsetFactor:m.polygonOffsetFactor,polygonOffsetUnits:m.polygonOffsetUnits});q.uniforms=m.uniforms;twins.set(m,q)}return q},
   swapped=[],slim=on=>{if(on){scene.traverseVisible(o=>{const m=o.material;if(m&&TWIN.has(m)&&!Object.prototype.hasOwnProperty.call(m,'onBeforeCompile')){swapped.push(o,m);o.material=twin(m)}})}else{for(let i=0;i<swapped.length;i+=2)swapped[i].material=swapped[i+1];swapped.length=0}};
  // ---------- take the drawn hall off the stage and put this one on
  const gone=[];for(const o of scene.children.slice())if(o.isLight||o===me||o===marks)continue;else if(o.isMesh||o.isGroup||o.isPoints)gone.push(o);
  const floorO=gone.find(o=>o.name==='floor'),plyO=gone.find(o=>o.name==='ply'),signs=gone.filter(o=>o.name==='sign'),wires=gone.filter(o=>o.name==='wire');for(const o of gone)scene.remove(o);
  const H=new THREE.Group();H.name='helmet';scene.add(H);
  const plane={rf:{value:null},px:{value:new THREE.Vector2()},pf:{value:new THREE.Vector2()},rw:{value:new THREE.Vector4(0,0,1,1)},pl:{value:v4()},polish:{value:1},rk:{value:1},rlf:{value:1}};
  const fl=new THREE.Mesh(floorO.geometry,mat(FLOORV,FLOORF,{...plane,tg:{value:tG},ts:{value:tS},ga:{value:gA},gb:{value:gB},gc:{value:gC},ta:{value:fa},tn:{value:fn},tl:{value:lF},td:{value:sl},td2:{value:ag},box:{value:new THREE.Vector4(-33,-29,67,59)}},{WOOD:0,WOODF:'13.'}));fl.position.copy(floorO.position);fl.renderOrder=-1;const pg=plyO.geometry,ply=new THREE.Mesh(pg,mat(FLOORV,FLOORF,{...plane,tg:{value:tG},ts:{value:tS},ga:{value:gA},gb:{value:gB},gc:{value:gC},ta:{value:pa},tn:{value:pn},tl:{value:lP},td:{value:sl},td2:{value:ag},box:{value:new THREE.Vector4(-33,-27,36,46)}},{WOOD:1,WOODF:'11.'}));ply.renderOrder=-1;H.add(fl,ply);
  {const h=J.hall,[p,u,c,l,ix]=await Promise.all([gun(h.p,Int16Array),gun(h.u,Int16Array),gun(h.c,Uint8Array),gun(h.l,Uint16Array),gun(h.i,Uint32Array)]),A={pk:new THREE.BufferAttribute(p,4,true),u2:new THREE.BufferAttribute(u,2,true),cl:new THREE.BufferAttribute(c,4,true),l2:new THREE.BufferAttribute(l,2,true)},tvT=new THREE.TextureLoader().load(D+'tv.jpg'),HU={tl:{value:lH},th:{value:hT},tv:{value:tvT},ga:{value:gA},gb:{value:gB},gc:{value:gC}},M=(tvT.generateMipmaps=false,tvT.minFilter=tvT.magFilter=THREE.LinearFilter,mat(HALLV,HALLF,HU)),MF=mat(HALLV,HALLF,HU,{FENCE:1});
   // the wire fence is the only thing here with holes in it. It is drawn by itself, after the solid hall: a phone's chip can then leave out everything that is hidden behind something solid
   const isF=i=>p[ix[i]*4+3]===13||p[ix[i+1]*4+3]===13||p[ix[i+2]*4+3]===13,geo=(I,b)=>{const g=new THREE.BufferGeometry();for(const k in A)g.setAttribute(k,A[k]);g.setIndex(new THREE.BufferAttribute(I,1));g.boundingBox=b;g.boundingSphere=b.getBoundingSphere(new THREE.Sphere());return g};
   for(const[a,n]of h.r){const b=new THREE.Box3(),q=new V3();let nf=0;for(let i=a;i<a+n;i++)b.expandByPoint(q.set(p[ix[i]*4],p[ix[i]*4+1],p[ix[i]*4+2]).multiplyScalar(40/32767));for(let i=a;i<a+n;i+=3)if(isF(i))nf+=3;
    let rest=ix.subarray(a,a+n),fen=null;if(nf){rest=new Uint32Array(n-nf);fen=new Uint32Array(nf);let x=0,y=0;for(let i=a;i<a+n;i+=3)if(isF(i)){fen[y++]=ix[i];fen[y++]=ix[i+1];fen[y++]=ix[i+2]}else{rest[x++]=ix[i];rest[x++]=ix[i+1];rest[x++]=ix[i+2]}}
    if(rest.length){const m=new THREE.Mesh(geo(rest,b),M);m.renderOrder=-2;H.add(m)}if(fen){const m=new THREE.Mesh(geo(fen,b),MF);m.renderOrder=-.5;H.add(m)}}}
  let fineF=null,fineM=null;const TYC=[],HEL=[],PKT=[],NKT={value:new V3(0,0,0)},fineTyres=(s,v,a,base)=>{const S=low?2:3,MX=low?26:window.KPC?340:70,pos=[],nor=[],pr=[],I=[],nr=dec(s.nr,Float32Array),P=8,R=18,rows=R*S+1;
    for(let k=0;k<rows;k++){const f=k/S,A=Math.min(R-1,Math.floor(f)),w=f-A;for(let j=0;j<P;j++){const o=(A*P+j)*3,x=v[o],y=v[o+1],c=Math.cos(w*Math.PI*2/R),q=Math.sin(w*Math.PI*2/R);pos.push(x*c-y*q,x*q+y*c,v[o+2]);nor.push(nr[o]*c-nr[o+1]*q,nr[o]*q+nr[o+1]*c,nr[o+2]);pr.push(A*P+j,(A+1)*P+j,w);if(k<rows-1&&j<P-1){const e=k*P+j;I.push(e,e+P,e+1,e+1,e+P,e+P+1)}}}
    const g=new THREE.BufferGeometry(),F=(x,n)=>new THREE.BufferAttribute(new Float32Array(x),n),n=pos.length/3;g.setAttribute('position',F(pos,3));g.setAttribute('normal',F(nor,3));g.setAttribute('pr',F(pr,3));g.setAttribute('co',new THREE.BufferAttribute(new Float32Array(n*3).fill(1),3));g.setIndex(I);const id=new THREE.InstancedBufferAttribute(new Float32Array(MX),1),ic=new THREE.InstancedBufferAttribute(new Float32Array(MX*3).fill(1),3),src=dec(s.ic,Float32Array);g.setAttribute('iid',id);g.setAttribute('ic',ic);
    const b=base.material,m=new THREE.InstancedMesh(g,mat(MANYV,MANYF,{...b.uniforms},{...b.defines,FINE:1}),MX);for(const k in b.uniforms)m.material.uniforms[k]=b.uniforms[k];m.frustumCulled=false;m.count=0;H.add(m);fineM=m;const M=new THREE.Matrix4(),C=[];for(let i=0;i<s.k;i++)C.push([a[i*12+3],a[i*12+11],0,i]);let lx=1e9,lz=1e9;const R2=low?25:window.KPC?420:64;
    return()=>{const X=cam.position.x,Z=cam.position.z;if(Math.hypot(X-lx,Z-lz)<.35)return;lx=X;lz=Z;for(const c of C)c[2]=(c[0]-X)**2+(c[1]-Z)**2;const L=C.filter(c=>c[2]<R2).sort((p,q)=>p[2]-q[2]);const cut=L.length>MX?L[MX][2]:R2;let k=0;for(const c of L){if(c[2]>=cut)break;const q=a.subarray(c[3]*12,c[3]*12+12);M.set(...q,0,0,0,1);m.setMatrixAt(k,M);id.array[k]=c[3];ic.array.set(src.subarray(c[3]*3,c[3]*3+3),k*3);k++}m.count=k;m.instanceMatrix.needsUpdate=id.needsUpdate=ic.needsUpdate=true;NKT.value.set(X,Z,k?cut:0)}};
  for(const s of J.small){const g=new THREE.BufferGeometry(),v=dec(s.v,Float32Array),n=v.length/3;g.setAttribute('position',new THREE.BufferAttribute(v,3));g.setAttribute('normal',new THREE.BufferAttribute(dec(s.nr,Float32Array),3));g.setAttribute('co',new THREE.BufferAttribute(s.c?dec(s.c,Float32Array):new Float32Array(n*3).fill(1),3));g.setAttribute('ic',new THREE.InstancedBufferAttribute(dec(s.ic,Float32Array),3));{let I=dec(s.i,Uint16Array);if(low&&s.n==='tyres'&&n===152){I=[];const q=[0,2,5,7];for(let a=0;a<18;a+=2)for(let j=0;j<3;j++){const o=a*8+q[j],p=a*8+q[j+1],o2=o+16,p2=p+16;I.push(o,o2,p,p,o2,p2)}I=new Uint16Array(I)}g.setIndex(new THREE.BufferAttribute(I,1))}   // phones: the same tyre with every other corner
   const MM=mat(MANYV,MANYF,{tl:{value:s.n==='tyres'?lT:lM},ga:{value:gA},gb:{value:gB},gc:{value:gC}},{FINE:0,TYRE:s.n==='tyres'?1:0,TYRE_S:s.n==='tyres'?'1.':'0.',TH:'.095',RT_:'.30'}),a=dec(s.m,Float32Array),M=new THREE.Matrix4();MM.uniforms.nk=NKT;if(s.n==='tyres'&&n===152)fineF=fineTyres(s,v,a,{material:MM});
   // in groups, twelve metres square: a group that is out of the picture is not drawn at all
   const cells=new Map(),cc=dec(s.ic,Float32Array);for(let i=0;i<s.k;i++){const k=Math.floor(a[i*12+3]/12)+','+Math.floor(a[i*12+11]/12);let L=cells.get(k);if(!L)cells.set(k,L=[]);L.push(i)}
   for(const L of cells.values()){const q=new THREE.BufferGeometry();for(const k of['position','normal','co'])q.setAttribute(k,g.attributes[k]);q.setIndex(g.index);const id=new Float32Array(L),ic=new Float32Array(L.length*3);L.forEach((i,j)=>ic.set(cc.subarray(i*3,i*3+3),j*3));q.setAttribute('iid',new THREE.InstancedBufferAttribute(id,1));q.setAttribute('ic',new THREE.InstancedBufferAttribute(ic,3));
    const m=new THREE.InstancedMesh(q,MM,L.length);L.forEach((i,j)=>{M.set(...a.subarray(i*12,i*12+12),0,0,0,1);m.setMatrixAt(j,M)});m.computeBoundingSphere();m.boundingSphere.radius+=.1;H.add(m);(s.n==='tyres'?TYC:HEL).push(m)}}
  const KTS=karts||[];if(KTS.length)model(`raw/models/${window.KPC?'kart_near':'kart_far'}.glb`).then(gl=>{gl.scene.updateMatrixWorld(true);const parts=[];gl.scene.traverse(o=>{if(o.isMesh&&o.material.map)parts.push(o)});const src=parts[0].material,fx=x=>{if(x){x.colorSpace=THREE.NoColorSpace;x.needsUpdate=true}return x},
   MK=mat(COCKV,cockF(LIGHT+SHADE).replace('-d/64.','d/64.'),{tc:{value:fx(src.map)},tn:{value:fx(src.normalMap)},to:{value:fx(src.roughnessMap||src.metalnessMap)},has:{value:1},cloth:{value:0},glow:{value:0},scr:{value:0},wear:{value:0},tw:{value:null},col:{value:src.color.clone()},rm:{value:new THREE.Vector2(src.roughness,src.metalness)}},{FLIPY:'(-1.)'}),
   L=[...KTS].sort((a,b)=>a[0]-b[0]),v=new V3(),M=new THREE.Matrix4(),N=new THREE.Matrix3();for(let g0=0;g0<L.length;g0+=5){const p=[],nn=[],uv=[],ix=[];for(const[x,z,a]of L.slice(g0,g0+5)){const kM=new THREE.Matrix4().makeRotationY(-a).setPosition(x,0,z);
     for(const o of parts){M.multiplyMatrices(kM,o.matrixWorld);N.getNormalMatrix(M);const A=o.geometry.attributes,b=p.length/3,I=o.geometry.index.array;for(let i=0;i<A.position.count;i++){v.fromBufferAttribute(A.position,i).applyMatrix4(M);p.push(v.x,v.y,v.z);v.fromBufferAttribute(A.normal,i).applyMatrix3(N).normalize();nn.push(v.x,v.y,v.z);uv.push(A.uv.getX(i),A.uv.getY(i))}for(const i of I)ix.push(b+i)}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nn,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeBoundingSphere();const m=new THREE.Mesh(g,MK);m.name='pitkarts';m.matrixAutoUpdate=false;H.add(m);PKT.push(m)}}).catch(e=>console.warn('pit karts',e));
  for(const s of signs){const o=s.material,m=new THREE.Mesh(s.geometry,mat(SIGNV,SIGNF,{map:{value:o.map},col:{value:o.color},hasMap:{value:o.map?1:0}},{},{transparent:true,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4,side:THREE.FrontSide}));if(!s.geometry.attributes.normal)s.geometry.computeVertexNormals();s.updateMatrixWorld(true);m.matrixAutoUpdate=false;m.matrix.copy(s.matrixWorld);m.renderOrder=1;H.add(m)}
  // ---------- the kart: real plastic, cloth and rubber, in its own colours
  const P=me.userData.p,own=o=>{for(const n of['wheel_fl','wheel_fr','axle_r','steer','driver','head','arms','dash'])for(let q=o;q&&q!==me;q=q.parent)if(q===P[n])return n;return'body'};
  me.traverse(o=>{if(!o.isMesh)return;const m=o.material,w=own(o);if(w==='dash'){m.color.setScalar(.55);return}if(!m.isMeshLambertMaterial){return}
   const k=m.customProgramCacheKey?.()||'',kind=w==='arms'||w==='driver'?3:m.map?2:k==='ink1'?1:/wheel|axle/.test(w)?4:0,q=mat(KARTV,KARTF,{col:{value:m.color.clone()},map:{value:m.map},hasMap:{value:m.map?1:0},sp:{value:0}},{KIND:kind,LEG:1,TY:/wheel|axle/.test(w)?'1.':'0.',...(m.vertexColors?{USE_VC:1}:{})},{vertexColors:!!m.vertexColors});if(kind===4&&m.vertexColors)q.defines.KIND=0;
   if(w==='arms'){const f=m.onBeforeCompile;q.onBeforeCompile=s=>f.call(m,s);q.customProgramCacheKey=()=>'hcarms'}o.material=q;o.userData.dark=false});
  // the hire karts' own wheel: a blue plate with its buttons, where the racing kart has a little screen
  if(P.dash)P.dash.visible=false;{const c=document.createElement('canvas');c.width=512;c.height=288;const x=c.getContext('2d'),im=(()=>{let q=null;me.traverse(o=>{const m=o.material?.uniforms?.map?.value;if(m&&!q)q=m.image});return q})();x.fillStyle='#1f7fd0';x.fillRect(0,0,512,288);x.fillStyle='#2f93e2';x.beginPath();x.moveTo(0,0);x.lineTo(512,0);x.lineTo(400,60);x.lineTo(112,60);x.fill();
   for(const[u,v,q,k]of[[92,92,25,'#16181b'],[256,72,25,'#16181b'],[420,92,27,'#1f8f4c'],[190,214,25,'#16181b'],[322,214,25,'#16181b'],[256,150,21,'#16181b']]){x.fillStyle='rgba(6,20,40,.55)';x.beginPath();x.arc(u+3,v+5,q+6,0,7);x.fill();x.fillStyle='#0c0d0f';x.beginPath();x.arc(u,v,q+4,0,7);x.fill();x.fillStyle=k;x.beginPath();x.arc(u,v,q,0,7);x.fill();x.fillStyle='rgba(255,255,255,.16)';x.beginPath();x.arc(u-q*.25,v-q*.3,q*.5,0,7);x.fill()}
   if(im?.width)x.drawImage(im,im.width*.606,im.height*.019,im.width*.071,im.height*.077,78,176,56,84);
   const tx=new THREE.CanvasTexture(c);tx.flipY=false;tx.colorSpace=THREE.SRGBColorSpace;tx.anisotropy=8;const g=new THREE.BufferGeometry(),W2=.088,B2=.058,H2=.050,d=.009,F=[[-W2,H2],[W2,H2],[B2,-H2],[-B2,-H2]],ps=[],uv=[],nn=[],ix=[],up=new V3(Math.sin(.62),Math.cos(.62),0),to=new V3(-Math.cos(.62),Math.sin(.62),0),put=(a,b,h,u,v,n)=>{ps.push(up.x*b+to.x*h,up.y*b+to.y*h,a);uv.push(u,v);nn.push(...n)};
   for(const[a,b]of F)put(a,b,d,.5+a/(2*W2),.5-b/(2*H2),to.toArray());ix.push(0,3,2,0,2,1);F.forEach(([a,b],i)=>{const[e,f]=F[(i+1)%4],k=ps.length/3,n=up.clone().multiplyScalar(Math.sign(b+f)||0).add(new V3(0,0,Math.sign(a+e)||0)).normalize().toArray();put(a,b,d,.02,.5,n);put(e,f,d,.02,.5,n);put(e,f,0,.02,.5,n);put(a,b,0,.02,.5,n);ix.push(k,k+1,k+2,k,k+2,k+3)});
   g.setAttribute('position',new THREE.Float32BufferAttribute(ps,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nn,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);const m=new THREE.Mesh(g,mat(KARTV,KARTF,{col:{value:new THREE.Color(1,1,1)},map:{value:tx},hasMap:{value:1},sp:{value:0}},{KIND:2,LEG:0,TY:'0.'}));
   P.dash.updateWorldMatrix(true,true);P.steer.updateWorldMatrix(true,true);const b=new THREE.Box3().setFromObject(P.dash),q=b.getCenter(new V3());P.steer.worldToLocal(q);m.position.copy(q).addScaledVector(up,-.018).addScaledVector(to,.004);P.steer.add(m)}
  if(marks){marks.material=new THREE.ShaderMaterial({vertexShader:`varying vec3 vP;varying vec2 q;varying vec2 dr;void main(){vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vP=w.xyz;q=position.xz;dr=normalize(instanceMatrix[0].xz);gl_Position=projectionMatrix*viewMatrix*w;}`,
   fragmentShader:`precision highp float;varying vec3 vP;varying vec2 q;varying vec2 dr;uniform sampler2D nz;void main(){if(abs(q.x)>.497)discard;float s=dot(vP.xz,dr),e=1.-smoothstep(.22,.5,abs(q.y)),a=texture2D(nz,vec2(s*.11,q.y*1.7+.3)).b,b=texture2D(nz,vec2(s*.55,q.y*4.1)).g,g=texture2D(nz,vP.xz*2.3).b;float k=e*smoothstep(.22,.72,a*.45+b*.35+g*.20)*.62;gl_FragColor=vec4(vec3(.006),k);}`,
   uniforms:{nz:G.nz||{value:nz}},transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,blending:THREE.CustomBlending,blendSrc:THREE.SrcAlphaFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor})}
  scene.background=new THREE.Color(.004,.006,.012);R.shadowMap.enabled=false;R.toneMapping=THREE.NoToneMapping;

  // ---------- drawing
  const LN={as:{value:new THREE.Vector2(1,1)},tn:{value:new THREE.Vector2(0,0)},th:{value:1},uBar:{value:1},uFit:{value:0},bq:{value:new Float32Array(8)},uq:{value:new Float32Array(6)}};let w0=0,h0=0,nw=0,nh=0;   // the picture as it is made, and as it is finished: at the size of the glass

  let refl=null;const mcam=new THREE.PerspectiveCamera(),vv=new V3(),bz=new THREE.Vector2(),sorted=[],PW={hall:170,deck:95,east:120,strip:42};mcam.matrixAutoUpdate=false;mcam.matrixWorldAutoUpdate=false;
  const Hc={ldt:.016,snap:true,DIAL,scale:low?.56:window.RAW_PC?1:.80};   // how fine the scene is drawn, against the finished picture. How that is shared out is in rings.js
  Hc.kit={mat,G,glsl:LIGHT,vs:COCKV,fs:cockF(LIGHT+SHADE),movers:[],inDeck:(x,z)=>Hc.inDeck(x,z)};   // for drawing other karts in this hall's light (raw/rivals.js)
  const TOP=low?.80:window.RAW_PC?1.25:1.0,RG=rings({THREE,R,low,action:!!CAM,top:TOP,nominal:()=>({th:1.16*DIAL.view[1],u:DIAL.lens[1]})});Hc.RG=RG;
  // phones: one ladder of picture sizes, sharpest first. Measured on an iPhone: nearly all of a frame is pixels, and half of those are the camera effects, which only the height brings down. So the height comes down first and the scene keeps its detail
  const LAD=[[1080,.80],[1080,.68],[1080,.56],[990,.56],[900,.56],[840,.56],[790,.54],[750,.52],[720,.50],[700,.46],[700,.42]];
  if(low){let r=2;try{const q=JSON.parse(localStorage.getItem('raw.hc.q')||'null');if(q&&q.v===2&&q.r>=0&&q.r<LAD.length){r=q.r;if(q.top>=0&&Date.now()-q.at<72e5)Hc.top0=q.top}}catch(e){}Hc.rung=r;Hc.tall=LAD[r][0];Hc.scale=LAD[r][1];Hc.nk=13}   // where this phone settled last time; 13 lights asked per spot of floor (22 costs 2 ms more on the iPhone and looks the same)
  // the scene is drawn in three boxes, finest in the centre (rings.js). They are made at their largest and drawn as small as the machine needs
  Hc.fit=()=>RG.fit(Hc.scale);
  Hc.resize=(w,h)=>{RG.resize(w,h);Hc.glass(w,h,low?.40:.62);Hc.fit()};
  Hc.glass=(w,h,k)=>{refl?.dispose();refl=rt(Math.round(w*k),Math.round(h*k),{depthBuffer:true,samples:low?2:4,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});plane.rf.value=refl.texture;const k0=low?.38:.5;plane.px.value.set(k0/refl.width,k0/refl.height)};
  const blank=new THREE.DataTexture(new Uint8Array([0,0,0,255]),1,1);blank.needsUpdate=true;
  const headOff=f=>{const h=P.head.visible;P.head.visible=false;f();P.head.visible=h};
  let face=0,first=true,turn=0;const was=[0,1].map(()=>({l:null,m:new THREE.Matrix4(),s:new THREE.Matrix4()})),mi=new THREE.Matrix4();Hc.was=was;const RM=new THREE.Matrix4(),nrm=new V3();
  const zoneAt=(x,y)=>{const q=clamp((x+16)/3.6,0,1),k=q*q*(3-2*q),Z=G.zn.value;return lerp(y>2.2?Z.z:Z.y,Z.x,k)};
  Hc.light=()=>{const m=me.position,y=m.y,U_=me.userData,zk=zoneAt(m.x,y);G.kp.value.set(m.x,y,m.z);const h=me.rotation.y;G.kt.value.set(m.x,m.z,Math.cos(h),-Math.sin(h));
    {const q=y+.45;G.uLv.value=y<.15?clamp((q-.55)/.6,0,1):y<2.5?Math.min(2,(y-.15)*3.1):2+clamp((q-3.25)/.6,0,1)}
    // the lamps that matter to the kart, strongest first. Under the deck only the strips can reach it
    const roof=y<1.4&&Hc.inDeck(m.x,m.z);for(const l of LAMPS){const dx=l.x-m.x,dz=l.z-m.z,dy=l.y-y-.3,d2=dx*dx+dz*dz+dy*dy;const g=dy<.3||(roof?l.t!=='strip':l.t==='strip'&&y>1.4)?0:PW[l.t]*dy*dy/(d2*d2);l._g=Hc.snap||l._g===undefined?g:l._g+(g-l._g)*Math.min(1,Hc.ldt*7)}Hc.snap=false;
    sorted.length=0;sorted.push(...LAMPS);sorted.sort((a,b)=>b._g-a._g);const fade=(i,n)=>{const g=sorted[i]?._g||0,h=sorted[n]?._g||0;return g>1e-3?clamp((g-h)/(g*.35),0,1)*Math.min(1,g*8):0};for(let i=0;i<4;i++){const l=sorted[i];G.lp.value[i].set(l.x,l.y,l.z,PW[l.t]*zk*fade(i,3))}
    turn^=1;mi.copy(me.matrixWorld).invert();for(const i of[0,1]){const l=sorted[i],c=shC[i],w_=was[i];G['sl'+i].value.set(l.x,l.y,l.z,PW[l.t]*zk*fade(i,2));if(G['sl'+i].value.w<=0){w_.l=null;continue}
      // on phones the two shadows are drawn in turn; the one that waits is carried along with the kart
      if(low&&w_.l===l&&turn!==i&&!Hc.cut){G['sm'+i].value.copy(w_.s).multiply(w_.m).multiply(mi);continue}c.position.set(l.x,l.y,l.z);c.up.set(1,0,0);vv.set(m.x,y+.3,m.z);const d=c.position.distanceTo(vv);c.lookAt(vv);c.fov=2*Math.atan(1.35/d)*57.3;c.near=Math.max(.05,d-1.6);c.far=d+3;c.updateProjectionMatrix();c.updateMatrixWorld();G['sm'+i].value.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse);w_.l=l;w_.s.copy(G['sm'+i].value);w_.m.copy(me.matrixWorld);
      const par=me.parent,vis=H.visible;H.visible=false;const mk=marks?.visible;if(marks)marks.visible=false;R.setRenderTarget(shT[i]);G.uPass.value=2;G.sh0.value=G.sh1.value=blank;R.render(scene,c);H.visible=vis;if(marks)marks.visible=mk}
    G.sh0.value=shT[0].depthTexture;G.sh1.value=shT[1].depthTexture};
  // phones: the pictures nobody looks at directly carry less. The floor's polish shows the plain tyres and no shelf helmets; the kart's 64-point surroundings show the building alone
  const lite=(on,all)=>{if(!low)return;for(const m of HEL)m.visible=!on;for(const m of PKT)m.visible=!on;if(fineM)fineM.visible=!on;if(all)for(const m of TYC)m.visible=!on;if(on){lite.z=NKT.value.z;NKT.value.z=0}else NKT.value.z=lite.z};
  Hc.around=()=>{ // one side of the kart's surroundings each frame, for its reflections
    lite(true,true);G.env.value=env0.texture;G.uEnv.value=0;G.uPass.value=2;const mv=me.visible;me.visible=false;cube.position.set(me.position.x,me.position.y+.75,me.position.z);cube.updateMatrixWorld(true);if(first){cube.update(R,scene);first=false}else{const c=cube.children[face];R.setRenderTarget(envT,face);R.render(scene,c);face=(face+1)%6}me.visible=mv;G.env.value=envT.texture;G.uEnv.value=1;lite(false,true)};
  // which lights count where. All of it follows from where the camera is, and nothing from which way it looks, so nothing can jump when he turns his head
  Hc.streaks=()=>{fineF?.();const X=cam.position.x,Y=cam.position.y,Z=cam.position.z,tb=G.tube.value,sm=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};for(const s of slc)s.length=0;
    for(const l of GL){const x=l.x-X,z=l.z-Z,D=Math.hypot(x,z)+.01,h=Math.max(.6,Y)+Math.max(.4,l.top),w=1-sm(38,50,D);l.e=Math.hypot(D,l.top-Y);if(l.tube)gD.set([tb.r*.94+.06,tb.g*.94+.06,tb.b*.94+.06].map(v=>v*5.2),l.id*12+8);if(w<=0)continue;
      const az=Math.atan2(z,x),W=Math.min(3.2,.14+1.7*h/Math.hypot(D,h)+(l.tube?0:.8/D)+Math.max(0,1.6-D*.4)),im=l.pw*w/(D*D+h*h)*(Y>3?(l.top<2.75?.03:1):(l.top>2.75&&x+X<-15.5?.03:1)),n0=Math.floor((az-W+Math.PI)/6.2831853*NS),n1=Math.floor((az+W+Math.PI)/6.2831853*NS);
      for(let i=n0;i<=n1&&i<n0+NS;i++){const j=((i%NS)+NS)%NS,m=(j+.5)/NS*6.2831853-Math.PI;let d=Math.abs(m-az);d=Math.min(d,6.2831853-d);slc[j].push([im*(1.02-clamp(d/W,0,1)**2),l.id,az,W,w])}}
    let mx=0;const NKc=Math.max(1,Math.min(NK,Hc.nk||NK));for(let j=0;j<NS;j++){const s=slc[j];mx=Math.max(mx,s.length);s.sort((a,b)=>b[0]-a[0]);const cut=s.length>NKc?s[NKc][0]:0;for(let i=0;i<NK;i++){const o=(j*NK+i)*4,q=i<NKc?s[i]:null;if(!q){sD[o+3]=0;continue}sD[o]=q[1];sD[o+1]=q[2];sD[o+2]=q[3];sD[o+3]=q[4]*(cut?clamp((q[0]-cut)/(cut*.6+1e-9),0,1):1)}}Hc.mx=mx;tG.needsUpdate=tS.needsUpdate=true;
    GN.sort((a,b)=>a.e-b.e);const E=GN[NG].e;for(let i=0;i<NG;i++){const l=GN[i],q=1-(l.e/E)**4;gA[i].set(...l.a,l.r);gB[i].set(...l.b,q*q);gC[i].fromArray(gD,l.id*12+8)}};
  const MS={s:null,f:1};
  Hc.mirror=()=>{ // the hall upside down in the polish
    if(Hc.noMirror)return;
    const m=me.position,h=me.rotation.y,by=m.y-(me.userData.hop||0),flat=by<.04||by>2.67,st=flat?0:Math.atan(me.userData.sf||0);MS.s=MS.s===null?st:MS.s+(st-MS.s)*Math.min(1,Hc.ldt*9);if(flat&&Math.abs(MS.s)<.006)MS.s=0;const sx=MS.s,yt=by<.04?0:by>2.67?2.7:by;MS.f+=((Math.abs(st-sx)<.02?1:0)-MS.f)*Math.min(1,Hc.ldt*7);plane.rk.value=MS.f;nrm.set(-Math.sin(sx)*Math.cos(h),Math.cos(sx),Math.sin(sx)*Math.sin(h)).normalize();const y0=yt,w=nrm.x*m.x+nrm.y*y0+nrm.z*m.z,n=nrm;plane.pl.value.set(n.x,n.y,n.z,w);G.uClip.value.set(n.x,n.y,n.z,w-.03);
    RM.set(1-2*n.x*n.x,-2*n.x*n.y,-2*n.x*n.z,2*w*n.x,-2*n.x*n.y,1-2*n.y*n.y,-2*n.y*n.z,2*w*n.y,-2*n.x*n.z,-2*n.y*n.z,1-2*n.z*n.z,2*w*n.z,0,0,0,1);
    cam.updateMatrixWorld();mcam.projectionMatrix.copy(cam.projectionMatrix);mcam.projectionMatrixInverse.copy(cam.projectionMatrixInverse);mcam.matrixWorld.multiplyMatrices(RM,cam.matrixWorld);mcam.matrixWorldInverse.copy(mcam.matrixWorld).invert();mcam.near=cam.near;mcam.far=cam.far;
    G.uPass.value=1;const f=fl.visible,pv=ply.visible;fl.visible=false;ply.visible=by<1.8;const mk=marks?.visible;if(marks)marks.visible=false;lite(true);R.setRenderTarget(refl);R.render(scene,mcam);lite(false);fl.visible=f;ply.visible=pv;if(marks)marks.visible=mk;G.uPass.value=0};
  // the old kart still throws the shadow; what he sees is the new one
  const oldk=me.children.slice(),ck=Hc.oldkart?null:await cockpit({kart:HONDA?'zip':low?'bmkart_lo':'bmkart',me,low,mat:x=>mat(COCKV,cockF(LIGHT+SHADE),x,{FLIPY:'(-1.)'})});if(ck)ck.visible=false;Hc.ck=ck;
  // the wheel's own screen, fed by the timing
  const ts=!ck?.userData.lcd?null:HONDA?alfano(ck.userData.lcd,ck.userData.leds,low):tsScreen(ck.userData.lcd,low);document.fonts?.load('700 30px Oxanium').catch(()=>{});Hc.ts=ts;const TSNO={on:true,t:17.42,sec:['pur','grn'],i:2,pos:1,laps:[{n:1,t:33.21,ok:true},{n:2,t:31.88,ok:true}],valid:true},tsDraw=()=>{const s=window.RAWGAME?.dash?.()||TSNO;ts?.draw(s,performance.now());used=s.on?used+Math.hypot(K.vx,K.vy)*Hc.ldt:0;ck.userData.charge?.(Math.max(.13,1-used/9000))};let used=0;
  // what throws the kart's shadow and shows in the polish: the light kart made for other drivers, a twentieth of the old one's corners. Until it has come, the old one
  const flatN=new THREE.DataTexture(new Uint8Array([128,128,255,255]),1,1);flatN.needsUpdate=true;
  let light_=null;const kartIn=on=>{for(const o of oldk)o.visible=on&&!light_;if(light_)light_.visible=on};
  if(ck)(async()=>{try{const[a,b]=await Promise.all([HONDA?'zip_far':'kart_far','driver_far'].map(n=>model(`raw/models/${n}.glb`))),g=new THREE.Group(),fx=x=>{if(x){x.colorSpace=THREE.NoColorSpace;x.needsUpdate=true}return x};
    for(const s of[a.scene,b.scene]){s.traverse(o=>{if(!o.isMesh)return;const m=o.material;o.material=mat(COCKV,cockF(LIGHT+SHADE),{tc:{value:fx(m.map)},tn:{value:fx(m.normalMap)||flatN},to:{value:fx(m.roughnessMap||m.metalnessMap)},has:{value:m.map?1:0},cloth:{value:0},glow:{value:0},scr:{value:0},wear:{value:0},tw:{value:null},col:{value:m.color.clone()},rm:{value:new THREE.Vector2(m.roughness,m.metalness)}},{FLIPY:'(-1.)'});o.frustumCulled=false});g.add(s)}
    me.add(g);light_=g;kartIn(true)}catch(e){console.warn('light kart',e)}})();
  Hc.scene=()=>{if(out?.on){kartIn(false);out.visible=true;{const M=S.run?null:window.RAWGAME?.lap?.st,s=M?M.st:K.steer,v=M?M.v:Math.hypot(K.vx,K.vy);out.userData.pose(clamp(s*2.6,-1.7,1.7),s,v*Hc.ldt/.121,clamp(s*.8,-.35,.35))}scene_();kartIn(true);out.visible=false}else if(ck&&Hc.follow){kartIn(false);ck.visible=true;tsDraw();ck.userData.pose(1.35*Math.tanh(K.steer*2.3/1.35),K.steer,S.run&&!Hc.still?Math.hypot(K.vx,K.vy)*Hc.ldt/.121:0);scene_();kartIn(true);ck.visible=false}else scene_()};let out=null;Hc.shots=shots({T,gz,me,K});const outs={};Hc.show=async(on,k)=>{const q=k?k==='honda':HONDA;if(on&&out&&out.q!==q){out.on=out.visible=false;out=null}if(on&&!out)out=outs[q]??=await outside({kart:q?'zip':'teamsport',me,low,mat:x=>mat(COCKV,cockF(LIGHT+SHADE),x,{FLIPY:'(-1.)'})});if(out){out.on=on;out.q??=q}Hc.out=out};
  const BG=new THREE.Color(.004,.006,.012),oldC=new THREE.Color();
  const sub=new THREE.Matrix4();
  // how far to one side this frame is drawn, in points
  const hal=(i,b)=>{let f=1,r=0;while(i>0){f/=b;r+=f*(i%b);i=Math.floor(i/b)}return r-.5};let jn=0;const JO=RG.list[0].j,P0=new THREE.Matrix4();
  const shoot=(q,m,mask)=>{cam.projectionMatrix.copy(m);cam.projectionMatrixInverse.copy(m).invert();plane.pf.value.set(1/q.W,1/q.H);plane.rw.value.copy(q.rw);R.setRenderTarget(q.t);R.clear();if(mask)R.render(mask,FC);R.render(scene,cam);scene.matrixWorldAutoUpdate=false};
  let ordN=0;const ORD=(o,v)=>{const m=o.material;if(o.isMesh&&m&&!Array.isArray(m)&&!m.transparent&&m.depthWrite!==false&&m.depthTest!==false&&m.blending===THREE.NormalBlending&&o.renderOrder===0)o.renderOrder=v},
   // what is drawn first: the kart and the driver (nearest, and they hide most), other karts, tyres and helmets, the hall, and the floor last. Nothing hidden then needs its light worked out
   order=()=>{if(ordN++%90)return;me.traverse(o=>ORD(o,-5));for(const k of Hc.kit.movers)k.traverse(o=>ORD(o,-4));H.traverse(o=>{if(o.material&&o.material.defines&&'FINE' in o.material.defines)ORD(o,-3)})},
   scene_=()=>{order();G.uPass.value=0;const bg=scene.background,ac=R.autoClear;R.getClearColor(oldC);const oa=R.getClearAlpha();scene.background=null;R.autoClear=false;R.setClearColor(BG,1);slim(true);const au=scene.matrixWorldAutoUpdate;
    Hc.alt?Hc.alt():RG.draw(P0,LN,shoot);scene.matrixWorldAutoUpdate=au;
    slim(false);cam.projectionMatrix.copy(P0);cam.projectionMatrixInverse.copy(P0).invert();scene.background=bg;R.autoClear=ac;R.setClearColor(oldC,oa);R.setRenderTarget(null)};
  // ---------- the picture
  const FS=new THREE.Scene(),FC=new THREE.OrthographicCamera(-1,1,1,-1,0,1),FQ=new THREE.Mesh(new THREE.PlaneGeometry(2,2));FQ.frustumCulled=false;FS.add(FQ);
  const fm=(fragmentShader,uniforms,defines={})=>new THREE.ShaderMaterial({vertexShader:FSV,fragmentShader,uniforms,defines,depthTest:false,depthWrite:false}),u=v=>({value:v}),pass=(m,to)=>{FQ.material=m;R.setRenderTarget(to);R.render(FS,FC)};
  const RV={rvN:{value:0},rvI:{value:[...Array(MV)].map(()=>new THREE.Matrix4())},rvM:{value:[...Array(MV)].map(()=>new THREE.Matrix4())}};
  // where each other kart is now, and where it was when the last picture was made
  const movers=()=>{const L=Hc.kit.movers,n=Math.min(MV,L.length);RV.rvN.value=n;for(let i=0;i<n;i++){const o=L[i],u=o.userData;RV.rvI.value[i].copy(o.matrixWorld).invert();if(u.was&&!jFirst&&!Hc.cut)RV.rvM.value[i].multiplyMatrices(u.was,RV.rvI.value[i]);else RV.rvM.value[i].identity();(u.was??=new THREE.Matrix4()).copy(o.matrixWorld)}};
  const mJ=fm(JOINF.replace('uniform float k,rst;','uniform float k,rst;uniform mat4 wm,wi;').replace('if(D<0.)P=(km*vec4(P,1.)).xyz;','if(D<0.){vec3 l=(wi*vec4(P,1.)).xyz;P=((dot(l,l)<.046?wm:km)*vec4(P,1.)).xyz;}'),{wm:u(new THREE.Matrix4()),wi:u(new THREE.Matrix4()),...RV,...RG.uniforms,h:u(null),hr:u(new THREE.Vector2()),iv:u(new THREE.Matrix4()),pv:u(new THREE.Matrix4()),km:u(new THREE.Matrix4()),cp:u(new V3()),k:u(CAM?.15:.09),rst:u(1),...LN}),mD=fm(DOWNF,{t:u(null),px:u(new THREE.Vector2()),thr:u(0)}),mU=fm(UPF,{t:u(null),t2:u(null),px:u(new THREE.Vector2()),k:u(.5)}),mL=fm(LUMF,{t:u(null)}),mA=fm(ADAPTF,{t:u(null),t2:u(null),k:u(1)}),
    mQ=fm(QUARF,{t:u(null),px:u(new THREE.Vector2())}),mS=fm(CAM?LENSF.replace('vec3 g=texture2D(gl,s0).rgb;','vec3 g=texture2D(gl,s0).rgb;c+=texture2D(flt,s0).rgb*uFl;').replace('uniform vec4 wob[3];','uniform vec4 wob[3];uniform sampler2D flt;uniform float uFl;'):LENSF,{...(CAM?{flt:u(null),uFl:u(0)}:{}),...RV,...LN,iv:u(new THREE.Matrix4()),pv:u(new THREE.Matrix4()),cp:u(new V3()),amt:u(0),uEd:u(0),uCl:u(1),px:u(new THREE.Vector2()),t:u(null),gl:u(null),ex:u(null),nz:u(nz),sm:u(nz),res:u(new THREE.Vector2()),uFr:u(1),uGl:u(1),uSm:u(1),uAuto:u(1),uNo:u(1),uPu:u(1),ev:u(0),tm:u(0),uVi:u(0),uCe:u(.3),uSo:u(0),uSa:u(1),uWa:u(0),wob:u([v4(),v4(),v4()])},{BT:low?11:22,BP:low?4:5,BC:low?9:15}),mF=fm(FILEF,{t:u(null),ts:u(null),gt:u(grainPic(THREE)),res:u(new THREE.Vector2()),sr:u(new THREE.Vector2()),uSh:u(1),uCr:u(1),fast:u(0),uGr:u(0),uGs:u(.3),uCe:u(.3),uSo:u(0),tm:u(0)}),mP=fm(PLAINF,{t:u(null),ev:u(1.2)});
  // The action camera only (Ben, 27 December 2026: yes to South Coast's lens flare on TeamSport's lights, "with the Action cam only, so Classic stays exactly as it is"). The lamps are the hall's own, none added: raw/flare.js draws what the glass makes of each
  let FL=null,flT=null;if(CAM)try{const{flares}=await import('../raw/flare.js'),L=GN.map((l,i)=>{const t=l.tube?'tube':J.lamps[i].t,y=(l.a[1]+l.b[1])/2;return{p:[l.x,y-(t==='tube'?0:.12),l.z],d:t==='tube'?null:[0,-1,0],c:t==='tube'?[.1,1,.3]:t==='strip'?[.92,1,.90]:[1,.96,.86],k0:t==='tube'?.085:t==='strip'?.22:.70,k:0,core:t==='hall'||t==='deck'?1:0,seen:t==='tube',t}});FL=flares({LIGHTS:L,LN,LENSG,nz,low,lit:true});FL.L=L;FL.k=2.6;Hc.flares=FL}catch(e){console.warn('no flares',e)}
  const flare=(dt,seen)=>{const U=mS.uniforms,m=me.position,roof=m.y<1.4&&Hc.inDeck(m.x,m.z),tc=G.tube.value,mx=Math.max(tc.r,tc.g,tc.b,.01),e=Math.min(1,dt*8);
    // from under the deck only its own strips are in sight, and from on top of it none of them
    for(const l of FL.L){const on=l.t==='tube'?1:roof?l.t==='strip'?1:0:l.t==='strip'&&m.y>1.4?0:1;l.k+=(l.k0*on-l.k)*e;if(l.t==='tube'){l.c[0]=tc.r/mx;l.c[1]=tc.g/mx;l.c[2]=tc.b/mx}}
    const dv=low?2.6:2;flT??=rt(Math.ceil(w0/dv),Math.ceil(h0/dv));if(!Hc.still)FL.step(cam,P0,seen,{asp:w0/h0,am:S.on?Math.min(1.6,S.j||0):0,run:S.run&&!Hc.shot,open:calm?0:clamp(.0100*DIAL.blur[1]/Math.max(dt,.004),0,.9),t:S.t});
    const a=R.autoClear,ca=R.getClearAlpha();R.getClearColor(oldC);R.setClearColor(0,0);R.setRenderTarget(flT);R.clear();R.autoClear=false;R.render(FL.scene,FC);R.autoClear=a;R.setClearColor(oldC,ca);R.setRenderTarget(null);U.flt.value=flT.texture;U.uFl.value=Hc.noFlares?0:FL.k*(.35+.65*DIAL.glare[1]/1.25)*(Hc.shot?.6:1)};
  let sml=null,ldr=null,chain=[],ups=[],tj=[],jt=0,jFirst=true;let WH=null;const pWh=new THREE.Matrix4(),tPV=new THREE.Matrix4(),pMe=new THREE.Matrix4(),TS=low?1:1.15;const lumT=rt(64,64,{generateMipmaps:true,minFilter:THREE.LinearMipmapNearestFilter}),adT=[0,1].map(()=>rt(1,1));let ai=0,aFirst=true;
  Hc.size=(SW,SH,pr)=>{last=[SW,SH,pr];if(!Hc.fixed)pr=Math.max(pr,Math.min(window.devicePixelRatio||1,3));w0=Math.round(SW*pr);h0=Math.round(SH*pr);const cap=low?Hc.tall||1080:window.RAW_PC?2160:1440,s=Math.min(1,cap/h0);w0=Math.round(w0*s);h0=Math.round(h0*s);Hc.resize(w0,h0);const gl_=Math.max(pr*s,Math.min(pr,(Hc.nat||(low?1330:window.RAW_PC?2160:1944))/SH));R.setPixelRatio(gl_);R.setSize(SW,SH);nw=Math.floor(SW*gl_);nh=Math.floor(SH*gl_);
    sml?.dispose();ldr?.dispose();if(flT){flT.dispose();flT=null}[...chain,...ups].forEach(t=>t.dispose());const TW=Math.round(w0*TS),TH=Math.round(h0*TS);tj.forEach(q=>q.dispose());tj=[rt(TW,TH),rt(TW,TH)];jFirst=true;mJ.uniforms.hr.value.set(TW,TH);mS.uniforms.px.value.set(1/TW,1/TH);mQ.uniforms.px.value.set(1/w0,1/h0);{const a=w0/h0,l=Math.hypot(a,1);LN.as.value.set(a/l,1/l)}ldr=new THREE.WebGLRenderTarget(w0,h0,{depthBuffer:false});sml=new THREE.WebGLRenderTarget(Math.ceil(w0/4),Math.ceil(h0/4),{depthBuffer:false,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});chain=[];ups=[];let a=TW>>2,b=TH>>2;for(let i=0;i<(low?5:6);i++){chain.push(rt(Math.max(2,a),Math.max(2,b)));ups.push(rt(Math.max(2,a),Math.max(2,b)));a>>=1;b>>=1}
    mS.uniforms.res.value.set(w0,h0);mF.uniforms.res.value.set(nw,nh);mF.uniforms.sr.value.set(w0,h0)};
  // ---------- the helmet
  const S={y:0,p:0,r:0,x:0,py:0,vy:0,vp:0,vr:0,vx:0,vpy:0,look:0,t:0,j:0,dt:.016,run:false},q0=new THREE.Quaternion(),e0=new THREE.Euler(0,0,0,'YXZ'),pPV=new THREE.Matrix4(),nPV=new THREE.Matrix4(),mvT=new THREE.Matrix4(),box=new THREE.Box3();
  const mount=(()=>{me.updateMatrixWorld(true);const iv=me.matrixWorld.clone().invert();box.setFromObject(P.head).applyMatrix4(iv);return{x:HONDA?.03:.075,y:HONDA?.775+.04:1.06,box:box.clone()}})();   // moved forward and up on 26 December so that the true nose shows its number panel as in the onboard video Ben sent; from further back it is seen edge-on. Never tilt the model to suit the camera. The Honda: from Zach's own onboards of it, lower and further back, so the nose stands over the wheel and the ends of the bumper sit up by the front tyres; from higher up it looks sunk in the floor
 Hc.mount=mount;
  Hc.pitch=HONDA?-.61:-.645;const wob=[[.0016,.0021,151,0],[.0012,.0015,233,1.3],[.0009,.0011,337,2.1]].map(w=>HONDA?[w[0]*1.8,w[1]*1.8,w[2],w[3]]:w);   // a petrol engine bolted beside the seat shakes him more
  const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),spring=(k,to,f,z,dt)=>{const w=f*6.283,a=w*w*(to-S[k])-2*z*w*S['v'+k];S['v'+k]=clamp(S['v'+k]+a*dt,-9,9);S[k]+=S['v'+k]*dt};S.vlook=0;
  // a shot from anywhere else: Hc.shot is one of rig.js's, Hc.show(true) puts the whole kart in the picture
  const so={pos:new V3(),look:new V3(),fov:60,roll:0};Hc.shot=null;
  const shotCam=(dt,run)=>{S.run=run;S.dt=dt;S.t+=dt;S.j=0;S.on=false;const s=Hc.shot;s.t=(s.t??-dt)+dt;s.step(s.t,dt,so);Hc.follow=true;cam.position.copy(so.pos);cam.up.set(0,1,0);cam.lookAt(so.look);cam.rotateZ(so.roll);const as=SWH(),hw=Math.tan(so.fov/114.592);cam.clearViewOffset();cam.fov=2*Math.atan(hw/as)*57.2958;cam.aspect=as;cam.near=.1;cam.far=90;cam.updateProjectionMatrix();cam.updateMatrixWorld();S.th=Math.atan(hw*Math.hypot(1,1/as));LN.tn.value.set(hw,hw/as)};
  // the picture is being held for tuning: same moment, but the lens, tilt and height sliders still count
  const aim=()=>{const am=0;me.updateMatrixWorld(true);cam.position.set(mount.x+S.x,mount.y+DIAL.high[1]-Math.abs(S.p)*.05,-S.py).applyMatrix4(me.matrixWorld);me.matrixWorld.decompose(vv,q0,vb_);cam.quaternion.copy(q0).multiply(q1.setFromEuler(e0.set(0,-Math.PI/2,0))).multiply(q1.setFromEuler(e0.set(Hc.pitch+DIAL.tilt[1]+(SWH()>1.95?.04:0)+S.p,S.look,-S.r-S.look*.16)));lensOn()};
  const lensOn=()=>{const th=1.16*DIAL.view[1],as=SWH();S.th=th;const H2=Math.tan(th)/Math.hypot(as,1);cam.clearViewOffset();cam.fov=2*Math.atan(H2)*57.2958;cam.aspect=as;cam.near=.03;cam.far=90;cam.updateProjectionMatrix();cam.updateMatrixWorld();LN.tn.value.set(H2*as,H2)};
  Hc.cam=(dt,run,f)=>{if(Hc.still){if(!Hc.shot&&run)aim();return}if(Hc.shot)return shotCam(dt,run);S.run=run;S.dt=dt;S.on=f.on;S.kick=f.jolt+f.shake*3;if(run)feel({knock:f.knock,kick:S.kick},f.v,DIAL.shake[1]>0);const h=opt&&P;if(!run){Hc.follow=false;return}P.driver.visible=true;P.arms.visible=P.steer.visible=true;P.head.visible=false;Hc.follow=true;
    const live=calm?0:1,nk=DIAL.neck[1]*live,v=f.v,yaw=K.yaw,s=me.userData;
    // eyes go to where he will be in about half a second, so the head is round before the kart is
    const near=T.find(K.x,K.y,Hc.hint).i;Hc.hint=near;const a=T.pos(near+(2.5+v*.42)/T.ds,0),want=v>1.5&&!K.rev?clamp(wrap(Math.atan2(a.y-K.y,a.x-K.x)-yaw),-.62,.62)*.62:0;
    if(f.snap){Hc.snap=true;S.look=want;S.vlook=S.vp=S.vr=S.vx=S.vpy=0;S.p=S.r=S.x=S.py=0}
    // into the boards: the kart stops short and the head carries on
    if(f.knock){const q=f.knock,a=clamp(-q.x,-7,7),b=clamp(-q.y,-7,7);if(q.x||q.y){S.vx=(S.vx||0)+a*.085*nk;S.vp=(S.vp||0)-a*.20*nk;S.vpy=(S.vpy||0)+b*.075*nk;S.vr=(S.vr||0)-b*.11*nk;q.x=q.y=0}}
    for(let n=Math.max(1,Math.ceil(dt/.008)),i=0,d=dt/n;i<n;i++){spring('look',want*DIAL.turn[1],1.5,.85,d);spring('p',clamp(K.ax*.0125,-.115,.05)*nk,2.6,.42,d);spring('r',clamp(K.ay*.0095,-.12,.12)*nk,2.2,.45,d);spring('x',clamp(-K.ax*.0042,-.02,.045)*nk,2.8,.5,d);spring('py',clamp(-K.ay*.0036,-.05,.05)*nk,2.4,.5,d)}
    // no springs on a kart: what the wheels feel arrives at once, and small
    S.t+=dt;const sh=DIAL.shake[1]*live,q=clamp(v/13,0,1.1),am=sh*(.10+q*.55+f.rough*2.2+Math.min(1.4,f.jolt*.9)+f.shake*2.2)*(v>.4?1:.12),t=S.t;S.j=am;
    const N=w=>Math.sin(t*w)*.5+Math.sin(t*w*1.618+1.7)*.32+Math.sin(t*w*2.71+.4)*.18,kick=(f.jolt*.0032+f.shake*.010)*sh*(Math.random()-.35);
    me.updateMatrixWorld(true);const X=mount.x+S.x,Y=mount.y+DIAL.high[1]-Math.abs(S.p)*.05+am*.0011*N(171)+kick,Z=-S.py+am*.0007*N(139);cam.position.set(X,Y,Z).applyMatrix4(me.matrixWorld);
    e0.set(0,0,0);me.matrixWorld.decompose(vv,q0,vb_);cam.quaternion.copy(q0);cam.quaternion.multiply(q1.setFromEuler(e0.set(0,-Math.PI/2,0)));
    e0.set(Hc.pitch+DIAL.tilt[1]+(SWH()>1.95?.04:0)+S.p+am*.0011*N(197)+kick*1.4,S.look+am*.0007*N(163),-S.r+am*.0009*N(149)-S.look*.16);cam.quaternion.multiply(q1.setFromEuler(e0));
    lensOn()};
  const q1=new THREE.Quaternion(),vb_=new V3(),SWH=()=>w0/h0;
  // it finds a size of picture this machine can keep up with. Phones draw every other frame: thirty a second, but evenly
  const pace={odd:false,dt:0,sum:0,n:0,cuts:0,t:0};let last=[0,0,1];
  // sixty a second comes first: how finely the scene is drawn follows the machine, a step at a time, down quickly and up carefully
  const pw={n:0,sum:0,good:0,ceil:9,wait:0,low:0};
  const keepUp=()=>{const t=performance.now(),g=t-(pace.t||t);pace.t=t;if(g>150||Hc.fixed||Hc.freeze||!S.run)return;pw.sum+=g;if(++pw.n<(low?24:40))return;const a=pw.sum/pw.n;pw.sum=pw.n=0;pace.ms=a;if(pw.skip>0){pw.skip--;return}
    if(low){   // down at once when it cannot keep thirty a second; up only after three quarters of a minute of holding it, because a phone's chip slows itself down after the first twenty seconds or so
      if(a>35.6&&a<200){pw.good=0;if(pw.up){pw.top=Hc.rung;pw.up=false}if(Hc.rung<LAD.length-1)setRung(Hc.rung+(a>44?2:1))}
      else{if(++pw.good>=12)pw.up=false;if(pw.good>=(Hc.rung<=2?20:54)){pw.good=0;if(Hc.rung>0&&Hc.rung-1>(pw.top??Hc.top0??-1)){pw.up=true;setRung(Hc.rung-1)}}}
      return}if(pw.wait>0)pw.wait--;const LO=low?.44:.42;
    if(a>(low?35.6:18.4)&&a<200){pw.good=0;if(Hc.scale>LO+.001){if(pw.up){pw.ceil=Hc.scale*.98;pw.wait=24}pw.up=false;Hc.scale=Math.max(LO,Hc.scale*(a>(low?44:24)?.82:.91));Hc.fit();keepQ()}else if(low&&(Hc.tall||1080)>700){const was=Hc.tall||1080;if(pw.tup){pw.tceil=was;pw.tup=false}Hc.tall=Math.max(700,Math.round(was*(a>44?.86:.93)/10)*10);pw.wait=5;pw.skip=2;keepQ();Hc.size(...last)}else keepQ()}   // phones: the scene is never drawn coarser than LO. If that is not enough the whole picture goes down a size at once
    else if(low){   // a phone gives full speed for a quarter of a minute and then about half: nothing goes back up until it has held its pace for a good while
      if(++pw.good>=10&&!pw.wait){pw.good=0;const T=Hc.tall||1080;if(Hc.scale<.56&&Hc.scale*1.07<pw.ceil){pw.up=true;Hc.scale=Math.min(.56,Hc.scale*1.07);Hc.fit();keepQ()}else if(T<1080&&T*1.08<(pw.tceil||9999)){pw.tup=true;Hc.tall=Math.min(1080,Math.round(T*1.08/10)*10);pw.wait=5;pw.skip=2;keepQ();Hc.size(...last)}else if(Hc.scale<TOP&&Hc.scale*1.07<pw.ceil&&T>=1080){pw.up=true;Hc.scale=Math.min(TOP,Hc.scale*1.07);Hc.fit();keepQ()}}}
    else{pw.low=0;if(++pw.good>=5&&!pw.wait&&Hc.scale<TOP&&Hc.scale*1.07<pw.ceil){pw.good=0;pw.up=true;Hc.scale=Math.min(TOP,Hc.scale*1.07);Hc.fit()}else if(pw.good>=5)pw.up=false}};Hc.pace=pace;
  const keepQ=()=>{if(low&&!Hc.fixed&&!Hc.freeze)try{localStorage.setItem('raw.hc.q',JSON.stringify({v:2,r:Hc.rung,top:pw.top??Hc.top0??-1,at:Date.now()}))}catch(e){}};
  const setRung=(i,keep=true)=>{i=Math.max(0,Math.min(LAD.length-1,i));const ch=LAD[i][0]!==(Hc.tall||1080);Hc.rung=i;Hc.tall=LAD[i][0];Hc.scale=LAD[i][1];if(ch){pw.skip=2;Hc.size(...last)}else Hc.fit();if(keep)keepQ()};Hc.setRung=i=>setRung(i,false);
  Hc.setQ=(tall,s)=>{Hc.tall=tall;Hc.scale=s;pw.ceil=9;pw.tceil=0;pw.good=pw.sum=pw.n=0;Hc.size(...last)};
  // for the phone test (raw/bench.js): which step a drawing target belongs to, and the sizes in use
  Hc.tname=q=>q===null?'file':RG.name(q)?RG.name(q):q===refl?'mirror':tj.includes(q)?'join':q===sml?'small':q===ldr?'lens':chain.includes(q)||ups.includes(q)?'glare':q===lumT||adT.includes(q)?'meter':q.width===q.height&&q.width<=128?'around':'shadow';
  Hc.sizes=()=>({out:[w0,h0],glass:[nw,nh],scene:[RG.list[0].W,RG.list[0].H],middle:[RG.list[1].W,RG.list[1].H],centre:[RG.list[2].W,RG.list[2].H],mirror:[refl.width,refl.height],scale:+Hc.scale.toFixed(3),tall:Hc.tall||1080,low,rung:Hc.rung??-1,nk:Hc.nk||NK});
  Hc.draw=(dt,run)=>{hear(dt,run);pace.dt+=dt;if(low&&!Hc.fixed&&pace.dt<.0305)return;dt=pace.dt;pace.dt=0;keepUp();plane.polish.value=DIAL.polish[1];plane.rlf.value=DIAL.relief[1];cam.updateMatrixWorld();if(!Hc.follow){cam.near=.12;cam.far=90;cam.updateProjectionMatrix()}
    {LN.th.value=S.run?S.th:.8;if(!S.run){const a=w0/h0,H2=Math.tan(cam.fov/114.59);LN.th.value=Math.atan(H2*Math.hypot(a,1));LN.tn.value.set(H2*a,H2)}LN.uBar.value=Hc.shot?LOOKS[Hc.shot.kind].hall.bar:S.run?DIAL.lens[1]:0;Hc.two=LN.uBar.value>.5&&LN.th.value>.9&&!Hc.noTwo;if(Hc.two!==RG.on){RG.on=Hc.two;Hc.fit()}RG.check();fitLens(LN)}
    Hc.ldt=dt;Hc.light();Hc.streaks();if(!low||(pace.odd=!pace.odd)||first)Hc.around();P0.copy(cam.projectionMatrix);nPV.multiplyMatrices(P0,cam.matrixWorldInverse);jn=jn%24+1;{const a=hal(jn,2),b=hal(jn,3);RG.jit(a,b)}
    cam.projectionMatrix.premultiply(sub.set(1,0,0,JO.x*2,0,1,0,JO.y*2,0,0,1,0,0,0,0,1));cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();Hc.mirror();Hc.scene();
    // this frame laid over the ones before it
    movers();
    {const Q=mJ.uniforms;RG.set();Q.h.value=tj[jt].texture;jt^=1;Q.iv.value.copy(nPV).invert();Q.cp.value.setFromMatrixPosition(cam.matrixWorld);WH??=ck?.getObjectByName('steer');if(jFirst||Hc.cut){tPV.copy(nPV);pMe.copy(me.matrixWorld);if(WH)pWh.copy(WH.matrixWorld)}Q.pv.value.copy(tPV);Q.km.value.copy(me.matrixWorld).invert().premultiply(pMe);
      // the wheel, its screen and his hands shake and turn on their own, so whatever is within a hand's breadth of the hub is followed on its own, or the numbers smear
      if(WH&&Hc.follow){Q.wi.value.copy(WH.matrixWorld).invert();Q.wm.value.copy(Q.wi.value).premultiply(pWh);pWh.copy(WH.matrixWorld)}else Q.wi.value.makeTranslation(99,0,0);Q.rst.value=jFirst||Hc.cut?1:0;pass(mJ,tj[jt]);tPV.copy(nPV);pMe.copy(me.matrixWorld);jFirst=false}const seen=tj[jt].texture;
    if(Hc.plain){mP.uniforms.t.value=Hc.dbg===1?refl.texture:Hc.dbg>1&&Hc.dbg<5?RG.list[Hc.dbg-2].t.texture:seen;mP.uniforms.ev.value=Hc.pev??1.2;pass(mP,null);return}
    if(FL)flare(dt,seen);const c=k=>DIAL[k][1],still=calm?0:1;let src=seen;
    if(Hc.still&&Hc.mv){pPV.copy(cam.projectionMatrix).multiply(mvT.multiplyMatrices(Hc.mv,cam.matrixWorld).invert())}else{Hc.mv??=new THREE.Matrix4();if(Hc.pw)Hc.mv.copy(cam.matrixWorld).invert().premultiply(Hc.pw);Hc.pw??=new THREE.Matrix4();Hc.pw.copy(cam.matrixWorld)}
    if(aFirst){pPV.copy(nPV)}
    {const Q=mS.uniforms;Q.iv.value.copy(nPV).invert();Q.pv.value.copy(pPV);Q.cp.value.setFromMatrixPosition(cam.matrixWorld);const sl=Hc.shot?LOOKS[Hc.shot.kind].hall:null;Hc.sl=sl;if(!Hc.still)Hc.bdt=dt;Q.uEd.value=c('edgeblur');Q.uCl.value=Hc.shot?1:c('clear');Q.amt.value=Hc.cut?0:c('blur')*still*clamp((sl?sl.blur:.0100)/Math.max(Hc.bdt??dt,.004),0,1.4);}if(!Hc.still){pPV.copy(nPV);Hc.cut=false}else S.t+=dt;
    let s=src,sw=tj[0].width,sh=tj[0].height;for(const[i,t]of chain.entries()){mD.uniforms.t.value=s;mD.uniforms.px.value.set(1/sw,1/sh);mD.uniforms.thr.value=i?0:.9;pass(mD,t);s=t.texture;sw=t.width;sh=t.height}
    for(let i=chain.length-2;i>=0;i--){mU.uniforms.t.value=i===chain.length-2?chain[i+1].texture:ups[i+1].texture;mU.uniforms.t2.value=chain[i].texture;mU.uniforms.px.value.set(1/chain[i+1].width,1/chain[i+1].height);mU.uniforms.k.value=.60;pass(mU,ups[i])}
    mL.uniforms.t.value=src;pass(mL,lumT);mA.uniforms.t.value=lumT.texture;mA.uniforms.t2.value=adT[ai].texture;mA.uniforms.k.value=aFirst||Hc.meter?1:1-Math.exp(-dt*1.15);ai^=1;pass(mA,adT[ai]);aFirst=false;Hc.meter=false;
    {const Q=mS.uniforms;Q.t.value=src;Q.gl.value=ups[0].texture;Q.ex.value=adT[ai].texture;Q.uFr.value=c('fringe');Q.uGl.value=c('glare');Q.uSm.value=c('smudge');Q.uAuto.value=c('auto');Q.uNo.value=c('noise');Q.uPu.value=c('punch');Q.ev.value=c('ev');Q.uVi.value=c('vig');Q.uCe.value=c('centre');Q.uSo.value=c('soft');Q.uSa.value=c('sat');Q.uWa.value=c('warm');if(Hc.shot&&Hc.sl){const l=Hc.sl;Q.uFr.value=l.fr;Q.uGl.value=l.gl;Q.uSm.value=0;Q.uNo.value=l.no;Q.ev.value=l.ev;Q.uPu.value=l.pu;if(l.own){Q.uAuto.value=l.au;Q.uVi.value=l.vi;Q.uCe.value=l.ce;Q.uSo.value=l.so;Q.uSa.value=l.sat;Q.uWa.value=l.wa}}Q.tm.value=S.t%61;wob.forEach(([a,b,w,p],i)=>Q.wob.value[i].set(a*S.j*c('wobble')*still*(S.run?1:0),b*S.j*c('wobble')*still*(S.run?1:0),w,p));pass(mS,ldr);mQ.uniforms.t.value=ldr.texture;pass(mQ,sml)}
    {const Q=mF.uniforms;Q.t.value=ldr.texture;Q.ts.value=sml.texture;Q.uSh.value=Hc.shot?Hc.sl.sh:c('sharp');Q.uCr.value=Hc.shot?Hc.sl.cr:c('crush');Q.uGr.value=c('grain');Q.uGs.value=c('gsize');Q.uCe.value=c('centre');Q.uSo.value=c('soft');Q.tm.value=S.t%61;Q.fast.value=S.run?clamp(Math.hypot(K.vx,K.vy)/14,0,1)*.6+Math.min(.4,Math.abs(S.vlook)*.4):0;pass(mF,null)}};
  // ---------- what a microphone inside a helmet housing hears: everything passes through the padding, the wind pushes on it and every bump knocks it. No music
  if(tune){tune.play=()=>{};tune.on=false}
  let mic=null;const hear=(dt,run)=>{mic??=micFor(snd);if(mic&&!mic.dead)micSet(mic,dt,{v:Math.hypot(K.vx,K.vy),on:run&&snd.on&&S.on,kick:S.kick,calm})};
  if(snd){const cue=snd.cue.bind(snd);snd.cue=(n,v)=>/^(lap|best|grand|void)$/.test(n)?false:cue(n,v)}
  Hc.mic=()=>mic;
  // ---------- the hidden dials
  {const d=document.createElement('div');d.id='hcd';d.hidden=true;d.style.cssText='position:absolute;right:10px;top:10px;z-index:60;width:250px;max-height:92%;overflow:auto;background:rgba(12,14,18,.9);color:#eef;font:13px/1.25 Archivo,Arial,sans-serif;padding:10px 12px;border-radius:8px';d.innerHTML='<b>Helmet cam dials</b>'+Object.entries(DIAL).map(([k,[n,v,a,b]])=>`<label style="display:grid;grid-template-columns:104px 1fr 34px;gap:6px;align-items:center;margin-top:5px">${n}<input type="range" data-k="${k}" min="${a}" max="${b}" step=".05" value="${v}" style="width:100%"><i style="font-style:normal;text-align:right">${v}</i></label>`).join('');
   (document.getElementById('stage')||document.body).append(d);d.oninput=e=>{const k=e.target.dataset.k;DIAL[k][1]=+e.target.value;e.target.nextElementSibling.textContent=(+e.target.value).toFixed(2)};for(const k of['pointerdown','touchstart','keydown'])d.addEventListener(k,e=>e.stopPropagation(),{passive:true});
   addEventListener('keydown',e=>{if(e.key.toLowerCase()==='g'&&!/INPUT|TEXTAREA/.test(e.target?.tagName))d.hidden=!d.hidden});addEventListener('touchstart',e=>{if(e.touches.length===3)d.hidden=!d.hidden},{passive:true})}
  Hc.ad=()=>adT[ai];Hc.lum=lumT;Hc.H=H;Hc.G=G;Hc.plane=plane;Hc.inDeck=inDeck||(()=>false);Hc.S=S;
  // the PC version draws the same hall with its own eyes, on one screen or three (pc/look.js, never part of the web copy)
  if(window.KPC)await(await import('../pc/look.js')).look(Hc,{THREE,R,scene,cam,me,P,K,T,G,H,J,LAMPS,plane,DIAL,nz,calm,ck,S,P0,rt,pass,u,hear,movers,kartIn,slim,RV,WH:()=>WH??=ck?.getObjectByName('steer'),m:{mJ,mS,mF,mD,mU,mL,mA,mQ},BG,mount,HONDA});
  return Hc}
