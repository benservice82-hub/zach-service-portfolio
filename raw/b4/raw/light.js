// the light out of doors. grey: Clay Pigeon under one lid of cloud. blue: South Coast ten minutes after sunset, under its floodlights
const HEAD=`
uniform sampler2D nz;uniform vec3 kp;uniform vec4 kt;uniform float uPass;
#define PI 3.14159265
vec3 lin(vec3 c){return c*c*(c*.305+.682)+c*.0125;}
float hash1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float fres(float nv,float f0,float ro){return f0+(max(1.-ro,f0)-f0)*pow(1.-clamp(nv,0.,1.),5.);}
// the kart hides part of the sky from the ground under and beside it
float under(vec3 P){vec2 d=P.xz-kt.xy;if(abs(P.y-kp.y)>.6||dot(d,d)>12.)return 1.;vec2 q=vec2(d.x*kt.z+d.y*kt.w,-d.x*kt.w+d.y*kt.z);vec2 b=abs(q)-vec2(.80,.40);float s=length(max(b,0.))+min(max(b.x,b.y),0.);float a=mix(.20,1.,smoothstep(-.20,.10,s))*mix(.66,1.,smoothstep(0.,.85,s));for(int i=0;i<4;i++){vec2 w=abs(q-vec2(i<2?.53:-.50,(i==0||i==2)?.50:-.50))-vec2(.04,.05);a*=mix(.35,1.,smoothstep(0.,.13,length(max(w,0.))));}return a;}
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
uniform sampler2D fld;uniform vec4 fb;uniform float fE;uniform vec3 lm[4];uniform vec4 la[4];
// deep blue overhead, paler low down, a last trace of rose where the sun went, thin cloud
vec3 sky(vec3 d,float blur){float y=max(d.y,0.);vec2 q=d.xz/(y+.30);float a=texture2D(nz,q*.026+.13,blur).b*.6+texture2D(nz,q*.07+.4,blur).b*.4;float k=smoothstep(.40,.66,a);vec3 c=mix(vec3(.070,.120,.230),vec3(.016,.036,.105),smoothstep(0.,.75,y));float w=max(dot(normalize(vec3(d.x,0.,d.z)+1e-5),normalize(vec3(-.8,0.,.45))),0.);c+=vec3(.150,.070,.045)*pow(w,3.)*exp(-y*7.);c+=vec3(.05,.045,.05)*exp(-y*12.);return mix(c,c*.72+vec3(.018,.021,.032),k*.75);}
const vec3 LC=vec3(1.0,.93,.80);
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
return LC*max(max(dot(n,a),0.)+.20*max(F.w-f,0.)+.045*F.w,0.);}
vec3 irr(vec3 P,vec3 n){float u=.5+.5*n.y;return mix(vec3(.012,.015,.020),vec3(.060,.092,.165),u)+lamps(P,n);}
vec3 haze(vec3 c,vec3 V,float d){float k=1.-exp(-max(d-25.,0.)/950.);return mix(c,vec3(.045,.066,.115),k);}
vec3 gleam(vec3 P,vec3 n,vec3 V,float ro,vec3 f){vec3 o=vec3(0.);float a=max(ro*ro,.03),a2=a*a;for(int i=0;i<4;i++){vec3 l;float g=give(i,P,l);vec3 h=normalize(V+l);float nh=max(dot(n,h),0.),nl=max(dot(n,l),0.),nv=max(dot(n,V),.03),d=nh*nh*(a2-1.)+1.;o+=LC*min(g*a2/(d*d)*nl/(4.*mix(nl*nv,.5*(nl+nv),.5)+.05)*.32,9.)*(f+(1.-f)*pow(1.-max(dot(h,V),0.),5.));}return o;}
const vec3 GND=vec3(.020,.020,.021);
`;
export const MOOD={
  grey:{glsl:GREY,look:{key:.35,sat:1.12,lift:.55,shutter:.0120}},
  blue:{glsl:BLUE,look:{night:1,key:.112,sat:.98,lift:.9,shutter:.0150}}};
