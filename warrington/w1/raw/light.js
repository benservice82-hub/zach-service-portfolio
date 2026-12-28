// the light out of doors. grey: Clay Pigeon under one lid of cloud. blue: South Coast ten minutes after sunset, under its floodlights
import {air,SCW} from './conditions.js';
const HEAD=`
uniform sampler2D nz;uniform vec3 kp;uniform vec4 kt,kb,kw;uniform float uPass;
#define PI 3.14159265
vec3 lin(vec3 c){return c*c*(c*.305+.682)+c*.0125;}
float hash1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float fres(float nv,float f0,float ro){return f0+(max(1.-ro,f0)-f0)*pow(1.-clamp(nv,0.,1.),5.);}
// the kart hides part of the sky from the ground under and beside it
float under(vec3 P){vec2 d=P.xz-kt.xy;if(abs(P.y-kp.y)>.6||dot(d,d)>9.)return 1.;vec2 q=vec2(d.x*kt.z+d.y*kt.w,-d.x*kt.w+d.y*kt.z);vec2 b=abs(q-vec2(kb.x,0.))-kb.yz;float s=length(max(b,0.))+min(max(b.x,b.y),0.);float a=mix(.20,1.,smoothstep(-.24,.03,s))*(1.-.44*(1.-max(s,0.)/sqrt(s*s+.045)));   // a low thing under a whole sky darkens only the first hand's breadth beside it
for(int i=0;i<2;i++){vec2 w=abs(vec2(q.x,abs(q.y))-(i<1?kw.xy:kw.zw))-vec2(.05,.055);a*=mix(.16,1.,smoothstep(0.,.15,length(max(w,0.))));}return a;}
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
// deep blue overhead. Just after sunset (Ben, 27 December: "slight orange hue fading to dark blue in the sky, set just after sunset"): where the sun went the sky is still burnt out low down, a little orange on the horizon, then pale, then blue
const vec3 SUNW=vec3(-.985,0.,.17);
vec3 dome(vec2 az,float y){float s=dot(az,SUNW.xz),a=smoothstep(-.30,1.,s),b=a*sqrt(a),e=a*a*a;vec3 c=mix(vec3(.0205,.038,.112),vec3(.0066,.0142,.0560),smoothstep(0.,.50,y))*(1.+.35*s);c+=vec3(.170,.300,.600)*(.05+.95*b)*exp(-y*4.6);c+=vec3(.62,.47,.36)*e*exp(-y*9.5);c+=vec3(.80,.235,.030)*(.02+.98*e*a)*exp(-y*14.);c.b*=1.-.50*e*exp(-y*10.);return c;}
// the thin damp air round the nearest lamps: what of each one's beam lies along the line of sight, a small glow and a faint cone below it
vec3 veil(vec3 V,float d){float g=0.;for(int i=0;i<4;i++){vec3 q=lm[i]-cameraPosition;float t=clamp(-dot(q,V),0.,d);q+=V*t;float h=dot(q,q)+.5,r=sqrt(h),c=max(dot(q/r,la[i].xyz),0.);g+=la[i].w*(.10*c*c*c+.012/h)/r;}return vec3(1.,.965,.90)*min(g,.6)*.24;}
vec3 sky(vec3 d,float blur){float y=max(d.y,0.);vec2 az=normalize(d.xz+1e-5),q=d.xz/(y+.13);vec3 c=dome(az,y);
// thin cloud in long low bars, dark against the light, and lit from below near where the sun went
float w=texture2D(nz,q*.031+.71,blur).b-.5,m=texture2D(nz,mat2(.17,.985,-.985,.17)*q*vec2(.115,.030)+w*.10+.13,blur).b*.58+texture2D(nz,mat2(.17,.985,-.985,.17)*q*vec2(.30,.075)+.4,blur).b*.42,k=smoothstep(.47,.68,m)*smoothstep(.02,.10,y),g=max(dot(az,SUNW.xz),0.);c=mix(c,c*.44+vec3(.006,.0075,.0150)+vec3(.115,.036,.020)*g*g*g*exp(-y*8.),k*.82);return blur<.1?c+veil(-d,60.):c;}

#define POOL .5
const vec3 LC=vec3(.97,1.0,.93);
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
float p=min(1.05,pow(max(F.w*POOL,.0001),1.45)*1.02);return LC*p*max(max(dot(n,a),0.)+.20*max(F.w-f,0.)+.045*F.w,0.);}   // POOL: how quickly the light falls away between one lamp and the next

vec3 irr(vec3 P,vec3 n){float u=.5+.5*n.y;return mix(vec3(.0055,.0070,.0100),vec3(.0150,.0250,.0540),u)+lamps(P,n);}
vec3 haze(vec3 c,vec3 V,float d){float k=1.-exp(-max(d-20.,0.)/430.);vec2 az=normalize(-V.xz+1e-5);return mix(c,min(dome(az,.035)*.62,vec3(.42,.36,.36)),k)+veil(V,d);}
vec3 gleam(vec3 P,vec3 n,vec3 V,float ro,vec3 f){vec3 o=vec3(0.);float a=max(ro*ro,.03),a2=a*a;for(int i=0;i<4;i++){vec3 l;float g=give(i,P,l);vec3 h=normalize(V+l);float nh=max(dot(n,h),0.),nl=max(dot(n,l),0.),nv=max(dot(n,V),.03),d=nh*nh*(a2-1.)+1.;o+=LC*min(g*a2/(d*d)*nl/(4.*mix(nl*nv,.5*(nl+nv),.5)+.05)*.32,9.)*(f+(1.-f)*pow(1.-max(dot(h,V),0.),5.));}return o;}
// the floodlights lying in the road: every lamp that matters from here, not only the ones overhead. Broad and low towards the horizon, broken up by the stones, never a mirror: the ground is dry
vec3 shine(vec3 P,vec3 n,vec3 g,vec3 V,float ro,float f0){vec3 o=vec3(0.);float a=max(ro*ro,.045),a2=a*a,nv=max(dot(g,V),.02);for(int i=0;i<8;i++){float w=gp[i].w;if(w<=0.)continue;vec3 e=gp[i].xyz-P;float d2=max(dot(e,e),6.);vec3 l=e/sqrt(d2);float nl=dot(g,l);if(nl<=.01)continue;float c=max(-dot(l,gx_[i]),0.),I=70.*(.10+.90*c*c)/d2*w;vec3 h=normalize(V+l);float nh=max(dot(n,h),0.),q=nh*nh*(a2-1.)+1.,D=a2/(3.1416*q*q),k=a*.5,G=1./((nl*(1.-k)+k)*(nv*(1.-k)+k)*4.),F=f0+(1.-f0)*pow(1.-max(dot(h,V),0.),5.);o+=LC*min(I*D*G*F*nl,2.6);}return o*uPol*3.6;}
#define SHINE 1
const vec3 GND=vec3(.020,.020,.021);
`;
// South Coast by day: a flat winter overcast, as in the two films of the place. Brighter overhead than at the edges, a little blue in the shade
const DAY=GREY.replace(/vec3 sky\(vec3 d,float blur\)\{[^\n]*\n/,`const vec3 MIST=vec3(.400,.412,.446);
vec3 sky(vec3 d,float blur){float y=max(d.y,0.);vec2 q=d.xz/(y+.20)*vec2(.75,1.45);
// a heavy winter lid: greyer and a shade violet overhead, long soft rolls of darker cloud torn by smaller ones, thinner and brighter here and there low down
float w=texture2D(nz,q*.050+.71,blur).b-.5;float a=texture2D(nz,q*.085+w*.13+.13,blur).b,b=texture2D(nz,q*.23+w*.20+.40,blur).b,e=texture2D(nz,q*.61+.57,blur).b;
float m=a*.56+b*.30+e*.14,low=1.-smoothstep(.02,.34,y);vec3 c=mix(vec3(.405,.410,.440),vec3(.262,.265,.298),smoothstep(.03,.50,y));
c*=1.+(smoothstep(.36,.66,m)-.5)*.50;c*=1.+.34*low*smoothstep(.50,.72,b*.55+a*.45);return mix(c,MIST,1.-smoothstep(.015,.24,y));}
`)
// cold, still, humid air: nothing within a dozen metres, soft by sixty, the far woods all but gone. Thicker lying on the ground, and patchy, and the colour goes out of things with distance
.replace(/vec3 haze\(vec3 c,vec3 V,float d\)\{[^\n]*\n/,`vec3 haze(vec3 c,vec3 V,float d){if(d<12.)return c;vec3 P=cameraPosition-V*d;float h=max(P.y-kp.y,0.),n=texture2D(nz,P.xz*.0045+.31).b;
float t=(d-12.)/125.*(.55+.70*exp(-h/6.))*(.45+1.1*smoothstep(.25,.75,n)),k=1.-exp(-t*sqrt(sqrt(t)));c=mix(c,vec3(dot(c,vec3(.25,.60,.15)))*vec3(.95,1.,1.08),.45*smoothstep(12.,70.,d));return mix(c,MIST,k);}
`)
// and no hard dark anywhere under such a sky: what the kart and the barriers keep off the ground is softened
.replace('a*=mix(.16,1.,smoothstep(0.,.15,length(max(w,0.))));}return a;}','a*=mix(.16,1.,smoothstep(0.,.15,length(max(w,0.))));}return mix(a,1.,.28);}').replace('texture2D(aot,u).r;}','texture2D(aot,u).r*.75+.25;}');
// Clay Pigeon as Ben's own films of it show it most often: broken cumulus, blue between, the sun in and out. The sky is a picture grown by assets/sky/sky.c (a real layer of cloud, marched through and lit), and the light has a side to it
const CLAY=GREY.replace(/vec3 sky\(vec3 d,float blur\)\{[^\n]*\n/,`uniform sampler2D skt;
vec3 sky(vec3 d,float blur){float a=atan(d.x,d.z)*.15915494,b=fract(a),w=fwidth(a),q=fwidth(b);vec3 c=texture2D(skt,vec2(w<q-.0005?a:b,pow(asin(clamp(d.y,0.,1.))*.63661977,.58823529)),blur).rgb;c=c*c*1.5*vec3(.975,1.005,.975);float bl=smoothstep(.02,.16,(c.b-c.r)/max(c.b,.01));c*=mix(mix(vec3(.72,.80,.92),vec3(1.),max(smoothstep(.40,.95,c.g),bl)),vec3(.50,.55,1.06),bl);return c;}
`).replace('(1.+.10*dot(n,vec3(.55,.2,.6)))','(.86+vec3(.50,.46,.38)*max(dot(n,vec3(.449,.697,.562)),0.))').replace('vec3(.80,.82,.845)','vec3(.44,.62,.90)').replace('/1900.','/1300.').replace('max(dot(n,vec3(.449,.697,.562)),0.))','max(dot(n,vec3(.449,.697,.562)),0.))+vec3(.27,.28,.29)*(1.-n.y*n.y)').replace('vec3(.78,.80,.83)','vec3(.835,.815,.795)')
  // and so the kart throws a shadow to one side, softer the higher the thing that throws it
  .replace('for(int i=0;i<2;i++){vec2 w=abs(vec2(q.x','{float z=1.;for(int i=0;i<4;i++){float h=i<1?.16:i<2?.34:i<3?.62:.92;vec2 e=P.xz+vec2(.644,.806)*h-kt.xy,k=vec2(e.x*kt.z+e.y*kt.w,-e.x*kt.w+e.y*kt.z);vec3 o=i<1?vec3(.33,.90,.62):i<2?vec3(.70,.24,.17):i<3?vec3(-.18,.17,.20):vec3(-.22,.06,.06);vec2 u=abs(k-vec2(o.x,0.))-o.yz;float r=length(max(u,0.))+min(max(u.x,u.y),0.);z=min(z,smoothstep(i<3?-.05:.05,i<1?.07:i<3?.10:.17,r));}a*=mix(.56,1.,z);}for(int i=0;i<2;i++){vec2 w=abs(vec2(q.x');
// South Coast in the rain. By day: a darker lid, less light off it, the mist closer
const DAY_WET=DAY.replace('MIST=vec3(.400,.412,.446)','MIST=vec3(.372,.392,.428)').replace('mix(vec3(.405,.410,.440),vec3(.262,.265,.298)','mix(vec3(.385,.398,.438),vec3(.205,.220,.262)')
  .replace('vec3(.78,.80,.83)','vec3(.55,.575,.62)').replace('(d-12.)/125.','(d-12.)/108.');
// After dark: more in the air, so the lamps stand in cones with the rain falling through them, and in the road every lamp drawn out long towards him
const BLUE_WET=BLUE.replace('// deep blue overhead','uniform float uRn;\n// deep blue overhead')
  .replace('vec3 veil(vec3 V,float d){float g=0.;',`float drops(vec3 V){vec2 q=vec2(atan(V.z,V.x)*190.,V.y*-17.);q.x+=q.y*.22;float i=floor(q.x),h=hash1(vec2(i,3.)),y=q.y+uRn*(30.+12.*h)+h*91.,f=fract(y);return step(.80,hash1(vec2(i,floor(y))))*smoothstep(0.,.35,f)*smoothstep(1.,.55,f)*smoothstep(.5,.15,abs(fract(q.x)-.5));}
vec3 veil(vec3 V,float d){float g=0.;`)
  .replace('g+=la[i].w*(.10*c*c*c+.012/h)/r;','g+=la[i].w*(.34*c*c+.030/h)/r;').replace('return vec3(1.,.965,.90)*min(g,.6)*.24;','return vec3(1.,.965,.90)*min(g,.6)*.30*(.85+1.9*drops(V));')
  .replace('(d-20.,0.)/430.','(d-12.,0.)/270.')
  .replace('#define SHINE 1',`#define SHINE 1
// a lamp in wet tarmac: narrow from side to side, very long up and down, broken by the stones
vec3 streak(vec3 P,vec3 n,vec3 g,vec3 V,float ro){vec3 o=vec3(0.),r=reflect(-V,n);vec2 a=normalize(r.xz+1e-5);float w=.009+ro*.085,h=.075+ro*1.0,F=.025+.975*pow(1.-clamp(dot(g,V),0.,1.),4.);
for(int i=0;i<8;i++){float m=gp[i].w;if(m<=0.)continue;vec3 l=normalize(gp[i].xyz-P);vec2 b=normalize(l.xz+1e-5);if(dot(a,b)<=0.)continue;float x=(a.x*b.y-a.y*b.x)/w,y=(r.y-l.y)/h;if(abs(x)>2.6||abs(y)>2.6)continue;float c=max(-dot(l,gx_[i]),0.);o+=LC*exp(-x*x-y*y)*(.30+.70*c*c)*m;}return o*F*11.*clamp(.13/(ro+.03),.18,1.);}`);
export const MOOD={
  grey:{glsl:air(HEAD,CLAY),look:{key:.35,sat:1.12,lift:.55,shutter:.0100,ev:.45,}},
  day:{glsl:SCW?DAY_WET:DAY,look:{key:.35,sat:1.06,lift:.55,shutter:.0088,pitch:-.475,ev:.10}},
  blue:{glsl:SCW?BLUE_WET:BLUE,look:{night:1,ev:-.40,pitch:-.475}}};
