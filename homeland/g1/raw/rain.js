// how deep the water stands at a spot on the map (x,z), 0 to 1, for whoever else wants to throw some up; 0 until there is rain
export let depthAt=()=>0;
// light rain at Clay: drops in the air as short bright threads, and the water his own front wheels throw up. Both are drawn into the finished frame before the lens gets it, so they bend and blur with everything else.
// Nothing sits on the glass.
import * as THREE from 'three';
// the fan off the front wheels, as Ben wants it: "keep it as it is, but make the opacity like 15-20%, so it's less blatant"
const FAN='.18';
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
void main(){q=vec3(position.xy*2.,0.);vec3 c=cp,p=c+(fract(sd.xyz+(of-c)/bx)-.5)*bx,v=vc*(.8+.4*sd.w);float k,d=length(p-c);gl_Position=thread(p,p+v*sh,mix(.0010,.0022,sd.w*sd.w),k);vd=max(d-.3,0.);a=min(k*1.25,1.)*.40*smoothstep(.22,.55,d)*(1.-smoothstep(2.6,4.,d));}`,fragmentShader:FR,uniforms:{...LN,cp,of,vc,bx:u(BX),rs,sh:u(.004),dp,ink}}));air.frustumCulled=false;S.add(air);
  // ---- off the front wheels: two layers. A few big soft puffs of mist with a grain of tiny drops in them, and over that the drops themselves.
  // The same two throw up grass water: brownish green, twice as much, with mud and bits of grass in it
  const M=low?1100:2400,pt=new Float32Array(M*6),gg=quad(),ib=new THREE.InstancedInterleavedBuffer(pt,6);ib.setUsage(THREE.DynamicDrawUsage);gg.setAttribute('pa',new THREE.InterleavedBufferAttribute(ib,3,0));gg.setAttribute('pb',new THREE.InterleavedBufferAttribute(ib,3,3));
  const dyn=(n,k)=>{const a=new THREE.InstancedBufferAttribute(new Float32Array(n*k),k);a.setUsage(THREE.DynamicDrawUsage);return a},sa=dyn(M,3),sz=sa.array;gg.setAttribute('sz',sa);gg.instanceCount=0;
  // what stands in front hides it; his own kart is written with its distance negative (cockpit.js), so only the size of it counts and the fan can cross it
  const spr=new THREE.Mesh(gg,new THREE.ShaderMaterial({...BL,vertexShader:`attribute vec3 pa,pb,sz;uniform vec3 cp,ink;uniform vec2 rs;varying vec3 q,cl;varying float a,vd;${LENSG}${LINE}
void main(){q=vec3(position.xy*2.,0.);float k,d=length(pa-cp);gl_Position=thread(pa,pb,sz.x,k);vd=max(d-.08,0.);a=min(k*2.6,1.)*sz.y*smoothstep(.12,.35,d)*(sz.z<.5?${FAN}:.55);cl=sz.z<.5?ink:sz.z<1.5?vec3(.43,.44,.29):sz.z<2.5?vec3(.070,.052,.028):vec3(.095,.165,.030);}`,
    fragmentShader:`precision highp float;varying vec3 q,cl;varying float a,vd;uniform sampler2D dp;uniform vec2 rs;void main(){float e=(1.-q.x*q.x)*smoothstep(1.,.35,abs(q.y));if(e<=0.)discard;float d=abs(texture2D(dp,gl_FragCoord.xy/rs).a)*64.;if(d<vd)discard;gl_FragColor=vec4(cl,a*e);}`,uniforms:{...LN,cp,rs,dp,ink:u(new V3(.70,.72,.75))}}));spr.frustumCulled=false;spr.renderOrder=2;S.add(spr);
  const HM=low?36:64,hg=quad(),ha=dyn(HM,3),hb=dyn(HM,4),hc=dyn(HM,3),hp=ha.array,hq=hb.array,hv=hc.array;hg.setAttribute('pa',ha);hg.setAttribute('pv',hc);hg.setAttribute('pm',hb);hg.instanceCount=0;
  const haze=new THREE.Mesh(hg,new THREE.ShaderMaterial({...BL,vertexShader:`attribute vec3 pa,pv;attribute vec4 pm;uniform vec3 cp;uniform vec2 rs;varying vec3 q,cl;varying float a,vd;${LENSG}
void main(){q=vec3(position.xy*2.,fract(pm.z));vec4 c=projectionMatrix*viewMatrix*vec4(pa,1.);float d=length(pa-cp);a=0.;vd=0.;cl=vec3(0.);if(c.w<.15){gl_Position=vec4(2.,2.,2.,1.);return;}
vec2 v=unbend(c.xy/c.w*tn)/as;float R=min(pm.x*projectionMatrix[1][1]/c.w,.42);
vec4 c2=projectionMatrix*viewMatrix*vec4(pa+pv*.05,1.);vec2 asp=vec2(rs.x/rs.y,1.),t=(unbend(c2.xy/max(c2.w,.15)*tn)/as-v)*asp;float l=length(t);t=l>1e-4?t/l:vec2(0.,1.);float st=1.+min(1.1,l*6.);
gl_Position=vec4(v+(vec2(-t.y,t.x)*position.x*2.*R+t*position.y*2.*R*st)/asp,0.,1.);vd=max(d-pm.x*.4,0.);a=pm.y*smoothstep(.20,.60,d)*(pm.z<1.?${FAN}:.55);cl=pm.z<1.?vec3(.505,.525,.565):vec3(.34,.345,.22);}`,
    fragmentShader:`precision highp float;varying vec3 q,cl;varying float a,vd;uniform sampler2D dp,nz;uniform vec2 rs;void main(){vec2 p=q.xy;float r=dot(p,p);if(r>=1.)discard;
float n=texture2D(nz,p*vec2(.34,.11)+q.z*7.31).b,g=texture2D(nz,p*vec2(1.1,.42)+q.z*3.17).g,f=(1.-r)*(1.-r)*(1.-r*.5);f*=smoothstep(.34,.68,n)*1.3+.35;f*=1.+(g-.5)*.9;
float d=abs(texture2D(dp,gl_FragCoord.xy/rs).a)*64.,al=min(a*f,.75)*smoothstep(-.25,.20,d-vd);if(al<.004)discard;gl_FragColor=vec4(cl*(1.+.08*(g-.5)),al);}`,uniforms:{...LN,cp,rs,dp,nz:u(nz)}}));haze.frustumCulled=false;haze.renderOrder=1;S.add(haze);
  const P=[],H=[],wh=[{sd:-1,i:0,due:0,hd:0,go:0,was:0,surge:0},{sd:1,i:1,due:0,hd:0,go:7.3,was:0,surge:0}];
  // a smooth wander from 0 to 1, run off the metres rolled: the water comes off a tyre in gouts, not as a steady jet
  const vn=x=>{const h=n=>{const s=Math.sin(n*127.1)*43758.5453;return s-Math.floor(s)},i=Math.floor(x),f=x-i,t=f*f*(3-2*f);return h(i)*(1-t)+h(i+1)*t};
  // how deep the water is at a spot: the same sum the road's own shader does (outdoor.js, WETG), so a puddle you can see is a puddle you hit
  let px=null,pw=0,ph=0;try{const im=nz.image,c=document.createElement('canvas');pw=c.width=im.width;ph=c.height=im.height;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0);px=x.getImageData(0,0,pw,ph).data}catch(e){}
  const tx=(x,y,k)=>{if(!px)return .5;let a=((x%1)+1)%1*pw,b=((y%1)+1)%1*ph;if(nz.flipY)b=ph-1-b;return px[((Math.max(0,Math.min(ph-1,b|0))*pw)+(a|0)%pw)*4+k]/255};
  const water=(x,z)=>tx(x*.037+.2,z*.037+.2,2)*.50+tx(x*.013+.6,z*.013+.6,1)*.32+tx(x*.11+.45,z*.11+.45,2)*.18;
  const w=new V3(),f=new V3(),s=new V3();
  depthAt=(x,z)=>Math.max(0,Math.min(1,(water(x,z)-api.level+.03)/.05));
  const api={scene:S,water,wet:0,grass:0,level:.612,
    // cam: where the lens is; dt; the frame before, for what stands in front; the size it is drawn at
    step(cam,dt,depth,W,H_,run){dp.value=depth;rs.value.set(W,H_);cp.value.setFromMatrixPosition(cam.matrixWorld);off.addScaledVector(fall,dt);for(const k of['x','y','z'])off[k]%=BX[k]*64;
      const h=me.rotation.y,vx=K.vx,vy=K.vy,sp=Math.hypot(vx,vy);w.set(run?vx*Math.cos(h)-vy*Math.sin(h):0,0,run?-(vx*Math.sin(h)+vy*Math.cos(h)):0);vc.value.copy(fall).sub(w);
      f.set(Math.cos(h),0,-Math.sin(h));s.set(Math.sin(h),0,Math.cos(h));   // ahead, and his right
      const m=me.position,q=Math.min(1.3,sp/15),on=i=>K.surf?.[i]==='grass'?1:0;let best=0;
      const grass=run?(on(0)*.35+on(1)*.35+on(2)*.15+on(3)*.15)*Math.max(0,Math.min(1,(sp-2)/7)):0;api.grass+=(grass-api.grass)*(1-Math.exp(-dt*(grass>api.grass?14:5)));
      // age what is already there
      {const k=Math.exp(-dt*1.2);for(let i=P.length-1;i>=0;i--){const p=P[i];p.t+=dt;if(p.t>p.L){P[i]=P[P.length-1];P.pop();continue}p.vx*=k;p.vz*=k;p.vy=p.vy*k-9.8*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt}
        const k2=Math.exp(-dt*2.2);for(let i=H.length-1;i>=0;i--){const p=H[i];p.t+=dt;if(p.t>p.L){H[i]=H[H.length-1];H.pop();continue}p.vx*=k2;p.vz*=k2;p.vy=p.vy*k2-2.2*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt}}
      if(run&&sp>2.5&&dt>0)for(const o of wh){const sd_=o.sd,X=m.x+f.x*.62+s.x*.47*sd_,Z=m.z+f.z*.62+s.z*.47*sd_,G=on(o.i),l=water(X,Z),dep=G?0:Math.max(0,Math.min(1,(l-api.level+.03)/.05));best=Math.max(best,dep);
        o.go+=sp*dt;o.surge=Math.max(o.surge*Math.exp(-dt*5),Math.min(1,(dep-o.was)*5));o.was=dep;const gout=.30+1.5*Math.pow(vn(o.go*.75),1.6)+.5*vn(o.go*2.9+31)+1.2*o.surge;
        // how much water there is: a soaked road gives a little, standing water a lot, grass twice that
        const amt=G?2.6:.38+1.7*dep+.8*o.surge,fast=q*q;
        // drops. Each is given a moment of its own within the frame, so that 30 frames a second looks like 60
        o.due+=dt*heavy*(low?420:850)*fast*amt*gout;while(o.due>1&&P.length<M){o.due--;const age=Math.random()*dt,e=Math.random(),inout=Math.random()<.5?-1:1,o_=(.15+1.7*e*e)*inout*q,fw=Math.random(),up=(.8+2.9*Math.random()*Math.random()+.6*Math.random())*q*(1+.35*dep),th=fw*fw*3.2*q,side=inout*(.055+.035*Math.random()),z0=.03+.16*Math.random();
          const bit=G&&Math.random()<.22?(Math.random()<.6?2:3):0,vX=w.x+f.x*th+s.x*o_,vZ=w.z+f.z*th+s.z*o_;
          P.push({x:X+s.x*side+f.x*(.03+.08*Math.random())+(vX-w.x)*age,y:m.y+z0+up*age,z:Z+s.z*side+f.z*(.03+.08*Math.random())+(vZ-w.z)*age,vx:vX,vy:up,vz:vZ,t:age,L:bit?.35+.30*Math.random():.14+.34*Math.random(),
            r:bit===2?.006+.015*Math.random()**2:bit===3?.0025+.003*Math.random():.0009+.0030*Math.random()**3,a:bit?.85+.15*Math.random():(G?.55:.24)+.52*Math.random(),k:bit||(G?1:0)})}o.due=Math.min(o.due,2);
        // and the mist under them
        o.hd+=dt*heavy*(low?20:34)*(G?1.6:1)*Math.min(1,fast*1.4)*(.55+.45*Math.min(1.5,gout));while(o.hd>1&&H.length<HM){o.hd--;const age=Math.random()*dt,inout=Math.random()<.5?-1:1,o_=(.05+.55*Math.random())*inout*q,up=(.5+1.7*Math.random())*q*(1+.5*dep),th=(.2+2.2*Math.random())*q;
          const vX=w.x+f.x*th+s.x*o_,vZ=w.z+f.z*th+s.z*o_;H.push({x:X+s.x*inout*.07+f.x*.08+(vX-w.x)*age,y:m.y+.08+.08*Math.random()+up*age,z:Z+s.z*inout*.07+f.z*.08+(vZ-w.z)*age,vx:vX,vy:up,vz:vZ,t:age,L:.24+.30*Math.random(),
            r:.05+.04*Math.random(),gr:(G?.62:.26+.36*dep)*(.6+.8*Math.random()),a:Math.min(.45,(G?.56:.052+.14*dep+.09*o.surge)*Math.min(1,fast*1.3)*(.6+.5*gout)),sd:Math.random()*.99+(G?1:0)})}o.hd=Math.min(o.hd,2)}
      api.wet=best;let n=0;const sh=.0085;for(const p of P){const o=n*6;pt[o]=p.x;pt[o+1]=p.y;pt[o+2]=p.z;pt[o+3]=p.x+(p.vx-w.x)*sh;pt[o+4]=p.y+p.vy*sh;pt[o+5]=p.z+(p.vz-w.z)*sh;sz[n*3]=p.r;sz[n*3+1]=p.a*Math.min(1,(1-p.t/p.L)*3);sz[n*3+2]=p.k;n++}
      gg.instanceCount=n;spr.visible=n>0;if(n){ib.needsUpdate=true;sa.needsUpdate=true}
      let j=0;for(const p of H){const u_=p.t/p.L;hp[j*3]=p.x;hp[j*3+1]=p.y;hp[j*3+2]=p.z;hq[j*4]=p.r+p.gr*p.t;hq[j*4+1]=p.a*Math.min(1,u_*5)*(1-u_);hq[j*4+2]=p.sd;hv[j*3]=p.vx-w.x;hv[j*3+1]=p.vy+.6;hv[j*3+2]=p.vz-w.z;j++}
      hg.instanceCount=j;haze.visible=j>0;if(j){ha.needsUpdate=true;hb.needsUpdate=true;hc.needsUpdate=true}}};
  return api}
