// trees, hedges, scrub and grass: pictures of real shapes that turn to face the lens, each with its own hollows and lie of the leaf, lit by the place they stand in
import * as edits from './edits.js';
import * as THREE from 'three';
import {C} from './conditions.js'; const WET=!!C?.wet;
const D='raw/veg/';
const VV=`attribute vec4 iP,iU,iS;attribute vec3 iT;varying float vX;varying vec2 vU;varying vec3 vP,vR,vF,vT;varying float vH;
void main(){vec3 b=iP.xyz,e=cameraPosition-b;e.y=0.;vec3 f=normalize(e+vec3(1e-4,0.,0.));
#ifdef FIXED
f=vec3(sin(iP.w),0.,cos(iP.w));if(dot(f,e)<0.)f=-f;
#endif
vec3 r=vec3(f.z,0.,-f.x);vec3 p=b+r*position.x*iS.x+vec3(0.,position.y*iS.y-iS.z,0.);vX=position.x;vR=r*iS.w;vF=f;vP=p;vH=position.y*iS.y;vT=iT;float x=iS.w>0.?position.x+.5:.5-position.x;vU=vec2(mix(iU.x,iU.z,x),mix(iU.w,iU.y,position.y));gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;
const VF=SKY=>`precision highp float;varying vec2 vU;varying vec3 vP,vR,vF,vT;varying float vH;uniform sampler2D ca,cd;uniform vec2 sz;varying float vX;
#ifdef BARE
uniform float fr;
#endif
${SKY}
void main(){vec2 q=vU*sz;float l=max(0.,.5*log2(max(dot(dFdx(q),dFdx(q)),dot(dFdy(q),dFdy(q)))));
#ifdef BARE
vec4 c=texture2D(ca,vU,.55);   // a touch softer than the graphics chip would have it: twigs smear into a haze, they do not sparkle
c.rgb*=mix(1.18,.58,smoothstep(.62,.98,c.a));   // trunk and boughs stand dark against the haze of twigs
// twigs finer than a dot: laid over the sky by how much of the dot they fill, which is what a lens does with a winter crown
float ba=clamp(c.a*1.12-.03,0.,1.);
#ifndef FIXED
ba*=smoothstep(.5,.36,abs(vX)+(texture2D(nz,vU*vec2(3.,9.)).g-.5)*.16);   // a hedge picture stops at its edge: let it thin out instead
#endif
if(ba<.012)discard;
#else
vec4 c=texture2D(ca,vU);
#ifndef FIXED
c.a*=smoothstep(.5,.40,abs(vX)+(texture2D(nz,vU*vec2(5.,13.)).g-.5)*.22);
#endif
if(c.a*mix(1.,1.25,clamp(l*.25,0.,1.))<.5+(hash1(gl_FragCoord.xy)-.5)*.5*clamp(l*.5,0.,1.))discard;
#endif
vec3 k=texture2D(cd,vU).rgb;vec3 V=cameraPosition-vP;float d=length(V);V/=d;
vec2 m=k.gb*2.-1.;float occ=.24+.84*k.r;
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
vec3 a=pow(c.rgb,vec3(2.2))*vT;
${WET?'a*=.80;   // soaked leaf and grass take in the light\n':''}#ifdef BARE
occ=.62+.42*occ;
#endif
vec3 o=a*irr(vec3(vP.x,min(vP.y,kp.y+1.5),vP.z),n)*occ*UPLIT;
#ifdef BARE
gl_FragColor=vec4(haze(o,V,d),ba);
#else
gl_FragColor=vec4(haze(o,V,d),d/64.);
#endif
}`;
export async function planter({R,scene,G,sky,low,blue,set='atlas',bare=0}){
  const TL=new THREE.TextureLoader(),s=low?'_s':'',tx=n=>new Promise((ok,no)=>TL.load(D+n,t=>{t.flipY=false;t.colorSpace=THREE.NoColorSpace;t.anisotropy=low?2:8;ok(t)},undefined,no)),[ca,cd,J]=await Promise.all([tx(`${set}_col${s}.webp`),tx(`${set}_dat${s}.webp`),fetch(D+(set==='w'?'winter':'veg')+'.json').then(r=>r.json())]);
  const C={},K={};for(const c of J.cards){C[c.name]=c;(K[c.kind]??=[]).push(c)}
  const u=v=>({value:v}),U={...G,fr:u(0),ca:u(ca),cd:u(cd),sz:u(new THREE.Vector2(ca.image.width,ca.image.height))},mk=def=>new THREE.ShaderMaterial({vertexShader:VV,fragmentShader:VF(sky),uniforms:U,defines:{...(bare?{BARE:1}:{}),UPLIT:blue?'mix(1.5,.75,smoothstep(3.,13.,vH))':'1.',...def},side:THREE.DoubleSide,
    // the picture keeps how far off things are in its fourth channel: that is left as it was
    ...(bare?{transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.SrcAlphaFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor}:{})}),mats={big:mk({}),fixed:mk({FIXED:1}),small:mk({SMALL:1})};
  const quad=new THREE.PlaneGeometry(1,1).translate(0,.5,0),cells=[];
  // items: {c:card, x,y:height,z, s:scale, sx, t:[r,g,b], f:flip, a:angle}
  const plant=(L,mat='big',{size=1e6,far=1e6}={})=>{L=edits.trees(L,C);const M=new Map();if(bare)L.sort((a,b)=>Math.hypot(b.x+8,b.z)-Math.hypot(a.x+8,a.z));for(const i of L){const k=Math.floor(i.x/size)+','+Math.floor(i.z/size);(M.get(k)||M.set(k,[]).get(k)).push(i)}
    for(const Q of M.values()){const n=Q.length,g=new THREE.InstancedBufferGeometry();g.index=quad.index;g.setAttribute('position',quad.attributes.position);const a=[4,4,4,3].map(k=>new Float32Array(n*k));let mx=0,mz=0;Q.forEach((i,j)=>{const c=i.c,s=i.s||1;a[0].set([i.x,i.y,i.z,i.a||0],j*4);a[1].set([c.u0,c.v0,c.u1,c.v1],j*4);a[2].set([c.w*s*(i.sx||1),c.h*s,c.base*s,i.f?-1:1],j*4);a[3].set(i.t||[1,1,1],j*3);mx+=i.x/n;mz+=i.z/n});
      ['iP','iU','iS','iT'].forEach((k,j)=>g.setAttribute(k,new THREE.InstancedBufferAttribute(a[j],j<3?4:3)));g.instanceCount=n;const m=new THREE.Mesh(g,mats[mat]);m.frustumCulled=false;m.name='veg';m.userData.keep=1;let r=0;for(const i of Q)r=Math.max(r,Math.hypot(i.x-mx,i.z-mz));m.userData.c=[mx,mz,r,far];scene.add(m);cells.push(m)}};
  const F=new THREE.Vector3();
  return{C,K,plant,U,step(cam){cam.getWorldDirection(F);const x=cam.position.x,z=cam.position.z;for(const m of cells){const[a,b,r,far]=m.userData.c,dx=a-x,dz=b-z,d=Math.hypot(dx,dz);m.visible=d-r<far&&(d<r+4||dx*F.x+dz*F.z>-r-d*.15);if(bare)m.renderOrder=-40-(r>300?900:d*.1)}}}}
// what grows where. S: list of [x,y,height,width,kind], ground: height of the land, grass: is this spot grass
export async function grow(o){const{T,DD,trees,gz,grassAt,low,blue,sea,hedges=[],banks=[]}=o,dead=o.cond?.dead||0,green=o.cond?.green||[1,1,1],P=await planter(o),W0=sea?await planter({...o,set:'w',bare:1}):null;let sd=77;const r=()=>(sd=(sd*16807)%2147483647)/2147483647,pk=a=>a[Math.floor(r()*a.length)],{K}=P,L=[],put=(c,x,y,h,o={})=>L.push({c,x,z:-y,y:gz(x,y)-.05,s:h/c.h,f:r()<.5,...o});
  const G0=blue?[1.1,1.05,1]:sea?[.98,.93,.92]:[1.32,1.24,1.12],tint=(k=.16)=>{const v=1-k/2+r()*k;return G0.map((g,i)=>g*v*(i===0?1+(r()-.5)*.14:1))};
  if(sea){const ks={dome:'dome',gaunt:'gaunt',multi:'multi',oak:'oak',crook:'crook',fan:'fan',ivy:'ivy'};for(const[x,y,h,w,k]of o.S.oaks){const c=W0.C[k==='dome'&&h<13?'oak3':k==='oak'&&h<13?'oak1':ks[k]]||W0.C.oak1,s=h/(c.h/1.13);L.push({c,x,z:-y,y:gz(x,y)-.05,s,sx:w*2/(c.w/1.34*s),f:r()<.5,t:tint(.12),w:1,own:1})}
    for(const[x,y,h,w]of o.S.ever){const c=h>9?pk(K.conifer.filter(c=>!/2|5/.test(c.name))):pk(K.hedge);put(c,x,y,h,{t:[.62,.66,.60],sx:h>9?1.2:w*2/(c.w*h/c.h)})}
    // hedges gone brown: along the lane, round the car park and behind the black fence
    for(const[P_,h]of[[[[-84,-48.5],[-39,-51.5],[7.5,-56],[52.6,-60],[68,-62]],2.3],[[[-84,-65],[-43,-67],[7.5,-72],[55,-76.5],[96,-80]],2.0],[[[-84,-84],[-47,-87],[0,-89.5],[50,-92],[100,-95]],2.6],[[[70,-62],[70,-86]],1.8],[[[-79.5,-34],[-80.5,-10],[-79,8],[-76,20],[-71,31]],2.4],[[[76,-44],[84,-20],[86,6],[80,26]],1.5]])for(let i=1;i<P_.length;i++){const[a,b]=[P_[i-1],P_[i]],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(l/(h*1.7)));for(let j=0;j<n;j++){const u=(j+r()*.6+.2)/n;put(pk(W0.K.thicket),a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,h*(.85+r()*.4),{t:tint(.2),w:1,sx:.8+r()*.3})}}}
  for(const[x,y,h,w,k]of trees){const far=Math.hypot(x,y)>190;if(k==='c'&&!sea){const kc=()=>r()<.26?pk([P.C.conifer4,P.C.conifer5]):pk([P.C.conifer1,P.C.conifer2,P.C.conifer3,P.C.conifer6]),q=()=>{const c=kc();return[c,{t:tint(.26).map((v,i)=>v*[.86,.92,1.02][i]),sx:/4|5/.test(c.name)?.95+r()*.25:1.15+r()*.5}]};   // a shelter belt: spires of all heights crowded together, not one row of cushions
    {const[c,o_]=q();put(c,x,y,h*(.72+r()*.50),o_)}if(!far||r()<.4){const[c,o_]=q();put(c,x+(r()-.5)*5,y+(r()-.5)*5,h*(.55+r()*.62),o_)}if(!far&&!low&&r()<.6){const[c,o_]=q();put(c,x+(r()-.5)*6,y+(r()-.5)*6,h*(.5+r()*.45),o_)}}
    else if(k==='c'){put(pk(K.conifer.filter(c=>!/2|5/.test(c.name)||r()<.12)),x,y,h*(.74+r()*.44),{t:tint(.22),sx:1.5+r()*.6});if(!far&&r()<.75)put(pk(K.conifer.filter(c=>!/2|5/.test(c.name))),x+(r()-.5)*4,y+(r()-.5)*4,h*(.6+r()*.4),{t:tint(.22),sx:1.5+r()*.6})}
    else if(sea&&(k==='h'||h<3.4)){if(r()<.55)put(pk(W0.K.thicket),x,y,Math.max(1.2,h)*(.8+r()*.5),{t:tint(.2),w:1,sx:.45+r()*.2});else{const on=gz(x,y)>.5,b=r()<.6;put(b?P.C.bramble:P.C.deadshrub,x+(r()-.5),y+(r()-.5),Math.max(.9,h*.6)*(.8+r()*.4)*(on?.62:1),{t:tint(.25).map((v,i)=>on?v*(b?[1.35,1.08,1.6]:[1.3,1.2,1.4])[i]:v)})}}
    else if(k==='h'||h<3.4){if(h<1.2){put(pk(K.scrub.slice(0,5)),x,y,1.1+r()*.6,{t:tint()});continue}for(let j=0;j<(low?1:2);j++)put(pk([...K.scrub.slice(0,4),...K.hedge]),x+(r()-.5)*1.6,y+(r()-.5)*1.6,h*(.8+r()*.45),{t:tint(.25)})}
    else if(sea){const Q=W0.K,big=h>11.5&&w*2>h*.7;put(big?pk(r()<.12?[W0.C.ivy]:[W0.C.oak1,W0.C.oak2,W0.C.oak1,W0.C.oak2,W0.C.multi,W0.C.oak]):h>6?pk([...Q.thin,W0.C.oak3,W0.C.oak4,W0.C.fan]):pk(Q.thicket),x,y,h*(h<10?1.3:1.08),{t:tint(.2),w:1,sx:h>6?1.05+r()*.25:.55})}
    else{put(pk(K.broadleaf),x,y,h*1.12,{t:tint(.25),sx:.95+r()*.3});if(!far&&r()<.5)put(pk(K.scrub.slice(0,4)),x+(r()-.5)*3,y+(r()-.5)*3,1.4+r(),{t:tint()})}}
  // Clay Pigeon's outside banks, thick with scrub right along the crest (study/cp): laps' left, from the first corner to the second and round the top
  const CLR=[[70.3,-121,7],[62.9,-129.4,7],[66.6,-125,6],[1.2,115.6,5],[10.6,121.6,6],[73.4,133.2,6],[100.2,107,2.6]];   // nothing grows in front of the little stands, the huts or the brick tower
  if(!sea){const st=low?2.5:1.62,Q=[];for(let x=-122;x<121;x+=st)for(let y=-170;y<167;y+=st){const X=x+(r()-.5)*st,Y=y+(r()-.5)*st;if(X>112||X<-60&&Y<100)continue;const z=gz(X,Y),e=1.4,sx=(gz(X+e,Y)-gz(X-e,Y))/(2*e),sy=(gz(X,Y+e)-gz(X,Y-e))/(2*e),sl=Math.hypot(sx,sy),up=z-(gz(X+7,Y)+gz(X-7,Y)+gz(X,Y+7)+gz(X,Y-7))/4;if(sl<.20&&up<.9)continue;const f=T.find(X,Y);if(Math.abs(f.off)<DD.l[((Math.round(f.i)%T.n)+T.n)%T.n]+7)continue;if(CLR.some(([a,b,q])=>Math.hypot(X-a,Y-b)<q))continue;Q.push([X,Y,sl,up])}
    for(const[x,y,sl,up]of Q){const e=r(),south=y<-58,wood=south?.40:.20;   // the south banks carry a thicket of hazel and thorn, the long east one bramble and rank grass with a bush here and there
      if(e<wood)put(pk(K.hedge),x,y,(south?2.0:1.7)+r()*(south?2.0:1.7),{t:tint(.3).map((v,k)=>v*(south?[1.9,1.85,1.35]:[2.05,1.80,1.35])[k]),sx:.9+r()*.5});
      else if(e<wood+.34)put(P.C.bramble,x,y,1.3+r()*1.2,{t:tint(.34).map((v,k)=>v*[2.05,1.95,1.35][k]),sx:1.0+r()*.6});
      else if(e<wood+.37)put(P.C.deadshrub,x,y,1.2+r()*.8,{t:tint(.3).map((v,k)=>v*[.60,.66,.66][k])});
      else if(e<wood+.62)put(pk([P.C.grass4,P.C.grass6,P.C.nettles]),x,y,.9+r()*.8,{t:tint(.34).map((v,k)=>v*[1.75,1.45,1.15][k]),sx:1.2+r()*.6});   // rank green grass, the dry stems of last year among it
      else put(pk([P.C.longgrass,P.C.longgrass,...K.drygrass]),x,y,1.0+r()*.8,{t:tint(.30).map((v,k)=>v*[.62,.72,.66][k]),sx:1.1+r()*.5})}}
  if(!sea)for(let i=L.length-1;i>=0;i--)if(CLR.some(([a,b,q])=>Math.hypot(L[i].x-a,-L[i].z-b)<q*.85))L.splice(i,1);
  // nothing may lean over the road: a crown is only as wide as there is room for
  for(const i of L){if(i.own)continue;const f=T.find(i.x,-i.z),j=((Math.round(f.i)%DD.n)+DD.n)%DD.n,room=Math.abs(f.off)-(f.off>0?DD.l:DD.r)[j]+.6,w=i.c.w*i.s*(i.sx||1)/2;if(w>room)i.sx=(i.sx||1)*Math.max(.25,room/w)}
  // scrub on a bank: [x, y, how many metres tall]
  for(const[x,y,h,kd]of o.scrub||[]){const q=r();if(kd==='s'||kd==='m'||kd==='w'){const c=kd==='w'?(q<.42?P.C.bramble:q<.56?P.C.bracken:q<.74?P.C.deadshrub:pk([P.C.longgrass,...K.drygrass])):kd==='m'?(q<.08?P.C.bracken:pk([P.C.longgrass,P.C.longgrass,...K.drygrass])):pk([...K.drygrass,...K.drygrass,P.C.longgrass]),g=c===P.C.bramble?[1.30,1.42,1.8]:c===P.C.bracken?[1.40,1.10,1.9]:c===P.C.deadshrub?[1.35,1.22,1.5]:kd==='s'?[.80,.84,1.45]:kd==='w'?[.78,.78,1.15]:[.74,.80,.85];put(c,x,y,h*(.75+r()*.5)*(c===P.C.bramble?1.05:1),{t:tint(.34).map((v,i)=>v*g[i]),sx:.85+r()*.45});continue}if(kd==='h'){put(q<.6?pk(K.hedge):q<.85?P.C.bramble:P.C.gorse,x,y,h*(.75+r()*.5),{t:tint(.25),sx:.7+r()*.4});continue}if(sea){const crest=h>1.15;put(q<(crest?.62:.40)?pk([P.C.longgrass,...K.drygrass]):q<.72?P.C.bramble:q<.88?P.C.bracken:P.C.deadshrub,x,y,h*(.6+r()*.6),{t:q<.62?tint(.3).map((v,i)=>v*[1.02,.96,.86][i]):tint(.3).map((v,i)=>v*[.86,.76,.70][i])});continue}
    put(q<.46?P.C.longgrass:q<.62?P.C.bramble:q<.74?P.C.bracken:q<.84?P.C.nettles:q<.90?P.C.gorse:q<.92?P.C.deadshrub:pk(K.drygrass),x,y,h*(.7+r()*.7),{t:tint(.3)})}
  // nothing grows in front of the outside barriers or up through them
  if(!sea&&o.walls){const W_=new Float32Array(T.n);for(const B of o.walls)for(let i=1;i<B.length;i++)for(let k=0;k<=12;k++){const u=k/12,f=T.find(B[i-1][0]+(B[i][0]-B[i-1][0])*u,B[i-1][1]+(B[i][1]-B[i-1][1])*u),j=((Math.round(f.i)%T.n)+T.n)%T.n;if(Math.abs(f.off)<34)for(let q=-2;q<3;q++){const g=((j+q)%T.n+T.n)%T.n;W_[g]=Math.max(W_[g]||0,f.off)}}
    for(let i=L.length-1;i>=0;i--){const f=T.find(L[i].x,-L[i].z),j=((Math.round(f.i)%T.n)+T.n)%T.n,w=W_[j];if(w>0&&f.off>0&&f.off<w+1.2+Math.min(1.6,L[i].c.w*L[i].s*(L[i].sx||1)*.35))L.splice(i,1)}}
  if(!sea)P.plant(L,'big',{size:60});else{const a=L.filter(i=>i.w),b=L.filter(i=>!i.w);P.plant(b,'big',{size:60});W0.plant(a,'big',{size:60})}
  const H=[];for(const h of hedges)for(let i=1;i<h.P.length;i++){const[a,b]=[h.P[i-1],h.P[i]],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(l/5.6));for(let j=0;j<n;j++){const u=(j+.5)/n,x=a[0]+(b[0]-a[0])*u,y=a[1]+(b[1]-a[1])*u,c=pk(h.row?K.conifer_row:K.hedge);H.push({c,x,z:-y,y:gz(x,y)-.05,s:h.h/c.h,sx:l/n/c.w/(h.h/c.h)*1.04,a:Math.atan2(b[1]-a[1],b[0]-a[0]),t:tint(),f:r()<.5})}}
  if(H.length)P.plant(H,'fixed',{size:90});
  // the woods on the skyline
  const W=[],n=26;for(const[rad,h]of[[430,15],[560,22]])for(let i=0;i<n;i++){const a=(i+(rad>500?.5:0))/n*Math.PI*2,x=Math.cos(a)*rad,y=Math.sin(a)*rad,c=pk(sea?W0.K.woods:K.treeline);W.push({c,x,z:-y,y:(o.sky0??-3)-(rad>500?0:2),s:h/c.h*(.8+r()*.4),sx:2*Math.PI*rad/n/c.w/(h/c.h)*1.15,a:Math.PI/2+a,t:tint(),f:r()<.5})}(W0||P).plant(W,'fixed');
  // rough grass: thick at the foot of anything, thin out on the mown part
  const g=[],N=DD.n,dry=sea?.06:.10,gt=sea?(blue?[.95,1.0,.62]:[1.75,1.75,1.05]):[1.62,1.72,1.02].map((k,i)=>k*green[i]*(1-dead)+[1.9,1.15,.85][i]*dead);const add=(x,y,s,any)=>{if(!any&&!grassAt(x,y))return;const q=r()<dry?pk(K.drygrass):!any&&r()<.04?pk(K.weed):pk(K.grass),v=(.8+r()*.4)*(any?sea?.50:.66:1);g.push({c:q,x,z:-y,y:gz(x,y)-.01,s:s*(.7+r()*.6),t:q.kind==='grass'?gt.map(k=>k*v):blue?[.80*v,.74*v,.62*v]:sea?[1.3*v,1.25*v,1.1*v]:[.86*v,.88*v,.74*v],f:r()<.5})};
  for(let i=0;i<N;i+=low?.30:.11)for(const s of[-1,1]){const j=Math.floor(i)%N,e=(s>0?DD.l:DD.r)[j],k=r(),p=T.pos(i,s*(e+.12+k*k*k*(sea?7:1.5)));add(p.x,p.y,k<.35?.55:sea?.36:.26)}
  // clumps right on the edge, some hanging over the tarmac, the kerb's back or the slabs, with bare stretches between them
  {const vn=(x,k)=>{const h=n=>{const q=Math.sin(n*127.1+k*311.7)*43758.5453;return q-Math.floor(q)},i=Math.floor(x),f=x-i,u=f*f*(3-2*f);return h(i)*(1-u)+h(i+1)*u},E=[new Float32Array(N).fill(-1),new Float32Array(N).fill(-1)];
    const edge=(j,k)=>{if(E[k][j]<0){const s=k?1:-1,e=(s>0?DD.l:DD.r)[j];let o=e-.05;for(;o<e+4.6;o+=.14){const p=T.pos(j,s*o);if(grassAt(p.x,p.y))break}E[k][j]=o>=e+4.6?99:o}return E[k][j]};
    for(let i=0;i<N;i+=low?.9:.42)for(const k of[0,1]){const j=Math.floor(i)%N,o=edge(j,k);if(o>90)continue;const m=vn(i*.23,k+1)*.6+vn(i*.71,k+5)*.4;if(r()>(m-.40)*2.6)continue;const s=k?1:-1,c=o-.12+r()*.30,big=sea?.34+m*.55:.45+m*.62,n=low?2:2+Math.floor(r()*5);for(let q=0;q<n;q++){const a=r()*6.28,d=r()*.26,p=T.pos(i+Math.cos(a)*d*N/(T.len||N),s*(c+Math.sin(a)*d*.8));add(p.x,p.y,big*(.6+r()*.7),1)}}}
  for(const B of banks)for(let i=1;i<B.length;i++){const[a,b]=[B[i-1],B[i]],l=Math.hypot(b[0]-a[0],b[1]-a[1]);for(let q=0;q<l;q+=low?.7:.28){const u=q/l;add(a[0]+(b[0]-a[0])*u+(r()-.5)*.9,a[1]+(b[1]-a[1])*u+(r()-.5)*.9,.95)}}
  P.plant(g,'small',{size:24,far:low?30:46});P.count=[L.length,H.length,g.length];if(W0){const s=P.step;P.step=c=>{s(c);W0.step(c);W0.U.fr.value=(W0.U.fr.value+1)%32}}return P}
