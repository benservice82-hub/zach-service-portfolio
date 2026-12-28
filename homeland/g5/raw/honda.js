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
/* The Alfano 7 as it sits on Zach's wheel (his own photograph of it): a black case like a small cushion, dark glass over the front, the screen in the
   middle, a row of little windows for the lights, three silver buttons down each side and a red strip along the top. Used out of doors, where it is close to the eye. */
export function alfano7(ck,mats,flat){
  const st=ck.getObjectByName('steer'),lcd=ck.getObjectByName('dash_lcd'),leds=ck.getObjectByName('dash_leds'),Y0=.0485,Z0=.0335,A=.0735,B=.0462;
  const mk=(c,ro,me)=>mats({tc:{value:null},tn:{value:flat},to:{value:null},has:{value:0},cloth:{value:0},glow:{value:0},scr:{value:0},wear:{value:0},tw:{value:null},col:{value:new THREE.Color(...c)},rm:{value:new THREE.Vector2(ro,me)}});
  const ring=(a,b,e)=>{const s=new THREE.Shape(),N=72;for(let i=0;i<N;i++){const t=i/N*2*Math.PI,c=Math.cos(t),q=Math.sin(t),y=Math.sign(q)*Math.pow(Math.abs(q),2/e)*b,x=Math.sign(c)*Math.pow(Math.abs(c),2/(e+.4))*a*(1+.045*(y>0?-(y/b)*.35:(y/b)*1.0));i?s.lineTo(x,y):s.moveTo(x,y)}s.closePath();return s};
  const add=(g,m,x,y,z)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.frustumCulled=false;st.add(o);return o};
  const bk=mk([.20,.20,.205],.50,0),gz=mk([.10,.10,.115],.10,0),sv=mk([.86,.86,.86],.30,1),rd=mk([.78,.06,.09],.42,0),well=mk([.05,.05,.05],.6,0);
  add(new THREE.ExtrudeGeometry(ring(A-.0035,B-.0035,3.5),{depth:.020,bevelEnabled:true,bevelThickness:.0035,bevelSize:.0035,bevelSegments:3,curveSegments:1}),bk,0,Y0,Z0-.0235);
  add(new THREE.ShapeGeometry(ring(A-.0052,B-.0050,3.4)),gz,0,Y0,Z0+.0002);
  for(const s of[-1,1])for(const[y,r]of[[.0195,.0047],[.0045,.0030],[-.0125,.0047]]){const X=s*.0608,b=new THREE.CylinderGeometry(r*.86,r,.0030,18);b.rotateX(Math.PI/2);add(new THREE.CircleGeometry(r*1.32,20),well,X,Y0+y,Z0+.0004);add(b,sv,X,Y0+y,Z0+.0018)}
  add(new THREE.BoxGeometry(.046,.0028,.012),rd,0,Y0+B-.0002,Z0-.014);
  lcd.geometry.dispose();lcd.geometry=new THREE.PlaneGeometry(.1010,.0560);lcd.position.set(0,Y0+.0010,Z0+.0007);
  leds.geometry.dispose();leds.geometry=new THREE.PlaneGeometry(.0880,.0066);leds.position.set(0,Y0+.0352,Z0+.0007);
  // its name, small, low on the right
  const c=document.createElement('canvas');c.width=256;c.height=40;const x=c.getContext('2d');x.fillStyle='#040405';x.fillRect(0,0,256,40);x.fillStyle='#d9d9d9';x.font='600 30px Oxanium,Arial';if('letterSpacing'in x)x.letterSpacing='6px';x.fillText('ALFANO 7',6,31);const tx=new THREE.CanvasTexture(c);tx.colorSpace=THREE.NoColorSpace;tx.anisotropy=8;
  const nm=mk([1,1,1],.10,0);nm.uniforms.tc.value=tx;nm.uniforms.scr.value=1;add(new THREE.PlaneGeometry(.0256,.0040),nm,.034,Y0-.0345,Z0+.0007);
}
export function alfano(lcd,leds,low,big){
  const W=512,H=big?284:188,mk=(w,h,mesh,glow,scr,S)=>{const c=document.createElement('canvas');c.width=w*S;c.height=h*S;const tx=new THREE.CanvasTexture(c);tx.colorSpace=THREE.NoColorSpace;tx.anisotropy=low?4:8;const u=mesh.material.uniforms;u.tc.value=tx;u.has.value=0;u.scr.value=scr;u.glow.value=glow;const g=c.getContext('2d',{alpha:false});g.scale(S,S);return[g,tx]};   // S: the canvas is finer than the layout, so figures and lamps have smooth edges close up
  const[x,tx]=mk(W,H,lcd,big?.40:.62,big?3:2,low?1.5:2),[y,ty]=mk(big?320:192,24,leds,3.2,2,3);
  const INK='#0d1512',txt=(s,X,Y,sz,al='left',wt=700,f=INK)=>{x.fillStyle=f;x.font=`${wt} ${sz}px ${F}`;x.textAlign=al;x.fillText(s,X,Y)};
  // the bigger screen of the Alfano 7: laid out like his, two small boxes on the left, engine speed, the gap and the lap time in big figures
  const page=(s,rpm,L,last,best,hold)=>{x.fillStyle=INK;x.fillRect(196,10,2,170);x.fillRect(10,182,W-20,2);x.fillRect(10,96,186,2);
    txt('LAP '+(L.length+1),18,38,28,'left',600);txt(best!=null?t2(best):'--.--',186,86,46,'right',800);txt('BEST',18,86,22,'left',600);
    txt('LAST',18,126,22,'left',600);txt(t2(last?.t),186,168,46,'right',700);
    txt((Math.round(rpm/50)*50).toLocaleString('en-GB'),420,76,72,'right',800);txt('rpm',430,76,26,'left',600);
    if(s.on&&!s.valid&&!hold)txt('NOT COUNTED',W/2+98,154,40,'center',800);else if(s.box)txt(s.box.text.replace('\\n',' '),W/2+98,150,34,'center',800);
    else if(s.on&&s.delta!=null&&!hold){const d=Math.max(-9.99,Math.min(9.99,s.delta));txt((d<0?'-':'+')+Math.abs(d).toFixed(2),490,164,72,'right',800)}else{txt(Math.round(temp)+'°C',490,160,58,'right',700)}
    txt(Math.round(s.mph||0),18,262,58,'left',800);txt('mph',100,262,24,'left',600);
    txt(t2(hold?last.t:s.on?s.t:0),494,268,s.t>=60?88:104,'right',800)};
  let was='',at=-1e9,ls='',temp=52,tl=0;
  return{tx,draw(s,now,force){
    const rpm=s.rpm||0,lim=6300,n=rpm<4700?0:Math.min(8,1+Math.floor((rpm-4700)/(lim-4700)*7.99)),fl=rpm>lim&&Math.floor(now/70)%2,lk=s.on||s.live?(fl?'f':n):0;
    if(String(lk)!==ls){ls=String(lk);y.fillStyle='#030403';y.fillRect(0,0,320,24);for(let i=0;i<8;i++){const on=fl?1:i<n;y.fillStyle=on?(i<3?'#23ff5a':i<6?'#ffc21a':'#ff2a1c'):big?'#3b403f':'#10130f';y.beginPath();y.arc(big?20+i*40:12+i*24,12,big?7:8,0,7);y.fill()}ty.needsUpdate=true}
    if(!force&&now-at<(low?90:60))return;const dt=Math.min(1,(now-tl)/1000);tl=now;temp+=((s.live?108+(s.thr||0)*14:60)-temp)*dt*.012;
    const L=s.laps||[],last=L[L.length-1],good=L.filter(l=>l.ok),best=good.length?Math.min(...good.map(l=>l.t)):null,hold=s.on&&s.t<4&&last;
    const k=[s.on?Math.floor(s.t*(low?10:20)):-1,L.length,Math.round(rpm/80),Math.round(s.mph||0),s.valid,s.msg,s.alert?.text,s.box?.text,Math.round(temp),Math.round((s.delta||0)*20)].join('|');if(k===was&&!force)return;was=k;at=now;
    const a=s.alert||s.box;if(s.alert){const inv=Math.floor(now/260)%2;x.fillStyle=inv?INK:'#aebfb6';x.fillRect(0,0,W,H);txt(s.alert.text.replace('\\n',' '),W/2,H/2+26,72,'center',800,inv?'#c6d6cd':INK);tx.needsUpdate=true;was='';return}
    x.fillStyle=big?'#a9bcbc':'#9fb1a8';x.fillRect(0,0,W,H);if(big){page(s,rpm,L,last,best,hold);tx.needsUpdate=true;return}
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
