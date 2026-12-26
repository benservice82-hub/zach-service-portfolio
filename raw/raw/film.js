// Helmet cam (beta): TeamSport Bournemouth as a small camera on a kart driver's helmet would film it.
// Only loaded when that view is chosen. It takes over the materials, the light, the camera and the picture; the driving and the timing are not touched.
import * as THREE from 'three';
import {LOOKS} from './rig.js';
const D='helmet/',V3=THREE.Vector3,clamp=(x,a,b)=>x<a?a:x>b?b:x,lerp=(a,b,k)=>a+(b-a)*k;
// every effect has a dial. Press G (or tap with three fingers) to see them
export const DIAL={view:['Lens width',1,0,1.3],lens:['Barrel distortion',1,0,1.5],blur:['Motion blur',1,0,3],fringe:['Colour fringing',1,0,5],glare:['Lamp glare',1,0,4],smudge:['Smudges',1,0,5],auto:['Slow exposure',1,0,1],noise:['Shadow noise',1,0,5],wobble:['Rolling shutter',1,0,5],punch:['Contrast',1,0,2.5],sharp:['Sharpening',1,0,4],crush:['Compression',1,0,5],shake:['Vibration',1,0,3],neck:['Neck movement',1,0,2.5],polish:['Floor polish',1,0,2],ev:['Exposure',0,-2,2]};
const dec=(s,T)=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return T?new T(u.buffer):u};
const gun=async(s,T)=>new T(await new Response(new Blob([dec(s)]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());

// ---------- what a small action camera does to a picture, in the order it does it
export const FSV='varying vec2 q;void main(){q=uv;gl_Position=vec4(position.xy,0.,1.);}';
// 1. the shutter: everything but the kart smears by how far it moved while the shutter was open
const BLURF=`precision highp float;varying vec2 q;uniform sampler2D t;uniform vec2 px;uniform mat4 iv,pv;uniform vec3 cp;uniform float amt;
void main(){vec4 c=texture2D(t,q);if(!(c.r+c.g+c.b<4000.))c.rgb=vec3(.02);if(amt<.01||c.a<0.||min(min(texture2D(t,q+vec2(px.x,0.)).a,texture2D(t,q-vec2(px.x,0.)).a),min(texture2D(t,q+vec2(0.,px.y)).a,texture2D(t,q-vec2(0.,px.y)).a))<0.){gl_FragColor=c;return;}vec4 w=iv*vec4(q*2.-1.,1.,1.);vec3 r=normalize(w.xyz/w.w-cp);vec4 p=pv*vec4(cp+r*c.a*64.,1.);vec2 v=(q-(p.xy/p.w*.5+.5))*amt;float l=length(v);if(l>.09)v*=.09/l;if(l<.0007){gl_FragColor=c;return;}
float j=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5;vec3 s=vec3(0.);float n=0.;const int N=BT;for(int i=0;i<N;i++){vec4 e=texture2D(t,q+v*((float(i)+.5+j)/float(N)-.5));float k=e.a<0.?0.:1.;if(!(e.r+e.g+e.b<4000.)){e.rgb=vec3(0.);k=0.;}s+=min(e.rgb,vec3(120.))*k;n+=k;}gl_FragColor=vec4(n>0.?s/n:c.rgb,c.a);}`;
// 2. light spilling about inside the lens
const DOWNF=`precision highp float;varying vec2 q;uniform sampler2D t;uniform vec2 px;uniform float thr;vec3 g(vec2 o){vec3 c=texture2D(t,q+o*px).rgb;if(!(c.r+c.g+c.b<4000.))c=vec3(0.);c=clamp(c,vec3(0.),vec3(220.));if(thr>0.){float m=max(c.r,max(c.g,c.b));c*=max(0.,m-thr)/max(m,1e-4);}return c;}vec4 k(vec2 o,float w){vec3 c=g(o);w*=thr>0.?1./(1.+max(c.r,max(c.g,c.b))*.08):1.;return vec4(c*w,w);}void main(){if(thr>0.){vec4 s=k(vec2(0.),.25)+k(vec2(-1.,-1.),.125)+k(vec2(1.,-1.),.125)+k(vec2(-1.,1.),.125)+k(vec2(1.,1.),.125)+k(vec2(-2.,0.),.0625)+k(vec2(2.,0.),.0625)+k(vec2(0.,-2.),.0625)+k(vec2(0.,2.),.0625);gl_FragColor=vec4(s.rgb/s.w,1.);return;}gl_FragColor=vec4(g(vec2(0.))*.25+(g(vec2(-1.,-1.))+g(vec2(1.,-1.))+g(vec2(-1.,1.))+g(vec2(1.,1.)))*.125+(g(vec2(-2.,0.))+g(vec2(2.,0.))+g(vec2(0.,-2.))+g(vec2(0.,2.)))*.0625,1.);}`;
const UPF=`precision highp float;varying vec2 q;uniform sampler2D t,t2;uniform vec2 px;uniform float k;void main(){vec3 s=texture2D(t,q).rgb*.25;for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.);s+=texture2D(t,q+o*px).rgb*.125+texture2D(t,q+(i<2?vec2(o.y*1.4,0.):vec2(0.,o.y*1.4))*px).rgb*.0625;}gl_FragColor=vec4(texture2D(t2,q).rgb*(1.-k)+s*k,1.);}`;
const LUMF=`precision highp float;varying vec2 q;uniform sampler2D t;void main(){vec3 c=texture2D(t,q).rgb;float l=dot(clamp(c,vec3(0.),vec3(6.)),vec3(.2126,.7152,.0722));if(!(l>=0.))l=0.;vec2 d=(q-vec2(.5,.45))*vec2(1.5,1.7);gl_FragColor=vec4(log2(l+.0006)*exp(-dot(d,d)*1.4),exp(-dot(d,d)*1.4),0.,1.);}`;
const ADAPTF=`precision highp float;uniform sampler2D t,t2;uniform float k;void main(){vec2 l=textureLod(t,vec2(.5),6.).rg;float a=l.x/max(l.y,1e-4),b=texture2D(t2,vec2(.5)).r;if(!(a>-14.&&a<8.))a=-3.;if(!(b>-14.&&b<8.))b=a;gl_FragColor=vec4(mix(b,a,k),0.,0.,1.);}`;
// 3. lens, then sensor
const LENSF=`precision highp float;varying vec2 q;uniform sampler2D t,gl,ex,nz,sm;uniform vec2 res,tn;uniform float th,uBar,uFr,uGl,uSm,uAuto,uNo,uPu,ev,tm,uKey,uSat,uLf;uniform vec4 wob[3];
float h1(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
vec2 bend(vec2 p,float k){float r=length(p),a=th*r*k,f=mix(tan(th)*r*k,tan(min(a,1.45)),uBar);return r<1e-4?p:p/r*f;}
vec3 at(vec2 s){return texture2D(t,s).rgb;}
void main(){vec2 as=vec2(res.x/res.y,1.);as/=length(as);vec2 p=(q*2.-1.)*as;
 // read out a line at a time, so a shake bends the picture
 float row=(.5-q.y)*.014;vec2 w=vec2(0.);for(int i=0;i<3;i++)w+=wob[i].xy*(sin(wob[i].z*(tm+row)+wob[i].w)-sin(wob[i].z*tm+wob[i].w));p+=w;
 float r=length(p);vec2 s0=bend(p,1.)/tn*.5+.5;float f=uFr*.0016*r*r;vec3 c;c.g=at(s0).g;c.r=at(bend(p,1.+f)/tn*.5+.5).r;c.b=at(bend(p,1.-f*1.2)/tn*.5+.5).b;
 vec3 g=texture2D(gl,s0).rgb;float sd=texture2D(sm,q*vec2(.55,.32)+.21).b*.6+texture2D(sm,q*vec2(1.7,1.1)+.6).b*.4;c=c*(1.-.05*uGl)+g*uGl*(.055+uSm*.20*smoothstep(.50,.72,sd));
 c*=1.-.13*smoothstep(.55,1.05,r);
 float e=exp2(ev)*exp2(-mix(-2.6,clamp(texture2D(ex,vec2(.5)).r,-6.5,1.5),uAuto))*uKey;c*=e;
 // the sensor: grain where it is dark, coloured blotches the camera has half cleaned up, and a hard ceiling
 vec2 gp=floor(gl_FragCoord.xy/max(1.,res.y/900.));float t1=fract(tm*7.13)*91.;float n=h1(gp+t1)+h1(gp*1.7+t1*1.3)-1.;vec3 bl=texture2D(sm,gp/310.+vec2(fract(tm*3.7),fract(tm*5.3))).rgb-.5;vec3 ng=vec3(n)*.6+vec3(bl.g,-(bl.g+bl.b)*.5,bl.b)*1.1;
 float ga=sqrt(clamp(e*.55,.05,9.));c=max(vec3(0.),c+ng*uNo*.0135*ga*sqrt(c*.55+.010)*2.2);
 c=min(c,vec3(3.));c=c*(1.+c*.12)/(1.+c*.52);c=min(c,vec3(1.));
 vec3 d=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(.41667))-.055,step(.0031308,c));
 vec3 pu=d*d*(3.-2.*d);d=mix(d,pu,.33*uPu);float y=dot(d,vec3(.3,.59,.11));d=mix(vec3(y),d,uSat+.05*uPu);d=d*(1.-uLf*vec3(.075,.065,.07))+uLf*vec3(.036,.040,.040);
 gl_FragColor=vec4(d,1.);}`;
// 4. what its processor does before it writes the file
const FILEF=`precision highp float;varying vec2 q;uniform sampler2D t;uniform vec2 res;uniform float uSh,uCr,fast;
void main(){vec2 px=1./res;vec3 c=texture2D(t,q).rgb;float s=max(1.,res.y/1080.);vec3 b=(texture2D(t,q+vec2(px.x,0.)*s*1.3).rgb+texture2D(t,q-vec2(px.x,0.)*s*1.3).rgb+texture2D(t,q+vec2(0.,px.y)*s*1.3).rgb+texture2D(t,q-vec2(0.,px.y)*s*1.3).rgb)*.25;float h=dot(c-b,vec3(.3,.59,.11));
 vec3 lo=textureLod(t,q,2.2).rgb;float B=floor(12.*s);vec2 bq=(floor(gl_FragCoord.xy/B)+.5)*B*px;vec3 bm=textureLod(t,bq,3.6).rgb;float y=dot(lo,vec3(.3,.59,.11)),dk=smoothstep(.34,.06,y),de=length(c-lo);float edge=smoothstep(.10,.22,de);
 float k=clamp((dk*.55+fast*.55)*(1.-edge),0.,1.)*uCr;c+=h*(1.05*uSh)*(1.-.5*k);
 float yc=dot(c,vec3(.3,.59,.11)),yl=mix(y,dot(bm,vec3(.3,.59,.11)),.22);float Y=mix(yc,yl,clamp(k*.55,0.,.9));vec3 ch=mix(c-yc,lo-y,clamp(.45*uCr,0.,1.));gl_FragColor=vec4(clamp(vec3(Y)+ch,0.,1.),1.);}`;
const PLAINF=`precision highp float;varying vec2 q;uniform sampler2D t;uniform float ev;void main(){vec3 c=texture2D(t,q).rgb*exp2(ev);c=c*(1.+c*.03)/(1.+c*.75);vec3 d=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(.41667))-.055,step(.0031308,c));gl_FragColor=vec4(clamp(d,0.,1.),1.);}`;

// ---------- the microphone
export const micFor=snd=>{const cx=snd?.cx;if(!cx||!snd.out||snd.voiced)return null;try{
    const node=(k,o)=>{const n=cx['create'+k]();for(const a in o)n[a]?.value!==undefined?n[a].value=o[a]:n[a]=o[a];return n},flt=(type,frequency,Q=.7,gain=0)=>node('BiquadFilter',{type,frequency,Q,gain});
    const I=node('Gain',{gain:1}),line=[flt('highpass',45),flt('lowshelf',170,.7,8),flt('peaking',360,1.1,1),flt('peaking',820,1.4,-3),flt('lowpass',2000,.6),flt('lowpass',3600,.5)],sat=node('WaveShaper',{}),agc=node('DynamicsCompressor',{threshold:-30,ratio:9,attack:.012,release:.42,knee:10}),O=node('Gain',{gain:.72});
    {const n=1024,c=new Float32Array(n);for(let i=0;i<n;i++){const x=i/(n-1)*2-1;c[i]=Math.tanh(x*1.7)/Math.tanh(1.7)}sat.curve=c}
    let a=I;for(const f of line){a.connect(f);a=f}a.connect(sat);sat.connect(agc);agc.connect(O);O.connect(cx.destination);
    // a little of the hall still finds its way in round the edges
    const air=node('Gain',{gain:.10}),ah=flt('highpass',1500);I.connect(ah);ah.connect(air);air.connect(O);
    for(const s of[snd.out,snd.fx]){s.disconnect();s.connect(I)}
    const nz_=(f,to)=>{const s=cx.createBufferSource(),g=node('Gain',{gain:0});s.buffer=snd.nb;s.loop=true;s.connect(f);f.connect(g);g.connect(to);s.start(0,Math.random()*2);return{f,g}};
    return{cx,I,O,w1:nz_(flt('lowpass',150,.9),sat),w2:nz_(flt('bandpass',420,.6),sat),hiss:nz_(flt('highpass',1800,.4),O),g:[.5,.5],t:[.5,.5],k:0}}catch(e){console.error('mic',e);return{dead:true}}};
export const micSet=(mic,dt,{v,on:on_,kick,calm})=>{const t=mic.cx.currentTime,on=on_?1:0,q=clamp(v/13,0,1.15);
    for(const i of[0,1]){if(Math.random()<(i?.10:.05))mic.t[i]=Math.random();mic.g[i]+=(mic.t[i]-mic.g[i])*(i?.30:.12)}
    mic.w1.g.gain.setTargetAtTime(on*1.7*q*q*(.25+1.1*mic.g[0]*mic.g[0]),t,.035);mic.w1.f.frequency.setTargetAtTime(95+110*q+60*mic.g[1],t,.06);mic.w2.g.gain.setTargetAtTime(on*.16*q*q*(.3+mic.g[1]),t,.05);mic.hiss.g.gain.setTargetAtTime(on*.0035,t,.1);
    // knocks: the housing taps against the shell
    mic.k-=dt;if(on&&kick>.5&&mic.k<=0&&!calm){mic.k=.09;const o=mic.cx.createOscillator(),g=mic.cx.createGain(),a=clamp(kick*.10,.03,.24);o.frequency.setValueAtTime(74+Math.random()*30,t);o.frequency.exponentialRampToValueAtTime(38,t+.08);g.gain.setValueAtTime(a,t);g.gain.exponentialRampToValueAtTime(.001,t+.10);o.connect(g);g.connect(mic.I);o.start(t);o.stop(t+.12)}};

export function film({look={},R,scene,cam,me,P,K,T,opt,snd,tune,calm,low,nz,plane,far=90,refl:hasRefl=true,mount:mnt}){
  const HF=THREE.HalfFloatType,rt=(w,h,o={})=>new THREE.WebGLRenderTarget(w,h,{type:HF,depthBuffer:false,...o}),v4=()=>new THREE.Vector4(),vv=new V3();
  let W=0,Hh=0,main=null,refl=null;const Hc={ldt:.016,snap:true,DIAL,scale:low?1.15:1.4,light(){},around(){},mirror(){}};
  Hc.resize=(w,h)=>{W=Math.max(2,Math.round(w*Hc.scale));Hh=Math.max(2,Math.round(h*Hc.scale));main?.dispose();main?.depthTexture?.dispose();refl?.dispose();main=rt(W,Hh,{depthBuffer:true,samples:4});main.depthTexture=new THREE.DepthTexture(W,Hh,THREE.UnsignedIntType);if(hasRefl){const k=low?.38:.5;refl=rt(Math.round(W*k),Math.round(Hh*k),{depthBuffer:true,samples:4,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});plane.rf.value=refl.texture;Hc.refl=refl}plane.px.value.set(1/W,1/Hh);Hc.main=main};
  Hc.scene=()=>{R.setRenderTarget(main);R.render(scene,cam);R.setRenderTarget(null)};
  // ---------- the picture
  const FS=new THREE.Scene(),FC=new THREE.OrthographicCamera(-1,1,1,-1,0,1),FQ=new THREE.Mesh(new THREE.PlaneGeometry(2,2));FQ.frustumCulled=false;FS.add(FQ);
  const fm=(fragmentShader,uniforms,defines={})=>new THREE.ShaderMaterial({vertexShader:FSV,fragmentShader,uniforms,defines,depthTest:false,depthWrite:false}),u=v=>({value:v}),pass=(m,to)=>{FQ.material=m;R.setRenderTarget(to);R.render(FS,FC)};
  const mB=fm(BLURF,{t:u(null),iv:u(new THREE.Matrix4()),pv:u(new THREE.Matrix4()),cp:u(new V3()),amt:u(0),px:u(plane.px.value)},{BT:low?6:12}),mD=fm(DOWNF,{t:u(null),px:u(new THREE.Vector2()),thr:u(0)}),mU=fm(UPF,{t:u(null),t2:u(null),px:u(new THREE.Vector2()),k:u(.5)}),mL=fm(LUMF,{t:u(null)}),mA=fm(ADAPTF,{t:u(null),t2:u(null),k:u(1)}),
    mS=fm(LENSF,{t:u(null),gl:u(null),ex:u(null),nz:u(nz),sm:u(nz),res:u(new THREE.Vector2()),tn:u(new THREE.Vector2()),th:u(1),uBar:u(1),uFr:u(1),uGl:u(1),uSm:u(1),uAuto:u(1),uNo:u(1),uPu:u(1),ev:u(0),tm:u(0),uKey:u(look.key??.092),uSat:u(look.sat??.83),uLf:u(look.lift??1),wob:u([v4(),v4(),v4()])}),mF=fm(FILEF,{t:u(null),res:u(new THREE.Vector2()),uSh:u(1),uCr:u(1),fast:u(0)}),mP=fm(PLAINF,{t:u(null),ev:u(1.2)});
  let mbT=null,ldr=null,chain=[],ups=[],w0=0,h0=0;const lumT=rt(64,64,{generateMipmaps:true,minFilter:THREE.LinearMipmapNearestFilter}),adT=[0,1].map(()=>rt(1,1));let ai=0,aFirst=true;
  Hc.size=(SW,SH,pr)=>{last=[SW,SH,pr];w0=Math.round(SW*pr);h0=Math.round(SH*pr);const cap=low?720:1080,s=Math.min(1,cap/h0);w0=Math.round(w0*s);h0=Math.round(h0*s);Hc.resize(w0,h0);R.setPixelRatio(pr*s);R.setSize(SW,SH);
    mbT?.dispose();ldr?.dispose();[...chain,...ups].forEach(t=>t.dispose());mbT=rt(W,Hh);ldr=new THREE.WebGLRenderTarget(w0,h0,{depthBuffer:false,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});chain=[];ups=[];let a=W>>2,b=Hh>>2;for(let i=0;i<(low?5:6);i++){chain.push(rt(Math.max(2,a),Math.max(2,b)));ups.push(rt(Math.max(2,a),Math.max(2,b)));a>>=1;b>>=1}
    mS.uniforms.res.value.set(w0,h0);mF.uniforms.res.value.set(w0,h0)};
  // ---------- the helmet
  const S={y:0,p:0,r:0,x:0,py:0,vy:0,vp:0,vr:0,vx:0,vpy:0,look:0,t:0,j:0,dt:.016,run:false},q0=new THREE.Quaternion(),e0=new THREE.Euler(0,0,0,'YXZ'),pPV=new THREE.Matrix4(),nPV=new THREE.Matrix4(),box=new THREE.Box3();
  const mount=mnt||(()=>{me.updateMatrixWorld(true);const iv=me.matrixWorld.clone().invert();box.setFromObject(P.head).applyMatrix4(iv);return{x:lerp(box.min.x,box.max.x,.90),y:box.max.y+.03,box:box.clone()}})();Hc.mount=mount;
  Hc.camera=cam;Hc.pitch=-.42;const wob=[[.0016,.0021,151,0],[.0012,.0015,233,1.3],[.0009,.0011,337,2.1]];
  const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),spring=(k,to,f,z,dt)=>{const w=f*6.283,a=w*w*(to-S[k])-2*z*w*S['v'+k];S['v'+k]=clamp(S['v'+k]+a*dt,-9,9);S[k]+=S['v'+k]*dt};S.vlook=0;
  // a shot from anywhere else: Hc.shot is one of rig.js's, Hc.show(true) puts the whole kart in the picture
  const so={pos:new V3(),look:new V3(),fov:60,roll:0};Hc.shot=null;
  const shotCam=(dt,run)=>{S.run=run;S.dt=dt;S.t+=dt;S.j=0;S.on=false;const s=Hc.shot;s.t=(s.t??-dt)+dt;s.step(s.t,dt,so);Hc.follow=true;cam.position.copy(so.pos);cam.up.set(0,1,0);cam.lookAt(so.look);cam.rotateZ(so.roll);const as=SWH(),hw=Math.tan(so.fov/114.592);cam.clearViewOffset();cam.fov=2*Math.atan(hw/as)*57.2958;cam.aspect=as;cam.near=.1;cam.far=far;cam.updateProjectionMatrix();cam.updateMatrixWorld();S.th=Math.atan(hw*Math.hypot(1,1/as));mS.uniforms.tn.value.set(hw,hw/as)};
  Hc.cam=(dt,run,f)=>{if(Hc.shot)return shotCam(dt,run);S.run=run;S.dt=dt;S.on=f.on;S.kick=f.jolt+f.shake*3;const h=opt&&P;if(!run){Hc.follow=false;return}Hc.pose?.();Hc.follow=true;
    const live=calm?0:1,nk=DIAL.neck[1]*live,v=f.v,yaw=K.yaw,s=me.userData;
    // eyes go to where he will be in about half a second, so the head is round before the kart is
    const near=T.find(K.x,K.y,Hc.hint).i;Hc.hint=near;const a=T.pos(near+(2.5+v*.42)/T.ds,0),want=v>1.5&&!K.rev?clamp(wrap(Math.atan2(a.y-K.y,a.x-K.x)-yaw),-.62,.62)*.62:0;
    if(f.snap){Hc.snap=true;S.look=want;S.vlook=S.vp=S.vr=S.vx=S.vpy=0;S.p=S.r=S.x=S.py=0}
    for(let n=Math.max(1,Math.ceil(dt/.008)),i=0,d=dt/n;i<n;i++){spring('look',want,1.5,.85,d);spring('p',clamp(K.ax*.0125,-.115,.05)*nk,2.6,.42,d);spring('r',clamp(K.ay*.0095,-.12,.12)*nk,2.2,.45,d);spring('x',clamp(-K.ax*.0042,-.02,.045)*nk,2.8,.5,d);spring('py',clamp(-K.ay*.0036,-.05,.05)*nk,2.4,.5,d)}
    // no springs on a kart: what the wheels feel arrives at once, and small
    S.t+=dt;const sh=DIAL.shake[1]*live,q=clamp(v/13,0,1.1),am=sh*(.10+q*.55+f.rough*2.2+Math.min(1.4,f.jolt*.9)+f.shake*2.2)*(v>.4?1:.12),t=S.t;S.j=am;
    const N=w=>Math.sin(t*w)*.5+Math.sin(t*w*1.618+1.7)*.32+Math.sin(t*w*2.71+.4)*.18,kick=(f.jolt*.0032+f.shake*.010)*sh*(Math.random()-.35);
    me.updateMatrixWorld(true);const X=mount.x+S.x,Y=mount.y-Math.abs(S.p)*.05+am*.0011*N(171)+kick,Z=-S.py+am*.0007*N(139);cam.position.set(X,Y,Z).applyMatrix4(me.matrixWorld);
    e0.set(0,0,0);me.matrixWorld.decompose(vv,q0,vb_);cam.quaternion.copy(q0);cam.quaternion.multiply(q1.setFromEuler(e0.set(0,-Math.PI/2,0)));
    e0.set(Hc.pitch+(SWH()>1.95?.07:0)+S.p+am*.0011*N(197)+kick*1.4,S.look+am*.0007*N(163),-S.r+am*.0009*N(149)-S.look*.16);cam.quaternion.multiply(q1.setFromEuler(e0));
    const th=1.16*DIAL.view[1],as=SWH();S.th=th;const H2=Math.tan(th)/Math.hypot(as,1);cam.clearViewOffset();cam.fov=2*Math.atan(H2)*57.2958;cam.aspect=as;cam.near=.03;cam.far=far;cam.updateProjectionMatrix();cam.updateMatrixWorld();mS.uniforms.tn.value.set(H2*as,H2)};
  const q1=new THREE.Quaternion(),vb_=new V3(),SWH=()=>w0/h0;
  // it finds a size of picture this machine can keep up with. Phones draw every other frame: thirty a second, but evenly
  const pace={odd:false,dt:0,sum:0,n:0,cuts:0,t:0};let last=[0,0,1];
  const keepUp=()=>{const t=performance.now(),g=t-(pace.t||t);pace.t=t;if(g>200||Hc.fixed||!S.run)return;pace.sum+=g;if(++pace.n<90)return;const a=pace.sum/pace.n;pace.sum=pace.n=0;pace.ms=a;if(a>(low?39:23)&&pace.cuts<4){pace.cuts++;Hc.scale=Math.max(low?.62:.75,Hc.scale*.84);Hc.size(...last)}};Hc.pace=pace;
  Hc.draw=(dt,run)=>{hear(dt,run);pace.dt+=dt;if(low&&!Hc.fixed&&(pace.odd=!pace.odd))return;dt=pace.dt;pace.dt=0;keepUp();plane.polish.value=DIAL.polish[1];cam.updateMatrixWorld();if(!Hc.follow){cam.near=.12;cam.far=far;cam.updateProjectionMatrix()}
    Hc.ldt=dt;Hc.light();Hc.around();Hc.mirror();Hc.scene();
    if(Hc.plain){mP.uniforms.t.value=Hc.dbg?refl.texture:main.texture;mP.uniforms.ev.value=Hc.pev??1.2;pass(mP,null);return}
    const c=k=>DIAL[k][1],still=calm?0:1;nPV.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);let src=main.texture;
    if(aFirst){pPV.copy(nPV)}
    {const Q=mB.uniforms;Q.t.value=main.texture;Q.iv.value.copy(nPV).invert();Q.pv.value.copy(pPV);Q.cp.value.setFromMatrixPosition(cam.matrixWorld);const sl=Hc.shot?LOOKS[Hc.shot.kind][look.night?'night':'day']:null;Hc.sl=sl;Q.amt.value=Hc.cut?0:c('blur')*still*clamp((sl?sl.blur:look.shutter??.0100)/Math.max(dt,.004),0,1.4);if(c('blur')>0&&still){pass(mB,mbT);src=mbT.texture}}pPV.copy(nPV);Hc.cut=false;
    let s=src,sw=W,sh=Hh;for(const[i,t]of chain.entries()){mD.uniforms.t.value=s;mD.uniforms.px.value.set(1/sw,1/sh);mD.uniforms.thr.value=i?0:.9;pass(mD,t);s=t.texture;sw=t.width;sh=t.height}
    for(let i=chain.length-2;i>=0;i--){mU.uniforms.t.value=i===chain.length-2?chain[i+1].texture:ups[i+1].texture;mU.uniforms.t2.value=chain[i].texture;mU.uniforms.px.value.set(1/chain[i+1].width,1/chain[i+1].height);mU.uniforms.k.value=.60;pass(mU,ups[i])}
    mL.uniforms.t.value=src;pass(mL,lumT);mA.uniforms.t.value=lumT.texture;mA.uniforms.t2.value=adT[ai].texture;mA.uniforms.k.value=aFirst||Hc.meter?1:1-Math.exp(-dt*1.15);ai^=1;pass(mA,adT[ai]);aFirst=false;Hc.meter=false;
    {const Q=mS.uniforms;Q.t.value=src;Q.gl.value=ups[0].texture;Q.ex.value=adT[ai].texture;Q.th.value=S.run?S.th:.8;if(!S.run){const a=w0/h0,H2=Math.tan(cam.fov/114.59);Q.th.value=Math.atan(H2*Math.hypot(a,1));Q.tn.value.set(H2*a,H2)}Q.uBar.value=S.run?c('lens'):0;Q.uFr.value=c('fringe');Q.uGl.value=c('glare');Q.uSm.value=c('smudge');Q.uAuto.value=c('auto');Q.uNo.value=c('noise');Q.uPu.value=c('punch');Q.ev.value=c('ev');if(Hc.shot&&Hc.sl){const l=Hc.sl;Q.th.value=S.th;Q.uBar.value=l.bar;Q.uFr.value=l.fr;Q.uGl.value=l.gl;Q.uSm.value=0;Q.uNo.value=l.no;Q.ev.value=l.ev;Q.uPu.value=l.pu;Q.uSat.value=(look.sat??.83)*l.sat}else Q.uSat.value=look.sat??.83;Q.tm.value=S.t%61;wob.forEach(([a,b,w,p],i)=>Q.wob.value[i].set(a*S.j*c('wobble')*still*(S.run?1:0),b*S.j*c('wobble')*still*(S.run?1:0),w,p));pass(mS,ldr)}
    {const Q=mF.uniforms;Q.t.value=ldr.texture;Q.uSh.value=Hc.shot?Hc.sl.sh:c('sharp');Q.uCr.value=Hc.shot?Hc.sl.cr:c('crush');Q.fast.value=S.run?clamp(Math.hypot(K.vx,K.vy)/14,0,1)*.6+Math.min(.4,Math.abs(S.vlook)*.4):0;pass(mF,null)}};
  // ---------- what a microphone inside a helmet housing hears: everything passes through the padding, the wind pushes on it and every bump knocks it. No music
  if(tune){tune.play=()=>{};tune.on=false}
  let mic=null;const hear=(dt,run)=>{mic??=micFor(snd);if(mic&&!mic.dead)micSet(mic,dt,{v:Math.hypot(K.vx,K.vy),on:run&&snd.on&&S.on,kick:S.kick,calm})};
  if(snd){const cue=snd.cue.bind(snd);snd.cue=(n,v)=>/^(lap|best|grand|void)$/.test(n)?false:cue(n,v)}
  Hc.mic=()=>mic;
  // ---------- the hidden dials
  {const d=document.createElement('div');d.id='hcd';d.hidden=true;d.style.cssText='position:absolute;right:10px;top:10px;z-index:60;width:250px;max-height:92%;overflow:auto;background:rgba(12,14,18,.9);color:#eef;font:13px/1.25 Archivo,Arial,sans-serif;padding:10px 12px;border-radius:8px';d.innerHTML='<b>Helmet cam dials</b>'+Object.entries(DIAL).map(([k,[n,v,a,b]])=>`<label style="display:grid;grid-template-columns:104px 1fr 34px;gap:6px;align-items:center;margin-top:5px">${n}<input type="range" data-k="${k}" min="${a}" max="${b}" step=".05" value="${v}" style="width:100%"><i style="font-style:normal;text-align:right">${v}</i></label>`).join('');
   (document.getElementById('stage')||document.body).append(d);d.oninput=e=>{const k=e.target.dataset.k;DIAL[k][1]=+e.target.value;e.target.nextElementSibling.textContent=(+e.target.value).toFixed(2)};for(const k of['pointerdown','touchstart','keydown'])d.addEventListener(k,e=>e.stopPropagation(),{passive:true});
   addEventListener('keydown',e=>{if(e.key.toLowerCase()==='g'&&!/INPUT|TEXTAREA/.test(e.target?.tagName))d.hidden=!d.hidden});addEventListener('touchstart',e=>{if(e.touches.length===3)d.hidden=!d.hidden},{passive:true})}  Hc.S=S;Hc.wh=()=>[w0,h0];
  return Hc}
