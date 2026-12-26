// what he sees of himself: the front of the kart, the wheel, his gloves, arms and legs
import * as THREE from 'three';
import {GLTFLoader} from '../lib/loaders/GLTFLoader.js';
const V3=THREE.Vector3,Q4=THREE.Quaternion,M='raw/models/';
export const COCKV=`#include <common>
#include <skinning_pars_vertex>
varying vec3 vP,vN,vO;varying vec2 vU;
void main(){vU=uv;vO=position;
#include <skinbase_vertex>
#include <beginnormal_vertex>
#include <skinnormal_vertex>
#include <begin_vertex>
#include <skinning_vertex>
vec4 w=modelMatrix*vec4(transformed,1.);vP=w.xyz;vN=mat3(modelMatrix)*objectNormal;gl_Position=projectionMatrix*viewMatrix*w;}`;
// SHADE is supplied by the track: vec3 SHADE(P,n,g,V,c,ro,me,occ,d,cloth)
export const cockF=LIGHT=>`precision highp float;varying vec3 vP,vN,vO;varying vec2 vU;uniform sampler2D tc,tn,to,tw;uniform float has,cloth,glow,scr,wear;uniform vec3 col;uniform vec2 rm;
${LIGHT}
void main(){vec3 V=cameraPosition-vP;float d=length(V);V/=d;vec3 g=normalize(vN);if(dot(g,V)<0.)g=-g;vec3 n=g,c=col,o=vec3(1.,rm);
if(has>.5){c*=texture2D(tc,vU).rgb;o=texture2D(to,vU).rgb*vec3(1.,rm);vec3 m=texture2D(tn,vU).xyz*2.-1.;m.xy*=1.-.85*(1.-cloth)*smoothstep(1.6,2.6,c.b/max(c.r,.004));vec3 q0=dFdx(vP),q1=dFdy(vP);vec2 s0=dFdx(vU),s1=dFdy(vU);vec3 a=cross(q1,g),b=cross(g,q0),t=a*s0.x+b*s1.x,u=a*s0.y+b*s1.y;float k=max(dot(t,t),dot(u,u));if(k>0.){k=inversesqrt(k);n=normalize(t*(m.x*k)+u*(m.y*k)*FLIPY+g*m.z);}}
if(scr>.5){c=texture2D(tc,vU).rgb;o=vec3(1.,.09,0.);}vec3 lit_=c*glow;if(scr>1.5){lit_=pow(c,vec3(2.2))*glow;c=vec3(.045);o.g=.36;}
// finger marks, wiped film and hairline scratches on the wheel's black face and its glass: they change how it shines, not its colour
if(wear>0.){vec3 w=texture2D(tw,vec2(vO.x/.31+.5,vO.y/.20+.5)).rgb;float f=wear*(scr>.5?1.:smoothstep(.001,.004,vO.z)*(1.-smoothstep(.108,.116,abs(vO.x)))),s=w.g*f;
o.g=clamp(o.g-w.r*.36*f+w.b*.22*f*(1.-w.g),.17,1.);c+=vec3(.010,.0098,.0092)*w.b*f*(1.-w.g)+vec3(.030)*s;o.g=mix(o.g,.27,s*.8);n=normalize(n+s*.55*vec3(sin(w.b*44.),cos(w.b*71.),sin(w.b*27.+1.)));}
{vec3 dn=fwidth(n);o.g=sqrt(min(1.,o.g*o.g+min(.22,dot(dn,dn)*.35)));}
gl_FragColor=vec4(SHADE(vP,n,g,V,c,mix(clamp(max(o.g,.25*(1.-cloth)*step(scr,.5)),.06,1.),clamp(o.g,.06,1.),step(.5,o.b)),o.b,o.r,d,cloth)*(scr>1.5?.80:1.)+lit_,-d/64.);}`;
// red: greasy finger marks, smoother than the rest. green: scratches. blue: dry film left by a cloth (under a scratch, which way it leans)
function wheelWear(low){const W=low?768:1240,H=W*200/310,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d'),mm=W/310;let s=77;const R=()=>(s=(s*16807)%2147483647)/2147483647,rr=(a,b)=>a+(b-a)*R(),X=a=>(a+155)*mm,Y=a=>(100-a)*mm;
  x.fillStyle='#000';x.fillRect(0,0,W,H);x.globalCompositeOperation='lighter';
  const blob=(u,v,a,b,t,col,k)=>{x.save();x.translate(X(u),Y(v));x.rotate(t);x.scale(a*mm,b*mm);const g=x.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,`rgba(${col},${k})`);g.addColorStop(.55,`rgba(${col},${k*.62})`);g.addColorStop(1,`rgba(${col},0)`);x.fillStyle=g;x.fillRect(-1,-1,2,2);x.restore()};
  for(let i=0;i<34;i++)blob(rr(-112,112),rr(-90,92),rr(9,34),rr(4,14),rr(0,3.1),i%3?'0,0,255':'255,0,0',rr(.10,.30));
  // where a cloth went over it
  for(let i=0;i<7;i++){const u=rr(-90,90),v=rr(-120,60),q=rr(40,110),a=rr(3.5,5.2),w=rr(.35,.8);for(let j=0;j<16;j++){x.beginPath();x.arc(X(u),Y(v),(q+j*1.1+rr(-.3,.3))*mm,a+rr(-.05,.05),a+w+rr(-.08,.08));x.lineWidth=rr(.4,1.3)*mm;x.strokeStyle=`rgba(0,0,255,${rr(.04,.16)})`;x.stroke()}}
  // finger and thumb marks, most of them round the buttons
  const print=(u,v,k)=>{const t=rr(-.7,.7);blob(u,v,8.5,6.2,t+1.5,'255,0,0',k*.55);x.save();x.translate(X(u),Y(v));x.rotate(t);for(let j=1;j<9;j++){x.beginPath();x.ellipse(rr(-.2,.2)*mm,j*.12*mm,j*.62*mm,j*.86*mm,0,rr(0,1),rr(4.6,6.2));x.lineWidth=.30*mm;x.strokeStyle=`rgba(255,0,0,${k*.42})`;x.stroke()}x.restore()};
  for(const[u,v]of[[-88,2],[-84,-18],[-96,-34],[88,4],[90,-14],[82,-31],[-74,62],[70,66],[-24,30],[18,-8],[30,48],[-60,-72],[64,-78]])print(u+rr(-5,5),v+rr(-5,5),rr(.45,1));
  for(const[u,v,t]of[[-80,24,.5],[86,30,2.5],[-14,-30,.2],[58,-58,2.9]])for(let j=0;j<3;j++)blob(u,v+j*7,rr(14,24),2.6,t+rr(-.1,.1),'255,0,0',rr(.25,.45));
  // scratches: hairlines, a few longer ones, more towards the edges where rings, zips and gloves catch
  x.globalCompositeOperation='source-over';x.lineCap='round';
  for(let i=0;i<150;i++){const e=R()<.6,u=e?(R()<.5?-1:1)*rr(56,112):rr(-112,112),v=rr(-92,94),L=i<10?rr(28,62):rr(3,17),t=rr(0,6.3),b=rr(-.12,.12);x.beginPath();x.moveTo(X(u),Y(v));x.quadraticCurveTo(X(u+Math.cos(t+b)*L*.5),Y(v+Math.sin(t+b)*L*.5),X(u+Math.cos(t)*L),Y(v+Math.sin(t)*L));x.lineWidth=rr(.16,i<10?.42:.32)*mm;x.strokeStyle=`rgba(0,255,${Math.floor(R()*255)},${rr(.25,i<10?.95:.75)})`;x.stroke()}
  const tx=new THREE.CanvasTexture(c);tx.colorSpace=THREE.NoColorSpace;tx.anisotropy=low?4:12;return tx}
const loader=new GLTFLoader(),load=u=>new Promise((ok,no)=>loader.load(u,ok,undefined,no));
export async function cockpit({kart,me,mat,low}){
  const [K_,D_]=await Promise.all([load(M+kart+'.glb'),load(M+'driver.glb')]),root=new THREE.Group();root.name='cockpit';
  const skin=(o,isCloth)=>{const m=o.material,t=m.map,f=x=>{if(x){x.colorSpace=THREE.NoColorSpace;x.anisotropy=low?4:12;x.needsUpdate=true}return x};
    o.material=mat({tc:{value:f(t)},tn:{value:f(m.normalMap)},to:{value:f(m.roughnessMap||m.metalnessMap)},has:{value:t?1:0},cloth:{value:isCloth?1:0},glow:{value:0},scr:{value:0},wear:{value:0},tw:{value:null},col:{value:m.color.clone()},rm:{value:new THREE.Vector2(m.roughness,m.metalness)}});o.frustumCulled=false};
  const all=(g,c)=>g.traverse(o=>{if(o.isMesh)skin(o,c)});all(K_.scene,false);all(D_.scene,true);root.add(K_.scene,D_.scene);
  const n=k=>root.getObjectByName(k),steer=n('steer'),fl=n('wheel_fl'),fr=n('wheel_fr'),q0=steer.quaternion.clone(),hub=steer.position.clone(),lcd=n('dash_lcd'),gl=n('glove_l'),gr=n('glove_r'),gq=gl.quaternion.clone(),old=gl.position.clone();
  // His hands hold the two grips and turn with the wheel. The arms follow as real ones do: the wrist stays near straight (never past FLEX back
  // and forward, DEV sideways), the elbow is put where that allows, lifting out as its hand goes up and tucking to the ribs as it goes down,
  // the palm rolls a little round the grip to help, and the fore-arm's twist is shared from elbow to wrist (two twist bones).
  const Z=new V3(0,0,1),Y=new V3(0,1,0),gx=kart==='race'?.140:.135,gi=gq.clone().invert(),qz=new Q4(),qt=new Q4(),qg=new Q4(),qw=new Q4(),qe=new Q4(),qs=new Q4(),qa=new Q4(),qb=new Q4(),qi=new Q4();
  const FLEX=.56,DEV=.31,clamp=(x,a,b)=>x<a?a:x>b?b:x,soft=(x,m)=>{const a=Math.abs(x),k=.6*m;return a<=k?x:Math.sign(x)*(k+(m-k)*Math.tanh((a-k)/(m-k)))};
  const arms=['l','r'].map((s,k)=>{const side=k?1:-1,a={side,S:n('shoulder_'+s),E:n('elbow_'+s),F1:n('fore1_'+s),F2:n('fore2_'+s),W:n('wrist_'+s),g:k?gr:gl};
    a.S0=a.S.position.clone();a.E0=a.S0.clone().add(a.E.position);a.fo=a.F1.position.clone().add(a.F2.position).add(a.W.position);a.W0=a.E0.clone().add(a.fo);a.l1=a.E.position.length();a.l2=a.fo.length();
    a.fn=a.fo.clone().normalize();a.up=a.E0.clone().sub(a.S0).normalize();const x=a.W.userData;a.h=new V3(...x.h);a.n=new V3(...x.n);a.l=new V3(...x.l);
    a.grip0=new V3(side*.135,0,0);a.grip=new V3(side*gx,0,0);a.wl=a.W0.clone().sub(old).applyQuaternion(gi);a.y0=a.W0.y;return a});
  const W=new V3(),E_=new V3(),S_=new V3(),d=new V3(),h=new V3(),nn=new V3(),ll=new V3(),v=new V3(),u=new V3(),G=new V3(),A=new V3();
  // where the wrist is, and the best fore-arm direction for it, with the palm rolled phi round the grip
  const reach=(a,phi)=>{qg.copy(qt).multiply(qa.setFromAxisAngle(Y,phi));qw.copy(qg).multiply(gi);
    G.copy(a.grip).applyQuaternion(qt).add(hub);a.g.position.copy(G).sub(v.copy(a.grip0).applyQuaternion(qg));W.copy(a.wl).applyQuaternion(qg).add(a.g.position);
    h.copy(a.h).applyQuaternion(qw);nn.copy(a.n).applyQuaternion(qw);ll.copy(a.l).applyQuaternion(qw);
    // where the elbow would like to be
    const dy=W.y-a.y0;A.copy(a.E0);A.y-=.04;if(dy>0){A.y-=.1*dy;A.z+=a.side*.7*dy}else{A.y+=.2*dy;A.z+=(a.side*.215-A.z)*Math.min(1,-dy*11)}
    d.copy(A).sub(W).normalize();
    const f=Math.atan2(d.dot(nn),-d.dot(h)),s=Math.asin(clamp(d.dot(ll),-1,1)),f1=soft(f,FLEX),s1=soft(s,DEV);
    d.set(0,0,0).addScaledVector(h,-Math.cos(f1)*Math.cos(s1)).addScaledVector(nn,Math.sin(f1)*Math.cos(s1)).addScaledVector(ll,Math.sin(s1));
    a.flex=f1;a.dev=s1;return (f-f1)**2+1.5*(s-s1)**2+.35*Math.max(0,Math.abs(f)-.35)**2+.6*Math.max(0,Math.abs(s)-.2)**2+.05*phi*phi};
  const spin={v:0};
  // turn: angle of the wheel, positive to the left. lock: angle of the front wheels
  root.userData.pose=(turn,lock,roll)=>{qz.setFromAxisAngle(Z,turn);qt.copy(q0).multiply(qz);steer.quaternion.copy(qt);
    for(const a of arms){
      // the palm's roll: a smooth pick of the easiest, so that it never jumps
      let sw=0,sp=0;for(let i=-6;i<=6;i++){const p=i*.1,w=Math.exp(-reach(a,p)*40);sw+=w;sp+=w*p}
      reach(a,sw>1e-12?sp/sw:0);a.g.quaternion.copy(qg);
      E_.copy(W).addScaledVector(d,a.l2);
      // the shoulders turn a little with the wheel; they are behind the lens and give as the arm needs
      S_.copy(a.S0);{const y=turn*.22,c=Math.cos(y),s=Math.sin(y),x=S_.x+.10,z=S_.z;S_.x=x*c+z*s-.10;S_.z=-x*s+z*c}
      S_.sub(E_).normalize().multiplyScalar(a.l1).add(E_);
      // fore-arm: swung onto its new line, then the hand's roll shared out along it
      qe.setFromUnitVectors(a.fn,v.copy(W).sub(E_).normalize());qi.copy(qe).invert().multiply(qw);
      let r=2*Math.atan2(qi.x*a.fn.x+qi.y*a.fn.y+qi.z*a.fn.z,qi.w);r=Math.atan2(Math.sin(r),Math.cos(r));a.twist=r;
      u.copy(a.up).applyQuaternion(qe);qs.setFromUnitVectors(u,v.copy(E_).sub(S_).normalize()).multiply(qe);
      a.S.position.copy(S_);a.S.quaternion.copy(qs);a.E.quaternion.copy(qs).invert().multiply(qe);
      qa.setFromAxisAngle(a.fn,r/3);a.F1.quaternion.copy(qa);a.F2.quaternion.copy(qa);
      qb.copy(qe).multiply(qa).multiply(qa);a.W.quaternion.copy(qb).invert().multiply(qw)}
    spin.v-=roll;for(const w of[fl,fr])w.rotation.set(0,lock,spin.v,'YXZ')};
  root.userData.arms=arms;
  // the wheel's black face is satin, not glossy: a lamp overhead must not grey it out
  if(kart!=='race'){const wt=wheelWear(low);steer.traverse(o=>{const u=o.isMesh&&o.material.uniforms;if(!u?.rm)return;u.tw.value=wt;u.wear.value=o===lcd?.55:1;if(o!==lcd)u.rm.value.x*=1.3})}
  // the round light on the blue panel: a circle of green lights that shows the charge left
  if(kart!=='race'){const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d'),tx=new THREE.CanvasTexture(c);tx.colorSpace=THREE.NoColorSpace;tx.anisotropy=4;const N=16;let last=-1;
    const g=new THREE.RingGeometry(.0118,.0170,48,1),m=new THREE.Mesh(g,mat({tc:{value:tx},tn:{value:null},to:{value:null},has:{value:0},cloth:{value:0},glow:{value:2.6},scr:{value:2},wear:{value:0},tw:{value:null},col:{value:new THREE.Color(1,1,1)},rm:{value:new THREE.Vector2(.4,0)}}));
    const nz=new V3(-.8211,.5708,0),up=new V3(.5708,.8211,0);m.matrixAutoUpdate=false;m.matrix.makeBasis(new V3(0,0,1),up,nz).setPosition(.648-.5708*.043-.8211*.0236,.556-.8211*.043+.5708*.0236,0);m.frustumCulled=false;root.add(m);
    root.userData.charge=f=>{const n=Math.max(1,Math.ceil(f*N-1e-6));if(n===last)return;last=n;x.fillStyle='#050807';x.fillRect(0,0,256,256);x.lineCap='round';
      for(let i=0;i<N;i++){const a=-Math.PI/2+(i+.5)/N*Math.PI*2,h=.105,on=i<n;x.beginPath();x.arc(128,128,108,a-h,a+h);x.lineWidth=20;x.strokeStyle=on?'#17b04a':'#0c2415';x.stroke();if(on){x.beginPath();x.arc(128,128,108,a-h*.6,a+h*.6);x.lineWidth=9;x.strokeStyle='#8dffb0';x.stroke()}}tx.needsUpdate=true};root.userData.charge(1)}
  root.userData.lcd=lcd;root.userData.leds=n('dash_leds');root.userData.pose(0,0,0);me.add(root);return root}
// the live screen on the race kart's dash
export function dashScreen(lcd){const c=document.createElement('canvas');c.width=384;c.height=216;const x=c.getContext('2d'),tx=new THREE.CanvasTexture(c);tx.colorSpace=THREE.NoColorSpace;tx.flipY=false;const u=lcd.material.uniforms;u.tc.value=tx;u.has.value=0;u.scr.value=1;u.glow.value=.02;let last='';
  return{tx,draw({lap,last:l,best,n,delta}){const k=[lap,l,best,n,delta].join();if(k===last)return;last=k;x.fillStyle='#6f8286';x.fillRect(0,0,384,216);x.fillStyle='#10191e';x.font='600 34px Archivo,Arial';x.fillText(l||'--.--',18,44);x.textAlign='right';x.fillText(best||'--.--',366,44);x.font='700 74px Archivo,Arial';x.textAlign='center';x.fillText(lap,192,136);x.font='600 30px Archivo,Arial';x.textAlign='left';x.fillText(delta||'',18,196);x.textAlign='right';x.fillText(String(n||''),366,196);x.textAlign='left';tx.needsUpdate=true}}}
