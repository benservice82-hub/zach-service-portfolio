// Zach's Honda Cadet at TeamSport: how it differs from the hire kart. Chosen in Settings; bridge.js sets window.RAW_HONDA before the track loads.
// Light and nimble (Ben, 26 December): it answers at once, swings about its nose on the brakes or a lift, and gathers itself up as quickly.
// It is light, on sticky racing tyres and pulls hard to the top: about 33 mph along the straight against 28, and some three seconds a lap quicker.
export const HONDA={grip:[11.3,12.6],nat:[.24,.15],deep:[.60,.44],drift:[14.6,15.0],brake:[12.4,13.4],scrub:[.95,1.0],top:16.1,push:5.1,tight:1.80,quick:2.1,load:[.17,.19],snap:4.2,bite:.16,nose:.50,nim:1.45,drag:.70};
export const DRIVE={circ:.878,gear:6.65};          // rear tyre, and engine turns for one of the axle. A very big rear sprocket for a short lap (Ben, 26 December): 6,400 at the end of every fast bit
export function honda(K){K.A={...K.A,...HONDA};K.P={...K.P,...DRIVE}}
// the clutch bites at about 2,600: below that the engine sits there and slips it
export const revs=(rpm,thr,cnt)=>Math.min(6600,Math.max(1900+(cnt?900*thr:1500*thr),rpm>6400?6400+(rpm-6400)*.35:rpm));   // it runs out of breath just past 6,400

// ---------- the Alfano on the wheel: a lit grey screen with the lap, the last one, the best, the gap, speed and engine speed, and a row of lights over it
import * as THREE from 'three';
const F='"Barlow Semi Condensed",Oxanium,Arial,sans-serif',t2=t=>t==null?'--.--':t>=60?Math.floor(t/60)+':'+(t%60).toFixed(2).padStart(5,'0'):t.toFixed(2);
export function alfano(lcd,leds,low){
  const W=512,H=188,mk=(w,h,mesh,glow,scr)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const tx=new THREE.CanvasTexture(c);tx.colorSpace=THREE.NoColorSpace;tx.anisotropy=low?4:8;const u=mesh.material.uniforms;u.tc.value=tx;u.has.value=0;u.scr.value=scr;u.glow.value=glow;return[c.getContext('2d',{alpha:false}),tx]};
  const[x,tx]=mk(W,H,lcd,.62,2),[y,ty]=mk(192,24,leds,3.2,2);
  const INK='#0d1512',txt=(s,X,Y,sz,al='left',wt=700,f=INK)=>{x.fillStyle=f;x.font=`${wt} ${sz}px ${F}`;x.textAlign=al;x.fillText(s,X,Y)};
  let was='',at=-1e9,ls='',temp=52,tl=0;
  return{tx,draw(s,now,force){
    const rpm=s.rpm||0,lim=6300,n=rpm<4700?0:Math.min(8,1+Math.floor((rpm-4700)/(lim-4700)*7.99)),fl=rpm>lim&&Math.floor(now/70)%2,lk=s.on||s.live?(fl?'f':n):0;
    if(String(lk)!==ls){ls=String(lk);y.fillStyle='#030403';y.fillRect(0,0,192,24);for(let i=0;i<8;i++){const on=fl?1:i<n;y.fillStyle=on?(i<3?'#23ff5a':i<6?'#ffc21a':'#ff2a1c'):'#10130f';y.beginPath();y.arc(12+i*24,12,8,0,7);y.fill()}ty.needsUpdate=true}
    if(!force&&now-at<(low?90:60))return;const dt=Math.min(1,(now-tl)/1000);tl=now;temp+=((s.live?108+(s.thr||0)*14:60)-temp)*dt*.012;
    const L=s.laps||[],last=L[L.length-1],good=L.filter(l=>l.ok),best=good.length?Math.min(...good.map(l=>l.t)):null,hold=s.on&&s.t<4&&last;
    const k=[s.on?Math.floor(s.t*(low?10:20)):-1,L.length,Math.round(rpm/80),Math.round(s.mph||0),s.valid,s.msg,s.alert?.text,s.box?.text,Math.round(temp),Math.round((s.delta||0)*20)].join('|');if(k===was&&!force)return;was=k;at=now;
    const a=s.alert||s.box;if(s.alert){const inv=Math.floor(now/260)%2;x.fillStyle=inv?INK:'#aebfb6';x.fillRect(0,0,W,H);txt(s.alert.text.replace('\\n',' '),W/2,H/2+26,72,'center',800,inv?'#c6d6cd':INK);tx.needsUpdate=true;was='';return}
    x.fillStyle='#9fb1a8';x.fillRect(0,0,W,H);
    // engine speed along the top
    x.strokeStyle=INK;x.lineWidth=2;x.strokeRect(8,8,W-16,22);x.fillStyle=INK;const f=Math.max(0,Math.min(1,(rpm-1500)/5200));for(let i=0;i<46*f;i++)x.fillRect(12+i*10.6,12,8,14);for(let r=2;r<=6;r++){const X=8+(r*1000-1500)/5200*(W-16);x.fillRect(X,30,2,5);txt(r,X+1,48,14,'center',600)}
    // the lap being driven; for the first moments of a lap, the one just finished
    txt(hold?'LAST LAP':'LAP '+(L.length+1),14,70,20,'left',600);txt(t2(hold?last.t:s.on?s.t:0),W/2-46,142,s.t>=60?84:100,'center',800);
    if(s.on&&!s.valid&&!hold)txt('NOT COUNTED',W/2-46,64,18,'center',700);else if(s.box)txt(s.box.text.replace('\\n',' '),W/2-46,64,20,'center',800);
    x.fillRect(W-132,40,2,H-48);
    txt('BEST',W-120,62,17,'left',600);txt(t2(best),W-14,64,28,'right',800);txt('LAST',W-120,94,17,'left',600);txt(t2(last?.t),W-14,96,28,'right',700);
    if(s.on&&s.delta!=null&&!hold){const d=Math.max(-9.99,Math.min(9.99,s.delta));x.fillStyle=INK;if(d<0){x.fillRect(W-122,104,110,34);txt('-'+Math.abs(d).toFixed(2),W-66,131,30,'center',800,'#b6c7be')}else txt('+'+d.toFixed(2),W-66,131,30,'center',800)}else txt(Math.round(temp)+'°C',W-14,131,26,'right',700);
    x.fillStyle=INK;x.fillRect(8,152,W-148,2);txt(Math.round(s.mph||0),14,180,28,'left',800);txt('mph',52,180,17,'left',600);txt((Math.round(rpm/50)*50).toLocaleString('en-GB'),210,180,28,'right',800);txt('rpm',216,180,17,'left',600);txt(Math.round(temp)+'°C',W-150,180,24,'right',700);
    tx.needsUpdate=true}}}
