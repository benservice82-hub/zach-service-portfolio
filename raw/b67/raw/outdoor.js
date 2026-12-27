// the outdoor circuits, filmed from a helmet
import * as THREE from 'three';
import {film} from './film.js';
import {grow} from './scenery.js';
import {kit,clay,coast} from './props.js';
import {outside,shots} from './rig.js';
import {MOOD} from './light.js';
import {clayplan} from './clayplan.js';
import {cockpit,COCKV,cockF,dashScreen} from './cockpit.js';
import {alfano,alfano7,revs} from './honda.js';
const V3=THREE.Vector3,D='raw/tex/',clamp01=v=>v<0?0:v>1?1:v;
import {C as CC,SCW,WET} from './conditions.js';
import {rain} from './rain.js';
import {flares,points} from './flare.js';
import {farLights} from './farlights.js';
import {gi} from './gi.js';
import {LENSG} from '../helmet/helmet.js';
const FLATN=new THREE.DataTexture(new Uint8Array([128,128,255,255]),1,1);FLATN.needsUpdate=true;
const ENVS=`vec3 envS(vec3 r,float ro){vec3 g=GND;return mix(g,sky(normalize(r+vec3(0.,.02,0.)),ro*6.),smoothstep(-.12-ro*.5,.10+ro*.5,r.y));}`;
const SHADE=ENVS+`
#ifdef CAST
uniform sampler2D edm;uniform vec4 edx;
#endif
vec3 SHADE(vec3 P,vec3 n,vec3 g,vec3 V,vec3 c,float ro,float me,float occ,float d,float cloth){c=lin(c);float low=mix(.38,1.,smoothstep(.02,.40,P.y-kp.y+(n.y>.2?.14:0.)));
#ifdef CAST
SHD=mix(1.,texture2D(edm,(kp.xz-edx.xy)*edx.zw).g,CAST);
#endif
#ifdef GI
giP(P,n);
#endif
vec3 L=irr(P,n)*occ*low;
#ifdef BAY
{vec2 b=vec2(kp.x-77.9,-kp.z-80.7);float a=dot(b,vec2(-.3055,-.9522)),q=dot(b,vec2(.9522,-.3055));low*=1.-.70*smoothstep(-.5,3.,a)*smoothstep(22.5,19.,a)*step(3.,q)*step(q,11.);L*=low/max(mix(.38,1.,smoothstep(.02,.40,P.y-kp.y+(n.y>.2?.14:0.))),.01);}   // under the pit building's roof
#endif
vec3 f=mix(vec3(.04),c,me);float nv=max(dot(n,V),0.);float F=pow(1.-nv,5.)*max(1.-ro,.04);vec3 r=reflect(-V,n);vec3 s=envS(r,ro);if(d<2.2&&cloth<.5){s=mix(s,vec3(dot(s,vec3(.3,.5,.2))),.62);vec3 h=cameraPosition-P;float a=dot(r,normalize(h)),t=dot(r,normalize(h+vec3(0.,-.42,0.))),e=ro*.25;s=mix(s,vec3(.055,.048,.066)*L,.92*max(smoothstep(.945-e,.965+e,a),smoothstep(.80-e,.90+e,t)));}s*=mix(.25,1.,occ)*low;if(cloth>.5)return c*L*(1.+.35*pow(1.-nv,3.))+irr(P,n)*.012;return c*(1.-me)*L+s*(f+(1.-f)*F)+gleam(P,n,V,ro,f)*occ;}`;
const GV=`varying vec3 vP,vN,vC;varying vec2 vU;varying float vI;uniform vec3 col;
#ifdef HASRL
attribute vec3 rl;attribute float ef;varying vec4 vRL;
#endif
void main(){vec4 p=vec4(position,1.);vec3 n=normal;
#ifdef USE_INSTANCING
p=instanceMatrix*p;n=mat3(instanceMatrix)*n;vI=float(gl_InstanceID);
#endif
vec4 w=modelMatrix*p;vP=w.xyz;vN=mat3(modelMatrix)*n;vC=col;vU=vec2(0.);
#ifdef HASUV
vU=uv;
#endif
#ifdef HASVC
vC*=color.rgb;
#endif
#ifdef USE_INSTANCING_COLOR
vC*=instanceColor;
#endif
gl_Position=projectionMatrix*viewMatrix*w;
#ifdef HASRL
vRL=vec4(rl.xy,ef,rl.z);
#endif
#ifdef PULL
gl_Position.z+=projectionMatrix[3][2]*PULL/max(gl_Position.w,1.5);
#endif
}`;
// ground: everything lying flat is made of a few real surfaces, laid by where it is in the world so that joins never show
const GF=SKYG=>`precision highp float;varying vec3 vP,vN,vC;varying vec2 vU;varying float vI;uniform sampler2D map,st,stn,tb,ga,gb,sa,sb;uniform vec4 sx;uniform float hasMap;
#ifdef HASRL
varying vec4 vRL;
#endif
${SKYG}${ENVS}
#define hsh hash1
#ifdef EDG
uniform sampler2D edm;uniform vec4 edx;
#ifdef WETG
uniform float tm;uniform sampler2D rfl;uniform mat4 rfV;uniform float rfK;
// what stands round the place, upside down in the water (drawn from under the road, below): sharp in a puddle, drawn out towards him where only a film lies on the stones
vec3 wetR(vec3 P,vec2 sl,float ro,float di,vec3 env){vec4 a=rfV*vec4(P-vec3(sl.x,0.,sl.y)*1.6,1.),b=rfV*vec4(P+vec3(0.,.5,0.),1.),o=rfV*vec4(P,1.);vec2 u=a.xy/a.w*.5+.5,e=b.xy/b.w-o.xy/o.w;e/=length(e)+1e-5;float s=ro*.34,l=clamp(ro*7.,0.,3.2),w=0.;vec3 c=vec3(0.);
for(int i=0;i<4;i++){float t=(float(i)+di)*.25,k=1.-t*.7;c+=texture2DLodEXT(rfl,clamp(u-e*s*(t-.25),.002,.998),l).rgb*k;w+=k;}return mix(env,c/w,rfK);}
#endif
// metres from where the hard surface stops (tarmac, kerb or slab): plus out on the grass, minus on the hard. Good to a metre either way (edgeMap below)
float edgeAt(vec2 q){vec2 e=(q-edx.xy)*edx.zw;if(any(lessThan(e,vec2(.002)))||any(greaterThan(e,vec2(.998))))return 1.;return 1.-2.*texture2D(edm,e).r;}
#define SOIL (DRY>0?vec3(.150,.122,.092):vec3(.225,.182,.128))
#ifdef DEADG
#define SWARD mix(vec3(.178,.215,.066)*GREEN,vec3(.130,.100,.062),DEADG)
#define DAISY 0.
#else
#define SWARD (DRY>0?vec3(.158,.162,.052):vec3(.178,.215,.066))
#define DAISY 1.
#endif
#endif
#ifdef SHINE
#define RLF uRlf
#define MB uMb
#else
#define RLF 1.
#define MB 0.
#endif
void main(){vec3 V=cameraPosition-vP;float d=length(V);V/=d;vec3 g=normalize(vN+vec3(0.,1e-5,0.));if(dot(g,V)<0.)g=-g;vec2 p=vP.xz,su=(p-sx.xy)*sx.zw;vec3 s1=vec3(0.),s2=s1;if(all(greaterThan(su,vec2(.001)))&&all(lessThan(su,vec2(.999)))){s1=texture2D(sa,su).rgb;s2=texture2D(sb,su).rgb;}float dp=0.;float n1=1.-smoothstep(5.,24.,d),n2=1.-smoothstep(18.,80.,d);vec3 c=vC;float ro=.85,occ=1.;vec2 sl=vec2(0.),bk=vec2(0.);
vec3 m0=texture2D(nz,p*.011).rgb,m1=texture2D(nz,p*.047+.3).rgb,m2=texture2D(nz,p*.21+.7).rgb;mat2 R=mat2(.8,.6,-.6,.8);
#if KIND==0 || KIND==6 || KIND==9
vec3 a=texture2D(ga,p*.71).rgb,b=texture2D(gb,R*p*.93).rgb,t=mix(a,b,smoothstep(.38,.62,m1.b))*2.318;vec3 fa=texture2D(ga,R*p*.13,2.).rgb*2.318;t=mix(mix(vec3(.72,1.10,.38)*1.3,fa,.45),t,n2);{vec3 g3=texture2D(ga,R*p*.31+.2,2.6).rgb*2.318;t=mix(t,t*(.45+.55*g3)*(.78+.45*m1.r),.75);}float blade=texture2D(gb,mat2(.28,-.96,.96,.28)*p*2.35+.4).g*2.318;c=t*vec3(.165,.160,.115);c=mix(c,vec3(.186,.200,.072)*(.35+.68*t.g),.62);
c=mix(c,vec3(.27,.245,.115)*(.55+.45*t.g),smoothstep(.52,.80,m0.b*.6+m1.b*.4)*.55);c*=.80+.42*m1.b;float ms=sin(dot(p,vec2(.79,.61))*1.55);c*=1.+.07*smoothstep(-.3,.3,ms)*(1.-smoothstep(90.,260.,d))*float(1-DRY);{float w1=texture2D(nz,p*.0043+.11).b*.6+texture2D(nz,p*.019+.5).b*.4;c*=.78+.44*w1;c=mix(c,c*vec3(1.16,.98,.72),smoothstep(.52,.70,w1)*.6);}occ=mix(1.,.55+.6*t.g*.6,n1);
#if KIND==0
// mown short, but still blades: lit tips and dark gaps between them, standing in little clumps, thin and brown here and there
{float cl=texture2D(nz,p*1.55+.31).r*.6+m2.g*.4,nb=1.-smoothstep(7.,28.,d),bl=mix(1.,clamp(.34+.69*blade,0.,1.7),nb);
c*=bl*mix(1.,.66+.68*smoothstep(.28,.72,cl),1.-smoothstep(14.,45.,d));c=mix(c,c*vec3(1.55,1.18,.55),smoothstep(1.15,1.75,blade)*smoothstep(.45,.68,m1.g)*nb*.8);
float bare=smoothstep(.66,.80,m2.r*.55+m1.r*.45+(cl-.5)*.3);c=mix(c,vec3(.135,.105,.068)*(.55+.6*blade),bare*.6);bk=(vec2(cl,blade*.5)-.5)*.55*nb;}
#endif
#if KIND==6
{float e=1.-abs(vU.x-.5)*2.,k=smoothstep(.45,.95,e*.75+m2.b*.55+m1.g*.15);vec4 gt=texture2D(st,p*.47);vec3 s=vec3(.158,.128,.090)*mix(vec3(1.),gt.rgb*2.318,.55*n2+.15);s=mix(s,vec3(.30,.28,.24),smoothstep(.70,.86,gt.g)*n1*.7);c=mix(c,s,k*.85);}
#endif
#if KIND==9
{vec3 gt=texture2D(st,p*.43).rgb*2.318;c=mix(c,vec3(.15,.122,.085)*(.55+.9*m2.g)*mix(vec3(1.),gt,.6*n2+.1),.8);}
#endif
{float e1=(m2.b-.5)*.5+(m1.g-.5)*.3;
#if DRY
float tk=clamp(t.g*.55+.35,0.,1.6),w3=texture2D(nz,p*.031+.21).r*.5+m1.b*.5;vec3 gA=vec3(.138,.150,.044),gB=vec3(.186,.176,.064),gM=vec3(.104,.126,.030),br=vec3(.165,.140,.085);c=mix(gA,gB,smoothstep(.42,.66,w3));c=mix(c,gM,smoothstep(.55,.72,m0.g*.5+m2.b*.5)*.7);c=mix(c,br,smoothstep(.60,.76,m1.g*.6+m2.g*.4+e1*.4)*.55);c*=mix(1.,.45+.75*tk,n2);c*=.86+.28*m0.b;{vec2 lf=p*9.,li=floor(lf);float lh=hsh(li);vec2 lq=fract(lf)-.5-(vec2(hsh(li+3.),hsh(li+7.))-.5)*.6;c=mix(c,vec3(.24,.17,.09)*(.6+.8*fract(lh*31.)),step(.965,lh)*step(length(lq*vec2(1.,1.7)),.24)*n1);}
#endif
#if DRY && !defined(SHINE) && KIND==0
c*=vec3(.83,.82,.78);
#endif
#if !DRY
c*=vec3(1.05,1.23,.86);
#if KIND==0
{vec2 lf=p*7.,li=floor(lf);float dp=smoothstep(.47,.66,m1.r*.45+m0.g*.55),lh=hsh(li),fw=fwidth(p.x)*7.;vec2 lq=fract(lf)-.5-(vec2(hsh(li+3.),hsh(li+7.))-.5)*.72;   // daisies in drifts, a dandelion here and there
float fd=(1.-smoothstep(.12,.45,fw))*DAISY;c=mix(c,fract(lh*57.)>.9?vec3(.62,.50,.03):vec3(.66,.66,.62),step(1.-.20*dp-.006,lh)*smoothstep(.115,.085,length(lq))*fd);c=mix(c,vec3(.36,.37,.30),dp*.045*(1.-fd)*DAISY);}
// the old earth banks: bramble and tussock over everything that slopes
{float st=1.-g.y,fc=smoothstep(.014,.045,st+(m1.g-.5)*.02);if(fc>.0){vec3 q0=texture2D(nz,p*.37+.17).rgb,q1=texture2D(nz,p*.093+.6).rgb,q2=texture2D(nz,p*1.1+.4).rgb;
vec3 h=mix(vec3(.112,.130,.044),vec3(.185,.158,.092),smoothstep(.36,.68,q1.g*.45+q0.b*.35+q2.r*.20));h=mix(h,vec3(.040,.055,.020),smoothstep(.54,.70,q1.r*.40+q0.r*.35+q2.b*.25)*.6);h*=(.45+.75*clamp(t.g*.55+.35,0.,1.6))*(.65+.7*q2.g);c=mix(c,h,fc);occ*=mix(1.,.6+.7*q0.g,fc);}}
#endif
{float gr=length((p-vec2(27.,45.))*vec2(.42,.56))+(m2.b-.5)*1.1+(m1.g-.5)*.5,rk=smoothstep(1.02,.86,gr);if(rk>0.){vec4 ru=texture2D(st,R*p*.31);rk*=1.-.85*smoothstep(1.05,1.55,blade)*smoothstep(.42,.60,m2.r);c=mix(c,vec3(.27,.245,.205)*mix(vec3(1.),ru.rgb*2.318,.8*n2+.2)*(.75+.5*m2.g),rk*.92);}}
#endif
#ifdef BANK
// the face: matted bramble, bracken and dead stems with ivy in the hollows along the back straight, rough tussock further round; straw along the top
{float st=1.-g.y,fc=smoothstep(.02,.10,st),up=smoothstep(.7,2.0,vP.y),wild=smoothstep(63.,50.,p.x+(m1.g-.5)*14.);vec3 q0=texture2D(nz,p*.37+.17).rgb,q1=texture2D(nz,p*.093+.6).rgb,q2=texture2D(nz,p*1.1+.4).rgb;
vec3 bro=mix(vec3(.096,.076,.066),vec3(.158,.130,.102),smoothstep(.30,.70,q0.g)),grn=mix(vec3(.084,.094,.038),vec3(.128,.118,.058),q1.b),ivy=vec3(.030,.040,.017)*(.6+1.1*q2.r);float br=smoothstep(.24,.72,q1.g*.30+q0.b*.28+q2.r*.28+up*.14+wild*.10);
vec3 h=mix(grn,bro,br*(.45+.45*wild));h=mix(h,ivy,smoothstep(.54,.70,q1.r*.40+q0.r*.35+q2.b*.25)*(.12+.70*wild)*(1.-up*.4));{float st1=texture2D(gb,p*2.3+.2).g*2.318,st2=texture2D(ga,mat2(.6,-.8,.8,.6)*p*1.37).g*2.318;h*=(.40+.70*tk)*mix(1.,(.35+.75*st1)*(.45+.65*st2),.85*n2+.15)*(.62+.76*q2.g);}float tp=smoothstep(1.9,2.35,vP.y)*(1.-fc);h=mix(h,mix(vec3(.225,.182,.128),grn,.35)*(.55+.6*tk),tp);
c=mix(c,h,max(fc,tp));occ*=mix(1.,.55+.8*q0.g,fc);bk=(vec2(q0.r,q0.b)-.5)*1.1+(vec2(q2.g,q2.b)-.5)*.8;bk*=fc;}
#endif
#ifdef DEADG
{float dg=DEADG*(1.-.70*smoothstep(.58,.74,m0.b*.5+m1.g*.5));dg=max(dg,min(DEADG*3.,.7)*smoothstep(.60,.72,m1.g*.6+m2.b*.4));c=mix(c*GREEN,mix(vec3(.108,.080,.050),vec3(.158,.122,.080),m1.b)*(.44+.60*blade)*(.80+.40*m2.b),dg);}
#endif
#if KIND!=6 || DRY==0
float so=smoothstep(.44,.56,s1.r+e1*.35);
#if !DRY
{float st_=smoothstep(.04,.42,s1.r+e1*.55+(blade-1.)*.08)*(.55+.45*smoothstep(.34,.64,m2.r*.5+m1.g*.5));c=mix(c,vec3(.335,.250,.095)*mix(1.,.45+.55*blade,1.-smoothstep(6.,26.,d)),st_*.82);}
#endif
c=mix(c,(DRY>0?vec3(.142,.118,.088):vec3(.185,.150,.112))*(.62+.8*texture2D(tb,p*1.3).g*1.1)*(.8+.4*m1.b),so*.88);
#endif
float ap=smoothstep(.47,.53,s2.r+e1*.12);if(ap>.0){vec3 A=texture2D(tb,p*1.3).rgb*2.318;vec3 q=(DRY>0?vec3(.525,.440,.392):vec3(.500,.430,.365))*mix(vec3(1.),A,n2*.6)*(.80+.35*m1.b);
#if DRY
q=mix(q,vec3(.330,.205,.178)*(.75+.5*m2.b),smoothstep(.46,.54,s2.b+e1*.10)*(.55+.45*smoothstep(.36,.60,m2.g*.6+m1.r*.4)));
#else
q=vec3(.560,.500,.440)*mix(vec3(1.),A,n2*.6)*(.80+.35*m1.b);q=mix(q,vec3(.56,.27,.235)*(.8+.4*m2.b),smoothstep(.46,.54,s1.r+e1*.12)*(.45+.55*smoothstep(.34,.62,m2.g*.6+m1.r*.4)));
#endif
q*=1.-.35*smoothstep(.62,.8,m2.g);
#if !DRY
{vec2 j=abs(fract(mat2(.93,.37,-.37,.93)*p/1.12)-.5);float rb=step(56.,p.x)*step(-106.,p.y)*step(p.y,-54.);{vec2 sj=mat2(.93,.37,-.37,.93)*p/1.12,si=floor(sj);q*=1.-.72*smoothstep(.435,.475,max(j.x,j.y)+(m1.g-.5)*.05)*(1.-smoothstep(16.,40.,d))*(1.-rb);q*=mix(.80+.40*hash1(si),1.,rb);}float f9=abs(fract((p.y+p.x*.12)/.42)-.5);q*=1.-.62*smoothstep(.33,.44,f9)*rb*(1.-smoothstep(18.,46.,d));q=mix(q,vec3(.13,.17,.05),smoothstep(.50,.64,m2.g*.6+m1.g*.4)*smoothstep(.38,.46,max(j.x,j.y))*.85*(1.-rb));}
#endif
#ifdef EDG
{vec3 i1=texture2D(nz,p*.55+.17).rgb;float isl=smoothstep(.56,.66,m2.g*.45+i1.b*.55)*smoothstep(1.,.62,s2.r);ap*=1.-isl*.9;}   // turf that has crept over it in islands
#endif
c=mix(c,q,ap);occ=mix(occ,1.,ap);}}
#ifdef EDG
// where grass meets the hard: never a line. Mostly a hand of bare soil and grit, here and there a yard of it where wheels have been, a dead yellow lip, and turf right up to it in between
{float ed=edgeAt(p);if(ed<.995){vec3 f1=texture2D(nz,p*.61+.11).rgb,f2=texture2D(nz,p*2.7+.4).rgb,f3=texture2D(nz,p*.17+.33).rgb;float w=-.05+.13*f1.g+.95*smoothstep(.52,.70,f3.g*.55+f1.b*.45)+.22*smoothstep(.45,.75,m1.g);
float jag=(f2.g-.5)*.24+(f1.g-.5)*.16+(blade-1.)*.035,bare=smoothstep(w+.05,w-.05,ed+jag),lip=smoothstep(w+.42,w+.05,ed+jag)*(1.-bare);vec3 gr_=texture2D(st,p*1.7).rgb*2.318;
c=mix(c,(DRY>0?vec3(.178,.158,.082):vec3(.228,.200,.100))*(.45+.55*blade),lip*(.18+.42*smoothstep(.35,.65,f1.b)));
vec3 so_=SOIL*(.62+.62*f2.b)*(.80+.40*m2.b)*mix(vec3(1.),gr_,.45*n2);so_=mix(so_,vec3(.34,.32,.28)*(.7+.6*f2.g),smoothstep(.60,.74,gr_.g*.35+f2.b*.35)*n1*.55);
c=mix(c,so_,bare*.93);occ=mix(occ,mix(.62,1.,smoothstep(-.02,.10,abs(ed+jag-w))),n1*.7);
// tussocks standing out in the bare part
float tu=smoothstep(.60,.80,f2.g*.45+f1.b*.35+(blade-1.)*.12+.10)*bare;c=mix(c,SWARD*(.24+.52*blade)*(.8+.4*m2.b),tu*.72);}}
#endif
ro=.95;
#elif KIND==1 || KIND==2 || KIND==3 || KIND==8
// packed stones, two layings of the one tile turned against each other: colour, true slopes, height
vec2 u1=p*.78,u2=R*p*.757+.37;vec3 A=texture2D(st,u1,MB).rgb,B=texture2D(st,u2,MB).rgb,na=texture2D(stn,u1,MB).rgb,nb=texture2D(stn,u2,MB).rgb;float w=smoothstep(.42,.58,m1.b*.7+m2.b*.3);
#if KIND==2
w=1.-w*.3;
#endif
vec3 t=mix(A,B,w)*2.318;vec2 sn=mix((na.rg-.5)*2.4,((nb.rg-.5)*2.4)*R,w);float hg=mix(na.b,nb.b,w),e1=(m2.b-.5)*.45+(m1.g-.5)*.2,old=smoothstep(.46,.54,s1.r+e1*.35),pl=smoothstep(.47,.53,s2.r+e1*.16);
#if DRY
float fr=smoothstep(.44,.56,s1.b+e1*.06);vec3 base=mix(mix(vec3(.136,.114,.112),vec3(.162,.135,.128),old),vec3(.080,.070,.073),fr);
#else
#if KIND==2
old=max(old,.8);
#endif
vec3 base=mix(vec3(.172,.174,.180),vec3(.203,.187,.181),old);
#endif
float nr=1.-smoothstep(1.3,3.2,d),sk=mix(.33,.58,nr);t=mix(vec3(1.),t,sk);c=base*t*(.87+.27*smoothstep(.34,.66,m1.r*.55+m0.r*.45));c*=.82+.34*m0.b+.12*(m1.b-.5);
#if !DRY
c*=vec3(.745,.795,.89);   // a mid grey that the grade leaves faintly warm, as the helmet film has it
#endif
#if DRY && !defined(SHINE)
c*=vec3(.82,.86,.88);
#endif
if(pl>0.){float sp=smoothstep(.50,.72,texture2D(nz,p*1.93).g*.55+texture2D(nz,R*p*3.17).g*.45)*.5;vec3 q=(DRY>0?vec3(.262,.250,.238):mix(vec3(.500,.470,.430),vec3(.54,.27,.235),smoothstep(.46,.54,s1.r+e1*.12)*(.45+.55*smoothstep(.34,.62,m2.g*.6+m1.r*.4))))*(.86+.25*m1.b)*mix(.80,1.-.50*sp,n2)*mix(vec3(1.),t,.3);c=mix(c,q,pl);}
sl=sn*RLF*mix(.13,.42,nr);occ=mix(1.,.48+1.2*smoothstep(.08,.80,hg),mix(.16,.40,nr));ro=.80+.10*(m2.b-.5)+.06*(m1.b-.5)+.07*(1.-n1)-.14*smoothstep(1.12,1.30,t.g)*smoothstep(.45,.75,hg)*nr;
#if DRY
{float v=texture2D(nz,p*.0061+.37).b*.55+texture2D(nz,p*.023+.81).g*.45;c*=.74+.52*smoothstep(.30,.72,v);ro+=.10*(v-.5);
// fine cracks where the surface is oldest
float q1=abs(texture2D(nz,p*.037+.19).g-.5),q2=abs(texture2D(nz,R*p*.071+.63).r-.5),cr=max(1.-smoothstep(.0,.010+.004*d*.1,q1),(1.-smoothstep(.0,.012+.004*d*.1,q2))*.7)*smoothstep(.50,.62,v)*(1.-smoothstep(12.,34.,d));c*=1.-.22*cr;ro+=.12*cr;
}
#endif
#if !DRY
c*=(.95+.10*texture2D(nz,p*.37+.2).b)*(1.+vec3(.09,.0,-.09)*(m0.g-.5));
#endif
s1.g=smoothstep(.58,1.0,s1.g+(m2.g-.5)*.5);c=mix(c,vec3(.047,.043,.039),(DRY>0?.50:.68)*s1.g);ro=mix(ro,.56,s1.g);sl*=1.-.8*s1.g;occ=mix(occ,1.,s1.g);   // tar poured in the cracks
#if DRY
ro+=.09-.05*fr;sl*=.82;
#else
{float nt=smoothstep(.44,.56,s1.b+e1*.10)*(1.-pl);c=mix(c,c*vec3(.78,.765,.76),nt);}
#endif
{vec2 q=p/vec2(17.,11.),i=floor(q),f=fract(q);float h=hsh(i),k=step(.72,fract(h*17.3))*step(.18,f.x)*step(f.x,.18+.5*h)*step(.25,f.y)*step(f.y,.25+.55*fract(h*5.7));c*=1.-.17*k;}
{vec2 pt=smoothstep(vec2(.46),vec2(.56),s2.gb+e1*.10);float wr=.45+.55*smoothstep(.22,.48,(mix(.42,hg,n2)+.08)*.7+m2.b*.4);c=mix(c,vec3(.56,.55,.52)*(.8+.3*m1.b),pt.x*wr*.92);c=mix(c,vec3(.74,.52,.12)*(.8+.3*m1.b),pt.y*wr*.88*float(1-DRY));}
#ifdef HASRL
{float f=vRL.z,af=abs(f),line=(1.-smoothstep(.35,1.55,abs(vRL.x+(m2.b-.5)*.8+(m1.g-.5)*.5)))*vRL.y,top=smoothstep(.42,.78,hg);
// the driven line: rubber in the hollows and the stone tops polished; off it dull and a little brown
c*=1.-line*(.22+.14*(m1.b-.5))*(1.-.15*top);ro-=line*(.05+.08*top*nr);{float off=max(smoothstep(.7,2.3,abs(vRL.x+(m1.r-.5)*1.4)),1.-vRL.y);c*=mix(vec3(1.),vec3(1.24,1.0,.80),off*(.55+.45*smoothstep(.35,.65,m2.r*.5+m1.g*.5)));}
#if !DRY
// the joint between the two widths it was laid in
{float yj=f-.07-(m1.g-.5)*.018-(m2.g-.5)*.006,fw=fwidth(f)+1e-4,j=(1.-smoothstep(.003,.004+fw,abs(yj)))*min(1.,.010/fw)*smoothstep(.30,.46,m0.r)*step(af,1.);c*=(1.+.035*sign(yj)*step(af,1.))*(1.-.55*j);ro+=.12*j;}
#endif
#if !DRY || !defined(SHINE)
{float sm=vRL.w,x=f*3.6;
// tyre marks swinging out and back where the karts are working
{float g=floor(sm/34.),u=fract(sm/34.),h=hsh(vec2(g,3.)),h2=hsh(vec2(g,9.));float o=(h-.5)*3.2+(h2-.5)*3.4*u*u+.25*sin(sm*.31+h*6.);float t1=(x-o)/.10,t2=(x-o-.98-.1*sin(sm*.17))/.085,mk=(exp(-t1*t1)+.7*exp(-t2*t2))*smoothstep(.0,.3,u)*smoothstep(1.,.65,u)*smoothstep(.50,.80,vRL.y)*step(af,1.05);c*=1.-(DRY>0?.40:.30)*mk*(.6+.8*m2.b);}
#ifdef RUBR
// a hot dry day: the rubber is down. A dark band where everybody drives, made of a great many thin lines that run with the road and wander over one another, heavier into and out of the corners, with the odd wide slide across it
{float lx=vRL.x+(m1.g-.5)*.09,bd=(1.-smoothstep(.55,2.1,abs(lx)))*(.35+.65*vRL.y),a1=texture2D(nz,vec2(lx*.62+.13*sin(sm*.021),sm*.0045)).g,a2=texture2D(nz,vec2(lx*1.9+.06*sin(sm*.05+1.),sm*.011+.4)).b,a3=texture2D(nz,vec2(lx*4.3,sm*.019+.7)).r;
float w3=mix(.5,a3,1.-smoothstep(14.,45.,d));c*=1.-bd*(.09+.30*smoothstep(.44,.66,a1*.55+a2*.45)+.16*smoothstep(.52,.74,w3));c*=1.+.07*(1.-bd);
for(int i=0;i<2;i++){float q=sm+13.+float(i)*21.,g=floor(q/27.),u=fract(q/27.),h=hsh(vec2(g,17.+float(i))),h2=hsh(vec2(g,29.));float o=(h-.5)*2.6+(h2-.5)*4.2*u*u;float t1=(x-o)/.075,t2=(x-o-.95)/.07,mk=(exp(-t1*t1)+.8*exp(-t2*t2))*smoothstep(0.,.2,u)*smoothstep(1.,.5,u)*smoothstep(.35,.8,vRL.y)*step(af,1.02)*step(.35,h2);c*=1.-.36*mk*(.5+.9*m2.b);}}
#endif
// old patches gone dark, ragged and matt
{vec2 q1=vec2((sm-128.)/5.5,(f+.35)/.34),q2=vec2((sm-262.)/8.,(f-.45)/.30),q3=vec2((sm-611.)/6.,(f+.15)/.42);float e=min(min(length(q1),length(q2)),length(q3))+(m2.g-.5)*.9+(texture2D(nz,p*.9).g-.5)*.55,pa=1.-smoothstep(.88,1.0,e);c*=1.-.28*pa;ro=mix(ro,.93,pa);}
// seams and hairline cracks running with the road
{vec2 wz=texture2D(nz,vec2(sm*.021,.37)).rg,wy=texture2D(nz,vec2(sm*.11,.71)).gb;float fw=fwidth(f)+1e-4;float y1=f+.52-(wz.r-.5)*.22-(wy.x-.5)*.05,y2=f-.47-(wz.g-.5)*.26-(wy.y-.5)*.06,j=(1.-smoothstep(.004,.005+fw,abs(y1)))*min(1.,.012/fw)*smoothstep(.46,.56,wz.g)+(1.-smoothstep(.0015,.002+fw,abs(y2)))*min(1.,.006/fw)*smoothstep(.44,.54,wz.r);c=mix(c,vec3(.040,.038,.036),.50*min(j,1.));}}
#endif
#if DRY && !defined(SHINE)
// fine chippings come loose and lying about on the surface, thickest off the line: the film shows them in the metres under the lens
if(nr>0.){vec2 lf=R*p*47.+(vec2(m1.g,m2.b)-.5)*2.2,li=floor(lf);float lh=hsh(li),thr=1.-.03-.05*(1.-line);if(lh>thr){vec2 lq=fract(lf)-.5-(vec2(hsh(li+3.),hsh(li+7.))-.5)*.4;float k=(1.-smoothstep(.12,.42,length(lq*vec2(1.,1.5))+(texture2D(nz,p*7.3).g-.5)*.55))*nr*(1.-pl);c=mix(c,mix(vec3(.060,.055,.052),vec3(.27,.245,.215),fract(lh*137.)),k*.6);sl+=lq*k*1.2;}}
#endif
// dust and grit washed to the edges, lying in the hollows, and loose chips on top of it
float ed=smoothstep(.66,.98,af+(m2.g-.5)*.22+(m1.r-.5)*.16)*(1.-smoothstep(1.06,1.3,af));if(ed>0.){float du=ed*smoothstep(.20,.75,(1.-hg)*.6+m1.g*.45+(m2.b-.5)*.5);c=mix(c,vec3(.215,.180,.130)*(.9+.2*m2.r),du*.55);ro+=.22*du;vec2 lf=p*24.,li=floor(lf);float lh=hsh(li);vec2 lq=fract(lf)-.5-(vec2(hsh(li+3.),hsh(li+7.))-.5)*.5;float ch=.45*step(1.-.04*ed,lh)*(1.-smoothstep(.16,.30,length(lq*vec2(1.,1.4))))*n1;c=mix(c,mix(vec3(.09,.08,.07),vec3(.36,.33,.28),fract(lh*91.)),ch);sl+=lq*ch*2.2;}}
#endif
#if KIND==8
{float x=vU.x+(m2.b-.5)*.22,k=smoothstep(.14,.36,x)*smoothstep(.86,.64,x);c*=1.-.20*k*(.6+.8*texture2D(nz,vec2(vU.x*1.7,vU.y*.02)).b);ro-=.10*k;}
#endif
#if KIND==3                    // paint, worn down to the stones
{vec3 pc=lin(clamp(hasMap>.5&&PMAP>.5?texture2D(map,vU).rgb*vC:vC,0.,1.))*(DRY>0?vec3(1.02,1.05,1.12):vec3(1.0,1.02,1.05));float hgt=mix(.45,hg,nr*.7),k=smoothstep(.06,.42,hgt*.55+m2.b*.55+m2.g*.25+(m1.r-.5)*.5-.08);
#ifdef RAG
{float e=min(vU.x,1.-vU.x),n=(texture2D(nz,p*2.1).g-.5)*1.15+(m2.g-.5)*.4+(.45-hg)*.25+.09,fw=fwidth(vU.x)+.02;k*=smoothstep(-fw,fw,e-n*n2);}
#if RAG==2
k*=smoothstep(.29,.36,texture2D(nz,vec2(vU.y*.043,.23+p.x*.0007)).g*.7+m2.r*.3);k*=1.-.7*smoothstep(.55,.70,texture2D(nz,p*5.3).g);
#endif

#endif
c=mix(c,pc*(.80+.3*m1.b)*mix(1.,.68,smoothstep(.55,.75,m2.r*.6+m1.g*.4))*mix(1.,.84+.20*smoothstep(.10,.60,hgt),nr)*mix(vec3(1.),t,.3),k*.80);ro=mix(ro,.56,k*.7);sl*=1.-.3*k;occ=mix(occ,1.,k*.4);}
#endif
#elif KIND==4                  // kerb: cast concrete, painted, driven over
vec3 A=texture2D(tb,p*1.7).rgb*2.318,na=texture2D(stn,p*2.3).rgb;float fw=fwidth(vU.y);
#if DRY
float bp=1.36,id=floor(vU.y/bp),pt=mod(id,2.),jp=bp;vec3 red=vec3(.66,.080,.082),wh=vec3(.69,.70,.69);float pw=1.;
#else
float gd=vC.g,rq=vC.r;   // how much of its painted blocks a kerb still has, and how much old red: raw/clayplan.js
float bp=.56,id=floor(vU.y/bp),run=floor((id+.3)/2.4),z=hash1(vec2(run,7.)),pt=gd>.5?mod(run,2.):step(1.-clamp(rq*.8+.30,0.,1.),z),jp=.56;vec3 red=mix(vec3(.265,.125,.120),vec3(.285,.082,.084),gd),wh=vec3(.50,.455,.375);float pw=gd>.5?1.:pt>.5?.9:.55;
#endif

#if DRY
float kw=.17;
#else
float kw=mix(.70,.60,gd);
#endif
// each stone: paint worn thin to the grey concrete, knocked off at the ends and the lip, its face pitted, dirt where it meets the road and the grass
float ji=floor(vU.y/jp+.5),jh=hash1(vec2(ji,13.)),ey=abs(fract(vU.y/jp+.5)-.5)*jp,chn=texture2D(nz,p*3.1+id*.17).g*.65+texture2D(nz,p*7.7).r*.35;
float fine=texture2D(nz,p*2.6+id*.31).r,grim=texture2D(nz,p*.83+.17).g;float we=smoothstep(.40,.62,m2.b*.28+m2.g*.20+m1.b*.12+fine*.40+(na.b-.40)*.55*n2);float chip=(1.-smoothstep(.0,.012+fw,ey-(chn-.47)*.16))*n2;chip=max(chip,smoothstep(.60,.70,chn)*smoothstep(.45,.62,m2.r)*n1*.8);
vec3 bare=(DRY>0?vec3(.40,.385,.35):vec3(.385,.345,.285))*mix(vec3(1.),A,n2*.7)*(.85+.3*texture2D(nz,p*1.9+.4).b);vec3 pc=mix(wh,red,pt)*(.80+.38*m2.g)*(.88+.24*texture2D(nz,p*.9+id*.31).b);
float bk_=mix(1.,clamp(we*(kw+.25)+smoothstep(.62,.80,chn+(na.b-.4)*.6)*.7*n2,0.,1.),pw>.5?pw:.55);c=mix(pc,bare,bk_);c=mix(c,bare*.72,chip);c*=DRY>0?.90+.20*hash1(vec2(id,3.)):.76+.46*hash1(vec2(id,3.));c=mix(c,c*vec3(.60,.57,.50),smoothstep(.46,.70,grim*.7+chn*.3)*(DRY>0?.30:.70));c=mix(c,vec3(.075,.068,.064),smoothstep(.58,.74,texture2D(nz,vec2(vU.y*1.9,vU.x*.23)).g)*smoothstep(.75,.15,vU.x)*.55);c*=mix(1.,.72+.60*smoothstep(.15,.75,na.b),n1*.6);c*=mix(vec3(1.),vec3(1.04,1.0,.93),hash1(vec2(id,11.)));
// joints as they settled: hairline or a finger wide, wandering, some all but closed, moss and grass in the open ones
float jwd=(.0015+.011*jh*jh)*(.5+1.1*fine),jn=(1.-smoothstep(jwd-fw,jwd+.004+fw*1.6,ey+(chn-.47)*.018))*min(1.,.03/(fw+.02))*smoothstep(.04,.30,jh+fine*.35);vec3 gr=vec3(.11,.15,.030)*(.45+1.2*fine);vec3 jc=mix(vec3(.11,.092,.062),gr,smoothstep(.42,.60,m2.r*.45+chn*.35+jh*.2));c=mix(c,jc,.80*jn*(1.-smoothstep(.10,.35,fw)));
c=mix(c,vec3(.05,.048,.045),smoothstep(.50,.75,texture2D(nz,vec2(vU.y*.05,vU.x*.8)).b)*.55);
sl=(na.rg-.5)*1.5*n1+(vec2(hash1(vec2(id,21.)),hash1(vec2(id,23.)))-.5)*.10;c=mix(c,vec3(.10,.090,.070),smoothstep(.72,1.02,abs(vU.x-.5)*2.+(m2.b-.5)*.6+(chn-.5)*.3)*.7);
c=mix(c,vec3(.085,.105,.028),smoothstep(.62,.78,m2.g*.55+chn*.45)*smoothstep(.55,.9,vU.x)*.55*float(1-DRY));
#if !DRY
// grass creeping over the back edge
c=mix(c,vec3(.14,.19,.035)*(.45+1.1*fine)*(.7+.6*chn),smoothstep(.80,.94,vU.x+(m2.g-.5)*.42+(fine-.5)*.30+(chn-.5)*.18));
#endif
occ=mix(1.,.62+.8*na.b,n1*.6);ro=mix(.52,.84,max(bk_,chip))+.1*(1.-n1);
#elif KIND==5                  // concrete
vec3 A=texture2D(tb,p*1.3).rgb*2.318,na=texture2D(stn,p*1.9).rgb;c=(DRY>0?vec3(.535,.445,.395):vec3(.42,.40,.36))*mix(vec3(1.),A,n2*.8)*(.72+.5*m1.b)*mix(1.,.66+.85*na.b,n2)*mix(vec3(1.),texture2D(st,p*1.9).rgb*2.318,.34);{vec3 sn_=texture2D(nz,p*.71+.53).rgb,fn_=texture2D(nz,p*2.9).rgb;c*=mix(vec3(1.),vec3(.58,.56,.50),smoothstep(.48,.72,sn_.g*.65+fn_.r*.35)*.8);c=mix(c,vec3(.085,.078,.065),smoothstep(.68,.80,fn_.g*.7+sn_.r*.3)*.7*n2);c*=1.-.55*(1.-smoothstep(.0,.009,abs(texture2D(nz,p*.23+.11).g-.5)))*smoothstep(.45,.60,sn_.b)*n2;}c=mix(c,vec3(.10,.095,.085),smoothstep(.5,.78,m2.b*.6+m0.b*.4)*.6);
#if DRY
c=mix(c,vec3(.320,.190,.165)*(.7+.6*m2.b),smoothstep(.46,.54,s2.b+(m2.b-.5)*.05)*(.5+.5*smoothstep(.36,.60,m2.g*.6+m1.r*.4)));
#endif
#if defined(HASVC) && RIB!=2 && DRY==0
// a ragged outer edge, and what is left of the red
if(vC.g<.30+(m2.b-.5)*1.1+(texture2D(nz,p*1.3).g-.5)*.5)discard;c*=vec3(1.06,.99,.90);c=mix(c,vec3(.43,.205,.175)*(.65+.7*m2.g)*mix(vec3(1.),A,n2*.5),smoothstep(-.05,.22,vC.r-(m2.g*.45+texture2D(nz,p*.63+.2).b*.55)));
#endif
#if RIB
#if RIB==2
{float rg=(m2.b-.5)*.55+(m1.g-.5)*.35+(texture2D(nz,p*.9).g-.5)*.22;if(vC.r<.26+rg*.6||(vC.g<.95&&vC.g<.45+rg*1.6))discard;float yy=vU.y+(m2.g-.5)*.030+vU.x*.03,fw=fwidth(yy),r=abs(fract(yy/.115)-.5)*2.,far=1.-smoothstep(.014,.042,fw);c=vec3(.44,.425,.385)*mix(vec3(1.),A,n2*.55)*(.74+.40*m1.b)*(.86+.24*m2.b);c*=mix(1.,.74+.40*smoothstep(.15,.75,r+(na.b-.4)*.6),far);
float jn=smoothstep(.972,.992,abs(fract(vU.y/2.4)-.5)*2.);c*=1.-.45*jn;c=mix(c,vec3(.13,.125,.115),smoothstep(.55,.80,m1.g*.5+m2.r*.5)*.55);
vec2 lf=p*7.,li=floor(lf);float lh=hsh(li);vec2 lq=fract(lf)-.5-(vec2(hsh(li+3.),hsh(li+7.))-.5)*.6;float la=lh*40.;lq=mat2(cos(la),sin(la),-sin(la),cos(la))*lq;c=mix(c,vec3(.035),step(.80,lh)*step(length(lq*vec2(1.,3.2)),.20)*n2*.85);}
#else
#ifndef JP
#define JP .36
#endif
{float fw=fwidth(vU.y),yj=vU.y+vU.x*.10+(m2.g-.5)*.05,j=smoothstep(1.-.055/JP,1.-.018/JP,abs(fract(yj/JP)-.5)*2.);float jw=(1.-smoothstep(.012,.075,(1.-abs(fract(yj/JP)-.5)*2.)*JP*.5))*n2,jf=texture2D(nz,p*4.3+.2).g;j*=min(1.,.05/(fw*JP+.04));jw*=min(1.,.05/(fw*JP+.03));c=mix(c,vec3(.12,.10,.072),jw*smoothstep(.30,.65,jf)*.75);c=mix(c,mix(vec3(.040,.035,.026),vec3(.080,.112,.026)*(.5+jf),smoothstep(.46,.60,m2.r*.6+jf*.4)),j*.93*(1.-smoothstep(.10*JP+.02,.35*JP+.05,fw)));c*=.84+.32*hash1(vec2(floor(yj/JP),3.));c*=mix(vec3(1.),vec3(1.04,1.0,.93),hash1(vec2(floor(yj/JP),7.)));bk=(vec2(hash1(vec2(floor(yj/JP),5.)),hash1(vec2(floor(yj/JP),9.)))-.5)*.07;
if(JP>.9){float k=smoothstep(.93,.98,abs(fract(vU.x/.95)-.5)*2.);c*=1.-.45*k*(1.-smoothstep(.05,.2,fw));}}
#endif
#endif
sl=(na.rg-.5)*1.3*n1;occ=mix(1.,.55+1.1*na.b,n1*.8);ro=.8;
#endif
#if defined(EDG) && KIND>=1 && KIND<=5
// ... and on the hard side: soil washed over it, turf creeping in over the edge, moss, and the edge itself broken away in lumps
{float ed=-edgeAt(p);if(ed<.97){vec3 f1=texture2D(nz,p*.61+.11).rgb,f2=texture2D(nz,p*2.7+.4).rgb,f3=texture2D(nz,p*.17+.33).rgb;float bl=texture2D(gb,mat2(.28,-.96,.96,.28)*p*2.35+.4).g*2.318;
#if KIND==4
float cw=-.07+.30*smoothstep(.48,.72,f1.b*.5+f3.g*.5)+.10*f2.g;   // a kerb only loses its back edge to the turf
#elif KIND==5
float cw=-.06+.62*smoothstep(.46,.70,f1.b*.5+f3.g*.5)+.10*f2.g;
#else
float cw=-.07+.42*smoothstep(.50,.74,f1.b*.5+f3.g*.5)+.09*f2.g;
#endif
#if KIND==3
cw-=DRY>0?.17:.07;   // paint is kept clearer than the rest, most of all at South Coast
#endif
float jag=(f2.g-.5)*.22+(f1.g-.5)*.12,wash=smoothstep(.55,.0,ed+jag*1.6)*(.25+.75*smoothstep(.35,.68,f1.g*.6+f2.b*.4));
#if KIND!=4
{vec2 q=mat2(.8,.6,-.6,.8)*p*(KIND==5?2.6:4.2)+(vec2(f1.g,f1.b)-.5)*2.2+(vec2(f2.g,f2.b)-.5)*.9,ci=floor(q);float h=hsh(ci+17.),lost=step(KIND==5?.50:.66,h)*smoothstep(KIND==5?.34:.15,KIND==5?.28:.11,ed)*(KIND==3?(DRY>0?0.:.6):1.);vec2 fq=min(fract(q),1.-fract(q));c=mix(c,SOIL*(.50+.55*f2.b),lost*.94);occ*=1.-.45*lost*smoothstep(.10,.0,min(fq.x,fq.y))*n1;sl*=1.-lost;ro=mix(ro,.95,lost);}
#endif
c=mix(c,SOIL*(.72+.50*f2.b),wash*(KIND==3?.55:KIND==4?.42:.72));ro=mix(ro,.95,wash*.7);
float tf=smoothstep(.045,-.045,ed-cw+jag-(bl-1.)*.05);c=mix(c,SWARD*(.24+.62*bl)*(.70+.50*m2.b),tf*.92);ro=mix(ro,.95,tf);sl*=1.-.8*tf;occ=mix(occ,mix(1.,.45+.55*min(bl,1.),n1),tf);occ*=1.-.35*n1*smoothstep(.10,.0,abs(ed-cw+jag-.05))*(1.-tf);}}
#endif
#ifdef WETG
// rain on it: everything darker, the road shining, water standing in the hollows with rings running out where drops land
#if KIND==0 || KIND==6 || KIND==9
c*=vec3(.70,.70,.68);ro=.80;
#else
{float eg=clamp(-edgeAt(p),0.,1.),dl=0.;   // eg: 0 at the edge of the hard, 1 a metre in. dl: the driven line, where the tyres keep throwing the water off
#ifdef HASRL
dl=(1.-smoothstep(.25,1.5,abs(vRL.x+(m2.b-.5)*.9+(m1.g-.5)*.5)))*vRL.y;
#endif
// it runs to the edges and lies in the hollows; a puddle has a shore, and round it the road is soaked but not covered
float lo_=texture2D(nz,p*.037+.2).b*.50+texture2D(nz,p*.013+.6).g*.32+texture2D(nz,p*.11+.45).b*.18+.075*smoothstep(1.,.15,eg)-.035*dl+(m2.g-.5)*.055+(m1.g-.5)*.05${SCW?'-.020':''},pu=smoothstep(.622,.642,lo_),so=smoothstep(.548,.630,lo_);   // Ben, 27 December, 16:18: "wet, but it's not like a river... a few puddles of standing water". It was a third of the road; now about one yard in fourteen
float br=texture2D(nz,p*.43+.7).g*.6+m1.b*.4,fm=mix(.10,.80,so)*(1.-.45*dl)*mix(.75,1.15,br);   // how much water stands between the stones
c*=mix(mix(vec3(.71,.715,.73),vec3(.52,.53,.55),clamp(fm,0.,1.)),vec3(.32,.325,.34),pu);c=mix(c,SOIL*.34,pu*.45*smoothstep(.9,.1,eg)+.16*so*smoothstep(.7,.1,eg));
ro=mix(mix(.42,.10,clamp(fm,0.,1.))+.10*(m1.b-.5),.012,pu);sl*=mix(mix(.75,.22,clamp(fm,0.,1.)),.0,pu);bk*=1.-pu;occ=mix(occ,1.,.4+.6*pu);
if(pu>0.&&d<30.){vec2 wv=vec2(texture2D(nz,p*1.7+vec2(tm*.21,tm*.13)).g,texture2D(nz,p*1.9-vec2(tm*.17,-tm*.19)).b)-.5;sl+=wv*pu*.045*(1.-d/30.);}   // a breath of wind on it
if(d<20.)for(int i=0;i<2;i++){float fi=float(i);vec2 rq=p*(4.1+2.3*fi)+fi*.37,ci=floor(rq);float h=hsh(ci+fi*9.),ph=tm*(1.5+.4*fi)+h*7.,tt=fract(ph),k=floor(ph);vec2 e=fract(rq)-.5-(vec2(hsh(ci+k),hsh(ci+k+3.))-.5)*.5;float r=length(e),w=tt*.40,a=(1.-tt)*smoothstep(.07,.0,abs(r-w))*(1.-d/20.);sl+=e/max(r,.01)*a*sin((r-w)*70.)*mix(.05,.26,pu)*step(.45,h);}}
#endif
#endif
#ifdef CAST
SHD=mix(1.,texture2D(edm,(vP.xz-edx.xy)*edx.zw).g,CAST*step(0.,(vP.x-edx.x)*edx.z)*step((vP.x-edx.x)*edx.z,1.)*step(0.,(vP.z-edx.y)*edx.w)*step((vP.z-edx.y)*edx.w,1.));
#endif
vec3 n=normalize(g-vec3(sl.x+bk.x,0.,sl.y+bk.y));float un=under(vP);
#ifdef GI
giG(vP.xz);
#elif defined(AOT)
un*=mix(.10,1.,aoAt(vP.xz));
#endif
vec3 L=irr(vP,n)*occ*un;float nv=max(dot(n,V),0.),F=fres(nv,.035,ro);vec3 sun=vec3(0.);
#ifdef SUNLIT
{vec3 S=SD,h=normalize(V+S);float a=max(ro*ro,.07),a2=a*a,nh=max(dot(n,h),0.),nl=max(dot(n,S),0.),q=nh*nh*(a2-1.)+1.,k=a*.5,G=.25/((nl*(1.-k)+k)*(max(nv,.05)*(1.-k)+k)),f=.04+.96*pow(1.-max(dot(V,h),0.),5.);sun=SPC*SHD*min(a2/(3.1416*q*q)*G*f*nl,1.6)*occ*un;}
#endif
vec3 es=envS(reflect(-V,n),ro);
#ifdef WETG
es=wetR(vP,vec2(n.x-g.x,n.z-g.z)*-1.,ro,fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))+tm*7.13)),es);
#elif !DRY && (KIND==1 || KIND==2 || KIND==3 || KIND==8)
es=mix(es,vec3(dot(es,vec3(.3,.55,.15)))*vec3(1.02,1.,.99),.4);
#endif
vec3 o=sun+c*L*(1.-F)+(es*F*un
#ifdef SHINE
#if defined(WETG) && KIND!=0 && KIND!=6 && KIND!=9
+streak(vP,n,g,V,ro)*mix(un,1.,.15)
#else
+shine(vP,n,g,V,clamp(ro+.10*(1.-n1),.30,1.),.04)*(.35+.65*occ)*mix(un,1.,.15)
#endif
#elif !defined(SUNLIT)
+gleam(vP,n,V,ro+.12,vec3(.035))*mix(un,1.,.3)
#endif
)*mix(occ,1.,.4);
gl_FragColor=vec4(haze(o,V,d),d/64.);}`;
// everything that stands up
const SF=SKYG=>`precision highp float;varying vec3 vP,vN,vC;varying vec2 vU;varying float vI;uniform sampler2D map,gb,tb;uniform float hasMap;
${SKYG}${ENVS}
void main(){vec3 V=cameraPosition-vP;float d=length(V);V/=d;vec3 c=vC;
#if CUT
vec4 t=texture2D(map,vU);if(t.a<.5)discard;c*=t.rgb;
#else
if(hasMap>.5)c*=texture2D(map,vU).rgb;
#endif
vec3 g=normalize(vN+vec3(0.,1e-5,0.));if(dot(g,V)<0.)g=-g;vec3 n=g;float near=1.-smoothstep(6.,30.,d);vec2 q=abs(g.y)>.7?vP.xz:vec2(dot(vP.xz,normalize(vec2(-g.z,g.x)+1e-5)),vP.y);vec3 a=texture2D(nz,q*.17).rgb,b=texture2D(nz,q*.9+.3).rgb,e=texture2D(nz,vec2(q.x*.9,q.y*.07)).rgb;float l=max(c.r,max(c.g,c.b)),ro=.55,occ=1.,f0=.04;
#if KIND==1                    // leaves
{vec2 w=vec2(q.x,q.y);float k=texture2D(nz,w*.13).b*.5+texture2D(nz,w*.43).b*.5;vec3 t=texture2D(gb,w*.62).rgb*2.318;float gl=dot(c,vec3(.3,.5,.2));c=mix(vec3(.052,.070,.030),vec3(.030,.044,.022),smoothstep(.35,.65,a.b))*mix(1.,1.25*t.g+.1,.7*(1.-smoothstep(30.,90.,d)))*clamp(gl*6.,.7,1.5);occ=mix(.32,1.15,smoothstep(.36,.60,k))*mix(.55,1.,smoothstep(-.6,.6,g.y));n=normalize(g+(texture2D(nz,w*.7).rgb-.5)*1.3);ro=.9;}
#elif KIND==2                  // tyres
c=mix(vec3(.026),vec3(.075,.072,.068),smoothstep(.40,.75,a.b*.6+b.b*.4));c+=vec3(.05,.047,.040)*smoothstep(.3,.95,n.y)*(.4+b.g);if(l>.10)c=mix(c,vC*vec3(.75)*(.6+.6*b.b),.75);n=normalize(g+(b-.5)*.22*near);ro=.70;occ=mix(.55,1.,smoothstep(-.6,.5,g.y));
#else
c=mix(c,vec3(dot(c,vec3(.3,.59,.11))),.16);c*=.84;c*=1.+.34*(a.b-.5)+.16*(b.g-.5)*near;c=mix(c,vec3(.17,.155,.125),smoothstep(.55,.82,e.b)*.32*step(abs(g.y),.6));c=mix(c,c*vec3(.55,.58,.48),smoothstep(.55,.85,a.b*.5+b.b*.5)*.45);c+=vec3(.05)*b.r*near*step(.02,l);n=normalize(g+(b-.5)*.09*near);ro=.42+.3*a.b;occ=mix(.62,1.,smoothstep(-1.,.35,g.y));
#endif

#ifdef GI
giP(vP,n);
#endif
float hb=mix(.52,1.,smoothstep(0.,.55,HGT));vec3 L=irr(vP,n)*occ*mix(1.,hb,step(abs(g.y),.75));float nv=max(dot(n,V),0.),F=fres(nv,f0,ro);vec3 o=c*L*(1.-F)+envS(reflect(-V,n),ro)*F*occ+gleam(vP,n,V,ro,vec3(f0))*occ;gl_FragColor=vec4(haze(o,V,d),d/64.);}`;
const SKYV='varying vec3 p;void main(){p=position;vec4 w=viewMatrix*vec4(position+cameraPosition,1.);gl_Position=projectionMatrix*w;gl_Position.z=gl_Position.w*.99999;}',SKYF=SKYG=>`precision highp float;varying vec3 p;${SKYG}void main(){gl_FragColor=vec4(sky(normalize(p),0.),2.);}`;

export async function make({R,scene,cam,me,touch,calm,opt,K,T,snd,tune,marks,kart='race',dash,mood='grey',hide=/^ghost$|^corners$|^barrier_|^hedge|^woods$|^windbreak$/,extra,land}){
  const MD=MOOD[mood],sea=mood!=='grey',LIT=land?await gi(sea?'sc':'cp',touch,mood==='blue'):null,SKYG=LIT?LIT.glsl(MD.glsl):MD.glsl;   // sea: South Coast, by day or after dark
  const THIS={},low=touch,TL=new THREE.TextureLoader(),an=low?4:16,get=(n,a=an)=>new Promise((ok,no)=>TL.load(D+n,t=>{t.flipY=false;t.colorSpace=THREE.NoColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=a;ok(t)},undefined,no));
  const[sa,sb,nz,st,stn,tb,ga,gb]=await Promise.all([...['a','b'].map(k=>`${sea?'sc':'cp'}_${k}${low?'_s':''}.webp`),'nz.jpg',`stone${low?'_s':''}.jpg`,`stone_n${low?'_s':''}.jpg`,'tarC.jpg','grassA.jpg','grassB.jpg'].map(n=>get(n)));
  const sj=await fetch(D+(sea?'sc':'cp')+'_map.json').then(q=>q.json()),sx=new THREE.Vector4(sj.x0,-sj.y1,1/(sj.x1-sj.x0),1/(sj.y1-sj.y0));for(const q of[sa,sb]){q.wrapS=q.wrapT=THREE.ClampToEdgeWrapping;q.needsUpdate=true}
  const u=v=>({value:v}),G={nz:u(nz),rfl:u(null),rfV:u(new THREE.Matrix4()),rfK:u(0),...(LIT?LIT.uniforms:{}),kp:u(new V3()),kt:u(new THREE.Vector4()),kb:u(new THREE.Vector4(...(kart==='sckart'?[.24,.98,.68,0]:[.33,.84,.54,0]))),kw:u(new THREE.Vector4(...(kart==='sckart'?[.68,.475,-.40,.50]:[.66,.41,-.25,.51]))),uPass:u(0),tm:u(0),uRn:u(0)};if(mood==='grey'&&(!CC?.sky||CC.sky==='pic'))G.skt=u(await get('sky_cp.webp',2).then(t=>{t.wrapT=THREE.ClampToEdgeWrapping;t.flipY=true;t.needsUpdate=true;return t}));if(mood==='blue'){const J=await fetch('raw/field.json').then(q=>q.json()),b=new Uint8Array(await new Response((await fetch('raw/field.bin')).body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()),f=new THREE.DataTexture(b,J.w,J.h,THREE.RGBAFormat);f.minFilter=f.magFilter=THREE.LinearFilter;f.needsUpdate=true;Object.assign(G,{fld:u(f),fb:u(new THREE.Vector4(J.x0,J.z0,1/(J.x1-J.x0),1/(J.z1-J.z0))),fE:u(J.em),lm:u([0,1,2,3].map(()=>new V3())),la:u([0,1,2,3].map(()=>new THREE.Vector4())),gp:u([...Array(8)].map(()=>new THREE.Vector4())),gx_:u([...Array(8)].map(()=>new V3())),uPol:u(1),uRlf:u(1),uMb:u(0)});G.J=J.lamps}
  if(mood!=='blue'){const q=await fetch(D+(sea?'sc':'cp')+'_o.json').then(r=>r.json()),o=await get((sea?'sc':'cp')+'_o.webp',2);o.wrapS=o.wrapT=THREE.ClampToEdgeWrapping;o.needsUpdate=true;G.aot=u(o);G.aox=u(new THREE.Vector4(q[0],-q[3],1/(q[1]-q[0]),1/(q[3]-q[2])))}
  const LAMPS=G.J;delete G.J;const TX={st:u(st),stn:u(stn),tb:u(tb),ga:u(ga),gb:u(gb),sa:u(sa),sb:u(sb),sx:u(sx)};
  // the wide apron of ribbed concrete outside the start line, as measured from the films (study/cp/TV.md 10): from the last grid boxes to the first corner
  if(land&&mood==='grey'&&land.kerbUp)clayplan({scene,T,D:T.D,gz:land.gz,kerbs:land.kerbs,kerbUp:land.kerbUp});
  if(land&&mood==='grey'){scene.traverse(o=>{if(/^(wornstrip|g2_startribs)/.test(o.name||'')||/^(wornstrip|g2_startribs)/.test(o.parent?.name||''))o.visible=false;
      if(o.isMesh&&/^g2_pitout/.test((o.name||'')+(o.parent?.name||''))){const p=o.geometry.attributes.position,ix=o.geometry.index,w=new V3(),bad=new Set(),n=(ix?ix.count:p.count)/3;o.updateWorldMatrix(true,false);for(let i=0;i<n;i++){const k=[0,1,2].map(j=>ix?ix.getX(i*3+j):i*3+j);let x=0,z=0;for(const j of k){w.fromBufferAttribute(p,j).applyMatrix4(o.matrixWorld);x+=w.x/3;z+=w.z/3}if(x<19.5&&z>4&&z<54)k.forEach(j=>bad.add(j))}const iv=o.matrixWorld.clone().invert();for(const j of bad){w.fromBufferAttribute(p,j).applyMatrix4(o.matrixWorld);w.y-=30;w.applyMatrix4(iv);p.setXYZ(j,w.x,w.y,w.z)}p.needsUpdate=true}});
    const X=[[18.9,-1.5],[17.6,-9],[15.5,-15],[13.8,-23.5],[12.1,-30],[9.9,-34.2],[11.6,-40],[14.2,-46],[17.2,-50.5]],P=[],U=[],I=[],Q=[],n=64;let L=0,px,py;for(let i=0;i<=n;i++){const s=770+i*(63/n),q=T.pos(s,-(T.at(T.D.r,s)+.05));let b=1e9,c=q;for(let k=1;k<X.length;k++){const[a0,b0]=X[k-1],[a1,b1]=X[k],nx=T.at(T.nx,s),ny=T.at(T.ny,s),dx=a1-a0,dy=b1-b0,den=dx*ny-dy*nx;if(Math.abs(den)<1e-6)continue;const u=((q.x-a0)*ny-(q.y-b0)*nx)/den;if(u<0||u>1)continue;const x=a0+dx*u,y=b0+dy*u,d=(q.x-x)*nx+(q.y-y)*ny;if(d>.05&&d<b){b=d;c={x,y}}}
      {const w=Math.hypot(c.x-q.x,c.y-q.y)||1,o=.28;c={x:c.x+(c.x-q.x)/w*o,y:c.y+(c.y-q.y)/w*o}}
      if(i)L+=Math.hypot(q.x-px,q.y-py);px=q.x;py=q.y;const w=Math.hypot(c.x-q.x,c.y-q.y);for(let j=0;j<=4;j++){const u=j/4,x=q.x+(c.x-q.x)*u,y=q.y+(c.y-q.y)*u;P.push(x,land.gz(x,y)+.028,-y);U.push(w*u,L);Q.push(Math.min(1,(1-u)*w),Math.min(1,Math.min(i,n-i)*.35),1)}if(i<n)for(let j=0;j<4;j++){const a=i*5+j;I.push(a,a+1,a+5,a+1,a+6,a+5)}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setAttribute('color',new THREE.Float32BufferAttribute(Q,3));g.setIndex(I);g.computeVertexNormals();const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:'#ffffff',vertexColors:true,side:THREE.DoubleSide}));m.name='g2_startribs_apron';scene.add(m)}
  // South Coast's bank gets a mesh of its own, a point every half metre with the tussocks in it; the two-metre ground goes down out of its way
  if(land&&sea){const gz=land.gz,[X0,X1,Y0,Y1]=[9,91,-47,31],st=.5,nx=Math.round((X1-X0)/st)+1,ny=Math.round((Y1-Y0)/st)+1,Z=new Float32Array(nx*ny),id=new Int32Array(nx*ny).fill(-1),P=[],I=[];for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)Z[j*nx+i]=gz(X0+i*st,Y0+j*st);
    const hh=(i,j)=>{const s=Math.sin(i*127.1+j*311.7)*43758.5453;return s-Math.floor(s)},vn=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j,u=a*a*(3-2*a),v=b*b*(3-2*b);return(hh(i,j)*(1-u)+hh(i+1,j)*u)*(1-v)+(hh(i,j+1)*(1-u)+hh(i+1,j+1)*u)*v};
    const vt=(i,j)=>{const k=j*nx+i;if(id[k]<0){const x=X0+i*st,y=Y0+j*st,z=Z[k],w=clamp01((z-.35)/.5);id[k]=P.length/3;P.push(x,z+w*(.30*(vn(x*.95,y*.95)-.5)+.22*(vn(x*1.9+7,y*1.9)-.5)),-y)}return id[k]};
    for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){const k=j*nx+i;if(Math.max(Z[k],Z[k+1],Z[k+nx],Z[k+nx+1])<.17)continue;const a=vt(i,j),b=vt(i+1,j),c=vt(i,j+1),d=vt(i+1,j+1);(i+j)&1?I.push(a,b,c,b,d,c):I.push(a,b,d,a,d,c)}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial());m.name='g0grass_bank';scene.add(m);
    const o=scene.getObjectByName('g0grass'),q=o.geometry.attributes.position;for(let i=0;i<q.count;i++){const x=q.getX(i),y=-q.getZ(i);if(x<X0+2||x>X1-2||y<Y0+2||y>Y1-2||gz(x,y)<.2)continue;let lo=9;for(let k=0;k<8;k++)lo=Math.min(lo,gz(x+3*Math.cos(k*.785),y+3*Math.sin(k*.785)));if(lo>.2)q.setY(i,q.getY(i)-.9)}q.needsUpdate=true}
  const kindOf=n=>/^g0_?grass|^g\d_?grass|^outfield|^scrub/.test(n)?0:/verge/.test(n)?6:/wornstrip|dirt|sand|earth/.test(n)?9:/rubber/.test(n)?8:/g3_track|runL|pitout|runoff|tarmac$/.test(n)?1:/_old|seam/.test(n)?2:/grid|arrow|white|g5_block/.test(n)?3:/kerb/.test(n)?4:/estrip|startribs|concrete|slab|pave|strip/.test(n)?5:-1;
  // how far across the road each tarmac point is: 0 the middle, +-1 the edges
  const across=o=>{const p=o.geometry.attributes.position,a=new Float32Array(p.count),v=new V3();let h0;o.updateWorldMatrix(true,false);for(let j=0;j<p.count;j++){v.fromBufferAttribute(p,j).applyMatrix4(o.matrixWorld);let h=T.find(v.x,-v.z,h0);if(Math.abs(h.off)>7)h=T.find(v.x,-v.z);h0=((Math.round(h.i)%T.n)+T.n)%T.n;const l=T.at(T.D.l,h.i),r=T.at(T.D.r,h.i);a[j]=(h.off-(l-r)/2)/((l+r)/2)}o.geometry.setAttribute('ef',new THREE.BufferAttribute(a,1))};
  // a picture from above of everything hard, blurred over a metre each way, so that any spot on the ground can ask how far off its edge is
  const EM={edm:u(null),edx:u(new THREE.Vector4())},edgeMap=()=>{let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(let i=0;i<T.n;i+=4){const q=T.pos(i,0);x0=Math.min(x0,q.x);x1=Math.max(x1,q.x);y0=Math.min(y0,q.y);y1=Math.max(y1,q.y)}x0-=22;x1+=22;y0-=22;y1+=22;
    const pp=low?.24:.15,W=Math.min(2048,Math.ceil((x1-x0)/pp)),H=Math.min(2048,Math.ceil((y1-y0)/pp)),rt=()=>new THREE.WebGLRenderTarget(W,H,{depthBuffer:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,generateMipmaps:false}),A=rt(),Bt=rt(),S=new THREE.Scene(),cm=new THREE.Camera(),ex=new THREE.Vector4(x0,-y1,1/(x1-x0),1/(y1-y0));
    const flat=new THREE.ShaderMaterial({vertexShader:'uniform vec4 ex;void main(){vec4 w=modelMatrix*vec4(position,1.);gl_Position=vec4((w.xz-ex.xy)*ex.zw*2.-1.,0.,1.);}',fragmentShader:'void main(){gl_FragColor=vec4(1.);}',uniforms:{ex:u(ex)},side:THREE.DoubleSide,depthTest:false,depthWrite:false});
    scene.traverse(o=>{if(!o.isMesh||!o.visible||o.isInstancedMesh||hide.test(o.name)||Array.isArray(o.material))return;const k=kindOf(o.name||o.parent?.name||'');if(k<1||k===6||k===9)return;o.updateWorldMatrix(true,false);const m=new THREE.Mesh(o.geometry,flat);m.matrixAutoUpdate=false;m.matrix.copy(o.matrixWorld);m.matrixWorld.copy(o.matrixWorld);m.matrixWorldAutoUpdate=false;m.frustumCulled=false;S.add(m)});
    const quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 v;uniform sampler2D t;uniform vec2 s;void main(){float a=0.;for(int i=-10;i<=10;i++)a+=texture2D(t,v+s*float(i)/10.5).r;gl_FragColor=vec4(vec3(a/21.),1.);}',uniforms:{t:u(null),s:u(new THREE.Vector2())},depthTest:false,depthWrite:false}));quad.frustumCulled=false;const Q=new THREE.Scene();Q.add(quad);
    const was=R.getRenderTarget(),cc=new THREE.Color(),ca=R.getClearAlpha(),ac=R.autoClear;R.getClearColor(cc);R.setClearColor(0,1);R.autoClear=true;R.setRenderTarget(A);R.clear();R.render(S,cm);const U=quad.material.uniforms;
    U.t.value=A.texture;U.s.value.set(1/(x1-x0),0);R.setRenderTarget(Bt);R.render(Q,cm);U.t.value=Bt.texture;U.s.value.set(0,1/(y1-y0));R.setRenderTarget(A);R.render(Q,cm);R.setRenderTarget(was);R.setClearColor(cc,ca);R.autoClear=ac;Bt.dispose();flat.dispose();quad.material.dispose();EM.edm.value=A.texture;Object.defineProperty(EM,'rt',{value:A,enumerable:false});EM.edx.value.copy(ex)};
  const cache=new Map(),swap=o=>{const m=o.material;if(!m||Array.isArray(m)||m.isShaderMaterial||m.userData.raw)return;const g=o.geometry.attributes,n=o.name||o.parent?.name||'',k=kindOf(n),key=[m.uuid,k,!!g.uv,!!(g.color&&m.vertexColors),!!g.rl,o.userData.rag|0,/^(g2_slab|kerb_p)/.test(n)?n:n.slice(0,6)].join();if(!cache.has(key)){
      const defs={};if(g.uv)defs.HASUV=1;if(g.color&&m.vertexColors)defs.HASVC=1;const un={...G,...TX,col:u(m.color?m.color.clone():new THREE.Color(1,1,1)),map:u(m.map||null),hasMap:u(m.map&&g.uv&&k<0?1:0)};let f=SF(SKYG);
      if(k>=0){f=GF(SKYG);defs.KSH=1;if(EM){defs.EDG=1;un.edm=EM.edm;un.edx=EM.edx}if(CC&&(CC.sun||!CC.sky))defs.SUNLIT=1;if(CC?.sky){defs.DEADG=CC.dead.toFixed(3);defs.GREEN=`vec3(${CC.green.map(x=>x.toFixed(3)).join(',')})`;if(CC.rubber)defs.RUBR=1;if(CC.wet)defs.WETG=1}if(SCW)defs.WETG=1;if(CC?.cast)defs.CAST=CC.cast.toFixed(2);if(o.userData.rag)defs.RAG=o.userData.rag;if(g.rl&&(k===1||k===2||k===8))defs.HASRL=1;defs.KIND=k;defs.RIB=/_apron/.test(n)?2:/startrib|slab_j\d/.test(n)?1:0;const jp=/slab_j(\d+)/.exec(n);if(jp)defs.JP=(jp[1]/100).toFixed(2);defs.PMAP='0.';const pr={0:0,6:.02,9:.03,5:.05,2:.06,1:.08,8:.10,4:.12,3:.14}[k];defs.DRY=sea?1:0;if(/_bank$/.test(n))defs.BANK=1;defs.PULL=(pr+(/_apron/.test(n)?.038:/_bank$/.test(n)?.012:0)+.001).toFixed(3)}
      else{defs.KIND=/hedge|outland|tree|bush|woods|windbreak/.test(n)?1:/tyre/.test(n)?2:0;defs.CUT=m.transparent||m.alphaTest>0?1:0;if(defs.CUT&&!m.map)defs.CUT=0;defs.HGT='fract(1.)+.6'}
      const s=new THREE.ShaderMaterial({vertexShader:GV,fragmentShader:f,uniforms:un,defines:defs,side:THREE.DoubleSide});s.color=un.col.value;if(defs.HASVC)s.vertexColors=true;s.userData.raw=1;cache.set(key,s)}if(g.rl&&!g.ef&&(k===1||k===2||k===8))across(o);o.material=cache.get(key);o.castShadow=o.receiveShadow=false};
  const inMe=o=>{for(let q=o;q;q=q.parent)if(q===me)return true;return false};
  const all=()=>scene.traverse(o=>{if((o.isMesh||o.isPoints)&&!inMe(o)&&!o.userData.keep){if((o.isInstancedMesh&&o.material.isMeshBasicMaterial&&o.material.transparent)||(o.material.isShaderMaterial&&!o.material.userData.raw)||hide.test(o.name)||(o.geometry.parameters?.width===2.6&&o.geometry.parameters?.height===1.35)||o===scene.userData.sky)o.layers.disableAll();else if(o.isMesh)swap(o)}});edgeMap();all();
  scene.traverse(o=>{if(o.isLight)o.visible=false});scene.fog=null;R.shadowMap.enabled=false;R.toneMapping=THREE.NoToneMapping;
  const sk=new THREE.Mesh(new THREE.SphereGeometry(50,32,16),new THREE.ShaderMaterial({vertexShader:SKYV,fragmentShader:SKYF(SKYG),uniforms:G,side:SCW?THREE.DoubleSide:THREE.BackSide,depthWrite:false}));sk.renderOrder=-50;sk.frustumCulled=false;sk.material.userData.raw=1;scene.add(sk);
  // the lamp heads: the brightest things there are, worst when one points at you. What the lens does with them is the lens's business
  if(LAMPS){const n=LAMPS.length,g=new THREE.InstancedBufferGeometry(),q=new THREE.PlaneGeometry(2,2),a=new Float32Array(n*3),b=new Float32Array(n*3);g.index=q.index;g.setAttribute('position',q.attributes.position);LAMPS.forEach((l,i)=>{a.set([l[0],l[1],l[2]],i*3);b.set([l[3],l[4],l[5]],i*3)});g.setAttribute('iA',new THREE.InstancedBufferAttribute(a,3));g.setAttribute('iB',new THREE.InstancedBufferAttribute(b,3));g.instanceCount=n;
    const m=new THREE.Mesh(g,new THREE.ShaderMaterial({side:SCW?THREE.DoubleSide:THREE.FrontSide,vertexShader:`attribute vec3 iA,iB;varying vec2 q;varying float e,d;void main(){vec3 p=iA+iB*.10,v=cameraPosition-p;d=length(v);v/=d;vec3 r=normalize(cross(vec3(0.,1.,0.),v)),u=cross(v,r);float c=dot(v,iB);e=(.14+.86*smoothstep(-.25,.75,c))*mix(60.,190.,smoothstep(.1,.85,c));float s=.15+d*.0015;e*=min(1.,.06/(s*s));q=position.xy;gl_Position=projectionMatrix*viewMatrix*vec4(p+(r*position.x*1.35+u*position.y*.8)*s+v*.12,1.);}`,fragmentShader:`precision highp float;varying vec2 q;varying float e,d;void main(){float r=dot(q,q);if(r>1.)discard;gl_FragColor=vec4(vec3(1.,.975,.93)*e*(1.-.55*r),d/64.);}`}));m.frustumCulled=false;m.name='heads';m.userData.keep=1;m.material.userData.raw=1;scene.add(m);
    // in the rain every lamp stands in its own cone: a thin bright air under it with the drops falling through. Light is only ever added; the depth kept in alpha is left alone
    if(SCW){const c=new THREE.Mesh(g,new THREE.ShaderMaterial({vertexShader:`attribute vec3 iA,iB;varying vec2 q;varying float k,h,wy,wx;void main(){float t=position.y*.5+.5;vec3 ax=normalize(iB+vec3(0.,-.9,0.)),p=iA+ax*t*5.8,v=cameraPosition-p,r=normalize(cross(ax,v));float wd=.22+2.2*t;p+=r*position.x*wd;float d=distance(cameraPosition,iA+ax*2.5);k=smoothstep(3.,16.,d)*exp(-d/90.)*.85+.15*smoothstep(3.,6.,d);q=vec2(position.x,t);wy=p.y;wx=position.x*wd;h=fract(iA.x*.37+iA.z*.71);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader:`precision highp float;varying vec2 q;varying float k,h,wy,wx;uniform float uRn;float hs(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
void main(){float x=1.-q.x*q.x,t=q.y,e=x*x*x*(1.-t)*(1.-t)*smoothstep(0.,.04,t);float cx=wx*13.+h*50.,i=floor(cx),j=hs(vec2(i,h)),y=wy*1.5+uRn*(10.+4.*j)+j*31.+wx*.5,f=fract(y);
float s=step(.74,hs(vec2(i,floor(y))))*smoothstep(0.,.45,f)*smoothstep(1.,.6,f)*smoothstep(.5,.1,abs(fract(cx)-.5));
gl_FragColor=vec4(vec3(.93,.95,1.)*k*(e*(.17+.42*s)+.30*x*x*exp(-t*14.)),0.);}`,uniforms:{uRn:G.uRn},side:THREE.DoubleSide,transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor}));c.frustumCulled=false;c.name='raincone';c.userData.keep=1;c.material.userData.raw=1;scene.add(c)}}
  if(land?.kit){const B=await kit({scene,G,light:SKYG+SHADE,low,blue:mood==='blue',file:land.kit,gz:land.gz});
    // the first game's buildings, boards and lamps come out: these take their place
    if(mood==='grey'){const L=[];scene.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh&&/^(b_|r_|x_|t_|ad_|lamp_)/.test(o.name||o.parent?.name||''))L.push(o)});L.forEach(o=>o.removeFromParent())}
    (sea?coast:clay)(B,{...land,T});B.build();const s0=extra?.step;extra={...extra,step(c){B.step(c);s0?.(c)}};Object.assign(THIS,{kit:B})}
  // the first kerb is 14 m nearer the line than the map had it (study/cp/ON.md and TV.md)
  // two things the films put right: no arrow before the pit road, and the yellow lines begin where the start straight does
  if(land&&mood==='grey')scene.traverse(o=>{const n=o.name||'';if(/arrow/.test(n)||/^g6_arrow/.test(o.parent?.name||'')){o.visible=false;return}if(o.isMesh&&/^g6_(yel[LR]|gridmid)/.test(n+(o.parent?.name||''))){const p=o.geometry.attributes.position,w=new V3();o.updateWorldMatrix(true,false);const iv=o.matrixWorld.clone().invert();for(let i=0;i<p.count;i++){w.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);const f=T.find(w.x,-w.z);if(f.i>640&&f.i<728){w.y-=30;w.applyMatrix4(iv);p.setXYZ(i,w.x,w.y,w.z)}}p.needsUpdate=true}});
  if(land&&mood==='grey'){const S=[],v=new V3(),A=[];scene.traverse(o=>{if(/^hedge/.test(o.name)&&o.isMesh)A.push(o)});for(const o of A){const q=o.geometry.attributes.position,ix=o.geometry.index,n=(ix?ix.count:q.count)/3;o.updateWorldMatrix(true,false);let s=3;const rr=()=>(s=(s*16807)%2147483647)/2147483647;for(let i=0;i<n;i++){const p=[0,1,2].map(k=>new V3().fromBufferAttribute(q,ix?ix.getX(i*3+k):i*3+k).applyMatrix4(o.matrixWorld)),ar=p[1].clone().sub(p[0]).cross(v.copy(p[2]).sub(p[0])).length()/2;let c=ar*.42+rr();while(c-->=1){let a=rr(),b=rr();if(a+b>1){a=1-a;b=1-b}v.copy(p[0]).addScaledVector(p[1].clone().sub(p[0]),a).addScaledVector(p[2].clone().sub(p[0]),b);if(S.length<1700)S.push([v.x,-v.z,2.3,'h'])}}}land={...land,scrub:(land.scrub||[]).concat(S)}}
  if(land){const V=await grow({R,scene,G,sky:SKYG,low,blue:mood==='blue',sea,T,cond:CC,...land}),s0=extra?.step;extra={...extra,step(c){V.step(c);s0?.(c)}}}
  // with a clear sun, everything that stands up throws its shadow: each thing flattened onto the ground along the light and drawn from above, once, into the same picture as the edges
  if(CC?.cast){const ex=EM.edx.value,A=EM.edm.value,W=A.image.width,H=A.image.height,rt=()=>new THREE.WebGLRenderTarget(W,H,{depthBuffer:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,generateMipmaps:false}),B1=rt(),B2=rt(),S=new THREE.Scene(),cm=new THREE.Camera(),l=Math.hypot(...CC.S),sl=new THREE.Vector2(CC.S[0]/CC.S[1],CC.S[2]/CC.S[1]),un={ex:u(ex),sl:u(sl)},sz=1/l;
    const base={side:THREE.DoubleSide,depthTest:false,depthWrite:false},fs='varying vec2 v;uniform sampler2D t;uniform float cut;void main(){if(texture2D(t,v).a<cut)discard;gl_FragColor=vec4(1.);}',PM=new Map(),names=new Set();
    scene.traverse(o=>{if(/^prop_/.test(o.name))names.add(o.name)});
    const pm=m=>{if(!PM.has(m.uuid))PM.set(m.uuid,new THREE.ShaderMaterial({...base,vertexShader:'varying vec2 v;uniform vec4 ex;uniform vec2 sl;void main(){v=uv;mat4 M=modelMatrix*instanceMatrix;vec4 w=M*vec4(position,1.);vec2 q=w.xz-sl*max(w.y-(M*vec4(0.,0.,0.,1.)).y,0.);gl_Position=vec4((q-ex.xy)*ex.zw*2.-1.,0.,1.);}',fragmentShader:fs,uniforms:{...un,t:m.uniforms.tc,cut:u(Math.max(.001,m.uniforms.cut?.value||0))}}));return PM.get(m.uuid)};
    const vm=m=>{if(!PM.has(m.uuid))PM.set(m.uuid,new THREE.ShaderMaterial({...base,vertexShader:`attribute vec4 iP,iU,iS;varying vec2 v;uniform vec4 ex;uniform vec2 sl;void main(){vec3 b=iP.xyz,f=normalize(vec3(sl.x,0.,sl.y));${m.defines.FIXED?'f=vec3(sin(iP.w),0.,cos(iP.w));':''}vec3 r=vec3(f.z,0.,-f.x);float hy=position.y*iS.y-iS.z;vec2 q=b.xz+r.xz*position.x*iS.x-sl*max(hy,0.);float x=iS.w>0.?position.x+.5:.5-position.x;v=vec2(mix(iU.x,iU.z,x),mix(iU.w,iU.y,position.y));gl_Position=vec4((q-ex.xy)*ex.zw*2.-1.,0.,1.);}`,fragmentShader:fs,uniforms:{...un,t:m.uniforms.ca,cut:u(.42)}}));return PM.get(m.uuid)};
    scene.traverse(o=>{let m=null;if(o.isInstancedMesh&&/^prop_/.test(o.name)&&!(names.has(o.name+'_lo'))&&!/wire|bunting/.test(o.name)&&o.material.uniforms?.tc?.value){m=new THREE.InstancedMesh(o.geometry,pm(o.material),o.count);m.instanceMatrix=o.instanceMatrix}else if(o.name==='veg'&&o.material.defines&&!o.material.defines.SMALL)m=new THREE.Mesh(o.geometry,vm(o.material));if(m){m.frustumCulled=false;m.matrixAutoUpdate=false;m.matrixWorldAutoUpdate=false;m.matrixWorld.copy(o.matrixWorld);S.add(m)}});
    const qm=(f,un)=>new THREE.ShaderMaterial({vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 v;uniform sampler2D t,e;uniform vec2 s;'+f,uniforms:{t:u(null),e:u(null),s:u(new THREE.Vector2()),...un},depthTest:false,depthWrite:false}),quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2)),Q=new THREE.Scene();quad.frustumCulled=false;Q.add(quad);
    const was=R.getRenderTarget(),cc=new THREE.Color(),ca=R.getClearAlpha(),ac=R.autoClear;R.getClearColor(cc);R.setClearColor(0,1);R.autoClear=true;R.setRenderTarget(B1);R.clear();R.render(S,cm);
    const m1=qm('void main(){float a=0.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++)a+=texture2D(t,v+s*vec2(float(i),float(j))).r;float b=texture2D(e,v).r;gl_FragColor=vec4(b,1.-a/9.,0.,1.);}');quad.material=m1;m1.uniforms.t.value=B1.texture;m1.uniforms.e.value=A;m1.uniforms.s.value.set(.85/W,.85/H);R.setRenderTarget(B2);R.render(Q,cm);
    R.setRenderTarget(was);R.setClearColor(cc,ca);R.autoClear=ac;B1.dispose();EM.rt?.dispose();EM.edm.value=B2.texture;for(const m of PM.values())m.dispose();m1.dispose()}
  // ---------- him and the kart
  const P=me.userData.p,mats=x=>new THREE.ShaderMaterial({vertexShader:COCKV,fragmentShader:cockF(SKYG+SHADE),uniforms:{...G,...x,grip:{value:0},...(CC?.cast?EM:{})},defines:{FLIPY:'(-1.)',OPEN:1,...(mood==='grey'?{BAY:1}:{}),...(CC?.cast?{CAST:CC.cast.toFixed(2)}:{})},side:THREE.DoubleSide}),ck=await cockpit({kart:kart==='sckart'&&low?'sckart_lo':kart,me,mat:mats,low,suit:true});
  const keep=me.children.filter(o=>o!==ck);for(const o of keep)o.visible=false;const zip=kart==='zip',ds=ck.userData.lcd?zip?(alfano7(ck,mats,FLATN),alfano(ck.userData.lcd,ck.userData.leds,low,1)):dashScreen(ck.userData.lcd):null;
  if(zip)ck.getObjectByName('Steering_Wheel_LOD0').traverse(o=>{if(o.isMesh)o.material.uniforms.grip.value=1});
  // his Alfano: laps done, and the engine speed for this gearing (6,400 at the end of the longest straight)
  const LP=[];let wasV=true,wasL=null;const zipDash=()=>{const s=dash();if(s.last!==wasL){if(s.last!=null)LP.push({n:LP.length+1,t:s.last,ok:wasV});wasL=s.last}wasV=s.valid;return{...s,laps:LP,rpm:revs(s.U/.878*60*3.78,s.thr,s.wait)}};
  const plane={rf:u(null),px:u(new THREE.Vector2()),pl:u(new THREE.Vector4()),polish:u(1),rk:u(0)},Hc=film({R,scene,cam,me,P,K,T,opt,snd,tune,calm,low,nz,plane,far:1400,look:zip?{...MD.look,pitch:-.385}:MD.look,mount:zip?{x:.195,y:.625}:{x:.12,y:.660}});
  // a wet road: the scene drawn once more from under it, small, for the reflections. The mirror lies along the road ahead of him, so it follows the hills
  const mir=WET&&land?(()=>{const mc=new THREE.PerspectiveCamera(),RM=new THREE.Matrix4(),nn=new V3(),f=new V3(),cc=new THREE.Color();let rt=null,W=0,H=0,sf=null,ss=0,n=0;mc.matrixAutoUpdate=false;mc.matrixWorldAutoUpdate=false;mc.layers.set(1);Hc.mark=o=>{if(o.layers.mask&&!inMe(o)&&(o.isMesh||o.isPoints)&&(o===sk||o.userData.keep||kindOf(o.name||o.parent?.name||'')<0)&&!/feet|shadow|raincone/.test(o.name)&&!(SCW&&unseen.test((o.name||o.parent?.name||'').replace(/[_0-9]+/g,''))))o.layers.enable(1)};
    // South Coast: what would never be made out in the water is left out of it, and after dark the black planting and the people too
    const unseen=mood==='blue'?/^veg|^propsc(litter|picnic|car|fan|barrel|man|mark|cone)/:/^propsc(litter|picnic|car|fan|barrel|mark|cone)/;
    return()=>{if(Hc.noMirror){G.rfK.value=0;return}const[w,h]=Hc.wh(),k=low?.34:window.RAW_PC?.8:.5,a=Math.max(2,Math.round(w*k)),b=Math.max(2,Math.round(h*k));if(a!==W||b!==H){W=a;H=b;rt?.dispose();rt=new THREE.WebGLRenderTarget(a,b,{type:THREE.HalfFloatType,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,samples:low?0:2});G.rfl.value=rt.texture}
      // on a phone at South Coast it is drawn every other frame: the water looks it up with the matrix it was drawn with, so it stays where it was put
      if(SCW&&low&&G.rfK.value&&!Hc.cut&&(++n&1))return;
      const m=me.position,q=me.rotation.y,fx=Math.cos(q),fz=-Math.sin(q),gz=(x,z)=>land.gz(x,-z),y0=gz(m.x,m.z),s1=(gz(m.x+fx*16,m.z+fz*16)-y0)/16,s2=(gz(m.x-fz*3,m.z+fx*3)-gz(m.x+fz*3,m.z-fx*3))/6,kk=sf===null||Hc.cut?1:Math.min(1,Hc.ldt*5);sf=(sf??0)+(s1-(sf??0))*kk;ss+=(s2-ss)*kk;
      nn.set(-sf*fx+ss*fz,1,-sf*fz-ss*fx).normalize();const d=nn.x*m.x+nn.y*(y0+.02)+nn.z*m.z;RM.set(1-2*nn.x*nn.x,-2*nn.x*nn.y,-2*nn.x*nn.z,2*d*nn.x,-2*nn.x*nn.y,1-2*nn.y*nn.y,-2*nn.y*nn.z,2*d*nn.y,-2*nn.x*nn.z,-2*nn.y*nn.z,1-2*nn.z*nn.z,2*d*nn.z,0,0,0,1);
      cam.updateMatrixWorld();mc.projectionMatrix.copy(cam.projectionMatrix);mc.projectionMatrixInverse.copy(cam.projectionMatrixInverse);mc.matrixWorld.multiplyMatrices(RM,cam.matrixWorld);mc.matrixWorldInverse.copy(mc.matrixWorld).invert();mc.near=cam.near;mc.far=cam.far;G.rfV.value.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);G.rfK.value=1;
      const bg=scene.background,ac=R.autoClear,t=R.getRenderTarget();scene.background=null;R.getClearColor(cc);const ca=R.getClearAlpha();R.setClearColor(0x6a7078,1);R.autoClear=true;const mb=Hc.bias?.value;if(Hc.bias)Hc.bias.value=.5;R.setRenderTarget(rt);R.clear();R.render(scene,mc);R.setRenderTarget(t);if(Hc.bias)Hc.bias.value=mb;R.autoClear=ac;R.setClearColor(cc,ca);scene.background=bg}})():null;if(mir){scene.traverse(Hc.mark);Hc.rain=rain({nz,low,gz:land.gz,me,K,LN:Hc.LN,LENSG});
    // after dark a drop is only as bright as the lamps make it
    if(mood==='blue')for(const o of Hc.rain.scene.children){const m=o.material,was=m.vertexShader,at=o===Hc.rain.scene.children[0]?'p':'pa';m.uniforms.lm=G.lm;m.uniforms.la=G.la;m.uniforms.ink?.value.set(.34,.37,.44);
      m.vertexShader=was.replace('void main(){','uniform vec3 lm[4];uniform vec4 la[4];\nvoid main(){').replace(/\}$/,`float g=0.;for(int i=0;i<4;i++){vec3 e=lm[i]-${at};float d2=dot(e,e),c=max(dot(e,la[i].xyz)*-inversesqrt(d2),0.);g+=la[i].w*(.15+.85*c*c)/d2;}a*=clamp(.22+g*55.,0.,1.5);${/varying vec3 q,cl;/.test(was)?'cl*='+(m.uniforms.ink?'.80':'.30')+'*clamp(.35+g*30.,0.,1.3);':''}}`)}}
  let sp=0;Hc.light=()=>{G.tm.value=G.uRn.value=performance.now()/1000%600;const m=me.position,h=me.rotation.y;G.kp.value.copy(m);G.kt.value.set(m.x,m.z,Math.cos(h),-Math.sin(h));for(const o of keep)o.visible=false;if(LAMPS){const n=LAMPS.map(l=>[(l[0]-m.x)**2+(l[2]-m.z)**2,l]).sort((a,b)=>a[0]-b[0]);for(let i=0;i<4;i++){const l=n[i][1],k=n[4][0]-n[i][0];G.lm.value[i].set(l[0],l[1],l[2]);G.la.value[i].set(l[3],l[4],l[5],Math.min(1,k/90))}
    // the lamps that lie in the road from where the lens is: nearest first, those ahead of the kart before those behind it. They come and go by degrees
    const cx=cam.position.x,cz=cam.position.z,fx=Math.cos(h),fz=-Math.sin(h),q=LAMPS.map(l=>{const x=l[0]-cx,z=l[2]-cz,D=Math.hypot(x,z)+.01,c=(x*fx+z*fz)/D;return[(1.15+c)/(D*D*(.25+D*.012)+40),l]}).sort((a,b)=>b[0]-a[0]);for(let i=0;i<8;i++){const l=q[i][1];G.gp.value[i].set(l[0],l[1],l[2],clamp_((q[i][0]-q[8][0])/(q[i][0]*.35),0,1));G.gx_.value[i].set(l[3],l[4],l[5])}G.uPol.value=Hc.DIAL.polish[1]/.829;G.uRlf.value=Hc.DIAL.relief[1];Hc.bias=G.uMb}extra?.step?.(cam);if(++sp%40===1){all();if(mir)scene.traverse(Hc.mark)}mir?.();const turn=zip?1.35*Math.tanh(K.steer*2.3/1.35):clamp_(K.steer*3.1,-1.9,1.9);ck.userData.pose(turn,K.steer,Hc.S.run?Math.hypot(K.vx,K.vy)*Hc.ldt/.127:0);if(ds&&dash)zip?ds.draw(zipDash(),performance.now()):ds.draw(dash())};
  // after dark: every lamp, on the circuit and off it, does to the lens what the films show (flare.js, farlights.js)
  if(LAMPS){const cl=[[1,.97,.88],[.84,1,.95],[.95,1,.92],[1,.93,.80]],L=[...LAMPS.map((l,i)=>({p:[l[0]+l[3]*.12,l[1]+l[4]*.12,l[2]+l[5]*.12],d:l.slice(3,6),c:cl[(i*7+3)%4],k:1})),...farLights(land?.gz).map(l=>({p:l.slice(0,3),d:null,c:l[3],k:l[4]}))];scene.add(points(L));Hc.flares=flares({LIGHTS:L,LN:Hc.LN,LENSG,nz,low})}
  const clamp_=(x,a,b)=>x<a?a:x>b?b:x;Hc.shots=shots({T,gz:land?.gz,me,K});let out=null;Hc.show=async on=>{if(on&&!out)out=await outside({kart:kart==='race'?'race':kart,me,mat:mats,low,suit:true});if(out)out.visible=on;ck.visible=!on;Hc.out=out};
  {const p=ck.userData.pose;ck.userData.pose=(a,b,c)=>{ck.userData.am=Hc.S.run?Hc.am||0:0;ck.userData.at=Hc.at||0;p(a,b,c);if(out?.visible)out.userData.pose(a,b,c,clamp_(K.steer*.8,-.35,.35))}}
  Hc.G=G;Hc.world=THIS;Hc.ck=ck;Hc.mats=cache;return Hc}
