// what he sees of himself: the front of the kart, the wheel, his gloves, arms and legs
import * as THREE from 'three';
import {model} from './pack.js';
import {C} from './conditions.js'; const WET=!!C?.wet;
// how far the water on him has crept back, in metres: grows as the wheels roll
const CREEP={value:0};
const V3=THREE.Vector3,Q4=THREE.Quaternion,M='raw/models/';
export const COCKV=`#include <common>
#include <skinning_pars_vertex>
varying vec3 vP,vN,vO;varying vec2 vU;${WET?'varying vec3 vQ;':''}
void main(){vU=uv;vO=position;${WET?'vQ=position*length(modelMatrix[0].xyz);':''}
#include <skinbase_vertex>
#include <beginnormal_vertex>
#include <skinnormal_vertex>
#include <begin_vertex>
#include <skinning_vertex>
vec4 w=modelMatrix*vec4(transformed,1.);vP=w.xyz;vN=mat3(modelMatrix)*objectNormal;gl_Position=projectionMatrix*viewMatrix*w;}`;
// Rain on him and the kart. Beads are little domes on a grid fixed to each part (they sit still); runs are thin trails on whatever faces up, sliding back with the distance covered.
// Hard things go a touch darker and glossy, rubber black and shiny, cloth darker in soaked patches and never shiny
const WETF=`
uniform float wr;varying vec3 vQ;   // the point on the part in metres, whatever units its file is in
float h3(vec3 p){p=fract(p*.3183099+vec3(.11,.27,.43));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
// height of the water standing at q: drops of many sizes, about one cell in three holding one
float drop_(vec3 q,float cell,float keep){vec3 p=q/cell,i=floor(p),f=fract(p)-.5;float h=h3(i);if(h<keep)return 0.;vec3 o=vec3(h3(i+7.1),h3(i+3.7),h3(i+9.3))-.5;float R=.20+.26*h3(i+5.9),r=length(f-o*(.9-2.*R))/R;return r<1.?sqrt(1.-r*r)*R*cell:0.;}
float vn_(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
`,WETK=`{vec3 q=mat3(.00,.80,.60,-.80,.36,-.48,-.60,-.48,.64)*vQ;float px=length(fwidth(q));
if(cloth>.5){float s=smoothstep(.40,.68,vn_(q*13.)*.65+vn_(q*41.)*.35);c*=mix(.88,.57,s);}
else{float lum=dot(c,vec3(.3,.6,.1)),rubber=scr<.5?(1.-smoothstep(.10,.20,lum))*(1.-smoothstep(.2,.6,o.b)):0.;
c*=scr>.5?1.:mix(.84,.62,rubber);o.g=mix(o.g*.55,.14,rubber);
float near=1.-smoothstep(1.6,2.8,d),hw=0.;
if(near>0.){float a=1.-smoothstep(.0022,.0048,px),b=1.-smoothstep(.0011,.0026,px);
if(a>0.)hw=drop_(q,.0105,.66)*a;if(b>0.)hw=max(hw,drop_(q+3.17,.0052,.55)*b);
// trails: long along the kart, narrow across it
vec2 k=vP.xz-kp.xz;vec3 L=vec3(dot(k,kt.zw),vP.y-kp.y,dot(k,vec2(-kt.w,kt.z)));float up=smoothstep(.35,.8,g.y)*smoothstep(.85,1.05,d)*(1.-step(.5,scr));
if(up>0.){float lane=floor(L.z/.016),h=h3(vec3(lane,3.,5.));if(h>.45){float s=fract((L.x+wr*(.5+h))/(.11+.16*h)+h*7.),z=fract(L.z/.016)-.5-.25*sin((L.x+wr*(.5+h))*47.+h*40.),tail=smoothstep(.0,.55,s)*smoothstep(.72,.62,s),ww=(.05+.09*s*s)*(1.+1.2*smoothstep(.54,.66,s));hw=max(hw,up*b*.0011*tail*max(0.,1.-z*z/(ww*ww)));}}
hw*=near;}
if(hw>0.){o.g=mix(o.g,.07,smoothstep(0.,.0006,hw));}
// the drop stands proud: its sides catch the sky and the dark in turn
vec3 sx=dFdx(vP),sy=dFdy(vP),r1=cross(sy,n),r2=cross(n,sx);float det=dot(sx,r1);vec2 dh=clamp(vec2(dFdx(hw),dFdy(hw))*(scr>.5?.45:1.15),-.003,.003);
if(abs(det)>1e-12){vec3 gr=sign(det)*(dh.x*r1+dh.y*r2),nn=normalize(abs(det)*n-gr);
// a small bright point high on each drop, a darker foot under it
float t=clamp(dot(nn-n,normalize(vec3(.25,1.,.15))),-1.,1.),in_=smoothstep(.0002,.0012,hw);c*=1.+min(t,0.)*(scr>.5?.2:.75)*in_;lit_+=vec3(.30,.33,.37)*pow(max(t,0.),1.4)*in_*(scr>.5?.3:1.);n=nn;}
// and the film over everything: the sky in it at a slant
lit_+=envS(reflect(-V,n),.08)*(.012+.16*pow(1.-clamp(dot(n,V),0.,1.),4.))*(scr>.5?.4:1.)*(1.-.5*rubber);}}
`;
// SHADE is supplied by the track: vec3 SHADE(P,n,g,V,c,ro,me,occ,d,cloth)
export const cockF=LIGHT=>`precision highp float;varying vec3 vP,vN,vO;varying vec2 vU;uniform sampler2D tc,tn,to,tw;uniform float has,cloth,glow,scr,wear;uniform vec3 col;uniform vec2 rm;
#ifdef OPEN
uniform float grip;
#endif
${LIGHT}${WET?WETF:''}
void main(){vec3 V=cameraPosition-vP;float d=length(V);V/=d;vec3 g=normalize(vN);if(dot(g,V)<0.)g=-g;vec3 n=g,c=col,o=vec3(1.,rm);
if(has>.5){c*=texture2D(tc,vU).rgb;o=texture2D(to,vU).rgb*vec3(1.,rm);vec3 m=texture2D(tn,vU).xyz*2.-1.;m.xy*=1.-.85*(1.-cloth)*smoothstep(1.6,2.6,c.b/max(c.r,.004));vec3 q0=dFdx(vP),q1=dFdy(vP);vec2 s0=dFdx(vU),s1=dFdy(vU);vec3 a=cross(q1,g),b=cross(g,q0),t=a*s0.x+b*s1.x,u=a*s0.y+b*s1.y;float k=max(dot(t,t),dot(u,u));if(k>0.){k=inversesqrt(k);n=normalize(t*(m.x*k)+u*(m.y*k)*FLIPY+g*m.z);}}
if(scr>.5){c=texture2D(tc,vU).rgb;o=vec3(1.,.09,0.);}vec3 lit_=c*glow;if(scr>1.5){lit_=pow(c,vec3(2.2))*glow;c=vec3(.045);o.g=.36;}
#ifdef OPEN
if(scr>2.5){vec3 q=texture2D(tc,vU).rgb;float gy=dot(q,vec3(.33));lit_=pow(q,vec3(2.2))*glow*.16;c=mix(vec3(.085,.10,.13),vec3(.40,.49,.55),smoothstep(.06,.70,gy))*(.80+.45*smoothstep(.1,.9,vU.y*.7+vU.x*.35)*(.6+.8*texture2D(nz,vU*.6+.2).b));o.g=.10;}
// the wheel's rim: black rubber with a fine dimple, polished where the hands go, and what is left of its maker's coloured lettering along the top
if(grip>.5){float rr=length(vO.xz*vec2(.80,1.)),e=smoothstep(.093,.099,rr);if(e>0.){float an=atan(vO.x,vO.z),w1=texture2D(nz,vec2(an*1.3,vO.y*9.)).g,w2=texture2D(nz,vec2(an*5.1+.3,rr*21.)).b,sd=smoothstep(.72,.80,abs(an));
vec2 q=vec2(an*.128,vO.y+rr)/.0032;q.x+=.5*floor(mod(q.y,2.));float px=fwidth(q.y),dm=length(fract(q)-.5);vec3 rb=mix(vec3(.150,.152,.160),vec3(.115,.108,.112),sd);rb*=.80+.42*w1;rb*=1.-.45*(1.-sd)*smoothstep(.42,.25,dm)*(1.-smoothstep(.3,.9,px));
float rough=mix(.42+.25*w2,.80,sd);float tp=smoothstep(.0,.006,vO.z-.108)*smoothstep(-.0035,-.0015,vO.y)*(1.-smoothstep(.0055,.0075,vO.y))*(1.-smoothstep(.30,.36,abs(an-.02)));float ch=smoothstep(.40,.46,texture2D(nz,vec2(an*2.9+.1,.37)).b)*smoothstep(.36,.42,texture2D(nz,vec2(an*7.,vO.y*22.)).g);rb=mix(rb,an>.03?vec3(.56,.58,.20):vec3(.62,.31,.15),tp*ch*.72*step(.24,fract(an*17.)));
c=mix(c,rb,e);o.g=mix(o.g,rough,e);o.b*=1.-e;n=normalize(mix(n,g,e*.85));}}
#endif
// finger marks, wiped film and hairline scratches on the wheel's black face and its glass: they change how it shines, not its colour
if(wear>0.){vec3 w=texture2D(tw,vec2(vO.x/.31+.5,vO.y/.20+.5)).rgb;float f=wear*(scr>.5?1.:smoothstep(.001,.004,vO.z)*(1.-smoothstep(.108,.116,abs(vO.x)))),s=w.g*f;
o.g=clamp(o.g-w.r*.36*f+w.b*.22*f*(1.-w.g),.17,1.);c+=vec3(.010,.0098,.0092)*w.b*f*(1.-w.g)+vec3(.030)*s;o.g=mix(o.g,.27,s*.8);n=normalize(n+s*.55*vec3(sin(w.b*44.),cos(w.b*71.),sin(w.b*27.+1.)));}
{vec3 dn=fwidth(n);o.g=sqrt(min(1.,o.g*o.g+min(.22,dot(dn,dn)*.35)));}
${WET?WETK:''}gl_FragColor=vec4(SHADE(vP,n,g,V,c,mix(clamp(max(o.g,.25*(1.-cloth)*step(scr,.5)),.06,1.),clamp(o.g,.06,1.),step(.5,o.b)),o.b,o.r,d,cloth)*(scr>1.5&&scr<2.5?.80:1.)+lit_,-d/64.);}`;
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
const FLAT=new THREE.DataTexture(new Uint8Array([128,128,255,255]),1,1);FLAT.needsUpdate=true;
const load=model;
/* Zach's own Honda Cadet (Ben's model: nose +z, left +x, wheel turning about its own y) turned and moved so that it answers to the same names as the
   hire kart: 'steer' at the wheel's hub in the wheel's own axes, 'dash_lcd' over the Alfano's glass, 'dash_leds' over its row of lights. */
const ZIP={dx:.213,gx:.1415};
export function fitZip(gl,low){
  const s=gl.scene,o=new THREE.Group(),n=k=>s.getObjectByName(k+'_LOD0');s.traverse(m=>{if(m.isMesh&&!m.material.roughnessMap)m.material.roughnessMap=m.material.metalnessMap});
  for(const c of[...s.children])if(/LOD[1-9]$/.test(c.name))s.remove(c);
  s.rotation.y=Math.PI/2;s.position.x=ZIP.dx;o.add(s);o.updateMatrixWorld(true);
  const w=n('Steering_Wheel'),hub=w.getWorldPosition(new V3()),qw=w.getWorldQuaternion(new Q4()),X=new V3(-1,0,0).applyQuaternion(qw),Y=new V3(0,0,1).applyQuaternion(qw),Zz=new V3(0,1,0).applyQuaternion(qw);
  const st=new THREE.Group();st.name='steer';st.position.copy(hub);st.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X,Y,Zz));o.add(st);o.updateMatrixWorld(true);st.attach(w);
  const face=(name,W,H,y,z)=>{const g=new THREE.PlaneGeometry(W,H);const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:0x05070a,roughness:.2}));m.name=name;m.position.set(0,y,z);st.add(m);return m};
  face('dash_lcd',.1040,.0380,.0600,.0304);face('dash_leds',.0520,.0062,.0853,.0312);
  for(const k of['wheel_fl','wheel_fr']){const d=new THREE.Object3D();d.name=k;o.add(d)}
  const fl=n('Steer_FL'),fr=n('Steer_FR'),wl=n('Wheel_FL'),wr=n('Wheel_FR'),ax=n('Rear_Axle'),a=new V3(),b=new V3(),rods=['L','R'].map(k=>[n('TieRod_'+k),n('TieInner_'+k),n('TieOuter_'+k)]).filter(r=>r.every(Boolean));let d=0;
  o.userData.roll=(lock,go)=>{d+=go*.121;fl.rotation.y=fr.rotation.y=lock;wl.rotation.x=wr.rotation.x=d/.1275;ax.rotation.x=d/.1398;o.updateMatrixWorld(true);for(const[r,i,u]of rods){i.getWorldPosition(a);u.getWorldPosition(b);r.parent.worldToLocal(a);r.position.copy(a);r.lookAt(b)}};
  return{scene:o};
}
export async function cockpit({kart,me,mat,low,suit}){
  const zip=kart==='zip',[K0,D_,L_]=await Promise.all([load(M+kart+'.glb'),load(M+(suit?'driver_zach'+(low?'_lo':''):'driver')+'.glb'),suit?load(M+'zach_legs.glb'):null]),K_=zip?fitZip(K0,low):K0,root=new THREE.Group();root.name='cockpit';
  const skin=(o,isCloth)=>{const m=o.material,t=m.map,f=x=>{if(x){x.colorSpace=THREE.NoColorSpace;x.anisotropy=low?4:12;x.needsUpdate=true}return x};
    o.material=mat({...(WET?{wr:CREEP}:{}),tc:{value:f(t)},tn:{value:f(m.normalMap)||FLAT},to:{value:f(m.roughnessMap||m.metalnessMap)},has:{value:t?1:0},cloth:{value:isCloth?1:0},glow:{value:0},scr:{value:0},wear:{value:0},tw:{value:null},col:{value:m.color.clone()},rm:{value:new THREE.Vector2(m.roughness,m.metalness)}});o.frustumCulled=false};
  const all=(g,c)=>g.traverse(o=>{if(o.isMesh)skin(o,c)});all(K_.scene,false);all(D_.scene,true);root.add(K_.scene,D_.scene);if(L_){all(L_.scene,true);root.add(L_.scene);for(const k of['glove_l','glove_r'])D_.scene.getObjectByName(k)?.traverse(o=>{if(o.isMesh)o.material.uniforms.col.value.setRGB(.80,.84,.79)})}
  const n=k=>root.getObjectByName(k),steer=n('steer'),fl=n('wheel_fl'),fr=n('wheel_fr'),q0=steer.quaternion.clone(),hub=steer.position.clone(),lcd=n('dash_lcd'),gl=n('glove_l'),gr=n('glove_r'),gq=gl.quaternion.clone(),old=gl.position.clone();
  // His hands hold the two grips and turn with the wheel, and the arm follows as one piece, the way it does in real helmet footage: the shoulder
  // stays put, the elbow hangs in the only ring it can reach, and of all the places on that ring he takes the one that leaves the wrist
  // straight, with the elbow in by the ribs. The palm slides a little round the rim to help. The fore-arm's twist is shared from elbow to wrist.
  const Z=new V3(0,0,1),Y=new V3(0,1,0),gx=zip?ZIP.gx:kart==='race'?.140:.135,gi=gq.clone().invert(),qz=new Q4(),qt=new Q4(),qg=new Q4(),qw=new Q4(),qe=new Q4(),qs=new Q4(),qa=new Q4(),qb=new Q4(),qi=new Q4();
  const clamp=(x,a,b)=>x<a?a:x>b?b:x;
  const arms=['l','r'].map((s,k)=>{const side=k?1:-1,a={side,S:n('shoulder_'+s),E:n('elbow_'+s),F1:n('fore1_'+s),F2:n('fore2_'+s),W:n('wrist_'+s),g:k?gr:gl};
    a.S0=a.S.position.clone();a.E0=a.S0.clone().add(a.E.position);a.fo=a.F1.position.clone().add(a.F2.position).add(a.W.position);a.W0=a.E0.clone().add(a.fo);a.l1=a.E.position.length();a.l2=a.fo.length();
    a.fn=a.fo.clone().normalize();a.up=a.E0.clone().sub(a.S0).normalize();const x=a.W.userData;a.h=new V3(...x.h);a.n=new V3(...x.n);a.l=new V3(...x.l);
    a.grip0=new V3(side*.135,0,0);a.grip=new V3(side*gx,0,0);a.wl=a.W0.clone().sub(old).applyQuaternion(gi);a.p0=a.E0.clone().sub(a.S0);a.S0.add(hub).sub(old);a.Sx=new V3();return a});
  const W=new V3(),E_=new V3(),S_=new V3(),d=new V3(),h=new V3(),nn=new V3(),ll=new V3(),v=new V3(),u=new V3(),G=new V3(),P0=new V3(),P1=new V3(),ax=new V3();let rA=0,rR=0;
  // the hand on the rim with the palm slid phi round it: where the wrist is, and the ring that the elbow can sit on
  const hold=(a,phi)=>{qg.copy(qt).multiply(qa.setFromAxisAngle(Y,phi*a.side));qw.copy(qg).multiply(gi);
    G.copy(a.grip).applyQuaternion(qt).add(hub);a.g.position.copy(G).sub(v.copy(a.grip0).applyQuaternion(qg));W.copy(a.wl).applyQuaternion(qg).add(a.g.position);
    h.copy(a.h).applyQuaternion(qw);nn.copy(a.n).applyQuaternion(qw);ll.copy(a.l).applyQuaternion(qw);
    ax.copy(W).sub(a.Sx);const L=ax.length(),D=Math.min(L,.995*(a.l1+a.l2));ax.multiplyScalar(1/L);S_.copy(W).addScaledVector(ax,-D);   // out of reach: the shoulder comes with it
    rA=(a.l1*a.l1-a.l2*a.l2+D*D)/(2*D);rR=Math.sqrt(Math.max(0,a.l1*a.l1-rA*rA));P0.copy(a.p0).addScaledVector(ax,-a.p0.dot(ax)).normalize();P1.crossVectors(ax,P0).multiplyScalar(a.side)};
  // the elbow swung sw round that ring (out is minus): how good is it?
  const elbow=(a,phi,sw)=>{E_.copy(S_).addScaledVector(ax,rA).addScaledVector(P0,rR*Math.cos(sw)).addScaledVector(P1,rR*Math.sin(sw));d.copy(E_).sub(W).normalize();
    const f=Math.atan2(d.dot(nn),-d.dot(h)),s=Math.asin(clamp(d.dot(ll),-1,1)),rib=Math.max(0,.155-E_.z*a.side);a.flex=f;a.dev=s;return f*f+1.5*s*s+.3*sw*sw+.45*phi*phi+45*rib*rib};
  const spin={v:0},hub0=hub.clone(),wb=(t,w)=>Math.sin(t*w)*.5+Math.sin(t*w*1.618+1.7)*.32+Math.sin(t*w*2.71+.4)*.18;
  // turn: angle of the wheel, positive to the left. lock: angle of the front wheels
  root.userData.pose=(turn,lock,roll)=>{
    // a kart has no springs: the wheel is never still in his hands. How much was measured off Ben's own film of the Honda at Clay Pigeon, frame by frame against the chassis: half a degree of twist and about a millimetre either way at speed, more over kerbs (the hire kart's is heavier and calmer)
    {const m=(root.userData.am||0)*(zip?1:.55),t=root.userData.at||0;turn+=m*.0155*wb(t,53);hub.set(hub0.x+m*.0011*wb(t,61),hub0.y+m*.0026*wb(t,71),hub0.z+m*.0018*wb(t,47));steer.position.copy(hub)}
    qz.setFromAxisAngle(Z,turn);qt.copy(q0).multiply(qz);steer.quaternion.copy(qt);
    for(const a of arms){
      // the shoulders turn a little with the wheel
      a.Sx.copy(a.S0);{const y=turn*.22,c=Math.cos(y),s=Math.sin(y),x=a.Sx.x+.10,z=a.Sx.z;a.Sx.x=x*c+z*s-.10;a.Sx.z=-x*s+z*c}
      // a smooth pick of the easiest, so that nothing ever jumps
      let n_=0,sp=0,ss=0;for(let i=-4;i<=4;i++){const p=i*.1;hold(a,p);for(let j=-5;j<=5;j++){const q=j*.16,w=Math.exp(-elbow(a,p,q)*70);n_+=w;sp+=w*p;ss+=w*q}}
      const p=n_>1e-30?sp/n_:0,q=n_>1e-30?ss/n_:0;hold(a,p);elbow(a,p,q);a.g.quaternion.copy(qg);a.phi=p;a.sw=q;
      // fore-arm: swung onto its new line, then the hand's roll shared out along it
      qe.setFromUnitVectors(a.fn,v.copy(W).sub(E_).normalize());qi.copy(qe).invert().multiply(qw);
      let r=2*Math.atan2(qi.x*a.fn.x+qi.y*a.fn.y+qi.z*a.fn.z,qi.w);r=Math.atan2(Math.sin(r),Math.cos(r));a.twist=r;
      u.copy(a.up).applyQuaternion(qe);qs.setFromUnitVectors(u,v.copy(E_).sub(S_).normalize()).multiply(qe);
      a.S.position.copy(S_);a.S.quaternion.copy(qs);a.E.quaternion.copy(qs).invert().multiply(qe);
      qa.setFromAxisAngle(a.fn,r/3);a.F1.quaternion.copy(qa);a.F2.quaternion.copy(qa);
      qb.copy(qe).multiply(qa).multiply(qa);a.W.quaternion.copy(qb).invert().multiply(qw)}
    spin.v-=roll;if(WET)CREEP.value=(CREEP.value+roll*.0016)%97;if(zip)K_.scene.userData.roll(lock,roll);else for(const w of[fl,fr])w.rotation.set(0,lock,spin.v,'YXZ')};
  if(zip&&!suit){const l=n('legs');if(l){l.position.y=hub.y-old.y;l.position.x=hub.x-old.x}}
  root.userData.arms=arms;
  // the wheel's black face is satin, not glossy: a lamp overhead must not grey it out
  if(kart!=='race'&&!zip){const wt=wheelWear(low);steer.traverse(o=>{const u=o.isMesh&&o.material.uniforms;if(!u?.rm)return;u.tw.value=wt;u.wear.value=o===lcd?.55:1;if(o!==lcd)u.rm.value.x*=1.3})}
  // the round light on the blue panel: a circle of green lights that shows the charge left
  if(/^bm/.test(kart)){const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d'),tx=new THREE.CanvasTexture(c);tx.colorSpace=THREE.NoColorSpace;tx.anisotropy=4;const N=16;let last=-1;
    const g=new THREE.RingGeometry(.0118,.0170,48,1),m=new THREE.Mesh(g,mat({...(WET?{wr:CREEP}:{}),tc:{value:tx},tn:{value:null},to:{value:null},has:{value:0},cloth:{value:0},glow:{value:2.6},scr:{value:2},wear:{value:0},tw:{value:null},col:{value:new THREE.Color(1,1,1)},rm:{value:new THREE.Vector2(.4,0)}}));
    const nz=new V3(-.8211,.5708,0),up=new V3(.5708,.8211,0);m.matrixAutoUpdate=false;m.matrix.makeBasis(new V3(0,0,1),up,nz).setPosition(.648-.5708*.043-.8211*.0236,.556-.8211*.043+.5708*.0236,0);m.frustumCulled=false;root.add(m);
    root.userData.charge=f=>{const n=Math.max(1,Math.ceil(f*N-1e-6));if(n===last)return;last=n;x.fillStyle='#050807';x.fillRect(0,0,256,256);x.lineCap='round';
      for(let i=0;i<N;i++){const a=-Math.PI/2+(i+.5)/N*Math.PI*2,h=.105,on=i<n;x.beginPath();x.arc(128,128,108,a-h,a+h);x.lineWidth=20;x.strokeStyle=on?'#17b04a':'#0c2415';x.stroke();if(on){x.beginPath();x.arc(128,128,108,a-h*.6,a+h*.6);x.lineWidth=9;x.strokeStyle='#8dffb0';x.stroke()}}tx.needsUpdate=true};root.userData.charge(1)}
  root.userData.lcd=lcd;root.userData.leds=n('dash_leds');root.userData.pose(0,0,0);me.add(root);return root}
// the live screen on the race kart's dash
export function dashScreen(lcd){const c=document.createElement('canvas');c.width=384;c.height=216;const x=c.getContext('2d'),tx=new THREE.CanvasTexture(c);tx.colorSpace=THREE.NoColorSpace;tx.flipY=false;const u=lcd.material.uniforms;u.tc.value=tx;u.has.value=0;u.scr.value=1;u.glow.value=.02;let last='';
  return{tx,draw({lap,last:l,best,n,delta}){const k=[lap,l,best,n,delta].join();if(k===last)return;last=k;x.fillStyle='#6f8286';x.fillRect(0,0,384,216);x.fillStyle='#10191e';x.font='600 34px Archivo,Arial';x.fillText(l||'--.--',18,44);x.textAlign='right';x.fillText(best||'--.--',366,44);x.font='700 74px Archivo,Arial';x.textAlign='center';x.fillText(lap,192,136);x.font='600 30px Archivo,Arial';x.textAlign='left';x.fillText(delta||'',18,196);x.textAlign='right';x.fillText(String(n||''),366,196);x.textAlign='left';tx.needsUpdate=true}}}
