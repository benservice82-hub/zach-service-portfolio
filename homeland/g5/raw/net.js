// Other drivers, live: up to four on a track, browser to browser (WebRTC, signalled by PeerJS's public server). No list and no database:
// each track has four fixed ids, a driver takes the lowest free one and calls the other three. Only a nickname and the kart's state are sent.
// Every fault is swallowed: with no network or a full track the game simply plays alone, and tries again later.
import {cleanName,badName} from '../js/board.js';
export const COLOURS=['green','blue','pink','red','yellow','orange','white','purple'];   // the hire suit each slot wears
export const VER=1,SLOTS=4,DELAY=120;   // VER: protocol; also in the ids, so old and new builds never meet
const AHEAD=250,FADE=2000,DROP=6000,LEN=35,HELLO=1,BYE=2,RACE=3,PING=4,PONG=5,STATE=0,TAU=Math.PI*2,HZ=15;
const clamp=(x,a,b)=>x<a?a:x>b?b:x,soon=ms=>ms*(.8+Math.random()*.4);

// ---------- the packet, 35 bytes, little endian ----------
export function pack(seq,t,s){const b=new ArrayBuffer(LEN),d=new DataView(b),n=x=>Number.isFinite(+x)?+x:0,i16=(o,x)=>d.setInt16(o,clamp(Math.round(n(x)*100),-32767,32767),true);
  d.setUint8(0,VER);d.setUint8(1,STATE);d.setUint16(2,seq&65535,true);d.setUint32(4,Math.floor(t)>>>0,true);d.setFloat32(8,n(s.x),true);d.setFloat32(12,n(s.y),true);i16(16,s.z);
  d.setUint16(18,Math.round((((n(s.yaw)%TAU)+TAU)%TAU)/TAU*65536)&65535,true);i16(20,s.vx);i16(22,s.vy);d.setInt8(24,Math.round(clamp(n(s.steer),-1,1)*127));
  d.setUint16(25,clamp(Math.round(n(s.hint)*8),0,65535),true);d.setUint16(27,clamp(Math.round(n(s.lapT)*100),0,65535),true);d.setUint8(29,s.lapOn?1:0);d.setUint8(30,clamp(Math.round(n(s.lap)),0,255));d.setUint32(31,clamp(Math.round(n(s.best)*1000),0,3600000),true);return b}
// null for anything that is not a sane state
export function unpack(b){if(!(b instanceof ArrayBuffer)||b.byteLength!==LEN)return null;const d=new DataView(b);if(d.getUint8(0)!==VER||d.getUint8(1)!==STATE)return null;
  const s={seq:d.getUint16(2,true),t:d.getUint32(4,true),x:d.getFloat32(8,true),y:d.getFloat32(12,true),z:d.getInt16(16,true)/100,yaw:d.getUint16(18,true)/65536*TAU,vx:d.getInt16(20,true)/100,vy:d.getInt16(22,true)/100,steer:d.getInt8(24)/127,
    hint:d.getUint16(25,true)/8,lapT:d.getUint16(27,true)/100,lapOn:!!(d.getUint8(29)&1),lap:d.getUint8(30),best:d.getUint32(31,true)/1000||null};
  if(!Number.isFinite(s.x)||!Number.isFinite(s.y)||Math.abs(s.x)>2000||Math.abs(s.y)>2000||Math.abs(s.z)>60||Math.hypot(s.vx,s.vy)>40||d.getUint8(29)>1||(s.best||0)>3600)return null;return s}
const control=(type,text='')=>{const t=new TextEncoder().encode(text).slice(0,type===RACE?1400:64),u=new Uint8Array(2+t.length);u[0]=VER;u[1]=type;u.set(t,2);return u.buffer};
export const showName=(n,slot)=>{const c=cleanName(String(n||''));return c&&!badName(c)?c:'Driver '+(slot+1)};

// tests only, and only with a local server: ?mpt=N makes every patience N times longer, for a machine where one frame takes seconds
const patience=()=>server().host?clamp(+new URLSearchParams(location.search).get('mpt')||1,1,60):1;
// ---------- the library, fetched the first time it is wanted ----------
let lib=null;
const loadPeer=()=>window.Peer?Promise.resolve(window.Peer):lib??=new Promise((ok,no)=>{const s=document.createElement('script');s.src=new URL('../lib/peerjs.min.js',import.meta.url).href;s.onload=()=>window.Peer?ok(window.Peer):no(Error('peer'));s.onerror=()=>{lib=null;s.remove();no(Error('peer'))};document.head.append(s)});
// for tests: ?mp=host:port points at a local signalling server. Only ever honoured when the page itself is served from this machine
function server(){if(!/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname))return{};const m=/^([\w.-]+):(\d{2,5})$/.exec(new URLSearchParams(location.search).get('mp')||'');
  return m?{host:m[1],port:+m[2],path:'/',secure:false,config:{iceServers:[]}}:{}}

export async function joinTrack({track,nick='',getState,prefix='kartel-homeland-',slots:SLOTS=4,hz:HZ=15,race=false}){
  if(!/^[a-z]{2,8}$/.test(track))throw Error('track');
  // an automated test on this machine that names no local server of its own stays alone: it must not reach the public one
  if(navigator.webdriver&&/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)&&!server().host)return{others:()=>[],on(){},setNick(){},count:0,slot:-1,leave(){}};
  const P=patience(),fadeAt=FADE*P,dropAt=DROP*P,id=i=>`${prefix}${VER}-${track}-${i}`,links=new Array(SLOTS).fill(null),again=new Array(SLOTS).fill(0),tries=new Array(SLOTS).fill(0),heard={join:[],leave:[],word:[],here:[]};
  let peer=null,slot=-1,asleep=false,gone=false,busy=false,gen=0,next=0,fails=0,seq=0,sent=0,timer=0,hideT=0,reT=0;
  const emit=(k,x)=>{for(const f of heard[k])try{f(x)}catch(e){}},now=()=>performance.now();

  // ----- take the lowest free slot -----
  async function claim(){if(busy||peer||asleep||gone)return;busy=true;const g=gen;
    try{const Peer=await loadPeer();for(let i=0;i<SLOTS&&g===gen;i++){const r=await take(Peer,i);if(g!==gen){r.peer?.destroy();break}if(r.peer){peer=r.peer;slot=i;fails=0;again.fill(0);tries.fill(0);run(peer);break}if(r.why!=='unavailable-id')break}}catch(e){}
    if(g===gen){busy=false;if(!peer)next=now()+soon(Math.min(120000,10000*2**fails++))}}
  const take=(Peer,i)=>new Promise(done=>{let p,t=0;const end=r=>{if(!t)return;clearTimeout(t);t=0;if(!r.peer)try{p?.destroy()}catch(e){}done(r)};
    try{p=new Peer(id(i),{debug:0,...server()});t=setTimeout(()=>end({why:'timeout'}),9000*P);p.on('open',()=>end({peer:p}));p.on('error',e=>end({why:e?.type}))}catch(e){done({why:'error'})}});
  function run(p){
    p.on('connection',c=>{if(p!==peer)return;let j=-1;for(let i=0;i<SLOTS;i++)if(c.peer===id(i))j=i;if(j<0||j===slot){try{c.close()}catch(e){}return}
      const L=links[j];
      // both called at once: the call from the lower slot stands. A link that is talking is never replaced
      if(L&&(L.open?now()-L.last<fadeAt:L.mine&&slot<j)){try{c.close()}catch(e){}return}
      if(L)drop(j);link(j,c,false)});
    p.on('error',e=>{if(e?.type==='peer-unavailable'){const m=String(e.message);for(let j=0;j<SLOTS;j++)if(links[j]&&!links[j].open&&links[j].mine&&m.endsWith(id(j)))drop(j)}});
    p.on('disconnected',()=>{if(p!==peer)return;clearTimeout(reT);reT=setTimeout(()=>{if(p===peer&&!p.destroyed&&p.disconnected)try{p.reconnect()}catch(e){}},soon(5000))});
    p.on('close',()=>{if(p!==peer)return;peer=null;slot=-1;for(let j=0;j<SLOTS;j++)drop(j);next=now()+soon(5000)});
  }
  // ----- one other driver -----
  function link(j,conn,mine){const L=links[j]={j,conn,mine,open:false,born:now(),last:now(),ch:null,buf:[],off:null,offAt:0,name:'',tokens:40,filled:now(),bad:0,joined:false,hello:0};
    conn.on('open',()=>{if(links[j]!==L)return;
      // PeerJS's own channel is reliable: it carries the name and the goodbye. The kart goes on a second one that never waits for a lost packet
      try{const ch=L.ch=conn.peerConnection.createDataChannel('kart',{negotiated:true,id:101,ordered:false,maxRetransmits:0});ch.binaryType='arraybuffer';ch.onmessage=e=>{if(links[j]===L)state(L,e.data)}}catch(e){drop(j);return}
      L.open=true;L.last=now();tries[j]=0;say(L,control(HELLO,nick))});
    conn.on('data',d=>{if(links[j]===L)word(L,d)});conn.on('close',()=>{if(links[j]===L)drop(j)});conn.on('error',()=>{if(links[j]===L)drop(j)})}
  function dial(j){try{const c=peer.connect(id(j),{reliable:true,serialization:'raw'});if(c)link(j,c,true)}catch(e){}}
  function drop(j,wait){const L=links[j];if(!L)return;links[j]=null;try{L.ch?.close()}catch(e){}try{L.conn.close()}catch(e){}
    again[j]=now()+soon(wait??Math.min(30000,5000*2**Math.max(0,tries[j]++-1)));if(L.joined)emit('leave',{id:id(j),slot:j,colour:COLOURS[j],nick:showName(L.name,j)})}
  const say=(L,b)=>{try{if(L.conn.open)L.conn.send(b)}catch(e){}};
  // ----- what comes in is not trusted: size, rate, shape and range are all checked -----
  function allow(L){const t=now();L.tokens=Math.min(race?200:60*P,L.tokens+(t-L.filled)*(race?.16:.045));L.bad=Math.max(0,L.bad-(t-L.filled)*.02);L.filled=t;if(L.tokens<1)return false;L.tokens--;return true}
  const bad=L=>{if(++L.bad>150*P)drop(L.j,60000)};
  function word(L,d){if(!allow(L))return bad(L);if(!(d instanceof ArrayBuffer)||d.byteLength<2||d.byteLength>(race?1500:66))return bad(L);const u=new Uint8Array(d);if(u[0]!==VER)return bad(L);
    if(u[1]===HELLO){const n=new TextDecoder().decode(u.subarray(2));if(race)L.alive=now();if(n!==L.name){L.name=n;L.shown=showName(n,L.j);emit('here',{slot:L.j,nick:L.shown})}}else if(u[1]===BYE)drop(L.j,8000);
    else if(race&&u[1]===PING)say(L,control(PONG,new TextDecoder().decode(u.subarray(2))));else if(race&&u[1]===PONG){const r=now()-+new TextDecoder().decode(u.subarray(2));if(r>=0&&r<3000)L.lat=L.lat==null?r/2:Math.min(r/2,L.lat+.5)}
    else if(race&&u[1]===RACE){let m=null;try{m=JSON.parse(new TextDecoder().decode(u.subarray(2)))}catch(e){}if(m&&typeof m==='object')emit('word',{slot:L.j,m});else bad(L)}else bad(L)}
  function state(L,d){if(!allow(L))return bad(L);const s=unpack(d);if(!s)return bad(L);
    const t=now(),B=L.buf,p=B[B.length-1];
    if(p){const n=(s.seq-p.seq)&65535,dt=(s.t-p.t)/1000;if(!n||n>32767)return;   // late or twice
      if(dt<=0||dt>5||Math.hypot(s.x-p.x,s.y-p.y)>3+45*dt)B.length=0}   // back on track, a new start: jump, do not slide across
    // their clock against ours: the quickest packet lately is the nearest to the truth. It eases upward, so a slow drift is followed
    const o=t-s.t;L.off=L.off==null||Math.abs(o-L.off)>1500?o:Math.min(o,L.off+(t-L.offAt)*.003);L.offAt=t;L.last=t;
    B.push(s);if(B.length>24)B.shift();if(!L.joined){L.joined=true;L.shown??=showName(L.name,L.j);emit('join',{id:id(L.j),slot:L.j,colour:COLOURS[L.j],nick:L.shown})}}
  // ----- fifteen times a second -----
  function tick(){if(gone||asleep)return;const t=now();
    if(!peer){if(t>=next)claim();return}
    for(let j=0;j<SLOTS;j++){const L=links[j];if(j===slot)continue;
      if(!L){if(!peer.disconnected&&t>=again[j]){again[j]=t+10000;dial(j)}continue}
      if(!L.open){if(t-L.born>10000*P)drop(j)}else if(t-Math.max(L.last,L.alive||0)>dropAt)drop(j,3000);else if(t-L.hello>(race?1000:3000)){L.hello=t;say(L,control(HELLO,nick));if(race)say(L,control(PING,String(t)))}}
    if(t-sent<1000/HZ-8)return;const open=links.filter(L=>L?.open&&L.ch?.readyState==='open');if(!open.length)return;
    let s=null;try{s=getState?.()}catch(e){}if(!s)return;sent=t;const b=pack(++seq,s.at??t,s);
    for(const L of open)if(L.ch.bufferedAmount<2000)try{L.ch.send(b)}catch(e){}}

  // ----- leaving, sleeping, waking -----
  function quit(){gen++;busy=false;clearTimeout(reT);const p=peer,old=[];peer=null;slot=-1;
    for(let j=0;j<SLOTS;j++){const L=links[j];if(!L)continue;say(L,control(BYE));links[j]=null;old.push(L);if(L.joined)emit('leave',{id:id(j),slot:j,colour:COLOURS[j],nick:L.shown})}
    again.fill(0);tries.fill(0);
    // the slot is freed at once; the calls are hung up a moment later, so that the goodbye gets out
    try{p?.disconnect()}catch(e){}
    setTimeout(()=>{for(const L of old){try{L.ch?.close()}catch(e){}try{L.conn.close()}catch(e){}}try{p?.destroy()}catch(e){}},150)}
  const sleep=()=>{if(asleep||gone)return;asleep=true;quit()},wake=()=>{if(!asleep||gone)return;asleep=false;next=now()+300;fails=0};
  const onHide=()=>sleep(),onShow=()=>{if(!document.hidden)wake()},onVis=()=>{clearTimeout(hideT);if(document.hidden)hideT=setTimeout(()=>sleep(),60000);else wake()};
  addEventListener('pagehide',onHide);addEventListener('pageshow',onShow);document.addEventListener('visibilitychange',onVis);

  // ----- where everyone is, a little in the past so that there is nearly always a packet either side -----
  const spin=(a,b,k)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*k,mix=(a,b,k)=>a+(b-a)*k;
  // in a race: where he is at this very moment, carried on from his last word along the curve he was driving, and eased so that nothing jumps
  function nowAt(L,at){const B=L.buf,a=B[B.length-1],p=B[B.length-2];if(!a)return null;const e=clamp(at-L.off+(L.lat||0)-a.t,0,AHEAD)/1000,dt=p?(a.t-p.t)/1000:0,w=dt>.004&&dt<.4?clamp(Math.atan2(Math.sin(a.yaw-p.yaw),Math.cos(a.yaw-p.yaw))/dt,-4,4):0,h=a.yaw+w*e*.5,c=Math.cos(h),n=Math.sin(h);
    const x=a.x+(c*a.vx-n*a.vy)*e,y=a.y+(n*a.vx+c*a.vy)*e,yaw=a.yaw+w*e,q=L.sm,d=q?(at-q.at)/1000:9;let S;
    if(!q||d>.3||Math.hypot(x-q.x,y-q.y)>2.5)S={x,y,yaw,z:a.z};else{const k=1-Math.exp(-d*16),c2=Math.cos(q.yaw),n2=Math.sin(q.yaw),X=q.x+(c2*a.vx-n2*a.vy)*d,Y=q.y+(n2*a.vx+c2*a.vy)*d;S={x:X+(x-X)*k,y:Y+(y-Y)*k,yaw:spin(q.yaw+w*d,yaw,k),z:q.z+(a.z-q.z)*k}}
    L.sm={...S,at};const quiet=at-L.last;return{id:id(L.j),slot:L.j,colour:COLOURS[L.j],nick:L.shown,...S,vx:a.vx,vy:a.vy,steer:a.steer,hint:a.hint,lapT:a.lapOn?a.lapT+e:a.lapT,lapOn:a.lapOn,lap:a.lap,best:a.best,seen:Math.max(0,quiet),fade:clamp(1-(quiet-fadeAt)/600,0,1)}}
  function others(at=now()){const out=[];
    for(const L of links){if(!L?.joined)continue;if(race){const s=nowAt(L,at);if(s)out.push(s);continue}const B=L.buf,r=at-L.off-DELAY;let s,i=B.length-1;while(i>0&&B[i].t>r)i--;const a=B[i],b=B[i+1];
      if(b&&r>a.t){const k=(r-a.t)/(b.t-a.t);s={...b,x:mix(a.x,b.x,k),y:mix(a.y,b.y,k),z:mix(a.z,b.z,k),yaw:spin(a.yaw,b.yaw,k),vx:mix(a.vx,b.vx,k),vy:mix(a.vy,b.vy,k),steer:mix(a.steer,b.steer,k),lapT:b.lapT>=a.lapT?mix(a.lapT,b.lapT,k):b.lapT}}
      else if(r>a.t){const e=Math.min(r-a.t,AHEAD)/1000,c=Math.cos(a.yaw),n=Math.sin(a.yaw);s={...a,x:a.x+(c*a.vx-n*a.vy)*e,y:a.y+(n*a.vx+c*a.vy)*e,lapT:a.lapOn?a.lapT+e:a.lapT}}
      else s={...a};
      const quiet=at-L.last;
      out.push({id:id(L.j),slot:L.j,colour:COLOURS[L.j],nick:L.shown,x:s.x,y:s.y,z:s.z,yaw:s.yaw,vx:s.vx,vy:s.vy,steer:s.steer,hint:s.hint,lapT:s.lapT,lapOn:s.lapOn,lap:s.lap,best:s.best,seen:Math.max(0,quiet),fade:clamp(1-(quiet-fadeAt)/600,0,1)})}
    return out}

  next=0;timer=setInterval(()=>{try{tick()}catch(e){}},race?Math.floor(1000/HZ):33);
  if(document.hidden)onVis();claim();
  return{others,
    on(k,f){heard[k]?.push(f)},
    setNick(n){if(n===nick)return;nick=n;for(const L of links)if(L?.open)say(L,control(HELLO,nick))},
    get count(){return links.reduce((n,L)=>n+(L?.joined?1:0),0)},
    get slot(){return slot},
    // a race's own words: to everybody, or to one
    tell(m,to){const b=control(RACE,JSON.stringify(m));for(const L of links)if(L?.open&&(to==null||L.j===to))say(L,b)},
    people:()=>links.filter(L=>L?.open).map(L=>({slot:L.j,nick:L.shown||showName(L.name,L.j),lat:L.lat??null})),
    leave(){if(gone)return;quit();gone=true;clearInterval(timer);clearTimeout(hideT);removeEventListener('pagehide',onHide);removeEventListener('pageshow',onShow);document.removeEventListener('visibilitychange',onVis)}}}
