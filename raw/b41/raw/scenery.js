// trees, hedges, scrub and grass: pictures of real shapes that turn to face the lens, each with its own hollows and lie of the leaf, lit by the place they stand in
import * as THREE from 'three';
const D='raw/veg/';
const VV=`attribute vec4 iP,iU,iS;attribute vec3 iT;varying vec2 vU;varying vec3 vP,vR,vF,vT;varying float vH;
void main(){vec3 b=iP.xyz,e=cameraPosition-b;e.y=0.;vec3 f=normalize(e+vec3(1e-4,0.,0.));
#ifdef FIXED
f=vec3(sin(iP.w),0.,cos(iP.w));if(dot(f,e)<0.)f=-f;
#endif
vec3 r=vec3(f.z,0.,-f.x);vec3 p=b+r*position.x*iS.x+vec3(0.,position.y*iS.y-iS.z,0.);vR=r*iS.w;vF=f;vP=p;vH=position.y*iS.y;vT=iT;float x=iS.w>0.?position.x+.5:.5-position.x;vU=vec2(mix(iU.x,iU.z,x),mix(iU.w,iU.y,position.y));gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;
const VF=SKY=>`precision highp float;varying vec2 vU;varying vec3 vP,vR,vF,vT;varying float vH;uniform sampler2D ca,cd;uniform vec2 sz;
${SKY}
void main(){vec2 q=vU*sz;float l=max(0.,.5*log2(max(dot(dFdx(q),dFdx(q)),dot(dFdy(q),dFdy(q)))));vec4 c=texture2D(ca,vU);if(c.a*mix(1.,1.25,clamp(l*.25,0.,1.))<.5+(hash1(gl_FragCoord.xy)-.5)*.5*clamp(l*.5,0.,1.))discard;vec3 k=texture2D(cd,vU).rgb;vec3 V=cameraPosition-vP;float d=length(V);V/=d;
vec2 m=k.gb*2.-1.;float occ=.10+.98*k.r;
#ifdef SMALL
occ=.45+.6*k.r;vec3 n=normalize(vec3(0.,1.,0.)+vR*m.x*.35);
#else
vec3 n=normalize(vR*m.x+vec3(0.,m.y,0.)+vF*sqrt(max(1.-dot(m,m),.02)));
#endif

#ifdef AOT
#ifdef SMALL
occ*=mix(.25,1.,aoAt(vP.xz));
#endif
#endif
vec3 a=pow(c.rgb,vec3(2.2))*vT;vec3 o=a*irr(vec3(vP.x,min(vP.y,kp.y+1.5),vP.z),n)*occ*UPLIT;
gl_FragColor=vec4(haze(o,V,d),d/64.);}`;
export async function planter({R,scene,G,sky,low,blue}){
  const TL=new THREE.TextureLoader(),s=low?'_s':'',tx=n=>new Promise((ok,no)=>TL.load(D+n,t=>{t.flipY=false;t.colorSpace=THREE.NoColorSpace;t.anisotropy=low?2:8;ok(t)},undefined,no)),[ca,cd,J]=await Promise.all([tx(`atlas_col${s}.webp`),tx(`atlas_dat${s}.webp`),fetch(D+'veg.json').then(r=>r.json())]);
  const C={},K={};for(const c of J.cards){C[c.name]=c;(K[c.kind]??=[]).push(c)}
  const u=v=>({value:v}),U={...G,ca:u(ca),cd:u(cd),sz:u(new THREE.Vector2(ca.image.width,ca.image.height))},mk=def=>new THREE.ShaderMaterial({vertexShader:VV,fragmentShader:VF(sky),uniforms:U,defines:{UPLIT:blue?'mix(1.5,.75,smoothstep(3.,13.,vH))':'1.',...def},side:THREE.DoubleSide}),mats={big:mk({}),fixed:mk({FIXED:1}),small:mk({SMALL:1})};
  const quad=new THREE.PlaneGeometry(1,1).translate(0,.5,0),cells=[];
  // items: {c:card, x,y:height,z, s:scale, sx, t:[r,g,b], f:flip, a:angle}
  const plant=(L,mat='big',{size=1e6,far=1e6}={})=>{const M=new Map();for(const i of L){const k=Math.floor(i.x/size)+','+Math.floor(i.z/size);(M.get(k)||M.set(k,[]).get(k)).push(i)}
    for(const Q of M.values()){const n=Q.length,g=new THREE.InstancedBufferGeometry();g.index=quad.index;g.setAttribute('position',quad.attributes.position);const a=[4,4,4,3].map(k=>new Float32Array(n*k));let mx=0,mz=0;Q.forEach((i,j)=>{const c=i.c,s=i.s||1;a[0].set([i.x,i.y,i.z,i.a||0],j*4);a[1].set([c.u0,c.v0,c.u1,c.v1],j*4);a[2].set([c.w*s*(i.sx||1),c.h*s,c.base*s,i.f?-1:1],j*4);a[3].set(i.t||[1,1,1],j*3);mx+=i.x/n;mz+=i.z/n});
      ['iP','iU','iS','iT'].forEach((k,j)=>g.setAttribute(k,new THREE.InstancedBufferAttribute(a[j],j<3?4:3)));g.instanceCount=n;const m=new THREE.Mesh(g,mats[mat]);m.frustumCulled=false;m.name='veg';m.userData.keep=1;let r=0;for(const i of Q)r=Math.max(r,Math.hypot(i.x-mx,i.z-mz));m.userData.c=[mx,mz,r,far];scene.add(m);cells.push(m)}};
  const F=new THREE.Vector3();
  return{C,K,plant,step(cam){cam.getWorldDirection(F);const x=cam.position.x,z=cam.position.z;for(const m of cells){const[a,b,r,far]=m.userData.c,dx=a-x,dz=b-z,d=Math.hypot(dx,dz);m.visible=d-r<far&&(d<r+4||dx*F.x+dz*F.z>-r-d*.15)}}}}
// what grows where. S: list of [x,y,height,width,kind], ground: height of the land, grass: is this spot grass
export async function grow(o){const{T,DD,trees,gz,grassAt,low,blue,hedges=[],banks=[]}=o,P=await planter(o);let sd=77;const r=()=>(sd=(sd*16807)%2147483647)/2147483647,pk=a=>a[Math.floor(r()*a.length)],{K}=P,L=[],put=(c,x,y,h,o={})=>L.push({c,x,z:-y,y:gz(x,y)-.05,s:h/c.h,f:r()<.5,...o});
  const G0=blue?[1.1,1.05,1]:[.98,.93,.92],tint=(k=.16)=>{const v=1-k/2+r()*k;return G0.map((g,i)=>g*v*(i===0?1+(r()-.5)*.14:1))};
  for(const[x,y,h,w,k]of trees){const far=Math.hypot(x,y)>190;if(k==='c'){put(pk(K.conifer.filter(c=>!/2|5/.test(c.name)||r()<.12)),x,y,h*1.02,{t:tint(),sx:1.15+r()*.3});}
    else if(k==='h'||h<3.4){if(h<1.2){put(pk(K.scrub.slice(0,5)),x,y,1.1+r()*.6,{t:tint()});continue}for(let j=0;j<(low?1:2);j++)put(pk([...K.scrub.slice(0,4),...K.hedge]),x+(r()-.5)*1.6,y+(r()-.5)*1.6,h*(.8+r()*.45),{t:tint(.25)})}
    else{put(pk(K.broadleaf),x,y,h*1.12,{t:tint(.25),sx:.95+r()*.3});if(!far&&r()<.5)put(pk(K.scrub.slice(0,4)),x+(r()-.5)*3,y+(r()-.5)*3,1.4+r(),{t:tint()})}}
  // nothing may lean over the road: a crown is only as wide as there is room for
  for(const i of L){const f=T.find(i.x,-i.z),j=((Math.round(f.i)%DD.n)+DD.n)%DD.n,room=Math.abs(f.off)-(f.off>0?DD.l:DD.r)[j]+.6,w=i.c.w*i.s*(i.sx||1)/2;if(w>room)i.sx=(i.sx||1)*Math.max(.25,room/w)}
  // scrub on a bank: [x, y, how many metres tall]
  for(const[x,y,h,kd]of o.scrub||[]){const q=r();if(kd==='h'){put(q<.6?pk(K.hedge):q<.85?P.C.bramble:P.C.gorse,x,y,h*(.75+r()*.5),{t:tint(.25),sx:.7+r()*.4});continue}put(q<.46?P.C.longgrass:q<.62?P.C.bramble:q<.74?P.C.bracken:q<.84?P.C.nettles:q<.90?P.C.gorse:q<.92?P.C.deadshrub:pk(K.drygrass),x,y,h*(.7+r()*.7),{t:tint(.3)})}
  P.plant(L,'big',{size:60});
  const H=[];for(const h of hedges)for(let i=1;i<h.P.length;i++){const[a,b]=[h.P[i-1],h.P[i]],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(l/5.6));for(let j=0;j<n;j++){const u=(j+.5)/n,x=a[0]+(b[0]-a[0])*u,y=a[1]+(b[1]-a[1])*u,c=pk(h.row?K.conifer_row:K.hedge);H.push({c,x,z:-y,y:gz(x,y)-.05,s:h.h/c.h,sx:l/n/c.w/(h.h/c.h)*1.04,a:Math.atan2(b[1]-a[1],b[0]-a[0]),t:tint(),f:r()<.5})}}
  if(H.length)P.plant(H,'fixed',{size:90});
  // the woods on the skyline
  const W=[],n=26;for(const[rad,h]of[[430,15],[560,22]])for(let i=0;i<n;i++){const a=(i+(rad>500?.5:0))/n*Math.PI*2,x=Math.cos(a)*rad,y=Math.sin(a)*rad,c=pk(K.treeline);W.push({c,x,z:-y,y:(o.sky0??-3)-(rad>500?0:2),s:h/c.h*(.8+r()*.4),sx:2*Math.PI*rad/n/80/(h/c.h)*1.15,a:Math.PI/2+a,t:tint(),f:r()<.5})}P.plant(W,'fixed');
  // rough grass: thick at the foot of anything, thin out on the mown part
  const g=[],N=DD.n,dry=blue?.5:.10,gt=blue?[.62,.60,.50]:[2.0,1.75,1.5];const add=(x,y,s)=>{if(!grassAt(x,y))return;const q=r()<dry?pk(K.drygrass):r()<.04?pk(K.weed):pk(K.grass),v=.8+r()*.4;g.push({c:q,x,z:-y,y:gz(x,y)-.01,s:s*(.7+r()*.6),t:q.kind==='grass'?gt.map(k=>k*v):blue?[.80*v,.74*v,.62*v]:[1.3*v,1.25*v,1.1*v],f:r()<.5})};
  for(let i=0;i<N;i+=low?.30:.11)for(const s of[-1,1]){const j=Math.floor(i)%N,e=(s>0?DD.l:DD.r)[j],k=r(),p=T.pos(i,s*(e+.12+k*k*k*7));add(p.x,p.y,k<.35?.55:.36)}
  for(const B of banks)for(let i=1;i<B.length;i++){const[a,b]=[B[i-1],B[i]],l=Math.hypot(b[0]-a[0],b[1]-a[1]);for(let q=0;q<l;q+=low?.7:.28){const u=q/l;add(a[0]+(b[0]-a[0])*u+(r()-.5)*.9,a[1]+(b[1]-a[1])*u+(r()-.5)*.9,.95)}}
  P.plant(g,'small',{size:24,far:low?30:46});P.count=[L.length,H.length,g.length];return P}
