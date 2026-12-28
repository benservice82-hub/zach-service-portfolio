// Clay Pigeon in different weather (Ben, 27 December: of six he liked "somewhere between cold and foggy, and overcast", so those two are offered, on:1). Chosen on the track screen, kept on the device.
// air: the shader text every surface out there is lit with. Light is in the same units as light.js: 1 is a white card under a bright sky
const get=(k,d)=>{try{return JSON.parse(localStorage.getItem('raw.clay.'+k)??'null')??d}catch(e){return d}},v3=a=>`vec3(${a.map(x=>Number(x).toFixed(4)).join(',')})`,f1=x=>Number(x).toFixed(4),nrm=a=>{const l=Math.hypot(...a);return a.map(x=>x/l)};
export const CONDS={
  // a raw, still winter morning: no sun, thin mist. The far side of the circuit is there, but only as shapes
  fog:{on:1,name:'Cold and misty',sky:'fog',lo:[.142,.147,.148],hi:[.590,.606,.632],haze:[12,135,[.450,.467,.500]],gnd:[.12,.125,.125],dead:.10,green:[.84,.85,.88]},
  // one lid of cloud from edge to edge, flat light, damp air that greys the distance
  grey:{on:1,name:'Overcast',sky:'lid',lo:[.130,.135,.125],hi:[.655,.670,.700],haze:[14,220,[.418,.434,.466]],gnd:[.11,.115,.105],dead:.07,green:[.87,.89,.90]},
  // a bright summer day as a helmet camera sees it (Ben, 27 December, from a clip): a hazy high sun, a sky near white with thin soft cloud, pale road and grass, soft short shadows. Dry: it drives as the dry does
  bright:{on:1,name:'Bright sun',sky:'bright',S:[.58,.62,.53],sun:[3.40,3.02,2.62],spec:[2.6,2.3,1.95],lo:[.18,.165,.148],hi:[.60,.60,.62],side:[.09,.088,.082],cast:.80,haze:[36,760,[.94,.91,.89]],gnd:[.24,.21,.16],dead:.34,green:[.465,.545,.455],rubber:1},
  // what it has been: sun and big white clouds, green grass (light.js), green grass (light.js)
  sun:{name:'Sun and cloud'},
  // a drought: hard high sun, straw-coloured grass, dust
  dry:{name:'Dry summer',sky:'pic',tint:[1.02,1.0,.97],S:[.449,.697,.562],sun:[1.02,.95,.82],spec:[1.9,1.75,1.5],lo:[.150,.145,.115],hi:[.520,.560,.625],side:[.16,.165,.17],shade:.50,cast:.92,haze:[30,1500,[.62,.70,.82]],gnd:[.17,.145,.10],dead:.93,green:[1.0,.95,.80]},
  // December, half past two: a clear cold sky and the sun fifteen degrees up, long shadows right across the road
  low:{name:'Low winter sun',sky:'clear',S:[-.70,.265,.66],sun:[2.30,1.92,1.40],spec:[2.6,2.2,1.65],lo:[.085,.088,.090],hi:[.250,.315,.430],side:[.05,.06,.075],shade:.40,cast:1,haze:[24,620,[.56,.615,.69]],gnd:[.11,.105,.075],dead:.16,green:[.86,.86,.80]},
  // light rain off a dark sky, water standing in the hollows, drops and dirt on the camera
  wet:{on:1,name:'Wet',sky:'rain',lo:[.095,.100,.102],hi:[.440,.458,.490],haze:[14,180,[.420,.442,.474]],gnd:[.075,.080,.078],dead:.04,green:[.78,.86,.72],wet:1},
};
export const TRACK=get('track','cp'),COND=TRACK==='cp'?(CONDS[get('cond.cp','grey')]?.on?get('cond.cp','grey'):'grey'):null,C=COND?CONDS[COND]:null;
// rain on the place: Clay with its Wet weather, or South Coast with its own Dry or Wet (by day or after dark)
export const SCW=TRACK==='sc'&&get('wet.sc',false)===true,WET=!!C?.wet||SCW;
const SKY={
  // mist overhead as well as round him: the lid only just shows through it, a shade darker above, gone by the horizon (which is the haze's own colour)
  fog:`vec2 q=d.xz/(y+.12)*vec2(.7,1.3);float w=texture2D(nz,q*.050+.71,blur).b-.5,a=texture2D(nz,q*.075+w*.14+.13,blur).b,b=texture2D(nz,q*.21+w*.20+.40,blur).b,m=a*.66+b*.34;
vec3 c=mix(vec3(.405,.424,.458),vec3(.285,.303,.342),smoothstep(.05,.40,y));c*=1.+(smoothstep(.36,.66,m)-.5)*.34;return mix(c,vec3(.450,.467,.500),1.-smoothstep(.02,.20,y));`,
  // one lid from edge to edge, but never a flat one: heavy rolls of darker belly torn into smaller ones, and low down the long bright seams where it is thin
  lid:`vec2 q=d.xz/(y+.11)*vec2(.66,1.25);float w=texture2D(nz,q*.047+.71,blur).b-.5,a=texture2D(nz,q*.078+w*.16+.13,blur).b,b=texture2D(nz,q*.21+w*.24+.40,blur).b,e=texture2D(nz,q*.58+w*.2+.57,blur).b,m=a*.54+b*.31+e*.15;
float k=smoothstep(.37,.64,m);vec3 c=mix(vec3(.190,.208,.252),vec3(.455,.466,.492),k);c*=1.-.16*smoothstep(.10,.45,y);
float s=texture2D(nz,vec2(dot(d.xz,vec2(.83,.55))*.20,y*1.9)+w*.05+.27,blur).b;c+=vec3(.20,.20,.19)*smoothstep(.50,.70,s*.7+b*.3)*smoothstep(.015,.07,y)*(1.-smoothstep(.12,.27,y));
return mix(c,vec3(.418,.434,.466),1.-smoothstep(.0,.085,y));`,
  rain:`vec2 q=d.xz/(y+.17)*vec2(.7,1.1);float a=texture2D(nz,q*.019+.33,blur).b*.46+texture2D(nz,q*.050+.4,blur).b*.32+texture2D(nz,q*.14,blur).b*.22;float k=smoothstep(.34,.68,a);vec3 c=mix(vec3(.185,.205,.240),vec3(.480,.500,.535),k);return mix(c,vec3(.420,.442,.474),smoothstep(.20,.0,y)*.90);`,
  // bright and hazy: white low down and round the sun, a breath of blue between thin soft cloud higher up. No disc to be seen
  bright:`float m=max(dot(d,SD),0.);vec2 q=d.xz/(y+.22)*vec2(.8,1.15);float w=texture2D(nz,q*.045+.31,blur).b-.5,a=texture2D(nz,q*.085+w*.20+.57,blur).b,b=texture2D(nz,q*.23+w*.30+.19,blur).b,e=texture2D(nz,q*.63+w*.25+.83,blur).b,k=smoothstep(.40,.62,a*.52+b*.32+e*.16);
vec3 c=mix(vec3(.90,.96,1.04),vec3(.40,.58,.93),smoothstep(.03,.42,y));c=mix(c,mix(vec3(.82,.86,.94),vec3(1.24,1.24,1.25),smoothstep(.48,.70,b*.6+e*.4)),k*.85*smoothstep(.02,.12,y));c+=vec3(.22,.20,.16)*pow(m,5.);return mix(c,vec3(.98,1.00,1.04),1.-smoothstep(.0,.10,y));`,
  // clear and cold: deep blue overhead, milky low down, brighter towards the sun, combed-out ice cloud
  clear:`float m=max(dot(d,SD),0.),t=pow(1.-y,3.2);vec3 c=mix(vec3(.070,.165,.430),vec3(.500,.605,.735),t);c+=vec3(.42,.33,.20)*pow(m,7.)*(.35+.65*t);c+=vec3(1.5,1.25,.9)*pow(m,90.)*step(blur,1.5);
vec2 q=mat2(.92,.39,-.39,.92)*(d.xz/(y+.20));float a=texture2D(nz,q*vec2(.012,.060)+.2,blur).b*.55+texture2D(nz,q*vec2(.030,.170)+.6,blur).b*.30+texture2D(nz,q*.09+.1,blur).g*.15;c=mix(c,mix(vec3(.76,.80,.86),vec3(1.05,.95,.80),pow(m,3.)),smoothstep(.50,.78,a)*.62*smoothstep(.02,.12,y));return c+vec3(26.,23.,18.)*smoothstep(.99955,.99975,dot(d,SD))*step(blur,.5);`};
// the picture of the sky is light.js's own
export function air(HEAD,CLAY){if(!C?.sky)return CLAY.replace('const vec3 GND','const vec3 SD=vec3(.449,.697,.562),SPC=vec3(1.55,1.42,1.18);const float KSH_=.56;float SHD=1.;\nconst vec3 GND');
  const S=C.S?nrm(C.S):[0,1,0],sun=C.sun||[0,0,0],pic=C.sky==='pic'?/uniform sampler2D skt;\nvec3 sky\(vec3 d,float blur\)\{([^\n]*)\}\n/.exec(CLAY)[1]:null;
  let head=HEAD;if(C.sun)head=head.replace('for(int i=0;i<2;i++){vec2 w=abs(vec2(q.x',`{float z=1.;for(int i=0;i<4;i++){float h=i<1?.16:i<2?.34:i<3?.62:.92;vec2 e=P.xz+SD.xz/SD.y*h-kt.xy,k=vec2(e.x*kt.z+e.y*kt.w,-e.x*kt.w+e.y*kt.z);vec3 o=i<1?vec3(.33,.90,.62):i<2?vec3(.70,.24,.17):i<3?vec3(-.18,.17,.20):vec3(-.22,.06,.06);vec2 u=abs(k-vec2(o.x,0.))-o.yz;float r=length(max(u,0.))+min(max(u.x,u.y),0.);z=min(z,smoothstep(i<3?-.05:.05,i<1?.07:i<3?.10:.17,r));}KSUN=z;}for(int i=0;i<2;i++){vec2 w=abs(vec2(q.x`).replace('dot(d,d)>9.','dot(d,d)>30.');
  return head.replace('// the kart hides',`const vec3 SD=${v3(S)},SPC=${v3(C.spec||[0,0,0])};const float KSH_=1.;float SHD=1.,KSUN=1.;
// the kart hides`)+`
uniform sampler2D aot;uniform vec4 aox;
float aoAt(vec2 p){vec2 u=(p-aox.xy)*aox.zw;return any(lessThan(u,vec2(.002)))||any(greaterThan(u,vec2(.998)))?1.:texture2D(aot,u).r;}
${pic?'uniform sampler2D skt;\nvec3 sky(vec3 d,float blur){'+pic.replace('return c;',`return c*${v3(C.tint)};`)+'}':`vec3 sky(vec3 d,float blur){float y=max(d.y,0.);${SKY[C.sky]}}`}
vec3 irr(vec3 P,vec3 n){float u=.5+.5*n.y;return mix(${v3(C.lo)},${v3(C.hi)},smoothstep(0.,1.,u))+${v3(C.side||[0,0,0])}*(1.-n.y*n.y)+${v3(sun)}*max(dot(n,SD),0.)*SHD*KSUN;}
${C.sky==='fog'||C.sky==='lid'||C.sky==='rain'?`vec3 haze(vec3 c,vec3 V,float d){if(d<${f1(C.haze[0])})return c;vec3 P=cameraPosition-V*d;float h=max(P.y-kp.y,0.),n=texture2D(nz,P.xz*.0016+.31).b;
float t=(d-${f1(C.haze[0])})/${f1(C.haze[1])}*${C.sky==='rain'?'(.55+.80*exp(-h/6.))*(.50+1.0*smoothstep(.28,.72,n))':'(.62+.62*exp(-h/7.))*(.72+.56*smoothstep(.25,.75,n))'},k=1.-exp(-t*sqrt(sqrt(t)));c=mix(c,vec3(dot(c,vec3(.25,.60,.15)))*vec3(.94,1.,1.09),.40*smoothstep(14.,90.,d));return mix(c,${v3(C.haze[2])},k);}`
:`vec3 haze(vec3 c,vec3 V,float d){float h=max(cameraPosition.y-V.y*d*.5,0.),k=1.-exp(-max(d-${f1(C.haze[0])},0.)/${f1(C.haze[1])}*exp(-h*${C.sky==='fog'?'.045':'.012'}));return mix(c,${v3(C.haze[2])}${C.sun?`+${v3(sun.map(x=>x*.10))}*pow(max(dot(-V,SD),0.),6.)`:''},k);}`}
vec3 gleam(vec3 P,vec3 n,vec3 V,float ro,vec3 f){${C.sun?'vec3 h=normalize(V+SD);float a=max(ro*ro,.02),a2=a*a,nh=max(dot(n,h),0.),q=nh*nh*(a2-1.)+1.;return SPC*min(a2/(3.1416*q*q)*.25*max(dot(n,SD),0.),3.)*(f+(1.-f)*pow(1.-max(dot(V,h),0.),5.))*SHD;':'return vec3(0.);'}}
#define AOT 1
const vec3 GND=${v3(C.gnd)};
`}
