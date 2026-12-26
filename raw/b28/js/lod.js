// Scenery drawn cheaply. Every copy of a thing (all the tyre stacks, say) shares one draw call for each level of detail, and only the copies
// that can be seen are sent: the full model close by, simpler ones further off. Small things that never move are welded together by patches.
import * as THREE from 'three';
import {mergeGeometries} from '../lib/utils/BufferGeometryUtils.js';

const F=new THREE.Frustum(),VP=new THREE.Matrix4(),S=new THREE.Sphere(),P=new THREE.Vector3(),A=new THREE.Vector3();

// levels: [[geometry, furthest metres it is drawn at], ...] nearest first
export class Pool{
  constructor(scene,levels,mat,{shadow=false,hi=shadow,cast=shadow,name=''}={}){this.scene=scene;this.levels=levels;this.mat=mat;this.shadow=shadow;this.hi=hi;this.cast=cast;this.name=name;this.items=[];this.off=false;this.dirty=true;this.meshes=null
    const g=levels[0][0];g.computeBoundingSphere();this.R=g.boundingSphere.radius+g.boundingSphere.center.length()}
  add(matrix,color){const m=new Float32Array(16);matrix.toArray(m);const s=matrix.getMaxScaleOnAxis(),it={m,c:color?[color.r,color.g,color.b]:[1,1,1],x:m[12],y:m[13],z:m[14],r:this.R*s};this.items.push(it);return it}
  build(){const n=this.items.length;this.meshes=this.levels.map(([g],k)=>{const I=new THREE.InstancedMesh(g,this.mat,n);I.setColorAt(0,new THREE.Color());I.count=0;I.frustumCulled=false;I.receiveShadow=true;
      // only what stands near enough to throw a shadow into the picture needs to cast one
      const can=this.shadow&&(k===0||this.levels[k-1][1]<40);I.userData.hi=can&&this.hi;I.castShadow=can&&this.cast;I.name=this.name;this.scene.add(I);return I});
    this.pick=this.levels.map(()=>new Int32Array(n));this.was=this.levels.map(()=>[-1,0]);this.n=this.levels.map(()=>0)}
  update(cam,reach,near){const L=this.levels,n=this.n.fill(0),cp=cam.position,far=this.off?0:L[L.length-1][1]*reach;
    const det=Math.max(reach,.8),end=L.length-1; // the lower settings draw less far off, but never swap models close to
    if(far)for(let i=0;i<this.items.length;i++){const q=this.items[i],dx=q.x-cp.x,dy=q.y-cp.y,dz=q.z-cp.z,d=Math.sqrt(dx*dx+dy*dy+dz*dz)-q.r;if(d>=far)continue;
      let k=0;while(k<end&&d>=L[k][1]*det)k++;
      S.center.set(q.x,q.y,q.z);S.radius=q.r+3+d*.12; // a little to spare, as the list is a few frames old at times
      if(!F.intersectsSphere(S)&&!(this.meshes[k].castShadow&&d<near))continue;this.pick[k][n[k]++]=i}
    for(let k=0;k<L.length;k++){const I=this.meshes[k],p=this.pick[k],c=n[k],w=this.was[k];let h=0;for(let j=0;j<c;j++)h=(Math.imul(h,31)+p[j])|0;
      I.count=c;I.visible=c>0;if(!this.dirty&&w[0]===h&&w[1]===c)continue;w[0]=h;w[1]=c;if(!c)continue;
      const M=I.instanceMatrix,C=I.instanceColor;for(let j=0;j<c;j++){const q=this.items[p[j]];M.array.set(q.m,j*16);C.array.set(q.c,j*3)}
      for(const a of[M,C]){a.clearUpdateRanges();a.addUpdateRange(0,c*a.itemSize);a.needsUpdate=true}}
    this.dirty=false}
}

// weld a list of [geometry, matrix, colour] into one mesh for each square of ground, so a patch out of sight costs nothing
export class Patches{
  constructor(scene,mat,{size=60,far=Infinity,shadow=false,cast=shadow}={}){Object.assign(this,{scene,mat,size,far,shadow,cast,list:new Map(),meshes:[],off:false})}
  add(g,matrix,color){const q=g.index?g.toNonIndexed():g.clone();for(const k of Object.keys(q.attributes))if(!['position','normal','color'].includes(k))q.deleteAttribute(k);q.applyMatrix4(matrix);const c=q.attributes.color;if(color)for(let i=0;i<c.count;i++)c.setXYZ(i,c.getX(i)*color.r,c.getY(i)*color.g,c.getZ(i)*color.b);
    const k=Math.floor(matrix.elements[12]/this.size)+','+Math.floor(matrix.elements[14]/this.size);(this.list.get(k)||this.list.set(k,[]).get(k)).push(q)}
  build(){for(const L of this.list.values()){const g=mergeGeometries(L);g.computeBoundingSphere();const m=new THREE.Mesh(g,this.mat);m.receiveShadow=true;m.userData.hi=this.shadow;m.castShadow=this.cast;m.matrixAutoUpdate=false;this.scene.add(m);this.meshes.push(m)}this.list=null}
  update(cam,reach){for(const m of this.meshes){const b=m.geometry.boundingSphere;m.visible=!this.off&&cam.position.distanceTo(b.center)-b.radius<this.far*reach}}
}

// decides when the lists need doing again: every third frame, or at once if the camera has jumped or swung round
export function keeper(){const all=[],at=new THREE.Vector3(),to=new THREE.Vector3();let t=0,was=0;
  return{all,add(q){all.push(q);return q},soon(){t=0},
    step(cam,reach,near){cam.updateMatrixWorld();cam.getWorldDirection(A);P.copy(cam.position);const jump=P.distanceToSquared(at)>6||A.dot(to)<.996||reach!==was;if(t--> 0&&!jump)return;t=2;was=reach;at.copy(P);to.copy(A);
      F.setFromProjectionMatrix(VP.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));for(const q of all)q.update(cam,reach,near)}}}

// the circuit model comes as a couple of hundred small pieces. Weld together what is painted the same way (ground layers only within their own
// layer, so the painting order holds), and let all the plain colours share one material
export function weld(world,gname){
  world.updateMatrixWorld(true);const G=new Map(),plain=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}),as=THREE.Material.prototype.onBeforeCompile;
  world.traverse(o=>{if(!o.isMesh)return;const n=gname(o),m=o.material;if(/^(g0|lamp)/.test(n))return;
    const flat=m.isMeshLambertMaterial&&!m.map&&!m.transparent&&!m.emissive.getHex()&&m.onBeforeCompile===as,ground=/^g\d/.test(n),
      k=[ground?n.slice(0,2):'',flat?'plain':m.uuid,+o.castShadow,+!!o.userData.hi].join();(G.get(k)||G.set(k,{flat,L:[]}).get(k)).L.push(o)});
  for(const{flat,L}of G.values()){if(L.length<2)continue;const g=mergeGeometries(L.map(o=>{let q=o.geometry.clone().applyMatrix4(o.matrixWorld);if(q.index)q=q.toNonIndexed();for(const k of Object.keys(q.attributes))if(!['position','normal','uv'].includes(k))q.deleteAttribute(k);
      if(flat){q.deleteAttribute('uv');const c=o.material.color,n=q.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++){a[i*3]=c.r;a[i*3+1]=c.g;a[i*3+2]=c.b}q.setAttribute('color',new THREE.BufferAttribute(a,3))}return q}));if(!g)continue;
    const a=L[0],m=new THREE.Mesh(g,flat?plain:a.material);m.name=gname(a);m.renderOrder=Math.max(...L.map(o=>o.renderOrder));m.receiveShadow=true;m.castShadow=a.castShadow;m.userData.hi=a.userData.hi;L.forEach(o=>o.removeFromParent());world.add(m)}}
