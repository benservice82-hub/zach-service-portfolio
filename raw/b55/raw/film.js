// The helmet camera out of doors. The lens, the shutter, the glare, the exposure, the grain and the file are TeamSport's own (helmet/helmet.js), with the same dials; only the scene in front of it is different.
import * as THREE from 'three';
import {LOOKS} from './rig.js';
import {DIAL,SHUTTER,GRADE} from './dials.js';
import {C as CC} from './conditions.js';
import {FSV,JOINF,DOWNF,UPF,LUMF,ADAPTF,LENSF,FILEF,QUARF,PLAINF,fitLens,grainPic} from '../helmet/helmet.js';
export {DIAL};
// the end of the camera's picture, out of doors: what TeamSport does for its hall is replaced by a grade per circuit (dials.js GRADE), measured against each one's own films
const OLD='float y=dot(d,vec3(.3,.59,.11));d=mix(vec3(y),d,(1.06+.05*uPu)*uSa);d*=1.+uWa*vec3(.10,.01,-.13);d=d*vec3(.972,.980,.970)+vec3(.013,.016,.015);';
const NEW='float y=dot(d,vec3(.3,.59,.11));vec3 hw=smoothstep(vec3(0.,0.,.07),vec3(.20,.12,.24),vec3(d.r-max(d.g,d.b),d.g-max(.9*d.r,d.b),d.b-max(d.r,.97*d.g)));d=mix(vec3(y),d,(1.06+.05*uPu)*uSa*(1.+dot(hw,gH.xyz)));d=max(d,vec3(0.))*(1.+hw.g*gH.w);d*=1.+gG*(smoothstep(.07,.17,d.g-d.b)*smoothstep(-.04,.01,d.g-.97*d.r));d=clamp(d,0.,1.);{float gl=smoothstep(.035,.14,d.g-d.b)*step(d.r,d.g*1.12)*smoothstep(.22,.55,y);d=mix(d,vec3(dot(d,vec3(.3,.59,.11))),gN.y*gl);}d+=step(.001,gG.y)*max(hw.r,hw.b)*(1.-smoothstep(.30,.60,y))*(.46*d*(1.-d)+.012);d+=gT.x*d*(1.-d);d+=gT.y*smoothstep(.62,.95,y)*(1.-d);d*=1.-gT.z*(1.-smoothstep(.05,.55,y));d*=1.+uWa*vec3(.10,.01,-.13);d=d*(gW-gT.w)+gT.w;';
const KNEE='c=min(c,vec3(3.));',STK='vec3 g=texture2D(gl,s0).rgb;';
const OUT=LENSF.replace(OLD,NEW).replace(KNEE,'c*=1./(1.+gN.x*max(max(c.r,max(c.g,c.b))-.22,0.));'+KNEE).replace(STK,STK+'if(gN.z>0.){vec3 st=vec3(0.);for(int i=1;i<6;i++){vec2 o=vec2(float(i)*.0065,0.);st+=(texture2D(stk,s0+o).rgb+texture2D(stk,s0-o).rgb)*(1.-float(i)/6.);}c+=min(st,vec3(6.))*gN.z*vec3(.85,.92,1.);}').replace('uniform vec4 wob[3];','uniform vec4 wob[3];uniform vec4 gH,gT;uniform vec3 gW,gG;uniform vec3 gN;uniform sampler2D stk;');
if(OUT===LENSF||!OUT.includes('uniform vec4 gH'))console.error('film.js: the grade did not go in');
// light rain: beads and drops standing on the camera's little window, each one a tiny upside-down picture of the road, some sliding back with the wind; road dirt dried on between them; faint streaks in the air
const RAINF=`precision highp float;varying vec2 q;uniform sampler2D t,ts,nz;uniform vec2 res;uniform float tm,sp;
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void lay(vec2 p,vec2 uv,float asp,float sc,float dens,float rmin,float rmax,float bend,float soft,float seed,inout vec3 c){vec2 q=p*sc+seed;vec2 id=floor(q);for(int k=0;k<4;k++){vec2 I=id+vec2(mod(float(k),2.),floor(float(k)*.5))-step(fract(q),vec2(.5));float a=h1(I+seed),L=7.+16.*a,T=tm/L+a*31.,g=floor(T),f=fract(T);if(h1(I+g*7.3+seed)>dens)continue;
float b=h1(I+g*3.1+5.),e=h1(I+g*5.7+9.),r=mix(rmin,rmax,b*b*b);vec2 o=I+.5+(vec2(e,h1(I+g*2.3+3.))-.5)*.42,dir=normalize(p-vec2(0.,-.06)+1e-3);o+=dir*sp*smoothstep(.25,1.,f)*smoothstep(.5,1.,b)*.20;vec2 z=(q-o)/r;z=vec2(dot(z,dir),dot(z,vec2(-dir.y,dir.x)));z.x*=mix(1.,.72,sp*b);float w=1.+(.13*sin(atan(z.y,z.x)*2.+a*20.)+.07*sin(atan(z.y,z.x)*3.+e*17.))*smoothstep(.0,.30,b),d=length(z)/w,m=smoothstep(1.,1.-soft,d)*smoothstep(0.,.015,f)*(1.-smoothstep(.93,1.,f));if(m<=0.)continue;
vec2 n=(q-o)/r;vec2 u2=uv-n*bend*vec2(1./asp,1.);vec3 s=texture2DLodEXT(ts,clamp(u2,.004,.996),0.).rgb;float rim=smoothstep(.55,1.,d);s*=1.04-.42*rim;s+=.20*smoothstep(.75,.15,length(n-vec2(-.28,.36)))*(.3+s.g);c=mix(c,s,m*.93);}}
void main(){vec2 v=q;float asp=res.x/res.y;vec2 p=(v-.5)*vec2(asp,1.);vec3 c=texture2D(t,v).rgb;
// a film of wet over the glass that the wind never quite clears: softer in patches
vec3 bl=texture2D(ts,v).rgb;float fm=smoothstep(.42,.78,texture2D(nz,p*.55+.2).g*.6+texture2D(nz,p*1.7+.5).b*.4);c=mix(c,bl*1.02+.012,fm*.50);
// streaks in the air, running out from where he is going
{vec2 q=p-vec2(0.,.06);float an=atan(q.y,q.x),r=length(q);for(int i=0;i<2;i++){float fi=float(i),k=an*(70.+44.*fi),id=floor(k),h=h1(vec2(id,fi)),s=fract(tm*(1.6+1.4*sp)*(.7+.6*h)+h*9.),x=abs(fract(k)-.5),rr=.10+s*s*1.1;c+=vec3(.55,.58,.62)*smoothstep(.10,.0,x)*smoothstep(.10+.10*sp,.0,abs(r-rr))*step(.62,h)*.10*(.4+r);}}
// dirt: specks and thin smears, brown and out of focus
{vec2 q=p*13.;vec2 I=floor(q);float a=h1(I+3.);if(a<.17){vec2 o=(vec2(h1(I+1.),h1(I+2.))-.5)*.5,z=fract(q)-.5-o;float r=.05+.20*pow(h1(I+8.),3.),w=1.+.5*(texture2D(nz,p*2.3).g-.5)*2.,d=length(z)/(r*w);c=mix(c,c*vec3(.42,.36,.30)+vec3(.030,.024,.017),smoothstep(1.,.35,d)*.72);}
q=p*31.;I=floor(q);a=h1(I+13.);if(a<.10){vec2 z=fract(q)-.5-(vec2(h1(I+4.),h1(I+6.))-.5)*.6;c=mix(c,c*vec3(.38,.33,.28),smoothstep(.16,.04,length(z))*.6);}
float sm=smoothstep(.60,.78,texture2D(nz,vec2(p.x*.9+p.y*.5,p.y*.32)+.6).b)*smoothstep(.45,.65,texture2D(nz,p*3.1).g);c=mix(c,c*vec3(.74,.70,.64)+vec3(.020,.017,.013),sm*.55);}
lay(p,v,asp,25.,.36,.06,.26,.016,.75,11.,c);lay(p,v,asp,10.,.30,.09,.34,.10,.50,37.,c);lay(p,v,asp,4.6,.24,.10,.36,.20,.38,71.,c);
gl_FragColor=vec4(c,1.);}`;
const V3=THREE.Vector3,clamp=(x,a,b)=>x<a?a:x>b?b:x,lerp=(a,b,k)=>a+(b-a)*k;

export function film({look={},R,scene,cam,me,P,K,T,opt,snd,tune,calm,low,nz,plane,far=90,mount:mnt}){
  const HF=THREE.HalfFloatType,rt=(w,h,o={})=>new THREE.WebGLRenderTarget(w,h,{type:HF,depthBuffer:false,...o}),v4=()=>new THREE.Vector4(),vv=new V3();plane.rlf??={value:1};
  const LN={as:{value:new THREE.Vector2(1,1)},tn:{value:new THREE.Vector2(0,0)},th:{value:1},uBar:{value:1},uFit:{value:0},bq:{value:new Float32Array(8)},uq:{value:new Float32Array(6)}},INR=new THREE.Vector4(0,0,.4,.5),NOI=new THREE.Vector4(9,9,.01,.01);let w0=0,h0=0,W=0,Hh=0,IW=0,IH=0,main=null,inn=null;
  const Hc={ldt:.016,snap:true,DIAL,scale:low?.56:.80,light(){}};Hc.kit={movers:[]};
  const DENS=low?2.2:1.8,TOP=low?.80:1.0,LAD=[[1080,.80],[1080,.68],[1080,.56],[990,.56],[900,.56],[840,.56],[790,.54],[750,.52],[720,.50],[700,.46],[700,.42]];
  if(low){let r=3;try{const q=JSON.parse(localStorage.getItem('raw.sc.q')||'null');if(q&&q.v===2&&q.r>=0&&q.r<LAD.length){r=q.r;if(q.top>=0&&Date.now()-q.at<72e5)Hc.top0=q.top}}catch(e){}Hc.rung=r;Hc.tall=LAD[r][0];Hc.scale=LAD[r][1]}
  // two pictures of the scene: the whole view, and its middle again at more than twice the detail, because the lens will stretch it
  Hc.fit=()=>{const f=Hc.scale;W=Math.max(2,Math.round(w0*f));Hh=Math.max(2,Math.round(h0*f));IW=Math.round(W*INR.z*DENS);IH=Math.round(Hh*INR.w*DENS);for(let[q,a,b]of[[main,W,Hh],[inn,IW,IH]]){a=Math.min(a,q.width);b=Math.min(b,q.height);q.viewport.set(0,0,a,b);q.scissor.set(0,0,a,b)}W=main.viewport.z;Hh=main.viewport.w;IW=inn.viewport.z;IH=inn.viewport.w};
  Hc.resize=(w,h)=>{main?.dispose();inn?.dispose();const a=LN.tn.value.x>.2?LN.tn.value:new THREE.Vector2(2.09,.962);INR.set(0,.07/a.y,.76/a.x,.47/a.y);main=rt(Math.round(w*TOP),Math.round(h*TOP),{depthBuffer:true});inn=rt(Math.round(w*TOP*INR.z*DENS),Math.round(h*TOP*INR.w*DENS),{depthBuffer:true});Hc.fit();Hc.main=main;Hc.inn=inn};
  const BG=new THREE.Color(.004,.006,.012),oldC=new THREE.Color(),MSK=new THREE.Scene(),mk_=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({vertexShader:'uniform vec4 r;void main(){gl_Position=vec4(r.xy+r.zw*.905*position.xy,-1.,1.);}',fragmentShader:'void main(){gl_FragColor=vec4(0.,0.,0.,1.);}',uniforms:{r:{value:INR}}}));mk_.frustumCulled=false;MSK.add(mk_);
  const sub=new THREE.Matrix4(),pj=new THREE.Matrix4(),hal=(i,b)=>{let f=1,r=0;while(i>0){f/=b;r+=f*(i%b);i=Math.floor(i/b)}return r-.5};let jn=0;const JO=new THREE.Vector2(),JI=new THREE.Vector2(),P0=new THREE.Matrix4();
  const shoot=(q,m,mask)=>{if(Hc.bias)Hc.bias.value=q===main&&Hc.two?-1.1:0;cam.projectionMatrix.copy(m);cam.projectionMatrixInverse.copy(m).invert();R.setRenderTarget(q);R.clear();if(mask)R.render(MSK,FC);R.render(scene,cam)};
  let ordN=0;const ORD=(o,v)=>{const m=o.material;if(o.isMesh&&m&&!Array.isArray(m)&&!m.transparent&&m.depthWrite!==false&&m.depthTest!==false&&o.renderOrder===0)o.renderOrder=v},order=()=>{if(ordN++%90)return;me.traverse(o=>ORD(o,-5))};
  Hc.scene=()=>{order();const bg=scene.background,ac=R.autoClear;R.getClearColor(oldC);const oa=R.getClearAlpha();scene.background=null;R.autoClear=false;R.setClearColor(BG,1);const two=Hc.two;
    shoot(main,pj.copy(P0).premultiply(sub.set(1,0,0,JO.x*2,0,1,0,JO.y*2,0,0,1,0,0,0,0,1)),two);
    if(two){pj.copy(P0).premultiply(sub.set(1/INR.z,0,0,-INR.x/INR.z,0,1/INR.w,0,-INR.y/INR.w,0,0,1,0,0,0,0,1)).premultiply(sub.set(1,0,0,JI.x*2,0,1,0,JI.y*2,0,0,1,0,0,0,0,1));shoot(inn,pj,false)}
    cam.projectionMatrix.copy(P0);cam.projectionMatrixInverse.copy(P0).invert();scene.background=bg;R.autoClear=ac;R.setClearColor(oldC,oa);R.setRenderTarget(null)};
  // ---------- the picture
  const FS=new THREE.Scene(),FC=new THREE.OrthographicCamera(-1,1,1,-1,0,1),FQ=new THREE.Mesh(new THREE.PlaneGeometry(2,2));FQ.frustumCulled=false;FS.add(FQ);
  const fm=(fragmentShader,uniforms,defines={})=>new THREE.ShaderMaterial({vertexShader:FSV,fragmentShader,uniforms,defines,depthTest:false,depthWrite:false}),u=v=>({value:v}),pass=(m,to)=>{FQ.material=m;R.setRenderTarget(to);R.render(FS,FC)};
  const RV={rvN:{value:0},rvI:{value:[0,1,2,3].map(()=>new THREE.Matrix4())},rvM:{value:[0,1,2,3].map(()=>new THREE.Matrix4())}};
  // where each other kart is now, and where it was when the last picture was made
  const movers=()=>{const L=Hc.kit.movers,n=Math.min(4,L.length);RV.rvN.value=n;for(let i=0;i<n;i++){const o=L[i],u=o.userData;RV.rvI.value[i].copy(o.matrixWorld).invert();if(u.was&&!jFirst&&!Hc.cut)RV.rvM.value[i].multiplyMatrices(u.was,RV.rvI.value[i]);else RV.rvM.value[i].identity();(u.was??=new THREE.Matrix4()).copy(o.matrixWorld)}};
  const mJ=fm(JOINF.replace('uniform float k,rst;','uniform float k,rst;uniform mat4 wm;').replace('if(D<0.)P=(km*vec4(P,1.)).xyz;','if(D<0.)P=((D>-.0059?wm:km)*vec4(P,1.)).xyz;').replace('if(max(abs(z.x),abs(z.y))<.985){','if(max(abs(z.x),abs(z.y))<.985-.07*fract(52.9829189*fract(dot(gl_FragCoord.xy+ji*413.,vec2(.06711056,.00583715))))){'),{...RV,t:u(null),ti:u(null),h:u(null),rs:u(new THREE.Vector2()),ri:u(new THREE.Vector2()),jo:u(JO),ji:u(JI),hr:u(new THREE.Vector2()),inr:u(INR),iv:u(new THREE.Matrix4()),pv:u(new THREE.Matrix4()),km:u(new THREE.Matrix4()),wm:u(new THREE.Matrix4()),cp:u(new V3()),k:u(.09),rst:u(1),...LN}),mD=fm(DOWNF,{t:u(null),px:u(new THREE.Vector2()),thr:u(0)}),mU=fm(UPF,{t:u(null),t2:u(null),px:u(new THREE.Vector2()),k:u(.5)}),mL=fm(LUMF,{t:u(null)}),mA=fm(ADAPTF,{t:u(null),t2:u(null),k:u(1)}),
    mQ=fm(QUARF,{t:u(null),px:u(new THREE.Vector2())}),mS=fm(OUT,{gH:u(new THREE.Vector4(...GRADE.hue)),gT:u(new THREE.Vector4(...GRADE.tone)),gW:u(new V3(...GRADE.gain)),gG:u(new V3(...GRADE.grass||[0,0,0])),gN:u(new V3(...GRADE.lamp||[0,0,0])),stk:u(null),...RV,...LN,iv:u(new THREE.Matrix4()),pv:u(new THREE.Matrix4()),cp:u(new V3()),amt:u(0),uEd:u(0),px:u(new THREE.Vector2()),t:u(null),gl:u(null),ex:u(null),nz:u(nz),sm:u(nz),res:u(new THREE.Vector2()),uFr:u(1),uGl:u(1),uSm:u(1),uAuto:u(1),uNo:u(1),uPu:u(1),ev:u(0),tm:u(0),uVi:u(0),uCe:u(.3),uSo:u(0),uSa:u(1),uWa:u(0),wob:u([v4(),v4(),v4()])},{BT:low?15:22,BP:low?4:5}),mF=fm(FILEF,{t:u(null),ts:u(null),gt:u(grainPic(THREE)),res:u(new THREE.Vector2()),uSh:u(1),uCr:u(1),fast:u(0),uGr:u(0),uGs:u(.3),uCe:u(.3),uSo:u(0),tm:u(0)}),mP=fm(PLAINF,{t:u(null),ev:u(1.2)}),mR=CC?.wet?fm(RAINF,{t:u(null),ts:u(null),nz:u(nz),res:u(new THREE.Vector2()),tm:u(0),sp:u(0)}):null;let wetT=null;
  let sml=null,ldr=null,chain=[],ups=[],tj=[],jt=0,jFirst=true;let WH=null;const pWh=new THREE.Matrix4(),tPV=new THREE.Matrix4(),pMe=new THREE.Matrix4(),TS=low?1:1.15;const lumT=rt(64,64,{generateMipmaps:true,minFilter:THREE.LinearMipmapNearestFilter}),adT=[0,1].map(()=>rt(1,1));let ai=0,aFirst=true;
  Hc.size=(SW,SH,pr)=>{last=[SW,SH,pr];if(!Hc.fixed)pr=Math.max(pr,Math.min(window.devicePixelRatio||1,3));w0=Math.round(SW*pr);h0=Math.round(SH*pr);const cap=low?Hc.tall||1080:1440,s=Math.min(1,cap/h0);w0=Math.round(w0*s);h0=Math.round(h0*s);Hc.resize(w0,h0);R.setPixelRatio(pr*s);R.setSize(SW,SH);
    sml?.dispose();ldr?.dispose();[...chain,...ups].forEach(t=>t.dispose());const TW=Math.round(w0*TS),TH=Math.round(h0*TS);tj.forEach(q=>q.dispose());tj=[rt(TW,TH),rt(TW,TH)];jFirst=true;mJ.uniforms.hr.value.set(TW,TH);mS.uniforms.px.value.set(1/TW,1/TH);mQ.uniforms.px.value.set(1/w0,1/h0);{const a=w0/h0,l=Math.hypot(a,1);LN.as.value.set(a/l,1/l)}ldr=new THREE.WebGLRenderTarget(w0,h0,{depthBuffer:false});if(mR){wetT?.dispose();wetT=new THREE.WebGLRenderTarget(w0,h0,{depthBuffer:false});mR.uniforms.res.value.set(w0,h0)}sml=new THREE.WebGLRenderTarget(Math.ceil(w0/4),Math.ceil(h0/4),{depthBuffer:false,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});chain=[];ups=[];let a=TW>>2,b=TH>>2;for(let i=0;i<(low?5:6);i++){chain.push(rt(Math.max(2,a),Math.max(2,b)));ups.push(rt(Math.max(2,a),Math.max(2,b)));a>>=1;b>>=1}
    mS.uniforms.res.value.set(w0,h0);mF.uniforms.res.value.set(w0,h0)};
  // ---------- the helmet
  const S={y:0,p:0,r:0,x:0,py:0,vy:0,vp:0,vr:0,vx:0,vpy:0,look:0,t:0,j:0,dt:.016,run:false},q0=new THREE.Quaternion(),e0=new THREE.Euler(0,0,0,'YXZ'),pPV=new THREE.Matrix4(),nPV=new THREE.Matrix4(),mvT=new THREE.Matrix4(),box=new THREE.Box3();
  const mount=mnt;Hc.mount=mount;Hc.pitch=look.pitch??-.515;const wob=[[.0016,.0021,151,0],[.0012,.0015,233,1.3],[.0009,.0011,337,2.1]].map(w=>[w[0]*1.6,w[1]*1.6,w[2],w[3]]);   // a petrol engine beside the seat
  const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),spring=(k,to,f,z,dt)=>{const w=f*6.283,a=w*w*(to-S[k])-2*z*w*S['v'+k];S['v'+k]=clamp(S['v'+k]+a*dt,-9,9);S[k]+=S['v'+k]*dt};S.vlook=0;
  // a shot from anywhere else: Hc.shot is one of rig.js's, Hc.show(true) puts the whole kart in the picture
  const so={pos:new V3(),look:new V3(),fov:60,roll:0};Hc.shot=null;
  const shotCam=(dt,run)=>{S.run=run;S.dt=dt;S.t+=dt;S.j=0;S.on=false;const s=Hc.shot;s.t=(s.t??-dt)+dt;s.step(s.t,dt,so);Hc.follow=true;cam.position.copy(so.pos);cam.up.set(0,1,0);cam.lookAt(so.look);cam.rotateZ(so.roll);const as=SWH(),hw=Math.tan(so.fov/114.592);cam.clearViewOffset();cam.fov=2*Math.atan(hw/as)*57.2958;cam.aspect=as;cam.near=.1;cam.far=far;cam.updateProjectionMatrix();cam.updateMatrixWorld();S.th=Math.atan(hw*Math.hypot(1,1/as));LN.tn.value.set(hw,hw/as)};
  // the picture is being held for tuning: same moment, but the lens, tilt and height sliders still count
  const aim=()=>{const am=0;me.updateMatrixWorld(true);cam.position.set(mount.x+S.x,mount.y+DIAL.high[1]-Math.abs(S.p)*.05,-S.py).applyMatrix4(me.matrixWorld);me.matrixWorld.decompose(vv,q0,vb_);cam.quaternion.copy(q0).multiply(q1.setFromEuler(e0.set(0,-Math.PI/2,0))).multiply(q1.setFromEuler(e0.set(Hc.pitch+DIAL.tilt[1]+(SWH()>1.95?.04:0)+S.p,S.look,-S.r-S.look*.16)));lensOn()};
  const lensOn=()=>{const th=1.16*DIAL.view[1],as=SWH();S.th=th;const H2=Math.tan(th)/Math.hypot(as,1);cam.clearViewOffset();cam.fov=2*Math.atan(H2)*57.2958;cam.aspect=as;cam.near=.04;cam.far=far;cam.updateProjectionMatrix();cam.updateMatrixWorld();LN.tn.value.set(H2*as,H2)};
  Hc.cam=(dt,run,f)=>{if(Hc.still){if(!Hc.shot&&run)aim();return}if(Hc.shot)return shotCam(dt,run);S.run=run;S.dt=dt;S.on=f.on;S.kick=f.jolt+f.shake*3;const h=opt&&P;if(!run){Hc.follow=false;return}Hc.pose?.();Hc.follow=true;
    const live=calm?0:1,nk=DIAL.neck[1]*live,v=f.v,yaw=K.yaw,s=me.userData;
    // eyes go to where he will be in about half a second, so the head is round before the kart is
    const near=T.find(K.x,K.y,Hc.hint).i;Hc.hint=near;const a=T.pos(near+(2.5+v*.42)/T.ds,0),want=v>1.5&&!K.rev?clamp(wrap(Math.atan2(a.y-K.y,a.x-K.x)-yaw),-.62,.62)*.62:0;
    if(f.snap){Hc.snap=true;S.look=want;S.vlook=S.vp=S.vr=S.vx=S.vpy=0;S.p=S.r=S.x=S.py=0}
    // into the boards: the kart stops short and the head carries on
    if(f.knock){const q=f.knock,a=clamp(-q.x,-7,7),b=clamp(-q.y,-7,7);if(q.x||q.y){S.vx=(S.vx||0)+a*.085*nk;S.vp=(S.vp||0)-a*.20*nk;S.vpy=(S.vpy||0)+b*.075*nk;S.vr=(S.vr||0)-b*.11*nk;q.x=q.y=0}}
    for(let n=Math.max(1,Math.ceil(dt/.008)),i=0,d=dt/n;i<n;i++){spring('look',want*DIAL.turn[1],1.5,.85,d);spring('p',clamp(K.ax*.0125,-.115,.05)*nk,2.6,.42,d);spring('r',clamp(K.ay*.0095,-.12,.12)*nk,2.2,.45,d);spring('x',clamp(-K.ax*.0042,-.02,.045)*nk,2.8,.5,d);spring('py',clamp(-K.ay*.0036,-.05,.05)*nk,2.4,.5,d)}
    // no springs on a kart: what the wheels feel arrives at once, and small
    S.t+=dt;const sh=DIAL.shake[1]*live,q=clamp(v/13,0,1.1),am=sh*(.10+q*.55+f.rough*2.2+Math.min(1.4,f.jolt*.9)+f.shake*2.2)*(v>.4?1:.12),t=S.t;S.j=am;Hc.am=am;Hc.at=t;
    const N=w=>Math.sin(t*w)*.5+Math.sin(t*w*1.618+1.7)*.32+Math.sin(t*w*2.71+.4)*.18,kick=(f.jolt*.0032+f.shake*.010)*sh*(Math.random()-.35);
    me.updateMatrixWorld(true);const X=mount.x+S.x,Y=mount.y+DIAL.high[1]-Math.abs(S.p)*.05+am*.0011*N(171)+kick,Z=-S.py+am*.0007*N(139);cam.position.set(X,Y,Z).applyMatrix4(me.matrixWorld);
    e0.set(0,0,0);me.matrixWorld.decompose(vv,q0,vb_);cam.quaternion.copy(q0);cam.quaternion.multiply(q1.setFromEuler(e0.set(0,-Math.PI/2,0)));
    {const w=Hc.lights&&!f.on?.15:0;S.up=f.snap?w:(S.up||0)+(w-(S.up||0))*(1-Math.exp(-dt/.42))}   // sat in the box he looks up at the start lamps, and down the road once they change
    e0.set(Hc.pitch+S.up+DIAL.tilt[1]+(SWH()>1.95?.04:0)+S.p+am*.0011*N(197)+kick*1.4,S.look+am*.0007*N(163),-S.r+am*.0009*N(149)-S.look*.16);cam.quaternion.multiply(q1.setFromEuler(e0));
    lensOn()};
  const q1=new THREE.Quaternion(),vb_=new V3(),SWH=()=>w0/h0;
  // it finds a size of picture this machine can keep up with. Phones draw every other frame: thirty a second, but evenly
  const pace={odd:false,dt:0,sum:0,n:0,cuts:0,t:0};let last=[0,0,1];
  // sixty a second comes first: how finely the scene is drawn follows the machine, a step at a time, down quickly and up carefully
  const pw={n:0,sum:0,good:0,ceil:9,wait:0,low:0};
  const keepUp=()=>{const t=performance.now(),g=t-(pace.t||t);pace.t=t;if(g>150||Hc.fixed||Hc.freeze||!S.run)return;pw.sum+=g;if(++pw.n<(low?24:40))return;const a=pw.sum/pw.n;pw.sum=pw.n=0;pace.ms=a;if(pw.skip>0){pw.skip--;return}
    if(low){   // down at once when it cannot keep thirty a second; up only after three quarters of a minute of holding it, because a phone's chip slows itself down after the first twenty seconds or so
      if(a>35.6&&a<200){pw.good=0;if(pw.up){pw.top=Hc.rung;pw.up=false}if(Hc.rung<LAD.length-1)setRung(Hc.rung+(a>44?2:1))}
      else{if(++pw.good>=12)pw.up=false;if(pw.good>=(Hc.rung<=2?20:54)){pw.good=0;if(Hc.rung>0&&Hc.rung-1>(pw.top??Hc.top0??-1)){pw.up=true;setRung(Hc.rung-1)}}}
      return}if(pw.wait>0)pw.wait--;const LO=low?.44:.42;
    if(a>(low?35.6:18.4)&&a<200){pw.good=0;if(Hc.scale>LO+.001){if(pw.up){pw.ceil=Hc.scale*.98;pw.wait=24}pw.up=false;Hc.scale=Math.max(LO,Hc.scale*(a>(low?44:24)?.82:.91));Hc.fit();keepQ()}else if(low&&(Hc.tall||1080)>700){const was=Hc.tall||1080;if(pw.tup){pw.tceil=was;pw.tup=false}Hc.tall=Math.max(700,Math.round(was*(a>44?.86:.93)/10)*10);pw.wait=5;pw.skip=2;keepQ();Hc.size(...last)}else keepQ()}   // phones: the scene is never drawn coarser than LO. If that is not enough the whole picture goes down a size at once
    else if(low){   // a phone gives full speed for a quarter of a minute and then about half: nothing goes back up until it has held its pace for a good while
      if(++pw.good>=10&&!pw.wait){pw.good=0;const T=Hc.tall||1080;if(Hc.scale<.56&&Hc.scale*1.07<pw.ceil){pw.up=true;Hc.scale=Math.min(.56,Hc.scale*1.07);Hc.fit();keepQ()}else if(T<1080&&T*1.08<(pw.tceil||9999)){pw.tup=true;Hc.tall=Math.min(1080,Math.round(T*1.08/10)*10);pw.wait=5;pw.skip=2;keepQ();Hc.size(...last)}else if(Hc.scale<TOP&&Hc.scale*1.07<pw.ceil&&T>=1080){pw.up=true;Hc.scale=Math.min(TOP,Hc.scale*1.07);Hc.fit();keepQ()}}}
    else{pw.low=0;if(++pw.good>=5&&!pw.wait&&Hc.scale<TOP&&Hc.scale*1.07<pw.ceil){pw.good=0;pw.up=true;Hc.scale=Math.min(TOP,Hc.scale*1.07);Hc.fit()}else if(pw.good>=5)pw.up=false}};Hc.pace=pace;
  const keepQ=()=>{if(low&&!Hc.fixed&&!Hc.freeze)try{localStorage.setItem('raw.sc.q',JSON.stringify({v:2,r:Hc.rung,top:pw.top??Hc.top0??-1,at:Date.now()}))}catch(e){}};
  const setRung=(i,keep=true)=>{i=Math.max(0,Math.min(LAD.length-1,i));const ch=LAD[i][0]!==(Hc.tall||1080);Hc.rung=i;Hc.tall=LAD[i][0];Hc.scale=LAD[i][1];if(ch){pw.skip=2;Hc.size(...last)}else Hc.fit();if(keep)keepQ()};Hc.setRung=i=>setRung(i,false);
  Hc.setQ=(tall,s)=>{Hc.tall=tall;Hc.scale=s;pw.ceil=9;pw.tceil=0;pw.good=pw.sum=pw.n=0;Hc.size(...last)};
  // for the phone test (raw/bench.js): which step a drawing target belongs to, and the sizes in use
  Hc.tname=q=>q===null?'file':q===main?'main':q===inn?'middle':tj.includes(q)?'join':q===sml?'small':q===ldr?'lens':chain.includes(q)||ups.includes(q)?'glare':q===lumT||adT.includes(q)?'meter':q.width===q.height&&q.width<=128?'around':'shadow';
  Hc.sizes=()=>({out:[w0,h0],scene:[W,Hh],middle:[IW,IH],scale:+Hc.scale.toFixed(3),tall:Hc.tall||1080,low,rung:Hc.rung??-1,nk:0});
  Hc.draw=(dt,run)=>{hear(dt,run);pace.dt+=dt;if(low&&!Hc.fixed&&pace.dt<.0305)return;dt=pace.dt;pace.dt=0;keepUp();plane.polish.value=DIAL.polish[1];plane.rlf.value=DIAL.relief[1];cam.updateMatrixWorld();if(!Hc.follow){cam.near=.12;cam.far=far;cam.updateProjectionMatrix()}
    {LN.th.value=S.run?S.th:.8;if(!S.run){const a=w0/h0,H2=Math.tan(cam.fov/114.59);LN.th.value=Math.atan(H2*Math.hypot(a,1));LN.tn.value.set(H2*a,H2)}LN.uBar.value=Hc.shot?LOOKS[Hc.shot.kind][look.night?"night":"day"].bar:S.run?DIAL.lens[1]:0;Hc.two=LN.uBar.value>.5&&LN.th.value>.9&&!Hc.noTwo;fitLens(LN)}
    Hc.ldt=dt;Hc.light();P0.copy(cam.projectionMatrix);nPV.multiplyMatrices(P0,cam.matrixWorldInverse);jn=jn%24+1;{const a=hal(jn,2),b=hal(jn,3);JO.set(a/W,b/Hh);JI.set(a/IW,b/IH)}
    cam.projectionMatrix.premultiply(sub.set(1,0,0,JO.x*2,0,1,0,JO.y*2,0,0,1,0,0,0,0,1));cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();Hc.scene();
    // this frame laid over the ones before it
    movers();
    {const Q=mJ.uniforms;Q.t.value=main.texture;Q.ti.value=inn.texture;Q.rs.value.set(W,Hh);Q.ri.value.set(IW,IH);if(!Hc.two)Q.inr.value=NOI;else Q.inr.value=INR;Q.h.value=tj[jt].texture;jt^=1;Q.iv.value.copy(nPV).invert();Q.cp.value.setFromMatrixPosition(cam.matrixWorld);if(jFirst||Hc.cut){tPV.copy(nPV);pMe.copy(me.matrixWorld);WH=WH||me.getObjectByName('steer');if(WH)pWh.copy(WH.matrixWorld)}Q.pv.value.copy(tPV);Q.km.value.copy(me.matrixWorld).invert().premultiply(pMe);
      // the wheel, its display and his hands move on their own, and shake: they are followed on their own too, or the numbers on the dash would smear
      if(WH){Q.wm.value.copy(WH.matrixWorld).invert().premultiply(pWh);pWh.copy(WH.matrixWorld)}else Q.wm.value.copy(Q.km.value);Q.rst.value=jFirst||Hc.cut?1:0;pass(mJ,tj[jt]);tPV.copy(nPV);pMe.copy(me.matrixWorld);jFirst=false}const seen=tj[jt].texture;
    if(Hc.plain){mP.uniforms.t.value=Hc.dbg===2?main.texture:Hc.dbg===3?inn.texture:seen;mP.uniforms.ev.value=Hc.pev??1.2;pass(mP,null);return}
    const c=k=>DIAL[k][1]*(look.k?.[k]??1),still=calm?0:1;let src=seen;
    if(Hc.still&&Hc.mv){pPV.copy(cam.projectionMatrix).multiply(mvT.multiplyMatrices(Hc.mv,cam.matrixWorld).invert())}else{Hc.mv??=new THREE.Matrix4();if(Hc.pw)Hc.mv.copy(cam.matrixWorld).invert().premultiply(Hc.pw);Hc.pw??=new THREE.Matrix4();Hc.pw.copy(cam.matrixWorld)}
    if(aFirst){pPV.copy(nPV)}
    {const Q=mS.uniforms;Q.iv.value.copy(nPV).invert();Q.pv.value.copy(pPV);Q.cp.value.setFromMatrixPosition(cam.matrixWorld);const sl=Hc.shot?LOOKS[Hc.shot.kind][look.night?"night":"day"]:null;Hc.sl=sl;if(!Hc.still)Hc.bdt=dt;Q.uEd.value=c('edgeblur');Q.amt.value=Hc.cut?0:c('blur')*still*clamp((sl?sl.blur:SHUTTER??look.shutter??.0100)/Math.max(Hc.bdt??dt,.004),0,1.4);}if(!Hc.still){pPV.copy(nPV);Hc.cut=false}else S.t+=dt;
    let s=src,sw=tj[0].width,sh=tj[0].height;for(const[i,t]of chain.entries()){mD.uniforms.t.value=s;mD.uniforms.px.value.set(1/sw,1/sh);mD.uniforms.thr.value=i?0:.9;pass(mD,t);s=t.texture;sw=t.width;sh=t.height}
    for(let i=chain.length-2;i>=0;i--){mU.uniforms.t.value=i===chain.length-2?chain[i+1].texture:ups[i+1].texture;mU.uniforms.t2.value=chain[i].texture;mU.uniforms.px.value.set(1/chain[i+1].width,1/chain[i+1].height);mU.uniforms.k.value=.60;pass(mU,ups[i])}
    mL.uniforms.t.value=src;pass(mL,lumT);mA.uniforms.t.value=lumT.texture;mA.uniforms.t2.value=adT[ai].texture;mA.uniforms.k.value=aFirst||Hc.meter?1:1-Math.exp(-dt*1.15);ai^=1;pass(mA,adT[ai]);aFirst=false;Hc.meter=false;
    {const Q=mS.uniforms;Q.t.value=src;Q.gl.value=ups[0].texture;Q.stk.value=chain[1].texture;Q.ex.value=adT[ai].texture;Q.uFr.value=c('fringe');Q.uGl.value=c('glare');Q.uSm.value=c('smudge');Q.uAuto.value=c('auto');Q.uNo.value=c('noise');Q.uPu.value=c('punch');Q.ev.value=c('ev')+(look.ev||0);Q.uVi.value=c('vig');Q.uCe.value=c('centre');Q.uSo.value=c('soft');Q.uSa.value=c('sat');Q.uWa.value=c('warm');if(Hc.shot&&Hc.sl){const l=Hc.sl;Q.uFr.value=l.fr;Q.uGl.value=l.gl;Q.uSm.value=0;Q.uNo.value=l.no;Q.ev.value=l.ev+(look.ev||0);Q.uPu.value=l.pu}Q.tm.value=S.t%61;wob.forEach(([a,b,w,p],i)=>Q.wob.value[i].set(a*S.j*c('wobble')*still*(S.run?1:0),b*S.j*c('wobble')*still*(S.run?1:0),w,p));pass(mS,ldr);mQ.uniforms.t.value=ldr.texture;pass(mQ,sml)}
    if(mR&&!Hc.shot){const Q=mR.uniforms;Q.t.value=ldr.texture;Q.ts.value=sml.texture;Q.tm.value=(S.t||0)%600;Q.sp.value=clamp(Math.hypot(K.vx,K.vy)/16,0,1);pass(mR,wetT)}
    {const Q=mF.uniforms;Q.t.value=mR&&!Hc.shot?wetT.texture:ldr.texture;Q.ts.value=sml.texture;Q.uSh.value=Hc.shot?Hc.sl.sh:c('sharp');Q.uCr.value=Hc.shot?Hc.sl.cr:c('crush');Q.uGr.value=c('grain');Q.uGs.value=c('gsize');Q.uCe.value=c('centre');Q.uSo.value=c('soft');Q.tm.value=S.t%61;Q.fast.value=S.run?clamp(Math.hypot(K.vx,K.vy)/14,0,1)*.6+Math.min(.4,Math.abs(S.vlook)*.4):0;pass(mF,null)}};
  // the sound is made as an open circuit sounds (voice.js); nothing here gets in its way. No music, and no arcade chimes
  if(tune){tune.play=()=>{};tune.on=false}const hear=()=>{};
  if(snd){const cue=snd.cue.bind(snd);snd.cue=(n,v)=>/^(lap|best|grand|void)$/.test(n)?false:cue(n,v)}
  Hc.mic=()=>null;Hc.S=S;Hc.wh=()=>[w0,h0];Hc.ad=()=>adT[ai];Hc.lum=lumT;Hc.plane=plane;
  return Hc}
