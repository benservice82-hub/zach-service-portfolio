// TeamSport Bournemouth: the building, the floor, the wooden upper deck and everything that stands in them. Measured from TeamSport's own walk round the
// track. Plan units are survey steps, sixteen to nearly a metre; m() turns them into metres. All of it is drawn here from numbers, with plain lettering.
import * as THREE from 'three';
import {Pool,keeper} from './lod.js?v=db24f574';
import {ground} from './floor.js?v=db24f574';
import {dress} from './pits.js?v=db24f574';
import * as N8 from './night.js?v=db24f574';
// night: null by day, else the lamps that are lit (from data/bm-lamps.json)
export function hall({scene,J,T,D,touch,night=null}){
const k=J.k,H=J.H,N=D.n,X=u=>u*k-36,Z=v=>v*k-25,rr=(u,v)=>[u*.9945+v*.1044,v*.9945-u*.1044],C=c=>new THREE.Color(c),clamp=(x,a,b)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t;
let sd=9;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;
const cv=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return[c,c.getContext('2d')]};
// ---------- the green light tubes: [plan x, plan y, foot, top]
const tubes=[];for(let i=0;i<9;i++)tubes.push([440+i*38,5,.75,2.05]);for(let i=0;i<5;i++)tubes.push([100+i*38,5,.7,1.95]);for(const u of[305,272,239,204,162,123])tubes.push([u,772,.7,2.1]);
for(const u of[770,808,846,880])tubes.push([u,692,.8,2.1]);for(const u of[575,612,650])tubes.push([u,668,.8,2.1]);for(let i=0;i<6;i++)tubes.push([92+i*34,675,H+.7,H+1.9]);
tubes.push([866,519,.95,2.15]);
const TB=tubes.map(([x,y,a,b])=>({x:X(x),z:Z(y),a,b}));
const LB=[];for(let j=0;j<11;j++)for(const[u,y,w]of[[430,6.6,.62],[520,7.9,.5],[700,7.9,.5],[790,6.6,.62],[135,6.4,.5],[280,6.4,.5]])LB.push([X(u),y,Z(44+j*86.5),w]);if(night){LB.length=0;for(const h of night)LB.push([h.x,h.y,h.z,h.t==='strip'?.40:h.t==='deck'?.34:.42])}const lit=(u,j)=>!night||night.some(h=>h.t!=='strip'&&h.u===u&&h.j===j);
const ST=[];for(let i=0;i<22;i++)ST.push([110+(i%4)*62+(i%3)*8,60+Math.floor(i/4)*112+(i%2)*40]);
// ---------- paint for the two floors, looked at from above
const inDeck=(()=>{const P=J.deck.map(([x,y])=>[x,-y]);return(x,z)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const[a,b]=P[i],[d,e]=P[j];if((b>z)!==(e>z)&&x<(d-a)*(z-b)/(e-b)+a)c=!c}return c}})();
const sheet=(x0,z0,w,h,s)=>{const[c,x]=cv(Math.round(w*s),Math.round(h*s));x.scale(s,s);x.translate(-x0,-z0);x.lineCap='round';x.lineJoin='round';return{c,x,x0,z0,w,h}};
const tex=S=>{const t=new THREE.CanvasTexture(S.c);t.flipY=false;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=touch?4:12;return t};
const G=sheet(-33,-29,67,59,touch?32:52),W=sheet(-33,-27,36,46,touch?38:64),pt=(i,o)=>{const p=T.pos(i,o);return[p.x,-p.y]};
const GR=ground({X,Z,D,T,touch,k,rnd});
const ply=i=>D.ply[((Math.round(i)%N)+N)%N];
{const x=G.x;x.fillStyle='#82807f';x.fillRect(-33,-29,67,59);
 for(let i=0;i<420;i++){const a=rnd()*67-33,b=rnd()*59-29,r=.4+rnd()*3;x.globalAlpha=.05+rnd()*.10;x.fillStyle=rnd()<.5?'#b3b0ab':'#5f5c5e';x.beginPath();x.ellipse(a,b,r,r*(.25+rnd()*.7),rnd()*3,0,7);x.fill()}
 // old paint showing through: blue, and big worn yellow patches with straight edges
 const poly=(P,c,a)=>{x.globalAlpha=a;x.fillStyle=c;x.beginPath();P.map(q=>rr(...q)).forEach(([u,v],i)=>i?x.lineTo(X(u),Z(v)):x.moveTo(X(u),Z(v)));x.fill()};
 poly([[190,300],[270,300],[270,380],[190,376]],'#a08e66',.35);poly([[600,430],[690,410],[700,470],[610,500]],'#4a86bf',.55);poly([[760,600],[860,610],[850,690],[760,700]],'#5a88b4',.42);poly([[400,300],[450,300],[445,420],[405,420]],'#a59f95',.35);
 for(let i=0;i<46;i++){const a=rnd()*950+10,b=rnd()*800+30,s=4+rnd()*15;x.globalAlpha=.35;x.fillStyle=['#6f8aa3','#a7966c','#5a5759','#b9b5ae'][i%4];x.beginPath();for(let j=0;j<7;j++){const t=j/7*6.283,r=s*(.5+rnd()*.6);x.lineTo(X(a+Math.cos(t)*r*1.6),Z(b+Math.sin(t)*r))}x.fill()}
 // slab joints and cracks
 x.globalAlpha=.75;const crack=(a,b,c,d,w,j)=>{x.strokeStyle='#2b282c';x.lineWidth=w;x.beginPath();const n=Math.ceil(Math.hypot(c-a,d-b)/.35);for(let i=0;i<=n;i++){const t=i/n;x.lineTo(lerp(a,c,t)+(rnd()-.5)*j,lerp(b,d,t)+(rnd()-.5)*j)}x.stroke()};
 for(let i=0;i<60;i++){const a=rnd()*60-29,b=rnd()*52-26,t=rnd()*6.3,l=1+rnd()*4;crack(a,b,a+Math.cos(t)*l,b+Math.sin(t)*l,.016,.16)}
 // where the paint has lifted: ragged pale scabs, dark pits and scrapes
 for(let i=0;i<(touch?900:2200);i++){const a=rnd()*62-30,b=rnd()*57-28,r=.02+rnd()**3*.26;x.globalAlpha=.35+rnd()*.4;x.fillStyle=rnd()<.62?'#4b484b':'#aaa69f';x.beginPath();const t0=rnd()*6;for(let j=0;j<8;j++){const t=t0+j/8*6.283,q=r*(.35+rnd()*.95);x.lineTo(a+Math.cos(t)*q*1.8,b+Math.sin(t)*q)}x.fill()}
 for(let i=0;i<240;i++){const a=rnd()*62-30,b=rnd()*57-28,t=rnd()*6.3,l=.3+rnd()*1.6;x.globalAlpha=.25;x.strokeStyle=rnd()<.6?'#4a474a':'#b5b2ab';x.lineWidth=.012+rnd()*.03;x.beginPath();x.moveTo(a,b);x.lineTo(a+Math.cos(t)*l,b+Math.sin(t)*l);x.stroke()}
 // yellow lines from the hall's days as a workshop
 x.globalAlpha=.7;x.strokeStyle='#c9a94e';x.lineWidth=.09;for(const[a,b,c,d]of[[395,250,455,262]]){x.beginPath();const p=rr(a,b),q=rr(c,d);x.moveTo(X(p[0]),Z(p[1]));x.lineTo(X(q[0]),Z(q[1]));x.stroke()}
 // rubber and grime where the karts go
 for(let i=0;i<(touch?700:1300);i++){let s=rnd()*N;if(ply(s))continue;const cur=Math.abs(D.line[(Math.floor(s)+6)%N]-D.line[Math.floor(s)]),L=4+rnd()*18,o=T.at(D.line,s)+(rnd()+rnd()-1)*1.5,dr=(rnd()-.5)*.05;x.globalAlpha=.05+rnd()*.12;x.strokeStyle=rnd()<.75?'#3f3c40':'#c4c1bc';x.lineWidth=.03+rnd()*.12;x.beginPath();for(let j=0;j<=L;j+=1.5){if(ply(s+j))break;const f=T.at(D.line,s+j)-T.at(D.line,s);x.lineTo(...pt(s+j,o+f+dr*j))}x.stroke()}
 // a strip of ply let into the floor across the lane before the hairpin, its joints and a black repair
 {const Q=[[214,448],[326,446],[328,476],[216,474]];x.globalAlpha=1;x.fillStyle='#a69786';x.beginPath();Q.forEach(([u,v],i)=>i?x.lineTo(X(u),Z(v)):x.moveTo(X(u),Z(v)));x.fill();x.save();x.clip();for(let i=0;i<150;i++){const u=212+rnd()*118,v=442+rnd()*38,l=6+rnd()*26;x.globalAlpha=.10+rnd()*.22;x.strokeStyle=rnd()<.6?'#5b4a40':'#c6b19c';x.lineWidth=.02+rnd()*.06;x.beginPath();x.moveTo(X(u),Z(v));x.lineTo(X(u-2+rnd()*4),Z(v+l));x.stroke()}x.globalAlpha=.8;x.fillStyle='#2f2b2b';x.beginPath();x.ellipse(X(284),Z(451),.32,.24,0,0,7);x.fill();x.restore();x.globalAlpha=.85;x.strokeStyle='#2c2728';x.lineWidth=.035;for(const[a,b]of[[0,1],[3,2]]){x.beginPath();for(let i=0;i<=22;i++){const t=i/22;x.lineTo(X(lerp(Q[a][0],Q[b][0],t))+(rnd()-.5)*.07,Z(lerp(Q[a][1],Q[b][1],t))+(rnd()-.5)*.07)}x.stroke()}for(const u of[250,288]){x.beginPath();x.moveTo(X(u),Z(447));x.lineTo(X(u),Z(475));x.stroke()}}
 GR.paint(x);
 // grid boxes and the line
 x.globalAlpha=.92;x.strokeStyle='#e9e7e2';x.lineCap='butt';x.lineWidth=.11;for(let j=0;j<12;j++){const s=N-7-j*7.6,sd_=j%2?1:-1,a=sd_*.75-.65+.35,b=a+1.3,out=sd_>0?b:a;x.beginPath();x.moveTo(...pt(s,sd_>0?a:b));x.lineTo(...pt(s,out));x.lineTo(...pt(s-1.1,out));x.stroke()}
 x.lineWidth=.14;x.beginPath();x.moveTo(...pt(0,T.at(D.l,0)));x.lineTo(...pt(0,-T.at(D.r,0)));x.stroke();x.globalAlpha=1}
{const x=W.x;x.fillStyle='#a8937f';x.fillRect(-33,-27,36,46);
 for(let a=-33,i=0;a<3;a+=1.22,i++)for(let b=-27-(i%2)*1.22;b<19;b+=2.44){x.globalAlpha=.20;x.fillStyle=['#c4ae99','#8f7d6e','#b39d89','#9a897b','#b9a593'][Math.floor(rnd()*5)];x.fillRect(a,b,1.22,2.44);x.globalAlpha=.10;x.strokeStyle='#6a5141';x.lineWidth=.02;for(let g=0;g<9;g++){const q=a+rnd()*1.2;x.beginPath();x.moveTo(q,b);x.bezierCurveTo(q+.05,b+.8,q-.06,b+1.6,q+.03,b+2.44);x.stroke()}
  x.globalAlpha=.5;x.strokeStyle='#4b3a31';x.lineWidth=.014;x.strokeRect(a,b,1.22,2.44)}
 // black tyre marks: this is where the karts bite
 for(let i=0;i<(touch?1500:3000);i++){const s=D.marks[0]-4+rnd()*(D.marks[3]-D.marks[0]+6),L=4+rnd()*22,o=T.at(D.line,s)+(rnd()+rnd()-1)*2.3,dr=(rnd()-.5)*.07;x.globalAlpha=.06+rnd()**2*.26;x.strokeStyle=rnd()<.86?'#241d1f':'#d0b49c';x.lineWidth=.015+rnd()**2*.10;x.beginPath();for(let j=0;j<=L;j+=1.5){if(s+j>D.marks[3]+1)break;const f=T.at(D.line,s+j)-T.at(D.line,s);x.lineTo(...pt(s+j,o+f+dr*j))}x.stroke()}
 x.globalAlpha=.95;x.strokeStyle='#d9cfb4';x.lineCap='butt';x.lineWidth=.16;for(const i of[D.marks[0]-.6,D.marks[3]+.6]){x.beginPath();x.moveTo(...pt(i,T.at(D.l,i)));x.lineTo(...pt(i,-T.at(D.r,i)));x.stroke()}x.globalAlpha=1}
// how dark it is under the deck, and the grime along the foot of every barrier
const mk=(()=>{const n=512,[c,x]=cv(n,n),f=(a,b)=>[(a+33)/67*n,(b+29)/59*n];x.fillStyle='#000';x.fillRect(0,0,n,n);x.filter='blur(5px)';x.fillStyle='#f00';x.beginPath();J.deck.forEach(([a,b],i)=>i?x.lineTo(...f(a,-b)):x.moveTo(...f(a,-b)));x.fill();x.filter='none';
 const[c2,y]=cv(n,n);y.fillStyle='#000';y.fillRect(0,0,n,n);y.strokeStyle='#fff';y.lineWidth=6;y.filter='blur(2px)';for(const b of J.bars)if(b.l!==4){y.beginPath();b.p.forEach((p,i)=>{const q=f(p[0],-p[1]);i?y.lineTo(...q):y.moveTo(...q)});y.stroke()}
 const[c3,y3]=cv(n,n);y3.fillStyle='#000';y3.fillRect(0,0,n,n);y3.strokeStyle='#fff';y3.lineWidth=5;y3.filter='blur(2px)';for(const b of J.bars)if(b.l!==1){y3.beginPath();b.p.forEach((p,i)=>{const q=f(p[0],-p[1]);i?y3.lineTo(...q):y3.moveTo(...q)});y3.stroke()}
 const A=x.getImageData(0,0,n,n).data,B=y.getImageData(0,0,n,n).data,E=y3.getImageData(0,0,n,n).data,o=new Uint8Array(n*n*4);for(let i=0;i<n*n;i++){o[i*4]=A[i*4];o[i*4+1]=B[i*4];o[i*4+2]=E[i*4];o[i*4+3]=255}
 const t=new THREE.DataTexture(o,n,n,THREE.RGBAFormat);t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;return t})();
const soft=(()=>{const n=256,o=new Uint8Array(n*n);const L=[[4,.5],[9,.28],[21,.22]].map(([f,a])=>{const g=[...Array(f*f)].map(rnd);return(u,v)=>{const x=u*f,y=v*f,i=Math.floor(x),j=Math.floor(y),s=t=>t*t*(3-2*t),a_=s(x-i),b_=s(y-j),G_=(p,q)=>g[((q%f)+f)%f*f+((p%f)+f)%f];return a*((G_(i,j)*(1-a_)+G_(i+1,j)*a_)*(1-b_)+(G_(i,j+1)*(1-a_)+G_(i+1,j+1)*a_)*b_)}});
 for(let j=0;j<n;j++)for(let i=0;i<n;i++)o[j*n+i]=255*L.reduce((s,f)=>s+f(i/n,j/n),0);const t=new THREE.DataTexture(o,n,n,THREE.RedFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t})();
// ---------- shaders. Nothing here takes light from the scene: the hall is lit the same all day, so it is painted lit
const NT=touch?7:14,NL=touch?6:11,U={lb:{value:[...Array(NL)].map(()=>new THREE.Vector4(0,-99,0,0))},mk:{value:mk},soft:{value:soft},tb:{value:[...Array(NT)].map(()=>new THREE.Vector4(0,0,-99,0))},FC:{value:new THREE.Color(night?'#0a1022':'#2b2f3b')},...(night?N8.U:{}),time:{value:0}};
const FOG='float fd=length(vP-cameraPosition);c=mix(c,FC,smoothstep(26.,95.,fd)*.55);',MASK='texture2D(mk,vec2((vP.x+33.)/67.,(vP.z+29.)/59.))';
const floorMat=(S,wood)=>new THREE.ShaderMaterial({uniforms:{...U,map:{value:tex(S)},hm:{value:GR.tex}},side:THREE.DoubleSide,vertexShader:'varying vec3 vP;varying vec3 vN;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vN=normal;gl_Position=projectionMatrix*viewMatrix*w;}',
fragmentShader:`varying vec3 vP,vN;uniform sampler2D map,mk,soft,hm;uniform vec4 tb[${NT}],lb[${NL}];uniform vec3 FC;
${night?N8.GLSL+N8.HUE:''}
void main(){vec2 uv=vec2((vP.x-(${S.x0.toFixed(2)}))/${S.w.toFixed(2)},(vP.z-(${S.z0.toFixed(2)}))/${S.h.toFixed(2)});vec3 c=texture2D(map,uv).rgb;vec4 q=${MASK};
vec3 V=vP-cameraPosition;float d=length(V);V/=d;float near=1.-smoothstep(9.,24.,d);
float g=texture2D(soft,vP.xz*${wood?'vec2(1.9,.10)':'.37'}).r-.5,g2=texture2D(soft,vP.xz*${wood?'vec2(.09,.7)':'1.7'}+.3).r-.5;c*=1.+${wood?'.55*g*near+.25*g2*near':'.16*g+.10*g2*near+.14*(texture2D(soft,mat2(.6,.8,-.8,.6)*vP.xz*4.3).r-.5)*near'};
${wood?'':'{mat2 rt=mat2(.8,.6,-.6,.8);float pt=texture2D(soft,rt*vP.xz*2.3+.13).r,hl=texture2D(soft,rt*(vP.xz+vec2(.018,.014))*2.3+.13).r;c*=1.+clamp((pt-hl)*1.5,-.07,.07)*near;float ch=texture2D(soft,vP.xz*1.3+.4).r;c=mix(c,c*.74,smoothstep(.70,.72,ch*.55+pt*.45)*near);c=mix(c,c*1.13,smoothstep(.31,.295,ch*.6+pt*.4)*near);}'}
${wood?'float rgh=0.,spk=0.;vec2 gr=vec2(0.);':`float near3=1.-smoothstep(5.,17.,d);vec2 huv=vec2((vP.x+33.)/67.,(vP.z+29.)/59.),ex=vec2(1./${(67*GR.res).toFixed(1)},0.),ez=vec2(0.,1./${(59*GR.res).toFixed(1)});vec4 hm0=texture2D(hm,huv);float rgh=hm0.g;vec2 gr=vec2(texture2D(hm,huv+ex).r-texture2D(hm,huv-ex).r,texture2D(hm,huv+ez).r-texture2D(hm,huv-ez).r);
// relief: every edge catches the light on one side and is dark on the other, and the paint itself is pebbled
c*=1.+clamp(dot(gr,vec2(-1.5,-1.9)),-.42,.38)*(1.-smoothstep(10.,30.,d));vec2 P7=mat2(.8,.6,-.6,.8)*vP.xz;float p0=texture2D(soft,P7*5.1).r,p1=texture2D(soft,P7*5.1+vec2(.012,.009)).r,p2=texture2D(soft,P7*13.+.37).r-.5;float spk=(p0-p1)*7.+p2*1.1;c*=1.+clamp((p0-p1)*2.2,-.10,.10)*near3+p2*(.10+.55*rgh)*near3;float dip=texture2D(soft,P7*.9+.21).r;c*=1.-.13*smoothstep(.62,.45,dip)*near;`}
float dk=${wood?'0.':'q.r'};c*=mix(vec3(1.),vec3(.52,.47,.45),dk);c*=1.-.45*${wood?'q.b':'q.g'};
${night?`{float L8=nShade(vP,nLight(vP,vec3(0.,1.,0.),0.)+.11);float y0=dot(c,vec3(.3,.59,.11));c=max(vec3(0.),mix(vec3(y0),c,${wood?'1.25':'1.12'}));vec3 hu=nHue(vP);c=c*nMood(nTone(L8),L8)+(c*${wood?'1.25':'1.55'}+.020)*hu;}`:''}
// a polished floor: lights in it are drawn out toward you and broken up by the wear
vec3 r=reflect(V,normalize(vN*sign(vN.y)));float wob=texture2D(soft,vP.xz*.55).r-.5,wb=texture2D(soft,vP.xz*2.3+.7).r-.5,w=wob*1.3+wb*.8+dot(gr,vec2(2.6,2.1))+spk*.10,fr=pow(1.-abs(V.y),2.2);vec2 h=normalize(V.xz),n=vec2(-h.y,h.x);
for(int i=0;i<${NL};i++){vec4 L=lb[i];float un=step(L.y,2.6);if(${wood?'un>.5':'abs(un-step(.45,q.r))>.5'})continue;vec2 e=L.xz-vP.xz;float l=length(e),al=dot(e,h);if(al<0.||l>34.)continue;float y=r.y/max(length(r.xz),.02)*l+vP.y,ac=dot(e,n),wd=L.w*(.75+.035*l),ed=.10+.012*l;
float a=1.-smoothstep(wd-ed,wd+ed,abs(ac+w*.34*(1.+l*.05))),v=smoothstep(L.y*.38,L.y*.62,y+wb*1.6)*(1.-smoothstep(L.y*1.12,L.y*1.75,y-wb*1.6));c=mix(c,mix(vec3(.90,.93,.97),vec3(1.,.87,.66),un),a*v*${wood?night?'.46':'.13':`mix(${night?'.62,.70':'.19,.26'},un)*`+'(1.-.62*rgh)*clamp(.62+.75*smoothstep(.42,.60,texture2D(soft,mat2(.8,.6,-.6,.8)*vP.xz*2.1).r)+spk*.55*near3,.15,1.9)'}*mix(.55,1.,fr)*(1.-smoothstep(20.,34.,l)));float sh=exp(-ac*ac/(wd*wd*5.))*v;c+=mix(vec3(.90,.95,1.),vec3(1.,.84,.6),un)*sh*${wood?night?'.085':'.030':night?'mix(.115,.13,un)':'mix(.055,.085,un)'}*(1.-smoothstep(16.,34.,l));}
for(int i=0;i<${NT};i++){vec2 e=tb[i].xy-vP.xz;float l=length(e),ac=dot(e,n);if(dot(e,h)<0.||l>26.)continue;float y=r.y/max(length(r.xz),.02)*l+vP.y;float a=1.-smoothstep(.10+.012*l,.17+.022*l,abs(ac+w*.16)),v=smoothstep(tb[i].z-1.0,tb[i].z-.2,y)*(1.-smoothstep(tb[i].w-.1,tb[i].w+1.3,y));c=mix(c,${night?'nTb+vec3(.06)':wood?'vec3(.20,.95,.42)':'vec3(.10,1.,.33)'},a*v*${wood?'.34':'.62*(1.-.5*rgh)*clamp(.72+.45*smoothstep(.42,.60,texture2D(soft,mat2(.8,.6,-.6,.8)*vP.xz*2.1).r)+spk*.35*near3,.2,1.4)'}*(1.-smoothstep(16.,26.,l)));c+=${night?'nTb*.42':'vec3(.02,.30,.09)'}*exp(-ac*ac*3.5)*v*.22*(1.-smoothstep(10.,26.,l));}
${FOG}gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}`});
// one paint for the whole building. kind: 0 plain, 1 brick, 2 barrier board, 3 deck underside, 4 roof, 5 hazard tape, 6 gives light, 7 window
const paint=new THREE.ShaderMaterial({uniforms:U,vertexColors:true,side:THREE.DoubleSide,vertexShader:'attribute float kind;varying vec3 vP,vN,vC;varying vec2 vU;varying float vK;void main(){vP=position;vN=normal;vC=color;vU=uv;vK=kind;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
fragmentShader:`varying vec3 vP,vN,vC;varying vec2 vU;varying float vK;uniform sampler2D mk,soft;uniform vec3 FC;uniform float time;
${night?N8.GLSL+N8.HUE:''}

float ln(float v,float p,float w){float f=fwidth(v);return (1.-smoothstep(w,w+f*1.4,abs(fract(v/p+.5)-.5)*p))*clamp(1.-f/(p*.35),0.,1.);}
void main(){int K=int(vK+.5);vec3 n=normalize(vN),V=cameraPosition-vP;if(dot(n,V)<0.)n=-n;float d=length(V);
float up=n.y,sh=up>.5?1.10:up<-.5?.58:.80+.24*step(0.,dot(n.xz,vec2(.8,.6)));vec3 c=vC;float s=texture2D(soft,vec2(vU.x*.05,vU.y*.09)).r-.5;
if(K==1){float rw=floor(vU.y/.15),a=vU.x+mod(rw,2.)*.225;float m=max(ln(vU.y,.15,.010),ln(a,.45,.010));c*=1.-.16*m;c*=1.+.10*s;c*=1.-.28*smoothstep(1.4,0.,vU.y)*step(.5,1.-step(5.,vP.y));}
else if(K==2){float t=vU.y;c*=1.+.28*smoothstep(.36,.40,t);float j=ln(vU.x,2.4,.012);c*=1.-.6*j;vec2 q=vec2(abs(fract(vU.x/1.2+.25)-.5)*1.2,abs(abs(t-.21)-.11));float w=fwidth(vU.x);c=mix(c,vec3(.62,.64,.66),(1.-smoothstep(.013,.013+w,length(q)))*step(w,.03));float sc=texture2D(soft,vec2(vU.x*.6,t*3.)).r;c=mix(c,vec3(.015),smoothstep(.60,.63,sc)*.35*step(t,.3));}
else if(K==3){float f=ln(vP.x,.34,.10);c*=1.-.45*f;c*=1.+.25*ln(vP.x+.12,.34,.02);}
else if(K==4){c*=1.-.22*ln(vU.y,1.45,.05);c*=1.-.10*ln(vU.x,1.07,.02);c*=1.+.14*s;}
else if(K==5){c=mix(vec3(.90,.68,.02),vec3(.012),step(.5,fract((vU.x+vU.y)/.42)));}
else if(K==7){float b=max(ln(vU.x,.42,.022),ln(vU.y,.40,.022));c=mix(${night?'vec3(.012,.016,.045)+vec3(.05,.06,.12)*step(.62,fract((vU.x*.8+vU.y)*.42))':'vec3(.80,.90,1.05)'},${night?'vec3(.05,.055,.085)':'vec3(.32,.36,.42)'},b);}
else if(K==8){float a=texture2D(soft,vec2(vU.x*.55+vP.y*.07,vU.y*1.9)).r,b=texture2D(soft,vec2(vU.x*1.7,vU.y*.45+.3)).r;float h=a*.6+b*.45;c=c*.9+vec3(.035,.042,.045)*smoothstep(.45,.60,h)+vec3(.13,.155,.16)*smoothstep(.655,.70,h);}
else if(K==0){c*=1.+.08*s;}
${night?'if(K==9)c=nTb*1.25+vec3(.22);else ':''}if(K!=6&&K!=7){${night?`{float y8=min(vP.y,8.8),L8=nLight(vP,n,0.);if(up<-.5)L8=L8*.30+.03;else if(up<.5)L8=L8*.95+.07;else L8+=.09;L8*=1.-.55*smoothstep(4.6,7.6,vP.y);if(vP.y<1.6)L8=nShade(vP,L8);float yy=dot(c,vec3(.3,.59,.11));c=max(vec3(0.),mix(vec3(yy),c,1.35));c=c*nMood(nTone(L8),L8)+(c*1.1+.012)*nHue(vP)*(up<-.5?.8:1.);}`:''}c*=sh;if(vP.y<2.49){float q=${MASK}.r;c*=mix(vec3(1.),vec3(.56,.53,.55),q);}}
${FOG}gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}`});
const inLane=(x,z,m=.05)=>{let b=1e9,j=-1;for(let i=0;i<N;i++){if(D.z[i]>.3)continue;const d=(D.x[i]-x)**2+(-D.y[i]-z)**2;if(d<b){b=d;j=i}}const o=(x-D.x[j])*T.nx[j]+(-z-D.y[j])*T.ny[j];return b<40&&o<D.l[j]-m&&o>-D.r[j]+m};
// ---------- a pile of faces, sorted into squares of the plan so that only what is in view is drawn
const cells=new Map();const cellOf=(x,z)=>{const q=Math.floor((x+31)/22)+','+Math.floor((z+29)/22);let c=cells.get(q);if(!c)cells.set(q,c={P:[],N:[],C:[],U:[],K:[]});return c};
const va=new THREE.Vector3(),vb=new THREE.Vector3(),vc=new THREE.Vector3();
function face(p,col,kind=0,uv){const c=C(col),o=cellOf((p[0][0]+p[2][0])/2,(p[0][2]+p[2][2])/2);va.fromArray(p[1]).sub(vb.fromArray(p[0]));vc.fromArray(p[2]).sub(vb);va.cross(vc);if(va.lengthSq()<1e-12&&p[3]){va.fromArray(p[2]).sub(vb);vc.fromArray(p[3]).sub(vb);va.cross(vc)}va.normalize();
 if(!uv){const l=Math.hypot(p[1][0]-p[0][0],p[1][2]-p[0][2]);uv=[[0,p[0][1]],[l,p[1][1]],[l,p[2][1]],[0,p[3]?.[1]??0]]}for(const i of p.length>3?[0,1,2,0,2,3]:[0,1,2]){o.P.push(...p[i]);o.N.push(va.x,va.y,va.z);o.C.push(c.r,c.g,c.b);o.U.push(...uv[i]);o.K.push(kind)}}
// a wall from a to b (metres, x and z), from height y0 to y1
const wall=(a,b,y0,y1,col,kind=0,u0=0)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]);const m=Math.max(1,Math.round(l/11));for(let i=0;i<m;i++){const p=[lerp(a[0],b[0],i/m),lerp(a[1],b[1],i/m)],q=[lerp(a[0],b[0],(i+1)/m),lerp(a[1],b[1],(i+1)/m)],u=u0+l*i/m,v=u0+l*(i+1)/m;face([[p[0],y0,p[1]],[q[0],y0,q[1]],[q[0],y1,q[1]],[p[0],y1,p[1]]],col,kind,[[u,y0],[v,y0],[v,y1],[u,y1]])}};
// a box: centre x,z, turn, size along and across, bottom, top
const box=(x,z,a,l,w,y0,y1,col,kind=0,o={})=>{const c=Math.cos(a),s=Math.sin(a),f=(u,v)=>[x+u*c-v*s,z+u*s+v*c],q=[f(-l/2,-w/2),f(l/2,-w/2),f(l/2,w/2),f(-l/2,w/2)],y=(p,h)=>[p[0],h,p[1]];for(let i=0;i<4;i++){const e=q[i],g=q[(i+1)%4];face([y(e,y0),y(g,y0),y(g,y1),y(e,y1)],col,kind)}face(q.map(p=>y(p,y1)),o.top||col,o.tk??kind,[[0,0],[l,0],[l,w],[0,w]]);face(q.map(p=>y(p,y0)),col,kind,[[0,0],[l,0],[l,w],[0,w]])};
// a beam between any two points
const beam=(p,q,w,h,col,kind=0)=>{va.fromArray(q).sub(vb.fromArray(p));const l=va.length();va.normalize();vc.set(-va.z,0,va.x);if(vc.lengthSq()<1e-6)vc.set(1,0,0);vc.normalize().multiplyScalar(w/2);const s=vc.toArray(),u=new THREE.Vector3().crossVectors(vc,va).normalize().multiplyScalar(h/2).toArray(),P=(b,i,j)=>[b[0]+s[0]*i+u[0]*j,b[1]+s[1]*i+u[1]*j,b[2]+s[2]*i+u[2]*j],R=[[-1,-1],[1,-1],[1,1],[-1,1]];
 for(let i=0;i<4;i++){const a=R[i],b=R[(i+1)%4];face([P(p,...a),P(q,...a),P(q,...b),P(p,...b)],col,kind,[[0,0],[l,0],[l,i%2?h:w],[0,i%2?h:w]])}};
const NAVY='#232c52',GREY='#4a5057',WHITE='#e2e0d8',BLUE='#1f6fae',DARK='#2c3134',BRD='#30373a',BRU='#24272b';
const P=(u,v)=>[X(u),Z(v)];
// ---------- walls
const nY=u=>0,EA=5.2,RA=7.7,RB=8.9;
const win=(u,y0,w,h)=>{const a=P(u-w/2/k,1.2),b=P(u+w/2/k,1.2),L=w;face([[a[0],y0,a[1]],[b[0],y0,b[1]],[b[0],y0+h,b[1]],[a[0],y0+h,a[1]]],'#fff',7,[[.02,.02],[L+.02,.02],[L+.02,h+.02],[.02,h+.02]]);const m=[(a[0]+b[0])/2,(a[1]+b[1])/2],r=Math.atan2(b[1]-a[1],b[0]-a[0]);box(m[0],m[1]+.05,r,w+.24,.16,y0-.12,y0,'#c9c6bd');box(m[0],m[1]+.03,r,w+.1,.08,y0+h,y0+h+.07,'#8d8f92')};
wall(P(64,0),P(785,0),0,EA,WHITE,1);wall(P(785,0),P(785,82),0,EA,WHITE,1);wall(P(785,82),P(885,82),0,7.4,WHITE,1);
for(const[a,b,r,h]of[[64,345,207,RA],[345,875,610,RB]])face([[X(a),EA,Z(0)],[X(b),EA,Z(0)],[X(r),h,Z(0)]],WHITE,1,[[a*k,EA],[b*k,EA],[r*k,h]]);
for(const u of[395,470,545,620,695,760])win(u,1.75,1.25,1.55);for(const u of[150,262])win(u,H+1.75,1.5,1.35);box(...P(206,6),0,2.0,.55,H+1.55,H+2.15,'#d8d6cf');box(...P(206,10.5),0,1.7,.1,H+1.68,H+2.0,'#17181c');
wall(P(64,0),P(64,400),0,EA+.05,'#d9d3bd',1);wall(P(64,400),P(64,797),0,H,'#dcd6bb',0);wall(P(64,400),P(64,797),H,EA+.05,'#d9d3bd',1);{const x=X(64)+.05;for(const[a,b,c]of[[700,786,'#e9ebe8'],[610,618,'#c9d6b4'],[652,658,'#c9d6b4']])face([[x,0,Z(a)],[x,0,Z(b)],[x,c==='#e9ebe8'?2.25:H,Z(b)],[x,c==='#e9ebe8'?2.25:H,Z(a)]],c,c==='#e9ebe8'?3:0);for(const v of[664,581,497,422])face([[x+.01,1.95,Z(v-11)],[x+.01,1.95,Z(v+11)],[x+.01,2.42,Z(v+11)],[x+.01,2.42,Z(v-11)]],'#fff',7,[[0,0],[1.4,0],[1.4,.47],[0,.47]]);box(x+.1,Z(541),0,.18,.34,1.35,1.95,'#a3a5a0')}wall(P(885,84),P(1022,84),0,7.4,BLUE,0);

// east side: the café under the white upper wall
{const e=v=>1022;for(let v=99;v<668;v+=63){const a=v,b=Math.min(668,v+63);wall(P(e(a),a),P(e(b),b),2.95,6.5,'#dedcd6',0,v*k);wall(P(e(a)+62,a),P(e(b)+62,b),0,2.95,v%4?'#5a3420':'#2c3138',0);face([[...[X(e(a))],2.95,Z(a)],[X(e(b)),2.95,Z(b)],[X(e(b)+62),2.95,Z(b)],[X(e(a)+62),2.95,Z(a)]],'#17191d');face([[X(e(a)),.02,Z(a)],[X(e(b)),.02,Z(b)],[X(e(b)+62),.02,Z(b)],[X(e(a)+62),.02,Z(a)]],'#5d5552')
  box(...P(e(a)+3,a),0,.42,.42,0,2.95,'#2a86c4');beam([X(e(a)-3),2.98,Z(a)],[X(e(b)-3),2.98,Z(b)],.12,.34,'#1a1c22');
  for(const h of[.62,1.08])beam([X(e(a)-7),h,Z(a)],[X(e(b)-7),h,Z(b)],.045,.045,'#a9adb0');for(let j=0;j<3;j++)box(...P(e(a+j*21)-7,a+j*21),0,.045,.045,0,1.08,'#9a9ea2');
  const w=P(e(a)+60,a+20),w2=P(e(b)+60,b-14);face([[w[0],.95,w[1]],[w2[0],.95,w2[1]],[w2[0],2.2,w2[1]],[w[0],2.2,w[1]]],v%2?'#ffd9a0':'#cfe9ff',6);box(...P(e(a)+30,a+34),0,.75,.75,0,.74,'#3a2c26',0,{top:'#c77b3d'});box(...P(e(a)+22,a+18),0,.4,.4,0,.46,'#b3262b')}
 for(const v of[160,228,328,560,620]){const a=P(e(v-14)-.8,v-14),b=P(e(v+14)-.8,v+14);face([[a[0],4.1,a[1]],[b[0],4.1,b[1]],[b[0],5.25,b[1]],[a[0],5.25,a[1]]],'#15171c',0);face([[a[0]-.02,4.55,a[1]+.4],[a[0]-.02,4.55,a[1]+1.1],[a[0]-.02,4.78,a[1]+1.1],[a[0]-.02,4.78,a[1]+.4]],'#ffcf8a',6)}
 wall(P(e(668),668),P(1022,797),0,6.5,'#e4e2dc',0);wall(P(e(668),668),P(e(668)+62,668),0,2.95,'#c9c6be')}
// south: blue with chevrons, then dark brick behind the pits, blue again under the deck
wall(P(1022,797),P(860,797),0,EA,'#3c7cc6');wall(P(860,797),P(345,797),0,EA,'#6f7175',1);wall(P(345,797),P(284,797),0,H,'#77706a',1);wall(P(284,797),P(64,797),0,H,'#2272ad');face([[X(345),EA,Z(797)],[X(875),EA,Z(797)],[X(610),RB,Z(797)]],'#85868a',1,[[0,EA],[34,EA],[17,RB]]);face([[X(875),EA,Z(797)],[X(1045),EA,Z(797)],[X(1045),6.7,Z(797)]],'#6a6a70',1,[[0,EA],[10,EA],[10,6.7]]);
{const dr=(u,w,sg)=>{const a=P(u,796);box(a[0],a[1],0,w,.06,0,2.05,'#eceded');box(a[0],a[1]-.04,0,w+.12,.02,2.05,2.12,'#c9cccf');if(sg){box(a[0]-.05,a[1]-.045,0,.26,.02,1.35,1.62,'#f2c414');box(a[0]-.05,a[1]-.05,0,.26,.02,1.12,1.30,'#fafafa')}else box(a[0],a[1]-.045,0,.36,.02,1.30,1.72,'#7f97b8')};dr(224,.86);dr(208,.86);dr(118,.92,1);
 const g=P(168,796);box(g[0],g[1],0,1.5,.05,0,2.2,'#fff1cf',6);box(g[0]-.35,g[1]-.1,0,.8,.5,0,.55,'#a9793f');const b=P(262,789);box(b[0],b[1],0,.8,.6,0,.85,'#1f4f9c');box(b[0]-1.2,b[1],0,1,.7,0,.7,'#a8752f');const h=P(309,791);box(h[0],h[1],0,1.7,.5,0,2.1,'#1a1e20');for(const y of[.5,1,1.5])box(h[0],h[1]-.27,0,1.6,.04,y,y+.05,'#4b5254');for(const u of[92,98])box(...P(u,794),0,.14,.12,.55,1.05,'#c5202a')}
// the deck's own end wall
{const z=Z(752),x0=X(64),x1=X(345);wall([x0,z],[x1,z],H,EA,'#e6e7e8',0);face([[x0,EA,z],[x1,EA,z],[X(207),RA-.5,z]],'#dfe0e1',0,[[0,EA],[x1-x0,EA],[(x1-x0)*.5,RA]]);for(const u of[176,232])face([[X(u-11),H+1.45,z-.05],[X(u+11),H+1.45,z-.05],[X(u+11),H+2.5,z-.05],[X(u-11),H+2.5,z-.05]],night?'#0e1326':'#9fb8d0',6);box(X(145),z-.3,0,3.0,.5,H+1.5,H+2.3,'#2f5a50');box(X(145),z-.57,0,2.6,.06,H+1.65,H+2.15,'#101514')}
// ---------- roof: grey sheets, long roof lights, a frame every five metres and a bit
const tr=[];for(let j=0;j<10;j++)tr.push(1+j*86.5);
const slope_=(a,ya,b,yb,v0,v1)=>{const L=Math.hypot((b-a)*k,yb-ya),f=(t,v)=>[X(lerp(a,b,t)),lerp(ya,yb,t),Z(v)],w=(v1-v0)*k;face([f(0,v0),f(1,v0),f(1,v1),f(0,v1)],'#b4b3b0',4,[[0,0],[0,L],[w,L],[w,0]].map(q=>q));
 for(const t of L>12?[[.14,.40],[.56,.84]]:[[.24,.74]])for(const c of[.5]){const m=lerp(v0,v1,c),h=.55/k,g=(t_,v)=>{const p=f(t_,v);p[1]-=.05;return p};face([g(t[0],m-h),g(t[1],m-h),g(t[1],m+h),g(t[0],m+h)],night?'#0d1122':'#f2f7ff',6)}};
for(let j=0;j<tr.length;j++){const v0=tr[j]-(j?0:4),v1=j+1<tr.length?tr[j+1]:800;slope_(64,EA,207,RA,v0,v1);slope_(345,EA,207,RA,v0,v1);slope_(345,EA,610,RB,v0,v1);slope_(875,EA,610,RB,v0,v1);slope_(875,EA,1045,6.7,v0,v1)}
for(const[j8,v]of tr.entries()){const z=Z(v),b=(a,ya,c,yc,w,h,col)=>beam([X(a),ya,z],[X(c),yc,z],w,h,col);
 b(64,EA-.15,207,RA-.18,.16,.30,GREY);b(345,EA-.15,207,RA-.18,.16,.30,GREY);b(315,EA-.1,345,EA-1.05,.14,.22,GREY);b(94,EA-.1,64,EA-1.05,.14,.22,GREY);
 b(345,EA-.2,610,RB-.2,.18,.32,NAVY);b(875,EA-.2,610,RB-.2,.18,.32,NAVY);b(345,EA-.1,875,EA-.1,.10,.12,'#8d8468');
 for(const[a,c]of[[477,.5],[544,.75],[676,.75],[743,.5]]){const y=lerp(EA,RB,c)-.3;b(a,EA-.1,a<610?a+40:a-40,Math.min(RB-.4,y+.5),.06,.07,'#9a8f6c');b(a,EA-.1,a<610?a-55:a+55,y-.75,.06,.07,'#9a8f6c')}b(610,EA-.1,610,RB-.3,.06,.07,'#9a8f6c');
 b(875,EA-.15,1045,6.5,.16,.28,NAVY);
 for(const u of[135,285,450,550,670,780])if(!touch||u%20===10){const yr=u<345?lerp(EA,RA,1-Math.abs(u-207)/140):lerp(EA,RB,1-Math.abs(u-610)/265);box(X(u),z+2.6,0,.34,.34,yr-.75,yr-.55,'#2a2c33',0);face([[X(u)-.2,yr-.76,z+2.4],[X(u)+.2,yr-.76,z+2.4],[X(u)+.2,yr-.76,z+2.8],[X(u)-.2,yr-.76,z+2.8]],lit(u,j8)?'#fff6df':'#2b2c34',6)}}
if(night)for(const h of night)if(h.t==='east'){box(h.x,h.z,0,.34,.34,h.y+.02,h.y+.22,'#2a2c33',0);beam([h.x,h.y+.2,h.z],[h.x,h.y+1.0,h.z],.04,.04,'#2a2c33');face([[h.x-.2,h.y,h.z-.2],[h.x+.2,h.y,h.z-.2],[h.x+.2,h.y,h.z+.2],[h.x-.2,h.y,h.z+.2]],'#fff6df',6)}
for(const u of[345,875])for(let j=0;j<9;j++)beam([X(u),EA-.42,Z(tr[j])],[X(u),EA-.42,Z(tr[j+1])],.30,.55,NAVY);
// columns: down to the floor where they were seen, and along the edge of the deck upstairs
const post=(u,v,y0,y1,base=true)=>{const[x,z]=P(u,v);box(x,z,0,.20,.20,y0,y1,NAVY);if(base){for(let i=0;i<6;i++)box(x,z,.3+(rnd()-.5)*.3,.35+rnd()*.07,.35+rnd()*.07,y0+i*.31,y0+(i+1)*.31+.01,'#101114',8);if(y1>4){box(x,z-.12,0,.17,.10,3.35,3.62,'#d6d8d4');beam([x+.12,3.4,z],[x+.12,y1,z],.022,.022,'#b9bbb6')}}};
for(const[u,v]of[[214,609],[211,537],[204,346],[200,252],[199,166],[78,697],[78,608],[78,508],[78,441],[218,765]])post(u,v,0,H-.2);for(const[u,v]of[[345,173],[345,346],[343,519],[345,676],[875,173],[875,346],[862,519]])post(u,v,0,EA-.2);
for(const[u,v]of[[75,8],[187,6]])post(u,v,0,H-.2,false);
// diagonal braces, wrapped as far as a kart could reach
for(const[u,v,u2,v2]of[[214,603,212,556],[78,691,78,636],[78,602,78,556],[218,766,173,770],[84,778,124,780]]){const a=P(u,v),b=P(u2,v2),t=.62,m=[lerp(a[0],b[0],t),lerp(H-.35,.35,t),lerp(a[1],b[1],t)];beam([a[0],H-.35,a[1]],m,.09,.09,NAVY);beam(m,[b[0],.35,b[1]],.21,.21,'#101114',8)}
for(const v of tr)if(v<500&&v>30)post(345,v,H,EA-.2,false);
for(const v of tr)if(v<740)beam([X(70),H,Z(v)],[X(70),EA-.2,Z(v)],.18,.20,GREY);beam([X(71),H+1.45,Z(2)],[X(71),H+1.45,Z(750)],.12,.30,GREY);beam([X(340),H+1.75,Z(20)],[X(340),H+1.75,Z(692)],.14,.42,'#4a5458');
for(let i=0;i<4;i++){const u=796+i*23;box(...P(u,86),0,1.35,.06,0,2.25,i%2?'#26332a':'#33383b');beam([X(u-10),0,Z(96)],[X(u-10),2.6,Z(96)],.05,.05,'#a7abad');beam([X(u-10),.2,Z(96)],[X(u+12),2.4,Z(97)],.04,.04,'#a7abad')}beam([X(784),2.6,Z(96)],[X(880),2.6,Z(96)],.05,.05,'#a7abad');
// ---------- the deck: plywood on steel, its underside, its edge
const woodM=floorMat(W,true),conc=floorMat(G,false);
{const S=new THREE.Shape(J.deck.map(([x,y])=>new THREE.Vector2(x,-y))),q=THREE.ShapeUtils.triangulateShape(S.getPoints(),[]),pts=S.getPoints(),V=[],NN=[],I=[];pts.forEach(p=>{V.push(p.x,H,p.y);NN.push(0,1,0)});q.forEach(t=>I.push(...t));
 // the ramps: strips that follow the lap, a little wider than the barriers
 for(const[a,b]of[[D.marks[0]-1,D.marks[1]+18],[D.marks[2]-24,D.marks[3]+1]]){let n=V.length/3;for(let i=a;i<=b;i++){for(const o of[T.at(D.l,i)+.22,T.at(D.l,i)*.33-T.at(D.r,i)*.33,-T.at(D.r,i)-.22]){const p=pt(i,o),d=(T.at(D.z,i+1)-T.at(D.z,i-1))/2/T.ds,h=T.heading(i);V.push(p[0],T.at(D.z,i)+.004,p[1]);NN.push(-d*Math.cos(h),1,d*Math.sin(h))}if(i>a)for(const j of[0,1]){const m=n+(i-a)*3+j;I.push(m-3,m-2,m,m-2,m+1,m)}}}
 {const n=V.length/3,A=30,B_=9,z=(u,v)=>{let b=1e9,j=0;for(let i=D.marks[2]-24;i<D.marks[3];i++){const d=(D.x[i]-X(u))**2+(-D.y[i]-Z(v))**2;if(d<b){b=d;j=i}}return D.z[j]-.012};for(let i=0;i<=A;i++)for(let j=0;j<=B_;j++){const u=283+i*174/A,pl=(Q)=>{for(let q=1;q<Q.length;q++)if(u<=Q[q][0]||q===Q.length-1)return lerp(Q[q-1][1],Q[q][1],clamp((u-Q[q-1][0])/(Q[q][0]-Q[q-1][0]),0,1))},t=pl([[283,571],[350,566],[390,550],[420,528],[480,522]])-3,w=pl([[283,665],[340,668],[385,669],[420,667],[450,662],[478,655]])+3,v=lerp(t,w,j/B_);V.push(X(u),z(u,v),Z(v));NN.push(0,1,0);if(i&&j){const m=n+i*(B_+1)+j;I.push(m,m-1,m-B_-1,m-1,m-B_-2,m-B_-1)}}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(V,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(NN,3));g.setIndex(I);const m=new THREE.Mesh(g,woodM);m.name='ply';scene.add(m);
 for(const t of q)face(t.map(i=>[pts[i].x,H-.2,pts[i].y]),'#aab0b4',3,[[0,0],[1,0],[1,1]]);
 const n=J.deck.length;for(let i=0;i<n;i++){const a=J.deck[i],b=J.deck[(i+1)%n];if(i===n-1||i===11)continue;const fr=i===17;wall([a[0],-a[1]],[b[0],-b[1]],H-(fr?.42:.34),H-.01,fr?'#5a1f1c':'#2a3040');if(fr){const d=.03;wall([a[0],-a[1]-d],[b[0],-b[1]-d],H-.42,H-.30,'#fff',5)}}
 for(const[a,b]of[[D.marks[0]+4,D.marks[1]+6],[D.marks[2]-6,D.marks[3]-4]])for(let i=a;i<b;i++){const f=(j,o)=>{const p=pt(j,o);return[p[0],T.at(D.z,j)-.12,p[1]]};const L_=j=>Math.min(T.at(D.l,j)+.2,3.4),R_=j=>-Math.min(T.at(D.r,j)+.2,3.4);face([f(i,L_(i)),f(i+1,L_(i+1)),f(i+1,R_(i+1)),f(i,R_(i))],'#7d8488',3);if((i-a)%7===0&&T.at(D.z,i)>.8)for(const o of[T.at(D.l,i)+.1,-T.at(D.r,i)-.1]){const p=pt(i,o);if(inLane(...p,-.45))continue;beam([p[0],0,p[1]],[p[0],T.at(D.z,i)-.1,p[1]],.10,.10,'#2f3950');const q=pt(i+3,o);if(i+3<b)beam([p[0],T.at(D.z,i)*.35,p[1]],[q[0],T.at(D.z,i+3)-.2,q[1]],.06,.06,'#2f3950')}}
 {const A=[[204,132],[205,190],[205,250],[206,360],[203,392]],B_=[[186,132],[190,190],[193,250],[196,350],[199,404]];for(let i=0;i<4;i++)face([A[i],A[i+1],B_[i+1],B_[i]].map(([u,v])=>[X(u),H+.03,Z(v)]),'#1d2023')}
 // steel joists and strip lights below
 for(let v=44;v<650;v+=86.5)beam([X(v>215&&v<404?204:66),H-.32,Z(v)],[X(v<520?348:285),H-.32,Z(v)],.14,.22,'#3a4152');
 for(const[i,[u,v]]of ST.entries()){if(!inDeck(X(u),Z(v)))continue;if(!night)LB.push([X(u),2.4,Z(v),.40]);const a=[X(u)-.75,H-.26,Z(v)],b=[X(u)+.75,H-.26,Z(v)];beam(a,b,.10,.07,i%3?'#fff3da':'#ffffff',6)}
 wall([X(345),Z(532)],[X(345),Z(676)],4.38,4.95,'#5a1f1c');wall([X(345)-.04,Z(532)],[X(345)-.04,Z(676)],4.36,4.50,'#fff',5);wall([X(345)+.04,Z(532)],[X(345)+.04,Z(676)],4.36,4.50,'#fff',5);for(const v of[532,676])beam([X(345),0,Z(v)],[X(345),4.95,Z(v)],.18,.18,NAVY);
 for(const[u,v,u2,v2]of[[205,420,345,420]])beam([X(u),H-.42,Z(v)],[X(u2),H-.42,Z(v2)],.05,.16,'#fff',5)}
{const g=new THREE.PlaneGeometry(67,59);g.rotateX(-Math.PI/2);const m=new THREE.Mesh(g,conc);m.position.set(.5,0,.5);m.name='floor';scene.add(m)}
// ---------- barriers: dark boards screwed together, tyres standing in the back of them, round drums on the ends of the islands
const near=(x,y,l)=>{let b=1e9,j=0;for(let i=0;i<N;i++){if(!(D.mask[i]&l))continue;const d=(D.x[i]-x)**2+(D.y[i]-y)**2;if(d<b){b=d;j=i}}return j};
const tg=(n,m)=>{const V=[],K=[],I=[],pr=[[.17,-.07],[.215,-.095],[.285,-.09],[.30,-.055],[.30,.055],[.285,.09],[.215,.095],[.17,.07]].filter((_,i)=>m>4||[0,2,5,7].includes(i)),q=pr.length;for(let i=0;i<=n;i++){const a=-.12+(Math.PI+.24)*i/n,c=Math.cos(a),s=Math.sin(a);pr.forEach(([r,w],j)=>{V.push(c*r,s*r,w);const e=r>.29?.030:r>.25?.055:r>.2?.040:.012;K.push(e,e*.98,e*1.12)});if(i)for(let j=0;j<q-1;j++){const o=(i-1)*q+j;I.push(o,o+q,o+1,o+1,o+q,o+q+1)}}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(V,3));g.setAttribute('color',new THREE.Float32BufferAttribute(K,3));g.setIndex(I);g.computeVertexNormals();return g};
const tyreM=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}),keep=keeper(),pool=new Pool(scene,[[tg(touch?9:14,8),touch?9:15],[tg(6,4),touch?48:90]],tyreM,{name:'tyres'}),M=new THREE.Matrix4(),q4=new THREE.Quaternion(),E=new THREE.Euler(),one=new THREE.Vector3(1,1,1);
const segs=[],tips=[[484,368,0],[351,156,0],[618,154,0],[738,394,0],[864,538,0],[213,616,0],[194,131,H],[187,537,H]].map(([u,v,h])=>[X(u),Z(v),h]);   // the ends of the islands, where one tyre lies flat instead
for(const b of J.bars){let u=0;const B=b.p;let run=0;for(let i=1;i<B.length;i++){const a=B[i-1],c=B[i],l=Math.hypot(c[0]-a[0],c[1]-a[1]);if(l<.01)continue;const sg_=[a[0],a[1],c[0],c[1],b.l];segs.push(sg_);
  const mx=(a[0]+c[0])/2,my=(a[1]+c[1])/2,j=near(mx,my,b.l),nx=-(c[1]-a[1])/l,ny=(c[0]-a[0])/l,s=(D.x[j]-mx)*nx+(D.y[j]-my)*ny>0?-1:1,ox=nx*s,oy=ny*s,h=.42,_b=(sg_[5]=ox,sg_[6]=oy),col=b.l===4||b.l===2?BRU:BRD,p=(q,y,o)=>[q[0]+ox*o,(q[2]||0)+y,-(q[1]+oy*o)];   // o: how far behind the face
  const f=[[u,0],[u+l,0],[u+l,h],[u,h]];face([p(a,-.02,0),p(c,-.02,0),p(c,h,0),p(a,h,0)],col,2,f);face([p(a,h,0),p(c,h,0),p(c,h,.05),p(a,h,.05)],'#596064');face([p(a,0,.05),p(c,0,.05),p(c,h,.05),p(a,h,.05)],'#1c1f22');
  if(b.l===2||b.l===8)if(((a[2]||0)>.02||(c[2]||0)>.02)&&(a[2]||0)<.8)face([[a[0]+ox*.06,0,-(a[1]+oy*.06)],[c[0]+ox*.06,0,-(c[1]+oy*.06)],p(c,.02,.06),p(a,.02,.06)],'#23262c',0);
  // tyres every half metre, overlapping like scales, each leaning its own way
  for(;run<l;run+=.50){const t=run/l,x=a[0]+(c[0]-a[0])*t,y=a[1]+(c[1]-a[1])*t,z=lerp(a[2]||0,c[2]||0,t);if(tips.some(q=>Math.hypot(q[0]-x,q[1]+y)<.62&&Math.abs(q[2]-z)<1))continue;const w=(rnd()-.5);q4.setFromEuler(E.set((rnd()-.5)*.16,Math.atan2(c[1]-a[1],c[0]-a[0])+.16+w*.10,0,'YXZ'));M.compose(new THREE.Vector3(x+ox*.20,z+.335+rnd()*.035,-(y+oy*.20)),q4,one);const cl=.8+rnd()*.5;pool.add(M,new THREE.Color(cl,cl,cl))}run-=l;u+=l}}
pool.build();keep.add(pool);
const drum=(u,v,y,r=.40)=>{const[x,z]=P(u,v),n=touch?12:20,f=(i,h,q=r)=>[x+Math.cos(i/n*6.2832)*q,y+h,z+Math.sin(i/n*6.2832)*q];for(let i=0;i<n;i++){const c=r*6.2832/n;face([f(i,0),f(i+1,0),f(i+1,.46),f(i,.46)],y>1?BRU:BRD,2,[[i*c,0],[i*c+c,0],[i*c+c,.42],[i*c,.42]]);face([f(i,.46),f(i+1,.46),f(i+1,.46,r-.05),f(i,.46,r-.05)],'#596064');face([f(i,.40,r-.05),f(i+1,.40,r-.05),f(i+1,.52,.23),f(i,.52,.23)],'#1b1b20');face([f(i,.52,.23),f(i+1,.52,.23),f(i+1,.50,.15),f(i,.50,.15)],'#2c2c33');face([f(i,.50,.15),f(i+1,.50,.15),[x,y+.3,z]],'#060608')}
 segs.push(...[0,1,2,3,4,5].map(i=>[...f(i*n/6,0),...f((i+1)*n/6,0)]).map(q=>[q[0],-q[2],q[3],-q[5],y>1?6:1]))};
for(const[u,v]of[[484,368],[351,156],[618,154],[738,394],[864,538],[213,616]])drum(u,v,0);drum(194,131,H,.34);drum(187,537,H,.36);
// hand rails on the ramps and round the deck
const rail=(B,o_,skip)=>{let on=false;for(let i=1;i<B.p.length;i++){const a=B.p[i-1],c=B.p[i];if((a[2]||0)<.02&&(c[2]||0)<.02)continue;const first=!on&&(a[2]||0)<.3;on=true;const l=Math.hypot(c[0]-a[0],c[1]-a[1]),mx=(a[0]+c[0])/2,my=(a[1]+c[1])/2,j=near(mx,my,B.l),nx=-(c[1]-a[1])/l,ny=(c[0]-a[0])/l,s=((D.x[j]-mx)*nx+(D.y[j]-my)*ny>0?-1:1)*o_;const q=(p,t)=>[p[0]+nx*s,(p[2]||0)+t,-(p[1]+ny*s)];if(first)box(q(a,0)[0],q(a,0)[2],.4,.26,.26,(a[2]||0)+.92,(a[2]||0)+1.26,'#0c0c10');for(const h of[.72,1.12])beam(q(a,h),q(c,h),.045,.045,'#4e5560');const m=Math.max(1,Math.round(l/1.9));for(let w=0;w<m;w++){const t=w/m,p=[lerp(a[0],c[0],t),lerp(a[1],c[1],t),lerp(a[2]||0,c[2]||0,t)];beam(q(p,0),q(p,1.12),.05,.05,'#4e5560')}}};
for(const b of J.bars)if(['ramp1l','decktop','deckl','deckl2','ramp2l','ramp2r'].includes(b.n))rail(b,.42);
// ---------- the pits: karts in their row, each at a charger
const kart=(u,v,a)=>{const[x,z]=P(u,v),c=Math.cos(a),s=Math.sin(a),b=(f,l,L,Wd,y0,y1,col,o)=>box(x+f*c-l*s,z+f*s+l*c,a,L,Wd,y0,y1,col,0,o);b(-.10,0,1.50,1.16,.05,.20,'#1d1f24');b(.60,0,.22,.94,.06,.17,'#1d1f24');for(const q of[-1,1]){b(-.18,q*.42,.62,.22,.18,.29,'#1766e6',{top:'#2478ee'});b(-.62,q*.41,.34,.25,.18,.33,'#2f9cf0');b(.34,q*.43,.23,.11,.03,.25,'#0f1013')}b(-.60,0,.26,.50,.20,.38,'#63bdf5');b(-.78,0,.12,.60,.18,.31,'#dcdc2a');b(.60,0,.30,.14,.18,.30,'#1766e6');b(.46,0,.12,.25,.34,.54,'#15171c',{top:'#2f9cf0'});b(.53,0,.02,.20,.38,.52,'#eef1f5');b(-.36,0,.10,.38,.20,.56,'#101115');b(-.14,0,.34,.36,.16,.22,'#101115');b(.24,0,.04,.28,.44,.48,'#0c0d10')};
const chg=(u,v,a)=>{const[x,z]=P(u,v);box(x,z,a,.40,.30,.72,1.90,'#15171a',0);box(x,z-.16,a,.34,.02,.80,1.82,'#8f9495',0);box(x+.09,z-.175,a,.12,.012,1.50,1.66,'#2fb7ee',6);for(const q of[-.15,.15])box(x+q,z,a,.07,.24,0,.74,'#0f1012');box(x,z,a,.46,.36,0,.05,'#1b1d20');let p=[x-.2,1.45,z-.1];for(let i=1;i<=5;i++){const t=i/5,n=[x-.2-.42*t,1.45-1.55*t+.75*t*t,z-.1-.95*t];beam(p,n,.028,.028,'#0b0c0e');p=n}};
for(let i=0;i<13;i++){const u=394+i*34;kart(u,718,-Math.PI/2-.2);chg(u+10,747,0)}
// tyre stacks, boxes and the machinery behind the barriers
for(const[u,v]of[[92,765],[104,782],[1008,712],[1008,740],[852,108],[892,122]]){const[x,z]=P(u,v);for(let j=0;j<4;j++)for(let i=0;i<1;i++)box(x,z,j*.4,.52,.52,j*.2,j*.2+.18,j%2?'#17171c':'#1f1f25')}
for(const[u,v,h,c]of[[76,330,.8,'#8a6b48'],[76,352,1.1,'#75583b'],[75,372,.7,'#9a7a55'],[76,240,1.3,'#34507a'],[76,200,.9,'#6b6e74']])box(...P(u,v),0,.9,.8,0,h,c);
for(const[u,v,n]of[[861,527,5],[872,526,5],[860,515,5],[872,513,4],[866,504,3]])for(let j=0;j<n;j++){const[x,z]=P(u,v),a=rnd()*3;box(x+(rnd()-.5)*.04,z+(rnd()-.5)*.04,a,.50,.50,.04+j*.19,.04+j*.19+.17,j%2?'#1b1b20':'#25252b',0,{top:'#2e2e35'})}
const signs=[];dress({scene,X,Z,P,k,H,D,rnd,touch,box,beam,face,wall,segs,inLane,signs,EA});
// the podium corner: chequered board, a glow at its foot, the stairs up
{const[x,z]=P(934,86);box(x,z+.6,0,2.6,1.1,0,.32,'#e8e8ea');box(x,z+.6,0,.9,1.1,.32,.62,'#f4f4f6');for(let i=0;i<11;i++){const t=i/10;box(X(1004),Z(104)+t*5.2,0,1.05,.52,t*3.4,t*3.4+.09,'#caa044')}beam([X(994),.9,Z(104)],[X(994),4.4,Z(104)+5.2],.05,.05,'#d8b25a');beam([X(994),.2,Z(104)],[X(994),3.5,Z(104)+5.2],.05,.28,'#caa044');wall([x-1.6,z+.03],[x+1.7,z+.03],.0,.26,'#4a3cff',6)}
for(const t of TB){beam([t.x,t.a,t.z],[t.x,t.b,t.z],.055,.055,'#2dff6c',night?9:6);beam([t.x,t.a-.7,t.z],[t.x,t.a,t.z],.04,.04,'#26282c')}
// screens on the wall by the grid
for(const u of[432,583]){const[x,z]=P(u,3);box(x,z,0,1.25,.08,2.35,3.05,'#0b0c0f');box(x,z+.05,0,1.1,.02,2.43,2.97,'#24455f',6)}
for(const c of cells.values()){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(c.P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(c.N,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c.C,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(c.U,2));g.setAttribute('kind',new THREE.Float32BufferAttribute(c.K,1));g.computeBoundingSphere();const m=new THREE.Mesh(g,paint);m.name='hall';scene.add(m)}
// ---------- lettering, all of it plain type
const sign=(a,b,y0,y1,w,h,f)=>{const[c,x]=cv(w,h);f(x,w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;const m=new THREE.MeshBasicMaterial({map:t,transparent:true,side:THREE.FrontSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}),g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([a[0],y0,a[1],b[0],y0,b[1],b[0],y1,b[1],a[0],y1,a[1]],3));g.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,1,0,1,1,0,1],2));g.setIndex([0,1,2,0,2,3]);const s=new THREE.Mesh(g,m);s.name='sign';scene.add(s)},F_='"Archivo Black","Barlow Semi Condensed",Archivo,Arial,sans-serif';
// seen from inside, the left end of a wall comes first
sign([X(1022)-.1,Z(684)],[X(1022)-.1,Z(774)],1.35,3.0,1024,300,(x,w,h)=>{x.textBaseline='alphabetic';x.fillStyle='#1b1d22';x.font='700 92px '+F_;x.fillText('KART LIKE AN F1',30,100,940);x.fillStyle='#1f86cf';x.font='900 186px '+F_;x.fillText('LEGEND',30,270,940)});
sign([X(1022)-.1,Z(390)],[X(1022)-.1,Z(554)],4.05,5.35,1400,190,(x,w,h)=>{x.fillStyle='#1f86cf';x.font='800 78px '+F_;x.fillText('STRAIGHT ROADS ARE FOR FAST CARS',16,80,1370);x.fillText('TURNS ARE FOR FAST DRIVERS',16,170,1370)});
sign([X(906),Z(84)+.1],[X(962),Z(84)+.1],.75,4.35,640,680,(x,w,h)=>{x.fillStyle='#0d5fa8';x.fillRect(0,0,w,h);x.strokeStyle='#eaf3fb';x.lineWidth=10;x.strokeRect(14,14,w-28,h-28);x.fillStyle='#fff';x.textAlign='center';x.font='900 66px '+F_;x.fillText('TEAMSPORT',w/2,100,560);x.font='700 40px '+F_;x.fillText('BOURNEMOUTH',w/2,150,560);for(const i of[0,1,2]){x.beginPath();x.arc(170+i*150,230,46,0,7);x.lineWidth=6;x.stroke();x.font='900 54px '+F_;x.fillText(String([2,1,3][i]),170+i*150,249)}for(let i=0;i<8;i++)for(let j=0;j<5;j++)if((i+j)%2)x.fillRect(40+i*70,330+j*66,70,66)});
sign([X(1010),Z(797)-.05],[X(952),Z(797)-.05],1.4,3.4,512,220,(x,w,h)=>{x.fillStyle='#fff';for(const o of[60,250]){x.beginPath();x.moveTo(o,20);x.lineTo(o+70,20);x.lineTo(o+160,110);x.lineTo(o+70,200);x.lineTo(o,200);x.lineTo(o+90,110);x.fill()}});
for(const s of[0,1])sign(s?[X(329),Z(538)]:[X(309),Z(538)],s?[X(309),Z(538)]:[X(329),Z(538)],1.99,2.29,360,84,(x,w,h)=>{x.fillStyle='#f1efe9';x.fillRect(0,0,w,h);x.fillStyle='#17181c';x.font='900 58px '+F_;x.textAlign='center';x.fillText('PIT IN',w/2,63)});
for(const q of signs)sign(...q);
// The Kartel's banner, upstairs on the end wall, up in the gable above the tubes and windows, dead ahead as you come down the deck
{const x0=X(226.5),x1=X(187.5),z=Z(752)-.09,w=x0-x1,h=w/1.23,y=5.14,t=new THREE.TextureLoader().load('data/kartel.jpg');t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=touch?8:16;const g=new THREE.PlaneGeometry(w,h),m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({map:t,color:night?'#e6e6ee':'#ffffff'}));m.position.set((x0+x1)/2,y+h/2,z);m.rotation.y=Math.PI;m.name='sign';scene.add(m);const b=new THREE.Mesh(new THREE.PlaneGeometry(w+.16,h+.16),new THREE.MeshBasicMaterial({color:'#050507'}));b.position.set((x0+x1)/2,y+h/2,z+.02);b.rotation.y=Math.PI;b.name='sign';scene.add(b)}
if(night){N8.tubes(scene,TB);N8.glows(scene,night.map(h=>h.t==='strip'?[h.x,h.y-.03,h.z,.10,'#ffe6b8',1.2]:[h.x,h.y+.02,h.z,.17,'#ffeecb',2.1]))}
// ---------- each frame: the nearest tubes are the ones the floor shows
const srt=TB.map((t,i)=>i);let tick=0;
return{bump:GR.bump,bare:GR.bare,segs,keep,U,tubes:TB,step(dt,cam,reach=1){U.time.value+=dt;keep.step(cam,reach,20);if(tick--<=0){tick=8;cam.getWorldDirection(va);for(const t of TB){const dx=t.x-cam.position.x,dz=t.z-cam.position.z,l=Math.hypot(dx,dz);t.d=l+(dx*va.x+dz*va.z<0?25:0)+Math.abs((t.a+t.b)/2-cam.position.y)*5}srt.sort((a,b)=>TB[a].d-TB[b].d);for(let i=0;i<NT;i++){const t=TB[srt[i]];U.tb.value[i].set(t.x,t.z,t.d<32?t.a:-99,t.b)}for(const q of LB){const dx=q[0]-cam.position.x,dz=q[2]-cam.position.z,l=Math.hypot(dx,dz);q.d=l+(dx*va.x+dz*va.z<0?40:0)+(q[1]<2.6&&cam.position.y>3?60:0)}LB.sort((a,b)=>a.d-b.d);for(let i=0;i<NL;i++)U.lb.value[i].set(...LB[i])}},inDeck}}
