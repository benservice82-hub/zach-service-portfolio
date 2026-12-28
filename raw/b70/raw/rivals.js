// The other drivers' karts: their models (the player's kart, and in it a driver in the hire suit of his slot's colour), light, shadow on the floor, name and motor note; and the few lines that join them to a game (multiplayer).
// Nothing is fetched or drawn until somebody else is actually on the track.
import {joinTrack,COLOURS} from './net.js';
import {dressDriver,steerDriver} from './driver.js';   // a copy of assets/drivers/driver.js, so that it is published with the game
import {C} from './conditions.js'; const WET=!!C?.wet;
import {depthAt} from './rain.js';
// In the wet each of them drags a low pale plume: a few big soft puffs left standing where his back wheels were, gone within a second. One draw for all of them
function plume(THREE,root){const N=96,g=new THREE.InstancedBufferGeometry(),q=new THREE.PlaneGeometry(2,2);g.index=q.index;g.setAttribute('position',q.attributes.position);
  const pa=new THREE.InstancedBufferAttribute(new Float32Array(N*4),4),pb=new THREE.InstancedBufferAttribute(new Float32Array(N*3),3);pa.setUsage(THREE.DynamicDrawUsage);pb.setUsage(THREE.DynamicDrawUsage);g.setAttribute('pa',pa);g.setAttribute('pb',pb);g.instanceCount=0;
  const m=new THREE.ShaderMaterial({vertexShader:`attribute vec4 pa;attribute vec3 pb;varying vec2 q;varying float a,s,h,d;void main(){q=position.xy;a=pb.x;s=pb.y;vec4 v=viewMatrix*vec4(pa.xyz,1.);d=length(v.xyz);v.xy+=position.xy*pa.w*vec2(1.25,.8);h=(inverse(viewMatrix)*v).y-pb.z;gl_Position=projectionMatrix*v;}`,
    fragmentShader:`precision highp float;varying vec2 q;varying float a,s,h,d;
float n_(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec4 k=fract(sin(vec4(dot(i,vec2(12.9,78.2)),dot(i+vec2(1,0),vec2(12.9,78.2)),dot(i+vec2(0,1),vec2(12.9,78.2)),dot(i+1.,vec2(12.9,78.2))))*43758.5);return mix(mix(k.x,k.y,f.x),mix(k.z,k.w,f.x),f.y);}
void main(){float r=dot(q,q);if(r>=1.)discard;float n=n_(q*2.6+s*31.)*.65+n_(q*7.+s*57.)*.35;float al=a*(1.-r)*(1.-r)*smoothstep(.18,.80,n)*1.7*smoothstep(-.02,.22,h)*smoothstep(.5,2.,d);if(al<.004)discard;gl_FragColor=vec4(.43,.45,.49,min(al,.6));}`,
    transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.SrcAlphaFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor});
  m.userData.raw=1;m.onBeforeCompile=()=>{};const mesh=new THREE.Mesh(g,m);mesh.frustumCulled=false;mesh.renderOrder=3;mesh.userData.keep=1;mesh.name='plume';root.add(mesh);
  const P=[];
  return{
    // r: the kart; x,y,z and heading as drawn; v: its speed
    add(r,x,y,z,yaw,v,fade,dt){const k=Math.max(0,Math.min(1,(v-2)/11));if(!k||fade<=.01||dt<=0){r.due=0;return}const c=Math.cos(yaw),s=-Math.sin(yaw),dep=depthAt(x-c*.45,z-s*.45);
      r.due=(r.due||0)+dt*(20+14*dep)*k;for(let j=0;r.due>1&&j<3;j++){r.due--;if(P.length>=N)P.shift();const side=Math.random()<.5?-.5:.5,back=.62+v*dt*Math.random();
        P.push({x:x-c*back-s*side*(.7+.6*Math.random()),y:y+.14+.08*Math.random(),z:z-s*back+c*side*(.7+.6*Math.random()),vx:c*v*.22,vz:s*v*.22,vy:.4+.9*Math.random()*(1+dep),t:0,L:.55+.55*Math.random(),a:(.26+.26*dep)*k*fade,s:Math.random(),y0:y})}r.due=Math.min(r.due,2)},
    step(dt){let n=0;for(let i=P.length-1;i>=0;i--){const p=P[i];p.t+=dt;if(p.t>p.L){P.splice(i,1);continue}const k=Math.exp(-dt*3);p.vx*=k;p.vz*=k;p.vy*=k;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt}
      for(const p of P){const u=p.t/p.L;pa.array.set([p.x,p.y,p.z,.32+1.15*p.t],n*4);pb.array.set([p.a*Math.min(1,.35+u*5)*(1-u)*(1-u*.3),p.s,p.y0],n*3);n++}g.instanceCount=n;mesh.visible=n>0;if(n){pa.needsUpdate=true;pb.needsUpdate=true}},
    clear(){P.length=0;g.instanceCount=0;mesh.visible=false}}}
// which files: the player's own hire kart at less detail, and the figure in a hire suit
const MODELS={kart:'kart_near',far:'kart_far',driver:'driver_near',driverFar:'driver_far'};
const NEAR=13,FARTHER=15,PW={hall:170,deck:95,east:120,strip:42};   // metres; the lamps' strengths, as helmet.js has them
const clamp=(x,a,b)=>x<a?a:x>b?b:x;

export function makeRivals({scene,THREE,load,mat,low,groundAt,kit,lamps=[]}){
  const V3=THREE.Vector3,all=new Map(),root=new THREE.Group();root.name='rivals';scene.add(root);
  let tpl=null,loading=false,failed=0;
  const wake=WET?plume(THREE,root):null;
  // a kart without a normal picture gets a flat one
  const flat=new THREE.DataTexture(new Uint8Array([128,128,255,255]),1,1);flat.needsUpdate=true;
  // these mix with what is behind them and leave its distance alone, so they must not be given the main picture's slim twin (helmet.js), which does neither
  const whole=m=>{m.onBeforeCompile=()=>{};return m};
  mat??=helmetMat(THREE,kit);

  // ----- the models, once -----
  const tex=x=>{if(x){x.colorSpace=THREE.NoColorSpace;x.anisotropy=low?2:8;x.needsUpdate=true}return x};
  // several meshes of one material become one: one draw
  function merge(list){const by=new Map();for(const[o,m]of list){let a=by.get(o.material);if(!a)by.set(o.material,a=[]);a.push([o.geometry,m])}
    return[...by].map(([src,a])=>{const P=[],N=[],U=[],I=[];let base=0;const v=new V3(),nm=new THREE.Matrix3();
      for(const[g,m]of a){const p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv;nm.getNormalMatrix(m);
        for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(m);P.push(v.x,v.y,v.z);v.fromBufferAttribute(n,i).applyMatrix3(nm).normalize();N.push(v.x,v.y,v.z);U.push(u?u.getX(i):0,u?u.getY(i):0)}
        const k=g.index;for(let i=0,c=k?k.count:p.count;i<c;i++)I.push(base+(k?k.getX(i):i));base+=p.count}
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);g.computeBoundingSphere();return{g,src}})}
  const MOVE=['wheel_fl','wheel_fr','wheel_rl','wheel_rr','axle_r','steer'];
  // meshes under r, each with its place relative to `to`; `skip` names are left out
  function meshes(r,to,skip=[]){const out=[],inv=new THREE.Matrix4().copy(to.matrixWorld).invert();const walk=o=>{if(o!==to&&skip.includes(o.name))return;if(o.isMesh)out.push([o,new THREE.Matrix4().multiplyMatrices(inv,o.matrixWorld)]);o.children.forEach(walk)};walk(r);return out}
  function build(kart,far,drv,drvFar){const t={};for(const g of[kart,far,drv,drvFar])g?.updateMatrixWorld(true);
    const moving=MOVE.map(n=>kart.getObjectByName(n)).filter(Boolean);
    t.parts=moving.map(o=>({name:o.name,p:o.getWorldPosition(new V3()),q:o.getWorldQuaternion(new THREE.Quaternion()),m:merge(meshes(o,o))}));
    t.still=merge(meshes(kart,kart,MOVE));t.far=merge(meshes(far||kart,far||kart));
    t.driver=drv;t.driverFar=drvFar||drv;
    return t}
  const MD='raw/models/';
  function fetchAll(){if(loading||tpl||performance.now()<failed)return;loading=true;
    Promise.all(['kart','far','driver','driverFar'].map(k=>MODELS[k]?load(MD+MODELS[k]+'.glb').then(g=>g.scene):null))
      .then(([a,b,c,d])=>{tpl=build(a,b,c,d)}).catch(()=>{failed=performance.now()+30000}).finally(()=>{loading=false})}

  // ----- one driver's kart -----
  function shadow(own){const g=new THREE.PlaneGeometry(2.5,1.9).rotateX(-Math.PI/2),m=new THREE.Mesh(g,kit.mat(
    'varying vec2 q;void main(){q=position.xz;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}',
    // dark under the floor pan, darker still where the four tyres meet the floor
    `precision highp float;varying vec2 q;uniform float uPass,rFade;void main(){vec2 b=abs(q-vec2(.05,0.))-vec2(.72,.50);float s=length(max(b,0.))+min(max(b.x,b.y),0.);float a=.60*(1.-smoothstep(-.28,.30,s));
for(int i=0;i<4;i++){vec2 w=q-vec2(i<2?.68:-.42,(i==0||i==2)?.48:-.48);a=1.-(1.-a)*(1.-.62*(1.-smoothstep(0.,.17,length(max(abs(w)-vec2(.04,.05),0.)))));}
gl_FragColor=vec4(vec3(.003),uPass>.5?0.:a*rFade);}`,own,{},
    // colour is darkened; alpha (the distance the motion blur reads) is left as it was
    {transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4,blending:THREE.CustomBlending,blendSrc:THREE.SrcAlphaFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor}));whole(m.material);m.renderOrder=2;return m}
  // the soft red round the tail light
  function halo(own){const m=new THREE.Mesh(new THREE.PlaneGeometry(.30,.22).rotateY(-Math.PI/2),whole(kit.mat('varying vec2 q;void main(){q=uv*2.-1.;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}',
    'precision highp float;varying vec2 q;uniform float uPass,rFade;void main(){float r=length(q),a=max(1.-r,0.);gl_FragColor=vec4(vec3(1.,.04,.02)*(uPass>1.5?0.:a*a*a*.9*rFade),0.);}',own,{},
    {transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor})));m.position.set(-.635,.452,0);m.renderOrder=4;return m}
  function tag(own){const c=document.createElement('canvas');c.width=512;c.height=96;const tx=new THREE.CanvasTexture(c);tx.colorSpace=THREE.NoColorSpace;
    const u={...own,map:{value:tx},at:{value:new V3()},size:{value:new THREE.Vector2(.6,.12)},rA:{value:0}};
    const m=new THREE.Mesh(new THREE.PlaneGeometry(1,1),kit.mat('uniform vec3 at;uniform vec2 size;varying vec2 q;void main(){q=uv;vec4 v=viewMatrix*vec4(at,1.);v.xy+=position.xy*size;gl_Position=projectionMatrix*v;}',
      `precision highp float;varying vec2 q;uniform sampler2D map;uniform vec3 at;uniform float rA;
${kit.glsl}
void main(){vec4 t=texture2D(map,q);float l=dot(amb(at,vec3(0.,1.,0.)),vec3(.3,.6,.1));gl_FragColor=vec4(t.rgb*t.rgb*(l*.85+.10),uPass>.5?0.:t.a*rA);}`,u,{},
      {transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.SrcAlphaFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor}));
    whole(m.material);m.frustumCulled=false;m.renderOrder=3;let name='',bar='#fff';
    const draw=()=>{const x=c.getContext('2d');x.clearRect(0,0,512,96);x.font='600 58px "Barlow Semi Condensed","Arial Narrow",sans-serif';x.textAlign='center';x.textBaseline='middle';const w=Math.min(500,x.measureText(name).width+36);
      x.fillStyle='rgba(16,16,16,.62)';x.beginPath();x.roundRect?x.roundRect(256-w/2,10,w,76,10):x.rect(256-w/2,10,w,76);x.fill();x.fillStyle=bar;x.fillRect(256-w/2+10,76,w-20,8);x.fillStyle='#f2f2f2';x.fillText(name,256,45,480);tx.needsUpdate=true};
    return{mesh:m,u,set(n,colour){if(n===name)return;name=n;bar={green:'#1fa64a',blue:'#1469b0',pink:'#e8448f',red:'#e01428',yellow:'#f0c414',orange:'#f07a1c',white:'#e9eae5',purple:'#7a3fd0'}[colour]||'#fff';draw();document.fonts?.load('600 58px "Barlow Semi Condensed"').then(draw,()=>{})},dispose(){tx.dispose();m.geometry.dispose();m.material.dispose()}}}

  function make(colour){const own={rFade:{value:1},uLv:{value:0},kp:{value:new V3()},kt:{value:new THREE.Vector4()},lp:{value:[0,1,2,3].map(()=>new THREE.Vector4())}};
    // one material for each of the file's (the helmet's apart from the suit's, so that it shines)
    const made=new Map(),mats=[];const material=(src,slot,head)=>{let by=made.get(src);if(!by)made.set(src,by=[]);let m=by[head?1:0];if(!m){const t=src.map,lamp=src.name==='rear_light';
        m=mat({tc:{value:tex(t)},tn:{value:tex(src.normalMap)||flat},to:{value:tex(src.roughnessMap||src.metalnessMap)},has:{value:t?1:0},cloth:{value:!head&&/suit|cloth|driver|glove/i.test(src.name)?1:0},col:{value:lamp?new THREE.Color(.55,.012,.006):src.color.clone()},rm:{value:new THREE.Vector2(src.roughness,src.metalness)},slot:{value:slot||new THREE.Color(1,1,1)},...(lamp?{glow:{value:7}}:{})},own);m.blending=THREE.NoBlending;by[head?1:0]=m;mats.push(m)}return m};
    const add=(to,list)=>{for(const{g,src}of list)to.add(new THREE.Mesh(g,material(src)))};
    const g=new THREE.Group(),lean=new THREE.Group(),near=new THREE.Group(),far=new THREE.Group(),wheels=[],geos=[];g.rotation.order='YZX';g.add(lean);lean.add(near,far);
    add(near,tpl.still);for(const p of tpl.parts){const n=new THREE.Group();n.position.copy(p.p);n.quaternion.copy(p.q);add(n,p.m);near.add(n);wheels.push({n,name:p.name,q:p.q})}
    add(far,tpl.far);
    // the driver, in his slot's suit. Near, he steers and looks into the corner; far, he is one piece. The picture's tint is linear, the shader works before that
    let driver=null;const slotOf=d=>d.userData.rig.tint.value.clone().convertLinearToSRGB();
    if(tpl.driver){driver=dressDriver(tpl.driver,colour);const slot=slotOf(driver),head=driver.getObjectByName('head'),isHead=o=>{for(;o;o=o.parent)if(o===head)return true;return false};driver.traverse(o=>{if(o.isMesh)o.material=material(o.material,slot,isHead(o))});near.add(driver);
      const d=dressDriver(tpl.driverFar,colour),s2=slotOf(d);d.updateMatrixWorld(true);for(const{g:geo,src}of merge(meshes(d,d))){geos.push(geo);far.add(new THREE.Mesh(geo,material(src,s2)))}}
    const sh=kit?shadow(own):null,tg=kit?tag(own):null,gl=kit?halo(own):null;if(sh)g.add(sh);if(gl)lean.add(gl);root.add(g);if(tg)root.add(tg.mesh);
    return{g,lean,near,far,wheels,driver,geos,sh,tg,gl,own,mats,colour,fade:1,isNear:null,spin:0,pv:null,pyaw:0,roll:0,pitch:0,lampT:0}}
  // fading is done by mixing, never by leaving pixels out; the distance in alpha is written as it is
  function dim(r,f){r.own.rFade.value=f;if(f===r.fade)return;r.fade=f;const part=f<1;for(const m of r.mats){m.transparent=part;m.blending=part?THREE.CustomBlending:THREE.NoBlending;m.blendSrc=THREE.ConstantAlphaFactor;m.blendDst=THREE.OneMinusConstantAlphaFactor;m.blendSrcAlpha=THREE.OneFactor;m.blendDstAlpha=THREE.ZeroFactor;m.blendAlpha=f;if(part)whole(m);else delete m.onBeforeCompile}}
  function gone(r){r.geos.forEach(g=>g.dispose());root.remove(r.g);if(r.tg){root.remove(r.tg.mesh);r.tg.dispose()}r.mats.forEach(m=>m.dispose());for(const o of[r.sh,r.gl]){o?.material.dispose();o?.geometry.dispose()}}

  // which lamps put a shine on him, and which floor of the hall he is on
  function light(r,x,y,z,yaw,dt){const q=y+.45;r.own.uLv.value=y<.15?clamp((q-.55)/.6,0,1):y<2.5?Math.min(2,(y-.15)*3.1):2+clamp((q-3.25)/.6,0,1);r.own.kp.value.set(x,y,z);r.own.kt.value.set(x,z,Math.cos(yaw),-Math.sin(yaw));
    if((r.lampT-=dt)>0)return;r.lampT=.2;
    // the two sides of the hall are not lit alike (helmet.js, zone)
    const Zn=kit?.G.zn?.value,zq=clamp((x+16)/3.6,0,1),zk=Zn?(y>2.2?Zn.z:Zn.y)+(Zn.x-(y>2.2?Zn.z:Zn.y))*zq*zq*(3-2*zq):1;const roof=y<1.4&&kit?.inDeck(x,z),best=[[0],[0],[0],[0]];
    for(const l of lamps){const dx=l.x-x,dz=l.z-z,dy=l.y-y-.3,d2=dx*dx+dz*dz+dy*dy;if(dy<.3||(roof?l.t!=='strip':l.t==='strip'&&y>1.4))continue;const w=(PW[l.t]||0)*dy*dy/(d2*d2);let i=3;if(w<=best[i][0])continue;while(i>0&&w>best[i-1][0]){best[i]=best[i-1];i--}best[i]=[w,l]}
    best.forEach(([w,l],i)=>l?r.own.lp.value[i].set(l.x,l.y,l.z,PW[l.t]*zk*Math.min(1,w*8)):r.own.lp.value[i].set(0,9,0,0))}

  function update(list,cam,dt){
    if(list.length&&!tpl){fetchAll();return}
    for(const[id,r]of all)if(!list.some(o=>o.id===id)){gone(r);all.delete(id)}
    for(const o of list){const colour=o.colour||COLOURS[o.slot&7];let r=all.get(o.id);if(r&&r.colour!==colour){gone(r);r=null}if(!r)all.set(o.id,r=make(colour));
      const x=o.x,y=o.z,z=-o.y,c=Math.cos(o.yaw),s=Math.sin(o.yaw),d=Math.hypot(x-cam.position.x,y+.5-cam.position.y,z-cam.position.z),fade=(o.fade??1)*clamp((Math.hypot(x-cam.position.x,z-cam.position.z)-.95)/.75,0,1);   // sitting in the same place, as at the start: not drawn until one of them pulls away
     
      r.g.visible=fade>.01;dim(r,fade);
      // the floor he is on: how it slopes under him
      let slope=0,floor=y;if(groundAt){const f=groundAt(o.x+c*.475,o.y+s*.475,o.hint),b=groundAt(o.x-c*.475,o.y-s*.475,o.hint);if(Number.isFinite(f+b)){slope=Math.atan((f-b)/.95);floor=(f+b)/2}}
      // a little lean and dive, from how his speed and heading change
      if(dt>0){const rate=Math.atan2(Math.sin(o.yaw-r.pyaw),Math.cos(o.yaw-r.pyaw))/dt,acc=r.pv==null?0:(o.vx-r.pv)/dt,k=1-Math.exp(-dt*7),first=r.pv==null;
        r.roll+=((first?0:clamp(rate*o.vx*.0035,-.035,.035))-r.roll)*k;r.pitch+=(clamp(acc*.0022,-.025,.018)-r.pitch)*k;r.pv=o.vx;r.pyaw=o.yaw}
      r.g.position.set(x,y,z);r.g.rotation.set(0,o.yaw,slope);r.lean.rotation.set(r.roll,0,r.pitch);
      r.isNear=r.isNear==null?d<(NEAR+FARTHER)/2:r.isNear?d<FARTHER:d<NEAR;r.near.visible=r.isNear;r.far.visible=!r.isNear;
      r.spin-=o.vx*dt/.127;const turn=clamp(o.steer,-.436,.436);if(r.isNear&&r.driver)steerDriver(r.driver,turn);
      if(r.isNear)for(const w of r.wheels){const n=w.n;if(w.name==='steer')n.quaternion.copy(w.q).multiply(QZ.setFromAxisAngle(Z,turn));else n.rotation.set(0,w.name==='wheel_fl'||w.name==='wheel_fr'?o.steer:0,r.spin,'YXZ')}
      light(r,x,y,z,o.yaw,dt);
      wake?.add(r,x,floor,z,o.yaw,Math.hypot(o.vx,o.vy),fade,dt);
      if(r.sh)r.sh.position.y=floor-y+.012;
      if(r.tg){r.tg.set(o.nick,colour);const h=clamp(d*.040,.17,1.0),   // much the same size on the screen near or far
        a=clamp((d-1.8)/1.7,0,1)*clamp((40-d)/14,0,1)*fade;r.tg.u.at.value.set(x,y+1.04+h*.55,z);r.tg.u.size.value.set(h*512/96,h);r.tg.u.rA.value=a;r.tg.mesh.visible=a>.01}
      r.g.updateMatrixWorld(true)}
    wake?.step(dt);
    // the karts on show, nearest first: helmet.js follows their movement when it joins and smears its pictures
    if(kit){const M=kit.movers;M.length=0;for(const r of all.values())if(r.g.visible)M.push(r.g);M.sort((a,b)=>a.position.distanceToSquared(cam.position)-b.position.distanceToSquared(cam.position))}
  }
  const Z=new V3(0,0,1),QZ=new THREE.Quaternion();
  return{update,root,get size(){return all.size},all,clear(){wake?.clear();for(const r of all.values())gone(r);all.clear();if(kit)kit.movers.length=0}}}

// the material of the player's own kart (cockpit.js, lit by helmet.js), made to serve another kart: its own place in the light, the suit's colour, and a true
// distance in alpha (the own kart writes it negative, which means "moves with the camera")
export function helmetMat(THREE,kit){if(!kit)return(u)=>new THREE.MeshBasicMaterial({map:u.tc.value,color:u.col.value});
  let fs=kit.fs;const sub=(a,b)=>{if(!fs.includes(a))console.warn('rivals: shader changed',a);fs=fs.replace(a,b)};
  sub('void main(){vec3 V=','uniform vec3 slot;void main(){vec3 V=');sub('c*=texture2D(tc,vU).rgb;','c*=texture2D(tc,vU).rgb*mix(vec3(1.),slot,texture2D(to,vU).b);');sub('-d/64.);}','d/64.);}');
  return(u,own)=>kit.mat(kit.vs,fs,{glow:{value:0},scr:{value:0},wear:{value:0},tw:{value:null},...u,...own},{FLIPY:'(-1.)'})}

// the nearest other kart's motor: two quiet tones, placed left or right. Goes through the engine's own volume, so it is silent with sound off
function motor(snd){let n=null,dead=false;return(o,cam,THREE)=>{const cx=snd?.cx;if(!cx||!snd.out||dead)return;try{
    if(!n){if(!o)return;const g=cx.createGain();g.gain.value=0;const pan=cx.createStereoPanner(),f=cx.createBiquadFilter();f.type='lowpass';f.frequency.value=1600;f.connect(g);g.connect(pan);pan.connect(snd.out);
      n={g,pan,o:[[1,'triangle',.7],[1.365,'sine',.45]].map(([k,type,a])=>{const s=cx.createOscillator(),e=cx.createGain();s.type=type;s.frequency.value=20;e.gain.value=a;s.connect(e);e.connect(f);s.start();return{s,k}})}}
    const t=cx.currentTime;if(!o){n.g.gain.setTargetAtTime(0,t,.1);return}
    const v=Math.hypot(o.vx,o.vy),dx=o.x-cam.position.x,dz=-o.y-cam.position.z,d=Math.hypot(dx,dz),right=new THREE.Vector3(1,0,0).applyQuaternion(cam.quaternion);
    for(const q of n.o)q.s.frequency.setTargetAtTime(Math.max(20,v*59*q.k),t,.05);
    n.g.gain.setTargetAtTime(.075*clamp(v/2.5,0,1)*(o.fade??1)/(1+(d/5)**2),t,.08);n.pan.pan.setTargetAtTime(clamp((dx*right.x+dz*right.z)/(d+1.5),-1,1),t,.08)}catch(e){dead=true}}}

// joins a game to the others: in while there is a race, out when there is not. game: {active(), getState()}
export function multiplayer({THREE,scene,cam,kit,lamps,low,snd,track,nick,game,groundAt}){
  let net=null,room='',joining=false,rivals=null,at=0,loader=null,off=0;const sound=motor(snd);
  const load=u=>(loader??=import('./pack.js')).then(m=>m.model(u));
  // the wheel's messages about the others. Closing on somebody: the overtake call. Somebody standing still on the road ahead: yellow, then green once you are clear
  let since=0,call=0,yellow=false;const moved=new Map(),stopAt=new Map();
  function flags(list,at){const G=window.RAWGAME,me=game.getState();if(!G?.alert||!me)return;
    // a kart that was driving and now stands on the track: yellow for everybody, green when it is away again. Yours counts too while others are out with you
    const live=new Set(),who=[];for(const o of list)if((o.fade??1)>=.5)who.push([o.slot,Math.hypot(o.vx,o.vy),900]);if(who.length)who.push(['me',Math.hypot(me.vx||0,me.vy||0),1500]);
    let stopped=false;for(const[k,v,ms]of who){live.add(k);if(v>3)moved.set(k,1);if(moved.get(k)&&v<.7&&!stopAt.has(k))stopAt.set(k,at);else if(v>1.6)stopAt.delete(k);if(stopAt.has(k)&&at-stopAt.get(k)>ms)stopped=true}
    for(const k of[...moved.keys(),...stopAt.keys()])if(!live.has(k)){moved.delete(k);stopAt.delete(k)}
    if(stopped&&!yellow){yellow=true;G.alert('YELLOW\nFLAG','#f4ec38','#1c1c14',2600,1e9)}else if(!stopped&&yellow){yellow=false;G.alert('GREEN\nFLAG','#3fdc6a')}
    // closing on somebody: the wheel says so, now and then
    let chase=false;if(me.vx>3&&!yellow){const c=Math.cos(me.yaw),s=Math.sin(me.yaw);for(const o of list){if((o.fade??1)<.5||Math.abs(o.z-me.z)>1)continue;const dx=o.x-me.x,dy=o.y-me.y,f=dx*c+dy*s,l=Math.abs(dy*c-dx*s);if(f>1&&f<7.5&&l<2.4&&Math.hypot(o.vx,o.vy)>2)chase=true}}
    if(chase){if(!since)since=at;if(at-since>1100&&at-call>18000){call=at;G.alert('DRIVER\nAHEAD','#2f8ff0','#fff',1700)}}else since=0}
  const flagsOff=()=>{moved.clear();stopAt.clear();yellow=false;since=0};
  const out=()=>{flagsOff();net?.leave();net=null;rivals?.clear();sound(null)};
  // the state is stamped with the frame it was read in, not the moment it is sent
  const getState=()=>{const s=game.getState();if(s&&at&&performance.now()-at<250)s.at=at;return s};
  // the frame loop stops in a hidden tab, so what ends a race is also watched from outside it
  setInterval(()=>{if(net&&!game.active())out()},1000);
  return{get net(){return net},get rivals(){return rivals},
    step(dt){try{at=performance.now();const want=game.active(),rk=JSON.stringify(game.room?.()||'');if(net&&rk!==room)out();
      if(want&&!net&&!joining&&at>off){joining=true;room=rk;joinTrack({track,nick:nick(),getState,...(game.room?.()||{})}).then(n=>{net=n;for(const[k,on]of[['join',true],['leave',false]])n.on(k,o=>{try{window.RawUI?.driver({name:o.nick,on});window.RAWGAME?.chime?.()}catch(e){}});if(!game.active())out()}).catch(()=>{off=performance.now()+30000}).finally(()=>{joining=false})}
      else if(!want&&net)out();
      if(!net)return;net.setNick(nick());const list=net.others(at);
      if(list.length||rivals?.size){rivals??=makeRivals({scene,THREE,load,low,kit,lamps,groundAt});rivals.update(list,cam,dt)}
      flags(list,at);
      let near=null,best=30;for(const o of list){const d=Math.hypot(o.x-cam.position.x,o.y+cam.position.z);if(d<best){best=d;near=o}}sound(near,cam,THREE)}
    catch(e){if(!off){console.warn('other drivers',e)}off=performance.now()+1e9;out()}}}}
