// The leaderboard. Everyone can see nicknames and times; Instagram handles go in a separate place that nobody but the
// site's owner can read (the rules in the database enforce that, not this file).
const FS='https://firestore.googleapis.com/v1/',ID='https://identitytoolkit.googleapis.com/v1/',TK='https://securetoken.googleapis.com/v1/';
const BAD=/fuck|shit|cunt|bitch|wank|bastard|penis|vagina|pussy|slut|whore|nigg|fagg|retard|porn|nazi|hitler|twat|bollock|spastic/,WORD=/^(sex|sexy|dick|cock|rape|rapist|arse|piss|paki|kys|fag|tit|tits|cum|ass)$/;
// real places, words and names that happen to hold one of the above: the two towns anywhere, the rest only as a whole word
const FINE=/scunthorpe|penistone|^(swank|swanky|matsushita|nazir|nazim|nazia)$/g;
export const cleanName=s=>s.normalize('NFC').replace(/\s+/g,' ').trim();
// One name, one place on the board. Capitals, spaces, dots, dashes, underscores and apostrophes don't make a new name: "Zach S", "zach-s" and "ZachS" are all the same driver.
// The database files each time under this key, so it has nowhere to put a second one (board/firestore.rules works it out again for itself)
export const nameKey=s=>s.normalize('NFC').toLowerCase().replace(/[ _.'-]/g,'');
export const cleanInsta=s=>s.trim().replace(/^(https?:\/\/)?(www\.)?instagram\.com\//i,'').replace(/^@+/,'').replace(/[/?].*$/,'').toLowerCase();
export function badName(n){
  if(n.length<2||n.length>16)return'Use 2 to 16 characters for the nickname.';
  if(!/^[\p{L}\p{N} _.'-]+$/u.test(n))return'Use only letters, numbers and spaces in the nickname.';
  if(!nameKey(n))return'Use some letters in the nickname.';
  if((n.match(/\d/g)||[]).length>3)return'Use 3 numbers at most in the nickname.';
  const w=n.toLowerCase().replace(/[013457]/g,c=>({0:'o',1:'i',3:'e',4:'a',5:'s',7:'t'})[c]).split(/[^\p{L}]+/u);if(BAD.test(w.map(x=>x.replace(FINE,'.')).join(''))||w.some(x=>WORD.test(x))||WORD.test(w.join('')))return'Pick a different nickname.';
  return''}
export class Board{
  constructor(store,cfg){this.s=store;this.c=cfg;this.px=cfg.px||'';   // each track keeps its laps in its own part of the database: Clay Pigeon's have no prefix, Bournemouth's start bm_
    const h=cfg.test||'';this.fs=h?h+'/fs/':FS;this.id=h?h+'/id/':ID;this.tk=h?h+'/tk/':TK;this.db=`projects/${cfg.project}/databases/(default)/documents`;this.who('')}
  // each nickname on a phone is its own player on the board, so two people can share one
  who(nick){this.key=nameKey(nick);this.ent=undefined;this.k='board'+(this.px?'.'+this.px:'')+(nick?'@'+nick.toLowerCase():'');const m=this.s.get(this.k,null);this.me=m&&(m.v===2?m:{v:2,r:m.r,u:m.u,i:m.i});this.tok=null;this.exp=0}
  // is the time on the board under this name the one this phone put there?
  get own(){return!!this.ent&&!!this.me?.u&&this.ent.u===this.me.u}
  async call(url,body,tok,form){const a=new AbortController(),t=setTimeout(()=>a.abort(),9000);
    try{const r=await fetch(url,{method:'POST',signal:a.signal,headers:{'Content-Type':form?'application/x-www-form-urlencoded':'application/json',...(tok?{Authorization:'Bearer '+tok}:{})},body:form?new URLSearchParams(body).toString():JSON.stringify(body)});const j=await r.json().catch(()=>({}));if(!r.ok){const e=Error(j.error?.message||j[0]?.error?.message||r.status);e.status=r.status;throw e}return j}finally{clearTimeout(t)}}
  // each browser gets its own anonymous key, so nobody else can change or remove your time
  async token(){const c=this.me;if(this.tok&&Date.now()<this.exp)return this.tok;let id,re,uid,ex;
    if(c?.r){const j=await this.call(this.tk+'token?key='+this.c.key,{grant_type:'refresh_token',refresh_token:c.r},null,true);id=j.id_token;re=j.refresh_token;uid=j.user_id;ex=j.expires_in}
    else{const j=await this.call(this.id+'accounts:signUp?key='+this.c.key,{returnSecureToken:true});id=j.idToken;re=j.refreshToken;uid=j.localId;ex=j.expiresIn}
    this.save({r:re,u:uid});this.tok=id;this.exp=Date.now()+(+ex-120)*1000;return id}
  save(o){this.me={v:2,...(this.me||{}),...o};this.s.set(this.k,this.me)}
  q(extra){return{from:[{collectionId:this.px+'names'}],...extra}}
  async top(n=10){const j=await this.call(`${this.fs}${this.db}:runQuery?key=${this.c.key}`,{structuredQuery:this.q({orderBy:[{field:{fieldPath:'t'},direction:'ASCENDING'}],limit:n})});
    const seen=new Set();return j.filter(x=>x.document).map(x=>this.row(x.document)).filter(x=>!seen.has(x.k)&&!!seen.add(x.k))}
  row(d){const f=d.fields;return{k:decodeURIComponent(d.name.split('/').pop()),u:f.u?.stringValue,n:String(f.nick?.stringValue||'').slice(0,16),t:+f.t?.integerValue}}
  // times that have gone up since the last look, by the database's own clock. An empty look costs one read, so it can be done every few seconds
  async news(){const f={fieldPath:'at'},run=q=>this.call(`${this.fs}${this.db}:runQuery?key=${this.c.key}`,{structuredQuery:this.q(q)}),at=x=>x.document.fields.at.timestampValue;
    if(!this.seen){const j=(await run({orderBy:[{field:f,direction:'DESCENDING'}],limit:1})).filter(x=>x.document);this.seen=j.length?at(j[0]):'2026-01-01T00:00:00Z';return[]}
    const j=(await run({where:{fieldFilter:{field:f,op:'GREATER_THAN',value:{timestampValue:this.seen}}},orderBy:[{field:f,direction:'ASCENDING'}],limit:6})).filter(x=>x.document);if(j.length)this.seen=at(j[j.length-1]);
    return j.map(x=>({...this.row(x.document),again:x.document.createTime!==x.document.updateTime}))}   // again: the name was already on the board, so this beat its own best
  // the one time held under this driver's name, whoever's phone it came from
  async entry(){const k=this.key,r=await fetch(`${this.fs}${this.db}/${this.px}names/${encodeURIComponent(k)}?key=${this.c.key}`);if(!r.ok&&r.status!==404)throw Error(r.status);const e=r.ok?this.row(await r.json()):null;if(k===this.key)this.ent=e;return e}
  async count(t){const where=t==null?{}:{where:{fieldFilter:{field:{fieldPath:'t'},op:'LESS_THAN',value:{integerValue:String(t)}}}};
    const j=await this.call(`${this.fs}${this.db}:runAggregationQuery?key=${this.c.key}`,{structuredAggregationQuery:{structuredQuery:this.q(where),aggregations:[{alias:'n',count:{}}]}});return+j[0].result.aggregateFields.n.integerValue}
  // quickest each sector has ever been done by anybody, in thousandths
  async sectors(){return Promise.all(['s1','s2','s3'].map(async k=>{const j=await this.call(`${this.fs}${this.db}:runQuery?key=${this.c.key}`,{structuredQuery:this.q({orderBy:[{field:{fieldPath:k},direction:'ASCENDING'}],limit:1})});const d=j.find(x=>x.document);return d?+d.document.fields[k].integerValue:null}))}
  async load(){const e=await this.entry(),[top,all,ahead]=await Promise.all([this.top(),this.count(),e?this.count(e.t):null]);return{top,all,pos:e?ahead+1:null}}
  put(c,id,f){return{update:{name:`${this.db}/${this.px}${c}/${id}`,fields:Object.fromEntries(Object.entries(f).map(([k,v])=>[k,typeof v==='number'?{integerValue:String(v)}:{stringValue:v}]))},updateTransforms:[{fieldPath:'at',setToServerValue:'REQUEST_TIME'}]}}
  async commit(f){const tok=await this.token();return this.call(`${this.fs}${this.db}:commit?key=${this.c.key}`,{writes:f(this.me.u,this.key)},tok)}
  // the time, its recording and the Instagram name go up together or not at all. The database takes it only if it beats what is already under that name
  async send(nick,insta,t,lap,s){await this.commit((u,k)=>[this.put('private',u,{insta,t}),this.put('replays',k,{lap,t,u}),this.put('names',k,{nick,t,u,s1:s[0],s2:s[1],s3:s[2]})]);
    this.save({n:nick,i:insta,t,off:null,bad:null});this.ent={k:this.key,u:this.me.u,n:nick,t}}
  async insta(i){await this.commit(u=>[this.put('private',u,{insta:i,t:this.ent.t})]);this.save({i})}
  // the recorded lap behind a time: every fourth metre of it, for anyone to watch back
  async lap(k){const r=await fetch(`${this.fs}${this.db}/${this.px}replays/${encodeURIComponent(k)}?key=${this.c.key}`);if(!r.ok)throw Error(r.status);return JSON.parse((await r.json()).fields.lap.stringValue)}
  async remove(){const t=this.ent.t;await this.commit((u,k)=>[['names',k],['replays',k],['private',u]].map(([c,i])=>({delete:`${this.db}/${this.px}${c}/${i}`})));this.save({t:null,n:'',i:'',off:t});this.ent=null}
}
