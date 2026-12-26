// Everything standing round the circuit that the game draws many times: tyre stacks, plastic blocks, grass tufts, awnings, flags, people.
import * as THREE from 'three';
import {mergeGeometries} from '../lib/utils/BufferGeometryUtils.js';
import {Pool,Patches,keeper} from './lod.js';
const C=(g,col)=>{const c=new THREE.Color(col),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++){a[i*3]=c.r;a[i*3+1]=c.g;a[i*3+2]=c.b}g.setAttribute('color',new THREE.BufferAttribute(a,3));return g};
const flat=g=>{const q=g.index?g.toNonIndexed():g;for(const k of Object.keys(q.attributes))if(!['position','normal','color'].includes(k))q.deleteAttribute(k);return q};
const merge=L=>mergeGeometries(L.map(flat));
const box=(x,y,z,w,h,d,col,ry=0,rx=0,rz=0)=>{const g=new THREE.BoxGeometry(w,h,d);if(rx)g.rotateX(rx);if(rz)g.rotateZ(rz);if(ry)g.rotateY(ry);g.translate(x,y,z);return C(g,col)};
const cyl=(x,y,z,r0,r1,h,col,n=8,rx=0,rz=0)=>{const g=new THREE.CylinderGeometry(r0,r1,h,n);if(rx)g.rotateX(rx);if(rz)g.rotateZ(rz);g.translate(x,y,z);return C(g,col)};
const ball=(x,y,z,r,col,sx=1,sy=1,sz=1,d=1)=>{const g=new THREE.IcosahedronGeometry(r,matchMedia('(pointer:coarse)').matches&&d===1&&r<.2?0:d);{const P=g.attributes.position,q=new Float32Array(P.count*3);for(let i=0;i<P.count;i++){q[i*3]=P.getX(i)/r;q[i*3+1]=P.getY(i)/r;q[i*3+2]=P.getZ(i)/r}g.setAttribute('normal',new THREE.BufferAttribute(q,3))}g.scale(sx,sy,sz);g.translate(x,y,z);return C(g,col)};
const tri=(P,col)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P.flat(),3));g.computeVertexNormals();return C(g,col)};
let sd=77;const rn=()=>(sd=(sd*16807)%2147483647)/2147483647,pick=a=>a[Math.floor(rn()*a.length)];

export function dress({scene,SC,T,D,touch,world,grassAt,gz}){
  const N=D.n,M=new THREE.Matrix4(),Q=new THREE.Quaternion(),E=new THREE.Euler(),V=new THREE.Vector3(),S=new THREE.Vector3(),col=new THREE.Color(),live=[];
  const solid_=[],mat=(o={})=>new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide,...o});
  // each copy's colour goes only on the pale cloth or bodywork, never on skin, tables or tools
  const dyed=()=>{const m=mat();m.onBeforeCompile=q=>{q.vertexShader=q.vertexShader.replace('#include <color_vertex>','vColor=color;\n#ifdef USE_INSTANCING_COLOR\nif(color.r>.6&&color.b>=color.r-.001)vColor*=instanceColor.rgb;\n#endif')};m.customProgramCacheKey=()=>'dyed';return m};
  // every copy of one thing is drawn in one go per level of detail (lod.js). Distances are a phone's; a computer holds the detail twice as far
  const keep=keeper(),far2=touch?1:2,pools=new Map(),fun=[];
  const place=p=>{Q.setFromEuler(E.set(p.rx||0,p.a||0,p.rz||0));return M.compose(V.set(p.x,(p.h||0)+gz(p.x,p.y)-.012,-p.y),Q,S.set(p.sx||p.s||1,p.sy||p.s||1,p.sz||p.s||1))};
  // levels: [[model, metres]...] nearest first. Calls with the same key share the draw
  const many=(levels,m,L,{shadow=false,key=null}={})=>{let q=key&&pools.get(key);if(!q){q=new Pool(scene,levels.map(([g,d])=>[g,d*far2]),m,{shadow,cast:shadow&&!touch});keep.add(q);if(key)pools.set(key,q)}return L.map(p=>q.add(place(p),col.set(p.c||'#ffffff'))),q};
  // small things that never move are welded together instead
  const vc=mat(),patches=(o)=>keep.add(new Patches(scene,vc,{...o,cast:o.shadow&&!touch}));
  const stuff=patches({shadow:true}),fine=patches({far:95*far2}),poles=patches({shadow:true}),ribbon=patches({far:110*far2});
  const bake=(P,g,L)=>L.forEach(p=>P.add(g,place(p),col.set(p.c||'#ffffff')));
  const none=()=>({items:[]}),nob=()=>{}; // drawn by raw/props.js and raw/scenery.js instead, in the same places
  const edge=(x,y)=>{const f=T.find(x,y),i=((Math.round(f.i)%N)+N)%N;return{e:Math.abs(f.off)-(f.off>0?D.l[i]:D.r[i]),i,f}};
  const solid=(x,y,m)=>SC.solid.some(b=>x>b[0]-m&&x<b[2]+m&&y>b[1]-m&&y<b[3]+m);
  const walk=(P,step)=>{const o=[];let k=0;for(let i=1;i<P.length;i++){const[a,b]=P[i-1],[c,d]=P[i],l=Math.hypot(c-a,d-b);if(l<1e-6)continue;while(k<=l){o.push({x:a+(c-a)*k/l,y:b+(d-b)*k/l,a:Math.atan2(d-b,c-a)});k+=step}k-=l}return o};

  // ---- tyre stacks: slicks, three high, hollow at the top, with a pale moulded ring on each sidewall
  {const n=touch?8:11,H=.20,L=[],ring=(pr,cs)=>{const g=new THREE.LatheGeometry(pr.map(p=>new THREE.Vector2(...p)),n),A=[],P=g.attributes.position,m=pr.length;for(let i=0;i<P.count;i++){const q=new THREE.Color(cs[i%m]);A.push(q.r,q.g,q.b)}g.setAttribute('color',new THREE.Float32BufferAttribute(A,3));return g};
   for(let i=0;i<3;i++){const y=i*(H+.012),top=i===2;L.push(ring(top?[[.235,y],[.283,y+.035],[.283,y+.155],[.240,y+H],[.205,y+H],[.150,y+H-.03],[.128,y+.05]]:[[.215,y],[.283,y+.035],[.283,y+.155],[.215,y+H]],top?['#2b2b33','#5a5a68','#5a5a68','#9a9aac','#8a8a9c','#3a3a46','#0b0b0f']:['#1d1d24','#50505d','#50505d','#1d1d24']))}
   L.push(C(new THREE.CircleGeometry(.14,n).rotateX(-Math.PI/2).translate(0,.47,0),'#0a0a0d'));
   const g=merge(L),t=SC.tyres.map(([x,y],j)=>{const h=Math.sin(j*12.9)*.5+.5;return{x:x+(h-.5)*.07,y:y+(Math.sin(j*7.3)*.5)*.07,a:h*6,rx:(h-.5)*.05,s:.98+h*.05,c:new THREE.Color().setHSL(.68,.03,.80+h*.2)}});const lo=[];for(let i=0;i<3;i++)lo.push(C(new THREE.CylinderGeometry(.275,.275,.165,6,1,true).translate(0,.10+i*.212,0),'#50505d'),C(new THREE.CylinderGeometry(.215,.215,.05,6,1,true).translate(0,.205+i*.212,0),'#1d1d24'));lo.push(C(new THREE.CircleGeometry(.27,6).rotateX(-Math.PI/2).translate(0,.61,0),'#3a3a46'));none([[g,18],[merge(lo),45],[merge([C(new THREE.CylinderGeometry(.27,.27,.61,6,1,true).translate(0,.305,0),'#40404a'),C(new THREE.CircleGeometry(.27,6).rotateX(-Math.PI/2).translate(0,.61,0),'#2a2a33')]),1e4]],mat(),t,{shadow:true});
   // a flat rubber strap holds each run of stacks together
   const strap=[];for(const k in SC.barriers){if(!['billys','hairpin','north','east'].includes(k))continue;for(const p of walk(SC.barriers[k],2.28)){const f=edge(p.x,p.y).f,sg=f.off>0?-1:1,i=((Math.round(f.i)%N)+N)%N,nx=T.nx[i]*sg,ny=T.ny[i]*sg;strap.push({x:p.x+nx*.295,y:p.y+ny*.295,a:p.a,h:.33,c:pick(['#ffffff','#e2e2ea','#ffffff'])})}}
   nob(fine,merge([box(0,0,0,2.3,.075,.02,'#101014'),box(-.9,0,.0,.07,.05,.03,'#c9cad6'),box(.35,0,0,.07,.05,.03,'#c9cad6')]),strap)}

  // ---- plastic blocks: rounded shoulders, a raised spine with a filler hole, moulded panels and fork slots
  {const sh=new THREE.Shape();[[-.27,0],[-.27,.10],[-.245,.40],[-.215,.50],[-.15,.555],[-.09,.565],[-.075,.625],[.075,.625],[.09,.565],[.15,.555],[.215,.50],[.245,.40],[.27,.10],[.27,0]].forEach((p,i)=>i?sh.lineTo(...p):sh.moveTo(...p));
   const e=new THREE.ExtrudeGeometry(sh,{depth:1.80,bevelEnabled:true,bevelThickness:.05,bevelSize:.035,bevelSegments:1,steps:1});e.translate(0,.035,-.90);e.rotateY(Math.PI/2);
   const L=[C(e,'#ffffff'),C(new THREE.CylinderGeometry(.062,.062,.02,10).scale(1.5,1,1).translate(0,.70,0),'#26262e'),C(new THREE.TorusGeometry(.085,.016,4,12).rotateX(Math.PI/2).scale(1.4,1,1).translate(0,.698,0),'#dcdce6')];
   for(const s of[-1,1]){for(const x of[-.42,.42])L.push(box(x,.055,s*.288,.30,.10,.02,'#1b1b22'));for(const x of[-.86,-.02,.82])L.push(box(x+.02,.30,s*.281,.022,.30,.012,'#c4c4d0',0,s*.06));L.push(box(0,.165,s*.300,1.72,.018,.012,'#c4c4d0'));L.push(box(0,.455,s*.262,1.72,.014,.014,'#eeeef6'))}
   const PC=['#d8202c','#f6f4ee','#1f63d2','#f0a878'],w=['#ee7478','#e6e2d6','#6b9ae0','#f3cdb2'];
   none([[merge(L),22],[(()=>{const e=new THREE.ExtrudeGeometry(sh,{depth:1.9,bevelEnabled:false,steps:1});e.translate(0,0,-.95);e.rotateY(Math.PI/2);return merge([C(e,'#ffffff')])})(),1e4]],mat(),SC.blocks.map(([x,y,a,l,k],i)=>{const f=Math.sin(i*5.7)*.5+.5;return{x,y,a:a,sx:l/1.98,sy:1,sz:1,rz:0,c:new THREE.Color(PC[k]).lerp(new THREE.Color(w[k]),f>.86?.7:f*.16)}}),{shadow:true})}

  // ---- grass tufts along every wall and verge, and wild flowers
  {const bl=[];for(let i=0;i<7;i++){const a=i*.9+.3,r=.02+.05*((i*37%10)/10),h=.11+.10*((i*53%10)/10),w=.016,l=.05+.05*((i*29%10)/10),x=Math.cos(a)*r,z=Math.sin(a)*r,dx=Math.cos(a)*l,dz=Math.sin(a)*l,px=-Math.sin(a)*w,pz=Math.cos(a)*w;bl.push(tri([[x-px,0,z-pz],[x+px,0,z+pz],[x+dx,h,z+dz]],i%3?'#5c9a2e':'#8cc24a'))}
   const tuft=merge(bl);{const P=tuft.attributes.normal;for(let i=0;i<P.count;i++)P.setXYZ(i,.2,.95,.1)}
   const L=[];const add=(x,y,s,big)=>{if(edge(x,y).e<.75||!grassAt(x,y)||solid(x,y,.05))return;L.push({x,y,a:rn()*6.3,s:s*(.75+rn()*.8),sy:s*(.7+rn()*.9)*(big?1.3:1),c:new THREE.Color().setHSL(.24+rn()*.06,.25,.72+rn()*.28)})};
   for(const k in SC.barriers)for(const p of walk(SC.barriers[k],touch?.85:.42)){const f=edge(p.x,p.y).f,sg=f.off>0?-1:1,i=((Math.round(f.i)%N)+N)%N,o=(k==='club'?.38:/fence/.test(k)?.16:.42)+rn()*.22;add(p.x+T.nx[i]*sg*o,p.y+T.ny[i]*sg*o,1,true);if(rn()<.25)add(p.x+T.nx[i]*sg*(o+.5+rn()),p.y+T.ny[i]*sg*(o+.5+rn()),.8)}
   for(let i=0;i<N;i+=touch?3:.8)for(const s of[-1,1]){const j=Math.floor(i)%N,e=(s>0?D.l:D.r)[j],o=e+.95+Math.pow(rn(),2)*6,p=T.pos(i,s*o);add(p.x,p.y,.8)}
   const soft=()=>{const m=mat();m.onBeforeCompile=q=>{q.fragmentShader=q.fragmentShader.replace('#include <dithering_fragment>','#include <dithering_fragment>\ngl_FragColor.a=.12;')};m.customProgramCacheKey=()=>'noink';return m};
   none([[tuft,45]],soft(),L);
   const fl=merge([cyl(0,.05,0,.004,.004,.10,'#5c9a2e',3),ball(0,.11,0,.022,'#ffffff',1,.55,1,0)]),F=[];for(let i=0;i<(touch?0:900);i++){const s=rn()<.5?-1:1,j=rn()*N,e=(s>0?D.l:D.r)[Math.floor(j)%N],p=T.pos(j,s*(e+1.6+rn()*7));for(let q=0;q<3;q++){const x=p.x+(rn()-.5)*1.3,y=p.y+(rn()-.5)*1.3,k=edge(x,y);if(k.e<1.2||solid(x,y,.2)||!grassAt(x,y))continue;F.push({x,y,s:.8+rn()*.7,c:rn()<.7?'#ffd91f':'#ffffff'})}}
   if(F.length)many([[fl,35]],soft(),F)}

  // ---- where the paddock spills round the outside: spots behind the barriers, clear of the track and the buildings
  const spots=(k,o,step,p0=0,p1=1)=>{const P=walk(SC.barriers[k],step),R=[];P.forEach((p,i)=>{const t=i/P.length;if(t<p0||t>p1)return;const f=edge(p.x,p.y).f,sg=f.off>0?1:-1,j=((Math.round(f.i)%N)+N)%N,x=p.x+T.nx[j]*sg*o,y=p.y+T.ny[j]*sg*o,q=edge(x,y);if(q.e<o*.6||solid(x,y,1.6))return;if(SC.trees.some(t=>t[2]>3&&Math.hypot(t[0]-x,t[1]-y)<2.6))return;R.push({x,y,a:Math.atan2(T.ny[j]*-sg,T.nx[j]*-sg)})});return R};
  // awnings, 3 x 3 with a valance, some with walls
  const gaz=(walls,far)=>{const L=[],a=1.5,h=2.15,t=3.05;for(const[x,z]of[[-a,-a],[a,-a],[a,a],[-a,a]])L.push(box(x,h/2,z,.05,h,.05,'#8c8f9c'));const K=[[-a,-a],[a,-a],[a,a],[-a,a]];for(let i=0;i<4;i++){const[p,q]=K[i],[r,s]=K[(i+1)%4],e=1.06;L.push(tri([[p*e,h,q*e],[r*e,h,s*e],[0,t,0]],'#ffffff'));const n=6;for(let j=0;j<n;j++){const x0=p+(r-p)*j/n,z0=q+(s-q)*j/n,x1=p+(r-p)*(j+1)/n,z1=q+(s-q)*(j+1)/n,xm=(x0+x1)/2,zm=(z0+z1)/2;L.push(tri([[x0*e,h,z0*e],[x1*e,h,z1*e],[x1*e,h-.16,z1*e]],j%2?'#ffffff':'#d9d9e4'),tri([[x0*e,h,z0*e],[x1*e,h-.16,z1*e],[xm*e,h-.27,zm*e]],j%2?'#ffffff':'#d9d9e4'),tri([[x0*e,h,z0*e],[xm*e,h-.27,zm*e],[x0*e,h-.16,z0*e]],j%2?'#ffffff':'#d9d9e4'))}}
    if(walls){L.push(box(-a,h/2,0,.02,h-.1,3,'#e8e8f0'),box(0,h/2,-a,3,h-.1,.02,'#dedee8'),box(0,h/2,a,3,h-.1,.02,'#dedee8'))}
    if(far)return merge(L); // from a long way off nobody can see the tools
    // what every team has underneath: trestle table, toolbox, tyres, folding chair, fuel can
    L.push(box(-.75,.72,.2,.7,.04,1.7,'#e9e4d6'),box(-.75,.36,-.5,.5,.68,.04,'#8c8f9c'),box(-.75,.36,.9,.5,.68,.04,'#8c8f9c'),box(-.72,.86,.55,.34,.24,.5,'#d8262c'),box(-.72,.99,.55,.30,.02,.44,'#222229'),box(-.8,.80,-.25,.25,.12,.3,'#2f6fd6'));
    for(let i=0;i<4;i++)L.push(cyl(.95,.09+i*.17,-1.0,.15,.15,.15,'#26262c',9),cyl(.95,.09+i*.17,-1.0,.075,.075,.156,'#b9bcc8',7));
    L.push(box(.35,.42,1.05,.46,.04,.44,'#3b4da0'),box(.35,.70,1.26,.46,.5,.03,'#3b4da0',0,.15),box(.14,.21,1.05,.03,.42,.4,'#2a2a30'),box(.56,.21,1.05,.03,.42,.4,'#2a2a30'),box(-1.15,.18,-1.0,.22,.34,.14,'#3a9a3a'));return merge(L)};
  // from further still: a roof, its hem, and walls if it has them
  const gazTiny=walls=>{const L=[],a=1.59,K=[[-a,-a],[a,-a],[a,a],[-a,a]];for(let i=0;i<4;i++){const[p,q]=K[i],[r,s]=K[(i+1)%4];L.push(tri([[p,2.15,q],[r,2.15,s],[0,3.05,0]],'#ffffff'),tri([[p,2.15,q],[r,2.15,s],[r,1.95,s]],'#e6e6f0'),tri([[p,2.15,q],[r,1.95,s],[p,1.95,q]],'#e6e6f0'))}if(walls)L.push(box(-1.5,1.07,0,.02,2.05,3,'#e8e8f0'),box(0,1.07,-1.5,3,2.05,.02,'#dedee8'),box(0,1.07,1.5,3,2.05,.02,'#dedee8'));return merge(L)};
  // a kart up on its trolley
  const trol=merge([box(0,.62,0,1.55,.05,.62,'#17171c'),box(.86,.66,0,.34,.17,1.05,'#ffffff'),box(-.86,.68,0,.12,.17,1.1,'#ffffff'),box(-.05,.70,.50,.85,.17,.2,'#ffffff'),box(-.05,.70,-.50,.85,.17,.2,'#ffffff'),box(.52,.92,0,.42,.05,.26,'#ffffff',0,0,-.65),box(-.28,.86,0,.44,.34,.34,'#cfcca6'),box(-.32,.82,.34,.3,.22,.22,'#c9cbd6'),cyl(.30,1.02,0,.13,.13,.025,'#17171c',10,0,-1.0),...[[.6,.5,.09],[.6,-.5,.09],[-.55,.52,.13],[-.55,-.52,.13]].map(([x,z,w])=>cyl(x,.66,z,.13,.13,w*1.3,'#1d1d22',10,Math.PI/2)),box(-.5,.30,.25,.04,.6,.04,'#c9cbd6',0,0,.2),box(-.5,.30,-.25,.04,.6,.04,'#c9cbd6',0,0,.2),box(.5,.30,.25,.04,.6,.04,'#c9cbd6',0,0,-.2),box(.5,.30,-.25,.04,.6,.04,'#c9cbd6',0,0,-.2),box(0,.12,0,1.1,.03,.5,'#c9cbd6')]);
  const A=[...spots('north',5.2,3.75,.10,.62),...spots('billys',5.4,3.8,.30,.88),...spots('hairpin',5.6,3.9,.16,.60),...spots('paddockfence',3.6,3.6),...spots('paddockfence',7.6,4.1),...spots('club',4.6,4.2,.72,1)].filter((p,i,L)=>L.findIndex(q=>Math.hypot(q.x-p.x,q.y-p.y)<3.4)===i);
  const TC=['#ffffff','#6a28c4','#ffffff','#1f2026','#e2343a','#ffffff','#2f6fd6','#f4c22b','#1f2026','#2fa35a','#ffffff','#e2343a'],op=[],cl=[],kt=[],used=[];
  A.forEach((p,i)=>{if(rn()<.10)return;const c=TC[i%TC.length];(rn()<.42?cl:op).push({...p,a:p.a+(rn()-.5)*.12,c,h:0});used.push(p);if(rn()<.5){const s=Math.sin(p.a),q=Math.cos(p.a);kt.push({x:p.x+q*.5-s*.35,y:p.y+s*.5+q*.35,a:p.a+Math.PI/2+(rn()-.5)*.5,c:pick(['#f0f0f4','#39c24a','#f08a1e','#28a6e0','#e2343a','#f4d22b'])})}});
  const dm=dyed(),gazO=[[gaz(false),26],[gaz(false,1),60],[gazTiny(false),1e4]],gazK=[[gaz(true),26],[gaz(true,1),60],[gazTiny(true),1e4]],trolL=[[trol,26],[merge([box(0,.64,0,1.6,.14,.62,'#17171c'),box(.05,.70,0,1.9,.15,1.15,'#ffffff'),box(-.28,.88,0,.44,.34,.34,'#cfcca6'),box(0,.32,0,1.0,.6,.45,'#8c8f9c')]),85]];
  const awnings=(O,K,T_)=>{many(gazO,dm,O,{shadow:true,key:'gazO'});many(gazK,dm,K,{shadow:true,key:'gazK'});many(trolL,dm,T_,{shadow:true,key:'trol'})};awnings(op,cl,kt);

  // ---- people: grown-ups only, simple shapes, no faces. Marshals in orange stand by the white huts
  const person=(arm)=>merge([box(-.085,.42,0,.13,.84,.15,'#2b3040'),box(.085,.42,0,.13,.84,.15,'#2b3040'),box(-.085,.03,.04,.14,.07,.25,'#17171c'),box(.085,.03,.04,.14,.07,.25,'#17171c'),ball(0,1.14,0,.23,'#ffffff',1.0,1.45,.68,1),...(arm?[box(-.27,1.38,.02,.10,.50,.11,'#ffffff',0,0,.55),box(.29,1.10,.05,.10,.56,.11,'#ffffff',0,0,.12)]:[box(-.28,1.08,.05,.10,.56,.11,'#ffffff',0,0,-.10),box(.28,1.08,.05,.10,.56,.11,'#ffffff',0,0,.10)]),cyl(0,1.50,0,.055,.06,.12,'#d9a27e',6),ball(0,1.65,0,.125,'#d9a27e',.92,1.08,1,1),ball(0,1.70,-.015,.132,'#3a2a22',.98,.86,1.02,1)]);
  const F1=person(false),F2=person(true),crowd=[],wave=[];const SH=['#e2343a','#2f6fd6','#ffffff','#f4c22b','#6a28c4','#39a35a','#2b2f3d','#f08a1e','#9aa4b8','#e87fb0','#1fa3a3'];
  const put=(x,y,a,L=crowd)=>L.push({x,y,a:a+(rn()-.5)*.9,s:.95+rn()*.12,c:pick(SH),t:rn()*9});
  for(const p of used){const n=rn()<.22?1+Math.floor(rn()*2):0;for(let i=0;i<n;i++){const o=1.75+rn()*1.0,q=(rn()-.5)*3;const x=p.x+Math.cos(p.a)*o-Math.sin(p.a)*q,y=p.y+Math.sin(p.a)*o+Math.cos(p.a)*q;if(edge(x,y).e>3.2)put(x,y,p.a+Math.PI/2,rn()<.22?wave:crowd)}}
  for(const p of[...spots('club',2.0,1.15,.0,.70),...spots('north',2.4,2.6,.6,.95),...spots('billys',2.3,2.0,.42,.74),...spots('hairpin',2.4,3.1,.3,.62),...spots('paddockfence',1.5,2.3)])if(rn()<.13&&!solid(p.x,p.y,.3))put(p.x+(rn()-.5)*.5,p.y+(rn()-.5)*.5,p.a+Math.PI/2,rn()<.2?wave:crowd);
  // ---- race day outside the top bend and along the foot of the east bank: awnings two deep, vans parked behind them, and two race trucks
  {let s2=4127;const r=()=>(s2=(s2*16807)%2147483647)/2147483647,pk=a=>a[Math.floor(r()*a.length)];
   const wheel=(x,z,R,w)=>[cyl(x,R,z,R,R,w,'#1b1b21',touch?9:12,Math.PI/2),cyl(x,R,z+Math.sign(z)*.012,R*.56,R*.56,w,'#b4b7c4',touch?7:9,Math.PI/2)];
   const side=(P,w,c)=>{const s=new THREE.Shape();P.forEach((p,i)=>i?s.lineTo(...p):s.moveTo(...p));const g=new THREE.ExtrudeGeometry(s,{depth:w-.12,bevelEnabled:true,bevelThickness:.06,bevelSize:.05,bevelSegments:1,steps:1});g.translate(0,0,-(w-.12)/2);return C(g,c)};
   const glass='#232d3d',dark='#25252d',steel='#b9bcc8';
   // a long, high-roofed panel van, nose along +x
   const van=win=>merge([side([[-2.85,.42],[-2.9,1.1],[-2.86,2.36],[-2.72,2.52],[1.15,2.52],[1.42,2.42],[2.12,1.52],[2.72,1.26],[2.88,.95],[2.88,.42]],1.98,'#ffffff'),
     box(1.83,1.99,0,.03,1.02,1.66,glass,0,0,.66),...[-1,1].flatMap(s=>[side([[1.0,1.42],[1.0,2.14],[1.32,2.14],[1.80,1.52],[1.80,1.42]],.02,glass).translate(0,0,s*.995),box(-.02,1.38,s*1.0,.035,1.8,.02,'#8f93a2'),box(-1.32,1.38,s*1.0,.035,1.8,.02,'#8f93a2'),box(0,.62,s*1.0,5.0,.10,.03,dark),box(1.72,1.62,s*1.14,.10,.30,.20,dark),box(-2.93,1.15,s*.86,.04,.55,.12,'#d8262c'),box(2.90,.98,s*.72,.07,.22,.34,'#f4f1dc'),...(win?[box(-.70,1.82,s*1.0,1.05,.56,.02,glass),box(-2.0,1.82,s*1.0,1.0,.56,.02,glass)]:[])]),
     box(2.92,.60,0,.12,.30,1.92,dark),box(2.94,.98,0,.05,.16,.95,dark),box(-2.96,.52,0,.12,.18,1.92,dark),box(-2.94,1.5,0,.02,1.9,.03,'#8f93a2'),...[-1,1].map(s=>box(-2.945,1.92,s*.45,.02,.48,.62,glass)),
     ...[1.85,-1.75].flatMap(x=>[-1,1].flatMap(s=>wheel(x,s*.90,.35,.24)))]);
   const vanFar=win=>merge([side([[-2.88,.42],[-2.86,2.5],[1.2,2.5],[2.12,1.52],[2.88,1.0],[2.88,.42]],1.98,'#ffffff'),box(1.83,1.99,0,.03,1.02,1.66,glass,0,0,.66),box(1.36,1.80,0,.55,.60,2.02,glass),box(0,.40,0,5.7,.22,1.9,dark),...(win?[box(-1.35,1.82,0,2.3,.56,2.02,glass)]:[]),box(1.85,.35,0,.62,.62,1.9,'#1b1b21'),box(-1.75,.35,0,.62,.62,1.9,'#1b1b21')]);
   // the race truck: tractor and a full-length trailer, locker doors along the bottom, tail-lift at the back
   const truck=merge([side([[-7.0,1.02],[-7.0,4.0],[3.6,4.0],[3.75,3.9],[3.75,1.02]],2.55,'#ffffff'),box(-1.6,.80,0,10.6,.36,2.40,dark),box(-1.62,1.20,0,10.76,.10,2.62,'#dba53a'),box(-1.62,3.86,0,10.76,.10,2.62,'#dba53a'),
     ...[-1,1].flatMap(s=>[-3.1,-1.7,-.3,1.1].map(x=>box(x,.72,s*1.24,1.30,.60,.04,steel)).concat([box(-6.0,1.0,s*1.2,1.9,.10,.2,dark)])),box(-7.10,2.5,0,.06,2.7,2.3,steel),box(-7.16,2.5,0,.04,2.7,.05,dark),box(-7.12,.72,0,.10,.24,2.4,'#d8262c'),
     side([[4.15,.75],[4.15,3.35],[4.35,3.62],[5.35,3.62],[5.95,3.05],[6.22,1.95],[6.30,1.75],[6.30,.62],[4.15,.62]],2.44,'#ffffff'),side([[4.2,3.6],[4.2,3.95],[4.75,3.92],[5.3,3.62]],2.1,'#ffffff'),box(6.10,2.54,0,.05,1.16,2.16,glass,0,0,.24),box(5.97,3.22,0,.38,.07,2.3,dark,0,0,-.5),
     ...[-1,1].flatMap(s=>[box(5.38,2.42,s*1.225,.92,.86,.03,glass),box(4.72,1.9,s*1.23,.03,2.0,.02,'#8f93a2'),box(6.22,2.55,s*1.42,.10,.62,.24,dark),box(6.33,1.0,s*.90,.05,.24,.42,'#f4f1dc'),box(4.9,1.18,s*1.23,1.1,.05,.05,dark)]),box(6.33,1.42,0,.05,.44,1.5,dark),box(6.32,.62,0,.12,.34,2.42,dark),box(3.95,1.05,0,.5,.3,1.0,dark),cyl(4.02,2.7,1.05,.07,.07,1.9,steel,7),cyl(4.02,2.7,-1.05,.07,.07,1.9,steel,7),
     ...[5.35,2.9,-3.75-.55,-4.95-.55,-6.15-.15].flatMap(x=>[-1,1].flatMap(s=>wheel(x,s*1.10,.50,.30)))]);
   const along=(x,y,a,l,w)=>{const c=Math.cos(a),s=Math.sin(a);for(const o of w?[-w,w]:[0])for(let k=-l/2+.45;k<=l/2-.4;k+=.85)solid_.push({x:x+c*k-s*o,y:y+s*k+c*o,a})};
   const O=[],K=[],V1=[],V2=[],TK=[],TR=[],VC=['#ffffff','#f4f4f6','#ffffff','#b9bdc9','#33343d','#ffffff','#3563b8','#ffffff','#b8bcc6','#c33038'],AC=['#ffffff','#1f2026','#6a28c4','#ffffff','#e2343a','#2f6fd6','#ffffff','#f4c22b','#1f2026','#ffffff','#2fa35a'];
   const awn=(x,y,a,i)=>{const p={x,y,a:a+(r()-.5)*.08,c:AC[i%AC.length],h:0};(r()<.4?K:O).push(p);const c=Math.cos(a),s=Math.sin(a);if(r()<.55)TR.push({x:x+c*.4-s*-.4,y:y+s*.4+c*-.4,a:a+Math.PI/2+(r()-.5)*.5,c:pk(['#f0f0f4','#39c24a','#f08a1e','#28a6e0','#e2343a','#f4d22b'])});if(r()<.42){const q=(r()-.5)*2.6;crowd.push({x:x+c*1.95-s*q,y:y+s*1.95+c*q,a:a+Math.PI/2+(r()-.5)*1.2,s:.95+r()*.12,c:SH[Math.floor(r()*SH.length)],t:r()*9})}};
   const park=(x,y,a)=>(r()<.7?V1:V2).push({x,y,a:a+(r()-.5)*.07+(r()<.35?Math.PI:0),c:pk(VC),s:.97+r()*.07});
   const lorry=(x,y,a,c)=>{TK.push({x,y,a,c});along(x,y,a,13.2,1.3)};
   // behind the top bend: a front row of awnings against the armco, vans nose to tail behind
   const nb=spots('north',5.0,1),L0=nb.filter(p=>p.x>21&&p.x<61);let last=null,n=0;for(const p of L0){if(used.some(u=>Math.hypot(u.x-p.x,u.y-p.y)<3.7)||last&&Math.hypot(last.x-p.x,last.y-p.y)<3.55)continue;last=p;awn(p.x,p.y,p.a,n++)}
   last=null;for(const p of spots('north',9.4,.5).filter(p=>p.x>-16&&p.x<62&&p.y>84)){if(last&&Math.hypot(last.x-p.x,last.y-p.y)<6.7)continue;last=p;if(r()<.9)park(p.x,p.y,p.a+Math.PI/2)}
   // Zach's truck side-on at the end of it, where you look straight at it out of the top bend
   lorry(77.4,125.2,Math.atan2(114-131,79.8-74.2),'#6a2ccb');
   // along the foot of the bank: awnings facing the track, a second truck in the middle, vans tucked in behind
   const X=y=>y<92?91.6:y<100?91.2:91.2-(y-100)*.30;n=3;for(let y=47;y<119;y+=3.75){if(y>92.5&&y<108.5)continue;const x=X(y);awn(x,y,Math.PI+(y>100?.28:0),n++);along(x,y,Math.PI/2,3.4,0)}
   lorry(91.0,100.4,Math.PI/2+.10,'#f2f3f7');
   for(let y=48;y<92;y+=6.6)park(95.4,y+r()*.6,Math.PI/2);
   for(const[x,y,a]of[[83.7,125.2,1.97],[80.6,134.4,2.25],[72.6,139.4,2.7],[65.4,142.8,2.95]])park(x,y,a);
   awnings(O,K,TR);const vanL=w=>[[van(w),26],[vanFar(w),1e4]];many(vanL(false),dm,V1,{shadow:true});many(vanL(true),dm,V2,{shadow:true});many([[truck,1e4]],dm,TK,{shadow:true});
   // the lettering on Zach's trailer, both sides; the other one just has stripes
   const sign=(f,k)=>{const c=document.createElement('canvas');c.width=1024;c.height=230;f(c.getContext('2d'),1024,230);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=touch?8:16;const m=new THREE.MeshLambertMaterial({map:t}),q=TK[k];for(const s of[-1,1]){const e=new THREE.Mesh(new THREE.PlaneGeometry(10.5,2.42),m),g=new THREE.Group();e.position.set(-1.62,2.53,s*1.335);if(s<0)e.rotation.y=Math.PI;g.add(e);g.position.set(q.x,gz(q.x,q.y)-.012,-q.y);g.rotation.y=q.a;e.receiveShadow=true;scene.add(g)}};
   const slash=(x,c,L)=>{x.fillStyle=c;for(const[a,w]of L){x.beginPath();x.moveTo(a,230);x.lineTo(a+92,0);x.lineTo(a+92+w,0);x.lineTo(a+w,230);x.fill()}};
   sign((x,w,h)=>{x.fillStyle='#5b23b4';x.fillRect(0,0,w,h);slash(x,'#7d43dd',[[-70,120],[830,60]]);slash(x,'#dba53a',[[70,16],[800,14]]);slash(x,'#ffffff',[[900,150]]);x.fillStyle='#fff';x.textAlign='center';x.textBaseline='middle';x.font='800 118px "Barlow Semi Condensed",Archivo,Arial,sans-serif';x.fillText('ZACH SERVICE',505,122,620)},0);
   sign((x,w,h)=>{x.fillStyle='#f2f3f7';x.fillRect(0,0,w,h);slash(x,'#1f2026',[[120,190]]);slash(x,'#e2343a',[[330,60],[640,300]]);slash(x,'#2f6fd6',[[410,26],[600,22]])},1)}
  // the balcony is the best view in the house
  {const[a,,,b]=SC.club,u=[b[0]-a[0],b[1]-a[1]],l=Math.hypot(...u),f=T.find((a[0]+b[0])/2,(a[1]+b[1])/2),s=f.off>0?-1:1,j=((Math.round(f.i)%N)+N)%N,nx=T.nx[j]*s,ny=T.ny[j]*s,an=Math.atan2(ny,nx);for(let i=0;i<6;i++){const t=.05+.9*rn();crowd.push({x:a[0]+u[0]*t-nx*(.42+rn()*.6),y:a[1]+u[1]*t-ny*(.42+rn()*.6),h:2.9,a:an+Math.PI/2+(rn()-.5)*.6,s:.95+rn()*.1,c:pick(SH),t:rn()*9})}}
  // ---- the dummy grid: empty, because this is a hot lap; just the way out, James and his hut
  {
   bake(stuff,merge([cyl(0,.45,0,.29,.29,.90,'#2f63b8',10),cyl(0,.905,0,.27,.27,.012,'#244f96',10),cyl(0,.30,0,.295,.295,.03,'#244f96',10),cyl(0,.62,0,.295,.295,.03,'#244f96',10)]),[[79.6,57.2],[80.3,57.3],[81.0,57.2],[81.7,57.35],[82.4,57.2],[86.2,57.6],[86.9,57.7]].map(([x,y])=>({x,y,a:rn()*6,c:'#ffffff'})));
   // stacked fence panels leaning by the shed
   bake(stuff,merge([box(0,.95,0,2.2,1.9,.05,'#9aa0ac',0,.16),box(0,.95,.12,2.2,1.9,.05,'#8a909c',0,.16),box(0,.95,.24,2.2,1.9,.05,'#9aa0ac',0,.16)]),[{x:84.3,y:55.6,a:1.2,c:'#ffffff'}]);
   // generic static caravans in rows: pale bodies, grey roofs, dark windows, a step at the door
   {const cv=merge([box(0,1.62,0,10.6,2.5,3.5,'#ffffff'),box(0,.22,0,10.3,.36,3.3,'#70737c'),box(0,2.96,0,10.9,.20,3.8,'#8d929c'),box(0,3.12,0,10.9,.16,2.2,'#8d929c'),...[-3.6,-1.2,3.4].map(x=>box(x,1.85,1.76,1.7,.9,.04,'#2a3442')),...[-3.0,.4,3.4].map(x=>box(x,1.85,-1.76,1.5,.9,.04,'#2a3442')),box(1.3,1.35,1.76,.8,1.9,.05,'#d8d2c4'),box(5.31,1.9,0,.04,1.0,2.4,'#2a3442'),box(1.3,.2,2.4,1.4,.4,1.1,'#a98f6a')]),L=[],edge=y=>y>20?-62-(y-20)*1.3:y>-40?-56+(y+40)*-.1:-52+(y+40)*.12,PC=['#f4f0e2','#e9efe4','#f3f3f3','#dfe6ea','#efe6d4','#e4ecd9'];
    for(const x0 of[-125,-104,-82,-63])for(let y=44;y>-126;y-=9.4){const x=x0+(rn()-.5)*3,yy=y+(rn()-.5)*2;if(x>edge(yy)-4||rn()<.12||x<-112&&yy>34||edge(yy)-x<6&&rn()<.3)continue;L.push({x,y:yy,a:(rn()<.12?1.57:0)+(rn()-.5)*.14,c:pick(PC)})}
    many([[cv,touch?170:200]],dm,L)}}

  // further off, three blocks: legs, shirt, head
  const little=merge([box(0,.42,0,.3,.84,.16,'#2b3040'),box(0,1.14,0,.5,.66,.3,'#ffffff'),box(0,1.67,0,.22,.25,.22,'#a87a5c')]);
  const mm=[many([[F1,24],[little,130]],dm,crowd),many([[F2,24],[little,130]],dm,wave)],seat=[mm[0].items.slice(),mm[1].items.slice()];fun.push(...mm);
  const marsh=merge([box(-.085,.42,0,.14,.84,.16,'#f26a1b'),box(.085,.42,0,.14,.84,.16,'#f26a1b'),box(-.085,.03,.04,.14,.07,.25,'#17171c'),box(.085,.03,.04,.14,.07,.25,'#17171c'),ball(0,1.14,0,.235,'#f26a1b',1,1.45,.7,1),box(0,1.02,0,.47,.07,.34,'#f3f1d2'),box(-.28,1.08,.05,.10,.56,.11,'#f26a1b',0,0,-.10),box(.30,1.30,.14,.10,.52,.11,'#f26a1b',0,-.9,0),cyl(0,1.50,0,.055,.06,.12,'#d9a27e',6),ball(0,1.65,0,.125,'#d9a27e',.92,1.08,1,1),ball(0,1.72,0,.14,'#ffffff',1,.7,1.05,1)]);
  const james=merge([box(-.11,.45,0,.19,.90,.21,'#3d5f96'),box(.11,.45,0,.19,.90,.21,'#3d5f96'),box(-.11,.035,.05,.19,.08,.31,'#2a2622'),box(.11,.035,.05,.19,.08,.31,'#2a2622'),
    ball(0,1.22,.03,.25,'#4a4d58',1.38,1.52,1.18,1),ball(0,1.19,.05,.262,'#e4f02a',1.40,1.22,1.24,1),box(0,1.22,.05,.74,.05,.64,'#c9ccd6'),box(0,1.05,.05,.72,.05,.62,'#c9ccd6'),box(-.19,1.32,.31,.05,.42,.02,'#c9ccd6'),box(.19,1.32,.31,.05,.42,.02,'#c9ccd6'),
    ball(0,1.60,-.13,.15,'#4a4d58',1.25,.8,.9,1),box(-.40,1.18,.05,.15,.62,.16,'#4a4d58',0,0,-.16),box(.42,1.42,.16,.15,.58,.16,'#4a4d58',0,-.9,0),ball(-.45,.86,.05,.07,'#d9a27e'),
    cyl(0,1.64,0,.075,.08,.12,'#d9a27e',7),ball(0,1.80,0,.135,'#d9a27e',.95,1.08,1,1),ball(0,1.765,.012,.139,'#a9826b',.99,.80,.98,1),ball(0,1.86,-.02,.14,'#4a3a30',1.0,.72,1.04,1)]);
  bake(stuff,james,[{x:55.4,y:23.5,a:-.9+Math.PI/2,s:1.045,c:'#ffffff'}]);
  const posts=[{x:55.4,y:23.5,a:-.9+Math.PI/2,james:1}].concat(SC.kiosks.map(([x,y,a],i)=>({x:x+Math.cos(a)*.95-Math.sin(a)*1.35,y:y+Math.sin(a)*.95+Math.cos(a)*1.35,a:a+Math.PI/2})));bake(stuff,marsh,posts.filter(p=>!p.james));
  // each marshal holds a flag: furled green normally, waved yellow if you go off near the post
  const cloth=(w,h,nx=8,ny=5)=>{const g=new THREE.PlaneGeometry(w,h,nx,ny);g.translate(w/2,0,0);return g};
  const wind={value:0},flagMat=(o)=>{const m=new THREE.MeshLambertMaterial({side:THREE.DoubleSide,...o});m.onBeforeCompile=q=>{q.uniforms.wt=wind;q.vertexShader=q.vertexShader.replace('#include <common>','#include <common>\nuniform float wt;').replace('#include <begin_vertex>','vec3 transformed=position;{vec4 o=modelMatrix*vec4(0.,0.,0.,1.);\n#ifdef USE_INSTANCING\no=instanceMatrix*o;\n#endif\nfloat k=position.x,p=wt*7.+o.x*.7+o.z*.4;transformed.z+=sin(k*4.2-p)*.10*min(1.,k*1.3);transformed.y+=sin(k*3.1-p*.8)*.035*k-k*k*.045;}')};m.customProgramCacheKey=()=>'flag';return m};
  const mf=posts.map((p,i)=>{const g=new THREE.Group();g.position.set(p.x+Math.cos(p.a-Math.PI/2)*.42+Math.cos(p.a)*.30,(p.james?1.62:1.42)+gz(p.x,p.y),-(p.y+Math.sin(p.a-Math.PI/2)*.42+Math.sin(p.a)*.30));g.rotation.y=p.a;const st=new THREE.Mesh(new THREE.CylinderGeometry(.012,.012,.95,5).translate(0,.30,0),new THREE.MeshLambertMaterial({color:'#e8e2d0'})),c=new THREE.Mesh(cloth(.62,.48),flagMat({color:'#35b34a'}));c.position.y=.52;g.add(st,c);scene.add(g);return{g,c,x:p.x,y:p.y,on:0,james:p.james}});

  // ---- flag poles and bunting, drawn on canvases: our own flags only
  const tex=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t};
  const uj=tex(240,144,(x,w,h)=>{x.fillStyle='#1b2f7a';x.fillRect(0,0,w,h);const l=(c,t,d)=>{x.strokeStyle=c;x.lineWidth=t;x.beginPath();for(const p of d){x.moveTo(p[0],p[1]);x.lineTo(p[2],p[3])}x.stroke()},X=[[0,0,w,h],[0,h,w,0]],P=[[w/2,0,w/2,h],[0,h/2,w,h/2]];l('#fff',28,X);l('#d11f33',10,X);l('#fff',48,P);l('#d11f33',28,P)});
  const ch=tex(160,96,(x,w,h)=>{for(let i=0;i<10;i++)for(let j=0;j<6;j++){x.fillStyle=(i+j)%2?'#17171c':'#fff';x.fillRect(i*16,j*16,16,16)}});
  const zs=tex(240,144,(x,w,h)=>{x.fillStyle='#5b23b4';x.fillRect(0,0,w,h);x.fillStyle='#dba53a';x.fillRect(0,0,w,10);x.fillRect(0,h-10,w,10);x.fillStyle='#fff';x.font='800 62px "Barlow Semi Condensed",Arial,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('ZACH',w/2,h/2+3)});
  const cp=tex(240,144,(x,w,h)=>{x.fillStyle='#fff';x.fillRect(0,0,w,h);x.fillStyle='#c8242c';x.fillRect(0,0,w,30);x.fillRect(0,h-30,w,30);x.font='800 40px "Barlow Semi Condensed",Arial,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('CLAY PIGEON',w/2,h/2+2,w-16)});
  const sheet=tex(480,288,x=>[uj,zs,ch,cp].forEach((t,k)=>x.drawImage(t.image,(k%2)*240,k<2?144:0,240,144))),FM=flagMat({map:sheet});{const f=FM.onBeforeCompile;FM.onBeforeCompile=q=>{f(q);q.vertexShader=q.vertexShader.replace('#include <color_vertex>','vColor=vec3(1.);').replace('#include <uv_vertex>','#include <uv_vertex>\nvMapUv=vMapUv*.5+vec2(mod(instanceColor.r,2.),floor(instanceColor.r*.5))*.5;')};FM.customProgramCacheKey=()=>'flags'}
  const FG=cloth(1.65,1.0,10,4),FL=[],pg=merge([cyl(0,3,0,.035,.05,6,'#f3f3f6',7),ball(0,6.03,0,.07,'#dba53a',1,1,1,1)]),PP=[];
  let q=0;for(const p of[...spots('club',1.7,8.2,.02,.95),...spots('paddockfence',1.2,11,.05,1),...spots('north',2.0,13,.08,.95),...spots('billys',2.0,12,.2,.9),...spots('hairpin',2.0,12,.15,.62)]){PP.push(p);FL.push({x:p.x,y:p.y,h:5.42,a:.55+(rn()-.5)*.3,k:q++%4})}
  const flags=new Pool(scene,[[FG,1e4]],FM);keep.add(flags);fun.push(flags);const hoist=p=>flags.add(place(p),col.setRGB(p.k,0,0));FL.forEach(hoist);
  {const b=SC.trees.filter(t=>t[4]==='h'&&t[2]===4.3)[0];if(b){PP.push({x:b[0],y:b[1],sx:1.7,sy:1.62,sz:1.7});hoist({x:b[0],y:b[1],h:8.75,a:.7,sx:1.75,sy:1.75,sz:1.75,k:0})}} // the Union Jack that stands up out of the bush in the top loop
  bake(poles,pg,PP);
  {const b=tri([[-.11,0,0],[.11,0,0],[0,-.26,0]],'#ffffff'),B=[],ro=[];for(const k of['club','north','billys']){const P=spots(k,1.45,5.2,k==='club'?.0:k==='north'?.12:.34,k==='club'?.72:k==='north'?.6:.86);for(let i=1;i<P.length;i++){const u=P[i-1],v=P[i],l=Math.hypot(u.x-v.x,u.y-v.y);if(l>8)continue;const n=Math.round(l/.34),a=Math.atan2(v.y-u.y,v.x-u.x);ro.push({x:u.x,y:u.y,h:0,c:'#c9ccd6'});for(let j=0;j<n;j++){const t=(j+.5)/n;B.push({x:u.x+(v.x-u.x)*t,y:u.y+(v.y-u.y)*t,h:2.45-.42*(1-(2*t-1)**2),a,c:['#e2343a','#ffffff','#2f6fd6','#f4c22b','#6a28c4'][j%5]})}}}
   bake(ribbon,b,B);bake(ribbon,cyl(0,1.23,0,.02,.02,2.46,'#ffffff',5),ro)}

  // ---- odds and ends from the photos: the two roll-out cones, post-and-rail fence for spectators, trackside speakers, lamp standards
  {const cone=merge([cyl(0,.24,0,.025,.12,.46,'#f7c51b',9),box(0,.02,0,.32,.04,.32,'#f7c51b'),cyl(0,.27,0,.066,.085,.09,'#ffffff',9)]),L=[],X=SC.gridexit.at(-2),i=Math.round(T.find(X[0],X[1]).i+7/T.ds)%N;/* the roll-out line: one cone each side of the track, 7 m past where the grid joins it */for(const s of[1,-1]){const e=(s>0?D.l:D.r)[i],p=T.pos(i,s*(e+.42));L.push({x:p.x,y:p.y,c:'#ffffff',s:1.25})}bake(stuff,cone,L);
   const rail=merge([box(0,.55,0,.13,1.1,.13,'#a98f6a'),box(1.2,.95,0,2.4,.12,.09,'#b89c74'),box(1.2,.52,0,2.4,.11,.08,'#a98f6a')]),R=[];for(const[k,o,a,b]of[['club',1.35,0,.7],['billys',1.75,.36,.86],['north',1.8,.1,.6]]){const P=spots(k,o,2.4,a,b);P.forEach((p,i)=>{const v=P[i+1];if(!v||Math.hypot(v.x-p.x,v.y-p.y)>3.4)return;R.push({x:p.x,y:p.y,a:Math.atan2(v.y-p.y,v.x-p.x),sx:Math.hypot(v.x-p.x,v.y-p.y)/2.4,sy:1,sz:1,c:new THREE.Color().setHSL(.09,.2,.8+rn()*.2)})})}bake(fine,rail,R);
   const spk=merge([cyl(0,2.3,0,.045,.06,4.6,'#6d5a48',6),box(.18,4.25,0,.34,.26,.30,'#d7d9e2',0,0,-.25),box(-.16,3.95,.05,.30,.24,.28,'#d7d9e2',0,0,.25)]);bake(stuff,spk,[...spots('paddockfence',1.0,24,.2,1),...spots('north',1.6,34,.3,1),...spots('billys',1.7,40,.3,.9)].map(p=>({...p,c:'#ffffff'})))}

  // people shuffle and wave; flags blow; marshals react
  let ct=0,ph=0;const all=[...crowd.map((p,i)=>[0,i,p,0]),...wave.map((p,i)=>[1,i,p,1])];
  for(const P_ of[...keep.all])P_.build();
  return{solid:solid_,keep,reach:1,shade:18,counts:{awnings:used.length,people:crowd.length+wave.length,flags:PP.length},
    // spectators, flags and bunting come and go with the graphics level
    extras(on){for(const q of[...fun,poles,ribbon])q.off=!on;keep.soon()},
    step(dt,cam,kart){wind.value+=dt;ct+=dt;keep.step(cam,this.reach,this.shade*1.6);
      for(const m of mf){const near=kart&&kart.off&&Math.hypot(kart.x-m.x,kart.y-m.y)<75;m.on=near?3:Math.max(0,m.on-dt);m.g.visible=cam.position.distanceTo(m.g.position)<130;const w=m.on>0,go=m.james&&kart&&!w&&Math.hypot(kart.x-m.x,kart.y-m.y)<34&&kart.vx<15; // James waves the session away
        m.c.material.color.set(w?'#ffd400':'#35b34a');m.g.rotation.z=w?Math.sin(ct*9)*.75:go?Math.sin(ct*6)*.6-.1:.25;}
      // move a few people each frame, nearest matter most
      for(let k=0;k<26&&all.length;k++){ph=(ph+1)%all.length;const[w,i,p]=all[ph];const dx=p.x-cam.position.x,dz=-p.y-cam.position.z;if(dx*dx+dz*dz>4900)continue;const s=Math.sin(ct*(w?7:1.7)+p.t);Q.setFromEuler(E.set(0,p.a+s*(w?.10:.14),w?s*.07:0));M.compose(V.set(p.x,(p.h||0)+gz(p.x,p.y)+(w?Math.abs(s)*.10:0),-p.y),Q,S.setScalar(p.s));M.toArray(seat[w][i].m);mm[w].dirty=true}}};
}
