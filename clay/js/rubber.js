// The rubbered-in racing line, plus a few seams and patch repairs. Each tarmac point is told how far it is across from the driven line,
// how hard the track is being worked there, and how far round the lap it is; the shader draws the rest. No textures.
import * as THREE from 'three';

export function rubberIn(material,bare){
  const f=material.onBeforeCompile;
  material.onBeforeCompile=s=>{f.call(material,s);
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 rl;varying vec3 vrl;').replace('#include <begin_vertex>','#include <begin_vertex>\nvrl=rl;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vrl;');if(!bare)s.fragmentShader=s.fragmentShader.replace('float f1=',`{float rw=.45+.55*vrl.y,rd=abs(vrl.x+(f3-.5)*.4),fw=fwidth(rd)+.03,on=step(.01,vrl.y);
float band=(1.-smoothstep(rw-fw,rw+fw,rd))*on,core=(1.-smoothstep(rw*.45-fw,rw*.45+fw,rd))*on;
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.060,.056,.078),(band*.17+core*.15)*vrl.y);
float z=vrl.z,fz=fwidth(z),ok=on*step(fz,1.5),seam=0.;
seam+=1.-smoothstep(.03,.03+fz,abs(z-97.));seam+=1.-smoothstep(.03,.03+fz,abs(z-318.));seam+=1.-smoothstep(.03,.03+fz,abs(z-551.));seam+=1.-smoothstep(.03,.03+fz,abs(z-702.));
float mend=step(140.,z)*step(z,146.)*step(.3,vrl.x)*step(vrl.x,2.1)+step(430.,z)*step(z,433.5)*step(-2.4,vrl.x)*step(vrl.x,-.5)+step(628.,z)*step(z,637.)*step(.9,vrl.x)*step(vrl.x,1.8);
diffuseColor.rgb*=1.-(.45*min(seam,1.)*(1.-smoothstep(25.,60.,vViewPosition.z))+.11*mend)*ok;}
float f1=`)};
}

// give the meshes painted with those materials their numbers
export function lineData(meshes,T,D){
  const n=D.n,[dl,dv]=D.dry||[D.line,D.lineV],raw=[...Array(n)].map((_,i)=>{const turn=Math.abs(Math.atan2(Math.sin(T.heading(i+6)-T.heading(i-6+n)),Math.cos(T.heading(i+6)-T.heading(i-6+n))));return Math.max(Math.min(1,turn/.4),dv[i]-dv[(i+9)%n]>.35?1:0)}),
    work=raw.map((_,i)=>{let a=0;for(let k=-10;k<=10;k++)a+=raw[(i+k+n)%n];return .38+.62*a/21}),v=new THREE.Vector3();
  for(const m of meshes){const P=m.geometry.attributes.position,a=new Float32Array(P.count*3);let hint;m.updateMatrixWorld(true);
    for(let j=0;j<P.count;j++){v.fromBufferAttribute(P,j).applyMatrix4(m.matrixWorld);let h=T.find(v.x,-v.z,hint);if(Math.abs(h.off)>7)h=T.find(v.x,-v.z);
      const i=((Math.round(h.i)%n)+n)%n,on=h.off>-D.r[i]-1.2&&h.off<D.l[i]+1.2;hint=i;a[j*3]=h.off-T.at(dl,h.i);a[j*3+1]=on?work[i]:0;a[j*3+2]=(((h.i%n)+n)%n)*T.ds}
    m.geometry.setAttribute('rl',new THREE.BufferAttribute(a,3))}
}
