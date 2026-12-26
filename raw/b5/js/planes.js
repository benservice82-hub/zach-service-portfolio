// Departures from the airport next door. The runway runs 075/255 degrees and its western end is about 300 m from the circuit, so most of them come
// past just after they leave the ground. The path is the real one; the aircraft are drawn larger than life so that they feel as close as they do there.
import * as THREE from 'three';
import {mergeGeometries} from '../lib/utils/BufferGeometryUtils.js';
const clamp=(x,a,b)=>x<a?a:x>b?b:x,SIZE=2.3,NEAR=115; // NEAR: once it is off the ground its path eases this many metres towards the circuit, same heading
const paint=(g,col)=>{const c=new THREE.Color(col),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++){a[i*3]=c.r;a[i*3+1]=c.g;a[i*3+2]=c.b}g.setAttribute('color',new THREE.BufferAttribute(a,3));return g};
const flat=g=>{const q=g.index?g.toNonIndexed():g;for(const k of Object.keys(q.attributes))if(!['position','normal','color'].includes(k))q.deleteAttribute(k);return q};
// a twin-jet, nose along +x, 39 m long: white with a navy tail and a yellow flash, and its name in plain letters
function jet(touch,night){
  const G=new THREE.Group(),L=[],n=touch?14:22,WH='#f7f8fb',NV='#12256b',YL='#f2c21a',GY='#aeb6c4',R=1.95;
  const st=[[20.0,-.35,.02],[19.5,-.30,.55],[18.4,-.15,1.05],[16.8,0,1.52],[14.6,0,1.84],[12.2,0,R],[-7.5,0,R],[-11,.28,1.62],[-14.5,.72,1.12],[-17.5,1.10,.62],[-19.4,1.30,.24]];
  {const V=[],I=[],K=[],c1=new THREE.Color(WH),c2=new THREE.Color(NV),c3=new THREE.Color(YL);st.forEach(([x,y,r])=>{for(let j=0;j<=n;j++){const a=j/n*Math.PI*2;V.push(x,y+Math.cos(a)*r*1.04,Math.sin(a)*r);const low=Math.cos(a)<-.62,c=low?c2:c1;K.push(c.r,c.g,c.b)}});for(let i=0;i<st.length-1;i++)for(let j=0;j<n;j++){const p=i*(n+1)+j,q=p+n+1;I.push(p,p+1,q,p+1,q+1,q)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(V,3));g.setAttribute('color',new THREE.Float32BufferAttribute(K,3));g.setIndex(I);g.computeVertexNormals();L.push(g)}
  // a flying surface from its outline, with a little thickness
  const slab=(P,t,col)=>{const V=[],I=[],m=P.length;for(const s of[1,-1])for(const[x,y,z,k=1]of P)V.push(x,y+(P.up?0:s*t*k),z+(P.up?s*t*k:0));for(let i=1;i<m-1;i++){I.push(0,i,i+1,m,m+i+1,m+i)}for(let i=0;i<m;i++){const j=(i+1)%m;I.push(i,m+i,j,j,m+i,m+j)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(V,3));g.setIndex(I);const q=g.toNonIndexed();q.computeVertexNormals();return paint(q,col)};
  for(const s of[-1,1]){
    L.push(slab([[5.4,-1.05,s*1.5],[-1.2,1.05-.75,s*16.6,.35],[-2.9,1.05-.75,s*16.6,.35],[-3.0,-.62,s*5.6],[-3.6,-1.05,s*1.5]],.26,GY));
    const w=[[-1.2,.28,s*16.6],[-2.6,2.75,s*17.25,.5],[-3.5,2.75,s*17.25,.5],[-2.9,.28,s*16.6]];w.up=1;L.push(slab(w,.07,NV));
    L.push(slab([[-14.6,1.15,s*.7],[-17.6,1.55,s*7.0,.4],[-18.9,1.55,s*7.0,.4],[-18.2,1.15,s*.5]],.14,WH));
    const e=new THREE.CylinderGeometry(1.06,.80,3.7,touch?10:16,1).rotateZ(-Math.PI/2).translate(4.4,-1.95,s*4.9);L.push(paint(e,NV));L.push(paint(new THREE.CylinderGeometry(1.10,1.10,.42,touch?10:16,1,true).rotateZ(-Math.PI/2).translate(6.2,-1.95,s*4.9),'#dfe3ea'));L.push(paint(new THREE.CircleGeometry(.98,touch?10:16).rotateY(Math.PI/2).translate(6.05,-1.95,s*4.9),'#1a1c26'));L.push(paint(new THREE.CylinderGeometry(.62,.34,1.5,10).rotateZ(-Math.PI/2*-1).translate(1.9,-1.95,s*4.9),'#4d5260'));L.push(paint(new THREE.BoxGeometry(2.6,.7,.24).translate(3.4,-1.1,s*4.9),'#e4e7ee'));
  }
  {const f=[[-10.6,1.7,0],[-16.0,9.0,0,.5],[-18.6,9.0,0,.5],[-18.4,1.5,0]];f.up=1;L.push(slab(f,.20,NV));for(const s of[-1,1]){const y=[[-13.4,5.4,s*.21],[-14.6,7.0,s*.18],[-18.5,3.6,s*.21],[-18.4,2.4,s*.21]];y.up=1;L.push(slab(y,.03,YL))}}
  // cockpit glass and the row of cabin windows
  for(const s of[-1,1]){L.push(paint(new THREE.BoxGeometry(1.0,.52,.10).rotateY(s*.62).translate(17.0,.72,s*1.12),'#1b2233'))}L.push(paint(new THREE.BoxGeometry(.14,.55,1.9).rotateZ(.75).translate(17.55,.82,0),'#1b2233'));
  const m=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide,fog:false,emissive:night?'#39436e':'#000000'});G.add(new THREE.Mesh(mergeGeometries(L.map(flat)),m));
  {const c=document.createElement('canvas');c.width=2048;c.height=256;const x=c.getContext('2d');x.clearRect(0,0,2048,256);x.fillStyle=night?'#ffe9a8':'#26304a';for(let i=0;i<52;i++)if(i%26!==12)x.fillRect(120+i*35,150,15,26);x.fillStyle='#12256b';x.font='900 150px Archivo,Arial,sans-serif';x.textBaseline='middle';x.save();x.transform(1,0,-.12,1,24,0);x.fillText('RYANAIR',1180,72);x.restore();const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;
   const mk=s=>{const g=new THREE.CylinderGeometry(R*1.045,R*1.045,25,20,1,true,s>0?Math.PI*.155:-Math.PI*.155-Math.PI*.24,Math.PI*.24);g.rotateZ(-Math.PI/2);const P=g.attributes.position,U=g.attributes.uv,a0=[];for(let i=0;i<P.count;i++){const X=P.getX(i),Y=P.getY(i);U.setXY(i,s>0?(X+12.5)/25:1-(X+12.5)/25,clamp((Y+.35)/2.0,0,1))}g.translate(1.5,0,0);return g};
   // the lettering wraps the side of the cabin: a slice of a cylinder turned to face out
   for(const s of[-1,1]){const V=[],U=[],I=[];const k=8;for(let j=0;j<=k;j++){const a=.42+j/k*1.42;for(const e of[0,1]){V.push(-10+e*24,Math.cos(a)*R*1.052,s*Math.sin(a)*R*1.012);U.push(s>0?e:1-e,1-j/k)}}for(let j=0;j<k;j++){const p=j*2;I.push(p,p+1,p+2,p+1,p+3,p+2)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(V,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();const q=new THREE.Mesh(g,new THREE.MeshLambertMaterial({map:t,transparent:true,side:THREE.DoubleSide,fog:false,depthWrite:false,emissive:night?'#ffffff':'#000000',emissiveMap:night?t:null,emissiveIntensity:.7}));q.renderOrder=2;G.add(q)}}
  // wheels, tucked away soon after it leaves the ground
  const gear=new THREE.Group();{const g=[];for(const[x,z]of[[14.4,0],[-1.2,2.9],[-1.2,-2.9]]){g.push(paint(new THREE.CylinderGeometry(.13,.13,2.0,6).translate(x,-2.4,z),'#9aa2b0'));for(const o of[-.38,.38])g.push(paint(new THREE.CylinderGeometry(.55,.55,.36,10).rotateX(Math.PI/2).translate(x,-3.35,z+o),'#17171c'))}gear.add(new THREE.Mesh(mergeGeometries(g.map(flat)),m))}G.add(gear);
  // lamps: red to port, green to starboard, a white strobe, and landing lights
  const lamp=(x,y,z,c,r)=>{const q=new THREE.Mesh(new THREE.IcosahedronGeometry(r,1),new THREE.MeshBasicMaterial({color:c,fog:false}));q.position.set(x,y,z);G.add(q);return q},k=night?3.2:1;
  lamp(-2.2,2.7,-17.3,'#ff3b30',.20*k);lamp(-2.2,2.7,17.3,'#3bff7a',.20*k);const strobe=[lamp(-19.5,1.4,0,'#ffffff',.26*k),lamp(0,-2.15,0,'#ff4538',.26*k)],land=[lamp(4.6,-1.0,2.0,'#fffbe6',.34*k),lamp(4.6,-1.0,-2.0,'#fffbe6',.34*k)];
  G.scale.setScalar(SIZE);G.traverse(o=>{o.frustumCulled=true;o.castShadow=false});return{G,gear,strobe,land}}

export class Planes{
  // runway: [[x,y] of the western end, [x,y] of the eastern end, width]; east, north
  constructor(scene,runway,gz,{touch=false,night=false,snd=null}={}){const[a,b]=runway;this.a=a;this.b=b;this.L=Math.hypot(b[0]-a[0],b[1]-a[1]);this.gz=gz;this.snd=snd;this.scene=scene;this.touch=touch;this.night=night;this.on=false;this.wait=9+Math.random()*14;this.t=0;this.n=0;this.z0=gz(a[0],a[1])}
  // west: over the near end and away past the circuit. East: it starts its run right beside you
  go(west=Math.random()<.72){if(!this.j){this.j=jet(this.touch,this.night);this.scene.add(this.j.G)}this.west=west;this.s=west?1130:0;this.v=west?60:0;this.h=0;this.p=0;this.t=0;this.on=true;this.n++;this.j.G.visible=true;this.last=null;this.voice()}
  voice(){const S=this.snd,cx=S?.cx;if(!cx||this.a1)return;const nz=(type,f,q)=>{const s=cx.createBufferSource();s.buffer=S.nb;s.loop=true;const F=cx.createBiquadFilter();F.type=type;F.frequency.value=f;F.Q.value=q;const g=cx.createGain();g.gain.value=0;s.connect(F);F.connect(g);g.connect(this.pan);s.start(0,Math.random()*2);return{s,F,g}};
    this.out=cx.createGain();this.out.gain.value=0;this.out.connect(S.fx);this.pan=cx.createStereoPanner?cx.createStereoPanner():cx.createGain();this.pan.connect(this.out);
    this.a1=nz('lowpass',420,.4);this.a2=nz('bandpass',760,.5);this.a3=nz('bandpass',2300,2.2);const o=this.o=cx.createOscillator(),e=this.og=cx.createGain();o.type='sawtooth';o.frequency.value=320;e.gain.value=0;const lp=cx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=2600;o.connect(e);e.connect(lp);lp.connect(this.pan);o.start()}
  step(dt,cam,{live=true,quiet=1}={}){
    if(!this.on){this.wait-=dt;if(this.wait<=0)this.go();return}
    this.t+=dt;const VR=74,air=this.h>0||this.v>=VR;
    this.v+=(this.v<VR?2.35:.55)*dt*(this.t<2.5&&!this.west?this.t/2.5:1);if(this.v>92)this.v=92;
    if(air){this.p=Math.min(this.p+dt*.045,.148);this.h+=this.v*Math.sin(Math.max(0,this.p-.02)*1.0)*dt}this.s+=this.v*dt;
    const d=this.west?this.L-this.s:this.s,u=[(this.b[0]-this.a[0])/this.L,(this.b[1]-this.a[1])/this.L],e0=Math.min(1,this.h/70),k0=NEAR*e0*e0*(3-2*e0),x=this.a[0]+u[0]*d-u[1]*k0,y=this.a[1]+u[1]*d+u[0]*k0,G=this.j.G,yaw=Math.atan2(u[1],u[0])+(this.west?Math.PI:0);
    G.position.set(x,this.z0+3.9*SIZE*.98+this.h,-y);G.rotation.order='YZX';G.rotation.set(0,yaw,this.p*1.25);
    this.j.gear.visible=this.h<55;const bl=(this.t*1.05)%1;this.j.strobe[0].visible=bl<.07||bl>.13&&bl<.18;this.j.strobe[1].visible=bl>.5&&bl<.62;
    const c=cam.position,dx=x-c.x,dy=G.position.y-c.y,dz=-y-c.z,D=Math.hypot(dx,dy,dz);G.visible=D<1450;
    // how it sounds from here: loudest just after it has gone by, all rumble far away, and the note drops as it passes
    if(this.a1){const t=this.snd.cx.currentTime,h=[Math.cos(yaw),Math.sin(yaw)],ah=-(h[0]*dx-h[1]*dz)/Math.max(1,D),vr=this.last==null?0:(D-this.last)/Math.max(dt,1e-3);this.last=D;const dop=clamp(340/(340+clamp(vr,-95,95)),.75,1.4),near=Math.min(1,(250/D)**1.35),dir=.62+.62*clamp(.5-ah*.8,0,1),run=clamp(this.t/3.2,0,1),g=near*dir*run,air_=Math.exp(-D/620),k=.10;
      this.out.gain.setTargetAtTime(live&&this.snd.on?1.05*quiet:0,t,.12);this.a1.g.gain.setTargetAtTime(1.15*g,t,k);this.a1.F.frequency.setTargetAtTime((240+900*air_)*dop,t,k);this.a2.g.gain.setTargetAtTime(.72*g*air_*(.8+.4*Math.random()),t,.05);this.a2.F.frequency.setTargetAtTime(820*dop,t,k);
      this.a3.g.gain.setTargetAtTime(.20*g*air_*clamp(ah+.35,0,1),t,k);this.a3.F.frequency.setTargetAtTime(2500*dop,t,k);this.og.gain.setTargetAtTime(.030*g*air_*clamp(ah+.2,0,1),t,k);this.o.frequency.setTargetAtTime(330*dop*(.7+.3*run),t,k);
      if(this.pan.pan){const e=cam.matrixWorldInverse.elements,px=e[0]*dx+e[4]*dy+e[8]*dz;this.pan.pan.setTargetAtTime(clamp(px/Math.max(D,1)*.8,-.8,.8),t,.15)}}
    else if(this.snd?.cx)this.voice();
    if(this.s>this.L+(this.west?1700:300)){this.on=false;G.visible=false;this.wait=95+Math.random()*150;if(this.a1){const t=this.snd.cx.currentTime;this.out.gain.setTargetAtTime(0,t,1.2)}}}
}
