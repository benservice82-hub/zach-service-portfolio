// The concrete at TeamSport Bournemouth: joints, raised strips, broken patches and bare aggregate, put where the films show them.
// Drawn twice, once in colour and once as height, so what you see is what the kart rides over. Plan units, sixteen to nearly a metre.
import * as THREE from 'three';
const lerp=(a,b,t)=>a+(b-a)*t,clamp=(x,a,b)=>x<a?a:x>b?b:x;
// saw cuts and slab joints: [points, how far they have broken up 0..1]
const JOINTS=[[[[915,612],[914,443],[916,274]],.55],[[[858,332],[925,330],[984,331]],.4],[[[857,296],[854,240],[853,196]],.6],[[[808,252],[809,220],[803,160]],.8],[[[902,516],[984,517]],.35],[[[417,432],[418,300],[417,200],[416,120]],.6],[[[360,250],[424,249],[490,252]],.35],[[[358,201],[402,201],[419,200]],.5],
  [[[304,128],[305,222],[306,330],[304,450],[306,620]],1],[[[270,276],[266,350],[262,430]],.7],[[[214,204],[290,204],[352,205]],.6],[[[303,211],[301,163],[288,158],[262,150]],.7],[[[560,60],[700,132],[850,236],[905,268]],.7],[[[660,66],[652,150]],.5],[[[555,360],[550,250],[552,120]],.5],[[[500,430],[600,428]],.4],[[[640,394],[722,394]],.6],[[[700,560],[690,470],[700,340]],.4],[[[800,600],[798,480],[800,360]],.4],[[[930,600],[860,590],[790,600]],.35],[[[150,700],[240,690],[300,700]],.6],[[[225,640],[222,712]],.5]];
// repairs that stand proud: [points, width in metres, colour]
const STRIPS=[[[[342,24],[341,84],[342,123],[344,160]],.52,'#a89d86'],[[[905,222],[800,160],[690,96],[560,56]],.24,'#a7a294'],[[[920,206],[812,144],[704,82],[600,50]],.18,'#a39f92'],[[[640,412],[720,414]],.22,'#9f9a8e']];
// where the paint and the top of the slab have gone: [outline, depth 0..1]
const SCABS=[[[[287,250],[277,247],[263,260],[260,292],[270,286],[283,272]],1],[[[348,137],[354,140],[353,149],[346,147]],1],[[[790,252],[800,254],[803,240],[797,235],[789,241]],.7],[[[898,228],[912,226],[918,236],[910,246],[897,243],[892,235]],.8],[[[941,536],[950,537],[948,545],[940,543]],.8],[[[300,216],[310,219],[309,228],[301,227]],1],[[[298,330],[312,334],[310,352],[300,350]],.7],[[[238,330],[252,326],[256,348],[242,356]],.6],[[[276,392],[290,388],[296,404],[280,412]],.7],[[[748,388],[759,390],[757,397],[747,396]],.5],[[[700,150],[716,148],[722,160],[704,164]],.6],[[[930,420],[946,416],[950,436],[934,440]],.6],[[[884,300],[896,292],[904,306],[890,316]],.7]];
// bare aggregate: the brown band along the inside of the start straight, and the worn lane down to the hairpin
const BARE=[[[632,150],[670,180],[800,260],[866,308],[886,344],[904,316],[896,276],[850,232],[790,196],[700,142],[650,114],[624,128]],[[282,250],[300,246],[302,330],[296,420],[280,440],[270,400],[276,320]]];
export function ground({X,Z,D,T,touch,k,rnd}){
  const W=67,Hh=59,x0=-33,z0=-29,mk=s=>{const c=document.createElement('canvas');c.width=Math.round(W*s);c.height=Math.round(Hh*s);const x=c.getContext('2d',{willReadFrequently:s<14});x.scale(s,s);x.translate(-x0,-z0);x.lineCap='round';x.lineJoin='round';return[c,x]};
  const dense=(P,st)=>{const o=[];for(let i=1;i<P.length;i++){const a=[X(P[i-1][0]),Z(P[i-1][1])],b=[X(P[i][0]),Z(P[i][1])],n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/st));for(let j=0;j<n;j++)o.push([lerp(a[0],b[0],j/n),lerp(a[1],b[1],j/n)]);if(i===P.length-1)o.push(b)}return o};
  // the raggedness is worked out once and used for the paint and for the height
  const J=JOINTS.map(([P,w])=>({w,p:dense(P,.22).map(([a,b])=>[a+(rnd()-.5)*.07*(.4+w),b+(rnd()-.5)*.07*(.4+w)]),chips:[]}));for(const j of J)for(const q of j.p)if(rnd()<.22+.45*j.w)j.chips.push([q[0]+(rnd()-.5)*.10,q[1]+(rnd()-.5)*.10,.025+rnd()**2*.13*j.w+.01,[...Array(7)].map(()=>.45+rnd()*.8),rnd()]);
  const S=STRIPS.map(([P,w,c])=>{const p=dense(P,.18),L=[],R=[];p.forEach((q,i)=>{const a=p[Math.max(0,i-1)],b=p[Math.min(p.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=-(b[1]-a[1])/l,ny=(b[0]-a[0])/l,wl=w*(.42+rnd()*.16),wr=w*(.42+rnd()*.16);L.push([q[0]+nx*wl,q[1]+ny*wl]);R.push([q[0]-nx*wr,q[1]-ny*wr])});return{c,L,R,P:[...L,...R.reverse()]}});
  const ragged=(P,a)=>{const q=dense([...P,P[0]],.12);return q.map(([x,z])=>[x+(rnd()-.5)*a,z+(rnd()-.5)*a])};
  const C=SCABS.map(([P,d])=>({d,P:ragged(P,.17)})),B=BARE.map(P=>ragged(P,.34));
  const path=(x,P,close=true)=>{x.beginPath();P.forEach((q,i)=>i?x.lineTo(...q):x.moveTo(...q));if(close)x.closePath()};
  const chip=(x,[a,b,r,n])=>{x.beginPath();n.forEach((s,i)=>x.lineTo(a+Math.cos(i/n.length*6.283)*r*s*1.5,b+Math.sin(i/n.length*6.283)*r*s));x.fill()};
  const box=P=>P.reduce((b,q)=>[Math.min(b[0],q[0]),Math.min(b[1],q[1]),Math.max(b[2],q[0]),Math.max(b[3],q[1])],[99,99,-99,-99]);
  const speck=(x,P,n,cols,r0,r1,al)=>{const b=box(P);x.save();path(x,P);x.clip();for(let i=0;i<n;i++){x.globalAlpha=al*(.4+rnd()*.6);x.fillStyle=cols[Math.floor(rnd()*cols.length)];const r=r0+rnd()**2*(r1-r0),a=lerp(b[0],b[2],rnd()),c=lerp(b[1],b[3],rnd());x.beginPath();x.ellipse(a,c,r*(1+rnd()),r,rnd()*3,0,7);x.fill()}x.restore();x.globalAlpha=1};
  const q_=touch?.45:1;
  function paint(x){
    for(const P of B){path(x,P);x.globalAlpha=.62;x.fillStyle='#786c62';x.fill();const b=box(P),A=(b[2]-b[0])*(b[3]-b[1]);speck(x,P,Math.round(Math.min(9000,A*48)*q_),['#57504a','#94897c','#6b6058','#aca193','#453f3b','#85776a'],.012,.05,.75);x.globalAlpha=.55;x.strokeStyle='#b5b1a9';x.lineWidth=.05;path(x,P);x.stroke();x.globalAlpha=.6;x.strokeStyle='#4c4744';x.lineWidth=.02;path(x,P);x.stroke()}
    for(const{c,P,L,R}of S){x.globalAlpha=.86;x.fillStyle=c;path(x,P);x.fill();speck(x,P,Math.round(700*q_),['#8a8170','#bdb39c','#6f6759'],.01,.035,.5);x.lineWidth=.026;for(const e of[L,R]){x.globalAlpha=.85;x.strokeStyle='#39342f';path(x,e,false);x.stroke()}x.globalAlpha=.4;x.lineWidth=.02;x.strokeStyle='#d2cab8';path(x,L.map(([a,b])=>[a+.02,b+.025]),false);x.stroke()}
    for(const{p,w,chips}of J){x.globalAlpha=.16+.14*w;x.strokeStyle='#a9a498';x.lineWidth=.13+.10*w;path(x,p,false);x.stroke();x.globalAlpha=.9;x.strokeStyle='#2b2725';x.lineWidth=.016+.016*w;path(x,p,false);x.stroke();for(const c of chips){x.globalAlpha=.85;x.fillStyle=c[4]<.6?'#3a3532':c[4]<.85?'#b3a78e':'#5f5852';chip(x,c)}}
    for(const{P,d}of C){x.globalAlpha=.45;x.strokeStyle='#bab5ab';x.lineWidth=.11;path(x,P);x.stroke();x.globalAlpha=.92;x.fillStyle='#574f49';path(x,P);x.fill();speck(x,P,Math.round(420*q_*(.5+d)),['#3b3531','#8b7f70','#6c6056','#a99d8b','#4a4440'],.012,.06,.9);x.globalAlpha=.85;x.strokeStyle='#26211f';x.lineWidth=.022;path(x,P);x.stroke()}
    // white arrow and guide line in the corner before the grid
    x.globalAlpha=.8;x.strokeStyle='#e2e0da';x.lineWidth=.09;path(x,[[X(930),Z(604)],[X(949),Z(566)]],false);x.stroke();x.fillStyle='#e2e0da';path(x,[[X(945),Z(566)],[X(954),Z(554)],[X(953),Z(570)]]);x.fill();x.globalAlpha=.65;x.lineWidth=.05;path(x,[[X(918),Z(602)],[X(940),Z(552)]],false);x.stroke();
    // the yellow boxes painted across the start straight
    x.globalAlpha=.72;x.strokeStyle='#d3b325';x.lineWidth=.075;for(const P of[[[792,206],[826,226],[838,206],[804,186],[792,206]],[[840,234],[886,262],[904,232],[858,204],[840,234]],[[852,214],[898,242]]]){path(x,P.map(([u,v])=>[X(u),Z(v)]),false);x.stroke()}x.globalAlpha=1}
  // height: 128 is flat, and 127 either way is 30 mm. Green says how much of it is bare stone
  const col=(mm,r=0)=>`rgb(${Math.round(128+clamp(mm/30*127,-127,127))},${Math.round(r*255)},0)`;
  function relief(x,fine){
    x.globalAlpha=1;x.fillStyle=col(0);x.fillRect(x0,z0,W,Hh);
    for(const P of B){path(x,P);x.fillStyle=col(-3.5,.85);x.fill();if(fine){const b=box(P);x.save();path(x,P);x.clip();for(let i=0;i<2600*q_;i++){const r=.02+rnd()*.06;x.fillStyle=col(-6+rnd()*6,.85);x.beginPath();x.ellipse(lerp(b[0],b[2],rnd()),lerp(b[1],b[3],rnd()),r*1.4,r,rnd()*3,0,7);x.fill()}x.restore()}}
    for(const{P}of S){path(x,P);x.fillStyle=col(15,.15);x.fill()}
    for(const{p,w,chips}of J){x.strokeStyle=col(4+5*w,.2);x.lineWidth=.17+.12*w;path(x,p,false);x.stroke();x.strokeStyle=col(-8-9*w,.2);x.lineWidth=Math.max(.05,.05+.04*w);path(x,p,false);x.stroke();x.fillStyle=col(-12,.4);for(const c of chips)if(fine||c[2]>.05)chip(x,c)}
    for(const{P,d}of C){path(x,P);x.strokeStyle=col(4,.3);x.lineWidth=.16;x.stroke();path(x,P);x.fillStyle=col(-8-9*d,1);x.fill();if(fine){const b=box(P);x.save();path(x,P);x.clip();for(let i=0;i<240*q_;i++){const r=.02+rnd()*.08;x.fillStyle=col(-18+rnd()*16,1);x.beginPath();x.ellipse(lerp(b[0],b[2],rnd()),lerp(b[1],b[3],rnd()),r*1.3,r,rnd()*3,0,7);x.fill()}x.restore()}}}
  const res=touch?20:34,[Hc,hx]=mk(res);relief(hx,true);const tex=new THREE.CanvasTexture(Hc);tex.flipY=false;tex.anisotropy=touch?2:8;
  const lo=11,[Lc,lx]=mk(lo);relief(lx,false);const w=Lc.width,h=Lc.height,px=lx.getImageData(0,0,w,h).data;Lc.width=Lc.height=1;
  const at=(x,z,c)=>{const a=clamp((x-x0)*lo-.5,0,w-2),b=clamp((z-z0)*lo-.5,0,h-2),i=Math.floor(a),j=Math.floor(b),f=a-i,g=b-j,o=(j*w+i)*4+c;return(px[o]*(1-f)+px[o+4]*f)*(1-g)+(px[o+w*4]*(1-f)+px[o+w*4+4]*f)*g};
  // the slab is not flat either: long waves everywhere, worst by the grid and down the lane to the hairpin
  const sm=(v,a,b)=>{v=clamp((v-a)/(b-a),0,1);return v*v*(3-2*v)},zone=(u,v)=>{const grid=sm(u,620,680)*(1-sm(v,430,520))*sm(v,40,90),lane=sm(u,205,225)*(1-sm(u,345,365))*sm(v,100,135)*(1-sm(v,440,470));return Math.max(grid*.85,lane)};
  // height in metres under a spot on the road (world x, y), upstairs on the ply or down on the concrete
  const bump=(x,y,ply)=>{const z=-y;if(ply){const i=Math.floor((x+33)/1.22),a=Math.abs(((x+33)/1.22+.5)%1-.5)*1.22,b=Math.abs((((z+27+(i%2)*1.22)/2.44+.5)%1+1)%1-.5)*2.44;return .0055*Math.exp(-(Math.min(a,b)**2)/.0016)+.0025*Math.sin(x*2.1+z*1.3)}
    const u=(x+36)/k,v=(z+25)/k,q=zone(u,v);return(at(x,z,0)-128)/127*.030*(1+.5*q)+(.0022+.0075*q)*(Math.sin(x*2.7+1.7*Math.sin(z*1.1))*.55+Math.sin(z*3.3+1.3*Math.sin(x*1.9))*.6+Math.sin((x+z)*6.1)*.22)};
  return{paint,tex,res,bump,bare:(x,y)=>at(x,-y,1)/255}}

// ---------- the fine surface of a power-floated slab: slow waves left by the float, mottling, grain, pin holes and scratches. It repeats every 1.6 m and tiles without a seam.
// Red and green are the slope each way, blue is how worn the polish is
export function grain(n){let s=77;const R=()=>(s=(s*16807)%2147483647)/2147483647,H=new Float32Array(n*n),K=new Float32Array(n*n),M=n-1;
  const noise=(f,a,O,sx=1,sy=1)=>{const w=f*sx,h=f*sy,g=Float32Array.from({length:w*h},()=>R()*2-1),q=t=>t*t*t*(t*(t*6-15)+10);for(let j=0;j<n;j++){const y=j/n*h,J=Math.floor(y),v=q(y-J),j0=J%h*w,j1=(J+1)%h*w;for(let i=0;i<n;i++){const x=i/n*w,I=Math.floor(x),u=q(x-I),i0=I%w,i1=(I+1)%w;O[j*n+i]+=a*((g[j0+i0]*(1-u)+g[j0+i1]*u)*(1-v)+(g[j1+i0]*(1-u)+g[j1+i1]*u)*v)}}};
  noise(4,.75,H);noise(9,.42,H);noise(23,.13,H);noise(64,.050,H);noise(n/4,.022,H);noise(3,.6,K);noise(8,.5,K);noise(26,.4,K);
  const dab=(x,y,r,d)=>{const m=Math.ceil(r+1);for(let j=-m;j<=m;j++)for(let i=-m;i<=m;i++){const e=1-Math.hypot(i,j)/r;if(e>0)H[(Math.round(y+j)&M)*n+(Math.round(x+i)&M)]-=d*Math.min(1,e*1.6)}};
  for(let i=0;i<n*.55;i++)dab(R()*n,R()*n,1+R()*R()*n/130,.10+R()*.30);
  for(let i=0;i<n/9;i++){let x=R()*n,y=R()*n,a=R()*6.283,b=(R()-.5)*.02,l=n*(.06+R()*.42),d=.03+R()*.08;for(let t=0;t<l;t++){x+=Math.cos(a);y+=Math.sin(a);a+=b;H[(Math.round(y)&M)*n+(Math.round(x)&M)]-=d}}
  const o=new Uint8Array(n*n*4),mm=n/1600,c=v=>v<0?0:v>255?255:v;for(let j=0;j<n;j++)for(let i=0;i<n;i++){const k=(j*n+i)*4,dx=(H[j*n+((i+1)&M)]-H[j*n+((i-1)&M)])*.5*mm,dy=(H[((j+1)&M)*n+i]-H[((j-1)&M)*n+i])*.5*mm;o[k]=c(128+dx*850);o[k+1]=c(128+dy*850);o[k+2]=c(128+K[j*n+i]*120);o[k+3]=255}
  const t=new THREE.DataTexture(o,n,n,THREE.RGBAFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=n>300?8:4;t.needsUpdate=true;return t}
