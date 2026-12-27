// the light out of doors. grey: Clay Pigeon under one lid of cloud. blue: South Coast ten minutes after sunset, under its floodlights
const HEAD=`
uniform sampler2D nz;uniform vec3 kp;uniform vec4 kt,kb,kw;uniform float uPass;
#define PI 3.14159265
vec3 lin(vec3 c){return c*c*(c*.305+.682)+c*.0125;}
float hash1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float fres(float nv,float f0,float ro){return f0+(max(1.-ro,f0)-f0)*pow(1.-clamp(nv,0.,1.),5.);}
// the kart hides part of the sky from the ground under and beside it
float under(vec3 P){vec2 d=P.xz-kt.xy;if(abs(P.y-kp.y)>.6||dot(d,d)>9.)return 1.;vec2 q=vec2(d.x*kt.z+d.y*kt.w,-d.x*kt.w+d.y*kt.z);vec2 b=abs(q-vec2(kb.x,0.))-kb.yz;float s=length(max(b,0.))+min(max(b.x,b.y),0.);float a=mix(.20,1.,smoothstep(-.24,.09,s))*mix(.62,1.,smoothstep(0.,.85,s));for(int i=0;i<2;i++){vec2 w=abs(vec2(q.x,abs(q.y))-(i<1?kw.xy:kw.zw))-vec2(.05,.055);a*=mix(.16,1.,smoothstep(0.,.15,length(max(w,0.))));}return a;}
`;
const GREY=HEAD+`
uniform sampler2D aot;uniform vec4 aox;
float aoAt(vec2 p){vec2 u=(p-aox.xy)*aox.zw;return any(lessThan(u,vec2(.002)))||any(greaterThan(u,vec2(.998)))?1.:texture2D(aot,u).r;}
// one even lid of cloud, a little lighter where the sun would be, with soft darker bellies
vec3 sky(vec3 d,float blur){float y=max(d.y,0.);vec2 q=d.xz/(y+.22);float a=texture2D(nz,q*.021+.13,blur).b*.55+texture2D(nz,q*.053+.4,blur).b*.30+texture2D(nz,q*.14,blur).b*.15;float k=smoothstep(.34,.66,a);vec3 c=mix(vec3(.60,.635,.68),vec3(.93,.94,.95),k);c*=1.+.22*pow(max(dot(d,normalize(vec3(.4,.62,.5))),0.),4.);return mix(c,vec3(.86,.875,.89),smoothstep(.20,.0,y)*.85);}
vec3 irr(vec3 P,vec3 n){float u=.5+.5*n.y;return mix(vec3(.125,.13,.10),vec3(.78,.80,.83),smoothstep(0.,1.,u))*(1.+.10*dot(n,vec3(.55,.2,.6)));}
vec3 haze(vec3 c,vec3 V,float d){float k=1.-exp(-max(d-30.,0.)/1900.);return mix(c,vec3(.80,.82,.845),k);}
vec3 gleam(vec3 P,vec3 n,vec3 V,float ro,vec3 f){return vec3(0.);}
#define AOT 1
const vec3 GND=vec3(.115,.12,.095);
`;
const BLUE=HEAD+`
uniform sampler2D fld;uniform vec4 fb;uniform float fE;uniform vec3 lm[4];uniform vec4 la[4];uniform vec4 gp[8];uniform vec3 gx_[8];uniform float uPol,uRlf,uMb;
// deep blue overhead, paler low down, a last trace of rose where the sun went, thin cloud
vec3 sky(vec3 d,float blur){float y=max(d.y,0.);vec2 q=d.xz/(y+.30);float a=texture2D(nz,q*.026+.13,blur).b*.6+texture2D(nz,q*.07+.4,blur).b*.4;float k=smoothstep(.40,.66,a);float s=dot(normalize(vec3(d.x,0.,d.z)+1e-5),normalize(vec3(-.8,0.,.45))),w=max(s,0.);vec3 c=mix(vec3(.034,.082,.215)*(1.05+.75*s),vec3(.0065,.0165,.064)*(1.1+.35*s),smoothstep(0.,.46,y));c+=vec3(.045,.115,.270)*(.35+.65*w)*exp(-y*7.5);c+=vec3(.20,.085,.050)*pow(w,4.)*exp(-y*13.);return mix(c,c*.42+vec3(.008,.010,.018),k*.80);}   // from a night onboard of the place: near black overhead, the glow low down and to one side, broken dark cloud across it

#define POOL .5
const vec3 LC=vec3(1.0,.965,.90);
vec4 field(vec3 P){vec2 u=(P.xz-fb.xy)*fb.zw;vec2 e=smoothstep(vec2(0.),vec2(.03),u)*smoothstep(vec2(1.),vec2(.97),u);vec4 t=texture2D(fld,clamp(u,.002,.998));t.xyz=(t.xyz*255.-128.)/127.;return vec4(sign(t.xyz)*t.xyz*t.xyz,t.a*t.a)*fE*e.x*e.y;}
float give(int i,vec3 P,out vec3 l){vec3 e=lm[i]-P;float d2=max(dot(e,e),1.);l=e/sqrt(d2);return 70.*(.05+.95*pow(max(-dot(l,la[i].xyz),0.),3.0))/d2*la[i].w;}
float box1(vec3 o,vec3 r,vec3 c,vec3 h){vec3 m=1./r,n=m*(o-c),k=abs(m)*h,a=-n-k,b=-n+k;float t=max(max(a.x,a.y),a.z),f=min(min(b.x,b.y),b.z);return (t<f&&f>0.)?1.:0.;}
vec3 toK(vec3 v){return vec3(v.x*kt.z+v.z*kt.w,v.y,-v.x*kt.w+v.z*kt.z);}
// what the kart and driver keep off the ground, lamp by lamp: several shadows, turning as he passes under each one
float stands(vec3 P,vec3 l){vec3 o=toK(P-kp),r=toK(l)+vec3(1e-4);float s=box1(o,r,vec3(.10,.13,0.),vec3(.78,.07,.34));s=max(s,box1(o,r,vec3(-.38,.52,0.),vec3(.16,.34,.20)));s=max(s,box1(o,r,vec3(-.34,.98,0.),vec3(.13,.14,.12)));s=max(s,box1(o,r,vec3(-.02,.38,0.),vec3(.34,.10,.24)));s=max(s,box1(o,r,vec3(.52,.13,0.),vec3(.13,.13,.60)));s=max(s,box1(o,r,vec3(-.50,.14,0.),vec3(.14,.14,.66)));return s;}
vec3 lamps(vec3 P,vec3 n){vec4 F=field(P);vec3 a=F.xyz;float f=length(a);
#ifdef KSH
vec3 dk=P-kp;if(dot(dk,dk)<60.&&dk.y<.4){for(int i=0;i<4;i++){vec3 l;float g=give(i,P,l);if(g<.02)continue;float s=0.;for(int j=0;j<3;j++){float h=hash1(gl_FragCoord.xy+float(j)*37.+float(i)*11.);vec3 jt=vec3(h-.5,0.,fract(h*7.3)-.5)*.055;s+=stands(P+vec3(0.,.004,0.),normalize(l+jt));}a-=l*g*s*.3333*.94;F.w-=g*s*.3;}}
#endif
float p=min(1.2,pow(max(F.w*POOL,.0001),1.0)*1.45);return LC*p*max(max(dot(n,a),0.)+.20*max(F.w-f,0.)+.045*F.w,0.);}   // POOL: how quickly the light falls away between one lamp and the next

vec3 irr(vec3 P,vec3 n){float u=.5+.5*n.y;return mix(vec3(.006,.008,.011),vec3(.017,.030,.066),u)+lamps(P,n);}
vec3 haze(vec3 c,vec3 V,float d){float k=1.-exp(-max(d-25.,0.)/950.);return mix(c,vec3(.026,.052,.125),k);}
vec3 gleam(vec3 P,vec3 n,vec3 V,float ro,vec3 f){vec3 o=vec3(0.);float a=max(ro*ro,.03),a2=a*a;for(int i=0;i<4;i++){vec3 l;float g=give(i,P,l);vec3 h=normalize(V+l);float nh=max(dot(n,h),0.),nl=max(dot(n,l),0.),nv=max(dot(n,V),.03),d=nh*nh*(a2-1.)+1.;o+=LC*min(g*a2/(d*d)*nl/(4.*mix(nl*nv,.5*(nl+nv),.5)+.05)*.32,9.)*(f+(1.-f)*pow(1.-max(dot(h,V),0.),5.));}return o;}
// the floodlights lying in the road: every lamp that matters from here, not only the ones overhead. Broad and low towards the horizon, broken up by the stones, never a mirror: the ground is dry
vec3 shine(vec3 P,vec3 n,vec3 g,vec3 V,float ro,float f0){vec3 o=vec3(0.);float a=max(ro*ro,.045),a2=a*a,nv=max(dot(g,V),.02);for(int i=0;i<8;i++){float w=gp[i].w;if(w<=0.)continue;vec3 e=gp[i].xyz-P;float d2=max(dot(e,e),6.);vec3 l=e/sqrt(d2);float nl=dot(g,l);if(nl<=.01)continue;float c=max(-dot(l,gx_[i]),0.),I=70.*(.10+.90*c*c)/d2*w;vec3 h=normalize(V+l);float nh=max(dot(n,h),0.),q=nh*nh*(a2-1.)+1.,D=a2/(3.1416*q*q),k=a*.5,G=1./((nl*(1.-k)+k)*(nv*(1.-k)+k)*4.),F=f0+(1.-f0)*pow(1.-max(dot(h,V),0.),5.);o+=LC*min(I*D*G*F*nl,2.6);}return o*uPol*2.1;}
#define SHINE 1
const vec3 GND=vec3(.020,.020,.021);
`;
// South Coast by day: a flat winter overcast, as in the two films of the place. Brighter overhead than at the edges, a little blue in the shade
const DAY=GREY.replace('vec2 q=d.xz/(y+.22);','vec2 q=d.xz/(y+.16)*vec2(.62,1.25);').replace('mix(vec3(.60,.635,.68),vec3(.93,.94,.95),k)','mix(vec3(.385,.402,.440),vec3(.690,.700,.725),k)').replace('mix(c,vec3(.86,.875,.89),smoothstep(.20,.0,y)*.85)','mix(c,vec3(.600,.612,.640),smoothstep(.16,.0,y)*.75)');   // the films' sky: greyer than Clay Pigeon's white lid, in long soft bands
// Clay Pigeon as Ben's own films of it show it most often: broken cumulus, blue between, the sun in and out. The sky is a picture grown by assets/sky/sky.c (a real layer of cloud, marched through and lit), and the light has a side to it
const CLAY=GREY.replace(/vec3 sky\(vec3 d,float blur\)\{[^\n]*\n/,`uniform sampler2D skt;
vec3 sky(vec3 d,float blur){float a=atan(d.x,d.z)*.15915494,b=fract(a),w=fwidth(a),q=fwidth(b);vec3 c=texture2D(skt,vec2(w<q-.0005?a:b,pow(asin(clamp(d.y,0.,1.))*.63661977,.58823529)),blur).rgb;return c*c*1.5*vec3(.93,.93,.94);}
`).replace('(1.+.10*dot(n,vec3(.55,.2,.6)))','(.86+vec3(.50,.46,.38)*max(dot(n,vec3(.449,.697,.562)),0.))').replace('vec3(.80,.82,.845)','vec3(.62,.685,.755)')
  // and so the kart throws a shadow to one side, softer the higher the thing that throws it
  .replace('for(int i=0;i<2;i++){vec2 w=abs(vec2(q.x','{float z=1.;for(int i=0;i<4;i++){float h=i<1?.16:i<2?.34:i<3?.62:.92;vec2 e=P.xz+vec2(.644,.806)*h-kt.xy,k=vec2(e.x*kt.z+e.y*kt.w,-e.x*kt.w+e.y*kt.z);vec3 o=i<1?vec3(.33,.90,.62):i<2?vec3(.70,.24,.17):i<3?vec3(-.18,.17,.20):vec3(-.22,.06,.06);vec2 u=abs(k-vec2(o.x,0.))-o.yz;float r=length(max(u,0.))+min(max(u.x,u.y),0.);z=min(z,smoothstep(i<3?-.05:.05,i<1?.07:i<3?.10:.17,r));}a*=mix(.56,1.,z);}for(int i=0;i<2;i++){vec2 w=abs(vec2(q.x');
export const MOOD={
  grey:{glsl:CLAY,look:{key:.35,sat:1.12,lift:.55,shutter:.0100,ev:.45,k:{noise:.22,grain:.34,vig:.52,soft:.55,edgeblur:.6,fringe:.6,smudge:.35,glare:.6,sat:1.30,crush:.7,punch:1.12}}},
  day:{glsl:DAY,look:{key:.35,sat:1.06,lift:.55,shutter:.0088,pitch:-.50,ev:.10,
    // plenty of light: the same camera and the same sliders, but far less grain, cleaner corners and fuller colour
    k:{noise:.22,grain:.34,vig:.52,soft:.55,edgeblur:.6,fringe:.6,smudge:.35,glare:.6,sat:1.34,crush:.7,punch:1.12}}},
  blue:{glsl:BLUE,look:{night:1,ev:.10,pitch:-.50}}};
