// The opening screen: the way into TeamSport at night, with The Kartel's red neon on the living wall. (The white TS that hung behind it is switched off: LOOK.ts and SHOW_TS bring it back.)
// const e = await makeEntrance({THREE, R, low, calm, quality});  see USE.md next to this file.
import SIGN from './entrance/sign.js';        // the tube paths (assets/entrance/sign.py writes them; the small words are set there)
import {makeTrophies} from './entrance/trophies.js';   // Zach's 2026 haul, set out below his kart
import PLACE from './entrance/place.js';      // where the signs hang and how wide they are (bake.py reads it too)

// ---------------------------------------------------------------- the dials
export const SHOW_TS = false;
export const RED = {move: [0, 0, 0], scale: 1};   // nudge the red sign (metres right, up, out; size). A big move wants a re-bake: see place.js
export const LOOK = {
  room: 1.0, roomColour: [1.0, .93, .84],
  ts: 0, tsColour: [.68, .82, 1.0], tsTube: .78,       // the white TS behind: off (it was .32)
  red: 2.4, redColour: [1.0, .022, .018], redTube: 7.0,
  exposure: 1.0, bloom: 1.0, haze: 1.0, grain: .22, reflect: 1.0,
};
// The shots, in the order they are cut together. pos and look go from the first to the second; across is the width of view in degrees; near: the close models.
// The wide one opens, and it is the only one that has to leave the bottom left clear for the menu on its own: the others keep their subject up and to the right.
export const SHOTS = [
  {n: 'wide',     s: 17, across: 50.5, pos: [[-1.48, 1.10, 1.65], [-1.78, 1.04, .75]], look: [[-1.80, .86, -6.0], [-2.02, .82, -6.2]]},
  {n: 'trophies', s: 10, across: 50, near: 1, pos: [[-4.15, .74, -3.30], [-1.55, .66, -3.05]], look: [[-3.75, .33, -5.3], [-1.30, .32, -5.2]]},
  {n: 'kart',     s: 10, across: 54, near: 1, pos: [[-.10, 1.95, -3.55], [-1.00, .92, -2.85]], look: [[-.42, 1.98, -6.4], [-.98, .62, -5.6]]},
  {n: 'plate',    s: 9,  across: 44, near: 1, pos: [[-2.95, .60, -3.75], [-2.35, .86, -3.05]], look: [[-2.30, .34, -5.3], [-2.02, .47, -5.7]]},
];

const BASE = new URL('./entrance/', import.meta.url);

export async function makeEntrance({THREE, R, low = false, calm = false, quality = 'high'} = {}) {
  const lite = low || quality === 'low';
  const meta = await (await fetch(new URL('room.json', BASE))).json();
  const loader = new THREE.TextureLoader();
  const names = [...new Set(meta.meshes.map(m => m.tex).filter(Boolean))];
  const own = [];                                     // everything to free
  const keep = x => (own.push(x), x);
  const tex = async (n, srgb, repeat) => {
    const t = await loader.loadAsync(new URL(n + '.jpg', BASE).href);
    t.flipY = false; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.wrapS = t.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
    t.anisotropy = lite ? 2 : Math.min(8, R.capabilities.getMaxAnisotropy());
    return keep(t);
  };
  const [bin, lightMap, ...maps] = await Promise.all([
    fetch(new URL('room.dat', BASE)).then(r => r.arrayBuffer()).then(b => {
      const h = new Uint8Array(b, 0, 2);   // squeezed, unless the server has already opened it out
      return h[0] === 31 && h[1] === 139 ? new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : b;
    }),
    tex('light', false, false),
    ...names.map(n => tex(n, true, /floor|tyre|ply/.test(n))),
  ]);
  const HAUL = makeTrophies;
  const map = Object.fromEntries(names.map((n, i) => [n, maps[i]]));

  // ---------------------------------------------------------- where the signs are
  const W = PLACE.wall, along = new THREE.Vector3(W.x1 - W.x0, 0, W.z1 - W.z0).normalize();
  const out = new THREE.Vector3(-along.z, 0, along.x); if (out.z < 0) out.negate();
  const onWall = (x, y, d) => new THREE.Vector3(x, y, W.z0 + (W.z1 - W.z0) * (x - W.x0) / (W.x1 - W.x0)).addScaledVector(out, d);
  const centre = k => onWall(PLACE[k].x, PLACE[k].y, PLACE[k].out);
  const redAt = centre('red').add(new THREE.Vector3(...RED.move)), tsAt = centre('ts');
  const redW = PLACE.red.width * RED.scale, tsW = PLACE.ts.width;

  // ---------------------------------------------------------- shared uniforms
  const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const seg = (c, dx, dy) => [c.clone().addScaledVector(along, -dx).add(V3(0, dy, 0)), c.clone().addScaledVector(along, dx).add(V3(0, dy, 0))];
  const lines = [...seg(redAt, redW * .42, .02), ...seg(tsAt, tsW * .46, tsW * .22), ...seg(tsAt, tsW * .46, -tsW * .22)];
  const U = {
    uScale: {value: V3(...meta.scale)}, lightMap: {value: lightMap},
    cRoom: {value: V3()}, cTs: {value: V3()}, cRed: {value: V3()},
    uA: {value: [lines[0], lines[2], lines[4]]}, uB: {value: [lines[1], lines[3], lines[5]]},
    uRedAt: {value: redAt.clone().addScaledVector(out, .12)}, uTsAt: {value: tsAt},
    uHaze: {value: 0}, uMirror: {value: 1}, uTime: {value: 0},
  };

  const COMMON = `
    uniform vec3 cRoom,cTs,cRed,uRedAt,uTsAt; uniform float uHaze;
    // light scattered by the thin haze between the eye and a point, from a lamp at l
    float airlight(vec3 eye,vec3 p,vec3 l){vec3 d=p-eye;float len=length(d);d/=len;vec3 q=l-eye;float t=dot(q,d);float h=sqrt(max(dot(q,q)-t*t,.02))+.12;
      return (atan((len-t)/h)-atan(-t/h))/h*exp(-h*h*.9);}
    vec3 haze(vec3 eye,vec3 p){
      return uHaze*(cRed*(airlight(eye,p,uRedAt+vec3(-.55,0,0))+airlight(eye,p,uRedAt+vec3(.55,0,0)))*.0085
        + cTs*airlight(eye,p,uTsAt+vec3(0,0,.1))*.0045 + cRoom*.0014*smoothstep(2.,8.,length(p-eye)));}
  `;
  const VERT = `
    attribute vec4 col; attribute vec4 lit; attribute vec2 uv2;
    uniform float uMirror;
    varying vec3 vP,vN; varying vec2 vUv,vUv2; varying vec4 vC,vL;
    void main(){
      vec4 w=modelMatrix*vec4(position,1.); vec4 cp=projectionMatrix*viewMatrix*w;
      vP=w.xyz; vP.y*=uMirror; vN=mat3(modelMatrix)*normal; vN.y*=uMirror;
      vUv=uv/4096.; vUv2=uv2; vC=col; vL=lit; gl_Position=cp; }`;
  const FRAG = `
    uniform sampler2D map,lightMap,uRefl0,uRefl1; uniform vec3 uScale,uA[3],uB[3]; uniform float uMirror,uTime,uReflect; uniform vec2 uRes;
    #ifdef FLOOR
    uniform sampler2D uFa,uFn,uSlab,uAgg,uNz;
    #endif
    varying vec3 vP,vN; varying vec2 vUv,vUv2; varying vec4 vC,vL;
    ${COMMON}
    // a tube of light seen in a glossy face
    float tubeSpec(vec3 a,vec3 b,vec3 p,vec3 r,float sh){
      vec3 l0=a-p,ld=b-a; float rl=dot(r,ld); float t=clamp((dot(r,l0)*rl-dot(l0,ld))/max(dot(ld,ld)-rl*rl,1e-4),0.,1.);
      vec3 l=l0+ld*t; float d=length(l); return pow(max(dot(r,l/d),0.),sh)*min(1.,.9/(d*d*.12+.2)); }
    float lampSpec(vec3 lp,vec3 p,vec3 r,float sh){return pow(max(dot(r,normalize(lp-p)),0.),sh);}
    void main(){
      vec3 eye=cameraPosition; eye.y*=uMirror;
      vec3 N=normalize(vN), Vd=normalize(eye-vP); if(dot(N,Vd)<-.05) N=-N;
    #ifdef MAP
      vec3 t=texture2D(map,vUv).rgb; vec3 alb=t*vC.rgb;
    #else
      vec3 alb=pow(vC.rgb,vec3(2.2));
    #endif
    #ifdef LMAP
      vec3 L=texture2D(lightMap,vUv2).rgb;
    #else
      vec3 L=vL.rgb;
    #endif
      L=L*L*uScale;
      vec3 c=alb*(L.r*cRoom+L.g*cTs+L.b*cRed);
      float gl=vC.a, nv=clamp(dot(N,Vd),0.,1.), fr=.05+.95*pow(1.-nv,4.);
      if(gl>.06){
        vec3 r=reflect(-Vd,N); float sh=6.+gl*gl*gl*260., k=gl*gl*(.25+fr*1.4)*(1.+gl*2.);
        vec3 s=cRed*tubeSpec(uA[0],uB[0],vP,r,sh)*min(1.,L.b*9.+.12)*.9
             + cTs*(tubeSpec(uA[1],uB[1],vP,r,sh*1.5)+tubeSpec(uA[2],uB[2],vP,r,sh*1.5))*min(1.,L.g*9.+.08)*.7
             + cRoom*(lampSpec(vec3(-2.4,3.3,-4.5),vP,r,sh)+lampSpec(vec3(.55,3.3,-4.6),vP,r,sh)+lampSpec(vec3(1.9,3.2,-2.4),vP,r,sh)*.8+lampSpec(vec3(0.,2.6,1.5),vP,r,sh*.3)*.35)*min(1.,L.r*5.+.05);
        c+=min(s*k*.55,vec3(.55));
        float edge=pow(1.-nv,1.6)*gl*gl;
        c+=edge*(cRed*max(dot(N,normalize(uRedAt-vP)),0.)*min(1.,L.b*12.+.25)*.11+cTs*max(dot(N,normalize(uTsAt-vP)),0.)*min(1.,L.g*12.+.2)*.09)*(.4+6.*dot(alb,vec3(.33)))*(gl<.55&&gl>.45?3.2:1.);   // tread most of all
        // what the rest of the room lends a shiny edge
        c+=fr*gl*(cRed*L.b+cTs*L.g+cRoom*L.r)*.12;
      }
    #ifdef FLOOR
      // the same concrete as the circuit: patches worn to a shine beside patches that are not, and a fine bumpy skin that breaks every light into ripples
      float d=length(eye-vP), near=1.-smoothstep(4.,15.,d), fd=1.-smoothstep(9.,26.,d); vec2 p=vP.xz, pu=p/14.+vec2(.5,.62);
      vec3 fa=pow(texture2D(uFa,pu).rgb,vec3(2.2)), fn=texture2D(uFn,pu).rgb; float ro=fn.r; vec2 sl=(fn.gb-.502)*.77, q=mat2(.8,.6,-.6,.8)*p, p3=mat2(.34,.94,-.94,.34)*p; float bare=smoothstep(.36,.52,ro);
      vec3 g1=texture2D(uSlab,p*.83).rgb*2.,g2=texture2D(uAgg,q*1.1).rgb*2.,n1=texture2D(uNz,q*1.9).rgb,n2=texture2D(uNz,p*.17).rgb,n3=texture2D(uNz,q*.55+.4).rgb;
      fa*=mix(vec3(1.),mix(g1,g2,bare),near); fa*=1.+(n2.b-.5)*.20+(n3.b-.5)*.16; fa*=1.+n1.r*.025*near; fa=mix(vec3(dot(fa,vec3(.3,.59,.11)))*vec3(.985,1.,.985),fa,.42);
      ro+=(n2.b-.5)*.20+(n3.b-.5)*.18+(g1.g-1.)*.22*near+n1.r*.03*near; sl+=(n1.gb-.5)*.014*near*(1.+3.*bare)+(n3.bg-.5)*vec2(.012,.008); ro=clamp((ro-.055)/.829,.10,.95);
      vec3 g3=(texture2D(uNz,q*7.3).rgb+texture2D(uNz,p3*4.9+.2).rgb)*.5,g4=(texture2D(uNz,p3*2.17+.4).rgb+texture2D(uNz,q*1.31+.7).rgb)*.5; g3=(g3-.5)*1.35+.5; g4=(g4-.5)*1.35+.5;
      vec2 rs=sl*1.7; {float q9=length(rs); rs*=.095*tanh(q9/.12)/max(q9,1e-4);} rs+=((g3.gb-.5)*.17*near+(g4.rg-.5)*.10*fd)*(.45+1.3*smoothstep(.22,.5,ro)); rs*=fd;
      float al=mix(.10,clamp(ro*ro*1.35,.035,.46),.72); vec3 ns=normalize(vec3(-rs.x,1.,-rs.y)); {vec3 dn=fwidth(ns); al=sqrt(al*al+min(.10,dot(dn,dn)*.30));}
      // the plain light, lifted and dropped by the bumps
      vec3 lr=normalize(uRedAt-vP),lt=normalize(uTsAt-vP),lm=normalize(vec3(0.,3.2,-3.6)-vP); vec3 rel=vec3(dot(ns,lm)/max(lm.y,.08),dot(ns,lt)/max(lt.y,.08),dot(ns,lr)/max(lr.y,.08)); rel=mix(vec3(1.),clamp(rel,.3,2.),.85*fd);
      c=fa*FLOORK*(L.r*cRoom*rel.x+L.g*cTs*rel.y+L.b*cRed*rel.z);
      // every lamp in it
      vec3 r=reflect(-Vd,ns); r.y=abs(r.y); float a2=al*al, sh=2./max(a2,.0004)*.5, nk=min(sh,900.)*.0105; float fs=.042+.958*pow(1.-max(dot(ns,Vd),0.),5.);
      vec3 st=cRed*tubeSpec(uA[0],uB[0],vP,r,sh)*min(1.,L.b*9.+.12)*.9
        + cTs*(tubeSpec(uA[1],uB[1],vP,r,sh)+tubeSpec(uA[2],uB[2],vP,r,sh))*min(1.,L.g*9.+.08)*.7
        + cRoom*(lampSpec(vec3(-2.4,3.3,-4.5),vP,r,sh)+lampSpec(vec3(.55,3.3,-4.6),vP,r,sh)+lampSpec(vec3(1.9,3.2,-2.4),vP,r,sh)*.8+lampSpec(vec3(0.,2.6,1.5),vP,r,sh)*.35)*min(1.,L.r*5.+.05);
      st*=nk*fs*SHINEK; c+=st/(1.+max(st.r,max(st.g,st.b))*.5);
      // and the room upside down in it: sharp where it is worn smooth, smeared downwards everywhere else, pulled about by the bumps
      vec2 sc=gl_FragCoord.xy/uRes, off=-(sl*vec2(.30,.6)+rs*vec2(.22,.55))/max(d*.35,.6); float w=(ro*ro*.9+.008)*.55; vec3 rf=vec3(0.); float W=0.;
      for(int i=0;i<RT;i++){float f=(float(i)+.5)/float(RT)*2.-1.,k=exp(-f*f*2.2); vec2 z=sc+off+vec2(f*w*.10,f*w*.42); rf+=mix(texture2D(uRefl0,z).rgb,texture2D(uRefl1,z).rgb,clamp(ro*2.2-.25,0.,1.))*k; W+=k;}
      float F=(.042+.958*pow(1.-nv,5.))*.9+.035; c=c*(1.-F)+rf/W*uReflect*F*REFLK;
    #endif
      c+=haze(eye,vP);
      gl_FragColor=vec4(max(c,vec3(0.)),length(cameraPosition-vec3(vP.x,vP.y*uMirror,vP.z))/32.);
    }`;

  // ---------------------------------------------------------- the room
  const scene = new THREE.Scene(), room = new THREE.Group(); scene.add(room);
  // the circuit's concrete, from the circuit's own pictures
  const CON = Object.fromEntries((await Promise.all([['uFa', './slab_a.jpg'], ['uFn', './slab_n.jpg'], ['uSlab', '../../helmet/slab.jpg'], ['uAgg', '../../helmet/agg.jpg'], ['uNz', '../../helmet/nz.jpg']].map(async ([k, f]) => {
    const t = await loader.loadAsync(new URL(f, BASE).href); t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = /slab_/.test(f) ? THREE.MirroredRepeatWrapping : THREE.RepeatWrapping; t.anisotropy = lite ? 4 : Math.min(8, R.capabilities.getMaxAnisotropy()); return [k, {value: keep(t)}];
  }))));
  const refl = {uRefl0: {value: null}, uRefl1: {value: null}, uRes: {value: new THREE.Vector2(1, 1)}, uReflect: {value: 1}};
  let floorMesh = null;
  for (const m of meta.meshes) {
    const n = m.nv, i16 = new Int16Array(bin, m.v, n * 12), u8 = new Uint8Array(bin, m.v, n * 24), i8 = new Int8Array(bin, m.v, n * 24), u16 = new Uint16Array(bin, m.v, n * 12);
    const pos = new Int16Array(n * 3), nor = new Int8Array(n * 3), uv = new Int16Array(n * 2), col = new Uint8Array(n * 4), lit = new Uint8Array(n * 4), uv2 = new Uint16Array(n * 2);
    for (let i = 0; i < n; i++) {
      for (let k = 0; k < 3; k++) { pos[i * 3 + k] = i16[i * 12 + k]; nor[i * 3 + k] = i8[i * 24 + 8 + k]; }
      uv[i * 2] = i16[i * 12 + 6]; uv[i * 2 + 1] = i16[i * 12 + 7];
      for (let k = 0; k < 4; k++) { col[i * 4 + k] = u8[i * 24 + 16 + k]; lit[i * 4 + k] = u8[i * 24 + 20 + k]; }
      uv2[i * 2] = u16[i * 12 + 10]; uv2[i * 2 + 1] = u16[i * 12 + 11];
    }
    const g = keep(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3, true));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setAttribute('col', new THREE.BufferAttribute(col, 4, true));
    g.setAttribute('lit', new THREE.BufferAttribute(lit, 4, true));
    g.setAttribute('uv2', new THREE.BufferAttribute(uv2, 2, true));
    g.setIndex(new THREE.BufferAttribute(m.big ? new Uint32Array(bin.slice(m.i, m.i + m.ni * 4)) : new Uint16Array(bin.slice(m.i, m.i + m.ni * 2)), 1));
    let mat;
    if (m.name === 'lamp') mat = keep(new THREE.ShaderMaterial({uniforms: U, side: THREE.DoubleSide,
      vertexShader: 'varying float d;void main(){vec4 q=viewMatrix*modelMatrix*vec4(position,1.);d=length(q.xyz)/32.;gl_Position=projectionMatrix*q;}',
      fragmentShader: 'varying float d;uniform vec3 cRoom;void main(){gl_FragColor=vec4(cRoom*9.,d);}'}));
    else {
      const defines = {}; if (m.tex) defines.MAP = ''; if (m.lmap) defines.LMAP = ''; if (m.name === 'floor') Object.assign(defines, {FLOOR: '', RT: lite ? 5 : 9, FLOORK: '1.0', SHINEK: '2.6', REFLK: '1.08'});
      mat = keep(new THREE.ShaderMaterial({uniforms: {...U, ...refl, map: {value: m.tex ? map[m.tex] : null}, ...(m.name === 'floor' ? CON : {})}, defines, vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide}));
    }
    const o = new THREE.Mesh(g, mat); o.scale.setScalar(1 / 2000); o.frustumCulled = false; room.add(o);
    if (m.name === 'floor') floorMesh = o;
    o.renderOrder = m.name === 'floor' ? 2 : 0;
  }

  // ---------------------------------------------------------- the neon
  // red: The / Kar / tel / the underline / HOME / LAND are wired as separate lengths
  const SEC = 8;       // 0..5 red, 6..7 white
  const uSec = {value: new Float32Array(SEC)};
  const tubeGeo = (paths, radius, sides) => {
    const P = [], N = [], S = [], A = [], I = []; let base = 0;
    paths.forEach(({pts, sec}, pi) => {
      // drop doubled points
      const p = pts.filter((q, i) => !i || q.distanceTo(pts[i - 1]) > 1e-3), n = p.length; if (n < 2) return;
      let ref = out.clone(), run = 0;
      for (let i = 0; i < n; i++) {
        const t = p[Math.min(n - 1, i + 1)].clone().sub(p[Math.max(0, i - 1)]).normalize();
        ref.addScaledVector(t, -ref.dot(t)).normalize(); const b = t.clone().cross(ref);
        if (i) run += p[i].distanceTo(p[i - 1]);
        for (let s = 0; s <= sides; s++) {
          const a = s / sides * Math.PI * 2, d = ref.clone().multiplyScalar(Math.cos(a)).addScaledVector(b, Math.sin(a));
          const r = (i === 0 || i === n - 1) ? radius * .8 : radius;
          P.push(p[i].x + d.x * r, p[i].y + d.y * r, p[i].z + d.z * r); N.push(d.x, d.y, d.z); S.push(sec); A.push(run + pi * 1.7);
        }
      }
      for (let i = 0; i < n - 1; i++) for (let s = 0; s < sides; s++) {
        const a = base + i * (sides + 1) + s, c = a + sides + 1; I.push(a, a + 1, c + 1, a, c + 1, c);
      }
      base += n * (sides + 1);
    });
    const g = keep(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('sec', new THREE.Float32BufferAttribute(S, 1)); g.setAttribute('run', new THREE.Float32BufferAttribute(A, 1)); g.setIndex(I);
    return g;
  };
  const world = (at, w) => ([u, v]) => at.clone().addScaledVector(along, u * w).add(V3(0, v * w, 0));
  const subXs = SIGN.sub.map(s => s[0][0]), subMid = (Math.min(...subXs) + Math.max(...subXs)) / 2;
  const redPaths = [
    ...SIGN.script.map((s, i) => ({pts: s.map(world(redAt, redW)), sec: i < 4 ? 0 : i < 8 ? 1 : i === SIGN.script.length - 1 ? 3 : 2})),
    ...SIGN.sub.map(s => ({pts: s.map(world(redAt, redW)), sec: s[0][0] < subMid ? 4 : 5})),
  ];
  // the white outline is one long run, lit from two ends
  const tsLoop = SIGN.ts, half = Math.floor(tsLoop.length / 2);
  const dense = pts => { const o = [pts[0]]; for (let i = 1; i < pts.length; i++) { const a = o[o.length - 1], b = pts[i], n = Math.ceil(a.distanceTo(b) / .04) || 1, a0 = a.clone(); for (let k = 1; k <= n; k++) o.push(a0.clone().lerp(b, k / n)); } return o; };
  const tsPaths = [{pts: dense(tsLoop.slice(0, half + 1).map(world(tsAt, tsW))), sec: 6}, {pts: dense(tsLoop.slice(half).map(world(tsAt, tsW))), sec: 7}];
  const neonMat = (colour, hot, power, uneven) => keep(new THREE.ShaderMaterial({
    uniforms: {...U, uSec, uColour: {value: colour}, uHot: {value: hot}, uPower: {value: power}, uUneven: {value: uneven}, uCore: {value: hot.x > hot.z * 1.5 ? 7 : 2.5}},
    vertexShader: `attribute float sec,run; uniform float uSec[${SEC}],uMirror; varying vec3 vP,vN; varying float vOn,vRun;
      void main(){vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; vP.y*=uMirror; vN=mat3(modelMatrix)*normal; vN.y*=uMirror; vOn=uSec[int(sec+.5)]; vRun=run; gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `uniform vec3 uColour,uHot; uniform float uCore,uPower,uUneven,uMirror; varying vec3 vP,vN; varying float vOn,vRun; ${COMMON}
      void main(){vec3 eye=cameraPosition; eye.y*=uMirror; float nv=min(1.,abs(dot(normalize(vN),normalize(eye-vP))));
        float u=1.-uUneven*(.5+.32*sin(vRun*5.3)+.2*sin(vRun*13.7+2.)+.1*sin(vRun*41.));
        vec3 c=mix(uColour*.36,uHot,pow(nv,uCore))*uPower*u*vOn;
        c+=(cRed*.10+cRoom*.05)*(.25+pow(1.-nv,2.))+vec3(.012,.010,.010);    // dull glass when it is off
        gl_FragColor=vec4(c+haze(eye,vP),length(cameraPosition-vec3(vP.x,vP.y*uMirror,vP.z))/32.);}`,
  }));
  const redTube = new THREE.Mesh(tubeGeo(redPaths, PLACE.red.radius * RED.scale, lite ? 6 : 8), neonMat(V3(...LOOK.redColour), V3(1.0, .50, .36), LOOK.redTube, .12));
  const tsTube = new THREE.Mesh(tubeGeo(tsPaths, PLACE.ts.radius, lite ? 6 : 8), neonMat(V3(...LOOK.tsColour), V3(.95, .98, 1.0), LOOK.tsTube, .5));
  redTube.frustumCulled = tsTube.frustumCulled = false; room.add(redTube, tsTube); tsTube.visible = SHOW_TS;

  const haul = await HAUL({THREE, BASE, U, COMMON, keep, lite, R}); room.add(haul.group);

  // two motes of dust in the light
  const moteG = keep(new THREE.BufferGeometry()); moteG.setAttribute('position', new THREE.Float32BufferAttribute([-2.4, 1.7, -5.2, -3.6, 1.1, -5.6], 3));
  const motes = new THREE.Points(moteG, keep(new THREE.ShaderMaterial({uniforms: {...U, uPx: {value: 400}}, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    vertexShader: 'uniform float uTime,uPx;void main(){vec3 p=position+vec3(sin(uTime*.11+position.x*9.)*.35,sin(uTime*.07+position.z)*.22,cos(uTime*.09+position.x)*.2);vec4 mv=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=max(1.5,.011*uPx/-mv.z);}',
    fragmentShader: 'uniform vec3 cRed,cRoom;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4((cRed*.035+cRoom*.05)*smoothstep(.5,.1,d),1.);}'})));
  motes.frustumCulled = false; scene.add(motes);

  // ---------------------------------------------------------- the picture: HDR, glow, film
  const HDR = {type: THREE.HalfFloatType, depthBuffer: false};
  let rtScene, rtMirror, mips = [], mirrorMips = [], W_ = 2, H_ = 2;
  const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quadScene = new THREE.Scene();
  const quadG = keep(new THREE.BufferGeometry()); quadG.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const quad = new THREE.Mesh(quadG); quad.frustumCulled = false; quadScene.add(quad);
  const pass = (frag, uniforms, extra = {}) => keep(new THREE.ShaderMaterial({uniforms, depthTest: false, depthWrite: false, ...extra,
    vertexShader: 'varying vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 v;' + frag}));
  const down = pass(`uniform sampler2D tex;uniform vec2 px;void main(){
      vec3 c=texture2D(tex,v).rgb*.5; c+=(texture2D(tex,v+px).rgb+texture2D(tex,v-px).rgb+texture2D(tex,v+vec2(px.x,-px.y)).rgb+texture2D(tex,v-vec2(px.x,-px.y)).rgb)*.125;
      gl_FragColor=vec4(min(c,vec3(40.)),1.);}`, {tex: {value: null}, px: {value: new THREE.Vector2()}});
  const up = pass(`uniform sampler2D tex;uniform vec2 px;uniform float k;void main(){
      vec3 c=texture2D(tex,v+vec2(-px.x,0)).rgb+texture2D(tex,v+vec2(px.x,0)).rgb+texture2D(tex,v+vec2(0,px.y)).rgb+texture2D(tex,v+vec2(0,-px.y)).rgb;
      c=c*2.+texture2D(tex,v+px).rgb+texture2D(tex,v-px).rgb+texture2D(tex,v+vec2(px.x,-px.y)).rgb+texture2D(tex,v-vec2(px.x,-px.y)).rgb+texture2D(tex,v).rgb*4.;
      gl_FragColor=vec4(c/16.*k,1.);}`, {tex: {value: null}, px: {value: new THREE.Vector2()}, k: {value: 1}}, {blending: THREE.AdditiveBlending, transparent: true});
  const film = pass(`uniform sampler2D tex,glow;uniform float uT,uBloom,uExp,uGrain,uDip;uniform vec2 uRes;
    float h(vec2 p){p=fract(p*vec2(443.897,441.423));p+=dot(p,p.yx+19.19);return fract((p.x+p.y)*p.x);}
    void main(){
      vec3 c=texture2D(tex,v).rgb; vec2 e=1./vec2(textureSize(tex,0)); vec3 n=(texture2D(tex,v+vec2(e.x,0.)).rgb+texture2D(tex,v-vec2(e.x,0.)).rgb+texture2D(tex,v+vec2(0.,e.y)).rgb+texture2D(tex,v-vec2(0.,e.y)).rgb)*.25;
      float sy=dot(c,vec3(.3,.6,.1)),sn=dot(n,vec3(.3,.6,.1)); c*=clamp(1.+.55*(sy-sn)/max(max(sy,sn),.02),.75,1.30);      // a little crispness back, never enough for a halo
      c=(c+texture2D(glow,v).rgb*uBloom)*uExp;
      vec2 q=v-.5; c*=1.-.62*pow(clamp(dot(q,q)*1.9,0.,1.),1.4);
      float m=max(max(c.r,c.g),max(c.b,1e-4)), tm=(m*(2.51*m+.03))/(m*(2.43*m+.59)+.14);
      vec3 a=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);
      c=mix(a, c*tm/m, .75); c+=vec3(.9,.55,.45)*smoothstep(2.5,9.,m)*.22;   // only the very core goes pale
      c=pow(clamp(c,0.,1.),vec3(1./2.2));
      float y=dot(c,vec3(.2126,.7152,.0722)); c=mix(vec3(y),c,1.06); c=mix(c,c*c*(3.-2.*c),.22);                 // a film's contrast
      c+=vec3(-.006,.0,.012)*(1.-y)*(1.-y);                       // cool in the shadows
      float g=h(floor(gl_FragCoord.xy/1.5)+fract(uT*24.)*91.)+h(floor(gl_FragCoord.xy/1.5)+37.+fract(uT*24.)*53.)-1.;
      c+=g*uGrain*(.030-.016*y);
      c=c*(1.-6./255.)+6./255.;
      gl_FragColor=vec4(c*uDip,1.);}`, {uDip: {value: 1}, tex: {value: null}, glow: {value: null}, uT: U.uTime, uBloom: {value: .1}, uExp: {value: 1}, uGrain: {value: 1}, uRes: refl.uRes});
  // each picture laid over the ones before it, with the camera nudged by less than a dot each time: thin wires, beads and bright edges hold still instead of sparkling
  const steady = pass(`uniform sampler2D tex,hist;uniform mat4 iv,pv;uniform vec3 cp;uniform vec2 px,jit,res;uniform float rst,live;
    vec3 sq(vec3 c){return c/(1.+max(c.r,max(c.g,c.b)));} vec3 un(vec3 c){return c/max(1.-max(c.r,max(c.g,c.b)),.02);}
    vec4 past(vec2 u){vec2 p=u*res,c=floor(p-.5)+.5,f=p-c,a=f*(-.5+f*(1.-.5*f)),b=1.+f*f*(-2.5+1.5*f),d=f*(.5+f*(2.-1.5*f)),e=f*f*(-.5+.5*f),g=b+d,m=(c+d/g)/res,l=(c-1.)/res,h=(c+2.)/res;
      vec4 s=texture2D(hist,m)*g.x*g.y+texture2D(hist,vec2(m.x,l.y))*g.x*a.y+texture2D(hist,vec2(m.x,h.y))*g.x*e.y+texture2D(hist,vec2(l.x,m.y))*a.x*g.y+texture2D(hist,vec2(h.x,m.y))*e.x*g.y;return max(s/(g.x*g.y+g.x*a.y+g.x*e.y+a.x*g.y+e.x*g.y),vec4(0.));}
    void main(){
      vec2 u=v+jit; vec3 m=vec3(0.),q=vec3(0.),now=vec3(0.); float w=0.,near=9.; vec2 at=u/px,ce=floor(at)+.5;
      for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 s=ce+vec2(x,y);vec4 t=texture2D(tex,s*px);vec3 c=sq(t.rgb);vec2 d=s-at;float k=exp(-2.2*dot(d,d));now+=c*k;w+=k;m+=c;q+=c*c;near=min(near,t.a);}
      now/=w;m/=9.;q=sqrt(max(q/9.-m*m,vec3(0.)));
      vec4 r=iv*vec4(v*2.-1.,1.,1.);vec3 wp=cp+normalize(r.xyz/r.w-cp)*near*32.;vec4 p=pv*vec4(wp,1.);vec2 o=p.xy/p.w*.5+.5;
      if(rst>.5||p.w<=0.||any(lessThan(o,vec2(0.)))||any(greaterThan(o,vec2(1.)))){gl_FragColor=vec4(un(now),near);return;}
      vec4 h=past(o);vec3 c=sq(h.rgb),lo=m-q*1.6,hi=m+q*1.6,cl=clamp(c,lo,hi);
      // something has come out from behind something else, or the neon has flickered: believe the new picture. Otherwise the old one knows best
      float moved=clamp(max(smoothstep(.03,.10,abs(h.a-near)/max(near,.02)),live),0.,1.);
      c=mix(c,cl,mix(.10,1.,moved));
      gl_FragColor=vec4(un(mix(c,now,mix(.075,.35,moved))),near);}`,
    {tex: {value: null}, hist: {value: null}, iv: {value: new THREE.Matrix4()}, pv: {value: new THREE.Matrix4()}, cp: {value: V3()}, px: {value: new THREE.Vector2()}, jit: {value: new THREE.Vector2()}, res: {value: new THREE.Vector2()}, rst: {value: 1}, live: {value: 0}});
  let past = [], turn = 0, fresh = true, count = 0, wasRed = 0; const VP = new THREE.Matrix4(), WAS = new THREE.Matrix4(), CLEAN = new THREE.Matrix4(), NUDGE = new THREE.Matrix4();
  const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r - .5; };
  const blit = (mat, target) => { quad.material = mat; R.setRenderTarget(target); R.render(quadScene, quadCam); };

  const camera = new THREE.PerspectiveCamera(36, 2, .1, 40);
  let across = SHOTS[0].across;
  function lens(a) {
    across = a; const t = Math.tan(a * Math.PI / 360);
    camera.fov = 2 * Math.atan(Math.max(t / camera.aspect, t * .482)) * 180 / Math.PI; camera.updateProjectionMatrix();
    if (motes) motes.material.uniforms.uPx.value = H_ / 2 / Math.tan(camera.fov * Math.PI / 360);
  }
  function resize(w, h) {
    const dpr = Math.min(window.devicePixelRatio || 1, lite ? 1.5 : 2), area = lite ? 1.0e6 : 2.1e6;
    const k = Math.min(dpr, Math.sqrt(area / Math.max(1, w * h)));
    W_ = Math.max(2, Math.round(w * k)); H_ = Math.max(2, Math.round(h * k));
    camera.aspect = w / h;
    lens(across);
    for (const r of [rtScene, rtMirror, ...mips, ...mirrorMips, ...past]) r && r.dispose();
    // the steadied picture is kept finer than the one that is drawn: the nudges fill in what lies between
    { const f = Math.min(lite ? 1.45 : 1.3, Math.max(1, Math.min(window.devicePixelRatio || 1, 3) / k)); past = [0, 1].map(() => new THREE.WebGLRenderTarget(Math.round(W_ * f), Math.round(H_ * f), HDR)); fresh = true; }
    rtScene = new THREE.WebGLRenderTarget(W_, H_, {type: THREE.HalfFloatType, samples: lite ? 2 : 4});
    rtMirror = new THREE.WebGLRenderTarget(W_ >> 1, H_ >> 1, {type: THREE.HalfFloatType});
    mips = []; mirrorMips = [];
    for (let i = 1; i <= (lite ? 5 : 6); i++) mips.push(new THREE.WebGLRenderTarget(Math.max(2, W_ >> i), Math.max(2, H_ >> i), HDR));
    for (let i = 2; i <= 3; i++) mirrorMips.push(new THREE.WebGLRenderTarget(Math.max(2, W_ >> i), Math.max(2, H_ >> i), HDR));
    refl.uRes.value.set(W_, H_); lens(across);
  }

  // ---------------------------------------------------------- flicker
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const lev = {ts: 0, red: 0}, sparks = [];
  // [start of strike, then on/off times]: a proper start-up stutter
  const STRIKE = [[.9, .06, .10, .05, .22, .18, .05], [1.15, .04, .16, .09, .08, .05], [1.55, .05, .07, .04, .30, .12, .06, .05], [1.95, .08, .12, .05], [2.3, .04, .22, .07, .09, .05], [2.45, .05, .09, .13, .05, .04], [.25, .05, .12, .10, .06], [.45, .07, .08, .04]];
  const fl = STRIKE.map((s, i) => ({next: 5 + rnd() * 9 + i * .7, until: 0, depth: 0, was: 0}));
  function flicker(t) {
    let red = 0; const s = uSec.value;
    for (let i = 0; i < SEC; i++) {
      const st = STRIKE[i]; let on = 1;
      if (!calm) {
        let at = st[0]; if (t < at) on = 0;
        else { on = 1; for (let k = 1; k < st.length; k++) { if (t < at + st[k]) { on = k & 1 ? 1 : .06; break; } at += st[k]; } }
      }
      const f = fl[i], tired = i === 2, white = i >= 6;
      if (!calm) {
        if (t > f.next && t > 4) {
          f.until = t + (rnd() < .7 ? .07 + rnd() * .2 : .4 + rnd() * .5); f.depth = white ? .18 + rnd() * .25 : .35 + rnd() * .55;
          f.next = t + (tired ? 2.5 + rnd() * 5 : white ? 14 + rnd() * 20 : 8 + rnd() * 16);
          if (!white && !tired && rnd() < .16) for (let j = 0; j < 6; j++) { fl[j].until = f.until; fl[j].depth = f.depth; }   // the whole sign sags
        }
        if (t < f.until) on *= 1 - f.depth * (.55 + .45 * Math.sign(Math.sin(t * 71 + i * 2.1) + .35 * Math.sin(t * 193)));
        on *= 1 + .018 * Math.sin(t * 47 + i * 1.9) + .012 * Math.sin(t * 113 + i) + (tired ? .03 * Math.sin(t * 29) - .1 : 0);   // mains shimmer
        if (on - f.was > .35) sparks.push({at: t, red: !white, size: on - f.was});
      }
      f.was = on; s[i] = Math.max(0, on);
      if (i < 6) red += s[i] * [.22, .2, .14, .12, .16, .16][i];
    }
    lev.red = Math.min(1, red); lev.ts = Math.min(1, (s[6] + s[7]) / 2);
    if (sparks.length > 12) sparks.splice(0, sparks.length - 12);
    const set = (u, c, k) => u.value.set(c[0] * k, c[1] * k, c[2] * k);
    set(U.cRoom, LOOK.roomColour, LOOK.room);
    set(U.cTs, LOOK.tsColour, LOOK.ts * lev.ts);
    set(U.cRed, LOOK.redColour, LOOK.red * lev.red); haul.red(lev.red);
  }

  // ---------------------------------------------------------- camera
  const A = new THREE.Vector3(), B = new THREE.Vector3(), aim = new THREE.Vector3();
  let still = null, reel = 0, shot = SHOTS[0], DIP = .42;   // still is set by view(): a fixed eye, for pictures. reel: seconds into the cut
  const LONG = SHOTS.reduce((a, x) => a + x.s, 0);
  function move(t, dt) {
    if (still) return;
    reel += dt; let q = calm ? 0 : reel % LONG, i = 0; while (q >= SHOTS[i].s) q -= SHOTS[i++].s;
    const x = SHOTS[i], u = q / x.s, k = calm ? .35 : i ? u * .5 + .5 * u * u * (3 - 2 * u) : .5 - .5 * Math.cos(Math.PI * u);
    if (x !== shot || across !== x.across) { shot = x; lens(x.across); fresh = true; }
    camera.position.fromArray(x.pos[0]).lerp(A.fromArray(x.pos[1]), k);
    aim.fromArray(x.look[0]).lerp(B.fromArray(x.look[1]), k);
    // a breath of black between one shot and the next
    film.uniforms.uDip.value = calm ? 1 : Math.min(1, (reel < DIP && !i ? DIP : q) / DIP, Math.max(0, x.s - q) / DIP);
    if (!calm) {   // slower things of other lengths, so it never stops dead and never quite comes round again
      const c = i ? .35 : 1;
      camera.position.x += .07 * c * Math.sin(t / 6.7 + 1); camera.position.y += .030 * c * Math.sin(t / 4.3); camera.position.z += .09 * c * Math.sin(t / 9.9);
      aim.x += .006 * Math.sin(t * 2.3) + .004 * Math.sin(t * 5.1); aim.y += .007 * Math.sin(t * 1.7 + 2) + .003 * Math.sin(t * 6.3);
    }
    camera.lookAt(aim);
    if (!calm) camera.rotateZ(.0022 * Math.sin(t * .83) + .001 * Math.sin(t * 2.9));
  }

  // ---------------------------------------------------------- draw
  // once, before the first picture: the room as the trophies see it, by its own lamps and then by the neon alone
  let seen = false;
  function see() {
    seen = true; const was = [U.cRoom.value.clone(), U.cRed.value.clone(), uSec.value.slice(), U.uHaze.value]; motes.visible = false; refl.uReflect.value = 0; refl.uRefl0.value = refl.uRefl1.value = null; U.uHaze.value = 0;
    const cc = R.getClearColor(new THREE.Color()), ca = R.getClearAlpha(), ac = R.autoClear; R.setClearColor(0x020203, 1); R.autoClear = true;
    haul.look(scene, i => { U.cRoom.value.fromArray(LOOK.roomColour).multiplyScalar(i ? 0 : LOOK.room); U.cRed.value.fromArray(LOOK.redColour).multiplyScalar(i ? LOOK.red : 0); uSec.value.fill(i ? 1 : 0); });
    R.setClearColor(cc, ca); R.autoClear = ac; U.cRoom.value.copy(was[0]); U.cRed.value.copy(was[1]); uSec.value.set(was[2]); U.uHaze.value = was[3]; motes.visible = true;
  }
  let clock = 0, sound = null, dead = false;
  const saved = {colour: new THREE.Color()};
  function draw(t, dt = 1 / 60) {
    if (dead) return;
    clock = t ?? clock + dt;
    U.uTime.value = clock; flicker(clock); move(clock, dt); if (!seen) see();
    if (sound) sound.tick();
    const target = R.getRenderTarget(), auto = R.autoClear, alpha = R.getClearAlpha(); R.getClearColor(saved.colour);
    R.autoClear = true; R.setClearColor(0x050507, 1);
    U.uHaze.value = LOOK.haze; refl.uReflect.value = LOOK.reflect; const near = still ? still.near : shot.near;
    // upside down, for the floor
    floorMesh.visible = false; motes.visible = false; room.scale.y = -1; U.uMirror.value = -1; haul.level(0);
    refl.uRefl0.value = null; refl.uRefl1.value = null;
    R.setRenderTarget(rtMirror); R.render(scene, camera);
    room.scale.y = 1; U.uMirror.value = 1; haul.level(near && !lite ? 2 : 1); floorMesh.visible = true; motes.visible = true;
    let src = rtMirror;
    for (const m of mirrorMips) { down.uniforms.tex.value = src.texture; down.uniforms.px.value.set(1.2 / src.width, 1.2 / src.height); blit(down, m); src = m; }
    refl.uRefl0.value = mirrorMips[0].texture; refl.uRefl1.value = mirrorMips[1].texture;
    CLEAN.copy(camera.projectionMatrix); camera.updateMatrixWorld(); VP.multiplyMatrices(CLEAN, camera.matrixWorldInverse);
    count = count % 32 + 1; const jx = halton(count, 2) / W_, jy = halton(count, 3) / H_;
    camera.projectionMatrix.premultiply(NUDGE.makeTranslation(jx * 2, jy * 2, 0));
    R.setRenderTarget(rtScene); R.render(scene, camera); camera.projectionMatrix.copy(CLEAN);
    { const Q = steady.uniforms, a = past[turn], b = past[turn ^= 1]; Q.tex.value = rtScene.texture; Q.hist.value = a.texture; Q.iv.value.copy(VP).invert(); Q.pv.value.copy(WAS); Q.cp.value.setFromMatrixPosition(camera.matrixWorld); Q.px.value.set(1 / W_, 1 / H_); Q.jit.value.set(jx, jy); Q.res.value.set(a.width, a.height);
      Q.rst.value = fresh || still ? 1 : 0; Q.live.value = Math.min(1, Math.abs(lev.red - wasRed) * 9); wasRed = lev.red; fresh = false; blit(steady, b); WAS.copy(VP); src = b; }
    const seen_ = src;
    // glow: down the sizes and back up
    for (const m of mips) { down.uniforms.tex.value = src.texture; down.uniforms.px.value.set(1 / src.width, 1 / src.height); blit(down, m); src = m; }
    R.autoClear = false;
    for (let i = mips.length - 1; i > 0; i--) { up.uniforms.tex.value = mips[i].texture; up.uniforms.px.value.set(1 / mips[i].width, 1 / mips[i].height); up.uniforms.k.value = .9; blit(up, mips[i - 1]); }
    film.uniforms.tex.value = seen_.texture; film.uniforms.glow.value = mips[0].texture;
    film.uniforms.uBloom.value = .11 * LOOK.bloom; film.uniforms.uExp.value = LOOK.exposure; film.uniforms.uGrain.value = LOOK.grain;
    blit(film, target);
    R.autoClear = auto; R.setClearColor(saved.colour, alpha); R.setRenderTarget(target);
  }

  // ---------------------------------------------------------- the buzz
  // e.sound(ctx, destination) -> {set(on), stop()}. Call it from the first touch.
  function makeSound(ctx, destination = ctx.destination) {
    if (sound) sound.stop();
    let on = true, nextSpark = 0;
    const master = ctx.createGain(); master.gain.value = 0;
    const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : ctx.createGain();
    master.connect(pan); pan.connect(destination);
    const tone = ctx.createGain(); tone.gain.value = 1; tone.connect(master);
    const oscs = [[100, 'sine', .5], [200, 'sine', .22], [300, 'sine', .12], [100.6, 'sawtooth', .10]].map(([f, type, v]) => {
      const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = f; g.gain.value = v; o.connect(g);
      if (type === 'sawtooth') { const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2300; bp.Q.value = .8; g.gain.value = .55; g.connect(bp); bp.connect(tone); } else g.connect(tone);
      o.start(); return o;
    });
    const nb = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), d = nb.getChannelData(0);
    for (let i = 0; i < d.length; i++) { const ph = (i / ctx.sampleRate * 100) % 1; d[i] = (Math.random() * 2 - 1) * Math.pow(Math.max(0, Math.sin(ph * Math.PI * 2)), 6); }   // rattles with the mains
    const rattle = ctx.createBufferSource(); rattle.buffer = nb; rattle.loop = true;
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1800; const rg = ctx.createGain(); rg.gain.value = .16;
    rattle.connect(hp); hp.connect(rg); rg.connect(tone); rattle.start();
    const zap = ctx.createBuffer(1, ctx.sampleRate * .12, ctx.sampleRate), z = zap.getChannelData(0);
    for (let i = 0; i < z.length; i++) z[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * .022)) * (Math.random() < .25 ? 1 : .15);
    const to = new THREE.Vector3();
    const api = {
      set(v) { on = !!v; if (!on) master.gain.setTargetAtTime(0, ctx.currentTime, .05); },
      tick() {
        if (ctx.state !== 'running') { sparks.length = 0; return; }
        const now = ctx.currentTime, level = SHOW_TS ? lev.red * .8 + lev.ts * .2 : lev.red, sag = 1 + (1 - lev.red) * 1.4;   // it rasps as it dips
        master.gain.setTargetAtTime(on ? .045 * level * sag : 0, now, .012);
        to.copy(redAt).project(camera); if (pan.pan) pan.pan.setTargetAtTime(Math.max(-.8, Math.min(.8, to.x * .7)), now, .1);
        for (const s of sparks.splice(0)) {
          if (!on || now < nextSpark) continue; nextSpark = now + .035;
          const src = ctx.createBufferSource(), g = ctx.createGain(); src.buffer = zap; src.playbackRate.value = .7 + Math.random() * .8;
          g.gain.value = (s.red ? .10 : .05) * s.size; src.connect(g); g.connect(pan); src.start();
        }
      },
      stop() { try { for (const o of oscs) o.stop(); rattle.stop(); } catch (_) {} master.disconnect(); pan.disconnect(); if (sound === api) sound = null; },
    };
    return (sound = api);
  }

  function dispose() {
    dead = true; if (sound) sound.stop();
    for (const r of [rtScene, rtMirror, ...mips, ...mirrorMips, ...past]) r && r.dispose();
    for (const o of own) o.dispose && o.dispose();
    own.length = 0; scene.clear(); mips = []; mirrorMips = [];
  }

  const size = R.getSize(new THREE.Vector2()); resize(size.x || 844, size.y || 390);
  return {
    resize, draw, sound: makeSound, dispose, long: LONG, shots: SHOTS,
    restart(at = 0) { reel = at; fresh = true; }, get shot() { return shot.n; }, haul,
    levels: () => ({red: lev.red, ts: lev.ts}),
    scene, camera,
    // for pictures: a fixed eye. shift moves the lens (as fractions of the picture)
    view(v) { still = v; film.uniforms.uDip.value = 1; if (!v) { camera.clearViewOffset(); resize(size.x, size.y); return; }
      camera.position.fromArray(v.pos); camera.lookAt(...v.look); camera.fov = v.fov; camera.aspect = v.aspect;
      if (v.shift) camera.setViewOffset(v.aspect * 1000, 1000, v.shift[0] * v.aspect * 1000, v.shift[1] * 1000, v.aspect * 1000, 1000); else camera.clearViewOffset();
      camera.updateProjectionMatrix(); },
  };
}
