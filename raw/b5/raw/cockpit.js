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
export const cockF=LIGHT=>`precision highp float;varying vec3 vP,vN,vO;varying vec2 vU;uniform sampler2D tc,tn,to;uniform float has,cloth,glow,scr;uniform vec3 col;uniform vec2 rm;
${LIGHT}
void main(){vec3 V=cameraPosition-vP;float d=length(V);V/=d;vec3 g=normalize(vN);if(dot(g,V)<0.)g=-g;vec3 n=g,c=col,o=vec3(1.,rm);
if(has>.5){c*=texture2D(tc,vU).rgb;o=texture2D(to,vU).rgb*vec3(1.,rm);vec3 m=texture2D(tn,vU).xyz*2.-1.;vec3 q0=dFdx(vP),q1=dFdy(vP);vec2 s0=dFdx(vU),s1=dFdy(vU);vec3 a=cross(q1,g),b=cross(g,q0),t=a*s0.x+b*s1.x,u=a*s0.y+b*s1.y;float k=max(dot(t,t),dot(u,u));if(k>0.){k=inversesqrt(k);n=normalize(t*(m.x*k)+u*(m.y*k)*FLIPY+g*m.z);}}
if(scr>.5){c=texture2D(tc,vU).rgb;o=vec3(1.,.09,0.);}gl_FragColor=vec4(SHADE(vP,n,g,V,c,clamp(o.g,.06,1.),o.b,o.r,d,cloth)+c*glow,-d/64.);}`;
const loader=new GLTFLoader(),load=u=>new Promise((ok,no)=>loader.load(u,ok,undefined,no));
export async function cockpit({kart,me,mat,low}){
  const [K_,D_]=await Promise.all([load(M+kart+'.glb'),load(M+'driver.glb')]),root=new THREE.Group();root.name='cockpit';
  const skin=(o,isCloth)=>{const m=o.material,t=m.map,f=x=>{if(x){x.colorSpace=THREE.NoColorSpace;x.anisotropy=low?4:12;x.needsUpdate=true}return x};
    o.material=mat({tc:{value:f(t)},tn:{value:f(m.normalMap)},to:{value:f(m.roughnessMap||m.metalnessMap)},has:{value:t?1:0},cloth:{value:isCloth?1:0},glow:{value:0},scr:{value:0},col:{value:m.color.clone()},rm:{value:new THREE.Vector2(m.roughness,m.metalness)}});o.frustumCulled=false};
  const all=(g,c)=>g.traverse(o=>{if(o.isMesh)skin(o,c)});all(K_.scene,false);all(D_.scene,true);root.add(K_.scene,D_.scene);
  const n=k=>root.getObjectByName(k),steer=n('steer'),fl=n('wheel_fl'),fr=n('wheel_fr'),q0=steer.quaternion.clone(),hub=steer.position.clone(),lcd=n('dash_lcd'),gl=n('glove_l'),gr=n('glove_r'),gq=gl.quaternion.clone(),old=gl.position.clone();
  // each kart has its own wheel; the hands go with it, and are set in or out to meet its rim
  const Z=new V3(0,0,1),UP=new V3(0,.4,0),dx=kart==='race'?0:.005,gi=gq.clone().invert(),qz=new Q4(),qw=new Q4(),qt=new Q4();
  const arms=['l','r'].map((s,k)=>{const a={S:n('shoulder_'+s),E:n('elbow_'+s),W:n('wrist_'+s),g:k?gr:gl,sh:new V3(k?-dx:dx,0,0)};a.S0=a.S.position.clone();a.E0=a.S0.clone().add(a.E.position);a.W0=a.E0.clone().add(a.W.position);a.l1=a.E.position.length();a.l2=a.W.position.length();a.ws=a.W0.clone().sub(old).applyQuaternion(gi).add(a.sh);a.F0=a.E0.clone().sub(a.W0).normalize();a.up=a.E0.clone().sub(a.S0).normalize();a.fo=a.W0.clone().sub(a.E0);a.grip=new V3(k?.130:-.130,-.004,0);a.y0=hub.y+a.ws.clone().applyQuaternion(q0).y;return a});
  const qt2=new Q4(),W=new V3(),E_=new V3(),S_=new V3(),d=new V3(),v=new V3(),u=new V3(),qs=new Q4(),qe=new Q4(),spin={v:0};
  // turn: angle of the wheel, positive to the left. lock: angle of the front wheels. The elbow hangs low, the shoulder is out of the picture and gives
  const soft=(a,m)=>m*Math.tanh(a/m),nat=new V3(),qg=new Q4(),ax=new V3();
  root.userData.pose=(turn,lock,roll)=>{qz.setFromAxisAngle(Z,turn);qt.copy(q0).multiply(qz);steer.quaternion.copy(qt);const ease=turn-soft(turn,.95);
    for(const a of arms){
      // the palm stays where it is on the rim; the hand leans back a little against the turn
      qg.copy(q0).multiply(qz.setFromAxisAngle(Z,turn-ease));qw.copy(qg).multiply(gi);W.copy(a.grip).applyQuaternion(qt).add(hub);a.g.quaternion.copy(qg);a.g.position.copy(a.sh).sub(a.grip).applyQuaternion(qg).add(W);W.copy(a.ws).sub(a.grip).applyQuaternion(qg).add(u.copy(a.grip).applyQuaternion(qt).add(hub));
      const drop=Math.max(0,a.y0-W.y)/.1;nat.copy(a.F0).applyQuaternion(qw);d.copy(a.E0).sub(W).normalize().addScaledVector(UP,drop*.6).normalize();
      const an=Math.acos(Math.max(-1,Math.min(1,d.dot(nat)))),to=soft(an,.50);if(an>1e-3){ax.crossVectors(nat,d).normalize();d.copy(nat).applyAxisAngle(ax,to)}
      E_.copy(W).addScaledVector(d,a.l2);S_.copy(a.S0).sub(E_).normalize().multiplyScalar(a.l1).add(E_);
      a.S.position.copy(S_);qs.setFromUnitVectors(a.up,v.copy(E_).sub(S_).normalize());a.S.quaternion.copy(qs);u.copy(a.fo).applyQuaternion(qs).normalize();qe.setFromUnitVectors(u,v.copy(W).sub(E_).normalize()).multiply(qs);
      // the forearm rolls with the hand, as it does in life, so the sleeve does not wring at the cuff
      {const f=v;qt2.copy(qe).invert().multiply(qw);const s=u.copy(a.fo).normalize(),w=qt2.x*s.x+qt2.y*s.y+qt2.z*s.z,r=2*Math.atan2(w,qt2.w);const rr=Math.atan2(Math.sin(r),Math.cos(r))*.65;qe.multiply(qt2.setFromAxisAngle(s,rr))}
      a.E.quaternion.copy(qs).invert().multiply(qe);a.W.quaternion.copy(qe).invert().multiply(qw)}
    spin.v-=roll;for(const w of[fl,fr])w.rotation.set(0,lock,spin.v,'YXZ')};
  root.userData.lcd=lcd;root.userData.leds=n('dash_leds');root.userData.pose(0,0,0);me.add(root);return root}
// the live screen on the race kart's dash
export function dashScreen(lcd){const c=document.createElement('canvas');c.width=384;c.height=216;const x=c.getContext('2d'),tx=new THREE.CanvasTexture(c);tx.colorSpace=THREE.NoColorSpace;tx.flipY=false;const u=lcd.material.uniforms;u.tc.value=tx;u.has.value=0;u.scr.value=1;u.glow.value=.02;let last='';
  return{tx,draw({lap,last:l,best,n,delta}){const k=[lap,l,best,n,delta].join();if(k===last)return;last=k;x.fillStyle='#6f8286';x.fillRect(0,0,384,216);x.fillStyle='#10191e';x.font='600 34px Archivo,Arial';x.fillText(l||'--.--',18,44);x.textAlign='right';x.fillText(best||'--.--',366,44);x.font='700 74px Archivo,Arial';x.textAlign='center';x.fillText(lap,192,136);x.font='600 30px Archivo,Arial';x.textAlign='left';x.fillText(delta||'',18,196);x.textAlign='right';x.fillText(String(n||''),366,196);x.textAlign='left';tx.needsUpdate=true}}}
