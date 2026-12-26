// barriers, tyres, huts and lamps: modelled pieces laid along the lines the circuit already has. Near ones in full, far ones simple
import * as THREE from 'three';
import {GLTFLoader} from '../lib/loaders/GLTFLoader.js';
const PV=`varying vec3 vP,vN,vC,vT;varying vec2 vU;uniform vec3 col;uniform float tint;
void main(){vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vP=w.xyz;vN=mat3(modelMatrix)*mat3(instanceMatrix)*normal;vC=vec3(1.);
#ifdef HASVC
vC=color.rgb;
#endif
vT=col*mix(vec3(1.),instanceColor,tint);vU=uv;gl_Position=projectionMatrix*viewMatrix*w;}`;
const PF=LIGHT=>`precision highp float;varying vec3 vP,vN,vC,vT;varying vec2 vU;uniform sampler2D tc,tn,to;uniform vec3 emi;uniform float cut;
${LIGHT}
void main(){vec4 t=texture2D(tc,vU);if(t.a<cut)discard;vec3 V=cameraPosition-vP;float d=length(V);V/=d;vec3 g=normalize(vN);if(dot(g,V)<0.)g=-g;vec3 n=g,c=t.rgb*vT,o=texture2D(to,vU).rgb;
if(d<22.){vec3 m=texture2D(tn,vU).xyz*2.-1.;vec3 q0=dFdx(vP),q1=dFdy(vP);vec2 s0=dFdx(vU),s1=dFdy(vU);vec3 a=cross(q1,g),b=cross(g,q0),tt=a*s0.x+b*s1.x,u=a*s0.y+b*s1.y;float k=max(dot(tt,tt),dot(u,u));if(k>0.){k=inversesqrt(k);n=normalize(g+(tt*(m.x*k)-u*(m.y*k)+g*(m.z-1.))*(1.-smoothstep(10.,22.,d)));}}
float ao=o.r*mix(1.,vC.r,.9);vec3 e=vec3(0.);
#ifdef GLOW
e=emi*(.55+.6*texture2D(nz,vU*3.+vP.xz*.21).b);
#endif
gl_FragColor=vec4(haze(SHADE(vP,n,g,V,c,clamp(o.g,.2,1.),o.b,ao,d,0.)+e,V,d),d/64.);}`;
export async function kit({scene,G,light,low,blue,file,gz}){
  const src=await new Promise((ok,no)=>new GLTFLoader().load('raw/props/'+file+(low?'_1k':'')+'.glb',ok,undefined,no)),parts={},mats=new Map(),near=low?13:22;
  const mat=(m,vc)=>{const k=m.uuid+vc;if(mats.has(k))return mats.get(k);const f=x=>{x.colorSpace=THREE.NoColorSpace;x.anisotropy=low?2:8;x.needsUpdate=true;return x},lamp=/^lamp/.test(m.name),glow=/^glow/.test(m.name),def={};if(vc)def.HASVC=1;if(lamp||glow)def.GLOW=1;
    const s=new THREE.ShaderMaterial({vertexShader:PV,fragmentShader:PF(light),uniforms:{...G,tc:{value:f(m.map)},tn:{value:f(m.normalMap)},to:{value:f(m.roughnessMap)},col:{value:m.color.clone().convertLinearToSRGB()},tint:{value:/_tint/.test(m.name)?1:0},cut:{value:m.alphaTest||0},emi:{value:new THREE.Vector3(...(lamp?(blue?[24,22,18.5]:[.7,.7,.7]):blue?[2.4,1.45,.62]:[.05,.055,.06]))}},defines:def,side:THREE.DoubleSide});if(vc)s.vertexColors=true;s.userData.raw=1;mats.set(k,s);return s};
  src.scene.updateMatrixWorld(true);src.scene.traverse(o=>{if(!o.isMesh)return;let n=null;for(let q=o;q;q=q.parent)if(/^(clay|sc|ts)_/.test(q.name)&&!/_kit/.test(q.name))n=q;if(!n)return;const g=o.geometry.clone().applyMatrix4(o.matrixWorld);if(!g.attributes.uv)return;(parts[n.name]??=[]).push([g,mat(o.material,!!g.attributes.color)])});
  const want=new Map(),M=new THREE.Matrix4(),Q=new THREE.Quaternion(),E=new THREE.Euler(),P=new THREE.Vector3(),S=new THREE.Vector3(),cells=[],size=low?14:18;let sd=9;const r=()=>(sd=(sd*16807)%2147483647)/2147483647;
  const K={parts,r,has:n=>!!parts[n],pick:L=>L[Math.floor(r()*L.length)],
    // x, y on the map; a: which way it runs; h: up from the ground
    put(n,o){if(!parts[n])return false;const k=n+'|'+Math.floor(o.x/size)+'|'+Math.floor(o.y/size);(want.get(k)||want.set(k,[]).get(k)).push(o);return true},
    // lay pieces of a length end to end along a line, facing the road. name: function giving a piece
    run(L,name,{T,len=2,off=0,flip=0,both}={}){for(let i=1;i<L.length;i++){let a=L[i-1],b=L[i];const q=T.find((a[0]+b[0])/2,(a[1]+b[1])/2);let dx=b[0]-a[0],dy=b[1]-a[1];const j=((Math.round(q.i)%T.n)+T.n)%T.n,s=q.off>0?-1:1,tx=T.nx[j]*s,ty=T.ny[j]*s;if((dy*tx-dx*ty)*(flip?-1:1)<0){[a,b]=[b,a];dx=-dx;dy=-dy}
        const l=Math.hypot(dx,dy);if(l<.05)continue;const n=Math.max(1,Math.round(l/len)),u=dx/l,v=dy/l;for(let k=0;k<n;k++){const p=l*k/n;K.put(name(),{x:a[0]+u*p-v*off,y:a[1]+v*p+u*off,x2:a[0]+u*(p+l/n)-v*off,y2:a[1]+v*(p+l/n)+u*off,a:Math.atan2(v,u),sx:l/n/len*1.01})}}},
    build(){for(const[k,L]of want){const n=k.split('|')[0],mk=(ps,L)=>ps.map(([g,m])=>{const I=new THREE.InstancedMesh(g,m,L.length);L.forEach((o,i)=>{const z=gz(o.x,o.y),z2=o.x2!=null?gz(o.x2,o.y2):z,rz=o.x2!=null?Math.atan2(z2-z,Math.hypot(o.x2-o.x,o.y2-o.y)):0;Q.setFromEuler(E.set(o.rx||0,o.a||0,(o.rz||0)+rz,'YXZ'));I.setMatrixAt(i,M.compose(P.set(o.x,z+(o.h||0)-.015,-o.y),Q,S.set((o.sx||1)*(o.s||1),(o.sy||1)*(o.s||1),(o.sz||1)*(o.s||1))));I.setColorAt(i,o.c||W)});I.name='prop_'+n;I.userData.keep=1;I.frustumCulled=false;I.visible=false;I.matrixAutoUpdate=false;scene.add(I);return I});
        let mx=0,my=0,R=0;for(const o of L){mx+=o.x/L.length;my+=o.y/L.length}for(const o of L)R=Math.max(R,Math.hypot(o.x-mx,o.y-my));const big=/house|shed|control|gantry|mast|lamp|cabin|container|shelter|post/.test(n);cells.push({x:mx,z:-my,r:R+(big?6:1.5),big,hi:mk(parts[n],L),lo:parts[n+'_lo']?mk(parts[n+'_lo'],L):null})}want.clear()},
    step(cam){cam.getWorldDirection(P);const x=cam.position.x,z=cam.position.z;for(const c of cells){const dx=c.x-x,dz=c.z-z,d=Math.hypot(dx,dz)-c.r,see=d<4||dx*P.x+dz*P.z>-c.r-d*.2,h=see&&(!c.lo||d<near*(c.big?3:1));for(const m of c.hi)m.visible=h;if(c.lo)for(const m of c.lo)m.visible=see&&!h}}};
  const W=new THREE.Color(1,1,1);return K}
// Clay Pigeon: belt-faced tyres in front of armco round the outside, plastic blocks inside
export function clay(K,{SC,T,gz,strip}){
  const wall=()=>{const q=K.r();return q<.42?'clay_tyrewall_a':q<.58?'clay_tyrewall_b':q<.70?'clay_tyrewall_c':'clay_tyrewall_bare'},arm=()=>'clay_fence_armco',cor=()=>'clay_fence_corrugated',o={T};
  for(const[k,L]of Object.entries(SC.barriers)){if(['billys','hairpin','north','east'].includes(k)){K.run(L,wall,o);K.run(L,k==='north'||k==='hairpin'?cor:arm,{...o,off:.62})}else if(/^(club|paddockfence|westfence|gridcorr|gridmesh)$/.test(k)){K.run(L,k==='club'?arm:cor,o)}else if(k==='spinetyres'||/^vee/.test(k))K.run(L,()=>'clay_tyrewall_bare',o)}
  const C=[[.44,.055,.050],[.62,.61,.585],[.055,.13,.40],[.60,.30,.20]].map(c=>new THREE.Color(...c).convertLinearToSRGB());
  for(const[x,y,a,l,k]of SC.blocks)for(const s of[-.5,.5]){const n=K.pick([1,2,3,4]);K.put('clay_block_'+n,{x:x+Math.cos(a)*(s*l/2-(K.r()-.5)*.03)-Math.cos(a)*l/4,y:y+Math.sin(a)*(s*l/2)-Math.sin(a)*l/4,a:a+(K.r()-.5)*.05,sx:l/2,s:1.12,c:C[k]})}
  for(const[x,y,a]of SC.kiosks)K.put(K.has('clay_box')?'clay_box':'clay_marshal_post',{x,y,a:a+Math.PI/2})
  // buildings: where a modelled one exists, the old one comes out and it goes in on the same spot, facing the road
  const face=(n,x,y,o={})=>{const f=T.find(x,y),i=((Math.round(f.i)%T.n)+T.n)%T.n,s=f.off>0?-1:1,a=Math.atan2(T.ny[i]*s,T.nx[i]*s)+Math.PI/2+(o.t||0);if(!K.has(n))return false;const L=(o.len||0)/2;K.put(n,{x:x-Math.cos(a)*L,y:y-Math.sin(a)*L,a,s:o.s||1,h:o.h||0});return true};
  {const[a,b,,d]=SC.club;if(K.has('clay_clubhouse')){strip(50.5,-2.8,17);const an=Math.atan2(a[1]-d[1],a[0]-d[0]),u=[Math.cos(an),Math.sin(an)],m=[(a[0]+d[0])/2,(a[1]+d[1])/2],t=T.find(m[0],m[1]),q=T.pos(t.i,0),r=u[1]*(q.x-m[0])-u[0]*(q.y-m[1])>0,A=r?an:an+Math.PI;K.put('clay_clubhouse',{x:m[0]-Math.cos(A)*11,y:m[1]-Math.sin(A)*11,a:A})}}
  if(K.has('clay_racecontrol')){strip(29.2,-24.5,4.6);strip(35.4,-24,5.2);face('clay_racecontrol',29.2,-24.6)}
  if(K.has('clay_cabin')){strip(1,-24.9,3.4);face('clay_cabin',1,-24.9)}
  if(K.has('clay_gantry')){strip(22.3,-24.6,7.2,-1,1.1);const p=T.pos(1,0);face('clay_gantry',26,-24.9,{t:0})}
  for(const[x,y]of[[70.3,-121.0],[62.9,-129.4],[-6.9,-145.2]]){strip(x,y,9);face('clay_shelter',x,y,{len:6})}
  if(K.has('clay_shed_low')){strip(78.7,69.1,13);face('clay_shed_low',78,69,{len:12})}
  if(K.has('clay_chevron'))for(const i of[676,683,690,697]){const f=T.pos(i,T.D.l[i]+5.2);face('clay_chevron',f.x,f.y,{h:.3,len:2})}
  for(const[x,y]of[[-36,30],[-44,25]])K.put('clay_tyre_bundle',{x,y,a:x})}
// South Coast: road tyres everywhere, two high, three or four at the second corner; tall bent lamps
export function coast(K,{S,T,gz,strip}){
  const st=(p,t)=>{const h=t?K.pick(['sc_stack3_a','sc_stack3_b','sc_stack4_a','sc_stack3_b','sc_stack4_b']):K.pick(['sc_stack2_a','sc_stack2_b','sc_stack2_c']);K.put(K.has(h)?h:'sc_stack3_a',{x:p[0]+(K.r()-.5)*.09,y:p[1]+(K.r()-.5)*.09,a:K.r()*6.28,rx:(K.r()-.5)*.06,rz:(K.r()-.5)*.06,s:.95+K.r()*.12,sy:K.has(h)?1:.7})};
  for(const[k,L]of Object.entries(S.walls)){let d=0;for(let i=1;i<L.length;i++){const[a,b]=[L[i-1],L[i]],l=Math.hypot(b[0]-a[0],b[1]-a[1]);while(d<=l){st([a[0]+(b[0]-a[0])*d/l,a[1]+(b[1]-a[1])*d/l],S.three.includes(k));d+=.655}d-=l}}
  for(const[x,y,an,k,up]of S.lamps){if(k>=8)for(let i=0;i<7;i++){const a=i*.898;st([x+Math.cos(a)*.82,y+Math.sin(a)*.82],k>8)}for(const a of an)K.put('sc_lamp',{x,y,a:a+Math.PI/2})}
  for(const F of[S.fence,S.fence2])K.run(F,()=>'sc_fence_black',{T});
  {const[[x,y],[x1,y1]]=S.gantry;K.put('sc_gantry',{x,y,a:Math.atan2(y1-y,x1-x),sx:Math.hypot(x1-x,y1-y)/8.6*1.02})}}
