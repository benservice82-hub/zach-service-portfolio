// light rain at Clay: drops in the air as short bright threads, and the water his own front wheels throw up. Both are drawn into the finished frame before the lens gets it, so they bend and blur with everything else.
// Nothing sits on the glass.
import * as THREE from 'three';
const V3=THREE.Vector3,BL={side:THREE.DoubleSide,transparent:true,depthWrite:false,depthTest:false,blending:THREE.CustomBlending,blendSrc:THREE.SrcAlphaFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor};
const FR=`precision highp float;varying vec3 q;varying float a,vd;uniform sampler2D dp;uniform vec2 rs;uniform vec3 ink;void main(){float e=(1.-q.x*q.x)*smoothstep(1.,.55,abs(q.y));if(e<=0.)discard;float d=texture2D(dp,gl_FragCoord.xy/rs).a*64.;if(d<vd)discard;gl_FragColor=vec4(ink,a*e);}`;
// a quad drawn from A to B, w wide, never thinner than a dot: what it loses in width it loses in strength
const LINE=`vec4 thread(vec3 A,vec3 B,float w,out float k){vec4 a=projectionMatrix*viewMatrix*vec4(A,1.),b=projectionMatrix*viewMatrix*vec4(B,1.);k=0.;if(a.w<.12||b.w<.12)return vec4(2.,2.,2.,1.);vec2 u=unbend(a.xy/a.w*tn)/as,v=unbend(b.xy/b.w*tn)/as,asp=vec2(rs.x/rs.y,1.),t=(v-u)*asp;float l=length(t);t=l>1e-5?t/l:vec2(0.,1.);vec2 n=vec2(-t.y,t.x);float pw=w*projectionMatrix[1][1]/a.w,mn=1.3/rs.y,W=max(pw,mn);k=pw/W;vec2 c=mix(u,v,position.y+.5)+(n*position.x*W+t*sign(position.y)*W*.6)/asp;k*=clamp(W*6./(l+W),.40,1.);return vec4(c,0.,1.);}`;
// the finished frame is already bent by the lens, so every thread is bent the same way (LN and LENSG are the lens's own, helmet.js)
export function rain({nz,low,gz,me,K,LN,LENSG,heavy=1}){
  const S=new THREE.Scene(),cap=low?800:2000,quad=()=>{const g=new THREE.InstancedBufferGeometry(),p=new THREE.PlaneGeometry(1,1);g.index=p.index;g.setAttribute('position',p.attributes.position);return g},u=v=>({value:v}),dp=u(null),rs=u(new THREE.Vector2(1,1)),ink=u(new V3(.66,.68,.71));
  // ---- in the air
  const BX=new V3(8,5,8),off=new V3(),fall=new V3(1.1,-6.4,.7),vc=u(new V3()),cp=u(new V3()),of=u(off),g=quad(),sd=new Float32Array(cap*4);let r=7;const rn=()=>(r=(r*16807)%2147483647)/2147483647;for(let i=0;i<sd.length;i++)sd[i]=rn();g.setAttribute('sd',new THREE.InstancedBufferAttribute(sd,4));g.instanceCount=cap;
  const air=new THREE.Mesh(g,new THREE.ShaderMaterial({...BL,vertexShader:`attribute vec4 sd;uniform vec3 cp,of,vc,bx;uniform vec2 rs;uniform float sh;varying vec3 q;varying float a,vd;${LENSG}${LINE}
void main(){q=vec3(position.xy*2.,0.);vec3 c=cp,p=c+(fract(sd.xyz+(of-c)/bx)-.5)*bx,v=vc*(.8+.4*sd.w);float k,d=length(p-c);gl_Position=thread(p,p+v*sh,mix(.0010,.0022,sd.w*sd.w),k);vd=max(d-.3,0.);a=min(k*1.25,1.)*.55*smoothstep(.22,.55,d)*(1.-smoothstep(2.6,4.,d));}`,fragmentShader:FR,uniforms:{...LN,cp,of,vc,bx:u(BX),rs,sh:u(.004),dp,ink}}));air.frustumCulled=false;S.add(air);
  // ---- off the front wheels
  const M=low?320:800,pt=new Float32Array(M*6),gg=quad(),A=new THREE.InstancedBufferAttribute(pt,3),ib=new THREE.InstancedInterleavedBuffer(pt,6);ib.setUsage(THREE.DynamicDrawUsage);gg.setAttribute('pa',new THREE.InterleavedBufferAttribute(ib,3,0));gg.setAttribute('pb',new THREE.InterleavedBufferAttribute(ib,3,3));const sz=new Float32Array(M*2);const sa=new THREE.InstancedBufferAttribute(sz,2);sa.setUsage(THREE.DynamicDrawUsage);gg.setAttribute('sz',sa);gg.instanceCount=0;
  const spr=new THREE.Mesh(gg,new THREE.ShaderMaterial({...BL,vertexShader:`attribute vec3 pa,pb;attribute vec2 sz;uniform vec3 cp;uniform vec2 rs;varying vec3 q;varying float a,vd;${LENSG}${LINE}
void main(){q=vec3(position.xy*2.,0.);float k,d=length(pa-cp);gl_Position=thread(pa,pb,sz.x,k);vd=max(d-.12,0.);a=min(k*2.6,1.)*sz.y*smoothstep(.12,.35,d);}`,fragmentShader:FR,uniforms:{...LN,cp,rs,dp,ink}}));spr.frustumCulled=false;S.add(spr);
  const P=[],due={'-1':0,'1':0};
  // how deep the water is at a spot: the same sum the road's own shader does (outdoor.js, WETG), so a puddle you can see is a puddle you hit
  let px=null,pw=0,ph=0;try{const im=nz.image,c=document.createElement('canvas');pw=c.width=im.width;ph=c.height=im.height;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0);px=x.getImageData(0,0,pw,ph).data}catch(e){}
  const tx=(x,y,k)=>{if(!px)return .5;let a=((x%1)+1)%1*pw,b=((y%1)+1)%1*ph;if(nz.flipY)b=ph-1-b;return px[((Math.max(0,Math.min(ph-1,b|0))*pw)+(a|0)%pw)*4+k]/255};
  const water=(x,z)=>tx(x*.037+.2,z*.037+.2,2)*.50+tx(x*.013+.6,z*.013+.6,1)*.32+tx(x*.11+.45,z*.11+.45,2)*.18;
  const w=new V3(),f=new V3(),s=new V3();
  const api={scene:S,water,wet:0,level:.535,
    // cam: where the lens is; dt; the frame before, for what stands in front; the size it is drawn at
    step(cam,dt,depth,W,H,run){dp.value=depth;rs.value.set(W,H);cp.value.setFromMatrixPosition(cam.matrixWorld);off.addScaledVector(fall,dt);for(const k of['x','y','z'])off[k]%=BX[k]*64;
      const h=me.rotation.y,vx=K.vx,vy=K.vy,sp=Math.hypot(vx,vy);w.set(run?vx:0,0,run?-vy:0);vc.value.copy(fall).sub(w);
      f.set(Math.cos(h),0,-Math.sin(h));s.set(Math.sin(h),0,Math.cos(h));   // ahead, and his right
      const m=me.position;let best=0;
      if(run&&sp>3){for(const sd_ of[-1,1]){const X=m.x+f.x*.70+s.x*.47*sd_,Z=m.z+f.z*.70+s.z*.47*sd_,l=water(X,Z),dep=Math.max(0,Math.min(1,(l-api.level+.03)/.05));best=Math.max(best,dep);const q=Math.min(1.4,sp/16);due[sd_]+=dt*heavy*(low?380:900)*q*q*(.45+1.8*dep);let y=m.y;
          while(due[sd_]>1&&P.length<M){due[sd_]--;const e=Math.random(),o=.4+1.5*e*e,up=(.5+1.9*Math.random())*q*(1+.6*dep);const g=Math.random(),lift=.03+.17*g*g,go=.80+.34*Math.random();P.push({x:X+f.x*(.02+.10*(1-g)),y:y+lift,z:Z+f.z*(.02+.10*(1-g)),vx:w.x*go+s.x*sd_*o*(1+dep),vy:up,vz:w.z*go+s.z*sd_*o*(1+dep),t:0,L:.18+.30*Math.random(),r:.0009+.0032*Math.random()**3,a:.35+.55*Math.random()})}due[sd_]=Math.min(due[sd_],2)}}
      api.wet=best;let n=0;const sh=Math.min(dt,.004);for(let i=P.length-1;i>=0;i--){const p=P[i];p.t+=dt;if(p.t>p.L){P[i]=P[P.length-1];P.pop();continue}const k=Math.exp(-dt*1.6);p.vx*=k;p.vz*=k;p.vy=p.vy*k-9.8*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt}
      for(const p of P){const o=n*6;pt[o]=p.x;pt[o+1]=p.y;pt[o+2]=p.z;pt[o+3]=p.x+(p.vx-w.x)*sh;pt[o+4]=p.y+p.vy*sh;pt[o+5]=p.z+(p.vz-w.z)*sh;sz[n*2]=p.r;sz[n*2+1]=p.a*Math.min(1,(1-p.t/p.L)*3);n++}
      gg.instanceCount=n;spr.visible=n>0;if(n){ib.needsUpdate=true;sa.needsUpdate=true}}};
  return api}
