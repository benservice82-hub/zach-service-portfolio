// the marshals and the few watching: each keeps his own time. Heads and shoulders follow the kart, weight goes from foot to foot,
// arms fold, drop or lift the radio, and those with room wander a step or two. One small table of angles each; the bending is done on the graphics chip
import * as THREE from 'three';
// which part a point belongs to is in the model's vertex colour: g 20 left leg, 40 right leg, 60 body, 120 left arm, 160 right arm, 200 head; b past the elbow; a how far forward the elbow is
export const BEND=`attribute vec4 pa,pb,pc;
void rz(inout vec3 p,inout vec3 n,vec2 o,float a){float c=cos(a),s=sin(a);p.xy-=o;p.xy=vec2(c*p.x-s*p.y,s*p.x+c*p.y)+o;n.xy=vec2(c*n.x-s*n.y,s*n.x+c*n.y);}
void ry(inout vec3 p,inout vec3 n,float x,float a){float c=cos(a),s=sin(a);p.x-=x;p.xz=vec2(c*p.x-s*p.z,s*p.x+c*p.z);p.x+=x;n.xz=vec2(c*n.x-s*n.z,s*n.x+c*n.z);}
void bend(inout vec3 p,inout vec3 n){float k=color.g*255.,X=pc.w,y0=p.y;
if(k<50.){float s=k<30.?0.:3.14159,q=pb.x+s,l=pa.w;float kn=l*1.5*max(0.,cos(q))*(1.-smoothstep(.40,.56,y0));rz(p,n,vec2(.02,.48),-kn);rz(p,n,vec2(0.,.86),l*sin(q)*(1.-smoothstep(.80,.98,y0)));}
else if(k<100.){if(y0<.86)rz(p,n,vec2(0.,.86),pa.w*.35*sin(pb.x)*sign(p.z)*(1.-y0/.86));}
else if(k<180.){float r=step(140.,k),e=mix(pc.x,pc.y,r),f=mix(pb.z,pb.w,r);rz(p,n,vec2(color.a*.4,1.13),e*color.b);rz(p,n,vec2(X,1.38),f);}
else{rz(p,n,vec2(X+.01,1.56),-pa.z);ry(p,n,X+.01,pa.x*smoothstep(1.50,1.60,y0));}
float up=smoothstep(.84,1.22,y0);if(k>=50.)ry(p,n,X*.7,pa.y*(k<100.?up:1.));
p.z+=pb.y*smoothstep(0.,.90,y0)*(1.-.55*smoothstep(1.,1.7,y0));p.y-=.055*pa.w*(.5+.5*cos(2.*pb.x));}`;
const PI=Math.PI,cl=(x,a,b)=>x<a?a:x>b?b:x,wrap=a=>a-2*PI*Math.round(a/2/PI),mix=(a,b,k)=>a+(b-a)*k;
// how each kind stands: room he may wander in, whether his arms are free, how far he turns, how far he leans
const KIND=n=>/_flag/.test(n)?{room:.85,l:1,r:.45,turn:1}:/man_stand/.test(n)?{room:.8,l:1,r:1,turn:1,fold:1}:/_photo/.test(n)?{room:.35,l:0,r:0,turn:1,pan:1}:/man_rail/.test(n)?{room:0,l:.6,r:.6,turn:.7,lean:.126}:/fan_1/.test(n)?{room:0,l:.6,r:.6,turn:.7,lean:.101}:/fan_5/.test(n)?{room:0,l:.6,r:.6,turn:.7,lean:.036}:{room:.35,l:1,r:1,turn:1};
export const isPerson=n=>/_(man|fan)_/.test(n);
export function folk(L,n,gz,at){
  const N=L.length,A=[0,1,2].map(()=>{const a=new THREE.InstancedBufferAttribute(new Float32Array(N*4),4);a.setUsage(THREE.DynamicDrawUsage);return a}),[pa,pb,pc]=A,kind=KIND(n);
  let sd=17+Math.floor(Math.abs(L[0].x*131+L[0].y*57));const r=()=>(sd=(sd*16807+11)%2147483647)/2147483647;
  const S=L.map(o=>{const R=o.room??kind.room;return{o,R,x:0,y:0,a:o.a||0,psi:0,vp:0,hd:0,vh:0,to:0,nod:0,go:null,walk:0,ph:r()*6,sw:0,swT:0,ws:r()*5,wg:2+r()*9,ww:3+r()*14,wl:r()*4,look:0,away:0,g:[0,0,0,0],G:[0,0,0,0],gd:0,osc:0,s1:r()*9,s2:r()*9,s:o.s||1}});
  let last=0;
  const step=(now,kx,ky)=>{const dt=last?Math.min(.1,now-last):0;if(last&&now-last<.004)return false;last=now;
    for(let i=0;i<N;i++){const p=S[i],o=p.o;const X=o.x+p.x,Y=o.y+p.y,dx=kx-X,dy=ky-Y,dist=Math.hypot(dx,dy),face=p.a+p.psi;
      // where the kart is, from where he is facing; the map's left is his left (-z), so the sign turns over
      let w=-wrap(Math.atan2(dy,dx)-face);
      // now and then he looks away: along the track, at the ground, at a mate. Never for long when the kart is close
      if((p.wl-=dt)<0){if(p.away){p.away=0;p.wl=dist<30?6+r()*8:3+r()*6}else{p.away=1;p.wl=.7+r()*1.6;p.look=(r()-.5)*2.1;p.dn=r()<.35?.30:.03}}
      const far=dist>75,see=!far&&!(p.away&&dist>14);let aim=see?w:p.away?p.look:Math.sin(now*.13+p.s1)*.6;
      if(see&&Math.abs(aim)>2.5)aim=2.5*Math.sign(p.hd||aim);                       // straight behind him: he holds the side he is on
      const hT=cl(aim*.66,-1.15,1.15)*(kind.pan?.35:1),tT=cl(aim*(kind.pan?.75:.30),-.62,.62)*kind.turn;
      // a head turns quickly but not at once, shoulders come after it
      const hv=cl((hT-p.hd)*9,-4.2,4.2);p.vh+=(hv-p.vh)*Math.min(1,dt*14);p.hd+=p.vh*dt;p.to+=(tT-p.to)*Math.min(1,dt*2.6);
      p.nod+=((see?cl(.9/Math.max(3,dist),0,.22):p.away?p.dn:.05)-p.nod)*Math.min(1,dt*4);
      // a step or two about his post, or shuffling round when the kart has gone behind him
      let psiT=0,mv=0;
      if(p.R>0){
        if(!p.go&&(p.ww-=dt)<0){const q=r()*PI*2,m=p.R*(.45+.55*r());p.go=[Math.cos(q)*m*.55-p.R*.25,Math.sin(q)*m];const c=Math.cos(o.a||0),s=Math.sin(o.a||0);p.go=[c*p.go[0]-s*p.go[1],s*p.go[0]+c*p.go[1]]}
        if(p.go){const gx=p.go[0]-p.x,gy=p.go[1]-p.y,d=Math.hypot(gx,gy);if(d<.05){p.go=null;p.ww=6+r()*16;p.rest=(r()-.5)*.7}else{let t=wrap(Math.atan2(gy,gx)-p.a);const back=Math.abs(t)>2.2;if(back)t=wrap(t+PI);psiT=t*.8;const v=.58*Math.min(1,d*3+.15);mv=v*(back?-1:1);p.x+=gx/d*Math.min(d,v*dt*Math.min(1,p.walk*2.5+.1));p.y+=gy/d*Math.min(d,v*dt*Math.min(1,p.walk*2.5+.1))}}
        else psiT=(p.rest||0)+(see&&Math.abs(w)>1.5&&dist<45?-Math.sign(p.hd)*Math.min(.9,Math.abs(w)-1.3):0);
      }
      const pv=cl((psiT-p.psi)*2.2,-1.5,1.5);p.vp+=(pv-p.vp)*Math.min(1,dt*6);p.psi+=p.vp*dt;
      const act=Math.min(1,Math.abs(mv)/.5+Math.abs(p.vp)*.35);p.walk+=(act-p.walk)*Math.min(1,dt*5);p.ph+=dt*(mv<0?-1:1)*(2.2+4.4*Math.min(1,Math.abs(mv)/.5+Math.abs(p.vp)*.3))*(p.walk>.03?1:0);
      // weight from one foot to the other
      if((p.ws-=dt)<0){p.ws=2.5+r()*7;p.swT=(r()<.5?-1:1)*(.015+r()*.035)*(p.swT>0?-1:1)}p.sw+=(p.swT*(1-p.walk)-p.sw)*Math.min(1,dt*1.8);
      // arms: [left shoulder, right shoulder, left elbow, right elbow]
      if((p.wg-=dt)<0){if(p.gd){p.gd=0;p.G=[0,0,0,0];p.osc=0;p.wg=5+r()*13}else{p.gd=1;const q=r(),l=kind.l,R=kind.r;p.osc=0;
          if(!l&&!R){p.G=[-.55,-.55,-.5,-.5];p.wg=dist>40?2+r()*3:.1}                                    // camera down for a moment
          else if(q<.30){const s=r()<.5&&l>=1;p.G=s?[.30,0,1.35,0]:[0,.30*R,0,1.35*R];p.wg=2+r()*2.5}     // radio, or a hand to the collar
          else if(q<.50){p.G=[.85*l,0,1.55*l,0];p.wg=1+r()*1.2;p.osc=.06}                                 // up to the hat
          else if(q<.75){p.G=kind.fold?[.06,.06,.10,.10]:[-.12*l,-.12*R,-.25*l,-.25*R];p.wg=3+r()*6}    // arms down
          else{p.G=[.12*l,.12*R,.55*l,.45*R];p.wg=2+r()*3;p.osc=kind.lean?0:.10}}}                         // hands together, rubbing them warm
      const sw=p.walk*.32*Math.sin(p.ph);for(let k=0;k<4;k++)p.g[k]+=(p.G[k]-p.g[k])*Math.min(1,dt*3.4);
      const b=Math.sin(now*1.5+p.s1)*.012,q=p.osc*Math.sin(now*9);
      pa.setXYZW(i,p.hd,p.to,p.nod+b*.6,p.walk*.34);pb.setXYZW(i,p.ph,p.sw+Math.sin(now*.5+p.s2)*.006,p.g[0]+b-sw*kind.l*(kind.lean?0:1),p.g[1]+b*.8+sw*kind.r*(kind.lean?0:1));pc.setXYZW(i,p.g[2]+b*2+q,p.g[3]-b*2-q,0,kind.lean||0);
      at(i,o,o.x+p.x,o.y+p.y,gz(o.x+p.x,o.y+p.y),p.a+p.psi)}
    for(const a of A)a.needsUpdate=true;return true};
  const dress=g=>{const q=new THREE.BufferGeometry();for(const k in g.attributes)q.setAttribute(k,g.attributes[k]);q.setIndex(g.index);q.setAttribute('pa',pa);q.setAttribute('pb',pb);q.setAttribute('pc',pc);return q};
  return{step,dress,S}}
// the dark under his boots and the paler one under all of him
export const feet=N=>{const g=new THREE.PlaneGeometry(1.5,1.5);g.rotateX(-PI/2);g.translate(.04,.022,0);
  const m=new THREE.ShaderMaterial({vertexShader:`varying vec2 q;varying float d;void main(){q=position.xz;vec4 v=viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.);d=-v.z;gl_Position=projectionMatrix*v;}`,fragmentShader:`precision highp float;varying vec2 q;varying float d;void main(){vec2 a=q-vec2(.05,.11),b=q-vec2(.05,-.11);float k=.50*max(exp(-dot(a,a)*vec2(55.,150.).x),exp(-dot(b,b)*55.))+.26*exp(-dot(q,q)*9.);k*=1.-smoothstep(.5,.75,length(q));gl_FragColor=vec4(vec3(1.-k*exp(-d*.012)),1.);}`,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6,blending:THREE.CustomBlending,blendSrc:THREE.ZeroFactor,blendDst:THREE.SrcColorFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor});m.userData.raw=1;
  const I=new THREE.InstancedMesh(g,m,N);I.name='prop_feet';I.userData.keep=1;I.frustumCulled=false;I.visible=false;I.matrixAutoUpdate=false;I.renderOrder=2;return I};
