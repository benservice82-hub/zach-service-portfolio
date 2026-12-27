// Zach's 36 trophies of 2026 and the WC plate, set out below his kart. The shapes, where they stand and the light on them come from assets/entrance/bake.py;
// this draws them as polished metal: each shows the room it stands in (seen once, when the screen opens), the neon, and the photographer's two soft lights.
export async function makeTrophies({THREE, BASE, U, COMMON, keep, lite, R}) {
  const open = n => fetch(new URL(n, BASE)).then(r => r.arrayBuffer()).then(b => { const h = new Uint8Array(b, 0, 2); return h[0] === 31 && h[1] === 139 ? new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : b; });
  const [meta, far, map, close] = await Promise.all([
    fetch(new URL('trophies.json', BASE)).then(r => r.json()),
    open('trophies.dat'),
    new THREE.TextureLoader().loadAsync(new URL('trophies.jpg', BASE).href), lite ? null : open('trophies_near.dat')]);
  map.flipY = false; map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = lite ? 4 : 8; keep(map);
  const cube = n => keep(new THREE.WebGLCubeRenderTarget(n, {type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter}));
  const N = lite ? 128 : 256, cRoomT = cube(N), cRedT = cube(N), C = new THREE.Vector3(-1.95, .62, -4.35);
  const T = {map: {value: map}, eRoom: {value: null}, eRed: {value: null}, uC: {value: C}, uRedLev: {value: 0}, uRoomLev: {value: 1}, uKey: {value: 1}, uScale: U.uScale, uSee: {value: 1}};
  const mat = keep(new THREE.ShaderMaterial({
    uniforms: {...U, ...T}, side: THREE.DoubleSide,
    vertexShader: `
      attribute vec4 kd; attribute vec3 nn; attribute vec2 tuv; attribute vec4 iL; attribute float iK; uniform float uMirror;
      varying vec3 vP,vN,vO; varying vec2 vU; varying vec4 vK,vL; varying float vI;
      void main(){ mat4 m=modelMatrix*instanceMatrix; vec4 w=m*vec4(position,1.); gl_Position=projectionMatrix*viewMatrix*w;
        vP=w.xyz; vP.y*=uMirror; vN=mat3(m)*nn; vN.y*=uMirror; vO=position; vU=tuv; vK=kd; vL=iL; vI=iK; }`,
    fragmentShader: `
      precision highp float; uniform sampler2D map; uniform samplerCube eRoom,eRed; uniform vec3 uC,uScale; uniform float uRedLev,uRoomLev,uKey,uMirror,uSee;
      varying vec3 vP,vN,vO; varying vec2 vU; varying vec4 vK,vL; varying float vI;
      ${COMMON}
      float h2(vec2 p){p=fract(p*vec2(233.34,851.73));p+=dot(p,p+23.45);return fract(p.x*p.y);}
      float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float a=dot(i,vec3(1.,57.,113.));vec4 q=fract(sin(vec4(a,a+57.,a+113.,a+170.))*43758.5),r=fract(sin(vec4(a+1.,a+58.,a+114.,a+171.))*43758.5);vec4 m=mix(q,r,f.x);vec2 k=mix(m.xz,m.yw,f.y);return mix(k.x,k.y,f.z);}
      // a soft light: a lit sheet of cloth, brighter in the middle, seen in the metal
      float sheet(vec3 p,vec3 r,vec3 c,vec3 n,vec3 u,vec2 h,float soft){float d=dot(r,n);if(d>-.02)return 0.;float t=dot(c-p,n)/d;if(t<0.)return 0.;vec3 q=p+r*t-c;vec3 v=cross(n,u);vec2 a=abs(vec2(dot(q,u),dot(q,v)))/h;
        vec2 e=1.-smoothstep(vec2(1.-soft),vec2(1.+soft),a);return e.x*e.y*(1.-.45*dot(a,a)*.5);}
      vec3 room(vec3 p,vec3 r,float ro){
        vec3 q=r;q.x=abs(q.x)<1e-4?1e-4:q.x;q.y=abs(q.y)<1e-4?1e-4:q.y;q.z=abs(q.z)<1e-4?1e-4:q.z;
        vec3 a=(vec3(-7.5,0.,-6.9)-p)/q,b=(vec3(6.,3.5,3.)-p)/q,m=max(a,b);float t=min(min(m.x,m.y),m.z);vec3 d=p+r*max(t,0.)-uC;
        // what stands beside it is far nearer than the walls: look straight out for that part
        d=mix(d,r*3.,.30);
        vec3 c=textureLod(eRoom,d,ro).rgb*uRoomLev+textureLod(eRed,d,ro).rgb*uRedLev; c*=mix(.75,1.25,smoothstep(.02,.30,max(c.r,max(c.g,c.b))));
        float s=.05+ro*.07;
        c+=uKey*vec3(1.,.965,.91)*sheet(p,r,vec3(-4.1,2.0,-2.4),normalize(vec3(.50,-.42,-.76)),normalize(vec3(.835,0.,.55)),vec2(.62,.86),s)*5.2;
        c+=uKey*vec3(.90,.95,1.)*sheet(p,r,vec3(1.1,1.55,-2.5),normalize(vec3(-.58,-.26,-.77)),normalize(vec3(.80,0.,-.60)),vec2(.20,.92),s)*4.2;
        c+=uKey*vec3(1.,.93,.84)*sheet(p,r,vec3(-1.2,3.3,-1.2),vec3(0.,-1.,0.),vec3(1.,0.,0.),vec2(2.6,.10),s*2.)*2.0;       // a strip along the ceiling
        return c; }
      void main(){
        float k=vK.a*255.; vec3 eye=cameraPosition; eye.y*=uMirror; vec3 V=normalize(eye-vP),N0=normalize(vN),N=N0; if(dot(N,V)<0.)N=-N;
        vec3 base=pow(vK.rgb,vec3(2.2)); vec2 uv=vU;
        if(k>180.&&k<200.){ if(texture2D(map,uv).r>.45) discard; }
        // light that falls on it, foot to rim
        float hgt=clamp(vO.y*1.6-.1,0.,1.); vec2 L=mix(vL.xy,vL.zw,hgt); vec3 Ld=(L.x*cRoom+L.y*cRed);
        float up=.55+.45*N.y, open=mix(.30,1.,smoothstep(0.,.62,vO.y)); vec3 o; float ro=0.;
        if(k>200.||(k>180.&&base.b+base.r>.02)){                               // metal
          if(k>220.&&k<230.){                                                  // studs, with a row of stars through them
            vec3 dx=dFdx(vP),dy=dFdy(vP); vec2 ux=dFdx(uv),uy=dFdy(uv); float px=max(length(ux),length(uy)); vec3 t=dx*uy.y-dy*ux.y,b=dy*ux.x-dx*uy.x; t/=length(t)+1e-9;b/=length(b)+1e-9;
            vec2 s=vec2(fract(uv.x/10.)-.5,(uv.y-4.5)/9.)*vec2(10./6.6,1.36)*1.0; float a=atan(s.x,s.y),rr=length(s)*2.2; float st=rr-(.62+.0*a)*cos(.6283)/cos(mod(a+.6283,1.2566)-.6283)*.72;
            vec2 g=fract(uv)-.5; vec2 dn=g*(1.-smoothstep(.40,.5,length(g)))*2.1; float fade=clamp(1.3-px*2.2,0.,1.);
            if(st<.14){ dn=st<0.?vec2(0.):normalize(s+1e-5)*.8; base=mix(base,vec3(1.,.72,.30),step(st,0.)*.75); fade=1.; }
            N=normalize(N+(t*dn.x+b*dn.y)*.62*fade); ro=1.6*(1.-fade); }
          else if(k>205.&&k<215.){                                             // hammered: a facet to each blow
            vec3 dx=dFdx(vP),dy=dFdy(vP); vec2 ux=dFdx(uv),uy=dFdy(uv); vec3 t=dx*uy.y-dy*ux.y,b=dy*ux.x-dx*uy.x; t/=length(t)+1e-9;b/=length(b)+1e-9;
            vec2 c=uv,ic=floor(c); float md=9.; vec2 mr; for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=ic+vec2(i,j);vec2 w=vec2(mod(g.x,16.),g.y);vec2 q=g+.5+(vec2(h2(w),h2(w+7.))-.5)*.7-c;float d=dot(q,q);if(d<md){md=d;mr=q;}}
            N=normalize(N-(t*mr.x+b*mr.y)*.95); }
          else if(k>232.&&k<248.) ro=2.4;
          { vec3 a=dFdx(N0),b=dFdy(N0); float q=sqrt(max(dot(a,a),dot(b,b))); ro=max(ro,clamp(log2(1.+q*46.)*1.05,0.,4.6)); }
          vec3 r=reflect(-V,N); if(dot(r,N0*sign(dot(N0,V)))<0.) r=normalize(r+N0*sign(dot(N0,V))*.4);
          float nv=clamp(dot(N,V),0.,1.),f=pow(1.-nv,5.);
          vec3 E=room(vP,r,ro); float inner=step(dot(N0,V),0.);
          // deep between its neighbours a trophy sees them, not the room
          float deep=open*mix(1.,.55,smoothstep(.2,-.9,r.y)*(1.-hgt)); deep*=1.-.55*inner;
          o=mix(base,vec3(1.),f*.8)*(E*deep*1.38+Ld*.012); }
        else {                                                                 // plinths, black insides, printed plates
          float gl=.05,rs=.6; vec3 alb=base;
          if(k>80.&&k<100.){ vec3 q=vO*13.+vI*3.7; float a=n3(q*1.3)+.5*n3(q*2.9)+.25*n3(q*6.1); float v1=1.-smoothstep(0.,.035,abs(a-.86)); float v2=1.-smoothstep(0.,.016,abs(fract(a*2.7+.3)-.5)); alb=mix(alb,vec3(.50,.49,.47),(v1*.75+v2*.38)*(.35+.65*n3(q*.7))); gl=.06; rs=.3; }
          else if(k>50.&&k<70.){ vec2 q=vec2((floor(mod(vI,4.))+clamp(uv.x,.01,.99))*.25,.5+(floor(vI/4.)+clamp(uv.y,.01,.99))*.125); alb=texture2D(map,q).rgb*.85; gl=.18; rs=2.2; }
          else if(k<50.){ vec3 t=texture2D(map,uv).rgb; float ink=1.-smoothstep(.28,.55,min(t.g,t.b)); vec3 r=reflect(-V,N); vec3 E=room(vP,normalize(r+(vec3(h2(floor(uv*700.)),h2(floor(uv*700.)+3.),.5)-.5)*.05),2.2); o=mix(pow(t,vec3(1.3))*(E*.95+Ld*1.0),t*Ld*1.5+E*.03,ink); gl=-1.; }
          else if(k>180.) { alb=vec3(.004); gl=.07; rs=.4; }
          if(gl>0.){ vec3 r=reflect(-V,N); float nv=clamp(dot(N,V),0.,1.),f=gl+(1.-gl)*pow(1.-nv,5.); o=alb*Ld*up*1.1*mix(.75,1.,open)+room(vP,r,rs)*f*mix(.55,1.,open); } }
        o+=haze(eye,vP); gl_FragColor=vec4(max(o,vec3(0.)),length(cameraPosition-vec3(vP.x,vP.y*uMirror,vP.z))/32.);
      }`}));

  // ---------------------------------------------------------- the shapes, three levels each: 0 for the floor's reflection, 1 for the wide view, 2 close to
  const own = []; keep({dispose: () => own.forEach(o => o.dispose())});
  const group = new THREE.Group(), LOD = [0, 1, 2].map(() => { const g = new THREE.Group(); group.add(g); return g; });
  const m4 = new THREE.Matrix4();
  for (const [name, levels] of Object.entries(meta.shapes)) {
    const list = meta.show.filter(t => t.s === name); if (!list.length) continue;
    levels.forEach(([v, n, i, ni], q) => {
      const bin = q === 2 ? close : far; if (!bin) return;
      const g = keep(new THREE.BufferGeometry()), i16 = new Int16Array(bin, v, n * 10), u8 = new Uint8Array(bin, v, n * 20);
      const P = new Float32Array(n * 3), W = new Int16Array(n * 3), tu = new Float32Array(n * 2), K = new Uint8Array(n * 4);
      for (let j = 0; j < n; j++) { for (let k = 0; k < 3; k++) { P[j * 3 + k] = i16[j * 10 + k] / 24000; W[j * 3 + k] = i16[j * 10 + 4 + k]; } tu[j * 2] = i16[j * 10 + 3] / 512; tu[j * 2 + 1] = i16[j * 10 + 7] / 512; for (let k = 0; k < 4; k++) K[j * 4 + k] = u8[j * 20 + 16 + k]; }
      g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('nn', new THREE.BufferAttribute(W, 3, true)); g.setAttribute('tuv', new THREE.BufferAttribute(tu, 2)); g.setAttribute('kd', new THREE.BufferAttribute(K, 4, true));
      g.setIndex(new THREE.BufferAttribute(new Uint16Array(bin.slice(i, i + ni * 2)), 1));
      const o = new THREE.InstancedMesh(g, mat, list.length), L = new Float32Array(list.length * 4), I = new Float32Array(list.length);
      list.forEach((t, j) => { const a = t.m; o.setMatrixAt(j, m4.set(a[0], a[3], a[6], a[9], a[1], a[4], a[7], a[10], a[2], a[5], a[8], a[11], 0, 0, 0, 1)); L.set([...t.lo, ...t.hi], j * 4); I[j] = t.l + (name === 'cone' ? 4 : 0); });
      g.setAttribute('iL', new THREE.InstancedBufferAttribute(L, 4)); g.setAttribute('iK', new THREE.InstancedBufferAttribute(I, 1)); o.frustumCulled = false; LOD[q].add(o); own.push(o);
    });
  }
  function level(q) { LOD.forEach((g, i) => g.visible = i === q); }
  level(1);

  // ---------------------------------------------------------- what they see: the room by its own light, then by the neon alone. Twice over, so that they show one another
  function look(scene, set) {
    const cc = new THREE.CubeCamera(.12, 30, cRoomT); cc.position.copy(C); scene.add(cc); const a = cube2(), was = R.getRenderTarget();
    for (let pass = 0; pass < 2; pass++) {
      group.visible = pass > 0; if (pass) { level(0); T.eRoom.value = a[0].texture; T.eRed.value = a[1].texture; }
      for (const [i, t] of [[0, pass ? cRoomT : a[0]], [1, pass ? cRedT : a[1]]]) { set(i); T.uRoomLev.value = i ? 0 : 1; T.uRedLev.value = i; T.uKey.value = i ? 0 : 1; cc.renderTarget = t; cc.update(R, scene); }
    }
    T.eRoom.value = cRoomT.texture; T.eRed.value = cRedT.texture; T.uRoomLev.value = 1; T.uKey.value = 1; group.visible = true; level(1); a.forEach(t => t.dispose()); scene.remove(cc); R.setRenderTarget(was);
  }
  const cube2 = () => [0, 1].map(() => new THREE.WebGLCubeRenderTarget(64, {type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter}));
  return {group, level, look, red: v => { T.uRedLev.value = v; }, U: T, show: meta.show};
}
