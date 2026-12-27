// the real light of a circuit, worked out once by tracing it (KARTEL Studio, app/render/bake.py; t/gipack.py makes these files). Two things come of it:
// ground: for every spot of road and grass near the track, how much of the sky gets to it past the barriers, tyres, trees and buildings, and what bounces back off them, in colour. After dark, the same for the floodlights
// probes: the same at points in the air two metres apart, from six sides, for whatever stands or drives there
// The game's own sky and lamps are multiplied by these, so one bake does for every kind of weather
import * as THREE from 'three';
const D='raw/gi/',gun=async u=>{const r=await fetch(u);if(!r.ok)throw 0;return new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())};
export const HAS=['cp','sc'];
export async function gi(id,low,night){if(!HAS.includes(id)||/[?&]nogi\b/.test(location.search))return null;
  try{const TL=new THREE.TextureLoader(),tex=n=>new Promise((ok,no)=>TL.load(D+n,t=>{t.flipY=false;t.colorSpace=THREE.NoColorSpace;t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;t.anisotropy=low?2:8;ok(t)},undefined,no)),s=low?'_s':'';
    const J=await fetch(D+id+'.json').then(r=>r.json()),[g,l,b]=await Promise.all([tex(`${id}_g${s}.webp`),night?tex(`${id}_l${s}.webp`):null,gun(D+id+'.bin')]),[nx,ny,nz]=J.n,m=nx*ny*nz*4,v=i=>{const t=new THREE.Data3DTexture(b.subarray(i*m,i*m+m),nx,ny,nz);t.format=THREE.RGBAFormat;t.minFilter=t.magFilter=THREE.LinearFilter;t.wrapS=t.wrapT=t.wrapR=THREE.ClampToEdgeWrapping;t.unpackAlignment=1;t.needsUpdate=true;return t},u=q=>({value:q}),[x0,z0,x1,z1]=J.box;
    return{uniforms:{gig:u(g),...(night?{gil:u(l)}:{}),gib:u(new THREE.Vector4(x0,z0,1/(x1-x0),1/(z1-z0))),gp0:u(v(0)),gp1:u(v(1)),gpo:u(new THREE.Vector3(...J.o)),gps:u(new THREE.Vector3(...J.n.map((q,i)=>1/(q*J.d[i]))))},
      glsl:s=>{let t=s;
        if(night){if(!t.includes(',u)+lamps(P,n);}'))throw Error('gi: night');t=t.replace(',u)+lamps(P,n);}',',u)*gS+lamps(P,n)*gL;}')}else{const k=t.lastIndexOf('vec3 irr(vec3 P,vec3 n){');if(k<0)throw Error('gi: day');t=t.slice(0,k)+'vec3 irr_('+t.slice(k+9);const e=t.indexOf('\n',k);t=t.slice(0,e)+'\nvec3 irr(vec3 P,vec3 n){return irr_(P,n)*gS;}'+t.slice(e)}
        return`precision highp sampler3D;
#define GI 1
vec3 gS=vec3(1.),gL=vec3(1.);uniform sampler2D gig;uniform vec4 gib;uniform sampler3D gp0,gp1;uniform vec3 gpo,gps;
${night?'uniform sampler2D gil;':''}
void giG(vec2 p){vec2 u=(p-gib.xy)*gib.zw,e=smoothstep(vec2(0.),vec2(.01),u)*smoothstep(vec2(1.),vec2(.99),u);float k=e.x*e.y;vec3 t=texture2D(gig,u).rgb;gS=mix(vec3(1.),t*t*1.25,k);${night?'t=texture2D(gil,u).rgb;gL=mix(vec3(1.),t*t*1.6,k);':''}}
void giP(vec3 P,vec3 n){vec3 u=(P-gpo)*gps,e=smoothstep(vec3(0.),vec3(.02),u)*smoothstep(vec3(1.),vec3(.98),u);float k=e.x*e.z*step(u.y,1.);if(k<=0.){gS=gL=vec3(1.);return;}vec4 a=texture(gp0,u),b=texture(gp1,u);vec3 w=n*n;gS=vec3(mix(1.,((n.x>0.?a.x:a.y)*w.x+(n.z>0.?a.z:a.w)*w.z+(n.y>0.?b.x:b.y)*w.y)*1.25,k));gL=vec3(mix(1.,b.z*1.6,k));}
`+t}}}catch(e){console.warn('no baked light',e);return null}}
