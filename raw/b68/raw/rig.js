// the shots that are not from the helmet: a phone held at the side of the circuit, and a drone
import * as THREE from 'three';
import {model} from './pack.js';
import {fitZip} from './cockpit.js';
const V3=THREE.Vector3,clamp=(x,a,b)=>x<a?a:x>b?b:x,lerp=(a,b,k)=>a+(b-a)*k,ease=k=>k*k*(3-2*k);
// the paint reads a picture of finger marks too: it must be given one, even an empty one, or the browser refuses to draw the kart at all
const WT=new THREE.DataTexture(new Uint8Array([0,0,0,255]),1,1),NM=new THREE.DataTexture(new Uint8Array([128,128,255,255]),1,1);WT.needsUpdate=NM.needsUpdate=true;
// the whole kart with him in it, only fetched when such a shot is wanted
export async function outside({kart,me,mat,low,suit}){const get=n=>model(`raw/models/${n}.glb`),g=new THREE.Group(),drv=(suit?'zach_ck':'zach_drv')+(low?'_lo':''),
  // the hire karts and his own Honda come as themselves, and their driver apart
  L_=await Promise.all(({sckart:[window.STILL_SC||'sckart_near',drv],teamsport:[window.STILL_TS||'kart_near',drv],zip:['zip',drv]}[kart.replace(/_lo$/,'')]||[`zach_${kart}${low?'_lo':''}`]).map(get));let zip=null;if(kart==='zip'){zip=fitZip(L_[0],low).scene;L_[0]={scene:zip};L_[1].scene.position.y=-.125}g.add(...L_.map(q=>q.scene));const f=x=>{if(x){x.colorSpace=THREE.NoColorSpace;x.anisotropy=8;x.needsUpdate=true}return x};
  g.traverse(o=>{if(!o.isMesh)return;const m=o.material,cloth=/suit|cloth|driver|glove/.test(m.name);o.material=mat({tc:{value:f(m.map)},tn:{value:f(m.normalMap)||NM},to:{value:f(m.roughnessMap||m.metalnessMap)},has:{value:m.map?1:0},cloth:{value:cloth?1:0},glow:{value:0},scr:{value:0},wear:{value:0},tw:{value:WT},col:{value:m.color.clone()},rm:{value:new THREE.Vector2(m.roughness,m.metalness)}});o.frustumCulled=false});
  const n=k=>g.getObjectByName(k),fl=n('wheel_fl'),fr=n('wheel_fr'),ax=n('axle_r'),rr=[n('wheel_rl'),n('wheel_rr')],st=n('steer'),hd=n('head'),q0=st?.quaternion.clone(),qz=new THREE.Quaternion(),Z=new V3(0,0,1);let v=0;
  g.userData.pose=(turn,lock,roll,look=0)=>{v-=roll;if(zip){zip.userData.roll(lock,roll*1)}else for(const w of[fl,fr])w?.rotation.set(0,lock,v,'YXZ');if(ax)ax.rotation.z=v;for(const w of rr)if(w)w.rotation.z=v;if(st)st.quaternion.copy(q0).multiply(qz.setFromAxisAngle(Z,turn));if(hd)hd.rotation.set(0,look,0)};g.visible=false;me.add(g);return g}
// one smooth random walk, for hands
const wob=(t,s)=>Math.sin(t*1.0+s)*.45+Math.sin(t*2.3+s*2.1)*.28+Math.sin(t*4.7+s*3.7)*.14+Math.sin(t*9.1+s*5.3)*.05;
// what each camera does to its picture
export const LOOKS={tv:{hall:{blur:.0125,bar:.0,fr:.12,gl:.80,sh:.85,cr:.55,no:.85,ev:.08,pu:.70,own:1,au:.72,vi:.45,ce:.75,so:.30,sat:.98,wa:.16}},title:{hall:{blur:.0100,bar:.0,fr:.25,gl:1.15,sh:.95,cr:.62,no:.7,ev:.62,sat:1.05,pu:1.35}},phone:{day:{blur:.0042,bar:.0,fr:.30,gl:.7,sh:1.0,cr:.45,no:.35,ev:.62,sat:1.10,pu:1.15},night:{blur:.0125,bar:.0,fr:.4,gl:1.3,sh:1.1,cr:.8,no:1.1,ev:.42,sat:1.08,pu:1.6},hall:{blur:.0110,bar:.0,fr:.35,gl:.9,sh:1.1,cr:.7,no:1.0,ev:-.45,sat:1.04,pu:1.3}},drone:{day:{blur:.0030,bar:.0,fr:.15,gl:.55,sh:.75,cr:.35,no:.25,ev:.50,sat:.98,pu:1.1},night:{blur:.0110,bar:.0,fr:.2,gl:1.0,sh:.7,cr:.6,no:1.2,ev:.25,sat:1.0,pu:1.5},hall:{blur:.0100,bar:.0,fr:.2,gl:.7,sh:.7,cr:.6,no:1.0,ev:-.50,sat:1.0,pu:1.2}}};
/* shots. Each gives, for time t since it began: where the camera is, what it looks at, how wide it sees (degrees across), and how far it leans
   phone({i, side, off, h, fov:[from,to], lead})      stands still beside the lap at point i and follows him by hand
   chase({back, up, side, fov})                       drone behind or beside him
   fly({from, to, h:[a,b], off, look, fov, dur})      drone along the lap, no kart needed
   orbit({i, r, h, a, w, fov})                        drone round a point
   rise({i, off, h:[a,b], fov, dur})                  drone going up and looking down the road */
export function shots({T,gz,me,K,clamp3}){const g=(x,y)=>gz?gz(x,y):0,P=(i,o)=>{const p=T.pos(i,o);return new V3(p.x,g(p.x,p.y),-p.y)},ed=(i,s)=>{const j=((Math.round(i)%T.n)+T.n)%T.n;return s*(s>0?T.D.l:T.D.r)[j]},tmp=new V3();
  return{
    phone({i,side=1,off=2.2,h=1.55,fov=[46,30],lead=.2,late=.10,dur=5}){const at=P(i,ed(i,side)+side*off),aim=new V3();let first=true,seed=i*.37;at.y+=h;return{kind:'phone',step(t,dt,o){const k=me.position,v=Math.hypot(K.vx,K.vy);tmp.set(k.x+Math.cos(K.yaw)*(lead+v*.02),k.y+.42,k.z-Math.sin(K.yaw)*(lead+v*.02));if(first){aim.copy(tmp);first=false}
        // a hand is always a touch behind, and catches up
        aim.lerp(tmp,1-Math.exp(-dt/late));const d=aim.distanceTo(at),j=d*.0042;o.pos.set(at.x+wob(t*1.1,seed)*.030,at.y+wob(t*1.4,seed+4)*.022,at.z+wob(t*.9,seed+8)*.030);o.look.set(aim.x+wob(t*1.9,seed+1)*j*2.2,aim.y+wob(t*2.2,seed+2)*j*2.0,aim.z+wob(t*1.7,seed+3)*j*2.2);o.fov=lerp(fov[0],fov[1],ease(clamp((t-dur*.15)/(dur*.7),0,1)));o.roll=wob(t*.6,seed+6)*.014}}},
    chase({back=7,up=3.2,side=0,fov=66,ahead=6}){const at=new V3(),aim=new V3();let first=true;return{kind:'drone',step(t,dt,o){const k=me.position,c=Math.cos(K.yaw),s=Math.sin(K.yaw);const w=tmp.set(k.x-c*back+s*side,k.y+up+.25*Math.sin(t*.7),k.z+s*back+c*side);if(first)at.copy(w);at.lerp(w,1-Math.exp(-dt/.32));const a=new V3(k.x+c*ahead,k.y+.2,k.z-s*ahead);if(first){aim.copy(a);first=false}aim.lerp(a,1-Math.exp(-dt/.22));o.pos.copy(at);o.look.copy(aim);o.fov=fov;o.roll=0}}},
    fly({from,to,h=[14,9],off=0,look=30,fov=70,dur=7}){return{kind:'drone',step(t,dt,o){const k=clamp(t/dur,0,1),i=lerp(from,to,k),p=P(i,off),q=P(i+look/T.ds,0);o.pos.copy(p);o.pos.y+=lerp(h[0],h[1],ease(k));o.look.copy(q);o.look.y+=.5;o.fov=fov;o.roll=0}}},
    orbit({i,o:oo=0,r=26,h=12,a=0,w=.10,fov=62,ly=0}){const c=P(i,oo);return{kind:'drone',step(t,dt,o){const q=a+w*t;o.pos.set(c.x+Math.cos(q)*r,c.y+h+t*.15,c.z+Math.sin(q)*r);o.look.copy(c);o.look.y+=ly;o.fov=fov;o.roll=0}}},
    rise({i,off=0,h=[2,26],fov=72,dur=7,look=60}){const p=P(i,off),q=P(i+look/T.ds,0);return{kind:'drone',step(t,dt,o){const k=ease(clamp(t/dur,0,1));o.pos.copy(p);o.pos.y+=lerp(h[0],h[1],k);o.look.copy(q);o.look.y+=lerp(1,-2,k);o.fov=fov;o.roll=0}}}}}
