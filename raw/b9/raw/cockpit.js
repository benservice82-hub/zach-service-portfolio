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
