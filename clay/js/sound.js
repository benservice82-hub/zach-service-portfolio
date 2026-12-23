// Engine, tyre and wind noise, made in the browser. Starts on the first tap.
export class Sound{
  constructor(){this.on=true}
  start(){
    if(this.cx){this.cx.resume?.();return}
    const A=window.AudioContext||window.webkitAudioContext;if(!A)return;const cx=this.cx=new A();
    const out=this.out=cx.createGain();out.gain.value=0;const comp=cx.createDynamicsCompressor();out.connect(comp);comp.connect(cx.destination);
    // single-cylinder four-stroke: one bang every two turns, rich in harmonics
    const n=48,re=new Float32Array(n),im=new Float32Array(n);for(let k=1;k<n;k++){im[k]=Math.exp(-k*.085)*(k%2?.9:1)*(k<3?.55:1);re[k]=Math.sin(k*1.7)*.35*Math.exp(-k*.07)}
    const w=cx.createPeriodicWave(re,im);this.o=[0,1].map(i=>{const o=cx.createOscillator();o.setPeriodicWave(w);o.detune.value=i?7:-5;o.start();return o});
    const sh=cx.createWaveShaper(),cv=new Float32Array(256);for(let i=0;i<256;i++)cv[i]=Math.tanh((i/127.5-1)*2.2);sh.curve=cv;
    this.lp=cx.createBiquadFilter();this.lp.type='lowpass';this.lp.Q.value=.8;this.eg=cx.createGain();this.eg.gain.value=.0;
    this.o.forEach(o=>o.connect(sh));sh.connect(this.lp);this.lp.connect(this.eg);this.eg.connect(out);
    const b=cx.createBuffer(1,cx.sampleRate*2,cx.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
    const nz=(type,f,q)=>{const s=cx.createBufferSource();s.buffer=b;s.loop=true;const F=cx.createBiquadFilter();F.type=type;F.frequency.value=f;F.Q.value=q;const g=cx.createGain();g.gain.value=0;s.connect(F);F.connect(g);g.connect(out);s.start();return{F,g}};
    this.ty=nz('bandpass',900,3.5);this.sq=nz('bandpass',1350,9);this.ws=nz('bandpass',520,.7);this.o2=cx.createOscillator();this.o2.setPeriodicWave(w);this.o2.start();this.og=cx.createGain();this.og.gain.value=0;this.o2.connect(this.og);this.og.connect(sh);this.wd=nz('lowpass',640,.4);this.gr=nz('lowpass',240,.8);
  }
  set(rpm,thr,slip,v,rough,live,x={slide:0,wall:0}){
    if(!this.cx)return;const t=this.cx.currentTime,k=.04,f=rpm/120*1.12;this.o2.frequency.setTargetAtTime(f*2.003,t,.025);this.og.gain.setTargetAtTime(.10+.22*thr*Math.min(1,rpm/6000),t,k);const sl=Math.min(1,x.slide||0);this.sq.g.gain.setTargetAtTime(.20*sl*Math.min(1,v/7),t,.05);this.sq.F.frequency.setTargetAtTime(1050+v*22+sl*160+Math.sin(t*23)*40,t,k);this.ws.g.gain.setTargetAtTime(.16*(x.wall||0),t,.035);this.ws.F.frequency.setTargetAtTime(330+v*26,t,k);
    this.o.forEach(o=>o.frequency.setTargetAtTime(f,t,.025));this.lp.frequency.setTargetAtTime(500+rpm*.28+thr*1500,t,k);this.eg.gain.setTargetAtTime(.16+.2*thr,t,k);
    this.ty.g.gain.setTargetAtTime(Math.min(.14,Math.max(0,slip-.75)*.25)*Math.min(1,v/8),t,k);this.ty.F.frequency.setTargetAtTime(620+v*14,t,k);
    this.wd.g.gain.setTargetAtTime(Math.min(.24,v*v*.00040),t,k);this.gr.g.gain.setTargetAtTime(rough*Math.min(1,v/6)*.5,t,k);
    this.out.gain.setTargetAtTime(live&&this.on?.75:0,t,.06);
  }
}
