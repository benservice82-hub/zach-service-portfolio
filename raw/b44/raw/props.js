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
  const srcs=await Promise.all([].concat(file).map(f=>new Promise((ok,no)=>new GLTFLoader().load('raw/props/'+f+(low?'_1k':'')+'.glb',ok,undefined,no)))),parts={},mats=new Map(),near=low?13:22;
  const mat=(m,vc)=>{const k=m.uuid+vc;if(mats.has(k))return mats.get(k);const f=x=>{x.colorSpace=THREE.NoColorSpace;x.anisotropy=low?2:8;x.needsUpdate=true;return x},lamp=/^lamp/.test(m.name),glow=/^glow/.test(m.name),def={};if(vc)def.HASVC=1;if(lamp||glow)def.GLOW=1;
    const s=new THREE.ShaderMaterial({vertexShader:PV,fragmentShader:PF(light),uniforms:{...G,tc:{value:f(m.map)},tn:{value:f(m.normalMap)},to:{value:f(m.roughnessMap)},col:{value:m.color.clone().convertLinearToSRGB()},tint:{value:/_tint/.test(m.name)?1:0},cut:{value:m.alphaTest||0},emi:{value:new THREE.Vector3(...(lamp?(blue?[24,22,18.5]:[.7,.7,.7]):blue?[2.4,1.45,.62]:[.05,.055,.06]))}},defines:def,side:THREE.DoubleSide});if(vc)s.vertexColors=true;s.userData.raw=1;mats.set(k,s);return s};
  for(const src of srcs){src.scene.updateMatrixWorld(true);src.scene.traverse(o=>{if(!o.isMesh)return;let n=null;for(let q=o;q;q=q.parent)if(/^(clay|sc|ts)_/.test(q.name)&&!/_kit/.test(q.name))n=q;if(!n)return;const g=o.geometry.clone().applyMatrix4(o.matrixWorld);if(!g.attributes.uv)return;(parts[n.name]??=[]).push([g,mat(o.material,!!g.attributes.color)])})}
  const want=new Map(),M=new THREE.Matrix4(),Q=new THREE.Quaternion(),E=new THREE.Euler(),P=new THREE.Vector3(),S=new THREE.Vector3(),cells=[],size=low?14:18;let sd=9;const r=()=>(sd=(sd*16807)%2147483647)/2147483647;
  const K={parts,r,has:n=>!!parts[n],pick:L=>L[Math.floor(r()*L.length)],
    // x, y on the map; a: which way it runs; h: up from the ground
    put(n,o){if(!parts[n])return false;const k=n+'|'+Math.floor(o.x/size)+'|'+Math.floor(o.y/size);(want.get(k)||want.set(k,[]).get(k)).push(o);return true},
    // lay pieces of a length end to end along a line, facing the road. name: function giving a piece
    run(L,name,{T,len=2,off=0,flip=0,both}={}){for(let i=1;i<L.length;i++){let a=L[i-1],b=L[i];const q=T.find((a[0]+b[0])/2,(a[1]+b[1])/2);let dx=b[0]-a[0],dy=b[1]-a[1];const j=((Math.round(q.i)%T.n)+T.n)%T.n,s=q.off>0?-1:1,tx=T.nx[j]*s,ty=T.ny[j]*s;if((dy*tx-dx*ty)*(flip?-1:1)<0){[a,b]=[b,a];dx=-dx;dy=-dy}
        const l=Math.hypot(dx,dy);if(l<.05)continue;const n=Math.max(1,Math.round(l/len)),u=dx/l,v=dy/l;for(let k=0;k<n;k++){const p=l*k/n;K.put(name(a[0]+u*p,a[1]+v*p),{x:a[0]+u*p-v*off,y:a[1]+v*p+u*off,x2:a[0]+u*(p+l/n)-v*off,y2:a[1]+v*(p+l/n)+u*off,a:Math.atan2(v,u),sx:l/n/len*1.01})}}},
    build(){for(const[k,L]of want){const n=k.split('|')[0],mk=(ps,L)=>ps.map(([g,m])=>{const I=new THREE.InstancedMesh(g,m,L.length);L.forEach((o,i)=>{const z=gz(o.x,o.y),z2=o.x2!=null?gz(o.x2,o.y2):z,rz=o.x2!=null?Math.atan2(z2-z,Math.hypot(o.x2-o.x,o.y2-o.y)):0;Q.setFromEuler(E.set(o.rx||0,o.a||0,(o.rz||0)+rz,'YXZ'));I.setMatrixAt(i,M.compose(P.set(o.x,z+(o.h||0)-.015,-o.y),Q,S.set((o.sx||1)*(o.s||1),(o.sy||1)*(o.s||1),(o.sz||1)*(o.s||1))));I.setColorAt(i,o.c||W)});I.name='prop_'+n;I.userData.keep=1;I.frustumCulled=false;I.visible=false;I.matrixAutoUpdate=false;scene.add(I);return I});
        let mx=0,my=0,R=0;for(const o of L){mx+=o.x/L.length;my+=o.y/L.length}for(const o of L)R=Math.max(R,Math.hypot(o.x-mx,o.y-my));const big=/house|shed|control|gantry|mast|lamp|cabin|container|shelter|post|terrace|club|food|racehut|sign|camper|horsebox|van/.test(n);let br=0;for(const[g]of parts[n]){g.computeBoundingSphere();br=Math.max(br,g.boundingSphere.radius)}
        // small things are not drawn where they would be smaller than a few dots
        cells.push({x:mx,z:-my,r:R+(big?6:1.5),big,far:/^sc_/.test(n)?br*(low?95:150):1e9,hi:mk(parts[n],L),lo:parts[n+'_lo']?mk(parts[n+'_lo'],L):null})}want.clear()},
    step(cam){cam.getWorldDirection(P);const x=cam.position.x,z=cam.position.z;for(const c of cells){const dx=c.x-x,dz=c.z-z,d=Math.hypot(dx,dz)-c.r,see=d<c.far&&(d<4||dx*P.x+dz*P.z>-c.r-d*.2),h=see&&(!c.lo||d<near*(c.big?3:1));for(const m of c.hi)m.visible=h;if(c.lo)for(const m of c.lo)m.visible=see&&!h}}};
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
// South Coast as filmed: road tyres everywhere, two high, three or four at the second corner; every building, sign, cone, car and coat where the films show it (study/sc)
export function coast(K,{S,T,gz,strip}){
  const N=T.n,PI=Math.PI,m2=m=>((m*N/445)%N+N)%N,D=T.D,hd=i=>T.heading(((Math.round(i)%N)+N)%N),edge=(i,s)=>{const j=((Math.round(i)%N)+N)%N;return s*(s>0?D.l:D.r)[j]};
  // beside the lap: m metres round, s 1 left or -1 right, o metres beyond the white line
  const by=(m,s,o)=>{const i=m2(m),p=T.pos(i,edge(i,s)+s*o);return{x:p.x,y:p.y,h:hd(i)}},put=(n,x,y,a=0,o={})=>K.put(n,{x,y,a,...o});
  const st=(p,t)=>{const h=t?K.pick(['sc_stack3_a','sc_stack3_b','sc_stack4_a','sc_stack3_b','sc_stack4_b']):K.pick(['sc_stack2_a','sc_stack2_b','sc_stack2_c']);K.put(K.has(h)?h:'sc_stack3_a',{x:p[0]+(K.r()-.5)*.09,y:p[1]+(K.r()-.5)*.09,a:K.r()*6.28,rx:(K.r()-.5)*.06,rz:(K.r()-.5)*.06,s:.95+K.r()*.12,sy:K.has(h)?1:.7})};
  for(const[k,L]of Object.entries(S.walls)){let d=0;for(let i=1;i<L.length;i++){const[a,b]=[L[i-1],L[i]],l=Math.hypot(b[0]-a[0],b[1]-a[1]);while(d<=l){st([a[0]+(b[0]-a[0])*d/l,a[1]+(b[1]-a[1])*d/l],S.three.includes(k));d+=.655}d-=l}}
  // ---- the lamps, five metres up: one bent tube or two in a V
  for(const[x,y,an,k,up]of S.lamps){if(k>=8)for(let i=0;i<7;i++){const a=i*.898;st([x+Math.cos(a)*.82,y+Math.sin(a)*.82],k>8)}if(up){put('sc_lampw',x,y,an[0]);continue}an.forEach((a,i)=>put('sc_lamp2',x+(an.length>1?Math.cos(a)*.05:0),y+(an.length>1?Math.sin(a)*.05:0),a,{s:.97+K.r()*.05,rz:(K.r()-.5)*.03}))}
  // ---- the black fence with its pale rail. Boards for hire face the paddock
  const AD=['ad_ask','ad_train','ad_glass','ad_pest','ad_party','ad_alloy','ad_signs','ad_surf','ad_wifi','ad_heat','ad_cars'];let q=0;
  K.run(S.fence2,()=>'sc_fence_'+['ad_glass','ad_train'][q++%2],{T,len:2.4});q=2;K.run(S.fence,(x,y)=>y>35&&x>-58?'sc_fence_'+AD[q++%AD.length]:'sc_fence2',{T,len:2.4});
  put('sc_gate_old',-39.75,40.72,.06,{sx:.72});put('sc_gate_new',-22.3,41.4,-.12);K.run([[-33,40.3],[-31.2,41.6],[-30.3,43.6]],()=>'sc_fence_ad_ground',{T,len:2.4});K.run([[-20,41.2],[-14.6,40.4]],()=>'sc_fence_ad_plumb',{T,len:2.4});
  // ---- buildings, each on its measured footprint
  const B=S.bld,on=(n,a,b,w,o={})=>put(n,a[0],a[1],Math.atan2(b[1]-a[1],b[0]-a[0]),{sx:Math.hypot(b[0]-a[0],b[1]-a[1])/w,...o});
  on('sc_terrace',B.terrace[3],B.terrace[2],13.2);on('sc_club',B.club[3],B.club[2],12.4);on('sc_containers',B.shop[3],B.shop[2],15.7);on('sc_food',B.food[2],B.food[1],9.4);on('sc_greenshed',B.foodhut[2],B.foodhut[1],6);
  const[p,e]=S.block,u=Math.atan2(e[1]-p[1],e[0]-p[0]),ux=Math.cos(u),uy=Math.sin(u),hut=(s,n)=>[p[0]+ux*s-uy*n,p[1]+uy*s+ux*n];
  on('sc_hutdeck',p,e,8.6);{const h=hut(.45,.66);put('sc_racehut',h[0],h[1],u,{h:.45})}
  {const[[x,y],[x1,y1]]=S.gantry;put('sc_gantry2',x,y,Math.atan2(y1-y,x1-x))}
  put('sc_kiosk',-9.2,-7.9,.30);{const b=by(82,1,4.7);put('sc_bankbox',b.x,b.y,b.h,{h:.35,rx:-.10})}
  // ---- the green board, the podium with its back to the track, chequered flags along the roofs
  const pa=Math.atan2(B.podium[1][1]-B.podium[0][1],B.podium[1][0]-B.podium[0][0])+PI;put('sc_podium2',-50.7,42.9,pa);put('sc_bigsign',-50.3,41.75,pa);
  for(const s of[-1,1])put('sc_flag',-50.3+Math.cos(pa)*1.38*s,41.75+Math.sin(pa)*1.38*s,2.4,{h:4.1});for(const[x,y,h]of[[-45.6,44.3,3.4],[-39.5,44.1,3.4],[-33.4,44.0,3.4],[-24,44.2,3.6]]){put('sc_flag',x,y,2.5,{h});K.has('sc_lampw')&&0}
  put('sc_mast',-46.6,43.6,-.1);put('sc_mast',-32.3,43.3,.1);
  // ---- the pit mouth, and the other signs
  for(const[a,b]of[[-62.0,17.0],[-61.4,17.2],[-61.8,17.7],[-61.2,17.9]])st([a,b],1);{const a=by(326,1,2.0),b=by(331,1,1.7),c=by(337,1,3.4);put('sc_pitlane',a.x,a.y,a.h-PI/2,{h:.70});put('sc_slow',b.x,b.y,b.h-PI/2,{h:.42});put('sc_slow',c.x,c.y,c.h-PI/2,{h:.42})}
  put('sc_5mph',4,-41.1,PI);put('sc_hoarding',-81,-39,.9);put('sc_fingerpost',-57.5,55.5,.4);put('sc_bin',-52.8,46.6,.3);
  // ---- cones: tall ones on the grass, small bright ones each stood in one flat tyre at the corners
  {const c=by(1,1,2.3);put('sc_cone_tall',c.x,c.y);put('sc_cone_tall',29.2,4.4);put('sc_cone_tall',26.6,11);put('sc_cone_tall',42.4,-.2,0,{h:.42});const d=by(140,-1,4);put('sc_cone_tall',d.x,d.y)}
  for(const[m,s,o,k]of[[112,-1,1.25,'orange'],[113.6,-1,1.35,'orange'],[117,-1,1.4,'pale'],[163.6,-1,1.0,'pink'],[231.5,1,.9,'orange'],[254,1,1.1,'blue'],[259,1,1.1,'yellow'],[272.5,-1,1.5,'yellow'],[341.5,-1,1.4,'yellow'],[344.5,-1,1.6,'blue'],[349.5,-1,1.6,'green'],[370.5,1,1.3,'blue'],[374.5,1,1.3,'yellow'],[408,-1,1.1,'pale'],[411,-1,1.1,'pale']]){const b=by(m,s,o);put('sc_mark_'+k,b.x,b.y,K.r()*6)}
  put('sc_mark_yellow',22.0,-2.7,1,{s:.8});{const b=by(16,-1,.95);put('sc_drum',b.x,b.y,0,{h:.05});put('sc_bigtyre',33.4,3.6,.5);put('sc_stack2_a',57,5.2,0,{sy:.5})}
  for(let i=0;i<15;i++)put('sc_barrel',.6+i*.55+(K.r()-.5)*.08,32.6-i*.22+(K.r()-.5)*.08,K.r()*6);
  // ---- the yard: tables, folded parasols
  for(const[x,y]of S.tables)put(K.r()<.5?'sc_picnic':'sc_bench',x,y,K.r()*3);for(const[x,y]of[[-44,46.4],[-40.6,46.9],[-37.2,46.2],[-34.4,46.9]])put('sc_picnic',x,y,K.r());put('sc_bench',-47.6,42.8,.1);for(const[x,y]of[[-66.4,36.3],[-67.6,34.6],[-47.5,46],[-54.5,47.2]])put('sc_parasol',x,y);
  // ---- what is parked beyond the black fence
  put('sc_van_navy',10.4,-43.9,PI-.06);put('sc_horsebox',-.6,-43.4,PI-.06);put('sc_camper_a',-32.2,-42.0,PI-.05);put('sc_camper_b',-75.2,-12.2,-PI/2+.06);put('sc_van_white',-11.9,-42.8,PI-.05);put('sc_van_white',-75.4,-19.6,-PI/2);put('sc_car_yellow',-57.9,43.2,-.9);put('sc_car_dark',-59.6,46.2,-.6);
  const near=(x,y)=>[[10.4,-43.9,5],[-.6,-43.4,5.2],[-32.2,-42,5],[-75.2,-12.2,5],[-11.9,-42.8,4],[-75.4,-19.6,4]].some(([a,b,r])=>Math.hypot(a-x,b-y)<r),pick=c=>{const v=parseInt(c.slice(1),16),r=v>>16,g=v>>8&255,b=v&255,l=(r+g+b)/3;return r>g*1.6?'red':l>200?'white':b>r*1.25?(l>120?'silver':'blue'):l>105?'silver':'dark'};
  for(const[x,y,a,c,v]of S.cars)if(!near(x,y))put(v===1?'sc_van_white':'sc_car_'+pick(c),x,y,a+(K.r()-.5)*.05,v===2?{sy:1.12}:{});for(const[x,c]of[[29,'silver'],[25.8,'white'],[19.4,'white'],[-8.1,'blue'],[-16,'white'],[-20.4,'dark'],[-24.6,'red'],[-40.2,'silver']])if(!S.cars.some(q=>Math.hypot(q[0]-x,q[1]+42.4)<3))put('sc_car_'+c,x,-41.2-.075*(x+40)*.9,PI-.06);
  // ---- people: marshals in orange where the films have them, one in a long coat on the first corner's tyres, a few at the fence. No faces
  const look=(x,y,n,h=0,o)=>{const f=T.find(x,y),k=T.pos(f.i,0);put(n,x,y,Math.atan2(k.y-y,k.x-x),{h,...o})};
  {const a=hut(4.1,.32),b=hut(5.55,.35),c=hut(3.5,1.3);put('sc_man_rail',a[0],a[1],u-PI/2+.2,{h:.45});put('sc_man_flag',b[0],b[1],u-PI/2-.5,{h:.45});put('sc_man_stand',c[0],c[1],u-PI/2+.5,{h:.45})}
  look(64.6,-26.6,'sc_man_flag');look(-53.4,8.6,'sc_man_stand');{const b=by(352,1,1.5);look(b.x,b.y,'sc_man_flag')}{const b=by(236,-1,4.6);look(b.x,b.y,'sc_man_stand')}look(21.4,-1.9,'sc_man_photo',.40);
  {const F=S.fence;let n=0;for(let i=1;i<9;i++){const[a,b]=[F[i-1],F[i]],l=Math.hypot(b[0]-a[0],b[1]-a[1]);for(let d=.6;d<l;d+=1.05){if(K.r()<.42)continue;const x=a[0]+(b[0]-a[0])*d/l,y=a[1]+(b[1]-a[1])*d/l,f=T.find(x,y),k=T.pos(f.i,0),w=Math.hypot(x-k.x,y-k.y),z=.62+K.r()*.5;look(x+(x-k.x)/w*z,y+(y-k.y)/w*z,'sc_fan_'+(1+(n++*3)%5),0,{s:.94+K.r()*.1})}}for(const[x,y]of[[-43,45.4],[-41.8,45.1],[-38.6,45.6],[-35.8,45.2]])look(x,y,'sc_fan_'+(1+Math.floor(K.r()*5)))}
}
