// The TeamSport chime: three quick notes, C sharp, A, D sharp, on every kart and out of the speakers in the roof. Made here from its measurements (each note 65 ms,
// hollow: only odd overtones), so there is nothing else in it. The hall is part of the sound: the speakers answer about a third of a second later, then it rings on.
export const NOTES=[[1108.7,0,1],[880,.078,.62],[1244.5,.192,.95]];
const LEN=.068,OVER=[[1,1],[3,.235],[5,.062],[7,.022]];
// one buffer with everything in it, worked out once: left and right differ a little in the hall part
export async function render(sr){const O=window.OfflineAudioContext||window.webkitOfflineAudioContext,cx=new O(2,Math.round(sr*3.4),sr),T=.01;
  const dry=cx.createBuffer(1,Math.round(sr*.4),sr),d=dry.getChannelData(0);
  for(const[f,at,g]of NOTES)for(let i=0,n=Math.round(LEN*sr);i<n;i++){const t=i/sr,e=Math.min(1,t/.003)*Math.min(1,(LEN-t)/.008);let v=0;for(const[k,a]of OVER)v+=a*Math.sin(6.283185307*f*k*t);d[Math.round(at*sr)+i]+=v*g*e*.55}
  const n=Math.round(sr*2.7),ir=cx.createBuffer(2,n,sr);let seed=5;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647*2-1;
  for(let c=0;c<2;c++){const b=ir.getChannelData(c);let lp=0,e=0;for(let i=0;i<n;i++){const t=i/sr,a=Math.exp(-6.2832*(5200*Math.exp(-t*1.8)+900)/sr);lp=a*lp+(1-a)*rnd();b[i]=lp*Math.exp(-6.9*t/2.5)*Math.min(1,t/.02)}for(let i=0;i<n;i++)e+=b[i]*b[i];const k=1/Math.sqrt(e);for(let i=0;i<n;i++)b[i]*=k}
  const go=(gain,at,cut,pan,wet)=>{const s=cx.createBufferSource(),g=cx.createGain(),f=cx.createBiquadFilter();s.buffer=dry;g.gain.value=gain;f.type='lowpass';f.frequency.value=cut;s.connect(f);f.connect(g);let o=g;if(cx.createStereoPanner){o=cx.createStereoPanner();o.pan.value=pan;g.connect(o)}if(wet)o.connect(conv);else o.connect(cx.destination);s.start(T+at)};
  const conv=cx.createConvolver();conv.normalize=false;conv.buffer=ir;const out=cx.createGain();out.gain.value=.55;conv.connect(out);out.connect(cx.destination);
  go(.80,0,9000,0);                                                      // the kart's own
  go(.24,.155,3600,-.45);go(.30,.330,3200,.4);go(.12,.520,2400,-.2);     // speakers, near and far
  go(.42,.02,4200,0,true);go(.44,.33,3200,0,true);
  return cx.startRendering()}
let buf=null,last=-9;
export async function chime(snd,vol=1){const cx=snd?.cx;if(!cx||!snd.out||snd.on===false)return;try{buf??=render(cx.sampleRate);const b=await buf;if(cx.currentTime-last<.5)return;last=cx.currentTime;const s=cx.createBufferSource(),g=cx.createGain();s.buffer=b;g.gain.value=vol*LOUD;s.connect(g);g.connect(snd.out);s.start()}catch(e){buf=null}}
const LOUD=.42;
