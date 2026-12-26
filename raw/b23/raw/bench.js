// The phone test: add ?bench to the address. The kart drives two laps by itself. On the first every drawing step is timed (the chip is made to finish each
// one before the next starts); on the second the game runs as it does when you play, and the pace and picture quality are noted corner by corner.
// The result is a table to copy or screenshot. Nothing is sent anywhere.
const Z=16,wait=ms=>new Promise(r=>setTimeout(r,ms)),STEPS=['shadow','around','mirror','main','middle','join','blur','glare','meter','lens','file'];
const el=(tag,css,txt)=>{const e=document.createElement(tag);e.style.cssText=css;if(txt!=null)e.textContent=txt;return e};
async function run(box,say){
  const C=window.CLAY,H=window.CLAY_HC,G=window.RAWGAME,R=C.R,gl=R.getContext(),ui=document.getElementById('raw-ui'),N=C.D.n;
  const zone=()=>Math.min(Z-1,Math.floor((((C.s.hint%N)+N)%N)/N*Z)),info={ua:navigator.userAgent.replace(/^Mozilla\/5.0 /,'').slice(0,90),gpu:'',dpr:window.devicePixelRatio,screen:[innerWidth,innerHeight]};
  try{const x=gl.getExtension('WEBGL_debug_renderer_info');info.gpu=String(gl.getParameter(x?x.UNMASKED_RENDERER_WEBGL:gl.RENDERER)).slice(0,60)}catch(e){}
  if(ui)ui.style.display='none';const sOn=C.snd.on;G.demo.on(N-18);C.snd.on=sOn;await wait(2500);const mine=H.sizes();H.setQ?.(1080,.56);await wait(400);
  // ---- lap one: each step by itself
  const sync=()=>{try{const f=gl.getParameter(gl.IMPLEMENTATION_COLOR_READ_FORMAT),ty=gl.getParameter(gl.IMPLEMENTATION_COLOR_READ_TYPE);gl.readPixels(0,0,1,1,f,ty,ty===gl.FLOAT?new Float32Array(4):ty===gl.HALF_FLOAT?new Uint16Array(4):ty===gl.UNSIGNED_BYTE?new Uint8Array(4):new Uint32Array(4));gl.getError()}catch(e){}};
  const acc=[...Array(Z)].map(()=>({n:0,all:0,js:0,tn:0,tt:0,sc:0,rn:0,rt:0,s:Object.fromEntries(STEPS.map(k=>[k,0]))})),rr=R.render,dd=H.draw;let cur=null,inF=false,gpu=0,fn=0;
  R.render=function(s,c){if(!inF)return rr.call(this,s,c);const k=H.tname(R.getRenderTarget()),t0=performance.now();const q=rr.call(this,s,c);sync();const d=performance.now()-t0;cur.s[k]+=d;gpu+=d;return q};
  const T3=C.THREE,rs=new T3.Scene(),rc=new T3.OrthographicCamera(-1,1,1,-1,0,1),rq=new T3.Mesh(new T3.PlaneGeometry(2,2),new T3.ShaderMaterial({vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'precision highp float;void main(){vec2 p=gl_FragCoord.xy*.01;float s=0.;for(int i=0;i<40;i++){s+=sin(p.x+float(i))*cos(p.y*1.3+s);}gl_FragColor=vec4(fract(s));}',depthTest:false,depthWrite:false})),rT=new T3.WebGLRenderTarget(640,640);rq.frustumCulled=false;rs.add(rq);
  const ref=()=>{const k=R.getRenderTarget();R.setRenderTarget(rT);rr.call(R,rs,rc);sync();const t0=performance.now();rr.call(R,rs,rc);rr.call(R,rs,rc);sync();const d=(performance.now()-t0)/2;R.setRenderTarget(k);return d},refs=[];
  H.freeze=true;const sizeNow=()=>H.sizes().out.join('x');let res0=sizeNow(),resized=0;H.draw=(dt,on)=>{if(sizeNow()!==res0){resized++;res0=sizeNow()}cur=acc[zone()];if(fn%40===20){const d=ref();cur.rn++;cur.rt+=d;refs.push(d)}if(fn++%3){inF=true;gpu=0;const t0=performance.now();dd(dt,on);const d=performance.now()-t0;inF=false;if(gpu>0){cur.n++;cur.all+=d;cur.js+=d-gpu;cur.sc+=H.scale}}else{sync();const t0=performance.now();dd(dt,on);const d=performance.now()-t0;if(d<1.5)return;sync();cur.tn++;cur.tt+=performance.now()-t0}};
  info.sizes=H.sizes();let gone=0,last=C.s.hint,t0=performance.now();
  while(gone<N+10&&performance.now()-t0<150000){await wait(250);const h=C.s.hint;gone+=((h-last)%N+N)%N<N/2?((h-last)%N+N)%N:0;last=h;say('Lap 1 of 2: timing each drawing step  '+Math.min(100,Math.round(gone/N*100))+'%')}
  R.render=rr;H.draw=dd;const lap1=(performance.now()-t0)/1000;rT.dispose();
  // ---- three places, kart held still: the same frame with one thing switched off at a time. What a thing costs is the difference from ALL
  const measure=async n=>{let c=-3,sum=0;H.draw=(dt,on)=>{sync();const t0=performance.now();dd(dt,on);if(performance.now()-t0<1.5)return;sync();if(++c>0)sum+=performance.now()-t0};const t1=performance.now();while(c<n&&performance.now()-t1<6000)await wait(40);H.draw=dd;return c>0?sum/c:NaN};
  const VAR=[['ALL',()=>{},()=>{}],['lights14',()=>{H.nk=14},()=>{H.nk=0}],['lights8',()=>{H.nk=8},()=>{H.nk=0}],['lights1',()=>{H.nk=1},()=>{H.nk=0}],['noMirror',()=>{H.noMirror=true},()=>{H.noMirror=false}],['noMiddle',()=>{H.noTwo=true},()=>{H.noTwo=false}],['noKart',()=>{C.me.visible=false},()=>{C.me.visible=true}],['halfSize',()=>{H.setQ(760,.40)},()=>{H.setQ(1080,.56)}]],diff=[];
  for(const[s,name]of[[Math.round(N*.07),'start'],[Math.round(N*.52),'upstairs'],[Math.round(N*.86),'end']]){say('Three places, one thing off at a time: '+name);G.demo.jump(s,true);await wait(1500);const row=[];for(const[,on,off]of VAR){on();await wait(120);row.push(await measure(8));off()}diff.push([name,row]);G.demo.freeze(false)}
  H.freeze=false;H.setQ?.(mine.tall,mine.scale);
  // ---- lap two: as played
  const real=[...Array(Z)].map(()=>({n:0,sum:0,slow:0,worst:0,sc:0,tall:0}));let pt=0;R.render=function(s,c){if(R.getRenderTarget()===null){const t=performance.now();if(pt){const d=t-pt,z=real[zone()];if(d<400){z.n++;z.sum+=d;if(d>40)z.slow++;z.worst=Math.max(z.worst,d);z.sc+=H.scale;z.tall+=H.tall||1080}}pt=t}return rr.call(this,s,c)};
  await wait(600);gone=0;last=C.s.hint;t0=performance.now();
  while(gone<N+10&&performance.now()-t0<90000){await wait(250);const h=C.s.hint;gone+=((h-last)%N+N)%N<N/2?((h-last)%N+N)%N:0;last=h;say('Lap 2 of 2: as you play it  '+Math.min(100,Math.round(gone/N*100))+'%')}
  R.render=rr;info.after=H.sizes();G.demo.off();if(ui)ui.style.display='';
  // ---- the table
  const f=(v,w=5,d=1)=>(isFinite(v)?v.toFixed(d):'-').padStart(w),L=[];
  L.push('KARTEL phone test  '+(document.title||'')+'  '+location.pathname.replace(/.*\/(b\d+)\/.*/,'$1'));L.push(info.ua);L.push('chip: '+info.gpu+'   screen '+info.screen.join('x')+' @'+info.dpr);
  const S=info.sizes;L.push(`picture ${S.out.join('x')}  scene ${S.scene.join('x')}  middle ${S.middle.join('x')}  mirror ${S.mirror.join('x')}  scale ${S.scale}  height cap ${S.tall}  phone mode ${S.low}`);
  L.push('');L.push('LAP 1, milliseconds for each step, by part of the lap (lap took '+lap1.toFixed(0)+' s)');L.push('(TRUE = a whole frame timed in one go; each step alone includes about 1 ms of waiting)'+(resized?'  PICTURE SIZE CHANGED '+resized+'x DURING THE LAP':''));L.push('(REF = one fixed job, the same every time. If REF grows during the lap, the chip itself has slowed down)');L.push('part  n '+STEPS.map(s=>s.slice(0,6).padStart(7)).join('')+'  script   TOTAL    TRUE     REF');
  const tot={n:0,all:0,js:0,s:Object.fromEntries(STEPS.map(k=>[k,0]))};
  acc.forEach((a,i)=>{if(!a.n)return;L.push(String(i).padStart(3)+String(a.n).padStart(4)+' '+STEPS.map(s=>f(a.s[s]/a.n,7)).join('')+f(a.js/a.n,8)+f(a.all/a.n,8)+f(a.tt/a.tn,8)+f(a.rt/a.rn,8,2));tot.n+=a.n;tot.all+=a.all;tot.js+=a.js;for(const s of STEPS)tot.s[s]+=a.s[s]});
  if(tot.n)L.push('all'+String(tot.n).padStart(4)+' '+STEPS.map(s=>f(tot.s[s]/tot.n,7)).join('')+f(tot.js/tot.n,8)+f(tot.all/tot.n,8));
  L.push('');L.push('STANDING STILL, ms for a whole frame with one thing switched off');L.push('place    '+VAR.map(v=>v[0].padStart(9)).join(''));for(const[n,row]of diff)L.push(n.padEnd(9)+row.map(v=>f(v,9)).join(''));if(refs.length>3){const q=Math.max(1,Math.floor(refs.length/4)),m=x=>x.reduce((p,c)=>p+c,0)/x.length;L.push('chip speed check: REF '+m(refs.slice(0,q)).toFixed(2)+' ms in the first quarter of the lap, '+m(refs.slice(-q)).toFixed(2)+' ms in the last')}L.push('this phone had settled on: height '+mine.tall+', scale '+mine.scale+' (lap 1 is always run at 1080 and 0.56)');L.push('');L.push('LAP 2, as played: frames drawn a second, slow frames (over 40 ms), worst frame, picture quality');L.push('part   fps  slow  worst  scale  height');
  real.forEach((z,i)=>{if(z.n)L.push(String(i).padStart(3)+f(1000/(z.sum/z.n),7)+String(z.slow).padStart(6)+f(z.worst,7,0)+f(z.sc/z.n,7,2)+f(z.tall/z.n,8,0))});
  const A=info.after;L.push(`at the end: scale ${A.scale}, height cap ${A.tall}, scene ${A.scene.join('x')}`);return L.join('\n')}
export async function bench(){
  while(!(window.RAWGAME&&window.CLAY&&window.CLAY_HC&&document.getElementById('boot')?.hidden))await wait(300);
  const box=el('div','position:fixed;left:0;top:0;right:0;z-index:99999;padding:10px 12px;font:600 13px/1.35 ui-monospace,Menlo,monospace;color:#e9f3ff;background:rgba(6,10,18,.86);white-space:pre;overflow:auto;max-height:100vh;-webkit-user-select:text;user-select:text');
  const go=el('button','font:700 16px system-ui;padding:12px 18px;border-radius:10px;border:0;background:#2f8ff0;color:#fff','Run the phone test (about a minute and a half)'),msg=el('div','margin-top:6px','It drives two laps by itself. Leave the phone alone until the table appears.');
  box.append(go,msg);document.body.append(box);
  go.onclick=async()=>{go.remove();box.style.background='rgba(6,10,18,.55)';box.style.maxHeight='';let text;try{text=await run(box,s=>{msg.textContent=s})}catch(e){text='The test stopped: '+(e&&e.message||e)}
    box.style.background='rgba(6,10,18,.94)';box.style.maxHeight='100vh';msg.textContent=text;const cp=el('button','font:700 15px system-ui;padding:10px 16px;border-radius:10px;border:0;background:#25b34b;color:#fff;margin-bottom:8px','Copy the results');
    cp.onclick=()=>{navigator.clipboard.writeText(text).then(()=>{cp.textContent='Copied. Paste it to Claude'},()=>{const r=document.createRange();r.selectNodeContents(msg);const s=getSelection();s.removeAllRanges();s.addRange(r);cp.textContent='Select all is on: copy it'})};box.prepend(cp);try{localStorage.setItem('raw.bench',text)}catch(e){}}}
