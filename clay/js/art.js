// Drawn like a poster: hard-edged tones, reflections cut into shapes, a heavy line round the outside and fine tapering lines within.
import * as THREE from 'three';
export const dark={on:false,hue:false,gold:false};   // set before anything is painted: the kart then takes its light from the lamps round it
export const wets={on:false};   // wet tyres: blocks and grooves cut in the tread
export const artU={px:{value:new THREE.Vector2(1/1600,1/900)},w:{value:1},shine:{value:0}};
// everything in the world is painted in three flat tones: sunlit, turned away, and a deep blue-violet shadow with a cut edge
export function flatTones(){const C=THREE.ShaderChunk;C.lights_fragment_end+=`
#ifdef LAMBERT
float artL=dot(reflectedLight.directDiffuse,vec3(1.))/max(dot(diffuseColor.rgb,vec3(1.)),.003)/.62;
{vec3 B=diffuseColor.rgb;float fw=fwidth(artL)*.7+.004,sa=smoothstep(.10-fw,.10+fw,artL),sb=smoothstep(.46-fw,.46+fw,artL);
reflectedLight.directDiffuse=mix(B*vec3(.30,.27,.47),mix(B*vec3(.76,.69,.80),B*vec3(1.09,1.06,1.),sb),sa);reflectedLight.indirectDiffuse=vec3(0.);}
#endif
`}
const INK='vec3(.0045,.0018,.0075)';
// tones: lit, turned away, in shadow, plus a cut reflection of sky and ground that slides over the bodywork
const TONE=g=>`
{vec3 B=diffuseColor.rgb;float L0=artL;
vec3 Vv=normalize(vViewPosition),Nw=inverseTransformDirection(normal,viewMatrix),Vw=inverseTransformDirection(Vv,viewMatrix),Rr=reflect(-Vw,Nw);
float lum=dot(B,vec3(.3,.59,.11)),dk=1.-smoothstep(.02,.09,lum),wh=smoothstep(.45,.75,lum);
float mt=${g>1?'smoothstep(.12,.30,lum)*(1.-smoothstep(.10,.30,max(B.r,max(B.g,B.b))-min(B.r,min(B.g,B.b))))':'0.'};wh=max(wh,mt);float wob=.035*sin(vArt.x*9.+vArt.y*5.)+.022*sin(vArt.x*23.-vArt.z*17.);
#define CUT(e,x) smoothstep((e)-fwidth(x)*.8,(e)+fwidth(x)*.8,x)
float a=CUT(.10,L0),b=CUT(.52,L0);
vec3 lo=B*mix(vec3(.40,.31,.52),vec3(.56,.55,.70),wh),md=B*mix(vec3(.72,.62,.84),vec3(.86,.85,.94),wh),c=mix(lo,mix(md,B*1.04,b),a);
float ry=Rr.y+wob;
${g===5?`// cloth: flat light and shade only. No reflections, no streaks, no hot spots
c=mix(B*mix(vec3(.56,.48,.66),vec3(.70,.69,.80),wh),B*.96,a)+vec3(.010,.009,.013)*dk*a;`:g===4?`// tyres: wet-look black when new, wearing through in streaks round the tread to a flat, dusty black
float top=CUT(.30,Nw.y+wob*.6);c=mix(vec3(.0135,.012,.017),vec3(.030,.028,.036),top*mix(.35,1.,a));c=mix(c,vec3(.0065,.005,.009),1.-CUT(-.35,Nw.y));if(lum>.05)c=mix(lo,mix(md,B*1.04,b),a);
if(shine>.003&&lum<.05){float an=atan(vArt.y,vArt.x),st=sin(vArt.z*310.+sin(an*2.)*.9)*.5+.5,s2=sin(vArt.z*127.+an*1.+1.7)*.5+.5,br=sin(an*5.+vArt.z*60.)*.5+.5,wr=st*.45+s2*.33+br*.22,sm=smoothstep(wr-.05,wr+.05,shine*1.12-.05);
vec3 g0=mix(vec3(.003,.0025,.006),vec3(.016,.015,.028),CUT(.25,ry));g0=mix(g0,vec3(.085,.09,.15),CUT(.50,ry)*(1.-CUT(.80,ry)));g0=mix(g0,vec3(.92,.94,1.),CUT(.600,ry)*(1.-CUT(.655,ry)));g0=mix(g0,vec3(.20,.21,.32),CUT(.08,ry)*(1.-CUT(.115,ry)));
float h4=dot(Nw,normalize(vec3(.55,.95,.42)+Vw));g0=mix(g0,vec3(1.),CUT(.975,h4));float f4=1.-abs(dot(Nw,Vw));g0=mix(g0,vec3(.12,.11,.20),CUT(.78,f4)*(1.-CUT(.90,f4))*step(-.2,Nw.y));c=mix(c,g0,sm);}${wets.on?`if(lum<.05){float an=atan(vArt.y,vArt.x)*3.8197,rr=length(vArt.xy),zz=vArt.z*29.,fz=fwidth(zz)*.8,fa=min(fwidth(an),.4)*.8,rw=floor(zz),cg=abs(fract(zz)-.5)*2.,ag=abs(fract(an+(zz-rw)*.55*(mod(rw,2.)<.5?1.:-1.)+rw*.37)-.5)*2.;float gr=max(smoothstep(.80-fz,.80+fz,cg),smoothstep(.76-fa,.76+fa,ag));gr*=smoothstep(.105,.112,rr);c=mix(c*1.35+vec3(.010,.010,.013),vec3(.0015,.0012,.003),gr*(1.-smoothstep(.45,.9,fz+fa)));}`:''}`:g>0?`float sky=CUT(.62,ry)*a,band=CUT(.10,ry)*(1.-CUT(.23,ry)),under=1.-CUT(-.18,ry);
c=mix(c,c*vec3(.56,.48,.70),under*.85*(1.-smoothstep(.10,.32,lum)));
c=mix(c,mix(B*1.45+vec3(.05,.04,.08),vec3(.80,.82,1.),mix(.10,.16,dk)),sky*.72*(1.-wh));
c=mix(c,mix(B*1.6+vec3(.07,.06,.10),vec3(.92,.90,1.),mix(.34,.30,dk)),band*mix(.45,1.,a));
float hs=dot(Nw,normalize(vec3(.55,.95,.42)+Vw));
${g===1||g===3?`// lacquer: a dark edge under the horizon, a white streak along it, a hot spot with an echo round it, and light catching the far edge
float cv=length(fwidth(Nw))/max(length(fwidth(vArt)),1e-5),cu=smoothstep(.7,1.9,cv),pt=(1.-dk*.35)*cu;c=mix(c,c*vec3(.50,.42,.60),CUT(-.03,ry)*(1.-CUT(.10,ry))*.8);
c=mix(c,vec3(1.),CUT(.150,ry)*(1.-CUT(.195,ry))*mix(.55,.95,a)*pt);
c=mix(c,vec3(1.),CUT(.72,ry)*(1.-CUT(.755,ry))*a*.55*pt);
float fr=1.-abs(dot(Nw,Vw));c=mix(c,B*1.3+vec3(.30,.27,.42),CUT(.80,fr)*(1.-CUT(.93,fr))*step(-.05,Nw.y)*.75);
c=mix(c,vec3(1.),CUT(${g===3?'.966':'.985'},hs)*a*cu);c=mix(c,vec3(1.),CUT(${g===3?'.925':'.955'},hs)*(1.-CUT(${g===3?'.940':'.963'},hs))*a*${g===3?'.60':'.38'}*cu);`:`c=mix(c,vec3(1.,.99,.95),CUT(.982,hs)*a);`}
${g===3?`// the helmet also mirrors a window: two tall panes, always on the shoulder of the shell nearest you
{vec2 q=normal.xy-vec2(-.40,.42);q=mat2(.86,.51,-.51,.86)*q;q.x+=q.y*q.y*.55;vec2 e=abs(q)-vec2(.125,.235);float w=max(fwidth(q.x),fwidth(q.y));float bx=1.-smoothstep(-w,w,max(e.x,e.y)-.0),br=smoothstep(.016-w,.016+w,abs(q.x+.03))*smoothstep(.014-w,.014+w,abs(q.y+.05));c=mix(c,vec3(1.),bx*br*.86);
vec2 k=normal.xy;float cr=length(k-vec2(-.10,.06));c=mix(c,B*1.25+vec3(.34,.30,.46),smoothstep(.86-w,.86+w,cr)*(1.-smoothstep(.93-w,.93+w,cr))*smoothstep(.05,.25,k.x-k.y*.4)*.85);}`:''}`:`float bd=CUT(.40,ry)*(1.-CUT(.66,ry));c=mix(c,B+vec3(.115,.115,.165),dk*bd*mix(.35,1.,a));c=mix(c,B+vec3(.30,.30,.38),dk*CUT(.47,ry)*(1.-CUT(.515,ry))*a);`}
${g===1?`{float sl=fract(vArt.x*1.15+vArt.y*.9-vArt.z*.8+dot(Vw,vec3(.9,.2,.7))),fl=(1.-smoothstep(.7,1.9,length(fwidth(Nw))/max(length(fwidth(vArt)),1e-5)))*b;c=mix(c,mix(B*1.35+vec3(.10),vec3(1.),.35),(CUT(.40,sl)*(1.-CUT(.47,sl))+CUT(.50,sl)*(1.-CUT(.52,sl)))*fl*.55*(1.-wh));}`:''}
${g===1?`// his legs, the seat and the fuel tank share the kart's livery picture but are not painted bodywork: flat cloth and plastic, no lacquer
#ifdef USE_MAP
{vec2 q=vMapUv;if((q.x>.340&&q.x<.657&&q.y>.3115&&q.y<.457)||q.y>.897||(q.x>.8485&&q.y>.1915&&q.y<.3095))c=mix(B*mix(vec3(.56,.48,.66),vec3(.70,.69,.80),wh),B*.96,a)+vec3(.010,.009,.013)*dk*a;}
#endif`:''}
c=mix(c,c*.12,smoothstep(-.55,-.75,Nw.y));
outgoingLight=c;}`;
// after dark there is no sky to mirror, and everything is as bright as the light it is standing in
const toneAt=g=>{let t=TONE(g);if(!dark.on)return t;t=t.replaceAll('vec3(.80,.82,1.)','vec3(.13,.15,.30)').replaceAll('vec3(.92,.90,1.)','vec3(.55,.56,.72)').replaceAll('vec3(.55,.95,.42)','normalize(nL[0].xyz-vec3(nK[0].x,nK[0].y+.5,nK[0].z))');const i=t.lastIndexOf('outgoingLight=c;');return t.slice(0,i)+'{float q=nKL/(nKL+.55)*1.35;c*=mix(vec3(.075,.08,.17),mix(vec3(.92,.90,.90),vec3(1.32,1.27,1.15),smoothstep(.6,1.15,q)),smoothstep(0.,.62,q));}'+(dark.hue?`{vec3 k0=vec3(nK[0].x,nK[0].y+.45,nK[0].z),h0=nHue(k0),o7=vec3(.3,.6,.3);float ex=dot(nHue(k0+vec3(.7,0.,0.))-nHue(k0-vec3(.7,0.,0.)),o7),ez=dot(nHue(k0+vec3(0.,0.,.7))-nHue(k0-vec3(0.,0.,.7)),o7);vec3 g7=normalize(vec3(ex,.02+.25*length(vec2(ex,ez)),ez));float n7=clamp(dot(Nw,g7)*.85+.22,0.,1.),f7=1.-abs(dot(Nw,Vw));c=c*vec3(1.04,1.,.98)+(B*1.3+.012)*h0*n7*1.6+h0*n7*.22*f7*f7;}`:'')+(dark.gold?`{vec3 W9=nAt(vViewPosition);float s9=nSunOn(W9),l9=-dot(Nw,nSD),r9=1.-abs(dot(Nw,Vw)),w9=fwidth(l9)*.8+.02;c+=(B*1.05+.03)*nSC*s9*(.62*smoothstep(.16-w9,.16+w9,l9)+.38*smoothstep(.55-w9,.55+w9,l9)+.10)*.62+nSC*s9*.20*r9*r9*step(.0,l9);c+=(B*1.1+.01)*nWarm(W9)*(.45+.55*max(0.,l9));}`:'')+t.slice(i)};
export function tone(m,g){m.defines={...m.defines,KARTY:1};const f=m.onBeforeCompile,k=m.customProgramCacheKey?.()||'';m.onBeforeCompile=(s,r)=>{f?.(s,r);s.uniforms.shine=artU.shine;
  s.vertexShader=s.vertexShader.replace('void main() {','varying vec3 vArt;\nvoid main() {').replace('#include <project_vertex>','#include <project_vertex>\nvArt=transformed;');
  s.fragmentShader=s.fragmentShader.replace('void main() {','varying vec3 vArt;uniform float shine;\nvoid main() {').replace('#include <opaque_fragment>',toneAt(g)+'\ngl_FragColor=vec4(outgoingLight,0.);')};m.customProgramCacheKey=()=>'art'+g+k;m.needsUpdate=true}
// normals shared by every face that meets at a point, so the outer line has no gaps at corners
function shared(q){const P=q.attributes.position,N=q.attributes.normal,M=new Map(),k=i=>Math.round(P.getX(i)*4e3)+','+Math.round(P.getY(i)*4e3)+','+Math.round(P.getZ(i)*4e3),o=new Float32Array(P.count*3),K=[];
  for(let i=0;i<P.count;i++){const s=K[i]=k(i);let e=M.get(s);e||M.set(s,e=[0,0,0]);e[0]+=N.getX(i);e[1]+=N.getY(i);e[2]+=N.getZ(i)}
  for(let i=0;i<P.count;i++){const e=M.get(K[i]),l=Math.hypot(...e)||1;o[i*3]=e[0]/l;o[i*3+1]=e[1]/l;o[i*3+2]=e[2]/l}q.setAttribute('sn',new THREE.BufferAttribute(o,3));return K}
const hullMat=(bend,px,push,key)=>{const m=new THREE.MeshLambertMaterial({side:THREE.BackSide});m.onBeforeCompile=(s,r)=>{bend?.(s,r);s.uniforms.apx=artU.px;s.uniforms.aw=artU.w;
  
  s.vertexShader='uniform vec2 apx;uniform float aw;\n'+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
vec3 nv=normalize(transformedNormal);vec2 dv=normalize(nv.xy+1e-5);float hv=mix(.62,1.35,smoothstep(.55,-.75,inverseTransformDirection(nv,viewMatrix).y));
gl_Position.xy+=dv*apx*2.*aw*${px.toFixed(2)}*hv*clamp(pow(projectionMatrix[1][1]/max(.2,-mvPosition.z)/.47,.85),.22,1.5)*gl_Position.w;{vec4 q=projectionMatrix*vec4(mvPosition.xy,mvPosition.z-${push.toFixed(3)},1.);gl_Position.z=q.z/q.w*gl_Position.w;}`);
  s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`gl_FragColor=vec4(${INK},0.);`)};m.customProgramCacheKey=()=>'hull'+key;return m};
// feature lines: panel edges and creases, joined into strokes that swell in the middle and thin out at the ends
function strokes(q,K,o={}){const I=q.index,P=q.attributes.position,N=q.attributes.normal,n=(I?I.count:P.count)/3,id=(t,j)=>I?I.getX(t*3+j):t*3+j,E=new Map(),V=new Map(),v3=i=>new THREE.Vector3().fromBufferAttribute(P,i),nr=i=>new THREE.Vector3().fromBufferAttribute(N,i);
  for(let t=0;t<n;t++){const a=[0,1,2].map(j=>id(t,j)),p=a.map(v3),f=p[1].clone().sub(p[0]).cross(p[2].clone().sub(p[0]));if(f.length()<1e-10)continue;f.normalize();for(let j=0;j<3;j++){const x=a[j],y=a[(j+1)%3],kx=K[x],ky=K[y];if(kx===ky)continue;const k=kx<ky?kx+'|'+ky:ky+'|'+kx;let e=E.get(k);e||E.set(k,e={a:kx,b:ky,pa:p[j],pb:p[(j+1)%3],f:[],s:[]});e.f.push(f);e.s.push(nr(kx<ky?x:y))}}
  const G=new Map(),L=[];for(const e of E.values()){let c=e.f.length===1;if(e.f.length===2){const d=e.f[0].dot(e.f[1]),s=e.s[0].dot(e.s[1]);c=(d<.80&&s<.96)||d<.30}if(!c)continue;const i=L.push(e)-1;for(const k of[e.a,e.b])(G.get(k)||G.set(k,[]).get(k)).push(i);V.set(e.a,e.pa);V.set(e.b,e.pb)}
  const used=new Uint8Array(L.length),A=[],B=[],T=[];
  const walk=(i,at)=>{const out=[];let e=L[i],k=at;for(;;){const fr=k===e.a?e.b:e.a,d=V.get(k).clone().sub(V.get(fr)).normalize();let bi=-1,bd=.72;for(const j of G.get(k)){if(used[j])continue;const g=L[j],to=g.a===k?g.b:g.a,c=V.get(to).clone().sub(V.get(k)).normalize().dot(d);if(c>bd){bd=c;bi=j}}if(bi<0)return out;used[bi]=1;e=L[bi];k=e.a===k?e.b:e.a;out.push(k)}};
  for(let i=0;i<L.length;i++){if(used[i])continue;used[i]=1;const e=L[i],C=[...walk(i,e.a).reverse(),e.a,e.b,...walk(i,e.b)].map(k=>V.get(k));let l=0;const S=[0];for(let j=1;j<C.length;j++)S.push(l+=C[j].distanceTo(C[j-1]));if(l<(o.min||.03))continue;const loop=C[0].distanceTo(C.at(-1))<1e-3;
    for(let j=1;j<C.length;j++){A.push(...C[j-1].toArray());B.push(...C[j].toArray());T.push(loop?.5:S[j-1]/l,loop?.5:S[j]/l,Math.min(1,.55+l*1.1))}}
  if(!A.length)return null;const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([0,-1,0,1,-1,0,1,1,0,0,1,0]),3));g.setIndex([0,1,2,0,2,3]);g.setAttribute('pa',new THREE.InstancedBufferAttribute(new Float32Array(A),3));g.setAttribute('pb',new THREE.InstancedBufferAttribute(new Float32Array(B),3));g.setAttribute('tt',new THREE.InstancedBufferAttribute(new Float32Array(T),3));g.instanceCount=T.length/3;return g}
const lineMat=(w,far=0)=>new THREE.ShaderMaterial({uniforms:{apx:artU.px,aw:artU.w},side:THREE.DoubleSide,vertexShader:`attribute vec3 pa,pb;attribute vec4 tt;uniform vec2 apx;uniform float aw;varying float dk;
void main(){vec4 a=modelViewMatrix*vec4(pa,1.),b=modelViewMatrix*vec4(pb,1.);float z=max(.2,min(-a.z,-b.z));a.xyz*=1.-.010/max(.3,-a.z);b.xyz*=1.-.010/max(.3,-b.z);vec4 p=projectionMatrix*a,q=projectionMatrix*b;vec2 d=(q.xy/q.w-p.xy/p.w)/apx,n=normalize(vec2(-d.y,d.x)+1e-6);dk=tt.w;
float t=mix(tt.x,tt.y,position.x),w=aw*${w.toFixed(2)}*mix(1.,.65,tt.w)*tt.z*pow(max(0.,4.*t*(1.-t)),.55)*clamp(pow(projectionMatrix[1][1]/z/.47,.85),.22,1.5);${far?'w*=1.-smoothstep(.55,1.,z/'+far.toFixed(1)+');if(z>'+far.toFixed(1)+'){gl_Position=vec4(9.);return;}':''}vec4 o=mix(p,q,position.x);o.xy+=(n*position.y*w+normalize(d+1e-6)*(position.x-.5)*.6)*apx*o.w;gl_Position=o;}`,fragmentShader:'varying float dk;void main(){gl_FragColor=vec4(mix(vec3(.0045,.0018,.0075),vec3(.110,.100,.170),dk),0.);\n#include <colorspace_fragment>\n}'});
// everything is joined up part by part, so the line work costs a handful of draws. A phone gets the heavy outer line and the longer inner strokes
export function illustrate(root,parts,small){let n=0;const LM=lineMat(small?2.0:2.3);
  for(const[k,part]of Object.entries(parts)){if(k==='dash'||!part)continue;const L=[];part.traverse(o=>{if(o.isMesh&&o.material.isMeshLambertMaterial)L.push(o)});if(!L.length)continue;const bend=k==='arms'?L[0].material.onBeforeCompile:null,P=[],S=[],I=[],A=[],B=[],T=[];let v0=0;
    for(const o of L){const q=o.geometry,K=shared(q),m=o.material,h={};m.color.getHSL(h);const dark=o.userData.dark?1:0;tone(m,o.userData.gloss??1);
      const N=bend?q.attributes.normal:q.attributes.sn,c=q.attributes.position.count;for(let i=0;i<c;i++){P.push(q.attributes.position.getX(i),q.attributes.position.getY(i),q.attributes.position.getZ(i));S.push(N.getX(i),N.getY(i),N.getZ(i))}
      if(q.index)for(let i=0;i<q.index.count;i++)I.push(q.index.getX(i)+v0);else for(let i=0;i<c;i++)I.push(i+v0);v0+=c;
      if(!bend){const e=strokes(q,K,{min:small?.07:.03});if(e){const a=e.attributes;A.push(...a.pa.array);B.push(...a.pb.array);for(let i=0;i<e.instanceCount;i++){const w=q.attributes.color;T.push(a.tt.array[i*3],a.tt.array[i*3+1],a.tt.array[i*3+2],dark)}}}q.deleteAttribute('sn')}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(S,3));g.setIndex(I);
    const thin=k==='head';for(const[px,push,z]of thin?(small?[[2.2,.16,'hd']]:[[1.0,.012,'hi'],[2.5,.34,'hd']]):small?[[5.2,.16,'out']]:[[1.7,.012,'in'],[6.2,.34,'out']]){const h=new THREE.Mesh(g,hullMat(bend,px,push,z+(bend?'arm':'')));h.frustumCulled=false;L[0].parent.add(h);n++}
    if(A.length){const e=new THREE.InstancedBufferGeometry();e.setAttribute('position',new THREE.BufferAttribute(new Float32Array([0,-1,0,1,-1,0,1,1,0,0,1,0]),3));e.setIndex([0,1,2,0,2,3]);e.setAttribute('pa',new THREE.InstancedBufferAttribute(new Float32Array(A),3));e.setAttribute('pb',new THREE.InstancedBufferAttribute(new Float32Array(B),3));e.setAttribute('tt',new THREE.InstancedBufferAttribute(new Float32Array(T),4));e.instanceCount=T.length/4;const l=new THREE.Mesh(e,LM);l.frustumCulled=false;L[0].parent.add(l);n++}}
  return n}
// his real shadow, but solid ink with a clean cut edge, and a pool of black under the floor
export function pool(){const G=new THREE.Group(),g=new THREE.PlaneGeometry(5,5);g.rotateX(-Math.PI/2);const m=new THREE.ShadowMaterial({color:'#07030c',transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-6});
  m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace(/gl_FragColor = vec4\( color, opacity \* \( 1\.0 - getShadowMask\(\) \) \);/,'float sm=1.-getShadowMask();gl_FragColor=vec4(color,smoothstep(.42,.58,sm)*.93);')};m.customProgramCacheKey=()=>'inksh';
  const a=new THREE.Mesh(g,m);a.receiveShadow=true;a.renderOrder=1;a.position.y=.012;const q=new THREE.PlaneGeometry(2.4,1.7);q.rotateX(-Math.PI/2);
  const b=new THREE.Mesh(q,new THREE.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-8,vertexShader:'varying vec2 p;void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec2 p;float bx(vec2 q,vec2 b,float r){q=abs(q)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
void main(){float d=min(bx(p-vec2(.02,0.),vec2(.72,.40),.10),min(bx(vec2(p.x+.39,abs(p.y)-.50),vec2(.15,.085),.04),bx(vec2(p.x-.54,abs(p.y)-.49),vec2(.14,.075),.04)));float a=1.-smoothstep(0.,fwidth(d)*1.5,d);if(a<.02)discard;gl_FragColor=vec4(.0022,.0009,.0037,a*.95);}`}));b.renderOrder=2;b.position.y=.014;G.add(a,b);return G}

// long dry-brush strokes that run the way the track runs. u: metres across, v: metres along; the answer is 0 or 1 with a clean edge
const BRUSH=`
float a1(float x){return fract(sin(x*127.1)*43758.5453);}
float brush(vec2 q,float w,float l,float keep){float k=floor(q.x/w),r=a1(k+3.7),z=q.y/l+r*7.3,c=floor(z),h=a1(k*7.1+c*13.7),f=fract(z);float x=abs(fract(q.x/w)-.5)*2.,e=min(f,1.-f)*2.,wd=smoothstep(0.,.55,e)*(.55+.45*h),aa=fwidth(q.x/w)*2.+.02;return step(1.-keep,h)*(1.-smoothstep(wd-aa,wd+aa,x));}`;
// tarmac: flat grey, a darker line where the rubber is, and brush strokes instead of specks
export function road(m,hasLine){const f=m.onBeforeCompile;m.onBeforeCompile=(s,r)=>{f.call(m,s,r);s.fragmentShader=s.fragmentShader.replace('void main() {',BRUSH+'\nvoid main() {').replace('float f1=',`{vec2 rq=${hasLine?'vec2(vrl.x,vrl.z)':'vec2(wq.x*.8+wq.y*.6,wq.y*.8-wq.x*.6)'};float wob=(texture2D(soft,vec2(rq.y*.013,.3)).r-.5)*1.6,fn=1.-smoothstep(26.,75.,vz);rq.x+=wob*.5;
vec3 g0=vec3(.150,.146,.190);
${hasLine?`float jag=(brush(rq,.21,9.,.55)-.5)*.42,wk=vrl.y,rd=abs(vrl.x)+jag*fn,rf=fwidth(vrl.x)+.02,lw=.55+.60*wk;
float b1=(1.-smoothstep(lw*1.5-rf,lw*1.5+rf,rd))*step(.01,wk),b2=(1.-smoothstep(lw*.62-rf,lw*.62+rf,rd+jag*.2))*step(.01,wk);g0=mix(g0,vec3(.108,.103,.142),b1*(.45+.55*wk));g0=mix(g0,vec3(.066,.062,.092),b2*(.25+.60*wk));`:''}
g0*=1.+.16*brush(rq,.34,11.,.30)*fn-.20*brush(rq+3.1,.27,7.5,.26)*fn+.10*brush(rq+9.7,.95,24.,.35)*(1.-smoothstep(60.,150.,vz));
float ck=abs(texture2D(soft,wq*.047+.2).r-.5);g0=mix(g0,vec3(.020,.017,.030),0.);
{float cw=texture2D(soft,wq*.047+.2).r-.5,ws=max(length(fwidth(wq)),1e-5),gw=max(length(vec2(dFdx(cw),dFdy(cw)))/ws,1e-5),dw=abs(cw)/gw;g0=mix(g0,vec3(.020,.017,.030),(1.-smoothstep(.022,.026+ws*.8,dw))*step(.020,gw)*step(.505,f2)*.85*(1.-smoothstep(35.,80.,vz)));}
diffuseColor.rgb=g0;}
float f1=`)};m.customProgramCacheKey=()=>'road'+hasLine;m.needsUpdate=true}
// grass: three flat greens in big swathes with a brushed edge, and short upright dabs near by
export function turf(m,verge,dry){const f=m.onBeforeCompile;m.onBeforeCompile=(s,r)=>{f.call(m,s,r);s.fragmentShader=s.fragmentShader.replace('void main() {',BRUSH+'\nvoid main() {').replace('float f1=',`{vec2 q=vec2(dot(wq,vec2(.79,.61)),dot(wq,vec2(-.61,.79)));float fn=1.-smoothstep(12.,38.,vz),jg=(brush(q,.13,1.5,.6)-.5)*.055*fn,t2=f2*.6+f3*.4+jg,aa=fwidth(t2)+.002;
vec3 g0=vec3(.190,.440,.052);g0=mix(g0,vec3(.100,.300,.040),smoothstep(.530-aa,.530+aa,t2));g0=mix(g0,vec3(.330,.600,.075),1.-smoothstep(.462-aa,.462+aa,t2));
float ms=step(.5,fract(q.x/6.4));g0*=1.+.09*ms*n3;g0*=1.-.30*brush(q,.09,.9,.22)*(1.-smoothstep(8.,24.,vz))+.28*brush(q+5.3,.10,1.1,.16)*(1.-smoothstep(8.,24.,vz));
g0=mix(g0,vec3(.95,.70,.03),smoothstep(.5,.65,dt.b)*step(.558,f3)*n1);g0=mix(g0,vec3(.95,.95,.9),smoothstep(.5,.65,dt.a)*step(f3,.432)*n1);
g0=mix(g0,vec3(.165,.400,.050),smoothstep(45.,170.,vz)*.62);
${dry?`// late summer at the seaside: straw showing through where the ground is thin, and the bank left to grow wild
{float s8=texture2D(soft,wq*.043+.7).r*.55+f3*.45+jg*1.6,sa=fwidth(s8)+.003,s9=smoothstep(.498-sa,.498+sa,s8)*.46+smoothstep(.548-sa,.548+sa,s8)*.40;vec3 stw=mix(vec3(.50,.42,.115),vec3(.62,.50,.18),brush(q+2.,.08,1.0,.35)*fn);g0=mix(g0,stw,s9*(1.-.72*smoothstep(55.,130.,vz)));
float bk=smoothstep(.8,1.7,wh)*step(6.,wq.x)*step(abs(wq.y),46.),b7=texture2D(soft,wq*vec2(.16,.16)+.15).r;vec3 wd=mix(vec3(.105,.165,.040),vec3(.330,.265,.085),smoothstep(.47,.53,b7+jg));wd=mix(wd,vec3(.085,.135,.038),smoothstep(.56,.60,f3+jg));wd*=1.+.35*brush(q*1.3,.12,.7,.35)*fn-.30*brush(q+7.,.10,.6,.30)*fn;g0=mix(g0,wd,bk*.94);}`:''}
${verge?'float vb=1.-abs(vMapUv.x-.5)*2.;g0=mix(g0,vec3(.20,.150,.085),smoothstep(.78,.80,vb*.9+f3*.65+jg*2.));':''}
diffuseColor.rgb=g0;}
float f1=`)};m.customProgramCacheKey=()=>'turf'+!!verge+!!dry;m.needsUpdate=true}
// trees: a fir is drawn as rows of hanging boughs with a saw-tooth edge, a broadleaf tree as overlapping puffs, each with its own dark underside
export function treeMat(kind){const m=new THREE.MeshLambertMaterial({color:'#ffffff',side:THREE.DoubleSide,vertexColors:true});m.onBeforeCompile=s=>{
  s.vertexShader=s.vertexShader.replace('void main() {','varying vec3 lp;varying float vz;\nvoid main() {').replace('#include <beginnormal_vertex>',kind==='fir'?'vec3 objectNormal=normalize(vec3(position.x,.10*length(position.xz)+.05,position.z)+1e-4);':'vec3 objectNormal=normalize(position+vec3(0.,.12,0.));').replace('#include <project_vertex>','#include <project_vertex>\nlp=position;vz=-mvPosition.z;');
  s.fragmentShader=s.fragmentShader.replace('void main() {',`varying vec3 lp;varying float vz;float hh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}\nvoid main() {`).replace('#include <map_fragment>',kind==='fir'?`float an=atan(lp.z,lp.x)*3.183,rows=8.,near=1.-smoothstep(45.,120.,vz);float st=0.,edge=0.;
{float y=(1.-pow(clamp(lp.y,0.,1.),1.15))*rows;float lane=floor(an),hr=hh(vec2(mod(lane,20.),3.)),z=abs(fract(an)-.5)*2.;float q=y+z*z*1.15+hr*2.7+.18*sin(an*13.),f=fract(q),w=fwidth(q);st=smoothstep(.66-w,.66+w,f)*(1.-smoothstep(1.-w*1.5,1.,f));edge=(1.-smoothstep(.13-w,.13+w,f))*step(z,.7);}
diffuseColor.rgb*=vec3(1.05,1.35,.95);diffuseColor.rgb*=mix(.86,mix(1.04,.62,st),near);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.45+vec3(.01,.02,0.),clamp(edge,0.,1.)*(1.-st)*near*.55);`:`vec3 dn=normalize(lp);vec2 q=vec2(atan(dn.z,dn.x)*1.5915,dn.y*2.6);float near=1.-smoothstep(45.,130.,vz);vec2 i0=floor(q);float best=9.;vec2 bd=vec2(0.);for(int a=-1;a<2;a++)for(int b=-1;b<2;b++){vec2 c=i0+vec2(float(a),float(b));vec2 cw=vec2(mod(c.x+10.,10.),c.y),o=c+.5+.36*(vec2(hh(cw),hh(cw+7.7))*2.-1.),e=q-o;float d=dot(e,e)-o.y*.05;if(d<best){best=d;bd=e;}}
float sh=length(bd-vec2(-.10,.20)),w=fwidth(sh);float dk=smoothstep(.52-w,.52+w,sh)*step(bd.y,.22),lt=1.-smoothstep(.30-w,.30+w,length(bd-vec2(.10,.26)));
diffuseColor.rgb*=vec3(1.,1.18,.85);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*mix(1.,.55,dk),near);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.35,lt*near);`)};m.customProgramCacheKey=()=>'tree'+kind;return m}

export function curb(m,worn){const f=m.onBeforeCompile;m.onBeforeCompile=(s,r)=>{f.call(m,s,r);s.fragmentShader=s.fragmentShader.replace('void main() {',BRUSH+'\nvoid main() {').replace('float f1=',`{float fw=fwidth(vMapUv.y),far=smoothstep(.10,.34,fw),bl=abs(fract(vMapUv.y/2.6)-.5)*2.6-.65,jg=(brush(vec2(vMapUv.x*1.2,vMapUv.y),.10,.55,.6)-.5)*.16*(1.-far),pt=smoothstep(-.02-fw,.02+fw,bl+jg);pt=mix(pt,.5,smoothstep(.8,2.4,fw));
vec3 rd=vec3(.80,.030,.045),wt=vec3(.90,.87,.80);rd*=1.-.30*brush(vec2(vMapUv.x*1.2+.7,vMapUv.y),.13,1.3,.35)*(1.-far);wt*=1.-.18*brush(vec2(vMapUv.x*1.2+4.7,vMapUv.y),.12,1.1,.40)*(1.-far);
vec3 g0=mix(wt,rd,pt);float jn=abs(fract(vMapUv.y/.52)-.5)*2.;g0=mix(g0,vec3(.035,.02,.04),smoothstep(.955-fw*2.,.975,jn)*(1.-far)*.75);${worn?`{float bk=floor(vMapUv.y/1.3),h8=fract(sin(bk*91.7)*437.5),n8=texture2D(soft,vec2(vMapUv.x*.35+h8,vMapUv.y*.23)).r+(h8-.5)*.17+(brush(vec2(vMapUv.x*1.2+2.,vMapUv.y),.09,.5,.55)-.5)*.045*(1.-far),wa=fwidth(n8)+.004;vec3 br=mix(vec3(.36,.36,.40),vec3(.50,.47,.42),step(.5,h8));br*=1.-.25*brush(vec2(vMapUv.x*1.2+9.,vMapUv.y),.12,.8,.4)*(1.-far);g0=mix(g0,br,smoothstep(.535-wa,.535+wa,n8)*.88);}`:''}diffuseColor.rgb=g0;}
float f1=`)};m.customProgramCacheKey=()=>'curb'+!!worn;m.needsUpdate=true}

// buildings, roofs and stands: drawn corners, one stroke each, all in a single draw
export function corners(meshes,scene,small){const A=[],B=[],T=[],M=new THREE.Vector3();for(const o of meshes){o.updateWorldMatrix(true,false);const q=o.geometry.clone();q.applyMatrix4(o.matrixWorld);if(!q.attributes.normal)q.computeVertexNormals();const P=q.attributes.position,K=[];for(let i=0;i<P.count;i++)K.push(Math.round(P.getX(i)*200)+','+Math.round(P.getY(i)*200)+','+Math.round(P.getZ(i)*200));const e=strokes(q,K,{min:small?1.6:.7});if(!e)continue;const a=e.attributes;for(const v of a.pa.array)A.push(v);for(const v of a.pb.array)B.push(v);for(let i=0;i<e.instanceCount;i++)T.push(a.tt.array[i*3],a.tt.array[i*3+1],1,0)}
  if(!A.length)return 0;const e=new THREE.InstancedBufferGeometry();e.setAttribute('position',new THREE.BufferAttribute(new Float32Array([0,-1,0,1,-1,0,1,1,0,0,1,0]),3));e.setIndex([0,1,2,0,2,3]);e.setAttribute('pa',new THREE.InstancedBufferAttribute(new Float32Array(A),3));e.setAttribute('pb',new THREE.InstancedBufferAttribute(new Float32Array(B),3));e.setAttribute('tt',new THREE.InstancedBufferAttribute(new Float32Array(T),4));e.instanceCount=T.length/4;const l=new THREE.Mesh(e,lineMat(3.4,small?70:130));l.name='corners';l.frustumCulled=false;scene.add(l);return e.instanceCount}
