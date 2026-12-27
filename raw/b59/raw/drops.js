// water on the camera's glass, as in the wet helmet film Ben sent on 27 December. The glass is a finger's breadth from the lens, so nothing on it is ever sharp: a drop is a large soft patch in which the picture is
// smeared and bent and turned over (it shows a bit of sky, or the side of the kart, from somewhere else), with the sharp picture ghosting through where it is thin. It hangs, creeps back in fits and starts as the wind
// gets hold of it, and thins away. Deep water throws a whole sheet over the glass: everything goes milky for about a second and comes back from the edges in, leaving a few patches behind
import * as THREE from 'three';
const N=9,clamp=(x,a,b)=>x<a?a:x>b?b:x,R=Math.random;
export const DROPF=`precision highp float;varying vec2 q;uniform sampler2D t,ts,nz;uniform vec2 res;uniform vec4 A[${N}],B[${N}];uniform float film,run,mud,fs,fs2;
vec3 far(vec2 u,float b){vec3 c=vec3(0.);float w=0.;for(int i=0;i<TAP;i++){float f=float(i)+.5,r=sqrt(f/float(TAP)),a=f*2.399963+fs;vec2 o=vec2(cos(a),sin(a))*r*b*vec2(res.y/res.x,1.);vec3 s=texture2DLodEXT(ts,clamp(u+o,.004,.996),max(0.,log2(b*res.y*.25)-1.6)).rgb;float k=1.+dot(s,vec3(.6));c+=s*k;w+=k;}return c/w;}
void main(){float asp=res.x/res.y;vec2 p=(q-.5)*vec2(asp,1.);vec3 c=texture2D(t,q).rgb,veil=texture2DLodEXT(ts,mix(q,vec2(.5,.62),.45),6.5).rgb;float cov=0.,wt=1e-4,rim=0.;vec2 at=vec2(0.);
for(int i=0;i<${N};i++){vec4 a=A[i],b=B[i];if(a.w<=.004)continue;vec2 d=p-a.xy,e=vec2(d.x*b.x+d.y*b.y,-d.x*b.y+d.y*b.x);e.x/=b.z;float an=atan(e.y,e.x),r=a.z*(1.+.11*sin(an*2.+b.w)+.06*sin(an*3.+b.w*2.3)),k=length(e)/r;if(k>1.6)continue;
float m=(1.-smoothstep(.18,1.55,k));m=m*m*(3.-2.*m)*a.w;
// through the drop: its own patch of the view turned over about its middle, from a little to one side and, more often than not, with some sky in it
at+=(a.xy-d*(1.15+.4*sin(b.w*5.))+vec2(.13*sin(b.w*3.),.07+.17*sin(b.w*7.)))*m;wt+=m;cov=1.-(1.-cov)*(1.-m);rim+=smoothstep(.35,.95,k)*(1.-smoothstep(.95,1.5,k))*a.w*(-d.y/r);}
vec2 u=at/wt;vec3 o=c;
if(film>.003){vec2 z=p*vec2(.105,.065)+vec2(fs2*.13,run*.25);vec4 n=texture2DLodEXT(nz,z,4.),h=texture2DLodEXT(nz,z*2.3+.37,3.5);float s=smoothstep(.36,.64,n.g*.6+h.b*.4),ed=dot(p/vec2(asp,1.),p/vec2(asp,1.))*2.6,f=smoothstep(0.,.62,film*1.9-ed*.38-(1.-s)*.70);
vec2 w=q+(vec2(n.r,h.g)-.5)*.16*f;vec3 m=far(w,mix(.010,.062,f));m=mix(m,veil*1.06+.06,.22+.20*f);m*=mix(vec3(1.),vec3(.86,.82,.66),mud*(.45+.55*h.r));o=mix(o,m,min(1.,f*1.15)*.95);}
if(cov>.003){vec3 m=far(u/vec2(asp,1.)+.5,.085);m=mix(m,veil+.02,.14);m*=mix(vec3(1.),vec3(.88,.84,.70),mud*.6);o=mix(o,m*1.03+rim*.05,cov*.94);}
gl_FragColor=vec4(o,1.);}`;
export function lensWater({low,nz}){
  const v4=()=>new THREE.Vector4(),L=[],U={t:{value:null},ts:{value:null},nz:{value:nz},res:{value:new THREE.Vector2()},A:{value:[...Array(N)].map(v4)},B:{value:[...Array(N)].map(v4)},film:{value:0},run:{value:0},mud:{value:0},fs:{value:0},fs2:{value:0}};
  let film=0,mud=0,next=2.5,small=1,wasWet=0,gust=0,asp=2,rest=1.5;
  // big: 0 a fleck, 1 as big as they come
  const add=(big,x,y,k=1)=>{if(L.length>=N){let j=0;for(let i=1;i<L.length;i++)if(L[i].s*L[i].r<L[j].s*L[j].r)j=i;L.splice(j,1)}const r=.026+.135*big*(.75+.5*R()),a=R()*6.28,d=.12+.40*Math.sqrt(R());L.push({x:x??Math.cos(a)*d*asp,y:y??Math.sin(a)*d*.9+.04,r,s:0,to:k*(.55+.42*Math.min(1,big*1.4)*(.6+.4*R())),t:0,L:1.6+big*(3.2+3.5*R()),e:R()*100,a:R()*6.28,q:1,vx:0,vy:0,hold:.35+R()*1.3})};
  const api={uniforms:U,L,get on(){return film>.004||L.length>0},add,soak(k){film=Math.max(film,k)},clear(){L.length=0;film=0;mud=0;next=1.5+R()*3},
    // sp: speed in m/s. rain 0..1; wet: how deep the water under the front wheels is; grass: how much of him is on soaked grass; by: spray from a kart in front
    step(dt,{sp=0,rain=1,wet=0,grass=0,by=0,W=2,H=1}){asp=W/H;U.res.value.set(W,H);const v=clamp(sp/18,0,1.2);
      // rain finds the glass more often the faster he goes. A good big one only now and then
      small-=dt*rain*(.25+v);if(small<0){small=1.1+R()*2.6;add(.05+.22*R()*R(),undefined,undefined,.75)}
      next-=dt*rain*(.30+.9*v)*(1+by*2.5);if(next<0){next=5.5+R()*8.5;add(.45+.55*R())}
      // a puddle taken at speed: a sheet, then what it leaves
      // (not every puddle: he has to be able to see. A sheet at most every few seconds, a full one only now and then; the rest just leave a drop or two)
      rest-=dt;if(wet>.55&&wasWet<=.55&&v>.35){const k=clamp((wet-.3)*1.2,0,1)*clamp(v*1.15-.2,0,1);if(rest<0&&R()<.8){film=Math.max(film,k*(R()<.2?.85:.28+.30*R()));U.fs2.value=R()*50;rest=5+R()*6;add(.25+.55*R())}else if(R()<.5)add(.10+.30*R(),undefined,undefined,.8)}wasWet+=(wet-wasWet)*(1-Math.exp(-dt/.10));
      // off on the grass: buckets of it, with mud in
      const g=grass*clamp(v*1.6-.12,0,1);if(g>.02){film=Math.max(film,Math.min(.55+.45*g,film+dt*g*(2.6+4*R())));mud+=(1-mud)*(1-Math.exp(-dt*g*2.2));if(R()<dt*g*7)add(.3+.7*R())}else mud*=Math.exp(-dt/2.6);
      film*=Math.exp(-dt/(film>.5?.42:.30+.55*(1-clamp(v,0,1))));if(film<.004)film=0;
      gust+=((R()<.5?R():.2)-gust)*(1-Math.exp(-dt*5));
      for(let i=L.length-1;i>=0;i--){const p=L[i];p.t+=dt;p.s+=(p.to-p.s)*(1-Math.exp(-dt/.045));p.hold-=dt*(.4+v);
        // it clings, then the wind gets under it and it goes in fits and starts, back over the glass and away from the middle, stretching as it runs
        if(p.hold<0){const go=Math.max(0,Math.sin(p.t*2.1+p.e)+.35)*(.4+gust),dx=p.x,dy=p.y+.10,l=Math.hypot(dx,dy)+.05,ax=dx/l*v*.55,ay=dy/l*v*.55+(v>.3?.12*v:-.10);p.vx+=(ax*go-p.vx)*(1-Math.exp(-dt*3));p.vy+=(ay*go-p.vy)*(1-Math.exp(-dt*3));p.x+=p.vx*dt;p.y+=p.vy*dt;const m=Math.hypot(p.vx,p.vy);if(m>.02){const w=Math.atan2(p.vy,p.vx);p.a+=Math.atan2(Math.sin(2*(w-p.a)),Math.cos(2*(w-p.a)))*.5*(1-Math.exp(-dt*4))}p.q+=(1+Math.min(.9,m*2.4)-p.q)*(1-Math.exp(-dt*3));p.r*=Math.exp(-dt*(.05+m*.35))}
        const end=clamp((p.L-p.t)/1.1,0,1);p.k=p.s*end*end*(3-2*end);if(p.t>p.L||Math.abs(p.x)>asp*.5+p.r*1.5||Math.abs(p.y)>.5+p.r*1.5)L.splice(i,1)}
      for(let i=0;i<N;i++){const p=L[i];if(!p){U.A.value[i].w=0;continue}U.A.value[i].set(p.x,p.y,p.r,p.k);U.B.value[i].set(Math.cos(p.a),Math.sin(p.a),p.q,p.e)}
      U.film.value=film;U.mud.value=mud;U.run.value+=dt*(.02+.16*v);U.fs.value=(U.fs.value+.61)%6.283}};
  api.mat=new THREE.ShaderMaterial({uniforms:U,fragmentShader:DROPF,defines:{TAP:low?9:16},depthTest:false,depthWrite:false});return api}
