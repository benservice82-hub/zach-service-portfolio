// the screen in the middle of the TeamSport wheel: sectors, the lap you are on, your place, and the laps you have just done
import * as THREE from 'three';
const W=344,H=612,F='Oxanium,"Barlow Semi Condensed",Arial,sans-serif',COL={gold:'#e8b526',pur:'#b04be6',grn:'#25b34b',slo:'#f2e21c',void:'#8a8f98'};
const t2=t=>t>=60?Math.floor(t/60)+':'+(t%60).toFixed(2).padStart(5,'0'):t.toFixed(2).padStart(5,'0');
export function tsScreen(lcd,low){
  const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d',{alpha:false}),tx=new THREE.CanvasTexture(c);tx.colorSpace=THREE.NoColorSpace;tx.flipY=false;tx.anisotropy=low?4:8;
  const u=lcd.material.uniforms;u.tc.value=tx;u.has.value=0;u.scr.value=2;u.glow.value=.85;
  // the back of the picture is drawn once: dark blue-black, with contour lines like a finger print
  const bg=document.createElement('canvas');bg.width=W;bg.height=H;{const b=bg.getContext('2d');b.fillStyle='#0b1020';b.fillRect(0,0,W,H);b.strokeStyle='#3b4a72';b.lineWidth=1.6;for(let k=1;k<30;k++){b.beginPath();for(let i=0;i<=120;i++){const a=i/120*6.2832,r=k*8.2*(1+.20*Math.sin(a*2+.7)+.13*Math.sin(a*3-1.1+k*.05)+.05*Math.sin(a*5+k*.11)),X=168+Math.cos(a+.3)*r*1.05,Y=452+Math.sin(a+.3)*r*.92;i?b.lineTo(X,Y):b.moveTo(X,Y)}b.closePath();b.stroke()}b.fillStyle='#0b1020';b.fillRect(0,0,W,268)}
  const box=(X,Y,w,h,f,e)=>{x.fillStyle=f;x.beginPath();x.roundRect(X,Y,w,h,4);x.fill();if(e){x.strokeStyle=e;x.lineWidth=3;x.stroke()}},txt=(s,X,Y,f,sz,wt=700,al='left',mw)=>{x.fillStyle=f;x.font=`${wt} ${sz}px ${F}`;x.textAlign=al;x.fillText(s,X,Y,mw)};
  let was='',at=-1e9;
  return{tx,canvas:c,draw(s,now,force){
    if(!force&&now-at<66)return;const k=[s.on?Math.floor(s.t*(low?10:20)):-1,s.sec.join(),s.i,s.pos,s.laps.length,s.valid,s.msg,s.alert?.text,s.box?.text].join('|');if(k===was&&!force)return;was=k;at=now;
    // a flag fills the whole screen first, as it does there; a couple of seconds later it is only a box
    if(s.alert){const L=s.alert.text.split('\n');x.fillStyle=s.alert.bg;x.fillRect(0,0,W,H);x.fillStyle='rgba(255,255,255,.10)';x.fillRect(0,0,W,10);L.forEach((l,i)=>txt(l,W/2,H*.52+(i-(L.length-1)/2)*70,s.alert.fg,L.length>1||l.length<9?62:50,800,'center',W-30));tx.needsUpdate=true;return}
    x.drawImage(bg,0,0);const g=x.createLinearGradient(0,0,0,30);g.addColorStop(0,'#1c4f8f');g.addColorStop(1,'#0b1020');x.fillStyle=g;x.fillRect(0,0,W,30);
    // sectors: blue until you have done them, then the colour live timing gives them. For the first moments of a lap you see the lap you have just finished
    for(let i=0;i<3;i++){const old=s.on&&s.t<3,done=s.sec[i]&&(old||!s.on||i<s.i),cur=s.on&&!old&&i===s.i;box(12+i*108,18,104,34,done?COL[s.sec[i]]:cur?'#eef3fb':'#2f7fd8','#dfe8f5');txt('S'+(i+1),64+i*108,44,done&&s.sec[i]==='pur'?'#fff':'#14203a',24,700,'center')}
    box(236,60,96,96,'#f4f6fa');txt('Pos',284,84,'#1a2233',21,600,'center');txt(s.pos||'–',284,138,'#10182a',s.pos>9?46:54,700,'center');
    if(s.box&&!s.msg){box(12,60,216,96,s.box.bg);txt(s.box.text.split('\n').join(' '),120,118,s.box.fg,32,700,'center',200)}
    else if(s.msg){box(12,60,216,96,s.msg==='flag'?'#f27f9a':'#f2e21c');txt(s.msg==='flag'?'RED FLAG':s.msg,120,118,'#3a1420',34,700,'center',200)}
    else{txt('Current Lap',14,86,'#fff',25,600);txt(s.on?t2(s.t):'00.00',12,146,s.on&&!s.valid?'#b9c0cc':'#fff',s.t>=60?54:66,800,'left',216)}
    box(13,170,318,44,'#1f7d3c','#eaf2ea');txt('OVERTAKE',172,201,'#0c4a20',25,700,'center');
    {const q=x.createLinearGradient(14,0,330,0);q.addColorStop(0,'#17a9e8');q.addColorStop(1,'#59dcff');box(13,222,318,44,q,'#eaf4fb');x.fillStyle='rgba(8,70,150,.35)';for(let i=0;i<16;i++)x.fillRect(18+i*7,226,2.5,36);txt('BOOST',172,253,'#f6fdff',25,700,'center')}
    x.fillStyle='#fff';x.fillRect(13,274,318,4);
    const L=s.laps.slice(-5);if(L.length){let b=1e9;for(const l of s.laps)if(l.ok&&l.t<b)b=l.t;L.reverse().forEach((l,i)=>{const Y=288+i*50,top=l.ok&&l.t===b;if(top){x.fillStyle='#1fa3e4';x.fillRect(8,Y,328,46)}box(16,Y+6,46,34,'#f4f6fa');txt(l.n,39,Y+32,'#10182a',26,700,'center');txt(top?'Best':'Lap',76,Y+33,l.ok?'#fff':'#8d96a8',27,600);txt(t2(l.t),328,Y+33,l.ok?'#fff':'#8d96a8',30,700,'right')})}
    x.fillStyle='#fff';x.fillRect(13,572,318,4);tx.needsUpdate=true}}}
