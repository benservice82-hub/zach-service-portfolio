import * as THREE from 'three';
import * as ART from './art.js';import * as FY from './fly.js';
let HC=null;const ARTON=false;
import {GLTFLoader} from '../lib/loaders/GLTFLoader.js';
import {Kart,GAME_KART,SURF} from './sim.js';import {SlideKart,TUNE} from './slide.js';import {grip as wetMap} from './wetgrip.js';
const rd_=(k,d)=>{try{return JSON.parse(localStorage.getItem(k)??'null')??d}catch(e){return d}},SLIP=rd_('raw.clay.cond.cp','')==='wet'?(rd_('raw.clay.tyre.cp','slick')==='wet'?'wets':'slick'):'';import * as WX from './wet.js';if(WX.wanted())WX.wetSurf(SURF);[Kart.prototype,GAME_KART,SURF,...Object.values(SURF)].forEach(Object.freeze);   // one kart and one set of grip for everybody
import {Track} from './track.js';import {bytes} from '../raw/pack.js';
import {picture,release} from './pic.js';
import {Sound,Music} from './sound.js';
import {voice} from '../raw/voice.js';
import {Stick,travelPx,Brake,keyBrake} from './control.js';
import {Tilt,RANGE} from './tilt.js';
import {dress} from './trackside.js';
import {Quality,gfxPref} from './quality.js';
import {Pool,weld} from './lod.js';
import {rubberIn,lineData} from './rubber.js';
import {land,H as gz,slope,landTex} from './land.js';
import {country} from './country.js';
import {badName,cleanName,nameKey} from './board.js';
import {firstGo} from './hint.js';
import './scale.js';
import {mergeGeometries} from '../lib/utils/BufferGeometryUtils.js';

const $=i=>document.getElementById(i), clamp=(x,a,b)=>x<a?a:x>b?b:x, lerp=(a,b,k)=>a+(b-a)*k, wrapA=a=>Math.atan2(Math.sin(a),Math.cos(a));
// rain: wet laps are kept apart from dry ones, and never go on the leaderboard
const WETLINE='data/wet-cp.json',WET=WX.wanted()&&(ART.wets.on=true),SUNNY=rd_('raw.clay.cond.cp','')==='bright',KEEP=WET?'cpw.':SLIP?(SLIP==='wets'?'raw.claywt.':'raw.clayws.'):SUNNY?'raw.clayb.':'raw.clay.',own=k=>(/^(best|bestSec|mylap|blap2|laps|topSec)(@|$)/.test(k)?KEEP:'raw.clay.')+k;
const store={get(k,d){try{const v=localStorage.getItem(own(k));return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem(own(k),JSON.stringify(v))}catch(e){}}};
const touch=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0&&innerWidth<1100&&!matchMedia('(any-pointer:fine)').matches;
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const TITLE='<span>Kart</span> <span>Attack</span>',HERE='cp';
const opt={view:store.get('view','chase'),aids:store.get('aids',true),sound:store.get('sound',true),music:store.get('music',true),pedal:store.get('pedal','man'),feel:store.get('feel','normal'),ctl:store.get('ctl','thumb'),gfx:store.get('gfx','full'),fx:store.get('fx',true),from:store.get('from','grid'),ghost:store.get('ghost',true)};
opt.view='onboard';opt.gfx=gfxPref(opt.gfx);const quality=new Quality(store,touch,opt.gfx);
const fmt=t=>{if(t==null)return'';const m=Math.floor(t/60),s=t-m*60;return m?`${m}:${s.toFixed(3).padStart(6,'0')}`:s.toFixed(3)};
const sgn=d=>(d<0?'−':'+')+Math.abs(d).toFixed(2);

// ---------- stage ----------
// On a phone the picture is always landscape. If the browser is upright (or rotation is locked) the whole stage is turned on its side.
let SW=innerWidth,SH=innerHeight,rot=0,flip=false;
const tilt=new Tilt();tilt.angle=()=>(rot||0)+(rot?0:(screen.orientation?.angle??window.orientation??0));
const gp=e=>rot===90?{x:e.clientY,y:innerWidth-e.clientX}:rot===-90?{x:innerHeight-e.clientY,y:e.clientX}:{x:e.clientX,y:e.clientY};
function stage(){rot=touch&&innerHeight>innerWidth?(flip?-90:90):0;SW=rot?innerHeight:innerWidth;SH=rot?innerWidth:innerHeight;const q=$('stage');q.style.width=SW+'px';q.style.height=SH+'px';q.style.transform=rot===90?`translate(${innerWidth}px,0) rotate(90deg)`:rot===-90?`translate(0,${innerHeight}px) rotate(-90deg)`:'none';q.className=rot===90?'r90':rot===-90?'r270':''}
stage();

// ---------- load ----------
let done=0;const step=()=>{done++;$('bar').firstElementChild.style.width=8+done*13+'%'};
const json=u=>fetch(u).then(r=>{if(!r.ok)throw Error(u);return r.json()}).then(x=>(step(),x));
// models travel as text so that they also load for visitors on a public link
const glb=b=>{if(b instanceof ArrayBuffer)return new GLTFLoader().parseAsync(b,'').then(x=>(step(),x.scene));const s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return new GLTFLoader().parseAsync(u.buffer,'').then(x=>(step(),x.scene))};
let D,SC,world,kartSrc;
// a computer also gets a smoother kart; phones never download it
try{let m,hj,hd;[D,SC,m,hj,hd]=await Promise.all([json('data/track.json'),json('data/scene.json'),Promise.all([json('data/stub-cp.json'),bytes('raw/models/clayland.glb')]).then(([a,b])=>({kart:a.kart,clay:b})),json('data/height.json'),true?null:fetch('data/kart-hd.json').then(q=>q.ok?q.json():null).catch(()=>null)]);if(hd)m.kart=hd.kart;SC.kerbs=[[17,29,'L',.80,.55,0],[37,55,'R',.62,.35,0],[83,110,'R',.74,.12,0],[112,142,'R',.74,.42,0],[143,170,'L',.76,.5,1],[171,183,'R',.80,.04,0],[186,207,'L',.78,.05,0],[211,264,'R',.92,.16,0],[264.5,297,'R',.42,.5,1],[345,386,'R',.50,.45,0],[445,472,'L',.80,.35,0],[480,497,'L',.42,.05,0],[541,567,'R',.85,.10,0],[620,658,'R',.60,.14,0]];for(let i=588;i<=653;i++)SC.run.L[i]=Math.max(SC.run.L[i],Math.min(1.4,(i-587)*.2));land(hj);[world,kartSrc]=await Promise.all([glb(m.clay),glb(m.kart)])}
catch(e){$('lmsg').textContent='The track didn’t load. Check your connection and refresh.';throw e}
if(WET){const w=await json(WETLINE).catch(()=>null);D.dry=[D.line,D.lineV];if(w)Object.assign(D,w)}
const T=new Track(D),N=D.n,Gh=D.ghost;   // the line round the lap: it places a rolling start and drives the kart behind the menu

// ---------- what is under a wheel ----------
const kerbW={L:new Float32Array(N),R:new Float32Array(N)};
for(const[a,b,s,w=.76]of SC.kerbs)for(let i=Math.ceil(a);i<=b;i++)kerbW[s][(i+N)%N]=w;
// ribbed concrete edging on the outside of Billy's Blind, the hairpin and the Horseshoe
for(const[a,b,s,w]of[[88,120,'L',1.5],[343,381,'L',1.45]])for(let i=a;i<=b;i++)kerbW[s][i]=Math.max(kerbW[s][i],w);
// how high each kerb stands, and its shape from the track side to the drop behind. Tallest at Billy's, the Esses and the Horseshoe
const kerbH={L:new Float32Array(N),R:new Float32Array(N)},KP=[[0,.10],[.20,.55],[.55,1],[.90,.96],[1,.62],[1.03,0]];
for(const[a,b,s]of SC.kerbs){const h=[83,112,171,186,445,480].includes(a)?.095:.065;for(let i=Math.ceil(a);i<=b;i++)kerbH[s][(i+N)%N]=h*clamp(Math.min((i-a)/4,(b-i)/4),0,1)}
// the big rounded kerb out of the Esses: full height past the blue container, then it dies away into the slab
const loaf=i=>i<211||i>264?0:i<250?1:(264-i)/14;
const kerbUp=(s,i,e)=>{if(s==='R'&&loaf(i))return e<.05||e>.95?0:.112*loaf(i)*Math.min(1,(e-.05)/.2,(.95-e)/.15);const h=kerbH[s][i];if(!h||e<.06)return 0;const u=(e-.06)/.72;if(u>1.03)return 0;let k=1;while(KP[k][0]<u)k++;const a=KP[k-1],b=KP[k];return h*(a[1]+(b[1]-a[1])*(u-a[0])/(b[0]-a[0]))};
const kerbAt=(x,y,h0)=>{const f=T.find(x,y,h0),i=((Math.round(f.i)%N)+N)%N,L=f.off>0;return kerbUp(L?'L':'R',i,Math.abs(f.off)-(L?D.l[i]:D.r[i]))};
// the three concrete run-offs (after the Esses, the hairpin and Top Bend) count as track: no lap is lost for using them
const run=SC.run,allow={L:[],R:[]};for(const s of['L','R'])for(let i=0;i<N;i++){let m=0;for(let k=-4;k<=4;k++)m=Math.max(m,run[s][(i+k+N)%N]);allow[s].push(m)}
// the way in to Billy's, and the Esses after it: everybody hooks these kerbs, so the grass behind them is worn away to hard, muddy ground. Two wheels over there is the line, not an offence
const worn={L:new Float32Array(N),R:new Float32Array(N)};for(const[s,a,b]of[['R',80,113],['R',168,187],['L',183,211]])for(let i=a;i<=b;i++){const u=(i-a)/(b-a);worn[s][i]=kerbW[s][i]+1.0*Math.sin(Math.PI*u)**.8;if(u>.06&&u<.94)allow[s][i]=Math.max(allow[s][i],.60)}
const inPoly=(P,x,y)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const[a,b]=P[i],[d,e]=P[j];if((b>y)!==(e>y)&&x<(d-a)*(y-b)/(e-b)+a)c=!c}return c};
let hint=0;
for(const P of SC.hard||[]){let a=9e9,b=9e9,c=-9e9,d=-9e9;for(const[x,y]of P){a=Math.min(a,x);b=Math.min(b,y);c=Math.max(c,x);d=Math.max(d,y)}P.bb=[a,b,c,d]}const onHard=(x,y)=>(SC.hard||[]).some(P=>x>P.bb[0]&&x<P.bb[2]&&y>P.bb[1]&&y<P.bb[3]&&inPoly(P,x,y));
const grassAt=(x,y)=>{const h=hint;hint=Math.round(T.find(x,y).i);const r=surfAt(x,y)==='grass';hint=h;return r};
const surfD=(x,y)=>{const f=T.find(x,y,hint),i=((Math.round(f.i)%N)+N)%N,L=f.off>0,e=Math.abs(f.off)-(L?D.l[i]:D.r[i]),s=L?'L':'R';surfAt.h=e>.05&&e<1?kerbUp(s,i,e):0;surfAt.o=f.off;surfAt.j=i;
  if(e<.12)return'tar';if(s==='R'&&e<.93&&loaf(i))return loaf(i)>.6?'sausage':'kerb';if(e<kerbW[s][i])return'kerb';if(e<worn[s][i])return'dirt';if(e<run[s][i]||e<.42||s==='R'&&i>0&&i<45&&e<2.4)return'conc';for(const P of SC.runoff)if(inPoly(P,x,y))return'conc';for(const P of SC.conc)if(inPoly(P,x,y))return'conc';return onHard(x,y)?'conc':'grass'};
// barrier segments in a coarse grid
const segs=[];for(const k in SC.barriers){const P=SC.barriers[k];for(let i=1;i<P.length;i++)segs.push([...P[i-1],...P[i],/^(club|infield|spine$|paddock|west|grid)/.test(k)?1:0])}
const cell=new Map(),ck=(x,y)=>Math.floor(x/8)+','+Math.floor(y/8);
for(const s of segs){const n=Math.ceil(Math.hypot(s[2]-s[0],s[3]-s[1])/3)+1,put=new Set();for(let i=0;i<=n;i++)for(const dx of[-2,2])for(const dy of[-2,2])put.add(ck(lerp(s[0],s[2],i/n)+dx,lerp(s[1],s[3],i/n)+dy));for(const k of put)(cell.get(k)||cell.set(k,[]).get(k)).push(s)}

// in the rain the rubber of the dry line is the slippery part, and there is water standing about
let water=null,wetG=null;if(WET){water=new WX.Water(D,T,[...SC.runoff,...SC.conc,...(SC.hard||[])],touch,26);wetG=WX.grip(D,T,...D.dry)}
function surfAt(x,y){const k=surfD(x,y);if(!WET||k!=='tar')return k;return water.at(x,y)?'pud':WX.lv(wetG(surfAt.j,surfAt.o))}

// ---------- graphics ----------
const R=new THREE.WebGLRenderer({canvas:$('c'),antialias:true,powerPreference:'high-performance'});
R.outputColorSpace=THREE.SRGBColorSpace;R.toneMapping=THREE.NoToneMapping;R.shadowMap.enabled=true;R.shadowMap.type=THREE.BasicShadowMap;
let pr=Math.min(devicePixelRatio||1,touch?1.4:2),lite=false,msaa=touch?2:4;
if(ARTON)ART.flatTones();{const C=THREE.ShaderChunk,b0='shadow = texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z );';if(!C.shadowmap_pars_fragment.includes(b0))console.warn('shadow patch missed');C.shadowmap_pars_fragment=C.shadowmap_pars_fragment.replace(b0,touch?'{vec2 tx=1./shadowMapSize,sf=shadowCoord.xy*shadowMapSize-.5,sq=floor(sf);sf-=sq;sq=(sq+.5)*tx;float z=shadowCoord.z;shadow=mix(mix(texture2DCompare(shadowMap,sq,z),texture2DCompare(shadowMap,sq+vec2(tx.x,0.),z),sf.x),mix(texture2DCompare(shadowMap,sq+vec2(0.,tx.y),z),texture2DCompare(shadowMap,sq+tx,z),sf.x),sf.y);}':'{vec2 tx=1./shadowMapSize,sf=shadowCoord.xy*shadowMapSize-.5,sq=floor(sf);sf-=sq;sq=(sq+.5)*tx;float z=shadowCoord.z;vec4 wx=vec4(1.-sf.x,1.,1.,sf.x),wy=vec4(1.-sf.y,1.,1.,sf.y);shadow=0.;for(int j=0;j<4;j++)for(int i=0;i<4;i++)shadow+=wx[i]*wy[j]*texture2DCompare(shadowMap,sq+vec2(float(i)-1.,float(j)-1.)*tx,z);shadow/=9.;}');C.lights_lambert_pars_fragment=C.lights_lambert_pars_fragment.replace('vec3 irradiance = dotNL * directLight.color;','float sh0=max(directLight.color.r,max(directLight.color.g,directLight.color.b));float band=.50*smoothstep(.10,.13,dotNL)+.50*smoothstep(.46,.49,dotNL);vec3 irradiance=band*directLight.color;');
C.lights_fragment_begin=C.lights_fragment_begin.replace(/directLight\.color \*= \( directLight\.visible && receiveShadow \) \? (getShadow\( directionalShadowMap[^;]*?\)) : 1\.0;/,'directLight.color *= ( directLight.visible && receiveShadow ) ? smoothstep(.42,.58,$1) : 1.0;')}
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(60,1,.12,1500);
const SKY=new THREE.Color(WET?'#b9c3ca':'#bfe3f2');scene.fog=new THREE.Fog(SKY,WET?55:140,WET?430:760);
scene.add(new THREE.HemisphereLight('#d3dbff','#a3a0c4',1.85));
const sun=new THREE.DirectionalLight('#fff0cf',2.05),sunDir=new THREE.Vector3(.55,.95,.42).normalize();sun.castShadow=true;const sunR=new THREE.Vector3(0,1,0).cross(sunDir).normalize(),sunU=sunDir.clone().cross(sunR).normalize();const sh=touch?18:36;Object.assign(sun.shadow.camera,{left:-sh,right:sh,top:sh,bottom:-sh,near:1,far:140});sun.shadow.mapSize.set(touch?1024:4096,touch?1024:4096);sun.shadow.bias=-.0006;sun.shadow.normalBias=.02;if(WET)sun.castShadow=false;scene.add(sun,sun.target);
// sky
{const g=new THREE.SphereGeometry(1100,24,12),m=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,vertexShader:'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
fragmentShader:`varying vec3 p;float h(vec2 q){return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453);}float n(vec2 q,float w){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);float x0=mod(i.x,w),x1=mod(i.x+1.,w);return mix(mix(h(vec2(x0,i.y)),h(vec2(x1,i.y)),f.x),mix(h(vec2(x0,i.y+1.)),h(vec2(x1,i.y+1.)),f.x),f.y);}
void main(){vec3 d=normalize(p);float y=max(d.y,0.);vec3 c=mix(vec3(.74,.90,.96),vec3(.30,.64,.92),smoothstep(0.,.30,y));c=mix(c,vec3(.20,.50,.85),smoothstep(.28,.9,y));
float a=atan(d.z,d.x);vec2 q=vec2(a*3.1830989,y*9.);float k=n(q,20.)*.6+n(q*2.4+4.,48.)*.28+n(q*5.5,110.)*.12;float hgt=smoothstep(.02,.10,y)*smoothstep(.52,.22,y);float v=k*hgt;float e=fwidth(v);float cl=smoothstep(.50-e,.50+e,v);vec2 q2=q+vec2(.10,-.42);float k2=(n(q2,20.)*.6+n(q2*2.4+4.,48.)*.28+n(q2*5.5,110.)*.12)*hgt;c=mix(c,mix(vec3(1.),vec3(.80,.88,.97),smoothstep(.50-e,.50+e,k2)*(1.-smoothstep(.60,.61,v))),cl);c=pow(c,vec3(2.2));gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}`});const s=new THREE.Mesh(g,m);s.renderOrder=-20;s.frustumCulled=false;scene.add(s);scene.userData.sky=s;if(WET)WX.sky(s)}
const noiseTex=(a,spread,size=256)=>{const c=document.createElement('canvas');c.width=c.height=size;const x=c.getContext('2d'),im=x.createImageData(size,size);let s=7;const r=()=>(s=(s*16807)%2147483647)/2147483647;for(let i=0;i<size*size;i++){const v=a+(r()+r()-1)*spread;im.data[i*4]=im.data[i*4+1]=im.data[i*4+2]=v;im.data[i*4+3]=255}x.putImageData(im,0,0);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.NoColorSpace;t.anisotropy=touch?8:16;return t};
const fineTex=noiseTex(214,56),tarTex=(()=>{const t=new THREE.TextureLoader().load('data/tarmac.jpg');t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.NoColorSpace;t.anisotropy=touch?8:16;return t})(),softTex=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');x.fillStyle='#808080';x.fillRect(0,0,128,128);let s=11;const r=()=>(s=(s*16807)%2147483647)/2147483647;for(let i=0;i<260;i++){const a=r()*128,b=r()*128,q=5+r()*16,g=r()>.5?255:0;for(const dx of[-128,0,128])for(const dy of[-128,0,128]){const G=x.createRadialGradient(a+dx,b+dy,0,a+dx,b+dy,q);G.addColorStop(0,`rgba(${g},${g},${g},.16)`);G.addColorStop(1,`rgba(${g},${g},${g},0)`);x.fillStyle=G;x.fillRect(a+dx-q,b+dy-q,q*2,q*2)}}const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;return t})();
const detTex=(()=>{const n=512,o=new Uint8Array(n*n*4);let sd=5;const r=()=>(sd=(sd*16807)%2147483647)/2147483647;
  [[330,15,5.5],[260,13,4.5],[1500,3.2,2.6],[1100,2.8,2.3]].forEach(([k,a,b],ch)=>{const c=document.createElement('canvas');c.width=c.height=n;const x=c.getContext('2d');x.fillStyle='#000';x.fillRect(0,0,n,n);x.fillStyle='#fff';for(let i=0;i<k;i++){const px=r()*n,py=r()*n,t=r()*3.14,q=.6+r()*.8;for(const dx of[-n,0,n])for(const dy of[-n,0,n]){if(px+dx<-30||px+dx>n+30||py+dy<-30||py+dy>n+30)continue;x.beginPath();x.ellipse(px+dx,py+dy,a*q,b*q,t,0,7);x.fill()}}const d=x.getImageData(0,0,n,n).data;for(let i=0;i<n*n;i++)o[i*4+ch]=d[i*4]});
  const t=new THREE.DataTexture(o,n,n,THREE.RGBAFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=touch?4:16;t.needsUpdate=true;return t})();
// ground materials get two scales of grain so flat colour doesn't look flat
const HELP=`uniform sampler2D det;
float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
`,D_='float vz=vViewPosition.z,n1=1.-smoothstep(9.,22.,vz),n2=1.-smoothstep(22.,60.,vz),n3=1.-smoothstep(60.,150.,vz);';
const LT=landTex(THREE),PULL='#include <project_vertex>\ngl_Position.z+=projectionMatrix[3][2]*.30/max(gl_Position.w,1.5);';
const ground=(col,fine,amt,big)=>{const m=new THREE.MeshLambertMaterial({color:col,map:fineTex});m.onBeforeCompile=s=>{s.uniforms.soft={value:softTex};s.uniforms.det={value:detTex};s.uniforms.lnd={value:LT.t};s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 wq;varying float wy,wh;'+LT.glsl).replace('#include <begin_vertex>','#include <begin_vertex>\n{vec4 q_=modelMatrix*vec4(position,1.);wq=q_.xz;wy=q_.y-lh(q_.xz);wh=q_.y;}');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 wq;varying float wy,wh;uniform sampler2D soft;\n'+HELP).replace('#include <map_fragment>',`${D_}vec4 dt=texture2D(det,wq*.27);float f2=texture2D(soft,wq*.021).r,f3=texture2D(soft,wq*.11+.37).r,ft=f2*.65+f3*.35,fa=fwidth(ft)+.004;float f1=.84;diffuseColor.rgb*=1.+${big.toFixed(2)}*.20*(smoothstep(.5-fa,.5+fa,ft)-smoothstep(.43+fa,.43-fa,ft));`)};return m};
const GM={grass:ground('#6fae3c',.55,.9,.75),tarmac:ground('#6d6c78',1.05,1.15,.16),tarmac_old:ground('#77707a',.95,1.2,.3),concrete:ground('#cbc3b4',.6,.6,.3),rubber:ground('#6d6c78',1.05,1.15,.16),slab:ground('#d0bfae',.8,.8,.35),scrub:ground('#7da23c',.7,1.5,1.5),verge:ground('#6fae3c',.55,.9,.75),hedge:ground('#3f7a3a',1.1,2.2,1.7),kerb:ground('#ffffff',.9,.7,.35),white:ground('#f4f2ea',.9,.1,.05),stencil:ground('#f4f2ea',.9,.1,.05),gridline:ground('#e6d08e',.9,.1,.05),seam:ground('#3f3d47',.9,.1,.05),ribbed:ground('#c9c3b5',.9,.8,.4),worn:ground('#a48a68',.9,.8,.4)};
for(const k of['tarmac','tarmac_old','rubber'])GM[k].map=tarTex;
// a second, larger copy of the grain stops the tarmac looking tiled; the worn line and the slab joints are drawn in the shader
const patch=(m,from,to)=>{if(ARTON&&[GM.tarmac,GM.tarmac_old,GM.rubber,GM.grass,GM.verge,GM.kerb].includes(m))return;const f=m.onBeforeCompile;m.onBeforeCompile=q=>{f(q);q.fragmentShader=q.fragmentShader.replace(from,to)}};
for(const k of['tarmac','tarmac_old','rubber']){0;GM[k].customProgramCacheKey=()=>'g'+k}
patch(GM.rubber,'float f1=','diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.66,(smoothstep(.20,.24,vMapUv.x+(f3-.5)*.25)*smoothstep(.80,.76,vMapUv.x-(f3-.5)*.25))*.46);float f1=');
patch(GM.slab,'float f1=','float jt=abs(fract(vMapUv.y/.95)-.5)*2.;diffuseColor.rgb*=mix(1.,.62,smoothstep(.80,.93,jt));float rd=texture2D(soft,wq*.09+.6).r;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.33,.10,.115),smoothstep(.60,.74,rd)*.55);float f1=');
// kerbs are cast blocks about half a metre long, painted red and bare in turn; the paint is worn. The joints fade out with distance so they don't shimmer
patch(GM.kerb,'float f1=','float fw=fwidth(vMapUv.y),far=smoothstep(.10,.34,fw),bl=abs(fract(vMapUv.y/2.6)-.5)*2.6-.65,pt=smoothstep(-.03-fw,.03+fw,bl);pt=mix(pt,.5,smoothstep(.8,2.4,fw));float wr=smoothstep(.40,.66,f3);diffuseColor.rgb=mix(vec3(.78,.74,.66),mix(vec3(.72,.055,.06),vec3(.62,.13,.12),step(.5,wr)),pt);float jn=smoothstep(.84,.96,abs(fract(vMapUv.y/.52)-.5)*2.);diffuseColor.rgb*=1.-.62*smoothstep(.4,.6,jn)*(1.-far)-.05*far;float f1=');
patch(GM.ribbed,'float f1=','float fw=fwidth(vMapUv.y),far=smoothstep(.08,.30,fw),jn=smoothstep(.55,.95,abs(fract((vMapUv.y+vMapUv.x*.22)/.36)-.5)*2.);diffuseColor.rgb*=1.-.42*jn*(1.-far)-.10*far;float f1=');
// worn earth where the grass meets the track
patch(GM.verge,'float f1=','float vb=1.-abs(vMapUv.x-.5)*2.,vn=f3*1.3;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.165,.10),smoothstep(.80,.83,vb*.9+vn*.5)*.8);float f1=');
for(const k in GM){GM[k].customProgramCacheKey=()=>'g'+k;if(k==='kerb'||k==='ribbed'||k==='hedge')GM[k].side=THREE.DoubleSide}
// --- hand-drawn detail, near things only: it fades out before it could shimmer. f2, f3 are broad blotches, dt the baked dabs and specks
for(const k of['grass','verge'])patch(GM[k],'float f1=',`{float ms=fract(dot(wq,vec2(.79,.61))/6.4);diffuseColor.rgb*=1.+.075*(smoothstep(.0,.02,ms)-2.*smoothstep(.5,.52,ms)+smoothstep(.98,1.,ms))*n3;
diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.80,.90,.72),smoothstep(.575,.59,f3)*.85);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.44,.13),smoothstep(.60,.615,f2)*.55);
diffuseColor.rgb*=1.-.24*dt.r*n3;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.36,.58,.12),dt.g*.55*n3);
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.95,.72,.03),smoothstep(.5,.65,dt.b)*step(.558,f3)*n2);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.95,.95,.9),smoothstep(.5,.65,dt.a)*step(f3,.432)*n2);}
float f1=`);
patch(GM.scrub,'float f1=',`{vec4 d2=texture2D(det,wq*.11);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.62,.80,.50),smoothstep(.53,.545,f3));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.55,.50,.16),smoothstep(.58,.595,f2)*.6);diffuseColor.rgb*=1.-.26*d2.r+.12*d2.g;}
float f1=`);
patch(GM.hedge,'float f1=',`{vec2 w=vec2(wq.x+wq.y,wy*1.25);vec4 d2=texture2D(det,w*.17);float cl=texture2D(soft,w*.16).r;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.60,smoothstep(.53,.545,cl));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.40,.09),smoothstep(.47,.455,cl)*.6);diffuseColor.rgb*=1.-.32*d2.r+.18*d2.g;}
float f1=`);
for(const k of['tarmac','tarmac_old','rubber'])patch(GM[k],'float f1=',`{vec2 cq=wq/vec2(17.,11.),ci=floor(cq),cf=fract(cq);float hh=h1(ci),pt=step(.80,fract(hh*17.3))*step(.18,cf.x)*step(cf.x,.18+.5*hh)*step(.25,cf.y)*step(cf.y,.25+.55*fract(hh*5.7));diffuseColor.rgb*=1.-.13*pt;
float ck=abs(texture2D(soft,wq*.047+.2).r-.5);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.045,.04,.06),(1.-smoothstep(.0012,.0034+fwidth(ck),ck))*step(.505,f2)*.75*n3);
diffuseColor.rgb*=1.-.24*dt.b*n1+.20*dt.a*n1-.07*dt.r*n2;diffuseColor.rgb*=1.+.10*(smoothstep(.56,.57,f3)-smoothstep(.43,.42,f3));}
float f1=`);
patch(GM.tarmac,'float f1=','{float ed=smoothstep(.30,.47,abs(vMapUv.x-.5));vec4 d2=texture2D(det,wq*.62+.3);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.028,.026,.038),max(d2.r,d2.b)*ed*.7*(1.-smoothstep(6.,18.,vViewPosition.z)));}\nfloat f1=');
// worn ground: a ragged edge into the grass, damp dark patches, dusty lines where the wheels go, a few stones
patch(GM.worn,'float f1=',`{float a=vMapUv.x,r=texture2D(soft,wq*.23+.1).r-.5,r2=texture2D(soft,wq*.9).r-.5;if(a+r*.95+r2*.55>.80)discard;float ed=smoothstep(.60,.64,a+r*.95+r2*.55);
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.135,.075),smoothstep(.535,.55,texture2D(soft,wq*.17+.6).r)*.75);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.50,.41,.29),smoothstep(.53,.545,texture2D(soft,vec2(a*1.9,vMapUv.y*.035)).r)*.6);
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.17,.17,.05),ed*.62);diffuseColor.rgb*=1.-.30*dt.b*n2+.22*dt.a*n1-.10*dt.r*n2;}
float f1=`);
if(!ARTON)for(const k of['white','gridline'])patch(GM[k],'float f1=','{float wn=texture2D(soft,wq*.9).r*.6+texture2D(soft,wq*2.3+.4).r*.4,wear=max(smoothstep(.59,.63,wn),smoothstep(.35,.65,texture2D(det,wq*.5).b));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.155,.19),wear*.6*(1.-smoothstep(4.,14.,vViewPosition.z)));}float f1=');
patch(GM.slab,'float f1=','{float g=smoothstep(.62,.74,abs(fract(vMapUv.y/.158)-.5)*2.);diffuseColor.rgb*=1.-.20*g*n1-.24*dt.b*n2;float jm=smoothstep(.86,.93,abs(fract(vMapUv.y/.95)-.5)*2.)*step(.47,f3);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.17,.05),jm*.7*n3);}\nfloat f1=');
patch(GM.concrete,'float f1=','{diffuseColor.rgb*=1.-.22*dt.b*n2+.12*dt.a*n1;float ck=abs(texture2D(soft,wq*.06+.2).r-.5);diffuseColor.rgb*=1.-.4*(1.-smoothstep(.001,.003+fwidth(ck),ck))*n3;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.33,.30,.27),smoothstep(.59,.60,f3)*.55);}\nfloat f1=');
patch(GM.ribbed,'float f1=','{diffuseColor.rgb*=1.-.24*dt.b*n2;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.22,.08),step(.545,f3)*.38*n3);}\nfloat f1=');
patch(GM.kerb,'float f1=','{diffuseColor.rgb*=1.-.26*dt.r*n1-.22*dt.b*n1;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.72,.70,.74),step(.56,f3)*.8);}\nfloat f1=');
for(const k in GM)GM[k].customProgramCacheKey=()=>'g'+k;
for(const k of['tarmac','rubber'])rubberIn(GM[k],ARTON);
if(ARTON){for(const k of['tarmac','rubber'])ART.road(GM[k],1);ART.road(GM.tarmac_old,0);ART.turf(GM.grass);ART.turf(GM.verge,1);ART.curb(GM.kerb)}
// walls and buildings: `al` runs along the wall, `wy` up it
// walls and buildings: `al` runs along the wall, `wy` up it
const surf=(col,code,o={})=>{const m=new THREE.MeshLambertMaterial({color:col,side:THREE.DoubleSide,...(o.uv?{map:fineTex}:{})});m.onBeforeCompile=s=>{s.uniforms.soft={value:softTex};s.uniforms.det={value:detTex};s.uniforms.lnd={value:LT.t};s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 wp;varying float gy;'+LT.glsl).replace('#include <project_vertex>','#include <project_vertex>\n{vec4 q_=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nq_=instanceMatrix*q_;\n#endif\nwp=(modelMatrix*q_).xyz;gy=lh(wp.xz);}');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 wp;varying float gy;uniform sampler2D soft;\n'+HELP).replace('#include <map_fragment>',D_+`vec3 gn=normalize(cross(dFdx(wp),dFdy(wp)));float al=abs(gn.y)>.8?wp.x+wp.z*.3:dot(wp.xz,normalize(vec2(-gn.z,gn.x)+1e-5)),wy=wp.y-gy;float up=step(.8,abs(gn.y));{${code}}`)};m.customProgramCacheKey=()=>'s'+col+code.length;return m};
const L_=(v,p,w)=>`(1.-smoothstep(${w},${w}+fwidth(${v})*1.3,abs(fract((${v})/${p}+.5)-.5)*${p}))`;
const streak='float dr=texture2D(soft,vec2(al*.55,wy*.045)).r;diffuseColor.rgb*=1.-.13*smoothstep(.54,.56,dr);';
Object.assign(GM,{
 brick:surf('#b2553f',`float rw=floor(wy/.17),a2=al+mod(rw,2.)*.235;float h=h1(vec2(floor(a2/.47),rw));diffuseColor.rgb*=.86+.30*h;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.60,.50,.44),max(${L_('wy','.17','.012')},${L_('a2','.47','.012')})*n3*.8);`),
 cladding:surf('#d3d7d8',`diffuseColor.rgb*=1.-.22*${L_('al','.36','.03')}*n3;diffuseColor.rgb*=1.+.12*${L_('al+.10','.36','.02')}*n3;${streak}`),
 render:surf('#f1f0ec',`${streak}diffuseColor.rgb*=1.-.16*${L_('wy','.62','.010')}*n3;`),
 roof:surf('#8f9aa5',`diffuseColor.rgb*=1.-.22*${L_('al','.5','.035')}*n3;`),barnroof:surf('#93a07c',`diffuseColor.rgb*=1.-.22*${L_('al','.8','.05')};`),roofwhite:surf('#f0f1ef',`diffuseColor.rgb*=1.-.14*${L_('al','.8','.05')};`),barnwall:surf('#66745a',`diffuseColor.rgb*=1.-.22*${L_('al','.7','.05')};`),
 standroof:surf('#7d9181',`diffuseColor.rgb*=1.-.25*${L_('al','.32','.03')}*n3;${streak}`),panel:surf('#b89a7c',`diffuseColor.rgb*=1.-.25*${L_('al','1.2','.02')}*n3;${streak}`),navy:surf('#3a45ad',`diffuseColor.rgb*=1.-.28*${L_('al','.24','.03')}*n3;${streak}`),
 glass:surf('#4d6b86',`float q=al*.8+wy;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.80,.92),max(step(.62,fract(q*.36))*step(fract(q*.36),.80),step(.86,fract(q*.36))*step(fract(q*.36),.90))*.75);diffuseColor.rgb*=.86+.3*smoothstep(.0,3.,wy);`),
 vanglass:surf('#33485e',`float q=al+wy;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.70,.85,.95),step(.60,fract(q*.7))*step(fract(q*.7),.78)*.8);`),
 van:surf('#f3f4f6',`diffuseColor.rgb*=1.-.35*${L_('al','1.55','.012')}*n2;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.31,.36),step(wy,.55)*(1.-up)*.75);diffuseColor.rgb*=1.-.30*(1.-smoothstep(.012,.03,abs(wy-1.42)))*(1.-up)*n2;`),
 seat:surf('#3f74e0',`diffuseColor.rgb*=1.-.45*${L_('al','.52','.045')}*n3;`),steel:surf('#aab0bd',`${streak}`),
 armco:surf('#aab4c4',`float u=vMapUv.x;diffuseColor.rgb*=1.-.45*${L_('u','4.','.022')}*n3;float bx=abs(fract(u/4.+.5)-.5)*4.,by=abs(fract(wy/.196)-.5)*.196;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.10,.15),(1.-smoothstep(.020,.032,length(vec2(bx-.13,by))))*n2);float rs=texture2D(soft,vec2(u*.9,wy*.10)).r;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.24,.13),smoothstep(.585,.60,rs)*.55*n3);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.92,1.),step(.60,texture2D(soft,vec2(u*.10,wy*.9)).r)*.55);diffuseColor.rgb*=1.-.30*${L_('wy-.12','.196','.013')}*n3;diffuseColor.rgb*=1.+.13*step(.52,fract((wy-.12)/.196))*n3;diffuseColor.rgb*=.72+.28*smoothstep(.10,.34,wy);`,{uv:1}),
 post:surf('#6f7887',`diffuseColor.rgb*=.75+.25*smoothstep(.0,.3,wy);`),
 plank:surf('#f0ede2',`float u=vMapUv.x;diffuseColor.rgb*=1.-.40*${L_('u','3.6','.018')}*n3;float gr=texture2D(soft,vec2(u*.35,wy*5.)).r;diffuseColor.rgb*=1.-.13*smoothstep(.55,.57,gr)*n3;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.12,.12,.16),(1.-smoothstep(.016,.028,length(vec2(abs(fract(u/3.6+.5)-.5)*3.6-.10,(fract(wy/.175)-.5)*.175))))*n2);diffuseColor.rgb*=.78+.22*smoothstep(0.,.25,wy);`,{uv:1}),
 stair:surf('#2c2e38',''),frame:surf('#fbfaf6',''),
});GM.plank2=surf('#d9d6cb',`float u=vMapUv.x;diffuseColor.rgb*=1.-.40*${L_('u','3.6','.018')}*n3;float gr=texture2D(soft,vec2(u*.35,wy*5.)).r;diffuseColor.rgb*=1.-.13*smoothstep(.55,.57,gr)*n3;`,{uv:1});
Object.assign(GM,{
 blockwork:surf('#bcae9a',`float rw=floor(wy/.215),a2=al+mod(rw,2.)*.22;diffuseColor.rgb*=.93+.12*step(.5,h1(vec2(floor(a2/.44),rw)));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.50,.46,.42),max(${L_('wy','.215','.012')},${L_('a2','.44','.012')})*n3*.85);`),
 corr:surf('#a9adb7',`float u=vMapUv.x;diffuseColor.rgb*=1.-.30*step(.5,fract(u/.16))*n3;diffuseColor.rgb*=1.-.45*${L_('u','2.4','.02')}*n3;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.52,.36,.24),step(.60,texture2D(soft,vec2(u*.4,wy*.3)).r)*.5);`,{uv:1}),
 meshfence:(()=>{const q=surf('#2f8a4e',`float u=vMapUv.x,fw=fwidth(u)*9.+fwidth(wy)*9.,g=max(${L_('u','.20','.022')},${L_('wy','.10','.014')});diffuseColor.a=mix(max(g,.10),.34,clamp(fw,0.,1.));`,{uv:1});q.transparent=true;q.depthWrite=false;return q})(),
});
// boards: own words only
const boardTex=(bg,fg,txt,edge)=>{const c=document.createElement('canvas');c.width=1024;c.height=136;const x=c.getContext('2d');x.fillStyle=bg;x.fillRect(0,0,1024,136);x.fillStyle=edge;x.fillRect(0,0,1024,9);x.fillRect(0,127,1024,9);x.fillStyle=fg;x.font='800 88px "Barlow Condensed","Arial Narrow",Arial,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(txt,512,72,940);const t=new THREE.CanvasTexture(c);t.flipY=false;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=touch?8:16;return new THREE.MeshLambertMaterial({map:t,side:THREE.DoubleSide})};
try{await document.fonts?.ready}catch{}
{const cut=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');f(x,w,h);const t=new THREE.CanvasTexture(c);t.flipY=false;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=touch?8:16;return new THREE.MeshLambertMaterial({map:t,alphaTest:.5,side:THREE.DoubleSide,emissive:0xffffff,emissiveMap:t,emissiveIntensity:.28})};
GM.sign_club=cut(2048,256,(x,w,h)=>{x.font='800 190px "Barlow Semi Condensed","Arial Narrow",Arial,sans-serif';x.textBaseline='alphabetic';x.lineJoin='round';const s='Clay Pigeon Raceway',sx=(w-130)/x.measureText(s).width;for(const[dx,dy,c]of[[9,8,'#5e0f13'],[5,4,'#5e0f13'],[0,0,'#e02a31']]){x.setTransform(sx,0,-.2,1,84+dx,dy);x.fillStyle=c;x.strokeStyle=c;x.lineWidth=9;x.strokeText(s,0,190);x.fillText(s,0,190)}});
GM.sign_cpr=cut(512,480,(x,w,h)=>{x.lineJoin='round';x.beginPath();x.moveTo(70,60);x.quadraticCurveTo(250,0,400,52);x.quadraticCurveTo(470,150,486,420);x.quadraticCurveTo(300,470,60,400);x.quadraticCurveTo(10,230,70,60);x.closePath();x.fillStyle='#f4f4f1';x.fill();x.lineWidth=12;x.strokeStyle='#8b8f96';x.stroke();x.setTransform(1,0,-.22,1,60,0);x.fillStyle='#d0282e';x.font='800 218px "Barlow Semi Condensed","Arial Narrow",Arial,sans-serif';x.textBaseline='alphabetic';x.fillText('CP',58,238);x.fillText('R',176,410)})}
GM.ad_club=boardTex('#f1efe9','#b3262b','CLAY PIGEON RACEWAY','#b3262b');GM.ad_zach=boardTex('#4b1d8c','#ffffff','ZACH SERVICE','#d9b04a');GM.ad_p1=boardTex('#17131f','#ffffff','AUTO REFURBS','#dba53a');GM.ad_p2=boardTex('#ffffff','#17131f','THE AUTO SANCTUARY','#6a28c4');GM.ad_p3=boardTex('#1d2a5c','#ffffff','SALONE EVENTS','#e8eaf2');
{const s=new THREE.TextureLoader().load('data/sobo.jpg');s.flipY=false;s.colorSpace=THREE.SRGBColorSpace;s.anisotropy=touch?8:16;GM.ad_sobo=new THREE.MeshLambertMaterial({map:s,emissive:'#ffffff',emissiveMap:s,emissiveIntensity:.55,side:THREE.DoubleSide})}
// the lattice masts are too fine for the ink line at that distance, so they are drawn plain
GM.mast=new THREE.MeshLambertMaterial({color:'#b9c1cf',emissive:'#5d6472',emissiveIntensity:.5,side:THREE.DoubleSide});GM.mast.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <dithering_fragment>','#include <dithering_fragment>\ngl_FragColor.a=.12;')};GM.mast.customProgramCacheKey=()=>'mast';
// boards with the real logos, white cut-outs from Zach's logbook, on each maker's own sort of colour
{const S={honda:[0,360,44],project:[44,360,84],rotax:[128,360,107],tillotson:[235,360,75],tony:[310,360,63],zip:[373,360,108]},im=new Image(),L=[];for(const[k,bg,edge,h]of[['honda','#cf1126','#ffffff',58],['project','#1a1522','#8a4fe0',88],['rotax','#17171c','#f2c230',96],['tillotson','#1f3f96','#ffffff',84],['tony','#0b7a3e','#ffffff',74],['zip','#f07f1e','#1a1522',100]]){const m=GM['ad_l_'+k]=boardTex(bg,'#fff','',edge);L.push(()=>{const c=m.map.image,x=c.getContext('2d'),[y,w,q]=S[k],W=w*h/q;x.drawImage(im,0,y,w,q,512-W/2,68-h/2,W,h);m.map.needsUpdate=true})}im.onload=()=>L.forEach(f=>f());im.src='data/logos.png'}
const GMP={},lamps=[],gname=o=>/^(g\d|barrier|bank|b_|b\d|r_|x_|kerb|lamp|t_|ad_|hedge)/.test(o.name)?o.name:o.parent.name;let gi=0;const gs=[];
world.traverse(o=>{if(o.isMesh&&/^g\d/.test(gname(o)))gs.push(o)});gs.sort((a,b)=>gname(a)<gname(b)?-1:1).forEach((o,i)=>o.renderOrder=-90+i*.5);
world.traverse(o=>{if(!o.isMesh)return;const nm=gname(o),k=o.material.name;let m=GM[k];if(!m){m=GM[k]=new THREE.MeshLambertMaterial({color:o.material.color.clone(),side:THREE.DoubleSide});if(k==='glass')m.emissive.set('#141b22');if(k==='balustrade'){m.transparent=true;m.opacity=.32}}
  if(nm.startsWith('lamp')){m=new THREE.MeshBasicMaterial({color:'#3a1212',side:THREE.DoubleSide});lamps.push(m)}
  o.material=m;o.receiveShadow=true;if(/^g\d/.test(nm)){o.frustumCulled=true;if(!nm.startsWith('g0')){if(!m.userData.pull){const f=m.onBeforeCompile,q=m.clone(),k0=k;q.onBeforeCompile=f;if(m.defines)q.defines={...m.defines};q.userData.pull=true;q.map=m.map;q.onBeforeCompile=s=>{f(s);s.vertexShader=s.vertexShader.replace('#include <project_vertex>',PULL)};q.customProgramCacheKey=()=>'p'+k0;q.depthWrite=false;if(m.defines?.NWET)q.defines={...m.defines};m=GMP[k]??=q;o.material=m}}}else if(!(touch?/^(bank|kerb|t_|lamp|ad_|hedge|barrier)/:/^(bank|kerb|t_|lamp|ad_|hedge)/).test(nm))o.castShadow=true;if(/^barrier/.test(nm))o.userData.hi=true});
weld(world,gname);{const L=[];world.traverse(o=>{if(o.isMesh&&[GM.tarmac,GM.rubber,GMP.tarmac,GMP.rubber].includes(o.material))L.push(o)});lineData(L,T,D)}
// the worn strips themselves, behind the Esses kerbs
{const V=[],U=[],I=[];for(const s of['R','L']){const g=s==='L'?1:-1,E=s==='L'?D.l:D.r;let n0=-1;for(let i=0;i<N;i++){const w=worn[s][i];if(w<.05){n0=-1;continue}const b=V.length/3;for(let j=0;j<4;j++){const u=j/3,p=T.pos(i,g*(T.at(E,i)+.06+(w*1.18-.06)*u));V.push(p.x,gz(p.x,p.y)+.012,-p.y);U.push(u,i*T.ds)}if(n0>=0)for(let j=0;j<3;j++){const a=n0+j,c=b+j;g>0?I.push(a,c,a+1,a+1,c,c+1):I.push(a,a+1,c,a+1,c+1,c)}n0=b}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(V,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setAttribute('normal',new THREE.Float32BufferAttribute(V.map((_,i)=>i%3===1?1:0),3));g.setIndex(I);const f=GM.worn.onBeforeCompile,m=GM.worn.clone();m.map=GM.worn.map;m.side=THREE.DoubleSide;m.depthWrite=false;m.onBeforeCompile=q=>{f(q);q.vertexShader=q.vertexShader.replace('#include <project_vertex>',PULL)};m.customProgramCacheKey=()=>'pworn';const o=new THREE.Mesh(g,m);o.name='wornstrip';o.renderOrder=Math.min(...gs.filter(q=>/^g[4-9]/.test(gname(q))).map(q=>q.renderOrder))-.2;o.receiveShadow=true;scene.add(o)}
scene.add(world);
let cornerN=0,cornerT=performance.now();if(ARTON){const L=[];world.traverse(o=>{if(o.isMesh&&/^(b_|r_|x_)/.test(gname(o)))L.push(o)});cornerN=ART.corners(L,scene,touch)}cornerT=performance.now()-cornerT;
const OLDW=new THREE.Group(),trees=[];let outland=null;
// trees: dark conifers down the Sturmey Straight, hedges along the road, odd broadleaf trees beyond
{let sd=5;const r=()=>(sd=(sd*16807)%2147483647)/2147483647,M=new THREE.Matrix4(),q=new THREE.Quaternion(),c=new THREE.Color(),E=new THREE.Euler();
 const shade=(g,lo)=>{const P=g.attributes.position,v=new Float32Array(P.count*3);g.computeBoundingBox();const a=g.boundingBox.min.y,b=g.boundingBox.max.y;for(let i=0;i<P.count;i++){const k=lo+(1-lo)*((P.getY(i)-a)/(b-a));v[i*3]=v[i*3+1]=v[i*3+2]=k}g.setAttribute('color',new THREE.BufferAttribute(v,3));return g};
 const bl=new THREE.IcosahedronGeometry(1,touch?2:3);{const P=bl.attributes.position;for(let i=0;i<P.count;i++){const x=P.getX(i),y=P.getY(i),z=P.getZ(i),k=1+.10*Math.abs(Math.sin(x*3.6+z*2.3)*Math.sin(y*4.2+x*1.7))*2.+.06*Math.sin(z*5.+y*3.);P.setXYZ(i,x*k,y*k,z*k)}const nm=new Float32Array(P.count*3);for(let i=0;i<P.count;i++){const x=P.getX(i),y=P.getY(i),z=P.getZ(i),b=Math.sin(x*4.1+z*3.7)*.28,l=Math.hypot(x+b,y+.15,z-b);nm[i*3]=(x+b)/l;nm[i*3+1]=(y+.15)/l;nm[i*3+2]=(z-b)/l}bl.setAttribute('normal',new THREE.BufferAttribute(nm,3))}shade(bl,.5);
 // conifer: one lathe with a ragged, layered outline
 const pts=[];for(let i=0;i<=11;i++){const t=i/11;pts.push(new THREE.Vector2((1-t)**.6*(i%2?.8:1)*(t<.06?.75:1)+.03,t))}const cn=new THREE.LatheGeometry(pts,touch?7:10);{const P=cn.attributes.position;for(let i=0;i<P.count;i++){const x=P.getX(i),y=P.getY(i),z=P.getZ(i),a=Math.atan2(z,x),k=1+.17*Math.sin(a*3+y*17)+.1*Math.sin(a*5-y*31);P.setXYZ(i,x*k,y,z*k)}cn.computeVertexNormals()}shade(cn,.55);
 const mat=surf('#ffffff',`vec2 w=vec2(al,wy);float cl=texture2D(soft,w*.10+wp.xz*.03).r;diffuseColor.rgb*=1.-.30*smoothstep(.52,.535,cl)+.25*smoothstep(.455,.44,cl);vec4 d2=texture2D(det,w*.10);diffuseColor.rgb*=1.-.28*d2.r*n3+.16*d2.g*n3;`);mat.vertexColors=true;const matF=ARTON?ART.treeMat('fir'):mat,matB=ARTON?ART.treeMat('leaf'):mat;
 // two or three models of each, by distance (lod.js): the far ones are a handful of triangles
 const bl1=new THREE.IcosahedronGeometry(1,1),bl0=new THREE.IcosahedronGeometry(1,0);for(const g of[bl1,bl0]){const P=g.attributes.position,q=new Float32Array(P.count*3);for(let i=0;i<P.count;i++){const l=Math.hypot(P.getX(i),P.getY(i),P.getZ(i));q[i*3]=P.getX(i)/l;q[i*3+1]=P.getY(i)/l;q[i*3+2]=P.getZ(i)/l}g.setAttribute('normal',new THREE.BufferAttribute(q,3));g.scale(g===bl0?1.2:1.08,g===bl0?1.2:1.08,g===bl0?1.2:1.08);shade(g,.5)}
 const cn1=shade(new THREE.LatheGeometry([[.04,0],[.86,.08],[.46,.42],[.58,.44],[.03,1]].map(p=>new THREE.Vector2(...p)),6),.55);
 const far2=touch?1:2,plant=(L,lv,f,nm='',mt=matB)=>{if(!L.length)return;const P=new Pool(OLDW,lv.map(([g,d])=>[g,d*far2]),mt,{shadow:true,cast:!touch,name:nm}),I={setMatrixAt(j,m){this.m=m},setColorAt(j,c){P.add(this.m,c)}};L.forEach((t,j)=>f(t,I,j));trees.push(P);return P};
 const by=k=>SC.trees.filter(t=>t[4]===k);
 plant(by('c'),[[cn,45],[cn1,1e4]],([x,y,h,w],I,j)=>{q.setFromEuler(E.set((r()-.5)*.05,r()*6.3,(r()-.5)*.05));M.compose(new THREE.Vector3(x,gz(x,y)-.25,-y),q,new THREE.Vector3(h*.25*w,h,h*.25*w));I.setMatrixAt(j,M);I.setColorAt(j,c.setHSL(.37+r()*.04,.42+r()*.1,.17+r()*.05))},'',matF);
 const two=[];for(const k of['h','t'])for(const t of by(k))for(let j=0;j<2;j++)two.push([...t,j]);
 const leaf=([x,y,h,w,k,j],I,i)=>{const R=(k==='h'?h*.55:h*.42)*w*(j?.75:1);q.setFromEuler(E.set(0,r()*6.3,0));M.compose(new THREE.Vector3(x+(j?(r()-.5)*R*1.7:0),gz(x,y)+(k==='h'?h*(j?.36:.46):h*(j?.36:.58)),-y+(j?(r()-.5)*R*1.7:0)),q,new THREE.Vector3(R,h*(k==='h'?.56:j?.38:.46),R));I.setMatrixAt(i,M);I.setColorAt(i,c.setHSL(.25+r()*.06,.48+r()*.1,.30+r()*.08))};plant(two.filter(t=>t[4]!=='t'||Math.hypot(t[0],t[1])<190),[[bl,45],[bl1,110],[bl0,1e4]],leaf);outland=plant(two.filter(t=>t[4]==='t'&&Math.hypot(t[0],t[1])>=190),[[bl1,120],[bl0,1e4]],leaf,'outland');}
// the timing board over the start line shows the fastest lap so far and who did it
let lineBoard=()=>{};
{let lo=null;world.traverse(o=>{if(!lo&&o.isMesh&&/^lamp/.test(gname(o)))lo=o});if(lo){world.updateMatrixWorld(true);const z=new THREE.Box3().setFromObject(lo).getCenter(new THREE.Vector3()).y,[a,,b]=SC.lamps,gx=(b[0]-a[0])/.9,gy=(b[1]-a[1])/.9,q=T.pos(3),p=T.pos(0),L=Math.hypot(q.x-p.x,q.y-p.y),tx=(q.x-p.x)/L,ty=(q.y-p.y)/L,c=document.createElement('canvas');c.width=768;c.height=400;const x=c.getContext('2d');const paint=top=>{x.fillStyle='#1e2136';x.fillRect(0,0,768,400);x.fillStyle='#14162a';for(const u of[192,384,576])x.fillRect(u-2,0,4,400);x.textAlign='center';x.textBaseline='middle';x.fillStyle='#f3f3fa';x.font='900 58px Archivo,Arial,sans-serif';x.fillText(top?'FASTEST LAP':'CLAY PIGEON',384,72);x.fillStyle='#ffce54';x.font='900 190px Archivo,Arial,sans-serif';x.fillText(top?fmt(top.t/1000):'815 m',384,205);if(top){x.fillStyle='#b48cf5';x.font='900 74px Archivo,Arial,sans-serif';x.fillText(top.n||'',384,340,720)}};paint(null);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=touch?8:16;const m=new THREE.Mesh(new THREE.PlaneGeometry(2.6,1.35),new THREE.MeshBasicMaterial({map:t}));m.position.set(a[0]-gx*1.75-tx*.34,z+.005,-(a[1]-gy*1.75-ty*.34));m.rotation.y=Math.atan2(-tx,ty);scene.add(m);lineBoard=q=>{paint(q);t.needsUpdate=true}}}
const addSeg=s=>{segs.push(s);const n=Math.ceil(Math.hypot(s[2]-s[0],s[3]-s[1])/3)+1,put=new Set();for(let i=0;i<=n;i++)for(const dx of[-2,2])for(const dy of[-2,2])put.add(ck(lerp(s[0],s[2],i/n)+dx,lerp(s[1],s[3],i/n)+dy));for(const k of put)(cell.get(k)||cell.set(k,[]).get(k)).push(s)};
{const W=(x,d)=>{const u=-.3055,v=-.9522;return[77.9+u*x+.9522*d,80.7+v*x-.3055*d]},Z=[
  [[75.6,114.3],[80.4,112.7],[84.7,107.1],[86.3,100],[86.7,90],W(0,9.9),W(12,9.9),W(12,12.1),W(19.3,12.1),W(19.3,9.7),W(22,9.7),W(22,12.2)],
  [[81,103.9],[81.4,98],[81.7,89],W(0,5.6),W(12,5.6),W(12,.3),W(22,.3),W(22,3.2)],[W(0,5.6),W(0,0)],[W(16.9,5.6),W(17.1,5.6)],[W(21.9,5.6),W(22.1,5.6)],[W(16.9,9.7),W(17.1,9.7)],
  [[81.4,57.3],[81.4,52.9],[82.6,51.4],[85.8,51.4],[85.8,57.8]]];for(const L of Z)for(let i=1;i<L.length;i++)addSeg([...L[i-1],...L[i],1])}
const side=dress({scene:OLDW,SC,T,D,touch,world,grassAt,gz});for(const p of side.solid)addSeg([p.x-Math.cos(p.a)*.45,p.y-Math.sin(p.a)*.45,p.x+Math.cos(p.a)*.45,p.y+Math.sin(p.a)*.45]);
for(const p of trees){p.build();side.keep.add(p)}
// downland on the horizon
{const seg=140,V=[],I=[],C=[],a=new THREE.Color('#7f9a5e'),b=new THREE.Color('#93aebd');for(let i=0;i<=seg;i++){const t=i/seg*Math.PI*2,h=t=>1.2*Math.sin(t*2+1)+.8*Math.sin(t*5+2)+.5*Math.sin(t*9);for(const[r,y,k]of[[430,-45,0],[560,h(t)-5,.35],[760,h(t)+1.5,.75]]){V.push(Math.cos(t)*r,y,Math.sin(t)*r);const q=a.clone().lerp(b,k);C.push(q.r,q.g,q.b)}}
 for(let i=0;i<seg;i++)for(let j=0;j<2;j++){const p=i*3+j;I.push(p,p+1,p+3,p+1,p+4,p+3)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(V,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setIndex(I);g.computeVertexNormals();const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide,fog:false}));m.name='downs';OLDW.add(m)}
// karts
const livery=picture('data/blank.png',touch?8:16);
const inkPaint=s=>{const g=s.name==='k_decalv'?2:s.roughness<.5?1:0,q=s.color.clone(),h={};q.getHSL(h);if(!s.name.startsWith('k_decal'))q.setHSL(h.h,Math.min(1,h.s*1.15),h.l);const m=new THREE.MeshLambertMaterial({color:q,map:s.name.startsWith('k_decal')?livery:null,vertexColors:!!s.vertexColors,side:THREE.DoubleSide});
 m.onBeforeCompile=z=>{z.fragmentShader=z.fragmentShader.replace('#include <opaque_fragment>',`vec3 vd=normalize(vViewPosition),ld=directionalLights[0].direction;float hs=dot(normal,normalize(ld+vd)),rm=1.-abs(dot(normal,vd));outgoingLight+=vec3(1.,.97,.9)*${g===2?'.75*smoothstep(.955,.965,hs)':g?'.34*smoothstep(.972,.980,hs)':'0.'};outgoingLight+=vec3(.16,.17,.24)*smoothstep(.72,.76,rm)*step(.05,normal.y);\n#include <opaque_fragment>`)};m.customProgramCacheKey=()=>'ink'+g;return m};
const slim=ghost=>{const g=kartSrc.clone(true);for(const n of['body','wheel_fl','wheel_fr','axle_r','steer','driver','head','arms']){const o=g.getObjectByName(n),L=[];o.traverse(m=>{if(m.isMesh)L.push(m)});const B=new Map();
  for(const m of L){const a=m.material,dec=a.name.startsWith('k_decal'),k=ghost?'gold':dec?a.name:a.roughness<.5?'gloss':'matt',q=m.geometry.clone();for(const z of Object.keys(q.attributes))if(!['position','normal','uv'].includes(z))q.deleteAttribute(z);
    if(ghost||!dec){const c=a.color.clone();if(ghost)c.setScalar(a.color.getHSL({}).l<.12?.55:1);else{const h={};c.getHSL(h);c.setHSL(h.h,Math.min(1,h.s*1.15),h.l)}const v=new Float32Array(q.attributes.position.count*3);for(let i=0;i<v.length;i+=3){v[i]=c.r;v[i+1]=c.g;v[i+2]=c.b}q.setAttribute('color',new THREE.BufferAttribute(v,3))}(B.get(k)||B.set(k,{a,L:[]}).get(k)).L.push(q)}
  const G=new THREE.Group();G.name=n;G.position.copy(o.position);G.quaternion.copy(o.quaternion);G.scale.copy(o.scale);for(const[k,{a,L:Q}]of B){const m=new THREE.Mesh(mergeGeometries(Q),k.startsWith('k_decal')?a:Object.assign(new THREE.MeshStandardMaterial({color:'#ffffff',roughness:k==='gloss'?.3:.9,vertexColors:true}),{name:'merged'}));G.add(m)}o.parent.add(G);o.removeFromParent()}return g};
const AX=new THREE.Vector3(Math.cos(.62),-Math.sin(.62),0);
// shoulder, elbow and wrist as modelled (his left side; the right is the mirror), and the elbow angle needed to reach the wheel wherever it is turned
function armRig(wc){const S=[-.283,.418,.150],E=[-.110,.292,.262],W=[.151,.4171,.1574],v=a=>new THREE.Vector3(...a),u=v(E).sub(v(S)).normalize(),f=v(W).sub(v(E)).normalize(),n=u.clone().add(f).normalize(),m=[0,1,2,3].map(()=>new THREE.Matrix4()),q=new THREE.Quaternion(),A=new THREE.Matrix4();
  const mov=(M,a,b,to0,to1)=>{q.setFromUnitVectors(b.clone().sub(a).normalize(),to1.clone().sub(to0).normalize());M.makeRotationFromQuaternion(q);const p=a.clone().applyQuaternion(q);M.setPosition(to0.x-p.x,to0.y-p.y,to0.z-p.z)};
  const set=a=>{for(const k of[0,1]){const z=k?1:-1,s=v(S),e=v(E),w=v(W);s.z*=z;e.z*=z;w.z*=z;const L1=e.distanceTo(s),L2=w.distanceTo(e),w2=w.clone().sub(wc).applyAxisAngle(AX,a).add(wc),D=w2.clone().sub(s),d=Math.min(D.length(),L1+L2-.004),x=D.clone().normalize(),c=(L1*L1-L2*L2+d*d)/(2*d),h=Math.sqrt(Math.max(0,L1*L1-c*c)),x0=w.clone().sub(s).normalize(),pole=e.clone().sub(s);pole.addScaledVector(x0,-pole.dot(x0));pole.addScaledVector(x,-pole.dot(x)).normalize();
      const e2=s.clone().addScaledVector(x,c).addScaledVector(pole,h);mov(m[k*2],s,e,s,e2);mov(m[k*2+1],e,w,e2,w2)}};
  set(0);return{m,set,E,W,nE:n.toArray(),dF:f.toArray()}}
const mkKart=ghost=>{const g=slim(ghost),p={};g.traverse(o=>{if(o.isMesh){const s=o.material;if(ghost){o.material=new THREE.MeshLambertMaterial({color:new THREE.Color('#ffd257'),vertexColors:!!s.vertexColors,emissive:'#c98f12',transparent:true,opacity:.6});o.renderOrder=5}else{o.material=inkPaint(s);o.castShadow=true}}});
  if(!ghost)g.getObjectByName('driver').traverse(o=>{if(o.isMesh){o.material=o.material.clone();o.material.onBeforeCompile=()=>{};o.material.customProgramCacheKey=()=>'suit'}});
  // hands stay on the rim and the arms have real joints: the glove turns with the wheel, the elbow bends to reach it, and each half of the sleeve stays straight
  const wh={value:0},wc=g.getObjectByName('steer').position.clone(),AR=armRig(wc);g.getObjectByName('arms').traverse(o=>{if(!o.isMesh)return;const bend=s=>{s.uniforms.wh=wh;s.uniforms.wc={value:wc};s.uniforms.ub={value:AR.m};s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
uniform float wh;uniform vec3 wc;uniform mat4 ub[4];
vec3 turn(vec3 v,float a){vec3 k=vec3(${AX.x},${AX.y},0.);return v*cos(a)+cross(k,v)*sin(a)+k*dot(k,v)*(1.-cos(a));}
vec4 bone(vec3 p){float s=p.z<0.?-1.:1.;vec3 e=vec3(${AR.E.map(v=>v.toFixed(4)).join()}),n=vec3(${AR.nE.map(v=>v.toFixed(4)).join()}),w=vec3(${AR.W.map(v=>v.toFixed(4)).join()}),d=vec3(${AR.dF.map(v=>v.toFixed(4)).join()});e.z*=s;n.z*=s;w.z*=s;d.z*=s;return vec4(smoothstep(-.012,.012,dot(p-e,n)),smoothstep(-.022,.004,dot(p-w,d)),s,0.);}`).replace('#include <beginnormal_vertex>','vec4 bw=bone(position);int bi=bw.z<0.?0:2;vec3 objectNormal=normalize(mix(mix(mat3(ub[bi])*normal,mat3(ub[bi+1])*normal,bw.x),turn(normal,wh),bw.y));').replace('#include <begin_vertex>',`${'' /* the shadow pass has no normals, so it works the bones out again */}vec4 bv=bone(position);int bj=bv.z<0.?0:2;vec3 transformed=mix(mix((ub[bj]*vec4(position,1.)).xyz,(ub[bj+1]*vec4(position,1.)).xyz,bv.x),wc+turn(position-wc,wh),bv.y);`)};
    o.material=o.material.clone();o.material.onBeforeCompile=bend;const gk='arms'+(ghost?1:0);o.material.customProgramCacheKey=()=>gk;o.frustumCulled=false;if(!ghost){const d=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking});d.onBeforeCompile=bend;d.customProgramCacheKey=()=>'armsd';o.customDepthMaterial=d}});
  for(const n of['body','wheel_fl','wheel_fr','axle_r','steer','driver','head','arms','dash'])p[n]=g.getObjectByName(n);const root=new THREE.Group(),tilt=new THREE.Group();tilt.add(g);root.add(tilt);root.userData={p,tilt,wh,arm:AR,roll:0,spin:0};for(const n of['wheel_fl','wheel_fr'])p[n].rotation.order='YZX';scene.add(root);return root};
const me=mkKart(false);
let artSeg=0;if(ARTON){me.traverse(o=>{if(o.isMesh&&o.material.isMeshLambertMaterial){const m=o.material,h={};m.color.getHSL(h);o.userData.dark=!m.map&&!m.vertexColors&&h.l<.12}});{const P=me.userData.p;me.traverse(o=>{if(o.isMesh&&o.material.vertexColors)o.userData.gloss=o.material.customProgramCacheKey()==='ink1'?2:0});for(const k of['driver','arms'])P[k].traverse(o=>{if(o.isMesh)o.userData.gloss=5});P.steer.traverse(o=>{if(o.isMesh&&o.material.map)o.userData.gloss=5});for(const k of['wheel_fl','wheel_fr','axle_r'])P[k].traverse(o=>{if(o.isMesh&&!o.userData.gloss)o.userData.gloss=4});P.head.traverse(o=>{if(o.isMesh&&o.material.map)o.userData.gloss=3})}artSeg=ART.illustrate(me,me.userData.p,touch);me.add(ART.pool())}
// your own best lap, driving with you: a see-through gold kart. It thins out as you get close, so it never hides the corner
let ghost=null;const gMat=[];
function ghostLap(dt,run){const L=opt.ghost&&run&&lapOn&&prog>=0&&lapT>0?mine.L:null;if(!L||lapT>L.T+1){if(ghost)ghost.visible=false;return}
  if(!ghost){ghost=mkKart(true);ghost.traverse(o=>{if(o.isMesh&&!gMat.includes(o.material))gMat.push(o.material)});ghost.userData.p.dash.visible=false}
  const s=gIdx(Math.min(lapT,L.T-.001),L),p=T.pos(s,T.at(L.o,s)),v=T.at(L.v,s),i=Math.floor(s),f=((i%N)+N)%N,y0=L.y[f],h=y0+wrapA(L.y[(f+1)%N]-y0)*(s-i),a=T.pos(s-2,T.at(L.o,s-2)),b=T.pos(s+2,T.at(L.o,s+2)),c=T.pos(s+4,T.at(L.o,s+4)),h0=Math.atan2(b.y-a.y,b.x-a.x),k=wrapA(Math.atan2(c.y-p.y,c.x-p.x)-h0)/(2*T.ds);
  if(!Number.isFinite(p.x+p.y+h+v)){ghost.visible=false;return}
  pose(ghost,p.x,p.y,h,{hint:s,st:clamp(k*1.2,-.4,.4),spin:v*dt/.131,ay:clamp(k*v*v,-15,15),ax:0,k:.15,be:wrapA(h0-h)});
  const d=Math.hypot(cam.position.x-p.x,cam.position.z+p.y),e=Math.hypot(K.x-p.x,K.y-p.y),o=.62*clamp((d-1.6)/2.6,0,1)*clamp((e-.5)/2.2,0,1);ghost.visible=o>.02;for(const m of gMat){m.opacity=o;m.depthWrite=o>.4}}
// live dash on the wheel
const dc=document.createElement('canvas');dc.width=256;dc.height=150;const dx2=dc.getContext('2d'),dt2=new THREE.CanvasTexture(dc);dt2.flipY=false;dt2.colorSpace=THREE.SRGBColorSpace;{const d=me.userData.p.dash,m=d.isMesh?d:d.children[0];m.material=new THREE.MeshBasicMaterial({map:dt2});m.castShadow=false}
let dashT=0;function dash(dt,d){dashT-=dt;if(dashT>0)return;dashT=.1;const x=dx2;x.fillStyle='#b9c7b0';x.fillRect(0,0,256,150);x.fillStyle='#15181a';x.fillRect(0,0,256,26);const n=Math.round(clamp((K.rpm-3600)/2700,0,1)*8);for(let i=0;i<8;i++){x.beginPath();x.arc(24+i*29.7,13,8,0,7);x.fillStyle=i<n?(i<4?'#4be07a':i<6?'#ffd23e':'#ff4a3d'):'#33393c';x.fill()}
  x.fillStyle='#14181a';x.textAlign='center';x.font='800 58px Archivo,Arial,sans-serif';x.fillText(lapOn?lapT.toFixed(1):'–',128,86);x.font='700 25px Archivo,Arial,sans-serif';x.textAlign='left';x.fillText(Math.round(Math.hypot(K.vx,K.vy)*2.237)+' mph',12,136);x.textAlign='right';if(d!=null)x.fillText(sgn(d),246,136);else if(best)x.fillText('best '+best.toFixed(2),246,136);dt2.needsUpdate=true}

// ---------- input ----------
const key={},pad={steer:0,brake:0,go:0};
const typing=e=>/^(INPUT|TEXTAREA)$/.test(e.target?.tagName||'');
addEventListener('keydown',e=>{if(typing(e))return;const k=e.key.toLowerCase();if(/^arrow| /.test(k)&&mode==='run')e.preventDefault();if(e.repeat)return;key[k]=1;if(0){opt.view=opt.view==='chase'?'onboard':'chase';store.set('view',opt.view);sets()}});
addEventListener('keyup',e=>key[e.key.toLowerCase()]=0);const letGo=()=>{sid=bid=gid=null;pad.steer=pad.brake=pad.go=0;$('steer').firstElementChild.style.transform='';ped()},drop=()=>{for(const k in key)key[k]=0;letGo()};addEventListener('blur',drop);addEventListener('pagehide',drop);
let sid=null,sx=0,bid=null,gid=null;
const c=$('c'),box=id=>{const q=$(id).getBoundingClientRect();if(!q.width)return null;const a=gp({clientX:q.left,clientY:q.top}),b=gp({clientX:q.right,clientY:q.bottom});return{l:Math.min(a.x,b.x),r:Math.max(a.x,b.x),t:Math.min(a.y,b.y)}},inBox=(id,p,m)=>{const q=box(id);return q&&p.x>q.l-m&&p.x<q.r+m&&p.y>q.t-90};
const tilting=()=>tilt.on&&opt.ctl==='tilt';
// thumb steering starts wherever the thumb lands; pedals sit on the right. With tilt, the left side is the brake and the right side is the throttle, as in the kart
const slide=new Brake(),brk0=(e,p)=>{if(bid!=null)return;bid=e.pointerId;slide.down(p.y,SH);pad.brake=slide.v};
c.addEventListener('pointerdown',e=>{if(mode!=='run'||e.pointerType==='mouse')return;if(e.isPrimary)letGo();try{c.setPointerCapture(e.pointerId)}catch{}const p=gp(e);
  if(tilting()){if(opt.pedal==='man'&&p.x>SW/2){gid=e.pointerId;pad.go=1}else brk0(e,p)}
  else if(inBox('brake',p,5)||opt.pedal==='auto'&&p.x>SW*.7)brk0(e,p);else if(opt.pedal==='man'&&(inBox('go',p,14)||p.x>SW*.7)){gid=e.pointerId;pad.go=1}else if(sid==null){sid=e.pointerId;sx=p.x;mv(e)}ped()});
const mv=e=>{if(e.pointerId===bid){slide.move(gp(e).y);pad.brake=slide.v;ped();return}if(e.pointerId!==sid)return;const w=travelPx(SW,SH,opt.feel),d=sx-gp(e).x;pad.steer=clamp(d>0?d/Math.max(56,Math.min(w,sx-8)):d/w,-1,1);$('steer').firstElementChild.style.transform=`translateX(${-pad.steer*($('steer').clientWidth/2-36)}px)`};
// a held thumb is a pedal, not somebody choosing text: stops the iPhone's magnifying glass and its copy menu while driving
c.addEventListener('touchstart',e=>{if(mode==='run'&&e.cancelable)e.preventDefault()},{passive:false});for(const k of['selectstart','contextmenu'])document.addEventListener(k,e=>{if(!typing(e)&&touch)e.preventDefault()});
c.addEventListener('pointermove',mv);const upp=e=>{if(e.pointerId===sid){sid=null;pad.steer=0;$('steer').firstElementChild.style.transform=''}if(e.pointerId===bid){bid=null;slide.up_();pad.brake=0}if(e.pointerId===gid){gid=null;pad.go=0}ped()};c.addEventListener('pointerup',upp);c.addEventListener('pointercancel',upp);
const ped=()=>{$('brake').classList.toggle('on',bid!=null);$('brake').style.setProperty('--p',pad.brake.toFixed(3));$('go').classList.toggle('on',!!pad.go)};
const stick=new Stick(),rest={};let ks=0,kb=0,auto=null;const inp={steer:0,thr:0,brk:0};
function read(dt){
  if(auto){auto(inp);return}
  const l=key.arrowleft||key.a?1:0,r=key.arrowright||key.d?1:0,w=l-r,kr=w?(w*ks<0?7:2.8):5;ks+=clamp(w-ks,-dt*kr,dt*kr);
  let st=ks,th=key.arrowup||key.w?1:0,br=kb=keyBrake(kb,key.arrowdown||key.s,key[' '],dt);
  if(touch){st=clamp(st+(tilting()?tilt.raw(RANGE[opt.feel]):pad.steer),-1,1);br=Math.max(br,pad.brake);if(opt.pedal==='auto')th=br>.02?0:1;else th=Math.max(th,pad.go)}
  // a stick or pedal only counts once it has been seen at rest: pedals, handbrakes and some wheels sit at one end when nobody touches them
  for(const g of navigator.getGamepads?.()||[]){if(!g||!g.connected||g.axes.length<2)continue;const q=rest[g.index]??={ax:false,b:{}};if(Math.abs(g.axes[0])<.25)q.ax=true;const bt=i=>{const x=g.buttons[i]?.value||0;if(x<.15)q.b[i]=true;return q.b[i]?x:0};
    if(!q.ax)continue;const a=-g.axes[0];if(Math.abs(a)>.07)st=clamp(a,-1,1);th=Math.max(th,bt(7),bt(0));br=Math.max(br,bt(6),bt(1)*.8);break}
  inp.steer=stick.step(dt,st,K.P,K.vx,opt.feel);inp.thr=th;inp.brk=br;
}

// ---------- lap ----------
const K=SLIP?new SlideKart(GAME_KART,TUNE.honda[SLIP]):new Kart(WET?WX.wetKart(GAME_KART):SUNNY?{...GAME_KART,mu:GAME_KART.mu*1.08,brakeMax:GAME_KART.brakeMax*1.05,lock:1.06}:GAME_KART),snd=new Sound(),// one of the menu tunes at random each time the game is opened, never the same one twice running
  TUNES=[['data/menu.mp3','Paddock Lounge',64],['data/lofi.mp3','Rain on the Visor',73.84614512],['data/jungle.mp3','Esses After Dark',69.81818594]],pickT=(()=>{const l=store.get('tune',-1),o=[0,1,2].filter(i=>i!==l),i=window.CLAY_TUNE??(WET?1:o[Math.floor(Math.random()*o.length)]);store.set('tune',i);return TUNES[i]})(),
  tune={on:false,told:true,play(){},fetch(){},stop(){}};snd.raining=WET||(()=>{try{return localStorage.getItem('raw.clay.cond.cp')==='"wet"'}catch(e){return false}})();snd.on=opt.sound;tune.on=opt.music;if(opt.music)tune.fetch();
// Music starts with the opening screen. Browsers keep a page silent until it is touched, so any touch or key counts, even while the track is still loading
const vc=voice(snd,{track:'cp'});
const wake=()=>{if(mode==='run')return;snd.start();const go=()=>{if(mode!=='run'&&mode!=='pause')tune.play(MV)};snd.cx?.state==='running'?go():snd.cx?.resume?.().then(go,()=>{})};for(const k of['pointerup','touchend','keydown'])addEventListener(k,e=>{if(!tune.told)wake()},{capture:true,passive:true});

// no lap quicker than this can be real (the online board has the same floor). Anything stored below it was typed in, so it is thrown away
const TMIN=36.5;try{for(const k of Object.keys(localStorage)){if(!k.startsWith(KEEP)||!/^(best|mylap|blap2|laps)(@|$)/.test(k.slice(KEEP.length)))continue;let v=null;try{v=JSON.parse(localStorage.getItem(k))}catch(e){}
  if(k===KEEP+'laps'){if(Array.isArray(v)&&v.some(x=>!(x?.t>=TMIN*1000)))store.set('laps',v.filter(x=>x?.t>=TMIN*1000))}else{const t=v&&typeof v==='object'?v.T:v;if(v!=null&&!(t>=TMIN))localStorage.removeItem(k)}}}catch(e){}
// whoever is driving: each nickname keeps its own best lap and sectors, so two people can share a phone
let nick=store.get('nick','');const pk=k=>nick?k+'@'+nick.toLowerCase():k,pget=(k,d)=>store.get(pk(k),d),pset=(k,v)=>store.set(pk(k),v);
let mode='load',prog=0,lapT=0,tot=0,lapOn=false,valid=true,sIdx=0,secs=[],last=null,best=pget('best',null),prevSim=null,cnt=0,clock=0,noteT=0,offT=0,real=0,why='',stuck=0,rough=0,bestLap=pget('bestSec',null);
const START=N-150,BOX=(()=>{const q=781.6-1.12/(D.len/N),p=T.pos(q,-1.92);return{x:p.x,y:p.y,h:T.heading(q)}})();let boxed=false;
const LR=[],LG=[];{const mat=()=>{const m=new THREE.ShaderMaterial({vertexShader:'varying vec3 p;void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',fragmentShader:'precision highp float;uniform vec3 col;varying vec3 p;void main(){float L=max(col.r,max(col.g,col.b));if(L<.2)discard;gl_FragColor=vec4(col*(.6+9.*smoothstep(.15,.6,L))+vec3(.25)*smoothstep(.15,.6,L),length(cameraPosition-p)/64.);}',uniforms:{col:{value:new THREE.Color('#000000')}},side:THREE.DoubleSide});m.color=m.uniforms.col.value;m.userData.raw=1;return m},g=new THREE.CircleGeometry(.112,20),x0=27.3,y0=-23.2,a=Math.PI-.10,c=Math.cos(a),s=Math.sin(a);
 for(const[L,h]of[[LR,3.53],[LG,3.18]])for(const u of[6.80,7.28,7.76]){const m=mat(),o=new THREE.Mesh(g,m);o.name='startlamp';o.userData.keep=1;o.position.set(x0+c*u+s*.352,gz(x0,y0)-.115+h,-(y0+s*u-c*.352));o.rotation.y=a;scene.add(o);L.push(m)}}
const lampSet=k=>{LR.forEach((m,i)=>m.color.set(i<k?'#ff2a1c':'#000000'));LG.forEach(m=>m.color.set(k<0?'#12f0a0':'#000000'))};
// your own best lap, kept in this browser: time, distance from the centre, speed and heading at every metre
const lapOf=k=>{const g=pget(k,null);return g&&g.k===1&&g.t?.length===N&&g.T>20?{T:g.T,t:g.t.map(x=>x/1000),o:g.o.map(x=>x/100),v:g.v.map(x=>x/100),y:g.y.map(x=>x/1000)}:null};
const mine={get L(){return this._!==undefined?this._:this._=lapOf('mylap')},
  // the best lap set since the online leaderboard was last cleared: the only one it is ever sent (24 December 2026)
  get B(){return this.b_!==undefined?this.b_:this.b_=lapOf('blap2')},
  R:{i:-1,t:new Float64Array(N),o:new Float32Array(N),v:new Float32Array(N),y:new Float32Array(N)},
  put(p0,p1,t1,off){const R=this.R;for(let k=R.i+1;k<N&&k<=p1;k++){R.t[k]=t1-H*(p1>p0?clamp((p1-k)/(p1-p0),0,1):0);R.o[k]=off;R.v[k]=Math.hypot(K.vx,K.vy);R.y[k]=K.yaw;R.i=k}},
  keep(T_){const R=this.R;const a=this.L&&this.L.T<=T_,b=this.B&&this.B.T<=T_;if(R.i<N-2||(a&&b))return;for(let k=R.i+1;k<N;k++){R.t[k]=T_;R.o[k]=R.o[R.i];R.v[k]=R.v[R.i];R.y[k]=R.y[R.i]}const q=(a,m)=>Array.from(a,x=>Math.round(x*m));const g={k:1,T:T_,t:q(R.t,1000),o:q(R.o,100),v:q(R.v,100),y:q(R.y.map(wrapA),1000)};if(!a){pset('mylap',g);this._=undefined}if(!b){pset('blap2',g);this.b_=undefined}}};
// the gap you see while driving is to your own best lap; until you have one there is no gap to show
const GX=()=>mine.L||Gh;
const Gt=(s,g=GX())=>{const i=((s%N)+N)%N,f=Math.floor(i),a=g.t[f],b=f+1<N?g.t[f+1]:g.T;return a+(b-a)*(i-f)};
const gIdx=(t,g=GX())=>{t=((t%g.T)+g.T)%g.T;let a=0,b=N;while(b-a>1){const m=(a+b)>>1;g.t[m]<=t?a=m:b=m}const x=g.t[a],y=a+1<N?g.t[a+1]:g.T;return a+(t-x)/Math.max(1e-6,y-x)};
if(SLIP){K.map=wetMap(D,T);K.deep=(x,y)=>{const r=HC?.rain;return r?clamp((r.water(x,-y)-r.level)/.050,0,1):0}}   // the puddles you can see are the puddles you hit
function place(s,v){if(SLIP)v*=SLIP==='wets'?.80:.70;const o=T.at(Gh.o,s),p=T.pos(s,o),q=T.pos(s+2,T.at(Gh.o,s+2));K.reset(p.x,p.y,Math.atan2(q.y-p.y,q.x-p.x),v);hint=((s%N)+N)%N;acc=0;ks=0;stick.reset()}
let asking=false;
const full=()=>{const d=document,e=d.documentElement;if(touch&&!d.fullscreenElement&&!navigator.standalone)try{e.requestFullscreen?.({navigationUI:'hide'})?.catch?.(()=>{})}catch(x){}};   // iPads and Android phones can; Safari on an iPhone can't
async function go(){if(asking)return;if(!nick){who(true);return}snd.start();if(touch&&opt.ctl==='tilt'&&!tilt.on){asking=true;const w=tilt.start();full();const ok=await w;asking=false;if(!ok){noTilt=true;sets()}}else full();const first=mode==='menu';if(mode==='pause'&&!restartOnly)resume();else{restartOnly=false;wipe(()=>start(first))}}
let wiping=false;function wipe(f){f?.();return;if(calm||window.CLAY_QUICK){f?.();return}if(wiping)return;wiping=true;const w=$('wipe');w.hidden=false;w.classList.remove('go');void w.offsetWidth;w.classList.add('go');setTimeout(()=>{try{f?.()}finally{wiping=false}},f?400:0);setTimeout(()=>{if(!wiping)w.hidden=true},950)}
let noTilt=false,upT=0;
const hints=firstGo(store);
const P1=[64.93,36.2],GA=Math.atan2(-.848,-.53);let outLap=false;
function start(grid=false){snd.start();tune.play(0);$('now').hidden=true;outLap=grid&&opt.from==='pits';boxed=grid&&!outLap&&opt.from!=='fly';if(HC)HC.lights=boxed;runT=0;fpsT=fpsN=0;lapOn=false;
  if(outLap){K.reset(P1[0],P1[1],GA,0);hint=T.find(P1[0],P1[1]).i;hint=((hint%N)+N)%N;acc=0;ks=0;stick.reset();prog=hint-N;lapT=0}
  else if(boxed){K.reset(BOX.x,BOX.y,BOX.h,0);hint=((T.find(BOX.x,BOX.y,N-12).i%N)+N)%N;acc=0;ks=0;stick.reset();prog=hint-N;lapT=0}
  else{place(START,T.at(Gh.v,START));prog=START-N;lapT=Gt(START,Gh)-Gh.T}
  valid=true;why='';real=0;secs=[];sIdx=0;last=null;cnt=2.09;beeped=0;note(outLap?'Out lap. The clock starts at the line':'',6);$('delta').textContent='';$('delta').lt='';$('menu').hidden=true;$('hud').hidden=false;mode='run';tyresIn();snapCam=true;marks.count=mi=0;lastM.fill(null);layout()}
const MV=.62;function pause(){const lost=lapOn&&prog>=0&&mode==='run';if(lost&&valid){valid=false;why='pause'}mode='pause';tune.play(MV*.55,true);$('ttl').innerHTML='<span>Paused</span>';$('wx').hidden=$('tod').hidden=$('trk').hidden=true;$('say').innerHTML=(lost?'This lap won’t count now. The next one will. ':'')+sayBest();$('play').textContent='Carry on';$('restart').hidden=$('home').hidden=false;panel(false);$('menu').hidden=false;$('hud').hidden=true;boardBtn();drvBtn();$('play').focus({preventScroll:true})}
function resume(){snd.start();tune.play(0);$('menu').hidden=true;$('hud').hidden=false;mode='run';cnt=Math.max(cnt,1.39);beeped=0;layout()}
let MSG='';const note=(h,t=4)=>{MSG=h;noteT=t};
// targets
const MED=SLIP?(SLIP==='wets'?[['Gold',46],['Silver',48.5],['Bronze',52.5]]:[['Gold',52],['Silver',55],['Bronze',60]]):SUNNY?[['Gold',39.2],['Silver',40.9],['Bronze',44]]:WET?[['Gold',44.2],['Silver',46.5],['Bronze',50.5]]:[['Gold',39.5],['Silver',41.5],['Bronze',45]],medal=t=>t==null?null:MED.find(m=>t<=m[1])?.[0]||null,target=t=>{const m=medal(t),i=MED.findIndex(q=>q[0]===m);return m==='Gold'?null:MED[(i<0?3:i)-1]};
const sayBest=()=>{const m=medal(best),n=target(best);return(best?`Your best is <b>${fmt(best)}</b>${m?` <b class="med ${m.toLowerCase()}">${m}</b>`:''}. `:'')+(n?`${n[0]} is <b>${fmt(n[1])}</b>.`:'')};
// ---------- sector times: colours as on live timing. Green: your own best. Purple: the best by anybody on this device. Gold: the best by anybody on the online leaderboard, once there is one
const secR=[null,null,null],ses=[1e9,1e9,1e9],rSec=()=>{const g=mine.L;if(!g)return null;const a=Gt(D.sect[0]*N,g),b=Gt(D.sect[1]*N,g);return[a,b-a,g.T-b]};let all=null,topSec=store.get('topSec',bestLap);
function secDone(i,m){const pb=Math.min(bestLap?.[i]??1e9,ses[i]),dev=Math.min(topSec?.[i]??1e9,ses[i]),r=rSec(),c=!valid?'void':all?.[i]&&m<Math.min(all[i]/1000,ses[i])-1e-6?'gold':m<dev-1e-6?'pur':m<pb-1e-6?'grn':'slo';secR[i]={m,c,d:r?m-r[i]:null,at:clock2};if(valid)ses[i]=Math.min(ses[i],m)}
const secE=[...document.querySelectorAll('#sec>div')].map(e=>({e,t:e.querySelector('b'),d:e.querySelector('em'),f:e.querySelector('i')}));
const secB=$('sec');function secHud(){const on=lapOn&&prog>=0;if(secB.hidden===on)secB.hidden=!on;const cuts=[0,D.sect[0]*N,D.sect[1]*N,N];secE.forEach((q,i)=>{const live=on&&i===sIdx,r=secR[i];let c,a,b='',f=0;
  if(live){const t0=i?secs[i-1]:0,g=GX(),el=lapT-t0,k=clamp((prog-cuts[i])/(cuts[i+1]-cuts[i]),0,1),ref=Gt(Math.min(prog,N-.01),g)-(i?Gt(cuts[i],g):0),has=k>.04&&mine.L;f=k;a=el.toFixed(1);const d=el-ref;b=has?sgn(d):'';c='live '+(has?d<0?'up':'dn':'')+(valid?'':' void')}
  else if(r){a=r.m.toFixed(3);b=r.d==null?'':sgn(r.d);c=r.c+(r.d<0?' neg':'')+(on&&i>sIdx?' old':'')+(clock2-r.at<.5?' hit':'')}else{a='–';c='wait'}
  if(q.lc!==c){q.lc=c;q.e.className=c}if(q.la!==a){q.la=a;q.t.textContent=a}if(q.lb!==b){q.lb=b;q.d.textContent=b}if(live||q.lf){q.f.style.transform=`scaleX(${f.toFixed(3)})`;q.lf=live}})}
// every clean lap goes in the list with the driver's nickname: the quickest fifty stay, in this browser only, until there is a database for them
function logLap(t,q){const T_=Math.floor(t*1000+1e-6),L=store.get('laps',[]),a=q.length>=3?Math.round(q[0]*1000):0,b=q.length>=3?Math.round(q[1]*1000):0,e={n:nick,t:T_,s:a?[a,b-a,T_-b]:null,d:Date.now()};L.push(e);L.sort((x,y)=>x.t-y.t||x.d-y.d);const i=L.indexOf(e);store.set('laps',L.filter((x,k)=>k<50||L.findIndex(y=>nameKey(y.n||'')===nameKey(x.n||''))===k));return i+1}   // every driver's best stays, however far down
function setNick(n){const first=!nick;if(nick&&n.toLowerCase()===nick.toLowerCase()){nick=n;store.set('nick',n);return false}
  const old=first?['best','bestSec','mylap'].map(k=>[k,store.get(k,null)]):[];nick=n;store.set('nick',n);
  if(first&&old[0][1]!=null&&pget('best',null)==null){for(const[k,v]of old)if(v!=null)pset(k,v);if(!store.get('laps',[]).length)store.set('laps',[{n,t:Math.floor(old[0][1]*1000+1e-6),s:null,d:Date.now()}])}
  for(const[k]of old)try{localStorage.removeItem('raw.clay.'+k)}catch(e){}
  store.set('drivers',[n,...store.get('drivers',[]).filter(x=>x.toLowerCase()!==n.toLowerCase())].slice(0,6));
  best=pget('best',null);bestLap=pget('bestSec',null);mine._=mine.b_=undefined;board?.who(nick);sendBest();ses.fill(1e9);secR.fill(null);record();return true}
// the quickest lap goes up on the board over the line, and the quickest dozen run along the bottom of the start screen
const bestEach=()=>{const seen=new Set();return store.get('laps',[]).slice().sort((x,y)=>x.t-y.t||x.d-y.d).filter(x=>{const k=nameKey(x.n||'');return!seen.has(k)&&!!seen.add(k)})};
const topLaps=()=>online||bestEach();let online=null;   // null until the online board has been read; an empty one stays empty
function record(){const L=topLaps();lineBoard(L[0]);const S=(a,b,c)=>{const s=document.createElement('span');s.append(a);if(b){const e=document.createElement('b');e.textContent=b;s.append(' ',e)}return s},it=[];
  if(L.length){it.push(['Fastest laps']);for(const[i,x]of L.slice(0,12).entries())it.push([`${i+1}. ${x.n||'No name'}`,tms(x.t)])}else it.push(['No laps yet'],['Set the first one']);
  if(L.length<5)it.push(['Clay Pigeon Raceway'],['815 metres'],['Honda Cadet 200']);
  const k=$('tick');k.replaceChildren(...[0,1].map(()=>{const p=document.createElement('p');p.append(...it.map(q=>S(...q)));p.style.animationDuration=Math.max(16,it.length*3.2)+'s';return p}))}
const WHY={slow:'Game running too slowly, lap not counted',pause:'Paused, lap not counted',back:'Back on track, lap not counted'};
function line(at){ // crossed the start line, `at` seconds ago
  if(lapOn){const t=lapT-at;secs.push(t);last=t;if(valid&&Math.abs(real-lapT)>Math.max(.4,lapT*.02)){valid=false;why='slow'}if(valid&&t<TMIN)valid=false;if(secs.length>=3)secDone(2,t-secs[1]);window.RAWBRIDGE.lap({time:t,secs:secs.slice(),valid:!!valid&&prog>N*.98,prev:best,sb:bestLap&&bestLap.slice(),ref:rSec()});
    if(valid&&prog>N*.98){let h=`<span>Last lap ${fmt(t)}</span>`,cue='lap';
      if(secs.length>=3){const s=[secs[0],secs[1]-secs[0],t-secs[1]],b=bestLap;bestLap=b?b.map((x,i)=>Math.min(x,s[i])):s;pset('bestSec',bestLap);topSec=topSec?topSec.map((x,i)=>Math.min(x,s[i])):s;store.set('topSec',topSec)}
      const place=logLap(t,secs);mine.keep(t);sendBest();const was=medal(best);if(best==null||t<best){best=t;pset('best',t);const m=medal(t);cue=m&&m!==was?'grand':'best';h+=m&&m!==was?`<span class="med ${m.toLowerCase()}">${m}!</span>`:'<span>Your best yet</span>';if(place>1)flash(m&&m!==was?m+'!':fmt(t))}if(online?!online.length||Math.floor(t*1000+1e-6)<online[0].t:place===1){cue='grand';h+='<span>Fastest lap of all</span>';flash('Fastest lap!');record()}snd.cue(cue);note('',0)}
    else note(WHY[why]||'Off track, lap not counted',why==='slow'?8:5)}
  lapOn=true;lapT=at;real=at;why='';mine.R.i=-1;prog-=lapOn&&prog>=N?N:0;if(prog>N*.5)prog-=N;valid=true;secs=[];sIdx=0}
function rescue(){if(lapOn&&valid)snd.cue('void');place(Math.floor(((prog%N)+N)%N),7);valid=false;why='back';note(lapOn?'Back on track, lap not counted':'Back on track',4);snapCam=true}
let ft=0,beeped=0;const flash=s=>{const b=$('big');b.textContent=s;b.className='num on small';ft=2.2};

let acc=0;const H=1/480;
// new slicks: glossy and very slippery off the dummy grid. They start to scrub in from halfway round the out lap and are matte black, with all their grip, before the line.
// Only ever on the out lap: every timed lap has the same grip for everybody
let scrub=1,wasIn=true;const MU0=K.P.mu,MR0=K.P.muR;
function tyresIn(){if(SLIP)return;if(WET){ART.artU.shine.value=1;return}const x=outLap&&!lapOn&&prog<0?clamp((prog/N+.52)/.44,0,1):1;scrub=x*x*(3-2*x);const g=scrub*.9+.1*clamp((prog/N+1.1)/.6,0,1);K.P.mu=MU0*lerp(.75,1,x>=1?1:g);K.P.muR=MR0*lerp(.95,1,scrub);ART.artU.shine.value=1-scrub;const now=x>=1;if(now&&!wasIn&&mode==='run')note('Tyres warm. The next lap counts',5);wasIn=now}
function sim(dt){
  tyresIn();  acc+=Math.min(dt,.15);let n=0;
  while(acc>=H){acc-=H;n++;read(H);if(n%6===1){K.grade=slope(K.x,K.y);const c=Math.cos(K.yaw),s=Math.sin(K.yaw),d=1.8,cv=(gz(K.x+c*d,K.y+s*d)+gz(K.x-c*d,K.y-s*d)-2*gz(K.x,K.y))/(d*d);K.lf=clamp(1+K.vx*K.vx*cv/9.81,.72,1.32)} // crests lighten the kart, dips press it down
    K.step(H,inp,surfAt);
    const f=T.find(K.x,K.y,hint);let d=f.i-hint;if(d>N/2)d-=N;if(d<-N/2)d+=N;hint=((f.i%N)+N)%N;const p0=prog;prog+=d;lapT+=H;if(lapOn&&prog>=0)mine.put(p0,prog,lapT,f.off);
    if(p0<0&&prog>=0&&!lapOn)line(clamp((prog)/Math.max(1e-4,d),0,1)*H);else if(p0<N&&prog>=N)line(clamp((prog-N)/Math.max(1e-4,d),0,1)*H);
    if(lapOn){while(sIdx<2&&prog>=D.sect[sIdx]*N){secs.push(lapT);const m=lapT-(sIdx?secs[sIdx-1]:0);secDone(sIdx,m);sIdx++}}
    const e=f.off>0?f.off-T.at(D.l,hint):-f.off-T.at(D.r,hint);
    const al=(f.off>0?allow.L:allow.R)[Math.floor(hint)];if(e>al+.62&&lapOn&&valid&&K.vx>2){valid=false;why='';snd.cue('void');note(f.off>0&&K.x>70&&K.y>76?'Into the pits':'Off track, lap not counted',4)}
    if(n===1){if(K.x>74&&K.y>58&&K.y<81)inLap=1;else if(inLap&&K.x>56&&K.x<82&&K.y>22&&K.y<57&&Math.abs(K.vx)<.7){if(inLap++>45){inLap=0;note('Back on the dummy grid. Session over',9)}}else if(K.x<50)inLap=0}
    if(n%4===0)hit();if(K.surf.includes('sausage')&&hop<=0&&K.vx>4){hopV=Math.min(1.05,K.vx*.06);hop=.001;shake=Math.max(shake,.45)}
    if(Math.abs(f.off)>34){rescue();break}
  }
  const slow=Math.hypot(K.vx,K.vy)<1.2&&(inp.thr>.5);stuck=slow?stuck+dt:0;if(stuck>1.6){stuck=0;rescue()}
}
let inLap=0,since=9,held=0;const KNOCK={x:0,y:0};function hit(){
  const dt=H*4,S=cell.get(ck(K.x,K.y));since+=dt;if(since>.35)held=0;if(!S)return;const cs=Math.cos(K.yaw),sn=Math.sin(K.yaw);let on=false;
  for(const s of S)for(const q of[.5,-.45]){const px=K.x+cs*q,py=K.y+sn*q,dx=s[2]-s[0],dy=s[3]-s[1],t=clamp(((px-s[0])*dx+(py-s[1])*dy)/(dx*dx+dy*dy),0,1),nx=px-s[0]-dx*t,ny=py-s[1]-dy*t,d=Math.hypot(nx,ny),r=.82;
    if(d<r&&d>1e-4){const ux=nx/d,uy=ny/d;K.x+=ux*(r-d);K.y+=uy*(r-d);const c0=Math.cos(K.yaw),s0=Math.sin(K.yaw);let wx=K.vx*c0-K.vy*s0,wy=K.vx*s0+K.vy*c0;const vn=wx*ux+wy*uy;if(vn<0){const into=-vn,fresh=since>.09,V=Math.hypot(wx,wy),ox=wx,oy=wy,hard=s[4]?1:0;on=true;
      if(fresh||into>1.2)snd.cue('hit',into,hard);
      const h=T.heading((hint+3)%N),t0=-uy*wx+ux*wy,g=(Math.abs(t0)>.45*V?t0:-uy*Math.cos(h)+ux*Math.sin(h))<0?-1:1,mu=hard?1:1.3;
      const sp=Math.max(Math.abs(t0)-(into<5?into*.46:2.3+(into-5)*.30)*mu-dt*.8*mu*clamp(V/5,0,1),inp.thr>.1?Math.min(2.4,Math.max(0,held-.28)*4):0),ax=-uy*g,ay=ux*g,off=Math.min(.06,into*.012);wx=ax*sp+ux*off;wy=ay*sp+uy*off;
      if(q>0){const e=wrapA(Math.atan2(ay,ax)-K.yaw),z=dt*60;K.yaw+=e*Math.min(.5,z*(Math.abs(e)>1.1?.022+.050*Math.min(1,held*1.5):.045+.06*Math.min(1,into/4)))}
      {const c2=Math.cos(K.yaw),s2=Math.sin(K.yaw);K.vx=wx*c2+wy*s2;K.vy=-wx*s2+wy*c2;K.U=Math.max(0,K.vx);K.r*=.6;
       if(into>.5){KNOCK.x+=(wx-ox)*c2+(wy-oy)*s2;KNOCK.y+=-(wx-ox)*s2+(wy-oy)*c2;shake=Math.max(shake,Math.min(.55,into*.075))}else shake=Math.max(shake,Math.min(.10,.02+into*.12))}}}}
  if(on){held+=since<.2?since:0;since=0}
}

// ---------- marks on the road, smoke, dust ----------
const MK=900,mkG=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),marks=new THREE.InstancedMesh(mkG,new THREE.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:.62,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),MK);marks.frustumCulled=false;marks.renderOrder=3;marks.count=0;scene.add(marks);
const o3=new THREE.Object3D();o3.rotation.order='YZX';const c3=new THREE.Color();let mi=0;const lastM=[null,null,null,null];
function mark(w,x,y,on,col,wd){const p=lastM[w];if(!on){lastM[w]=null;return}if(!p){lastM[w]={x,y};return}const dx=x-p.x,dy=y-p.y,l=Math.hypot(dx,dy);if(l<.14)return;if(l>1.6){lastM[w]={x,y};return}
  {const a=gz(p.x,p.y),b=gz(x,y);o3.position.set((x+p.x)/2,(a+b)/2+.021,-(y+p.y)/2);o3.rotation.set(0,Math.atan2(dy,dx),Math.atan2(b-a,l))}o3.scale.set(l*1.12,1,wd);o3.updateMatrix();marks.setMatrixAt(mi,o3.matrix);marks.setColorAt(mi,c3.set(col));mi=(mi+1)%MK;marks.count=Math.max(marks.count,mi||MK);marks.instanceMatrix.needsUpdate=true;marks.instanceColor.needsUpdate=true;lastM[w]={x,y}}
{const L=[],[dl,dv]=D.dry||[D.line,D.lineV];for(let i=0;i<N;i++){const a=dv[i],b=dv[(i+9)%N],h0=T.heading(i),h1=T.heading(i+6),tn=Math.abs(wrapA(h1-h0));if(a-b<.35&&tn<.17)continue;for(const o of[-.47,.47]){if(Math.sin(i*1.7+o*9)<-.35)continue;const w=Math.sin(i*.31)*.22+Math.sin(i*.11)*.25;L.push([i,dl[i]+o+w])}}
 const I=new THREE.InstancedMesh(mkG,new THREE.MeshBasicMaterial({color:'#23212c',transparent:true,opacity:.30,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}),L.length);I.renderOrder=2;I.visible=!ARTON;I.frustumCulled=false;L.forEach(([i,o],j)=>{const p=T.pos(i,o),q=T.pos(i+1.25,o);{const a=gz(p.x,p.y),b=gz(q.x,q.y);o3.position.set((p.x+q.x)/2,(a+b)/2+.019,-(p.y+q.y)/2);o3.rotation.set(0,Math.atan2(q.y-p.y,q.x-p.x),Math.atan2(b-a,Math.hypot(q.x-p.x,q.y-p.y)))}o3.scale.set(Math.hypot(q.x-p.x,q.y-p.y)*1.02,1,.13+.05*Math.sin(i));o3.updateMatrix();I.setMatrixAt(j,o3.matrix)});scene.add(I)}
// tyre smoke and dust: soft brushed wisps that always face you; clods of grass stay solid. fk: how far through its life, a number of its own, 1 for a clod
const PF=(touch?90:170),puffG=new THREE.PlaneGeometry(2,2);{const P=puffG.attributes.position,q=new Float32Array(P.count*3);for(let i=0;i<P.count;i++)q[i*3+1]=1;puffG.setAttribute('normal',new THREE.BufferAttribute(q,3))}
const pfK=new THREE.InstancedBufferAttribute(new Float32Array(PF*3),3);pfK.setUsage(THREE.DynamicDrawUsage);puffG.setAttribute('fk',pfK);
const puffM=new THREE.MeshLambertMaterial({color:'#ffffff',transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendEquation:THREE.AddEquation,blendSrc:THREE.SrcAlphaFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneMinusSrcAlphaFactor});
puffM.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 fk;varying vec3 vk;varying vec2 vq;varying float vz;').replace('#include <project_vertex>',`#include <project_vertex>
vk=fk;vq=position.xy;{vec4 c4=modelViewMatrix*vec4(instanceMatrix[3].xyz,1.);float s0=length(instanceMatrix[0].xyz),r=fk.y*6.283+fk.x*1.1;vz=-c4.z;c4.xy+=mat2(cos(r),sin(r),-sin(r),cos(r))*position.xy*s0*(fk.z>.5?1.:2.1);mvPosition=c4;gl_Position=projectionMatrix*c4;}`);
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vk;varying vec2 vq;varying float vz;float ph(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float pn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(ph(i),ph(i+vec2(1.,0.)),f.x),mix(ph(i+vec2(0.,1.)),ph(i+1.),f.x),f.y);}`).replace('#include <opaque_fragment>',`{float r=length(vq);if(vk.z>.5){if(r>1.)discard;}else{float w=pn(vq*2.1+vk.y*40.)*.6+pn(vq*4.7+vk.y*70.+3.)*.4,b=(1.-smoothstep(.10,1.,r))*1.3-(1.-w)*.95;diffuseColor.a*=(.42*smoothstep(0.,.45,b)+.30*smoothstep(.22,.29,b))*(1.-smoothstep(.30,1.,vk.x))*smoothstep(0.,.05,vk.x)*smoothstep(.8,2.4,vz)*.44;outgoingLight*=.90+.14*smoothstep(.22,.29,b);if(diffuseColor.a<.01)discard;}}
#include <opaque_fragment>`)};puffM.customProgramCacheKey=()=>'puff';
const puffs=new THREE.InstancedMesh(puffG,puffM,PF),pf=[...Array(PF)].map(()=>({t:9,L:1}));puffs.frustumCulled=false;puffs.renderOrder=6;scene.add(puffs);for(let i=0;i<PF;i++){o3.position.set(0,-99,0);o3.scale.setScalar(.001);o3.updateMatrix();puffs.setMatrixAt(i,o3.matrix);puffs.setColorAt(i,c3.set('#fff'))}
let pi_=0,pT=0;const puff=(x,y,h,vx,vy,vh,size,L,col,grow=1)=>{pf[pi_]={t:0,L,x,y,h,vx,vy,vh,size,grow,r:Math.random()};puffs.setColorAt(pi_,c3.set(col));puffs.instanceColor.needsUpdate=true;pi_=(pi_+1)%PF};
const rnd=a=>(Math.random()-.5)*a;
function effects(dt,run){
  if(run&&mode==='run'&&cnt<=0){const cs=Math.cos(K.yaw),sn=Math.sin(K.yaw),X=[.539,.539,-.391,-.391],Y=[.482,-.482,.474,-.474],v=Math.hypot(K.vx,K.vy),wx=K.vx*cs-K.vy*sn,wy=K.vx*sn+K.vy*cs;pT+=dt;const go=pT>.026;if(go)pT=0;
    for(let i=0;i<4;i++){const x=K.x+cs*X[i]-sn*Y[i],y=K.y+sn*X[i]+cs*Y[i],g=K.surf[i]==='grass',rear=i>1,sl=rear?Math.max(K.slide*clamp(Math.abs(K.beta)*5-.3,0,1),K.lock>.10&&K.brk>.3?K.lock*3.5:0):clamp((K.slip[i]-1.5)*.5,0,.6);
      mark(i,x,y,v>2&&(g||sl>.22)&&K.surf[i]!=='dirt',g?'#5b5a2c':WET?'#15141c':sl>.6?'#26242e':'#3a3844',rear?.19:.12);
      if(!go||v<3)continue;
      if(g){if(Math.random()<.75)puff(x,y,.06,wx*.25+rnd(2),wy*.25+rnd(2),1.2+Math.random()*1.6,.05+Math.random()*.05,.5,Math.random()<.5?'#7a6238':'#5f9a34',.2);if(Math.random()<.3)puff(x,y,.12,wx*.15+rnd(1),wy*.15+rnd(1),.5,.06,.5,'#cbb98a',1.7)}
      else if(WET)mist.wheel(x-cs*.10,gz(x,y),-(y-sn*.10),wx,-wy,clamp((v-3)/14,0,1),rear,K.surf[i]==='pud');
      else if(rear&&sl>.3&&Math.random()<.35+sl*.6)puff(x-cs*.12,y-sn*.12,.09,wx*.18+rnd(1.3),wy*.18+rnd(1.3),.45+Math.random()*.5,.036+sl*.028+Math.random()*.028,.35+sl*.35,sl>.65?'#ffffff':'#e4e6ef',1.9);
      else if(!WET&&K.surf[i]==='dirt'&&v>5&&Math.random()<.55)puff(x,y,.06,wx*.22+rnd(1.4),wy*.22+rnd(1.4),.5+Math.random()*.5,.055,.55,Math.random()<.5?'#c2a883':'#a98d68',1.9);
      else if(!WET&&K.surf[i]==='conc'&&v>9&&Math.random()<.12)puff(x,y,.05,wx*.3+rnd(1),wy*.3+rnd(1),.4,.06,.4,'#d8cdb9',2)}}
  let any=false;for(let i=0;i<PF;i++){const p=pf[i];if(p.t>p.L){if(p.t<9){p.t=9;o3.position.set(0,-99,0);o3.scale.setScalar(.001);o3.updateMatrix();puffs.setMatrixAt(i,o3.matrix);any=true}continue}p.t+=dt;const k=p.t/p.L;p.x+=p.vx*dt;p.y+=p.vy*dt;p.h=Math.max(.03,p.h+p.vh*dt);if(p.grow<.5)p.vh-=7*dt;else{p.vx*=1-2*dt;p.vy*=1-2*dt}
    const sc=p.size*(1+p.grow*Math.sqrt(Math.min(k,1)))*(p.grow<.5&&k>.55?Math.max(.02,1-(k-.55)/.45):1);o3.position.set(p.x,p.h+gz(p.x,p.y)+(p.grow<.5?0:sc*1.1),-p.y);o3.rotation.set(0,0,0);o3.scale.setScalar(sc);pfK.setXYZ(i,k,p.r,p.grow<.5?1:0);o3.updateMatrix();puffs.setMatrixAt(i,o3.matrix);any=true}
  if(any){puffs.instanceMatrix.needsUpdate=true;pfK.needsUpdate=true}}
const WN=touch?12:20,airG=new THREE.OctahedronGeometry(1,0),airL=new THREE.InstancedMesh(airG,new THREE.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:.45,depthWrite:false,fog:false}),WN),al_=[...Array(WN)].map(()=>({x:0,y:-999,h:0,L:1,w:.01}));airL.frustumCulled=false;airL.renderOrder=6;airL.visible=false;scene.add(airL);
function wind(run){const v=Math.hypot(K.vx,K.vy),q=clamp((v-11)/12,0,1);airL.visible=run&&opt.fx&&!lite&&!calm&&q>.02;if(!airL.visible)return;const d=K.yaw+K.beta,c=Math.cos(d),s=Math.sin(d);
  al_.forEach((a,i)=>{const f=(a.x-K.x)*c+(a.y-K.y)*s,l=-(a.x-K.x)*s+(a.y-K.y)*c;if(f<-5||f>46||Math.abs(l)>12){const F=f>-40&&f<0?30+Math.random()*14:4+Math.random()*38,S=(Math.random()<.5?-1:1)*(1.9+Math.random()**1.5*6);a.x=K.x+c*F-s*S;a.y=K.y+s*F+c*S;a.h=.10+Math.random()**1.7*1.5;a.L=1.2+Math.random()*2.2;a.w=.009+Math.random()*.013;a.d=d}
    const on=i<WN*(.25+.75*q)?1:.001;o3.position.set(a.x,gz(a.x,a.y)+a.h,-a.y);o3.rotation.set(0,a.d||0,0);o3.scale.set(a.L*(.5+q)*on,a.w*on,a.w*on);o3.updateMatrix();airL.setMatrixAt(i,o3.matrix)});airL.instanceMatrix.needsUpdate=true}
// how close is the nearest wall? things rushing past are most of what speed sounds like
let wall=0;function nearWall(v){let m=9;const S=cell.get(ck(K.x,K.y));if(S)for(const s of S){const dx=s[2]-s[0],dy=s[3]-s[1],t=clamp(((K.x-s[0])*dx+(K.y-s[1])*dy)/(dx*dx+dy*dy),0,1);m=Math.min(m,Math.hypot(K.x-s[0]-dx*t,K.y-s[1]-dy*t))}return clamp((7.5-m)/6,0,1)*clamp(v/20,0,1.1)}

// ---------- draw ----------
let mside=1,fovS=62,pull=0,bank=0,clock2=0;
const hd={x:0,y:0,p:0,b:0,s:0,h:0};let runT=0,gA=0,gC=0,hop=0,hopV=0,snapCam=true,cy=0,rSm=0,stS=0,shake=0,camS={x:0,y:0},fpsT=0,fpsN=0;
// the inside front only picks up when the kart is loaded right up AND the wheel is well turned into the corner: about 25 mm at the very most
const JACK=.027;
function pose(g,x,y,yaw,o){const u=g.userData,p=u.p;{const c=Math.cos(yaw),s=Math.sin(yaw),P=(a,b)=>gz(x+c*a-s*b,y+s*a+c*b),W=(k,a,b)=>{const X=x+c*a-s*b,Y=y+s*a+c*b,z=kerbAt(X,Y,o.hint);u.kz??=[0,0,0,0];return P(a,b)+(u.kz[k]+=(z-u.kz[k])*.6)},w0=W(0,.54,.46),w1=W(1,.54,-.46),w2=W(2,-.39,.49),w3=W(3,-.39,-.49),f=(w0+w1)/2,b=(w2+w3)/2,sl=((w0+w2)-(w1+w3))/1.9;u.rs=((w0-w1)-(w2-w3))/4;u.gy=b+(f-b)*.42;u.sf=(f-b)/.93;u.sl=sl;g.rotation.order='YZX';g.position.set(x,u.gy+(o.h||0),-y);g.rotation.set(Math.atan(sl),yaw,Math.atan(u.sf))}p.wheel_fl.rotation.y=p.wheel_fr.rotation.y=o.st;for(const k of['steer','dash']){p[k].rotation.set(0,0,0);p[k].rotateOnAxis(AX,-o.st*3)}u.wh.value=-o.st*3;u.arm.set(u.wh.value);u.spin-=o.spin;p.axle_r.rotation.z=u.spin*.98;p.wheel_fl.rotation.z=p.wheel_fr.rotation.z=u.spin;u.roll=lerp(u.roll,o.ay,o.k);u.pit=lerp(u.pit||0,o.ax,.2);
  // the axle stays on the road; the frame twists forward of it, so the outside front takes the weight and the inside front picks up. Braking squats the nose, power the tail
  {const g=u.roll/9.81,q=Math.abs(g),sm=(x,a,b)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)},jw=Math.sign(g)*JACK*sm(q,1.25,1.55)*sm(o.st*Math.sign(g),.09,.25);u.jk=lerp(u.jk||0,jw,.16);u.tw=lerp(u.tw||0,clamp(Math.sign(g)*q*.011+(o.hopy||0),-.03,.03),.22);const F=u.tw+u.jk*.5,B=F*.62,ho=.46;
   u.tilt.rotation.x=B;u.tilt.rotation.z=u.pit*.0032;u.tilt.position.y=Math.abs(B)*.30;
   // wheels: put each back where the road is, whatever the frame is doing. Left is -z in the model
   const L=p.wheel_fl,Rr=p.wheel_fr,A=p.axle_r;L.userData.y??=L.position.y;Rr.userData.y??=Rr.position.y;A.userData.y??=A.position.y;const nose=.54*u.tilt.rotation.z,tail=-.39*u.tilt.rotation.z,up=u.tilt.position.y;
   const lift=s=>Math.max(0,s*u.jk)*2*ho,body=s=>s*Math.sin(B)*ho+nose+up;L.position.y=L.userData.y+lift(1)-body(1)+u.rs;Rr.position.y=Rr.userData.y+lift(-1)-body(-1)-u.rs;A.position.y=A.userData.y-tail-up;A.rotation.x=-B-u.rs/.49;
   // lean: the front wheels lie over with the lock, as the kingpins are raked back
   L.rotation.x=Rr.rotation.x=-B-o.st*.16;u.lift=lift(Math.sign(F)||1)}
  p.head.rotation.x=-u.roll*.021;p.head.rotation.y=o.st*.55-(o.be||0)*.55;p.head.rotation.z=u.pit*.012;p.driver.rotation.x=-u.roll*.011}
// behind the menu the kart laps on its own, along the recorded line; a leaderboard lap being watched back is drawn the same way, slides and all
let replay=null;
let MLAP=null;const MST={st:0,v:0};function menuLap(dt){const g=replay?replay.g:MLAP||Gh,s=gIdx(replay?replay.t:clock,g),p=T.pos(s,T.at(g.o,s)),a=T.pos(s-2,T.at(g.o,s-2)),b=T.pos(s+2,T.at(g.o,s+2)),e=T.pos(s+4,T.at(g.o,s+4)),h0=Math.atan2(b.y-a.y,b.x-a.x),v=T.at(g.v,s),k=wrapA(Math.atan2(e.y-p.y,e.x-p.x)-h0)/(2*T.ds);
  let h=h0;if(g.y){const i=Math.floor(s),f=((i%N)+N)%N,y0=g.y[f],y1=g.y[(f+1)%N],q=y0+wrapA(y1-y0)*(s-i);if(q===q)h=q}
  pose(me,p.x,p.y,h,{hint:s,st:clamp(k*1.2,-.4,.4),spin:v*dt/.131,ay:clamp(k*v*v,-15,15),ax:0,k:.15,be:wrapA(h0-h)});MST.st=clamp(k*1.2,-.4,.4);MST.v=v;return{x:p.x,y:p.y,h,v,s}}
// watch a leaderboard lap: the recording is every fourth metre, so the gaps are filled in
async function watch(x){if(!board||watch.busy)return;watch.busy=true;try{const[,t_,o_,v_,y_]=await board.lap(x.k),m=t_.length,up=(A,k,last)=>Array.from({length:N},(_,i)=>{const a=Math.floor(i/4),f=i/4-a,p=A[a]/k,q=a+1<m?A[a+1]/k:last??A[0]/k;return p+(last==null&&k===100&&A===y_?wrapA(q-p):q-p)*f});
    replay={g:{T:x.t/1000,t:up(t_,1000,x.t/1000),o:up(o_,100),v:up(v_,10),y:up(y_,100)},t:-2.5,x};air?.end();mode='menu';lapOn=false;outLap=false;$('hud').hidden=true;$('menu').hidden=true;$('board').hidden=true;$('menu').classList.remove('full','open');$('load').hidden=true;$('rname').textContent=x.n;$('rep').hidden=false;snapCam=true;tvc=-1;tune.play(MV*.55,true);$('rback').focus({preventScroll:true})}
  catch(e){bsay('That lap couldn’t be loaded. Check your connection and try again.',true)}watch.busy=false}
function unwatch(){replay=null;$('rep').hidden=true;$('front').hidden=false;$('restart').hidden=$('home').hidden=true;$('play').textContent='Drive';$('ttl').innerHTML=TITLE;cards();$('say').innerHTML=best?sayBest():FIRST;$('menu').hidden=false;tune.play(MV);bopen(true)}
function frame(now){
  requestAnimationFrame(frame);const gone=(now-(frame.t||now))/1000,dt=clamp(gone,0,.15);frame.t=now;
  // drop resolution if the device can't keep up
  if(mode==='run'&&(runT+=dt)>5){fpsT+=dt;fpsN++;if(fpsT>1.5){if(!window.CLAY?.fix)adapt(fpsN/fpsT);fpsT=fpsN=0}}
  // a new level is only put in place where a hitch can't cost a lap time: the menu, or with no timed lap running (so also straight after a restart)
  if(quality.pend!=null&&(mode==='menu'||!lapOn)&&!window.CLAY?.fix){quality.take();retune();runT=fpsT=fpsN=0}
  if(replay){const r=replay,g=r.g;r.t+=dt;if(r.t>g.T+2.5)r.t=-2.5;const c=clamp(r.t,0,g.T),a=fmt(c);if(r.la!==a){r.la=a;$('rclock').textContent=a;$('rmph').textContent=Math.round(T.at(g.v,gIdx(r.t,g))*2.237)+' mph'}}
  if(mode==='menu'){clock+=dt;if(!replay&&padPress())$('menu').hidden?ready():$('front').hidden||go()}clock2+=dt;mside+=(($('menu').hidden?0:1)-mside)*(1-Math.exp(-dt*4));
  if(tilt.on&&rot){upT=tilt.up>.4?upT+dt:0;if(upT>.5){upT=0;flip=!flip;size()}}
  if(mode==='run'&&!window.CLAY?.hold){if(cnt>0){if(tilting())tilt.centre(cnt>1.9?1:dt*4);lampSet(cnt-dt>0?cnt<.75?3:cnt<1.4?2:cnt<2.08?1:0:0);const a=Math.ceil(cnt/.7);cnt-=dt;const b=$('big');if(cnt<=0){lampSet(-1);setTimeout(()=>{if(cnt<=0)lampSet(0)},2600)}if(cnt>0){b.textContent=a;b.className='num on';if(a!==beeped){beeped=a;snd.cue('count')}}else{b.textContent='Go';ft=.6;snd.cue('go')}}else{real+=gone;sim(dt)}}
  if(mode==='run')hints.step(dt);
  if(ft>0){ft-=dt;if(ft<=0)$('big').className='num'}
  if(noteT>0){noteT-=dt;if(noteT<=0)MSG=''}
  if(mode==='menu')ART.artU.shine.value=WET?1:0;const run=mode==='run'||mode==='pause',G=mode==='menu'?menuLap(dt):{x:K.x,y:K.y,h:K.yaw,v:Math.hypot(K.vx,K.vy),s:hint};me.visible=!window.CLAY?.hideKart;if(!run)me.userData.p.head.visible=me.userData.p.driver.visible=true;const ob=opt.view==='onboard'&&run;
  const v=Math.hypot(K.vx,K.vy);rough=lerp(rough,K.surf.reduce((a,s)=>a+(s==='grass'?.35:s==='kerb'?.30:s==='conc'?.09:s==='dirt'?.16:s==='sausage'?.6:0),0)*(v>1?1:0),.3);
  if(run){pose(me,K.x,K.y,K.yaw,{hint,st:K.steer,spin:K.vx*dt/.131*(mode==='run'&&cnt<=0?1:0),ay:K.ay,ax:K.ax,k:.18,be:K.beta,hopy:K.brk>.45&&v>4?Math.sin(K.dist*7.3)*.006*K.brk*(1+3*K.lock):0});if(hop>0||hopV>0){hopV-=9.8*dt;hop=Math.max(0,hop+hopV*dt);if(hop===0)hopV=0}me.userData.hop=hop+rough*.02*Math.random()*(calm?0:1);me.position.y=me.userData.gy+me.userData.hop;const vis=!ob;me.userData.p.head.visible=me.userData.p.driver.visible=vis}
  wind(run);if(air&&mode!=='menu')air.end();if(air)air.step(dt);else camera(dt,G,run,ob);if(HC)HC.cam(dt,run,{shake,knock:KNOCK,rough:typeof rough==='undefined'?0:rough,jolt:typeof jolt==='undefined'?0:jolt,v,on:mode==='run'&&cnt<=0,snap:snapCam});side.step(dt,cam,run?K:null);if(drops){drops.step(dt,cam,SH*pr);mist.step(dt)}
  const fx=run?K.x:G.x,fy=run?K.y:G.y;if(!air?.on){{const p=sun.target.position.set(fx,gz(fx,fy),-fy),tx=sun.shadow.camera.right*2/sun.shadow.mapSize.x,a=Math.round(p.dot(sunR)/tx)*tx,b=Math.round(p.dot(sunU)/tx)*tx,c=p.dot(sunDir);p.set(0,0,0).addScaledVector(sunR,a).addScaledVector(sunU,b).addScaledVector(sunDir,c)}sun.position.copy(sun.target.position).addScaledVector(sunDir,70)}scene.userData.sky.position.set(cam.position.x,cam.position.y-1.5,cam.position.z);if(pano)pano.position.y=run?cam.position.y-pano.userData.ey:0;   // the horizon is always level with your eyes
  if(HC){if(window.RAWBRIDGE.draw(mode))HC.draw(dt,run)}else ink();if(run){hud(G,v);if(touch)$('brake').classList.toggle('lock',K.lock>.13&&K.brk>.3&&v>2);if(ob)dash(dt,lapOn&&prog>4&&mine.L?lapT-Gt(Math.min(prog,N-.01)):null)}
  vc.set(K.rpm,K.thr,Math.max(...K.slip.map((q,i)=>K.N[i]>40?q:0)),v,rough,mode==='run'&&cnt<=0,{slide:Math.max(K.slide*clamp(Math.abs(K.beta)*5,0,1),K.lock>.1&&K.brk>.3?K.lock*3:0),wall:wall=lerp(wall,nearWall(v),.25),brk:K.brk,ob,pud:Math.max(K.surf.filter(s=>s==='pud').length/2,(window.CLAY_HC?.rain?.wet||0)*Math.min(1,v/9)),kerb:Math.min(1,K.surf.filter(s=>s==='kerb').length*.55+(K.surf.includes('sausage')?.8:0))});
  shake*=Math.exp(-dt*7);window.RAWBRIDGE.tick(dt);
}
// [until, stands at, side, metres back from the edge, height, how wide]
let tvc=-1,tvx=0,tvy=0,tvz=0,tvf=0;const TV=[[52,34,1,2.2,1.0,1.7],[118,96,-1,2.4,1.5,1.7],[190,160,1,3.2,1.1,1.6],[262,228,-1,3.6,2.4,1.9],[330,300,-1,3,1.2,1.5],[392,356,-1,2.6,1.0,1.7],[462,434,1,1.4,1.7,1.7],[530,498,1,2.4,.9,1.6],[606,570,-1,2.6,1.4,1.7],[672,640,-1,2.8,1.1,1.7],[738,712,1,2.0,.8,1.6],[801,776,1,2.3,2,1.7]];
const drops=WET?WX.rain(scene,touch):null,mist=WET?WX.spray(scene,touch):null;
function camera(dt,G,run,ob){
  const port=SH>SW;
  if(!run){ // trackside, following his lap
    let c=TV.findIndex(q=>G.s<q[0]);if(c<0)c=0;const[,at,sd,o,h,w]=TV[c],e=(sd>0?T.at(D.l,at):T.at(D.r,at))+o,p=T.pos(at,sd*e),d=Math.hypot(G.x-p.x,G.y-p.y),gh_=gz(G.x,G.y),br=1-Math.exp(-dt*(c===tvc?7:99));tvc=c;
    cam.position.set(p.x,gz(p.x,p.y)+h,-p.y);cam.up.set(0,1,0);const lead=.35,ax=G.x+Math.cos(G.h)*lead,ay=G.y+Math.sin(G.h)*lead,az=gh_+.33;if(!Number.isFinite(tvx+tvy+tvz)){tvx=ax;tvy=ay;tvz=az}if(Number.isFinite(ax+ay+az)){tvx=lerp(tvx,ax,br);tvy=lerp(tvy,ay,br);tvz=lerp(tvz,az,br)}cam.lookAt(tvx,tvz,-tvy);
    // hold him about the same size, a little to the side the words are not on
    const f=clamp(2*Math.atan(w/Math.max(d,2.5))*180/Math.PI,7,58);cam.fov=tvf=c===tvc&&tvf?lerp(tvf,f,1-Math.exp(-dt*6)):f;const wd=SW/SH>1.25;cam.setViewOffset(SW,SH,wd?-SW*.17*mside:0,wd?SH*.02:SH*.16*mside,SW,SH);cam.updateProjectionMatrix();snapCam=true;return}
  if(cam.view?.enabled)cam.clearViewOffset();const v=Math.hypot(K.vx,K.vy);
  if(ob){const cs=Math.cos(K.yaw),sn=Math.sin(K.yaw),lx=-.19,h=.70,U=me.userData,r=U.roll,live=calm||!opt.fx?0:1,k9=1-Math.exp(-dt*9),k5=1-Math.exp(-dt*5);
    if(snapCam)hd.x=hd.y=hd.p=hd.b=0;hd.x+=(clamp(-K.ax*.0034,-.028,.036)*live-hd.x)*k9;hd.y+=(clamp(-K.ay*.0020,-.03,.03)*live-hd.y)*k9;hd.p+=(clamp(K.ax*.016,-.21,.11)*live-hd.p)*k5;hd.b+=((v>3?clamp(K.beta,-.5,.5):0)-hd.b)*k5;
    cam.position.set(K.x+cs*(lx+hd.x)-sn*hd.y,h+me.position.y,-(K.y+sn*(lx+hd.x)+cs*hd.y));{const tl=clamp(r*.0026,-.045,.045)*live-U.sl*.4;cam.up.set(sn*tl,1,cs*tl)}const la=K.yaw+(stS+=(K.steer-stS)*(1-Math.exp(-dt*6)))*.20+hd.b*.45;{const tx=K.x+Math.cos(la)*9,ty=K.y+Math.sin(la)*9;gA=snapCam?gz(tx,ty):lerp(gA,gz(tx,ty),1-Math.exp(-dt*9));cam.lookAt(tx,gA+h-(port?1.85:2.3)+hd.p,-ty)}}
  else{const be=v>2?clamp(Math.atan2(K.vy,Math.max(K.vx,2)),-.7,.7):0,dir=K.yaw+be*(.62+.25*K.slide);if(snapCam)cy=dir;else cy+=wrapA(dir-cy)*(1-Math.exp(-dt*(5.2-1.6*K.slide)));
    const q=clamp(v/24.5,0,1.1),fv=(touch?50:port?66:55)+(touch?16:port?20:26)*q**1.7;fovS=snapCam?fv:lerp(fovS,fv,1-Math.exp(-dt*3.2));pull=snapCam?0:lerp(pull,clamp(K.ax*.055,-.55,.42),1-Math.exp(-dt*3));
    const dist=(touch?2.6:port?3.4:2.75)*(Math.tan((port?35:28.5)*Math.PI/180)/Math.tan(fovS*Math.PI/360))**.72+pull,h=(port?1.62:1.08)-.17*q;
    {const live=calm||!opt.fx?0:1;if(snapCam)hd.s=hd.h=0;hd.s+=(clamp(-K.ay*.014,-.30,.30)*live-hd.s)*(1-Math.exp(-dt*3.2));hd.h+=(clamp(-K.ax*.012,-.07,.12)*live-hd.h)*(1-Math.exp(-dt*3.5));const px=K.x-Math.cos(cy)*dist-Math.sin(cy)*hd.s,py=K.y-Math.sin(cy)*dist+Math.cos(cy)*hd.s,gc=lerp(gz(px,py),me.userData.gy,.45)+hd.h;gC=snapCam?gc:lerp(gC,gc,1-Math.exp(-dt*11));cam.position.set(px,Math.max(gC+h+me.userData.hop*.4,gz(px,py)+.45),-py)}bank=lerp(bank,calm||!opt.fx?0:clamp(K.ay*.0034,-.055,.055),1-Math.exp(-dt*4));{const bk=bank-me.userData.sl*.3;cam.up.set(Math.sin(cy)*bk,1,Math.cos(cy)*bk)}
    const la=cy+(rSm+=(K.r-rSm)*(1-Math.exp(-dt*5)))*.085;{const L=port?5:4.5,tx=K.x+Math.cos(la)*L,ty=K.y+Math.sin(la)*L;gA=snapCam?gz(tx,ty):lerp(gA,gz(tx,ty),1-Math.exp(-dt*9));cam.lookAt(tx,gA+(port?.05:.46-.10*q),-ty)}cam.fov=fovS}
  if(ob){const q=clamp(v/24.5,0,1.1);fovS=lerp(fovS,(touch?62:port?80:70)+(touch?11:14)*q**1.6,1-Math.exp(-dt*3.2));cam.fov=fovS}
  if(!calm&&mode==='run'&&v>3){const q=(v/24.5)**2,t=clock2,a=ob?rough*.0045+K.slide*.0015:.0026*q+rough*.009+K.slide*.004;cam.position.y+=a*(Math.sin(t*151)+Math.sin(t*97+1));cam.position.x+=a*.7*Math.sin(t*127+2);cam.position.z+=a*.7*Math.sin(t*113)}
  if(shake>.01&&!calm){cam.position.x+=(Math.random()-.5)*shake*.4;cam.position.y+=(Math.random()-.5)*shake*.4}snapCam=false;cam.updateProjectionMatrix();
}
let hF=0;const M=$('map'),mx=M.getContext('2d');let mp=null;
function hud(G,v){
  const put=(e,t)=>{if(e.lt!==t){e.lt=t;e.textContent=t}};if(++hF%2&&!window.CLAY?.hold)return;put($('mph'),String(Math.round(v*2.23694)));put($('time'),lapOn?fmt(lapT).slice(0,-1):outLap&&prog<-N*.082?'Dummy grid':'Out lap');
  secHud();if(!mine.L)put($('delta'),'');else if(lapOn&&prog>4){const d=lapT-Gt(Math.min(prog,N-.01)),e=$('delta');put(e,sgn(d));const cn='num '+(d<0?'up':'down');if(e.className!==cn)e.className=cn}
  if(hF%6)return;
  const w=M.clientWidth,h=M.clientHeight,q=Math.min(devicePixelRatio||1,2)*(+$('stage').style.getPropertyValue('--k')||1);if(!w)return;if(M.width!==Math.round(w*q)||!mp){M.width=Math.round(w*q);M.height=Math.round(h*q);const x0=Math.min(...D.x),x1=Math.max(...D.x),y0=Math.min(...D.y),y1=Math.max(...D.y),s=Math.min((w-12)/(x1-x0),(h-12)/(y1-y0))*q;mp=(x,y)=>[M.width/2+(x-(x0+x1)/2)*s,M.height/2-(y-(y0+y1)/2)*s];mp.p=new Path2D();D.x.forEach((x,i)=>{const a=mp(x,D.y[i]);i?mp.p.lineTo(...a):mp.p.moveTo(...a)});mp.p.closePath()}
  mx.clearRect(0,0,M.width,M.height);mx.lineJoin='round';mx.strokeStyle='rgba(13,11,18,.6)';mx.lineWidth=7*q;mx.stroke(mp.p);mx.strokeStyle='#fff';mx.lineWidth=2.6*q;mx.stroke(mp.p);
  for(const[x,y,f,r]of[...(ghost?.visible?[[ghost.position.x,-ghost.position.z,'#E6C35C',4.2]]:[]),[K.x,K.y,'#9D6FE0',5.4]]){const a=mp(x,y);mx.beginPath();mx.arc(...a,r*q,0,7);mx.fillStyle=f;mx.fill();mx.lineWidth=1.5*q;mx.strokeStyle='#17141F';mx.stroke()}
}
// ---------- the opening shot: Clay Pigeon from the air. It starts on the same view as the loading picture, so the picture comes to life
// [seconds, where the camera is: east, north, height; what it looks at: east, north, height; how wide it sees]
const FLY=[[0,171,-143,62,1,-1,0,41],[4,128,-124,49,4,8,1,44],[8,78,-104,32,6,16,1,49],[12,30,-66,17,16,30,2,54]];
let air=null;const fly=t=>{const n=FLY.length;t=clamp(t,0,FLY[n-1][0]);let i=0;while(i<n-2&&t>FLY[i+1][0])i++;const A=FLY[Math.max(0,i-1)],B=FLY[i],C=FLY[i+1],E=FLY[Math.min(n-1,i+2)],h=C[0]-B[0],u=(t-B[0])/h;return B.slice(1).map((b,k)=>{k++;const m0=i?(C[k]-A[k])/(C[0]-A[0])*h:0,m1=i<n-2?(E[k]-B[k])/(E[0]-B[0])*h:(C[k]-B[k])*.8;return(2*u**3-3*u*u+1)*b+(u**3-2*u*u+u)*m0+(3*u*u-2*u**3)*C[k]+(u**3-u*u)*m1})};
let pano=null;
function horizon(L,b){const W=8192,Hh=touch?384:512,n=touch?12:16,R0=430,ey=11,lo=-5.2,hi=3.6,UP=1,rt=new THREE.WebGLRenderTarget(W,Hh,{colorSpace:THREE.SRGBColorSpace,samples:touch?0:4,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,anisotropy:touch?4:8});if(R.capabilities.maxTextureSize<W)return;
  const hid=[];for(const o of scene.children)if(o!==L.root&&!o.isLight&&o.visible){o.visible=false;hid.push(o)}L.bird.visible=false;const f0=[scene.fog.near,scene.fog.far],bg=scene.background,ca=R.getClearAlpha(),cc=R.getClearColor(new THREE.Color());scene.fog.near=500;scene.fog.far=7500;scene.background=null;R.setClearColor(0x000000,0);
  const c=new THREE.PerspectiveCamera(),t0=Math.tan(lo*Math.PI/180),t1=Math.tan(hi*Math.PI/180),hw=Math.tan(Math.PI/n),sw=W/n,ac=R.autoClear,sa=R.shadowMap.autoUpdate;R.shadowMap.autoUpdate=false;R.autoClear=false;R.setRenderTarget(rt);R.clear();
  for(let i=0;i<n;i++){const a=(i+.5)/n*Math.PI*2;c.position.set(0,ey,0);c.up.set(0,1,0);c.lookAt(Math.cos(a)*10,ey,Math.sin(a)*10);c.updateMatrixWorld();c.projectionMatrix.makePerspective(-hw*3,hw*3,t1*3,t0*3,3,4000);c.projectionMatrixInverse.copy(c.projectionMatrix).invert();rt.viewport.set(i*sw,0,sw,Hh);rt.scissor.set(i*sw,0,sw,Hh);rt.scissorTest=true;R.setRenderTarget(rt);R.render(scene,c)}
  R.setRenderTarget(null);R.autoClear=ac;R.shadowMap.autoUpdate=sa;R.setClearColor(cc,ca);scene.background=bg;scene.fog.near=f0[0];scene.fog.far=f0[1];hid.forEach(o=>o.visible=true);L.bird.visible=true;
  const V=[],U=[],I=[],m=n*4;for(let i=0;i<=m;i++){const a=i/m*Math.PI*2,k=(i/4%1-.5)*2*Math.PI/n,q=R0/Math.cos((((i/4)%1)-.5)*2*Math.PI/n);const x=Math.cos(a)*q,z=Math.sin(a)*q;V.push(x,ey+R0*t0,z,x,ey,z,x,ey+R0*t1*UP,z);
    const s=Math.floor(Math.min(i,m-1)/4),u=((Math.tan((i/4-s-.5)*2*Math.PI/n)/hw)*.5+.5+s)/n;U.push(u,0,u,-t0/(t1-t0),u,1);if(i<m)for(const p of[i*3,i*3+1])I.push(p,p+3,p+1,p+1,p+3,p+4)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(V,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);rt.texture.wrapS=THREE.RepeatWrapping;
  pano=new THREE.Mesh(g,new THREE.MeshBasicMaterial({map:rt.texture,side:THREE.DoubleSide,fog:false,transparent:true,alphaTest:.5}));pano.name='downs';pano.renderOrder=-19;pano.userData.ey=ey;pano.frustumCulled=false;pano.visible=false;scene.add(pano);const o=scene.children.find(q=>q.name==='downs'&&q!==pano);o?.removeFromParent();scene.fog.near=200;scene.fog.far=1500}
function openAir(){if(WET){const r0=side.reach;return FY.fly({cam,size:()=>[SW,SH],calm:()=>calm,dur:13.5,begin(){side.reach=touch?2:4},done(){side.reach=r0;snapCam=true;tvc=-1;air=null},pose:FY.lap({T,D,from:-70,to:262,dur:13.5,ground:(i,x,y)=>gz(x,y),lift:(s,u)=>1.7+9*Math.pow(1-Math.min(1,u*3.2),2)+3.2*Math.max(0,u*5-4)**2,soft:5,ahead:13,fov:66,lean:.55})})}
  const L=country({THREE,H:gz,touch}),skin=(clip)=>{const q=GM.grass.clone(),f=GM.grass.onBeforeCompile;q.map=GM.grass.map;q.onBeforeCompile=s=>{f(s);L.paint(s,clip)};q.customProgramCacheKey=()=>'air'+clip;return q},a=skin(true),b=skin(false),hm=new THREE.MeshLambertMaterial({color:'#4b7a38',side:THREE.DoubleSide});L.land(b);scene.add(L.root);if(!pano){try{horizon(L,b)}catch(e){console.error('horizon',e)}}if(pano)pano.visible=true;
  const put=[],set=(o,k,v)=>{put.push([o,k,o[k]]);o[k]=v},S=sun.shadow,sc=S.camera,big=190;
  scene.traverse(o=>{if(/^(downs|outland)$/.test(o.name))set(o,'visible',false);if(!o.isMesh||!o.parent)return;const n=gname(o);if(n.startsWith('g0'))set(o,'material',a);else if(n.startsWith('hedge'))set(o,'material',hm)});
  if(outland)set(outland,'off',true);set(scene.fog,'near',420);set(scene.fog,'far',4300);set(cam,'near',2);set(cam,'far',4200);side.reach=touch?3:8;
  for(const[k,v]of[['left',-big],['right',big],['top',big],['bottom',-big],['near',60],['far',700]])set(sc,k,v);sc.updateProjectionMatrix();set(S,'normalBias',.09);set(S,'bias',-.0009);
  const ms=S.mapSize.x,resize=n=>{if(S.mapSize.x===n)return;S.mapSize.set(n,n);S.map?.dispose();S.map=null};if(touch)resize(2048);const casts=[];if(touch)scene.traverse(o=>{if(o.isInstancedMesh&&o.name!=='outland'&&o.material.vertexColors&&!o.castShadow&&o.parent===scene){o.castShadow=true;casts.push(o)}});
  const fe=inkM.uniforms.fe.value,f0=fe.clone();fe.set(touch?70:110,touch?240:330);
  sun.target.position.set(20,0,-5);sun.position.copy(sun.target.position).addScaledVector(new THREE.Vector3(-.52,.60,.61).normalize(),380);const c0=sun.color.clone(),i0=sun.intensity;sun.color.set('#ffe4ae');sun.intensity=2.5;const hemi=scene.children.find(o=>o.isHemisphereLight);set(hemi,'intensity',1.42);scene.userData.sky.scale.set(3.4,1.05,3.4);S.autoUpdate=false;S.needsUpdate=true;let n=0;
  return{on:true,t:0,go:false,side:0,L,step(dt){if(this.go&&!calm)this.t+=dt;if(++n===3||(!touch&&this.t>6.5))S.needsUpdate=true;const[x,y,h,tx,ty,th,f]=fly(this.t);cam.position.set(x,h,-y);cam.up.set(0,1,0);cam.lookAt(tx,th,-ty);
    // the picture is two wide by one high and fills the screen, so match it
    const as=SW/SH;cam.fov=as>2?2*Math.atan(Math.tan(f*Math.PI/360)*2/as)*180/Math.PI:f;this.side+=((this.menu?1:0)-this.side)*(1-Math.exp(-dt*2.2));const w=SW/SH>1.25;if(this.side>.002)cam.setViewOffset(SW,SH,w?-SW*.17*this.side:0,w?0:SH*.12*this.side,SW,SH);else if(cam.view?.enabled)cam.clearViewOffset();cam.updateProjectionMatrix();L.step(this.t);if(this.t>FLY.at(-1)[0]||(calm&&this.menu))this.end()},
    end(){if(!this.on)return;this.on=false;for(const[o,k,v]of put)o[k]=v;casts.forEach(o=>o.castShadow=false);resize(ms);sc.updateProjectionMatrix();S.autoUpdate=true;S.needsUpdate=true;retune();fe.copy(f0);sun.color.copy(c0);sun.intensity=i0;scene.userData.sky.scale.setScalar(1);scene.remove(L.root);L.dispose();a.dispose();b.dispose();hm.dispose();snapCam=true;tvc=-1;cam.clearViewOffset();air=null}}}
function layout(){const m=opt.pedal==='man',T_=tilting();$('steer').hidden=!touch||T_;$('brake').hidden=!touch;$('hud').classList.toggle('tilt',T_);$('go').hidden=!touch||!m;$('hud').classList.toggle('man',m);$('hud').classList.toggle('tch',touch)}
let RT=null;const vpV=new THREE.Vector3(),vp2=new THREE.Vector2();const inkS=new THREE.Scene(),inkC=new THREE.OrthographicCamera(-1,1,1,-1,0,1),inkM=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{c:{value:null},d:{value:null},px:{value:new THREE.Vector2()},nf:{value:new THREE.Vector2()},w:{value:1},sp:{value:0},tm:{value:0},vp:{value:new THREE.Vector2(.5,.5)},fe:{value:new THREE.Vector2(touch?28:60,touch?130:330)},iv:{value:new THREE.Matrix4()},cp:{value:new THREE.Vector3()},art:{value:ARTON?1:0},...(WET?WX.uniforms():{})},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
fragmentShader:`varying vec2 u;uniform sampler2D c,d;uniform vec2 px,nf,vp,fe;uniform float w,sp,tm,art;uniform mat4 iv;uniform vec3 cp;\nfloat hs(float x){return fract(sin(x*91.345)*47453.5453);}
float iz(vec2 q){float z=texture2D(d,q).r;return 1./nf.x-z*(1./nf.x-1./nf.y);}${WET?WX.GLSL(LT.glsl,touch):''}
float edge(vec2 o,float m){return max(abs(iz(u+vec2(o.x,0.))+iz(u-vec2(o.x,0.))-2.*m),abs(iz(u+vec2(0.,o.y))+iz(u-vec2(0.,o.y))-2.*m))/m;}
void main(){float asp=px.y/px.x;vec2 rd=(u-vp)*vec2(asp,1.);float R=length(rd),far=smoothstep(.40,1.08,R);vec3 k=texture2D(c,u).rgb;float m=iz(u),z=1./m;
float bl=sp*far*smoothstep(3.6,7.,z);if(bl>.05){vec2 st=(vp-u)*bl*.024;vec3 q=k;${touch?'for(int i=1;i<5;i++)q+=texture2D(c,u+st*float(i)).rgb;k=mix(k,q*.2,.8);':'float jt=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));for(int i=0;i<7;i++)q+=texture2D(c,u+st*4.*(float(i)+jt)/7.).rgb;k=mix(k,q/8.,.8);'}}${WET?'k=wetLook(k,z,texture2D(c,u).a);':''}float t=mix(1.25,.75,smoothstep(5.,40.,z))*w;
if(art>.5){vec4 fp=iv*vec4(u*2.-1.,1.,1.);vec3 dr=fp.xyz/fp.w-cp,P=cp+dr/nf.y*z;P/=mix(.9,5.,smoothstep(4.,60.,z));float q=sin(P.x*2.1+sin(P.z*1.7))+sin(P.y*3.3+P.z*2.3)+sin(P.x*4.7-P.z*3.9)*.5;t*=1.12+.30*q;}float th=mix(.022,.11,smoothstep(3.,30.,z));float e=z<330.?smoothstep(th,th*2.1,edge(px*t,m)):0.;if(e>.02){vec2 oa=px*t;e*=min(min(texture2D(c,u+vec2(oa.x,0.)).a,texture2D(c,u-vec2(oa.x,0.)).a),min(texture2D(c,u+vec2(0.,oa.y)).a,texture2D(c,u-vec2(0.,oa.y)).a));}e*=1.-smoothstep(fe.x,fe.y,z);
${touch?'':`if(art>.5&&z<260.){vec2 h=px*w*mix(3.4,1.5,smoothstep(4.,60.,z));float n0=max(max(iz(u+vec2(h.x,0.)),iz(u-vec2(h.x,0.))),max(iz(u+vec2(0.,h.y)),iz(u-vec2(0.,h.y)))),j=(n0-m)/m;float o=smoothstep(.16,.24,j);if(o>.02)o*=min(min(texture2D(c,u+vec2(h.x,0.)).a,texture2D(c,u-vec2(h.x,0.)).a),min(texture2D(c,u+vec2(0.,h.y)).a,texture2D(c,u-vec2(0.,h.y)).a));e=max(e,o*(1.-smoothstep(90.,260.,z)));}`}
k=mix(k,k*vec3(.10,.075,.14)+vec3(.006,.004,.012),e*.94*(1.-bl*.45));
// drawn speed: solid white tapers, redrawn twelve times a second like frames of a cartoon, only toward the edges and never over the kart
if(sp>.4&&R>.55){float an=atan(rd.y,rd.x),fr=floor(tm*12.),cover=0.;for(int l=0;l<2;l++){float n=l==0?34.:61.,g=an/6.2831853*n+hs(fr+float(l)*7.)*n,id=floor(g),h=hs(id*1.7+fr*3.1+float(l)*13.),on=step(1.-(l==0?.30:.20)*smoothstep(.4,1.05,sp),h);
float s0=mix(.90,.60,smoothstep(.4,1.05,sp))+.30*hs(id*5.3+fr),len=(l==0?.30:.20),q=clamp((R-s0)/len,0.,1.),wd=(l==0?.0115:.006)*q*(.35+hs(id+fr*2.)),off=abs(fract(g)-.5-.25*(hs(id*9.1)-.5))/n*6.2831853*R,aa=1.2*px.y;cover=max(cover,on*step(s0,R)*(1.-smoothstep(wd-aa,wd+aa,off)));}
k=mix(k,vec3(1.),cover*.5*smoothstep(3.,5.,z)*smoothstep(-.62,-.30,rd.y+abs(rd.x)*.35));}
gl_FragColor=vec4(k,1.);
#include <colorspace_fragment>
}`});inkS.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),inkM));inkS.children[0].frustumCulled=false;if(WET){const U=inkM.uniforms;U.wm.value=water.map;U.wb.value.copy(water.box);U.lnd.value=LT.t;U.wk.value.set('#9aa6b0')}
function ink(){window.CAMF?.(cam);R.setRenderTarget(RT);R.render(scene,cam);R.setRenderTarget(null);inkM.uniforms.nf.value.set(cam.near,cam.far);inkM.uniforms.iv.value.multiplyMatrices(cam.matrixWorld,cam.projectionMatrixInverse);inkM.uniforms.cp.value.setFromMatrixPosition(cam.matrixWorld);if(WET){inkM.uniforms.pv.value.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);inkM.uniforms.wl.value=lite?1:0}{const run=mode==='run',v=Math.hypot(K.vx,K.vy),U=inkM.uniforms;U.sp.value=lerp(U.sp.value,run&&opt.fx&&!lite?clamp((v-9)/14.5,0,1.1):0,.12);U.tm.value=clock2%97;const h=K.yaw+K.beta;vpV.set(K.x+Math.cos(h)*40,gA+.8,-(K.y+Math.sin(h)*40)).project(cam);if(vpV.z<1)U.vp.value.lerp(vp2.set(clamp(vpV.x*.5+.5,.15,.85),clamp(vpV.y*.5+.5,.25,.8)),.3)}R.render(inkS,inkC)}
function sizeInk(){if(HC){HC.size(SW,SH,pr);return}const w=Math.round(SW*pr),h=Math.round(SH*pr);RT?.dispose();RT=new THREE.WebGLRenderTarget(w,h,{type:THREE.UnsignedByteType,colorSpace:THREE.SRGBColorSpace,samples:msaa,depthTexture:new THREE.DepthTexture(w,h,THREE.UnsignedIntType)});inkM.uniforms.c.value=RT.texture;inkM.uniforms.d.value=RT.depthTexture;ART.artU.px.value.set(1/w,1/h);ART.artU.w.value=Math.max(.8,h/900);inkM.uniforms.px.value.set(1/w,1/h);inkM.uniforms.w.value=Math.max(1,h/620)}
// if this phone couldn't keep up last time, start where it ended up
// Drop detail only when it buys speed. A phone in Low Power Mode is held at 30 frames a second whatever we draw,
// so if a step down makes no difference the picture goes back to how it was and stays there.
// apply the level in force: everything that can change without loading the game again
function retune(){const q=quality.preset(devicePixelRatio||1),n=q.shadow;pr=q.pr;lite=q.low;msaa=Math.min(q.msaa,R.capabilities.maxSamples??4);
  sun.castShadow=n>0&&!WET;if(n&&sun.shadow.mapSize.x!==n){const s=Math.min(n,R.capabilities.maxTextureSize);sun.shadow.mapSize.set(s,s);sun.shadow.map?.dispose();sun.shadow.map=null}
  {const c=sun.shadow.camera,e=q.ext;c.left=c.bottom=-e;c.right=c.top=e;c.updateProjectionMatrix()}
  scene.traverse(o=>{if(o.userData.hi)o.castShadow=q.cast});side.reach=q.reach;side.shade=q.ext;side.extras(q.extras);size()}
const adapt=f=>quality.measure(f);
function gfx(){quality.choose(opt.gfx);retune()}
function size(){R.setPixelRatio(pr);stage();R.setSize(SW,SH,false);sizeInk();cam.aspect=SW/SH;cam.updateProjectionMatrix();mp=null}
addEventListener('resize',size);document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='run')pause()});

// ---------- menu ----------
function sets(){document.body.classList.toggle('mute',!opt.music);
  const rows=[...[['Graphics','gfx',[['auto','Auto'],['low','Low'],['med','Med'],['high','High'],['ultra','Max']]]],...(touch&&!noTilt?[['Steer by','ctl',[['tilt','Tilting'],['thumb','Thumb']]]]:[]),['View','view',[['chase','Behind'],['onboard','Onboard']]],[touch&&opt.ctl==='tilt'&&!noTilt?'Tilt feel':'Steering feel','feel',[['gentle','Gentle'],['normal','Normal'],['quick','Quick']]],touch?['Throttle','pedal',[['auto','Automatic'],['man','Pedal']]]:['Sound','sound',[[true,'On'],[false,'Off']]],['Speed effects','fx',[[true,'On'],[false,'Off']]],['Start from','from',[['grid','Dummy grid'],['fly','Rolling']]]];if(touch)rows.push(['Sound','sound',[[true,'On'],[false,'Off']]]);rows.push(['Ghost of your best','ghost',[[true,'On'],[false,'Off']]],['Menu music','music',[[true,'On'],[false,'Off']]]);
  $('sets').innerHTML=rows.map(([l,k,o])=>`<div><span>${l}</span><div class="seg" role="group" aria-label="${l}">${o.map(([v,t],i)=>`<button data-k="${k}" data-i="${i}" aria-pressed="${opt[k]===v}">${t}</button>`).join('')}</div></div>`).join('')+(touch?(noTilt?'<p id="keys" style="grid-column:1/-1">To steer by tilting, open the game in Safari or Chrome. The Claude app doesn’t allow it.</p>':''):'<p id="keys" style="grid-column:1/-1">Arrow keys or WASD to drive, C changes the view, R starts again, P pauses.</p>');
  $('sets').onclick=e=>{const b=e.target.closest('button');if(!b)return;const r=rows.find(q=>q[1]===b.dataset.k),v=r[2][+b.dataset.i][0];opt[r[1]]=v;store.set(r[1],v);snd.on=opt.sound;tune.on=opt.music;if(r[1]==='music'){snd.start();tune.play(MV,mode==='pause')}sets();if(r[1]==='gfx')gfx()};
}
// ---------- leaderboard: only appears where data/board.json names a database ----------
let board=null;const lapMs=()=>mine.B?Math.floor(mine.B.T*1000+1e-6):null,tms=ms=>fmt(ms/1000);
const boardBtn=()=>{$('lead').textContent=board?'Leaderboard':'Fastest laps'};
const row=(i,name,ms,me,x)=>{const l=document.createElement('li'),b=document.createElement('b'),n=document.createElement('span'),w=document.createElement('i');b.textContent=i;n.textContent=name;w.textContent=tms(ms);if(me)l.className='me';l.append(b,n,w);if(x){const p=document.createElement('button');p.type='button';p.className='wt';p.setAttribute('aria-label',`Watch ${name}’s lap`);p.onclick=()=>watch(x);l.append(p);l.classList.add('w')}return l};
function localLaps(){const L=bestEach();$('btop').replaceChildren(...L.slice(0,10).map((x,i)=>row(i+1,x.n||'No name',x.t,(x.n||'').toLowerCase()===nick.toLowerCase())));$('bpos').textContent=L.length?`These are the laps driven on this device.`:'No clean laps yet. Finish one and it goes here.'}
// ---------- who's driving: asked before the first lap, changeable from the menu
// ---------- the two tracks. Each has its own page of code and its own times, so picking the other one loads the game again there. The last one picked is where it opens next time
const TRK={cp:WX.wanted()?'cpw.best':'raw.clay.best',bm:'raw.bm3.best',sc:WX.wanted()?'scw.best':'raw.sc.best'},ASK={cp:'clay',bm:'bournemouth',sc:'southcoast'};
function cards(){$('trk').hidden=false;$('tod').hidden=true;$('wx').hidden=true;for(const b of $('trk').children){const k=b.dataset.t,here=k===HERE;b.setAttribute('aria-pressed',here);let t=null;try{t=JSON.parse(localStorage.getItem(TRK[k]+(nick?'@'+nick.toLowerCase():'')))}catch(e){}b.querySelector('em').textContent=t?'Best '+fmt(t):WX.wanted()&&b.dataset.w||b.dataset.g}}
function toTrack(k){if(wiping)return;if(k===HERE){$('play').focus({preventScroll:true});return}try{localStorage.setItem('raw.clay.track',JSON.stringify(k));sessionStorage.setItem('raw.clay.hop','1')}catch(e){}const b=$('trk').querySelector(`[data-t=${k}]`);b.querySelector('em').textContent='Loading';b.classList.add('go');const f=()=>{tune.play(0);release(R);const q='?c='+ASK[k];let kept=false;try{kept=localStorage.getItem('raw.clay.track')===JSON.stringify(k)}catch(e){}!kept?location.search=q:location.search?location.replace(location.pathname):location.reload()};wipe(f)}
// day or night, for the two tracks that have it. The light is part of how everything is painted, so changing it loads the track again
const TKEY=HERE==='sc'?'raw.clay.time.sc':'raw.clay.time',DARK=(()=>{try{return JSON.parse(localStorage.getItem(TKEY)??(HERE==='sc'&&!window.CLAY_QUICK?'"night"':localStorage.getItem('raw.clay.time')))==='night'}catch(e){return false}})();for(const b of $('tod').children){b.setAttribute('aria-pressed',(b.dataset.v==='night')===DARK);b.onclick=()=>{if(wiping||(b.dataset.v==='night')===DARK)return;try{localStorage.setItem(TKEY,JSON.stringify(b.dataset.v));sessionStorage.setItem('raw.clay.hop','1')}catch(e){return}b.lastChild.textContent=' Loading';wipe(()=>{tune.play(0);release(R);location.reload()})}}
// dry or wet, for the two outdoor tracks
for(const b of $('wx').children){const w=b.dataset.v==='wet',now=WX.wanted();b.setAttribute('aria-pressed',w===now);b.onclick=()=>{if(wiping||w===now)return;try{localStorage.setItem('raw.clay.wx',JSON.stringify(b.dataset.v));sessionStorage.setItem('raw.clay.hop','1')}catch(e){return}b.lastChild.textContent=' Loading';wipe(()=>{tune.play(0);release(R);location.reload()})}}
$('trk').onclick=e=>{const b=e.target.closest('button');if(b)toTrack(b.dataset.t)};
const drvBtn=()=>{$('drv').hidden=!nick;$('drv').textContent=`Driving as ${nick}. Change`};
const who=o=>{$('menu').classList.toggle('open',o);$('who').hidden=!o;$('front').hidden=o;$('wmsg').textContent='';if(o){$('wnick').value='';$('wgo').textContent=nick?'OK':'Drive';$('wold').replaceChildren(...store.get('drivers',[]).map(n=>{const b=document.createElement('button');b.type='button';b.textContent=n;b.onclick=()=>chosen(n);return b}));$('wnick').focus({preventScroll:true})}else $('play').focus({preventScroll:true})};
const chosen=n=>{const had=!!nick,sw=setNick(n);if(mode==='menu')cards();$('wnick').blur();who(false);drvBtn();$('say').innerHTML=sayBest();if(!had)go();else if(sw&&mode==='pause'){restartOnly=true;$('play').textContent='Start again';$('restart').hidden=true}};
$('wform').onsubmit=e=>{e.preventDefault();const n=cleanName($('wnick').value),bad=n?badName(n):nick?'':'Type a nickname to drive.';if(bad){$('wmsg').textContent=bad;$('wnick').focus({preventScroll:true});return}n?chosen(n):who(false)};
$('drv').onclick=()=>who(true);drvBtn();
if(/iPhone/.test(navigator.userAgent)&&!navigator.standalone&&self===top)for(const e of document.querySelectorAll('.fs'))e.hidden=false;
0&&fetch('data/board.json').then(q=>q.json()).then(async c=>{if(!c.project||!c.key||WET)return;const{Board}=await import('./board.js');board=new Board(store,c);board.who(nick);boardBtn();online=await board.top(12);record();sendBest();all=await board.sectors()}).catch(()=>{});
// ---------- other drivers: while you are out on track, a tag drops in when somebody else beats their own best or gets into the top ten
const toasts=[];let toastOn=false;
function toast(){const x=toasts.shift(),e=$('toast');toastOn=!!x;if(!x){e.className='';return}
  e.querySelector('b').textContent=x.n;e.querySelector('i').textContent=tms(x.t);e.querySelector('span').textContent=x.say;e.className='on'+(x.p===1?' top':'');setTimeout(()=>{e.className='';setTimeout(toast,350)},5200)}
let newsWait=0,newsGap=10,newsBusy=false;
async function news(){if(!board||!online||newsBusy||document.hidden||replay||(mode!=='run'&&mode!=='menu')||--newsWait>0)return;newsBusy=true;
  try{const L=(await board.news()).filter(x=>x.u!==board.me?.u);newsGap=10;
    if(L.length){online=await board.top(12);record();if(mode==='run'){for(const x of L.slice(-3)){if(badName(x.n))continue;const p=online.findIndex(y=>y.k===x.k)+1,ten=p>0&&p<=10;if(!x.again&&!ten)continue;
      toasts.push({...x,p,say:p===1?'Fastest lap of all':x.again?ten?`New best, ${nth(p)} on the board`:'New personal best':`Into the top ten, ${nth(p)}`})}if(!toastOn)toast()}}
  }catch(e){newsGap=Math.min(120,newsGap*2)}newsBusy=false;newsWait=newsGap}
setInterval(news,1000);
function nth(n){return n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th')}
const nth_=n=>n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th'),bsay=(s,bad)=>{$('bmsg').textContent=s;$('bmsg').className=bad?'bad':''};
// Your best clean lap goes on the leaderboard by itself, under the nickname you are driving as: when you set it, and when the game opens if it isn't there yet
let sending=null,asked='';
function sendBest(again){return;if(!board||!nick||sending)return sending;const L=mine.B,t=lapMs(),m=board.me||{},q=board.key+t;
  if(!t||(m.off&&t>=m.off)||m.bad===t||(q===asked&&!again))return null;asked=q;
  const lap=JSON.stringify([2,...['t','o','v','y'].map((k,j)=>{const q=[];for(let a=0;a<N;a+=4)q.push(Math.round(L[k][a]*[1000,100,10,100][j]));return q})]),a=Math.round(Gt(D.sect[0]*N,L)*1000),b=Math.round(Gt(D.sect[1]*N,L)*1000),n=nick,B=board;
  return sending=(async()=>{const e=await B.entry();if(e&&t>=e.t)return false;   // that name already has a quicker one
    await B.send(n,m.i||'',t,lap,[a,b-a,t-b]);const r=await B.load().catch(()=>null);
    if(r){online=r.top;record();if(mode==='run'&&r.pos)$('note').insertAdjacentHTML('beforeend',`<span>Leaderboard: ${nth(r.pos)} of ${Math.max(r.all,r.pos)}</span>`);if(!$('board').hidden){bform();bshow(r)}}B.sectors().then(q=>all=q).catch(()=>{});return true})()
    .catch(x=>{if(x.status===403||x.status===400)B.save({bad:t});else asked='';return false}).finally(()=>{sending=null;if(n!==nick)sendBest()})}
function bform(){const e=board.ent,own=board.own,t=lapMs(),m=board.me||{},go=t&&!(m.off&&t>=m.off)&&m.bad!==t&&(!e||t<e.t);
  $('bwhy').textContent=go?'Sending your best lap.':own?`${nick}: ${tms(e.t)} is on the board.`:e?`The best lap for ${nick} is ${tms(e.t)}, set on another device. Beat it and yours takes its place.`:'Set a clean lap and it goes on the board by itself.';for(const k of['bin','bsend','bdel'])$(k).hidden=!own}
function bshow(r){$('btop').replaceChildren(...r.top.slice(0,10).map((x,i)=>row(i+1,x.n,x.t,x.k===board.key,i<3?x:null)));$('bpos').textContent=r.pos?`You’re ${nth(r.pos)} of ${Math.max(r.all,r.pos)}.`:r.all?`${r.all} ${r.all===1?'driver':'drivers'} so far.`:'No times yet. Yours could be the first.'}
async function bload(){$('bpos').textContent='Loading';try{await sending;const r=await board.load();online=r.top;record();bform();bshow(r)}
  catch(e){$('btop').replaceChildren();$('bpos').textContent='Can’t reach the leaderboard right now. Check your connection, then open this again.'}}
const bopen=o=>{$('menu').classList.toggle('open',o);$('menu').classList.toggle('full',o);$('board').hidden=!o;$('front').hidden=o;$('board').classList.toggle('local',!board);$('bh').textContent={cp:'Clay Pigeon',bm:'Bournemouth',sc:'South Coast'}[HERE]+(board?' leaderboard':' laps');if(o&&!board){localLaps();$('bdone').focus({preventScroll:true})}else if(o){bsay('');$('binsta').value=board.me?.i||'';sendBest(true);bform();bload();$('bdone').focus({preventScroll:true})}else $('lead').focus({preventScroll:true})};
$('lead').onclick=()=>bopen(true);let backTo=false;$('bdone').onclick=()=>{bopen(false);if(backTo){backTo=false;if(mode==='pause')resume()}};
$('bform').onsubmit=async e=>{e.preventDefault();const m=await import('./board.js'),i=m.cleanInsta($('binsta').value);if(i&&!/^[a-z0-9._]{1,30}$/.test(i)){bsay('That Instagram name doesn’t look right. Check it, or leave it empty.',true);return}
  if(i===(board.me?.i||'')){bsay('Saved.');return}$('bsend').disabled=true;bsay('Saving');const ok=await board.insta(i).then(()=>true,()=>false);bsay(ok?'Saved.':'That didn’t save. Check your connection and try again.',!ok);$('bsend').disabled=false};
$('bdel').onclick=async()=>{const b=$('bdel');clearTimeout(b.tm);if(!b.sure){b.sure=1;b.textContent='Tap again to remove it';b.tm=setTimeout(()=>{b.sure=0;b.textContent='Remove my time'},7000);return}b.sure=0;b.textContent='Remove my time';try{await board.remove();bsay('Your time, nickname and Instagram name have been removed. A quicker lap will go back on.');online=await board.top(12).catch(()=>online);record();bform();bload()}catch(e){bsay('That didn’t work. Check your connection and try again.',true)}};
let restartOnly=false;const panel=o=>{$('menu').classList.toggle('open',o);$('panel').hidden=!o;$('front').hidden=o;$('panel').classList.toggle('many',$('sets').children.length>8)};$('opts').onclick=()=>{panel(true);$('done').focus({preventScroll:true})};$('done').onclick=()=>{panel(false);$('opts').focus({preventScroll:true})};
// a small click for menu buttons; after the button has done its own job, so turning Sound off is obeyed at once
$('menu').addEventListener('click',e=>{if(e.target.closest('button'))setTimeout(()=>snd.cue('tick'))},true);
$('play').onclick=go;$('restart').onclick=()=>{restartOnly=false;wipe(()=>start())};$('pause').onclick=pause;$('again').onclick=()=>{$('again').blur();if(mode==='run'){restartOnly=false;wipe(()=>start())}};$('rback').onclick=unwatch;$('recs').onclick=()=>{pause();bopen(true);backTo=true};$('home').onclick=home;

await Promise.race([livery.ready,new Promise(r=>setTimeout(r,20000))]);
if(WET)for(const p of document.querySelectorAll('#who p.fine'))if(p.textContent.startsWith('This name goes'))p.textContent='Your best laps in the rain are kept on this device under this name.';const FIRST=$('say').innerHTML;cards();sets();gfx();mode='menu';if(best)$('say').innerHTML=sayBest();record();$('hud').hidden=true;$('bar').firstElementChild.style.width='100%';$('lmsg').textContent='Ready';
// the loading picture lifts to show the same view, live, with the title and "press start" over it, like an arcade machine waiting for somebody.
// That first press is also what lets a phone play music
// back to the opening screen: the same view from the air, with the title, the ticker and "tap to start"
function home(){if(wiping)return;const f=()=>{mode='menu';lapOn=false;outLap=false;restartOnly=false;$('hud').hidden=true;$('menu').hidden=true;panel(false);who(false);$('board').hidden=true;$('front').hidden=false;$('menu').classList.remove('full','open');$('restart').hidden=$('home').hidden=true;$('play').textContent='Drive';$('ttl').innerHTML=TITLE;cards();$('say').innerHTML=best?sayBest():FIRST;record();const l=$('load');l.classList.remove('gone');l.classList.add('live');l.hidden=false;if(0)try{air=openAir();size()}catch(e){console.error('aerial',e);air=null}if(air)air.go=!calm;clock=Gh.T-10.6;tune.play(MV);document.activeElement?.blur?.()};wipe(f)}
const ready=()=>{if(!$('menu').hidden||wiping||replay)return;const live=$('load').classList.contains('live');if(live){snd.start();tune.play(MV);if(!calm)wipe(()=>{})}
  setTimeout(()=>{$('menu').hidden=false;if(air)air.menu=true;$('load').classList.add('gone');$('play').focus({preventScroll:true});setTimeout(()=>$('load').hidden=true,800)},live&&!calm?400:0)};
$('load').onclick=()=>{if($('load').classList.contains('live'))ready()};
const lift=()=>{if(!window.CLAY_QUICK&&(snd.cx||navigator.userActivation?.hasBeenActive||navigator.getAutoplayPolicy?.('audiocontext')==='allowed'))wake();if(window.CLAY_QUICK){document.body.classList.add('still');setTimeout(ready,300);return}$('load').classList.add('live');$('ps').firstElementChild.textContent=touch?'Tap to start':'Press start';if(air&&!calm)air.go=true;clock=Gh.T-10.6;try{if(sessionStorage.getItem('raw.clay.hop')){sessionStorage.removeItem('raw.clay.hop');setTimeout(ready,250)}}catch(e){}};
let padWas=true;const padPress=()=>{return false;let d=false;for(const g of navigator.getGamepads?.()||[])if(g?.connected&&(g.buttons[0]?.pressed||g.buttons[9]?.pressed))d=true;const r=d&&!padWas;padWas=d;return r};
document.addEventListener('visibilitychange',()=>{const c=snd.cx;if(!c)return;document.hidden?c.suspend?.():c.resume?.()});
if(touch)tilt.probe().then(q=>{if(q==='no'&&!tilt.on){noTilt=true;sets()}});
world.traverse(o=>{o.updateMatrix();o.matrixAutoUpdate=false});scene.traverse(o=>{if(o.isInstancedMesh){o.updateMatrix();o.matrixAutoUpdate=false}});scene.updateMatrixWorld(true);
{const hid=[];scene.traverse(o=>{if(!o.visible){hid.push(o);o.visible=true}});try{R.compile(scene,cam,RT);R.compile(inkS,inkC)}catch(e){}hid.forEach(o=>o.visible=false)}
if(0){const t0=performance.now();try{air=openAir();size()}catch(e){console.error('aerial',e);air=null}openAir.ms=performance.now()-t0}
HC=window.CLAY_HC=await (await import('../raw/outdoor.js')).make({R,scene,cam,me,touch,calm,opt,K,T,snd,tune,kart:'zip',dash:()=>({live:mode==='run',U:K.U,thr:K.thr,wait:cnt>0,mph:Math.hypot(K.vx,K.vy)*2.23694,delta:lapOn&&prog>4&&mine.L?lapT-Gt(Math.min(prog,N-.01)):null,on:lapOn,t:lapT,valid,last}),land:{kit:['clay1','clay2'],kerbs:SC.kerbs,kerbUp,SC,DD:D,trees:SC.trees,walls:['billys','hairpin','north','east','paddockfence','westfence'].map(k=>SC.barriers[k]),gz,grassAt,banks:Object.values(SC.barriers),scrub:(()=>{const L=[];let s=11;const r=()=>(s=(s*16807)%2147483647)/2147483647;for(let i=0;i<30000&&L.length<1100;i++){const x=-120+r()*240,y=-170+r()*340;const f=T.find(x,y),j=((Math.round(f.i)%D.n)+D.n)%D.n,q=T.pos(j,0),e=Math.abs(f.off)-(f.off>0?D.l:D.r)[j];if(e<9||e>70)continue;const up=gz(x,y)-gz(q.x,q.y);if(up<.9)continue;L.push([x,y,1.0+.7*r()])}return L})()}});size();
window.RAWGAME={track:HERE,start:g=>start(g),pause,resume,home,snd,tilt,pad,gp,full,release:()=>release(R),
 set(k,v){opt[k]=v;store.set(k,v);if(k==='sound')snd.on=v;if(k==='gfx')gfx();if(k==='ctl'||k==='pedal')layout()},
 get state(){return{mode,cnt,lapOn,lapT,valid,best,last,msg:MSG,mph:Math.hypot(K.vx,K.vy)*2.23694,delta:lapOn&&prog>4&&mine.L?lapT-Gt(Math.min(prog,N-.01)):null}}};window.RAWBRIDGE.attach(window.RAWGAME);
RAWGAME.lap={set(g){MLAP=g},at(i,lead){clock=(MLAP||Gh).t[Math.round(i)%N]-lead},st:MST,get:()=>MLAP,seek(t){clock=t},now:()=>clock,idx:(t,g)=>gIdx(t,g),play:null};
requestAnimationFrame(frame);{let n=0;const w=()=>++n<5?requestAnimationFrame(w):lift();w()}
// for tests only: publish_web.py cuts everything between the two marks out of the public copy
/*TEST*/window.CLAY={cornerN,cornerT,get replay(){return replay},tune,get air(){return air},set air(a){air=a},FLY,fly,openAir,adapt,get board(){return board},bopen,mine,line,get q(){return{pr,lite,settled:quality.settled,level:quality.name,auto:quality.auto,pending:quality.pend}},gz,SC,snd,segs,me,lamps,THREE,hd,hintSet(i){hint=i},hold:false,K,T,D,tilt,gp,surfAt,side,puff,get rot(){return rot},opt,start:(g=true)=>start(g),stick,pad,get s(){return{real,why,mode,prog,lapT,lapOn,valid,best,last,hint,pr}},set auto(f){auto=f},pause,get ghost(){return ghost},tick(dt,fx){if(mode==='run'){if(cnt>0)cnt=0;real+=dt;sim(dt);if(fx)effects(dt,true)}},R,scene,cam};/*END*/
