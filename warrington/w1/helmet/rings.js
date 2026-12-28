// How finely each part of the picture is drawn (Ben, 28 December 2026: the centre 30% was not sharp enough on a phone: "supersampling the centre and subsampling the edges, with gradual reduction outward").
// The scene is drawn three times into three boxes, one inside the other. The lens stretches the middle of a flat drawing and squashes its edges, so one drawing gives the middle the least; here
//   the centre  (a third of the width, where he looks) gets more drawn points than the finished picture has: nothing to guess, edges already smooth
//   the middle  round it, down over the dash and his hands, gets about half as many each way
//   the rest    gets a third, which the lens squashes back up to about a half by the edge
// and nothing is drawn twice: what an inner box covers is blanked in the one outside it, and so are the corners and the bow above and below that the lens never looks at (a third of the whole drawing).
// Densities are drawn points for each finished point, each way, at the very middle of the lens. Boxes are in tangents of the angle from the middle: x, y, half width, half height
export function rings({THREE,R,low,action,top,nominal}){
  const V4=THREE.Vector4,V2=THREE.Vector2,BASE=low?.56:.80,D=low?action?[.18,.46,1.05]:[.28,.52,1.15]:action?[.30,.70,1.40]:[.38,.75,1.50],MID=[0,-.03,.76,.69],FOV=action?[0,.155,.40,.35]:[0,.165,.44,.365];
  const A={list:[0,1,2].map(i=>({i,t:null,W:0,H:0,r:new V4(0,0,1,1),rw:new V4(0,0,1,1),j:new V2()})),D,on:false},[O,M,F]=A.list,rt=(w,h)=>new THREE.WebGLRenderTarget(Math.max(2,w),Math.max(2,h),{type:THREE.HalfFloatType,depthBuffer:true});
  let w0=2,h0=2,T=null,nk='',sc=BASE;const lk=()=>{const n=nominal();return n.th.toFixed(4)+n.u.toFixed(4)};const den=s=>{const k=s/BASE;return[D[0]*k,D[1]*k,Math.min(low?1.7:2.2,D[2]*Math.pow(k,.7))]};
  const lens=()=>{const{th,u}=nominal(),a=w0/h0,l=Math.hypot(a,1),H=Math.tan(th)/l;return{tx:H*a,ty:H,pt:w0/2/(a/l)/((1-u)*Math.tan(th)+u*th)}};   // pt: finished points for one tangent, at the middle
  const want=(i,s)=>{const d=den(s)[i],r=i===1?MID:i===2?FOV:[0,0,T.tx,T.ty];return[Math.round(2*r[2]*d*T.pt),Math.round(2*r[3]*d*T.pt)]};
  A.resize=(w,h)=>{w0=w;h0=h;T=lens();nk=lk();for(const q of A.list)q.t?.dispose();for(const[q,b]of[[M,MID],[F,FOV]]){q.r.set(b[0]/T.tx,b[1]/T.ty,b[2]/T.tx,b[3]/T.ty);q.rw.set((q.r.x-q.r.z)*.5+.5,(q.r.y-q.r.w)*.5+.5,q.r.z,q.r.w)}
    const a=want(0,top);O.t=rt(Math.max(a[0],Math.round(w*top)),Math.max(a[1],Math.round(h*top)));M.t=rt(...want(1,top));F.t=rt(...want(2,top))};
  A.fit=s=>{sc=s;A.list.forEach((q,i)=>{const[a,b]=i||A.on?want(i,s):[Math.round(w0*s),Math.round(h0*s)];q.W=Math.max(2,Math.min(a,q.t.width));q.H=Math.max(2,Math.min(b,q.t.height));q.t.viewport.set(0,0,q.W,q.H);q.t.scissor.set(0,0,q.W,q.H)})};
  // the blanks, drawn right up against the lens: whatever is behind one is never worked out
  const mm=new THREE.ShaderMaterial({vertexShader:'uniform vec4 r;void main(){gl_Position=vec4(position.xy*r.zw+r.xy,-1.,1.);}',fragmentShader:'void main(){gl_FragColor=vec4(0.,0.,0.,1.);}',uniforms:{r:{value:new V4()}},side:THREE.DoubleSide}),box=()=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(2,2),mm.clone());m.frustumCulled=false;return m},SO=new THREE.Scene(),SM=new THREE.Scene(),bO=box(),bM=box(),out=box();out.material.uniforms.r.value.set(0,0,1,1);SO.add(bO,out);SM.add(bM);
  const N=24,pos=new Float32Array(N*4*2*3),ix=[];for(let i=0;i<N*4;i++){const a=i*2,b=((i+1)%(N*4))*2;ix.push(a,a+1,b,b,a+1,b+1)}{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setIndex(ix);out.geometry=g}
  let key='';const edge=LN=>{const th=LN.th.value,u=LN.uBar.value,as=LN.as.value,tn=LN.tn.value,k=[th,u,as.x,tn.x,tn.y].map(v=>v.toFixed(4)).join();if(k===key)return;key=k;
    // round the edge of the finished picture, out through the lens to where it falls on the flat drawing; from there outwards nothing is ever looked at
    for(let i=0;i<N*4;i++){const s=i>>0,e=Math.floor(s/N),f=(s%N)/N*2-1,x=e===0?f:e===1?1:e===2?-f:-1,y=e===0?-1:e===1?f:e===2?1:-f,px=x*as.x,py=y*as.y,r=Math.hypot(px,py),g=((1-u)*Math.tan(th)*r+u*Math.tan(Math.min(th*r,1.45)))/r;let nx=px*g/tn.x,ny=py*g/tn.y;const m=1+.012/Math.max(Math.abs(nx),Math.abs(ny));nx*=m;ny*=m;const z=3/Math.max(Math.abs(nx),Math.abs(ny));pos.set([nx,ny,0,nx*z,ny*z,0],i*6)}out.geometry.attributes.position.needsUpdate=true};
  // sideways by less than a point, differently each frame (join lays them together)
  A.jit=(a,b)=>{for(const q of A.list)q.j.set(a/q.W,b/q.H)};
  const sub=new THREE.Matrix4(),pj=new THREE.Matrix4();
  // go(ring, projection, blanks): draws the scene for one box
  A.check=()=>{if(T&&lk()!==nk){A.resize(w0,h0);A.fit(sc)}};   // the lens was changed on the Camera screen
  A.draw=(P0,LN,go)=>{for(const q of A.list){if(q.i&&!A.on)break;pj.copy(P0);if(q.i)pj.premultiply(sub.set(1/q.r.z,0,0,-q.r.x/q.r.z,0,1/q.r.w,0,-q.r.y/q.r.w,0,0,1,0,0,0,0,1));pj.premultiply(sub.set(1,0,0,q.j.x*2,0,1,0,q.j.y*2,0,0,1,0,0,0,0,1));
    let m=null;if(A.on&&q.i<2){const n=q.i?F:M;(q.i?bM:bO).material.uniforms.r.value.set((n.r.x-q.r.x)/q.r.z,(n.r.y-q.r.y)/q.r.w,n.r.z/q.r.z*.90,n.r.w/q.r.w*.90);if(!q.i)edge(LN);m=q.i?SM:SO}go(q,pj,m)}};
  const far=new V4(9,9,.01,.01),u=v=>({value:v});A.uniforms={t:u(null),rs:u(new V2()),jo:u(O.j),ti:u(null),ri:u(new V2()),ji:u(M.j),inr:u(M.r),t2:u(null),r2:u(new V2()),j2:u(F.j),in2:u(F.r)};
  A.set=()=>{const q=A.uniforms;q.t.value=O.t.texture;q.ti.value=M.t.texture;q.t2.value=F.t.texture;q.rs.value.set(O.W,O.H);q.ri.value.set(M.W,M.H);q.r2.value.set(F.W,F.H);q.inr.value=A.on?M.r:far;q.in2.value=A.on?F.r:far};
  A.name=t=>t===O.t?'main':t===M.t?'middle':t===F.t?'centre':null;return A}
