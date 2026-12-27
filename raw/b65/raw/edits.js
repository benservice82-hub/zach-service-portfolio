// what Ben has changed at a circuit in KARTEL Studio, taken back into the game. The Studio writes a file (To Homeland), t/takein.py puts it in edits_data.js, and this moves, removes and adds the things as the scene is built.
// Things are known by what they are and where they stood, so the lists above can go on changing underneath
import * as THREE from 'three';
import {EDITS} from './edits_data.js';
import {TRACK} from './conditions.js';
const E=EDITS[TRACK]||null,near=(a,x,y,z,r=.12)=>Math.abs(a[0]-x)<r&&Math.abs(a[2]-z)<r&&(y==null||Math.abs(a[1]-y)<.6),M=o=>new THREE.Matrix4().compose(new THREE.Vector3(...o.p),new THREE.Quaternion(...o.q),new THREE.Vector3(...o.s)),yaw=q=>new THREE.Euler().setFromQuaternion(new THREE.Quaternion(...q),'YXZ').y,col=c=>c?new THREE.Color(c).convertLinearToSRGB():undefined;
export const edited=!!E;
const used=new Set();
// props: want is a map of name (or name|cell for people) to where each one goes; has: is there such a piece in this circuit's kit
export function props(want,has,gz){if(!E)return;
  for(const[k,L]of want){const n=k.split('|')[0],who=k.includes('|');for(const g of E.gone)if(g.a===n){const i=L.findIndex(o=>near(g.from,o.x,null,-o.y));if(i>=0){L.splice(i,1);used.add(g)}}
    for(const m of E.moved)if(m.a===n&&!used.has(m)){const o=L.find(o=>!o.ed&&near(m.from,o.x,null,-o.y));if(!o)continue;used.add(m);set(o,m,who,gz)}if(!L.length)want.delete(k)}
  for(const a of E.added){if(/^tree_/.test(a.a))continue;if(!has(a.a)){console.warn('not in this circuit’s kit',a.a);continue}const o={};set(o,a,false,gz);(want.get(a.a)||want.set(a.a,[]).get(a.a)).push(o);used.add(a)}
  const lost=[...E.moved,...E.gone].filter(m=>!/^tree_/.test(m.a)&&!used.has(m));if(lost.length)console.warn('changes that found nothing to change',lost.length,lost[0].a)}
function set(o,m,who,gz){delete o.x2;delete o.y2;o.ed=1;o.x=m.p[0];o.y=-m.p[2];if(m.c)o.c=col(m.c);if(who){o.a=yaw(m.q);o.s=m.s[1];o.h=m.p[1]-gz(o.x,o.y)+.015}else{o.mx=M(m);o.s=Math.max(...m.s);o.sx=1}}
// trees and bushes: each is {c:card,x,y,z,s}
export function trees(L,cards){if(!E)return L;const out=[];for(const i of L){const n='tree_'+i.c.name;if(E.gone.some(g=>g.a===n&&near(g.from,i.x,null,i.z)))continue;const m=E.moved.find(m=>m.a===n&&near(m.from,i.x,null,i.z));out.push(m?{...i,x:m.p[0],y:i.y+m.p[1]-m.from[1],z:m.p[2],s:(i.s||1)*m.s[1]/m.was[1],sx:(i.sx||1)*(m.s[0]/m.was[0])/(m.s[1]/m.was[1])}:i)}
  if(!trees.done){trees.done=1;for(const a of E.added){const c=/^tree_/.test(a.a)&&cards[a.a.slice(5)];if(c)out.push({c,x:a.p[0],y:a.p[1],z:a.p[2],s:a.s[1]/c.h,sx:a.s[0]/c.w/(a.s[1]/c.h)})}}return out}
