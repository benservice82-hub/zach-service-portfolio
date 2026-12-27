// The sound of Clay Pigeon and South Coast, built from measurements of Zach's own onboard clips. TeamSport does not use this file.
// voice(snd,{track:'cp'|'sc'}) -> {set(...)} with the same arguments as snd.set. snd (sound.js) still owns the AudioContext and the event cues.
// No recordings are shipped: the engine, the wind and road, the scrub and the knocks are all made here when the sound starts.
const clamp=(x,a,b)=>x<a?a:x>b?b:x,lerp=(a,b,k)=>a+(b-a)*k,num=(x,d=0)=>Number.isFinite(+x)?+x:d;
const curve=(T,x)=>{let i=1;while(i<T.length-1&&x>T[i][0])i++;const a=T[i-1],b=T[i];return lerp(a[1],b[1],clamp((x-a[0])/(b[0]-a[0]),0,1))};
const SR=32000,TAU=Math.PI*2;
// ---------- measured: level of each engine harmonic (dB, mean square re full scale) at four firing rates, on and off the throttle. h1 is the firing rate, rpm/120
const HARM=/*HARM*/{"sc":{"f":[22,26.5,31,35],"on":[[-29,-29,-31,-30,-34,-29,-28,-30,-38,-32,-34,-40,-36,-41,-41,-42,-42,-41,-50,-48,-46,-47,-49,-52,-52,-47,-51,-54,-49,-52,-55,-52,-54,-56,-56,-55,-56,-56,-58,-57],[-28,-28,-31,-30,-34,-26,-27,-31,-39,-34,-35,-39,-38,-36,-46,-46,-41,-41,-48,-49,-49,-44,-51,-53,-49,-49,-55,-53,-52,-53,-56,-54,-53,-55,-56,-56,-55,-56,-60,-59],[-27,-27,-30,-32,-32,-24,-28,-35,-36,-39,-37,-39,-42,-36,-49,-47,-46,-45,-44,-54,-47,-44,-54,-54,-51,-52,-56,-56,-52,-53,-55,-56,-54,-55,-58,-57,-57,-60,-61,-60],[-27,-26,-30,-33,-31,-25,-29,-37,-36,-39,-39,-43,-43,-37,-48,-48,-49,-46,-44,-55,-48,-47,-55,-55,-52,-52,-57,-59,-55,-53,-57,-57,-57,-58,-60,-60,-60,-61,-61,-60]],"off":[[-27,-30,-34,-31,-34,-29,-29,-30,-38,-32,-35,-43,-38,-40,-45,-41,-43,-43,-51,-51,-48,-48,-50,-54,-54,-50,-53,-56,-53,-52,-57,-57,-55,-56,-56,-57,-59,-59,-60,-58],[-28,-30,-31,-30,-31,-28,-28,-32,-35,-33,-36,-43,-41,-41,-48,-47,-43,-46,-52,-52,-51,-50,-53,-57,-54,-55,-57,-58,-56,-56,-58,-57,-57,-59,-58,-59,-61,-61,-62,-63],[-29,-28,-29,-29,-29,-26,-31,-34,-32,-36,-40,-42,-45,-38,-51,-47,-48,-47,-48,-54,-50,-49,-55,-58,-52,-56,-57,-56,-56,-55,-57,-58,-55,-59,-62,-60,-61,-63,-60,-61],[-27,-28,-30,-32,-31,-26,-31,-37,-35,-38,-41,-46,-44,-38,-49,-48,-52,-46,-47,-54,-49,-49,-54,-59,-53,-52,-57,-58,-56,-56,-58,-58,-56,-58,-63,-61,-62,-63,-60,-62]]},"cp":{"f":[32,40,48,54],"on":[[-21,-27,-32,-34,-32,-34,-38,-39,-40,-42,-44,-42,-46,-50,-47,-46,-51,-52,-51,-50,-53,-56,-56,-55,-58,-57,-60,-58,-59,-60,-60,-61,-62,-61,-62,-62,-61,-62,-63,-63],[-21,-27,-33,-34,-34,-38,-40,-41,-39,-45,-47,-43,-46,-50,-47,-47,-53,-54,-53,-54,-55,-57,-57,-58,-59,-59,-61,-61,-61,-61,-62,-62,-62,-62,-63,-64,-64,-65,-65,-65],[-23,-26,-32,-33,-34,-38,-41,-40,-43,-49,-49,-44,-45,-51,-50,-48,-55,-56,-56,-56,-59,-59,-58,-61,-60,-61,-61,-64,-64,-63,-64,-63,-63,-64,-63,-64,-66,-66,-66,-65],[-23,-28,-32,-35,-37,-41,-43,-44,-46,-49,-50,-48,-50,-54,-53,-53,-56,-56,-58,-58,-61,-59,-59,-62,-62,-64,-62,-65,-65,-66,-65,-65,-66,-67,-65,-68,-67,-68,-67,-69]],"off":[[-23,-27,-30,-31,-32,-35,-38,-40,-41,-43,-45,-43,-46,-47,-47,-49,-51,-51,-52,-50,-54,-55,-55,-56,-57,-57,-58,-57,-58,-58,-56,-61,-62,-61,-62,-62,-62,-62,-63,-63],[-23,-26,-32,-33,-36,-38,-39,-42,-40,-45,-47,-45,-47,-50,-48,-49,-52,-53,-54,-54,-55,-57,-57,-58,-59,-59,-61,-60,-61,-61,-62,-62,-63,-64,-64,-64,-64,-65,-66,-65],[-21,-27,-32,-35,-39,-40,-43,-45,-45,-48,-49,-49,-50,-54,-54,-54,-56,-57,-58,-58,-60,-61,-61,-63,-63,-62,-63,-64,-64,-65,-66,-66,-66,-66,-67,-69,-69,-68,-70,-70],[-22,-28,-32,-35,-39,-41,-44,-46,-47,-49,-50,-51,-52,-53,-55,-55,-57,-58,-58,-59,-61,-61,-62,-63,-65,-63,-64,-66,-65,-65,-66,-68,-66,-68,-68,-69,-70,-69,-70,-70]]}}/*END*/;
// third-octave levels of everything that is not the engine's own notes: wind, road, combustion hiss. Fitted against the clips
const BANDS=[31.5,40,50,63,80,100,125,160,200,250,315,400,500,630,800,1000,1250,1600,2000,2500,3150,4000,5000,6300,8000,10000];
const BED=/*BED*/{"cp":[-25.5,-26.9,-31.9,-26.3,-26.8,-28.6,-28.6,-29.8,-30.5,-33.4,-35.4,-38.4,-40.8,-42.1,-43.7,-45.6,-47.7,-49.8,-52.0,-55.2,-61.6,-64.1,-64.4,-65.5,-68.9,-73.5],"sc":[-28.7,-28.9,-30.7,-30.8,-30.1,-30.6,-31.2,-33.1,-33.8,-34.5,-35.5,-37.6,-39.4,-40.5,-41.9,-43.7,-46.0,-46.7,-48.7,-49.8,-52.5,-61.3,-59.5,-55.3,-61.3,-65.9]}/*END*/;
const TRACK={
  // map: game rpm -> firing rate heard in the clips (Hz). vmax: the game's top speed there. thumps: knocks a second at speed
  cp:{map:[[1900,17],[2900,27],[3800,32],[5100,43],[6350,54],[7000,57]],vmax:25,thumps:1.2,knock:.085,trim:1,fl:[2.6,3],eng:.66,scrub:.19},
  sc:{map:[[1900,16],[2600,22],[3800,29],[4600,33.5],[4950,35.5],[6000,39]],vmax:14,thumps:2.6,knock:.095,trim:1.2,fl:[1.2,.6],eng:.71,scrub:.28},
  // Zach's Honda inside TeamSport: the same engine shut in a concrete hall, so it is louder and the building throws it back for two seconds. The tyres and the floor stay with the game's own sound
  bm:{map:[[1900,17],[2900,27],[3800,32],[5100,43],[6350,54],[7000,57]],vmax:17,thumps:.9,knock:.05,trim:1.0,fl:[1.6,1.2],eng:.42,scrub:0,hall:1.15,bark:1.0,pops:1}};

function fft(re,im){const n=re.length;for(let i=1,j=0;i<n;i++){let b=n>>1;for(;j&b;b>>=1)j^=b;j|=b;if(i<j){let t=re[i];re[i]=re[j];re[j]=t;t=im[i];im[i]=im[j];im[j]=t}}
  for(let L=2;L<=n;L<<=1){const a=-TAU/L,wr=Math.cos(a),wi=Math.sin(a),h=L>>1;for(let i=0;i<n;i+=L){let cr=1,ci=0;for(let k=i;k<i+h;k++){const q=k+h,xr=re[q]*cr-im[q]*ci,xi=re[q]*ci+im[q]*cr;re[q]=re[k]-xr;im[q]=im[k]-xi;re[k]+=xr;im[k]+=xi;const t=cr*wr-ci*wi;ci=cr*wi+ci*wr;cr=t}}}}
let seed=12345;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296},gauss=()=>Math.sqrt(-2*Math.log(rnd()+1e-12))*Math.cos(TAU*rnd());
// a seamless loop of noise whose third-octave levels are lv[] (dB), keeping only lo..hi Hz
function shaped(n,lv,lo,hi){const re=new Float64Array(n),im=new Float64Array(n),df=SR/n;
  const at=f=>{const x=Math.log2(f/31.5)*3;if(x<=0)return lv[0]+x*4;if(x>=lv.length-1)return lv[lv.length-1]-(x-lv.length+1)*5;const i=Math.floor(x);return lerp(lv[i],lv[i+1],x-i)};
  for(let k=1;k<n/2;k++){const f=k*df;if(f<14)continue;const edge=clamp(Math.log2(f/lo)*3+.5,0,1)*clamp(Math.log2(hi/f)*3+.5,0,1);if(!edge)continue;
    // a third octave holds .232*f/df bins; share its power between them (mean square of a loop = sum of |X|^2 / n^2)
    const A=Math.sqrt(10**(at(f)/10)*edge/(.232*f/df)/2)*n,p=rnd()*TAU;re[k]=A*Math.cos(p);im[k]=A*Math.sin(p);re[n-k]=re[k];im[n-k]=-im[k]}
  for(let k=0;k<n;k++)im[k]=-im[k];fft(re,im);const o=new Float32Array(n);for(let k=0;k<n;k++)o[k]=re[k]/n;return o}
// phases that make the harmonics arrive together as a pulse, as they do out of an exhaust (minimum phase of the measured envelope)
function minPhase(db){const N=1024,re=new Float64Array(N),im=new Float64Array(N),H=db.length;
  for(let k=0;k<=N/2;k++){const h=k/4;let v=h<=1?db[0]:h>=H?db[H-1]-(h-H)*.3:lerp(db[Math.floor(h)-1],db[Math.min(H-1,Math.floor(h))],h%1);const L=v*Math.LN10/20;re[k]=L;if(k&&k<N/2)re[N-k]=L}
  fft(re,im);for(let k=0;k<N;k++){re[k]/=N;im[k]=0}for(let k=1;k<N/2;k++){re[k]*=2;re[N-k]=0}fft(re,im);return Array.from({length:H},(_,h)=>im[(h+1)*4])}
// one loop of 40 engine cycles: no two alike in length, strength or tone
function engineLoop(db,f0,off){const H=db.length,N=2048,ph=minPhase(db),V=[],CY=40;
  const sin=new Float32Array(N);for(let i=0;i<N;i++)sin[i]=Math.sin(TAU*i/N);
  for(let v=0;v<5;v++){const t=new Float32Array(N+1);for(let h=1;h<=H;h++){const a=Math.sqrt(2)*10**((db[h-1]+gauss()*1.3+(h>9?1.2:0))/20),p=Math.round(((ph[h-1]+gauss()*(.08+h*.012))/TAU)*N);for(let i=0;i<N;i++)t[i]+=a*sin[(((h*i+p+N/4)%N)+N)%N]}t[N]=t[0];V.push(t)}
  const per=[],amp=[],tab=[];for(let c=0;c<CY;c++){per.push(1+gauss()*(off?.012:.006));const pop=off&&rnd()<.09;amp.push(clamp(1+gauss()*(off?.18:.11),.55,1.45)*(pop?1.3:1));tab.push(rnd()*5|0)}
  const total=Math.round(CY/f0*SR),sum=per.reduce((a,b)=>a+b),o=new Float32Array(total);let c=0,start=0,len=per[0]/sum*total,lp=0,hp=0;
  const burst=Math.sqrt(10**((db[1]+db[5])/20))*(off?.55:.75);
  for(let i=0;i<total;i++){while(i>=start+len&&c<CY-1){start+=len;c++;len=per[c]/sum*total}
    const u=clamp((i-start)/len,0,.99999),n=(c+1)%CY,x=u*N,j=x|0,f=x-j,A=V[tab[c]],B=V[tab[n]];
    const a=A[j]+(A[j+1]-A[j])*f,b=B[j]+(B[j+1]-B[j])*f;
    // the hiss of each bang, over in a third of the cycle
    lp+=.38*((rnd()*2-1)-lp);hp+=.06*(lp-hp);const env=Math.min(1,u*25)*Math.exp(-u*7);
    o[i]=(a*(1-u)+b*u)*lerp(amp[c],amp[n],u)+(lp-hp)*env*burst*amp[c]*1.9}
  return o}
// knocks: a dull thud through the chassis, sometimes with something loose rattling after it
function knockBuf(kind){const n=Math.round(SR*.16),o=new Float32Array(n),f=52+rnd()*50;let lp=0,l2=0,p=0;
  for(let i=0;i<n;i++){const t=i/SR;p+=TAU*f*(1-t*1.6)/SR;lp+=.10*((rnd()*2-1)-lp);let s=Math.sin(p)*Math.exp(-t*38)+lp*2.2*Math.exp(-t*55);
    if(kind){l2+=.45*((rnd()*2-1)-l2);const r=(t%.021)<.005?1:0;s+=(l2-lp)*.55*r*Math.exp(-t*30)}o[i]=s*Math.min(1,i/48)}
  return o}
// unburnt fuel going off in a hot exhaust when he comes off the throttle: 0 a crackle, 1 a pop, 2 a bang
function popBuf(kind){const L=[.030,.11,.46][kind],n=Math.round(SR*L),o=new Float32Array(n),f=[620,260,96][kind]*(.85+rnd()*.35),f2=[2300,1300,720][kind]*(.8+rnd()*.5),d=[240,60,12][kind],d2=[420,120,27][kind];let a=0,b=0,p=0,q=0;
  for(let i=0;i<n;i++){const t=i/SR,w=rnd()*2-1;a+=.62*(w-a);b+=.12*(a-b);p+=TAU*f*(1+1.1*Math.exp(-t*90))/SR;q+=TAU*f2/SR;o[i]=((a-b)*2.0*Math.exp(-t*d2)+Math.sin(p)*.75*Math.exp(-t*d)+Math.sin(q)*(kind===2?.10:.40)*Math.exp(-t*d2*(kind===2?5:1.2)))*Math.min(1,i/7)}
  let m=0;for(const v of o)m=Math.max(m,Math.abs(v));for(let i=0;i<n;i++)o[i]=Math.tanh(o[i]/m*[2.2,2.8,4.2][kind])*Math.min(1,(n-i)/60);return o}
// the ribs of a kerb: thirty knocks a second at playback rate 1
function ribBuf(){const step=Math.round(SR/30),n=step*24,o=new Float32Array(n);for(let k=0;k<24;k++){const a=.65+rnd()*.7,f=60+rnd()*35,s=k*step+((rnd()-.5)*step*.12|0);let lp=0,p=0;for(let i=0;i<step*.9;i++){const t=i/SR;p+=TAU*f/SR;lp+=.14*((rnd()*2-1)-lp);o[(s+i+n)%n]+=a*(Math.sin(p)*Math.exp(-t*120)+lp*1.8*Math.exp(-t*170))*Math.min(1,i/32)}}return o}
// rubber dragging: a band of noise that catches and lets go
function scrubBuf(){const n=1<<16,lv=BANDS.map(f=>f<400?-60:f<500?-34:f<=1600?-27:f<=2500?-33:-45),o=shaped(n,lv,350,3500);let e=1,t=1,c=0;for(let i=0;i<n;i++){if(--c<=0){c=250+rnd()*900|0;t=.25+rnd()*1.5}e+=(t-e)*.012;const w=Math.min(1,i/2000,(n-i)/2000);o[i]*=lerp(1,e,w)}return o}

export function voice(snd,{track='cp',engine=1,bed=BED}={}){
  const P=TRACK[track]||TRACK.cp,Hm=HARM[track]||HARM.cp,Bd=bed[track]||(P.hall?bed.cp.map(x=>x-11):bed.cp);snd.voiced=true;
  let cx=null,N=null,lvg=null,last=null,told=false,T=0,gust=0,gt=0,next=0,wallS=0,over=0,popAt=0,bangAt=0,was=0,flut=0,shade=0,st=0,sn=0;
  function build(){cx=snd.cx;const buf=d=>{const b=cx.createBuffer(1,d.length,SR);b.getChannelData(0).set(d);return b};
    const gain=(to,v=0)=>{const g=cx.createGain();g.gain.value=v;g.connect(to);return g};
    const flt=(to,type,f,q=.7,db=0)=>{const b=cx.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;b.gain.value=db;b.connect(to);return b};
    const loop=(b,to,rate=1)=>{const s=cx.createBufferSource();s.buffer=b;s.loop=true;s.playbackRate.value=rate;s.connect(to);s.start(0,rnd()*b.duration);return s};
    // the sound of the sketch off the action camera: what little gets past full scale is rounded off, never squared
    const clip=cx.createWaveShaper(),c=new Float32Array(2049);for(let i=0;i<=2048;i++){const x=(i/1024-1)*2,a=Math.abs(x),k=.27;c[i]=Math.sign(x)*(a<k?a:k+.25*Math.tanh((a-k)/.25))}
    // a WaveShaper only reads -1..1, so halve on the way in; the curve above is in real levels
    // snd.duck: a hard hit on the boards is heard over the engine
    clip.curve=c;const pre=cx.createGain();pre.gain.value=.5;pre.connect(clip);const master=cx.createGain();master.gain.value=0;if(P.hall){for(let i=0;i<=2048;i++){const x=(i/1024-1)*2;c[i]=Math.tanh(x*1.15)*.98}clip.curve=c;const lim=cx.createDynamicsCompressor();lim.threshold.value=-9;lim.knee.value=6;lim.ratio.value=14;lim.attack.value=.002;lim.release.value=.09;const lv=cx.createGain();lv.gain.value=.78;lvg=lv;snd.duck=(t,q)=>{const g=lv.gain;g.setTargetAtTime(.78*(1-.66*q),t,.004);g.setTargetAtTime(.78,t+.15,.13)};clip.connect(lim);lim.connect(lv);lv.connect(master)}else clip.connect(master);master.connect(cx.destination);
    const bus=flt(pre,'highpass',24,.6);
    // the open air gives a little of the engine back
    const L=Math.round(cx.sampleRate*.35),ir=cx.createBuffer(1,L,cx.sampleRate),d=ir.getChannelData(0);for(const[t,g]of[[.019,.5],[.033,-.36],[.061,.3],[.097,-.2],[.171,.14],[.262,-.09]]){const i0=t*cx.sampleRate|0;for(let i=0;i<40&&i0+i<L;i++)d[i0+i]+=g*Math.exp(-i/9)/9.5}
    let rv=null,far=null,box=null;const cv=cx.createConvolver();cv.normalize=false;cv.buffer=ir;cv.connect(gain(bus,.5));
    if(P.hall){const sr=cx.sampleRate,L=Math.round(sr*2.1),ir=cx.createBuffer(2,L,sr);
      for(let c=0;c<2;c++){const d=ir.getChannelData(c);let lp=0,e=0;for(let i=Math.round(sr*.016);i<L;i++){const t=i/sr,k=.05+.42*Math.exp(-t*2.6);lp+=k*(gauss()*.5-lp);d[i]=lp*Math.exp(-t*2.9)*Math.min(1,(t-.016)/.05);e+=d[i]*d[i]}const g=.8/Math.sqrt(e);for(let i=0;i<L;i++)d[i]*=g;
        for(const[t,a]of[[.018,.42],[.031,-.30],[.047,.34],[.069,.25],[.098,-.22],[.137,.18],[.19,.12]]){const i0=Math.round((t+(c?.0037:0))*sr);for(let i=0;i<30;i++)if(i0+i<L)d[i0+i]+=a*Math.exp(-i/9)*.22}}
      cv.buffer=ir;cv.disconnect();const back=flt(gain(bus,P.hall),'lowpass',5200,.5);cv.connect(back);
      // under the upstairs the ceiling and walls are an arm's length off: every bang comes straight back, hard and close, and is gone in under half a second. snd.room (bridge.js) says how shut in he is
      const M=Math.round(sr*.62),i2=cx.createBuffer(2,M,sr);for(let c=0;c<2;c++){const d=i2.getChannelData(c);let lp=0,e=0;for(let i=Math.round(sr*.006);i<M;i++){const t=i/sr;lp+=(.16+.40*Math.exp(-t*9))*(gauss()*.5-lp);d[i]=lp*Math.exp(-t*12.5)*Math.min(1,(t-.006)/.012)}
        for(let i=0;i<M;i++)e+=d[i]*d[i];const g=.62/Math.sqrt(e);for(let i=0;i<M;i++)d[i]*=g;
        // floor to ceiling and wall to wall, over and over
        for(const[p,a]of[[.0098,.56],[.0171,.40]])for(let k=1;k<9;k++){const i0=Math.round((p*k+(c?.0013:0)*k)*sr),s=(k%2?1:-1)*a*Math.pow(.66,k-1);for(let i=0;i<22;i++)if(i0+i<M)d[i0+i]+=s*Math.exp(-i/7)*.24}}
      const c2=cx.createConvolver();c2.normalize=false;c2.buffer=i2;c2.connect(flt(gain(bus,P.hall*1.05),'lowpass',6800,.5));rv=gain(cv,1);far=rv;rv=cx.createGain();rv.connect(far);box=gain(c2,0);rv.connect(box)}
    // engine
    const send=rv||cv,eg=gain(bus),elp=flt(eg,'lowpass',7000,.5);let bk=null;
    // the bark. What came off the onboard clips is mostly deep, which a phone cannot play at all; in a hall the hard edge of every bang is what you hear. The same engine driven hard, with the bottom taken off
    if(P.bark){const out=gain(bus,P.bark),sum=flt(flt(flt(out,'lowpass',7200,.6),'peaking',2500,.9,6),'peaking',950,.8,5),hp=flt(sum,'highpass',330,.8),ws=cx.createWaveShaper(),q=new Float32Array(1025);for(let i=0;i<=1024;i++){const x=i/512-1;q[i]=Math.tanh(x*7+.55)-Math.tanh(.55)}ws.curve=q;ws.oversample='2x';ws.connect(hp);bk=gain(flt(ws,'highpass',70,.6),0);elp.connect(bk);out.connect(send);
      const deep=gain(send,.35);eg.connect(deep)}else eg.connect(send);
    const layers=[];for(const k of['on','off']){const g=gain(elp);layers.push({g,L:Hm.f.map((f,i)=>{const lg=gain(g);const s=loop(buf(engineLoop(Hm[k][i],f,k==='off')),lg);return{f,g:lg,s}})})}
    // wind and road, in three parts that breathe separately and never come round together
    const bedPart=(n,lo,hi,rate)=>{const g=gain(bus),f=gain(g,1),s=loop(buf(shaped(n,Bd,lo,hi)),f,rate);return{g,f,s}};
    const low=bedPart(1<<17,14,160,1),mid=bedPart(1<<17,160,900,.973),high=bedPart(1<<17,900,13000,1.029);
    // a second low layer that only comes in with a gust
    const gb=gain(bus),gbf=flt(gb,'lowpass',110,.8);loop(low.s.buffer,gbf,.81);
    const sg=gain(bus),sf=flt(sg,'peaking',1100,1.2,0),sc=loop(buf(scrubBuf()),sf);
    const qg=gain(bus),qf=flt(qg,'bandpass',1150,9);loop(sc.buffer,qf,1.17);
    const kg=gain(bus),ks=loop(buf(ribBuf()),kg);
    let wet=null;if(snd.raining){const g=gain(bus),h=flt(g,'highpass',2500,.5);loop(high.s.buffer,h,1.31);const f=buf(shaped(1<<15,BANDS.map(q=>q<2000?-60:-40),2000,13000));loop(f,g,.93);wet={g}}
    // a gain that only the knocks go through, shut with the rest
    const kn=[0,0,0,1,1].map(k=>buf(knockBuf(k)));
    const pb=P.pops?[0,0,0,0,1,1,1,1,2,2,2].map(k=>buf(popBuf(k))):null;
    let pg=null;if(pb){const w=cx.createWaveShaper(),q=new Float32Array(1025);for(let i=0;i<=1024;i++)q[i]=Math.tanh((i/512-1)*2.1)*.76;w.curve=q;w.connect(master);pg=gain(w,.95)}
    
    N={lv:lvg,pg,bk,pb,cv:send,far,box,bus,master,eg,elp,layers,low,mid,high,gb,sg,sf,sc,qg,qf,kg,ks,wet,kn,pre};
    if(!P.hall)try{snd.out?.disconnect()}catch(e){}   // the old engine and wind stay shut; event sounds go their own way and are still heard
  }
  const to=(p,v,t,k)=>{if(Number.isFinite(v))p.setTargetAtTime(v,t,k)};
  function knock(t,a){const s=cx.createBufferSource(),g=cx.createGain();s.buffer=N.kn[rnd()*N.kn.length|0];s.playbackRate.value=.8+rnd()*.5;g.gain.value=clamp(a,0,.3);s.connect(g);g.connect(N.bus);s.start(t)}
  // one bang from the exhaust, dry and thrown round the building
  function pop(t,kind,a){const i=(kind===0?0:kind===1?4:8)+(rnd()*(kind===2?3:4)|0),s=cx.createBufferSource(),g=cx.createGain(),e=cx.createGain();s.buffer=N.pb[i];s.playbackRate.value=kind===2?.80+rnd()*.30:.85+rnd()*.35;g.gain.value=a;e.gain.value=.45;s.connect(g);g.connect(N.pg);g.connect(e);e.connect(N.cv);s.start(t)}
  function drive(rpm,thr,slip,v,rough,live,x={}){
    if(!snd.cx)return;if(!N||cx!==snd.cx)build();const t=cx.currentTime,dt=clamp(t-(last??t),0,.1);last=t;x=x||{};
    rpm=clamp(num(rpm,1900),0,9000);thr=clamp(num(thr),0,1);slip=clamp(num(slip),0,3);v=clamp(Math.abs(num(v)),0,45);rough=clamp(num(rough),0,1);
    const slide=clamp(num(x.slide),0,1),wall=clamp(num(x.wall),0,1),kerb=clamp(num(x.kerb),0,1),brk=clamp(num(x.brk),0,1),pud=clamp(num(x.pud),0,1),ob=x.ob!==false;
    // eased here rather than only in the audio, so a jump in the game's numbers is a quick swing and never a step
    const s=drive.s??={f:curve(P.map,rpm),T:thr,v,slip,slide,kerb},ease=(k,to_,tau)=>s[k]+=(to_-s[k])*(1-Math.exp(-dt/tau));
    ease('f',curve(P.map,rpm),.045);ease('T',thr,thr>s.T?.03:.06);ease('v',v,.08);ease('slip',slip,.07);ease('slide',slide,.05);ease('kerb',kerb,.02);
    const on_=x=>clamp(x*1.1,0,1),f=s.f,q=clamp(s.v/P.vmax,0,1.3),moving=clamp(s.v/3,0,1);
    // gusts and buffeting: the air round the helmet never holds still
    if(rnd()<dt*5)gt=rnd();gust+=(gt-gust)*(1-Math.exp(-dt/.09));T+=dt;
    wallS+=(wall-wallS)*(1-Math.exp(-dt/.1));
    // the air noise flickers many times a second (never on a repeating loop)
    if(t>=flut){flut=t+.025+rnd()*.07;to(N.mid.f.gain,10**(gauss()*P.fl[0]/20),t,.012);to(N.high.f.gain,10**(gauss()*P.fl[1]/20),t,.012)}
    // pulling hard he tucks in and turns his head: the rush falls away for a while and the engine's notes come through, as they do in the clips
    if(t>=sn){sn=t+1.5+rnd()*3.5;st=rnd()<.4?.5+rnd()*.5:0}
    const pull=clamp((curve(P.map,rpm)-s.f)*1.2+on_(s.T)*.25,0,1);shade+=(Math.max(st,pull*.7)*on_(s.T)-shade)*(1-Math.exp(-dt/.35));
    if(N.box){const r=clamp(num(snd.room),0,1);to(N.box.gain,Math.sin(r*Math.PI/2),t,.12);to(N.far.gain,.16+.84*Math.cos(r*Math.PI/2),t,.18)}
    // engine: two neighbouring layers, on and off the throttle
    const F=Hm.f;let j=0;while(j<F.length-2&&f>F[j+1])j++;const m=clamp((f-F[j])/(F[j+1]-F[j]),0,1),on=clamp(s.T*1.1,0,1);
    N.layers.forEach((K,k)=>{to(K.g.gain,Math.sin((k?1-on:on)*Math.PI/2),t,.025);K.L.forEach((l,i)=>{to(l.g.gain,i===j?Math.cos(m*Math.PI/2):i===j+1?Math.sin(m*Math.PI/2):0,t,.03);to(l.s.playbackRate,clamp(f/l.f,.55,1.6),t,.02)})});
    const idle=clamp((f-17)/9,0,1);to(N.eg.gain,engine*P.eng*(P.bark?.42+.58*on:.89+.11*on)*(1+.3*shade)*(.62+.38*idle)*(ob?1:.9),t,.035);if(N.bk)to(N.bk.gain,(.13+.87*on)*(.40+.60*idle),t,.03);
    if(N.pb&&live&&snd.on&&(cx.state!=='suspended'||cx.startRendering)){   // off the throttle at revs it sometimes crackles: light, dry, never twice the same, and often not at all (Ben, 26 December: no bangs)
      const hot=clamp((rpm-3400)/2200,0,1);if(thr>.45)was=Math.min(1,was+dt*1.8);
      if(thr<.2&&was>0){if(rnd()<.62*was*(.35+.65*hot)){over=.35+.65*rnd();popAt=t+.06+rnd()*.55}was=0}
      if(thr>.3)over=0;else{over*=Math.exp(-dt*1.5);if(over<.12&&hot>.25&&rnd()<dt*.28){over=.25+.4*rnd();popAt=t}}
      if(over>.10&&hot>.04&&t>popAt&&rnd()<dt*15*over){popAt=t+.018+rnd()*rnd()*.16;pop(t+.004+rnd()*.012,rnd()<.86?0:1,(.06+.13*rnd()*rnd())*(.6+.4*hot)*(.7+.5*over))}}
    to(N.elp.frequency,(ob?4200:3600)+2600*on+f*20,t,.05);
    // wind and road. The camera's own level control holds them nearly level, so they lift only a few dB from corner to straight
    const w=.12+.88*Math.min(1,q/.3),sp=.62+.48*q,near=ob?1:.85,rg=1+rough*1.6;
    to(N.low.g.gain,near*w*sp*(.8+.4*gust)*(1+rough*.8),t,.05);to(N.gb.gain,near*w*q*Math.max(0,gust-.6)*1.3,t,.06);
    to(N.mid.g.gain,near*w*(.72+.34*q)*(.9+.2*gust)*(1-.28*shade)*(1+wallS*.45)*rg,t,.07);to(N.high.g.gain,near*w*(.66+.42*q)*(.92+.16*gust)*(1-.42*shade)*(1+wallS*.3)*(1+rough*.6),t,.09);
    // tyres: scrub with load and slip; only a big slide gets anything like a note
    const sl=clamp((s.slip-.6)/2,0,1),lock=brk>.3?slide:0,sc=clamp(sl*.75+s.slide*.8+lock*.3,0,1)*clamp((s.v-2)/7,0,1)*(snd.raining?.45:1);
    to(N.sg.gain,sc*P.scrub,t,.04);to(N.sf.frequency,800+s.v*22+s.slide*350,t,.08);to(N.sc.playbackRate,.78+.3*q+.12*sc,t,.08);
    to(N.qg.gain,Math.max(0,sc-.6)*P.scrub*.16,t,.05);to(N.qf.frequency,980+s.v*9+90*Math.sin(T*17)+120*gust,t,.04);
    to(N.kg.gain,s.kerb*clamp(s.v/7,0,1)*.19,t,.015);to(N.ks.playbackRate,clamp(s.v/.26/30,.35,2.6),t,.02);
    if(N.wet)to(N.wet.g.gain,(.5+.5*q+pud*1.2)*w*.55,t,.06);
    // knocks from a surface that is never smooth
    if(live&&snd.on&&cx.state!=='suspended'&&dt>0&&t>=next&&rnd()<dt*(P.thumps*q*moving*(1+rough*5))){next=t+.07;knock(t+.01,P.knock*(.45+rnd()*.9)*(1+rough*1.5))}
    to(N.master.gain,live&&snd.on?10**(P.trim/20):0,t,.05);
  }
  return{track,set(...a){try{drive(...a)}catch(e){if(!told)console.error(e);told=true}},stop(){if(N)N.master.gain.setTargetAtTime(0,cx.currentTime,.05)},get nodes(){return N}}
}
