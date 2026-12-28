// The east side of TeamSport Bournemouth, drawn from Ben's own films and photos: the stairs up to the door, the racing simulators with their colour-changing lights,
// the café, the lit cricket cage and, over the deep dark beam, the big windows of the restaurant upstairs. All shapes and plain lettering are drawn here from numbers.
// Paint kinds added for it: 10 the simulators' lights, 11 a screen showing somebody's race, 12 a window with a busy warm room behind it, 13 netting
export function cafe({X,Z,k,face,box,beam,wall,rnd,touch,night}){
const W=X(1022),z0=Z(84),D=62*k,B=W+D,signs=[],neon=[],dots=[];
const pane=(x,a,b,y0,y1,c,kd=0,uv)=>face([[x,y0,z0+a],[x,y0,z0+b],[x,y1,z0+b],[x,y1,z0+a]],c,kd,uv);   // a flat piece facing the hall, a and b in metres from the north wall
const unit=[[0,0],[1,0],[1,1],[0,1]];
// ---------- floor, ceiling, the back wall, and the big light-blue pillars
const bays=[];for(let v=99;v<668;v+=63)bays.push([(v-84)*k,(Math.min(668,v+63)-84)*k]);const S=36.13,E=(797-84)*k;
for(const[a,b]of bays){face([[W,2.95,z0+a],[W,2.95,z0+b],[B,2.95,z0+b],[B,2.95,z0+a]],'#15161a');face([[W,.02,z0+a],[W,.02,z0+b],[B,.02,z0+b],[B,.02,z0+a]],a<16?'#7b7a78':'#6a5f58');
  box(W+.52,z0+a,0,.74,.74,0,2.95,'#6697cd');wall([W,z0+a],[W,z0+b],2.95,6.5,'#dedcd6',0,a)}
wall([W,z0],[W,z0+.93],2.95,6.5,'#dedcd6',0,0);wall([W,z0],[W,z0+.93],0,2.95,'#d9d7d0',0,0);
{// the way out by the LEGEND wall: an open door with the light on behind it
 const a=42.78,b=a+.96,h=2.08,x1=W+1.9,w0=a-.30,w1=b+.12,wh='#f2efe6';wall([W,z0+S],[W,z0+a],0,6.5,'#e4e2dc',0,0);wall([W,z0+b],[W,z0+E],0,6.5,'#e4e2dc',0,b);pane(W,a,b,h,6.5,'#e4e2dc');
 for(const m of[w0,w1])face([[W+.02,0,z0+m],[x1,0,z0+m],[x1,2.5,z0+m],[W+.02,2.5,z0+m]],wh);pane(x1,w0,w1,0,2.5,'#f4e3c4',6);face([[W,.01,z0+w0],[W,.01,z0+w1],[x1,.01,z0+w1],[x1,.01,z0+w0]],'#8d8a84');face([[W,2.5,z0+w0],[W,2.5,z0+w1],[x1,2.5,z0+w1],[x1,2.5,z0+w0]],wh);
 for(const m of[a,b])box(W-.01,z0+m,0,.14,.07,0,h+.05,'#c3c7cb');box(W-.01,z0+(a+b)/2,0,.14,b-a+.07,h,h+.07,'#c3c7cb');box(W+.50,z0+a+.05,0,.92,.045,.01,h-.02,'#26406e');box(W+.82,z0+a+.09,0,.03,.03,.98,1.12,'#d9dce0')}wall([W,z0+S],[B,z0+S],0,2.95,'#c9c6be');wall([W,z0+.93],[B,z0+.93],0,2.95,'#24262c');
// the beam over it all: deep, dark grey, with a stiffener every so often
box(W-.13,z0+E/2+.4,0,.30,E-.8,2.62,3.40,'#3b3f47');box(W-.16,z0+E/2+.4,0,.42,E-.8,2.58,2.66,'#2b2e35');box(W-.16,z0+E/2+.4,0,.42,E-.8,3.36,3.44,'#2b2e35');for(let a=1.2;a<E;a+=1.95)box(W-.30,z0+a,0,.09,.13,2.64,3.38,'#30343b');
// ---------- rails along the front, from the foot of the stairs on
for(const[a,b]of bays){if(a<4)continue;for(const h of[.62,1.08])beam([W-.43,h,z0+a],[W-.43,h,z0+b],.045,.045,'#a9adb0');for(let j=0;j<3;j++)box(W-.43,z0+a+j*1.3,0,.045,.045,0,1.08,'#9a9ea2')}
// ---------- the stairs: up towards the wall, round on a landing, then back up to the door
{const w=1.12,x1=W-w/2-.04,x0=x1-w-.06,ly=1.62,top=3.0,La=1.2,n1=9,n2=8,r1=.27,r2=.26,wood='#cbb78f',side='#c6b088',st=(x,i,n,za,dir,y0,rise)=>{const y=y0+(i+1)*rise,z=z0+za+dir*(i+.5)*(dir>0?r2:r1);box(x,z,0,w,(dir>0?r2:r1)+.03,y-.05,y,wood);box(x,z+(dir>0?-1:1)*(dir>0?r2:r1)/2,0,w,.02,y-rise,y-.05,'#7a5c38')};
 for(let i=0;i<n1;i++)st(x0,i,n1,La+n1*r1,-1,0,ly/(n1+1));for(let i=0;i<n2;i++)st(x1,i,n2,La,1,ly,(top-ly)/(n2+1));
 box((x0+x1)/2,z0+La/2,0,2*w+.10,La,ly-.12,ly,wood);const T0=La+n2*r2,T1=T0+1.25;box(x1,z0+(T0+T1)/2,0,w,T1-T0,top-.12,top,wood);
 // boxed-in sides
 const tri=(x,za,zb,ya,yb,c,up=.88)=>face([[x,Math.max(0,ya-.34),z0+za],[x,Math.max(0,yb-.34),z0+zb],[x,yb+up,z0+zb],[x,ya+up,z0+za]],c,16);tri(x0-w/2-.02,La+n1*r1,La,.10,ly,side);tri(x0+w/2+.02,La+n1*r1,La,.10,ly,side,.02);tri(x1-w/2-.02,La,T0,ly,top,side);face([[x0-w/2-.02,ly-.5,z0+.02],[x0-w/2-.02,ly-.5,z0+La],[x0-w/2-.02,ly+.88,z0+La],[x0-w/2-.02,ly+.88,z0+.02]],side,16);pane(x1-w/2-.02,T0,T1,top-.30,top+.88,side,16);
 for(const[x,z,y]of[[x0-w/2,.12,ly],[x0-w/2,La,ly],[x1-w/2,T1-.05,top],[x1-w/2,T0,top]])box(x,z0+z,0,.12,.12,0,y,'#3a3e47');
 // handrails
 const rl='#2a2d33',R=(x,za,ya,zb,yb)=>{for(const h of[.5,.95])beam([x,ya+h,z0+za],[x,yb+h,z0+zb],.045,.045,rl);const n=Math.max(1,Math.round(Math.abs(zb-za)/.75));for(let i=0;i<=n;i++){const t=i/n,y=ya+(yb-ya)*t;beam([x,y,z0+za+(zb-za)*t],[x,y+.95,z0+za+(zb-za)*t],.035,.035,rl)}};
 R(x0-w/2,La+n1*r1,.1,La,ly);R(x0-w/2,La,ly,.06,ly);R(x1-w/2,La,ly,T0,top);R(x1-w/2,T0,top,T1,top);
 for(const h of[.5,.95])beam([x1-w/2,top+h,z0+T1],[W,top+h,z0+T1],.045,.045,rl);
 // the door at the top, with light behind its glass and an exit sign over it
 const d0=T0+.16,d1=d0+.92;pane(W-.03,d0-.09,d1+.09,top,top+2.17,'#c9ccd0');pane(W-.05,d0,d1,top+.01,top+2.08,'#26406e');pane(W-.06,d0+.24,d1-.24,top+1.05,top+1.85,'#ffc777',6);box(W-.08,z0+d1-.10,0,.05,.05,top+.98,top+1.10,'#d9dce0');box(W-.06,z0+(d0+d1)/2,0,.05,.46,top+2.24,top+2.42,'#3fe08a',6)}
// ---------- upstairs: the restaurant. Big windows, warm inside and busy
for(const c of[215,283,350,607,680,752]){const a=(c-84)*k-1.28,b=a+2.56,y0=4.10,y1=5.72;pane(W-.035,a-.10,b+.10,y0-.10,y1+.10,'#2a2d34');pane(W-.05,a,b,y0,y1,'#ffb24d',12,[[0,0],[2.56,0],[2.56,1.62],[0,1.62]]);box(W-.06,z0+(a+b)/2,0,.12,b-a+.24,y0-.16,y0-.09,'#d5d3cc');for(const t of[.5])box(W-.06,z0+a+(b-a)*t,0,.05,.06,y0,y1,'#22252b')}
// ---------- the racing simulators: four pods facing the wall, a big screen over them, and tall lights between that change colour
{const a=5.3,b=15.6;pane(B-.03,a-.4,b+.5,0,2.95,'#111218');const n=5;for(let i=0;i<n;i++){const c=a+.35+i*(b-a-.7)/(n-1);pane(B-.06,c-.42,c+.42,.12,2.62,'#fff',10,unit);neon.push([B-.14,c-.42],[B-.14,c+.42]);for(const s of[-.42,.42])box(B-.13,z0+c+s,0,.05,.05,.12,2.62,'#fff',10);
   if(i<n-1){const m=c+(b-a-.7)/(n-1)/2;for(let y=.5;y<2.5;y+=.17)box(B-.07,z0+m,0,.03,1.15,y,y+.10,'#26272e')}box(B-.55,z0+c,0,.13,.13,2.86,2.94,'#fff',10)}
 pane(B-.20,9.25,11.65,1.62,2.86,'#0a0a0d');pane(B-.215,9.32,11.58,1.68,2.80,'#4d9fff',11,unit);
 for(let i=0;i<4;i++){const c=a+1.6+i*2.38,x=B-1.55;pane(B-.60,c-.62,c+.62,.92,1.46,'#0b0b0e');pane(B-.615,c-.58,c+.58,.96,1.42,['#1a9fff','#62b0ff','#8abfff','#b2ccff'][i],11,unit);for(const s of[-.45,.45])beam([B-.5,1.0,z0+c+s],[B-.75,0,z0+c+s*1.3],.05,.05,'#191a1f');
   box(x+.25,z0+c,0,1.45,.62,.12,.30,'#1f55c8',0,{top:'#2a6bea'});box(x+.95,z0+c,0,.35,.40,.30,.62,'#14151a');box(x-.18,z0+c,0,.52,.50,.28,.42,'#101116');box(x-.44,z0+c,0,.13,.50,.35,1.18,'#0f1015');box(x-.52,z0+c,0,.02,.30,.86,.98,'#e9edf2');
   if(i!==1){const cl=['#30364a','','#5a2430','#22402f'][i];box(x-.26,z0+c,0,.26,.40,.45,.98,cl);box(x-.24,z0+c,0,.20,.19,1.02,1.27,['#2a1c14','','#17110e','#3a2817'][i]);for(const s of[-.17,.17])beam([x-.2,.88,z0+c+s],[x+.35,.84,z0+c+s*.7],.09,.09,cl)}}
 // yellow arrows on the floor
 for(const o of[0,1.1]){const z=z0+10.4,x=W+.55+o*.9;for(const s of[-1,1])face([[x,.03,z],[x+1.15,.03,z+s*2.1],[x+1.50,.03,z+s*2.1],[x+.35,.03,z]],'#e8b21a')}}
// ---------- people, seen from here as shapes: grown-ups standing about or sitting down
const man=(x,m,h,c,l='#1b1d24',hair='#241a14')=>{box(x,z0+m,0,.24,.34,0,h*.47,l);box(x,z0+m,0,.26,.44,h*.47,h*.83,c);box(x,z0+m,0,.20,.18,h*.86,h,hair);for(const s of[-.26,.26])box(x,z0+m+s,0,.11,.11,h*.45,h*.80,c)},sit=(x,m,c,hair='#2b1d15')=>{box(x,z0+m,0,.34,.40,.42,.62,'#20222a');box(x+.08,z0+m,0,.24,.42,.60,1.08,c);box(x+.06,z0+m,0,.19,.18,1.12,1.34,hair)};
// ---------- the café: a long bar with bottles lit from behind, lamps on wires, tables
{const a=16.7,b=22.3;pane(B-.03,a,b,0,2.95,'#3a2418');box(B-.62,z0+(a+b)/2,0,.62,b-a-.8,0,1.08,'#26303c',0,{top:'#c98a4a'});for(const y of[1.45,1.95,2.40]){box(B-.16,z0+(a+b)/2,0,.26,b-a-1.0,y-.04,y,'#5b3a22');pane(B-.05,a+.5,b-.5,y,y+.34,'#ffb35a',6);for(let i=0;i<(touch?14:26);i++)box(B-.16,z0+a+.6+i*(b-a-1.2)/(touch?13:25),0,.07,.07,y,y+.20+.10*rnd(),['#3f6b3a','#7a2f1c','#c9a04a','#2c4a6b','#d9d2c0'][i%5])}
 for(let i=0;i<5;i++){const c=a+.6+i*1.1;beam([W+1.5,2.95,z0+c],[W+1.5,2.32,z0+c],.015,.015,'#15161a');box(W+1.5,z0+c,0,.22,.22,2.14,2.32,'#ffd08a',6);dots.push([W+1.5,2.2,z0+c,.09,'#ffbe70',1.1])}
 for(const c of[17.6,19.6,21.4]){box(W+1.35,z0+c,0,.78,.78,0,.74,'#3a2c26',0,{top:'#c77b3d'});sit(W+1.95,c-.1,['#7a2f35','#32506b','#c9b89a'][Math.floor(c)%3]);sit(W+.75,c+.15,['#2d3a2f','#8a5a2a','#3a3550'][Math.floor(c)%3])}man(B-.28,18.6,1.72,'#15171c');man(W+2.6,20.6,1.78,'#8c8f99')}
// ---------- the cricket cage: orange steel, netting, green mats, warm lights along the top and strings of little bulbs
{const a=22.6,b=34.55,x=W+.98,O='#f0541c',H=2.72;pane(B-.03,a,b,0,2.95,'#a8662a');for(let i=0;i<(touch?8:16);i++){const c=a+.4+i*(b-a-.8)/(touch?7:15);pane(B-.05,c-.12,c+.12,.05,2.6,i%2?'#b9762c':'#8f5a24')}
 face([[x,.03,z0+a],[x,.03,z0+b],[B,.03,z0+b],[B,.03,z0+a]],'#3f7a34');for(const y of[2.80])for(const q of[x+.35,B-.5])box(q,z0+(a+b)/2,0,.10,b-a-.4,y,y+.07,'#ff5a1e',6);pane(B-.06,a+.2,b-.2,2.40,2.74,'#ff7a2a',6);
 pane(x,a,b,.05,H,'#8f8a35',13);for(const h of[.06,1.02,H])beam([x,h,z0+a],[x,h,z0+b],.085,.085,O);for(let c=a;c<=b+.01;c+=(b-a)/8){beam([x,0,z0+c],[x,H,z0+c],.085,.085,O);beam([x,H,z0+c],[B,H,z0+c],.07,.07,O)}
 // the batting end: a printed board with the name on it, and a tall blue and cream one
 pane(x+.42,30.9,34.1,.10,2.05,'#b9a78f');pane(x+.41,31.2,33.0,1.05,1.85,'#94826d');signs.push([[x+.36,z0+31.0],[x+.36,z0+34.0],.18,1.05,1024,300,(c,w,h)=>{c.fillStyle='#fff';c.textBaseline='alphabetic';c.font='900 190px "Archivo Black",Archivo,Arial,sans-serif';c.fillText('CRICKET',30,220,960);c.strokeStyle='#fff';c.lineWidth=16;c.beginPath();c.arc(170,150,130,2.6,4.9);c.stroke()}]);
 pane(x+.42,28.9,29.9,.10,2.05,'#e9dcc2');for(const[y,c]of[[1.62,'#2f6fae'],[1.10,'#d9542a'],[.58,'#2f6fae']]){const n=14,r=.24,P=i=>[x+.41,y+Math.sin(i/n*6.2832)*r,z0+29.4+Math.cos(i/n*6.2832)*r];for(let i=0;i<n;i++)face([P(i),P(i+1),[x+.41,y,z0+29.4]],c)}
 for(const[c,w]of[[24.6,1.25],[27.2,1.25]]){pane(x-.06,c-w/2,c+w/2,1.98,2.68,'#0a0a0d');pane(x-.075,c-w/2+.04,c+w/2-.04,2.02,2.64,c<25?'#77b5ff':'#a4c6ff',11,unit)}
 const bulb=(y,m,i)=>{const c=['#fff1d8','#ff7a5a','#fff1d8','#ff9ac0'][i%4];box(x-.05,z0+m,0,.035,.035,y,y+.035,c,6);if(i%(touch?3:1)===0)dots.push([x-.06,y,z0+m,.022,c,1.6])};let i=0;for(const[m0,m1]of[[30.85,34.2],[28.8,30.0]]){for(let m=m0;m<=m1;m+=.22)bulb(2.12,m,i++);for(let y=.2;y<2.1;y+=.22){bulb(y,m0,i++);bulb(y,m1,i++)}}for(let m=a+.2;m<b;m+=.45)bulb(H+.07,m,i++);
 man(x+1.6,29.2,1.80,'#1f2a3c');man(x+2.1,26.0,1.76,'#d9d4c6','#2c3646');beam([x+1.5,.85,z0+29.5],[x+1.2,.12,z0+29.8],.05,.10,'#d8b06a');
 // a planter in front, big leaves
 box(W+.42,z0+26.0,0,.55,1.7,0,.80,'#5b3a26');for(let j=0;j<(touch?10:22);j++){const m=25.3+rnd()*1.4,q=W+.25+rnd()*.35,t=rnd()*6.3,l=.35+rnd()*.35;face([[q,.8,z0+m],[q+Math.cos(t)*l*.5,1.0+rnd()*.35,z0+m+Math.sin(t)*l*.5-.12],[q+Math.cos(t)*l,1.05+rnd()*.35,z0+m+Math.sin(t)*l],[q+Math.cos(t)*l*.5,.95+rnd()*.3,z0+m+Math.sin(t)*l*.5+.12]],['#2f6b34','#3d8240','#245428'][j%3])}}
// ---------- planters along the rail, all leaves
for(let p=0;p<(touch?5:8);p++){const m0=12.2+p*(touch?2.2:1.38);box(W+.30,z0+m0,0,.36,1.15,0,.62,'#23262b');for(let j=0;j<(touch?12:30);j++){const m=m0-.6+rnd()*1.2,q=W+.12+rnd()*.36,t=rnd()*6.3,l=.22+rnd()*.30,y=.62+rnd()*.32;face([[q,y,z0+m],[q+Math.cos(t)*l*.5,y+.12+rnd()*.16,z0+m+Math.sin(t)*l*.5-.07],[q+Math.cos(t)*l,y+.10+rnd()*.22,z0+m+Math.sin(t)*l],[q+Math.cos(t)*l*.5,y+.05+rnd()*.14,z0+m+Math.sin(t)*l*.5+.08]],['#3a7a38','#4f9646','#2c5f2c','#67a552'][j%4])}}
// ---------- the violet corner: a wall of leaves with a neon outline of a bat and ball, and the glowing end wall
{const x=W+.75;pane(x,34.6,35.5,0,2.75,'#1d3a24');const V='#7a4dff',L=(y0,m0,y1,m1)=>beam([x-.06,y0,z0+m0],[x-.06,y1,z0+m1],.03,.03,V,6);L(1.05,34.75,1.95,35.12);L(1.0,34.88,1.90,35.25);L(1.05,34.75,1.0,34.88);L(1.95,35.12,2.18,35.24);L(1.90,35.25,2.18,35.24);const n=12;for(let i=0;i<n;i++){const f=j=>[1.18+Math.sin(j/n*6.2832)*.10,35.27+Math.cos(j/n*6.2832)*.10],p=f(i),q=f(i+1);L(p[0],p[1],q[0],q[1])}}
for(let i=0;i<(touch?26:46);i++){const m=1.6+i*(touch?1.24:.705),y=2.50;if(m<35)box(W-.02,z0+m,0,.05,.05,y,y+.04,'#fff2c8',6)}
return{signs,neon:neon.map(([x,m])=>({x,z:z0+m,a:.12,b:2.62})),dots}}
