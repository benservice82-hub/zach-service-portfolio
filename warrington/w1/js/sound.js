// Engine, tyres and wind. The engine is a set of short loops shaped by a recording of Zach's own Honda; the rest is made in the browser. Starts on the first tap.
const clamp=(x,a,b)=>x<a?a:x>b?b:x;
const SQL=6.76000; // seconds in one pass of the squeal
export class Sound{
  constructor(){this.on=true;this.loops=null}
  // the loops can arrive before or after the first tap
  give(J){this.J=J;if(this.cx)this.engine()}
  // the tyre loop, as the file it came in
  giveSqueal(b){this.SQ=b;if(this.cx&&this.electric)this.squeal()}
  squeal(){if(this.sqs?.length||!this.SQ)return;const cx=this.cx,b=this.SQ;this.SQ=null;const go=B=>{const cv=this.echo;for(const[at,rt]of[[0,1],[2.9,.93]]){const o=cx.createBufferSource(),g=cx.createGain();o.buffer=B;o.loop=true;o.loopStart=.12;o.loopEnd=.12+SQL;g.gain.value=0;o.connect(g);g.connect(this.out);g.connect(cv);g.connect(this.hallv);o.start(0,.12+at);this.sqs.push({o,g,rt})}};if(b.getChannelData)go(b);else return new Promise((y,n)=>cx.decodeAudioData(b,y,n)).then(go).catch(()=>{})}
  // the barriers: hard plastic on hard plastic, with the hall already in it (assets/wall/make.py). T says where each crack and the dragging loop start
  giveWall(b,T){this.WL=[b,T];if(this.cx&&this.electric)this.boards()}
  boards(){if(this.wl||!this.WL)return;const cx=this.cx,b=this.WL[0];let T=this.WL[1];this.WL=null;const go=B=>{const d=B.getChannelData(0);let k=0;while(k<B.sampleRate*.2&&Math.abs(d[k])<.25)k++;const off=clamp(k/B.sampleRate-T.hit[0][0],-.01,.12);T={...Object.fromEntries(['glance','rear','rearrub'].filter(k=>T[k]).map(k=>[k,T[k].map(q=>[q[0]+off,q[1],q[2]])])),hit:T.hit.map(q=>[q[0]+off,q[1]]),drag:[T.drag[0]+off,T.drag[1]],thud:(T.thud||[]).map(q=>[q[0]+off,q[1]])};   // some phones leave a little silence at the front of an mp3
      const o=cx.createBufferSource(),f=cx.createBiquadFilter(),g=cx.createGain(),out=cx.createGain();out.gain.value=.5;const sc=cx.createWaveShaper(),cu=new Float32Array(2049);for(let i=0;i<=2048;i++){const x=(i/1024-1)*2,a=Math.abs(x);cu[i]=Math.sign(x)*(a<.62?a:.62+.36*Math.tanh((a-.62)/.36))}sc.curve=cu;out.connect(sc);sc.connect(cx.destination);   // room for the crack and the thud together: what is too much is rounded off
      o.buffer=B;o.loop=true;o.loopStart=T.drag[0];o.loopEnd=T.drag[0]+T.drag[1];f.type='lowpass';f.frequency.value=9000;f.Q.value=.4;g.gain.value=0;o.connect(f);f.connect(g);g.connect(out);o.start(0,T.drag[0]+Math.random()*T.drag[1]);this.wl={B,T,f,g,o,out,lv:0}};
    if(b.getChannelData)go(b);else return new Promise((y,n)=>cx.decodeAudioData(b,y,n)).then(go).catch(()=>{})}
  // dragging along the boards: p = how hard it leans on them 0..1, v = how fast
  scrape(p,v,live){const w=this.wl;if(!w)return;const t=this.cx.currentTime,q=live&&this.on?clamp(p,0,1)*clamp((v-.4)/5,0,1):0;if(q<.004&&w.lv<.004){if(w.lv){w.lv=0;w.g.gain.setTargetAtTime(0,t,.05)}return}
    w.lv=q;w.g.gain.setTargetAtTime(.95*Math.sqrt(q),t,q>.01?.018:.07);w.o.playbackRate.setTargetAtTime(clamp(.62+v*.042,.6,1.3),t,.04);w.f.frequency.setTargetAtTime(3200+5200*q+v*260,t,.03)}
  start(){
    if(this.cx){this.cx.resume?.();return}
    const A=window.AudioContext||window.webkitAudioContext;if(!A)return;const cx=this.cx=window.CLAY_CX||new A(),sr=cx.sampleRate;cx.resume?.();
    const out=this.out=cx.createGain();out.gain.value=0;const comp=cx.createDynamicsCompressor();comp.threshold.value=-16;comp.ratio.value=5;comp.attack.value=.004;comp.release.value=.16;out.connect(comp);comp.connect(cx.destination);
    this.fx=cx.createGain();this.fx.gain.value=.8;this.fx.connect(comp); // event sounds skip the engine's own volume, so the countdown is heard while that is still shut
    // open-air echo: a few early slaps off the banks, barriers and clubhouse, then a short soft tail
    const L=Math.floor(sr*1.25),ir=cx.createBuffer(2,L,sr);for(let c=0;c<2;c++){const d=ir.getChannelData(c);let lp=0;for(let i=0;i<L;i++){const t=i/sr,k=.10+.75*Math.exp(-t*4);lp+=k*((Math.random()*2-1)-lp);d[i]=t<.012?0:lp*Math.exp(-t*5.2)*.55}
      for(const[t,g]of[[.021,.8],[.037,-.62],[.058,.5],[.083,.42],[.121,-.34],[.176,.27],[.243,.2]]){const i0=Math.floor((t+(c?.0043:0)*(1+t*6))*sr);for(let i=0;i<90;i++)if(i0+i<L)d[i0+i]+=g*Math.exp(-i/16)*.55}}
    const cv=cx.createConvolver();cv.buffer=ir;const wet=this.wet=cx.createGain();wet.gain.value=.26;this.echo=cv;cv.connect(wet);wet.connect(out);
    this.eg=cx.createGain();this.eg.gain.value=0;this.lp=cx.createBiquadFilter();this.lp.type='lowpass';this.lp.Q.value=.6;if(this.soft){const h=cx.createBiquadFilter();h.type='highshelf';h.frequency.value=1500;h.gain.value=-5;this.eg.connect(h);h.connect(this.lp)}else this.eg.connect(this.lp);this.lp.connect(out);this.lp.connect(cv);
    const b=this.nb=cx.createBuffer(1,sr*3,sr),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
    const nz=(type,f,q,echo)=>{const s=cx.createBufferSource();s.buffer=b;s.loop=true;s.loopStart=Math.random();const F=cx.createBiquadFilter();F.type=type;F.frequency.value=f;F.Q.value=q;const g=cx.createGain();g.gain.value=0;s.connect(F);F.connect(g);g.connect(out);if(echo)g.connect(cv);s.start(0,Math.random()*2);return{F,g}};
    this.ty=nz('bandpass',900,3.5,1);this.sq=nz('bandpass',1350,9,1);this.ws=nz('bandpass',520,.7);this.gr=nz('lowpass',240,.8);
    // wind: a low buffeting, a broad rush, and a thin whistle round the helmet
    this.w1=nz('lowpass',300,.5);this.w2=nz('bandpass',900,.55);this.w3=nz('bandpass',2300,3.2);this.gust=[0,0,0];this.gt=[0,0,0];
    // the drumming of a ribbed kerb under the tyres
    {const o=this.ko=cx.createOscillator();o.type='sawtooth';o.frequency.value=40;const f=cx.createBiquadFilter();f.type='lowpass';f.frequency.value=260;f.Q.value=1.2;const g=this.kg=cx.createGain();g.gain.value=0;o.connect(f);f.connect(g);g.connect(out);o.start()}
    // rain: a soft hiss with a patter in it, and the tyres throwing water
    if(this.raining){this.rn=nz('highpass',2600,.4);this.rp=nz('bandpass',620,.5);this.rn.g.gain.value=.030;this.rp.g.gain.value=.020;this.sp=nz('bandpass',1700,.45)}
    if(this.J)this.engine();
    // An electric hire kart, measured from Ben's own onboard film: a low whine of about 59 Hz for every metre a second with a second note a fourth above it, so it
    // sounds like two notes held together, and under that the rumble of hard tyres on a hard floor. No wind: it is indoors
    if(this.electric){this.wet.gain.value=.4;const f=cx.createBiquadFilter();f.type='lowpass';f.frequency.value=1700;f.Q.value=.4;const g=this.mg=cx.createGain();g.gain.value=0;f.connect(g);g.connect(out);g.connect(cv);this.mf=f;
      this.mo=[[.5,'triangle',.050],[1,'triangle',.150],[1.004,'sine',.060],[1.365,'sine',.085],[1.369,'sine',.030],[2.01,'sine',.020],[2.98,'sine',.022],[4.01,'sine',.008]].map(([k,t,a])=>{const o=cx.createOscillator(),e=cx.createGain();o.type=t;o.frequency.value=20;e.gain.value=a;o.connect(e);e.connect(f);o.start();return{k:k*6.45,o,e}});
      this.hum=nz('bandpass',190,.6,1);this.hu2=nz('lowpass',95,.7);
      // the squeal is the real thing: the clearest slides from that film joined into one loop, with everything below them filtered off. Its pitch is pulled about as the kart works over the floor
      this.wb=[0,0];this.sqs=[];
      // a touch of the hall on the squeal alone: a smooth tail of just over a second that gets duller as it dies, different in each ear, and kept well under the squeal itself
      {const n=Math.floor(sr*(this.big?2:1.3)),r=cx.createBuffer(2,n,sr),p=this.big?.060:.022,dk=this.big?3.4:5;for(let c=0;c<2;c++){const d=r.getChannelData(c);let l=0;for(let i=0;i<n;i++){const u=i/sr-p-c*.004;if(u<0)continue;l+=(.62*Math.exp(-u*2.2)+.10)*((Math.random()*2-1)-l);d[i]=l*Math.exp(-u*dk)*Math.min(1,u/.03)}}const h=this.hallv=cx.createConvolver(),g=cx.createGain();h.buffer=r;g.gain.value=this.big?.10:.16;h.connect(g);g.connect(out)}
      if(this.SQ)this.squeal();if(this.WL)this.boards()}
  }
  // Event sounds, 16-bit arcade style: cue('count'|'go'|'lap'|'best'|'grand'|'void'|'tick') or cue('hit',speed into the wall in m/s).
  // Silent with Sound off or before a tap has unlocked the audio, and it never throws. Returns true when something was played.
  cue(name,v=0,kind=0){const cx=this.cx;if(!cx||!this.on||!this.fx||(cx.state!=='running'&&!cx.startRendering))return false;
    try{const t=cx.currentTime+.005;
      if(name==='hit'&&this.wl){ // the crack of plastic on plastic: a brush is a dull slap, a real knock is the full crack and the hall throws it back
        const w=this.wl,gap=t-(this.hitAt??-9);if(!(v>=.3)||gap<.09||(gap<.30&&v<this.hitV*1.25))return false;this.hitAt=t;this.hitV=v;
        // how he met them (bm.js): s is 0 sliding along them and 1 square on; rear, the back end got there first. Square on with the nose is the crack; a glance is a slap and a scrape; the back is a fatter knock, or a coarse rub
        const h=kind&&w.T.glance?kind:null,k=clamp(v/7+(h&&h.s<.42?h.V*.010:0),0,1),set=!h?null:h.rear?(h.s<.42?w.T.rearrub:w.T.rear):h.s<.42?w.T.glance:null;this.hitN=(this.hitN||0)^1;let pick=w.T.hit[(k<.22?0:k<.60?2:4)+this.hitN];
        if(set){const L=set.map((q,j)=>[Math.abs(q[2]-clamp(.15+k*1.15,0,1))+(q===this.hitWas?.5:0)+Math.random()*.16,j]).sort((a,b)=>a[0]-b[0]);pick=this.hitWas=set[L[0][1]]}
        if(h&&!h.rear&&h.s>=.42&&h.s<.75){const q=w.T.glance[Math.random()*w.T.glance.length|0],s3=cx.createBufferSource(),g3=cx.createGain();s3.buffer=w.B;s3.playbackRate.value=.9+Math.random()*.15;g3.gain.value=.42*Math.sqrt(k)*(.75-h.s)/.33+.10;s3.connect(g3);g3.connect(w.out);s3.start(t+.03,q[0],q[1])}   // between the two: the crack, and then he slides off along them
        const[at,len]=pick,s=cx.createBufferSource(),f=cx.createBiquadFilter(),e=cx.createGain();
        s.buffer=w.B;s.playbackRate.value=.93+Math.random()*.13;f.type='lowpass';f.frequency.value=Math.min(17000,3800+k*19000);f.Q.value=.3;e.gain.value=Math.min(1,.26+.86*Math.sqrt(k));s.connect(f);f.connect(e);e.connect(w.out);s.start(t,at-.002,len);
        // the heft: how hard it went in decides how much, so a brush is all slap and a proper hit has the kart's weight in it
        const q=clamp((v-.8)/5.5,0,1);if(w.T.thud?.length&&q>.03){const[a2,l2]=w.T.thud[q<.34?0:q<.72?1:2],s2=cx.createBufferSource(),g2=cx.createGain();s2.buffer=w.B;s2.playbackRate.value=1.10-.16*q+Math.random()*.08;g2.gain.value=1.28*Math.pow(q,.6);this.duck?.(t,q);s2.connect(g2);g2.connect(w.out);s2.start(t,a2,l2)}}
      else if(name==='hit'){ // one thump for a knock; scraping along a wall stays quiet, a much harder knock still gets through
        if(!(v>=1.2))return false;const gap=t-(this.hitAt??-9);if(gap<.35&&!(gap>.1&&v>this.hitV*1.6))return false;this.hitAt=t;this.hitV=v;
        // out of doors: a stack of tyres takes it with a low, dead thud. Plastic blocks add a short hollow knock on top
        const k=clamp((v-1.2)/7,0,1),g=.30+.42*k;this.note(96+26*k,t,.24+.10*k,g,'sine',36);this.note(58+10*k,t+.012,.30+.12*k,g*.7,'sine',32);this.note(215+30*k,t,.10,g*.42,'sine',92);   // the last one is what a phone's small speaker can still move
        const puff=(type,fq,Q,lv,len)=>{const s=cx.createBufferSource(),f=cx.createBiquadFilter(),e=cx.createGain();s.buffer=this.nb;f.type=type;f.frequency.value=fq;f.Q.value=Q;e.gain.setValueAtTime(lv,t);e.gain.exponentialRampToValueAtTime(.001,t+len);s.connect(f);f.connect(e);e.connect(this.fx);s.start(t,Math.random()*2);s.stop(t+len+.04)};
        puff('lowpass',260+260*k,.5,g*1.1,.13+.07*k);if(kind){puff('bandpass',430+Math.random()*60,3.2,g*.95,.11);puff('bandpass',1180+Math.random()*160,2.2,g*.42*(.4+k),.06)}else puff('bandpass',640,1.1,g*.30,.09)}
      else if(name==='bump'){if(this.wb)this.wb[1]+=(Math.random()<.5?-1:1)*Math.min(7,2.5+v*4);const gap=t-(this.bumpAt??-9);if(gap<.11)return false;this.bumpAt=t;const g=Math.min(.16,.03+.075*v);this.note(92+Math.random()*30,t,.07,g,'sine',48);const s=cx.createBufferSource(),f=cx.createBiquadFilter(),e=cx.createGain();s.buffer=this.nb;f.type='bandpass';f.frequency.value=420+Math.random()*320;f.Q.value=1.1;e.gain.setValueAtTime(g*1.1,t);e.gain.exponentialRampToValueAtTime(.001,t+.05);s.connect(f);f.connect(e);e.connect(this.fx);s.start(t,Math.random()*2);s.stop(t+.07)}   // a wheel dropping over a joint in the floor
      else if(name==='count')this.note(587,t,.16,.22,'square');
      else if(name==='go')this.note(1175,t,.42,.25,'square');
      else if(name==='lap'){this.note(784,t,.16,.30,'triangle');this.note(1175,t+.11,.30,.30,'triangle')}
      else if(name==='best'){[523,659,784].forEach((f,i)=>this.note(f,t+i*.07,.11,.19,'square'));this.note(1047,t+.21,.36,.21,'square')}
      else if(name==='grand'){[523,659,784,1047,1319].forEach((f,i)=>this.note(f,t+i*.07,.11,.19,'square'));for(const[f,g]of[[1568,.17],[1047,.13],[784,.11]])this.note(f,t+.35,.55,g,'square')}
      else if(name==='void'){this.note(147,t,.11,.30,'sawtooth');this.note(110,t+.12,.20,.34,'sawtooth')}
      else if(name==='tick')this.note(1700,t,.03,.05,'square');
      else return false;
      return true}catch(e){return false}}
  // one note: a quick attack, a slight fall in loudness, then a short tail; `to` bends the pitch down to there
  note(f,t,len,g,type,to){const cx=this.cx,o=cx.createOscillator(),e=cx.createGain(),lp=cx.createBiquadFilter();o.type=type;o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+len);
    lp.type='lowpass';lp.frequency.value=5200;lp.Q.value=.5;e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(g,t+.004);e.gain.exponentialRampToValueAtTime(g*.6,t+len*.6);e.gain.exponentialRampToValueAtTime(.001,t+len);o.connect(lp);lp.connect(e);e.connect(this.fx);o.start(t);o.stop(t+len+.02)}
  engine(){if(this.loops)return;const cx=this.cx,J=this.J;this.loops=J.l.map(q=>{const s=atob(q.b),n=s.length/2,b=cx.createBuffer(1,n,J.fs),d=b.getChannelData(0);for(let i=0;i<n;i++){let v=s.charCodeAt(i*2)|s.charCodeAt(i*2+1)<<8;if(v>32767)v-=65536;d[i]=v/32768}
    const o=cx.createBufferSource();o.buffer=b;o.loop=true;const g=cx.createGain();g.gain.value=0;o.connect(g);g.connect(this.eg);o.start(0,Math.random()*b.duration);return{k:q.k,rpm:q.rpm,o,g}})}
  // a fault in the sound must never stop the game
  set(...a){try{this.drive(...a)}catch(e){if(!this.told)console.error(e);this.told=true}}
  drive(rpm,thr,slip,v,rough,live,x={slide:0,wall:0}){
    if(!this.cx)return;const t=this.cx.currentTime,k=.04;
    if(this.loops){const r=this.r=(this.r||rpm)+(rpm-(this.r||rpm))*.45,T=this.th=(this.th??thr)+(thr-(this.th??thr))*.22;
      for(const K of['on','off']){const A=this.loops.filter(q=>q.k===K),kg=K==='on'?Math.sqrt(clamp(T*1.15,0,1)):Math.sqrt(1-clamp(T*1.15,0,1));let j=0;while(j<A.length-2&&r>A[j+1].rpm)j++;const a=A[j],b=A[j+1],m=clamp((r-a.rpm)/(b.rpm-a.rpm),0,1);
        for(const q of A){const w=q===a?Math.cos(m*Math.PI/2):q===b?Math.sin(m*Math.PI/2):0;q.g.gain.setTargetAtTime(w*kg,t,.03);q.o.playbackRate.setTargetAtTime(clamp(r/q.rpm,.5,1.8),t,.02)}}
      this.eg.gain.setTargetAtTime(.62+.42*T,t,k);this.lp.frequency.setTargetAtTime((x.ob?5200:7500)*(.42+.58*T)*(this.soft||1)+r*.2*(this.soft||1),t,k)}
    if(this.mo){const h=Math.max(0,rpm)/60,T=this.th=(this.th??thr)+(thr-(this.th??thr))*.2,q=clamp(v/12,0,1.15);this.jt=(this.jt||0)*.90+(Math.random()-.5)*.011;const wb=this.wb?.[0]||0,h2=h*(1+this.jt+wb*.24);for(const m of this.mo)m.o.frequency.setTargetAtTime(Math.max(1,h2*m.k),t,.018);this.mg.gain.setTargetAtTime((this.ML??1)*clamp(v/2.5,0,1)*(.24+.29*T)*(.75+.25*q)*clamp(1+this.jt*14+wb*1.6,.6,1.4),t,.05);this.mf.frequency.setTargetAtTime(900+1300*T+v*45,t,.06);
      this.hum.g.gain.setTargetAtTime(.10*q*(.55+rough*4.2),t,.05);this.hum.F.frequency.setTargetAtTime(150+v*11,t,.06);this.hu2.g.gain.setTargetAtTime(.16*q*(.45+rough*4.5),t,.05)}
    if(this.sp){this.sp.g.gain.setTargetAtTime(live?.10*clamp(v/18,0,1.1)*(1+(x.pud||0)*1.2):0,t,.06);this.sp.F.frequency.setTargetAtTime(1100+v*55,t,.1)}
    const sl=Math.min(1,x.slide||0)*(this.raining?.35:1);if(this.sqs){const dt=clamp(t-(this.wt??t),0,.05),W=this.wb;this.wt=t;const st=clamp(x.st||0,0,1),sp=clamp((v-2.5)/8,0,1.15),q=clamp((st*sp-.14)/.62+sl*sp*.30-.04,0,1);
        // how fast, how much lock, and a little for how far the back hangs out; and it comes and goes through a corner
        if(Math.random()<.10)this.sw=Math.random();this.sv=(this.sv??.6)+((this.sw??.6)-(this.sv??.6))*.12;
        // the pitch hangs on a spring that every joint and ripple in the floor knocks: on a smooth bit it only wanders, on a rough one it warbles
        for(let n=0;n<4;n++){const e=dt/4;W[1]+=(-W[0]*3300-W[1]*13)*e+(Math.random()-.5)*Math.sqrt(e)*(9+rough*210);W[0]+=W[1]*e}W[0]=clamp(W[0],-.24,.24);
        const f=1.06-.24*st+v*.010+W[0],a=q*(.45+.55*q)*(.30+.95*this.sv)*clamp(1+W[0]*4.2,.18,1.7);this.sqs.forEach((s,i)=>{s.o.playbackRate.setTargetAtTime(clamp(f*s.rt*(i?1-W[0]*.7:1),.55,1.5),t,.012);s.g.gain.setTargetAtTime((i?.24*Math.max(0,q-.45)*1.8:.36)*a,t,.018)})}else this.sq.g.gain.setTargetAtTime(.20*sl*Math.min(1,v/7),t,.05);if(!this.sqs)this.sq.F.frequency.setTargetAtTime(1050+v*22+sl*160+Math.sin(t*23)*40,t,k);this.ws.g.gain.setTargetAtTime(.17*(x.wall||0),t,.035);this.ws.F.frequency.setTargetAtTime(330+v*26,t,k);
    if(!this.mo)this.ty.g.gain.setTargetAtTime(Math.min(.14,Math.max(0,slip-.75)*.25)*Math.min(1,v/8),t,k);this.ty.F.frequency.setTargetAtTime(620+v*14,t,k);
    // gusts wander: each layer drifts towards a new strength every so often
    for(let i=0;i<3;i++){if(Math.random()<[.05,.03,.02][i])this.gt[i]=Math.random();this.gust[i]+=(this.gt[i]-this.gust[i])*[.14,.06,.05][i]}
    if(!this.mo){const q=clamp((v-6)/18.5,0,1.15),q2=q*q,near=x.ob?1.25:1;this.w1.g.gain.setTargetAtTime(.40*q2*(.55+.75*this.gust[0])*near,t,.06);this.w1.F.frequency.setTargetAtTime(190+v*13,t,k);this.w2.g.gain.setTargetAtTime(.21*q2*(.6+.6*this.gust[1])*near,t,.08);this.w2.F.frequency.setTargetAtTime(480+v*34+220*this.gust[1],t,.1);this.w3.g.gain.setTargetAtTime(.055*q2*q*(.3+this.gust[2])*near,t,.1);this.w3.F.frequency.setTargetAtTime(1500+v*42+350*this.gust[2],t,.12)}
    this.ko.frequency.setTargetAtTime(clamp(v/.26,14,110),t,.02);this.kg.gain.setTargetAtTime(.34*(x.kerb||0)*Math.min(1,v/7),t,.02);
    this.gr.g.gain.setTargetAtTime(rough*Math.min(1,v/6)*(this.mo?.10:.5),t,k);this.wet.gain.setTargetAtTime(.22+.10*(x.wall||0),t,.1);
    this.out.gain.setTargetAtTime(live&&this.on?(this.mo?1.1:.85):0,t,.06);
  }
}

// The menu tune. It is our own, written for this game. The file holds a little extra at both ends so the loop can turn round inside it without a gap.
export class Music{
  // len: seconds in one pass of the loop. The file is fetched straight away so that the first tap has something to play
  constructor(snd,url,len,heard){this.s=snd;this.len=len;this.heard=heard;this.on=true;this.want=0;this.raw=null;this.url=url}
  fetch(){return this.raw??=fetch(this.url).then(r=>r.arrayBuffer()).catch(()=>{this.raw=null})}
  // k: how loud, 0 to stop; muffled when the game is paused behind it
  play(k,muffled=false){this.want=k;this.muf=muffled;const cx=this.s.cx;if(!cx)return;
    if(!this.g){this.g=cx.createGain();this.g.gain.value=0;this.f=cx.createBiquadFilter();this.f.type='lowpass';this.f.frequency.value=18000;this.f.Q.value=.3;this.f.connect(this.g);this.g.connect(cx.destination)}
    const lv=this.on?k:0,t=cx.currentTime;if(lv&&!this.buf&&!this.ld){this.ld=this.fetch().then(b=>new Promise((y,n)=>cx.decodeAudioData(b,y,n))).then(b=>{this.buf=b;this.raw=null;this.play(this.want,this.muf)}).catch(()=>{this.ld=null})}
    if(lv&&this.buf&&!this.src){const o=this.src=cx.createBufferSource();o.buffer=this.buf;o.loop=true;o.loopStart=.2;o.loopEnd=.2+this.len;o.connect(this.f);o.start(0,.27)}
    if(lv&&this.src&&cx.state==='running'&&!this.told){this.told=true;this.heard?.()}
    this.g.gain.setTargetAtTime(lv,t,lv?.25:.18);this.f.frequency.setTargetAtTime(muffled?700:18000,t,.12);
    clearTimeout(this.tm);if(!lv&&this.src)this.tm=setTimeout(()=>{if(this.src&&!(this.on&&this.want)){this.src.stop();this.src=null}},1400)}
}
