// The leaderboard. Everyone can see nicknames and times; Instagram handles go in a separate place that nobody but the
// site's owner can read (the rules in the database enforce that, not this file).
const FS='https://firestore.googleapis.com/v1/',ID='https://identitytoolkit.googleapis.com/v1/',TK='https://securetoken.googleapis.com/v1/';
const BAD=/fuck|shit|cunt|bitch|wank|bastard|penis|vagina|pussy|slut|whore|nigg|fagg|retard|porn|nazi|hitler|twat|bollock|spastic/,WORD=/^(sex|sexy|dick|cock|rape|rapist|arse|piss|paki|kys|fag|tit|tits|cum|ass)$/;
export const cleanName=s=>s.replace(/\s+/g,' ').trim();
export const cleanInsta=s=>s.trim().replace(/^(https?:\/\/)?(www\.)?instagram\.com\//i,'').replace(/^@+/,'').replace(/[/?].*$/,'').toLowerCase();
export function badName(n){
  if(n.length<2||n.length>16)return'Use 2 to 16 characters for the nickname.';
  if(!/^[\p{L}\p{N} _.'-]+$/u.test(n))return'Use only letters, numbers and spaces in the nickname.';
  if((n.match(/\d/g)||[]).length>3)return'Use 3 numbers at most in the nickname.';
  const w=n.toLowerCase().replace(/[013457]/g,c=>({0:'o',1:'i',3:'e',4:'a',5:'s',7:'t'})[c]).split(/[^\p{L}]+/u);if(BAD.test(w.join(''))||w.some(x=>WORD.test(x))||WORD.test(w.join('')))return'Pick a different nickname.';
  return''}
export class Board{
  constructor(store,cfg){this.s=store;this.c=cfg;const h=cfg.test||'';this.fs=h?h+'/fs/':FS;this.id=h?h+'/id/':ID;this.tk=h?h+'/tk/':TK;this.db=`projects/${cfg.project}/databases/(default)/documents`;this.me=store.get('board',null)}
  async call(url,body,tok,form){const a=new AbortController(),t=setTimeout(()=>a.abort(),9000);
    try{const r=await fetch(url,{method:'POST',signal:a.signal,headers:{'Content-Type':form?'application/x-www-form-urlencoded':'application/json',...(tok?{Authorization:'Bearer '+tok}:{})},body:form?new URLSearchParams(body).toString():JSON.stringify(body)});const j=await r.json().catch(()=>({}));if(!r.ok){const e=Error(j.error?.message||j[0]?.error?.message||r.status);e.status=r.status;throw e}return j}finally{clearTimeout(t)}}
  // each browser gets its own anonymous key, so nobody else can change or remove your time
  async token(){const c=this.me;if(this.tok&&Date.now()<this.exp)return this.tok;let id,re,uid,ex;
    if(c?.r){const j=await this.call(this.tk+'token?key='+this.c.key,{grant_type:'refresh_token',refresh_token:c.r},null,true);id=j.id_token;re=j.refresh_token;uid=j.user_id;ex=j.expires_in}
    else{const j=await this.call(this.id+'accounts:signUp?key='+this.c.key,{returnSecureToken:true});id=j.idToken;re=j.refreshToken;uid=j.localId;ex=j.expiresIn}
    this.save({r:re,u:uid});this.tok=id;this.exp=Date.now()+(+ex-120)*1000;return id}
  save(o){this.me={...(this.me||{}),...o};this.s.set('board',this.me)}
  q(extra){return{from:[{collectionId:'times'}],...extra}}
  async top(){const j=await this.call(`${this.fs}${this.db}:runQuery?key=${this.c.key}`,{structuredQuery:this.q({orderBy:[{field:{fieldPath:'t'},direction:'ASCENDING'}],limit:3})});
    return j.filter(x=>x.document).map(x=>({u:x.document.name.split('/').pop(),n:String(x.document.fields.nick?.stringValue||'').slice(0,16),t:+x.document.fields.t?.integerValue}))}
  async count(t){const where=t==null?{}:{where:{fieldFilter:{field:{fieldPath:'t'},op:'LESS_THAN',value:{integerValue:String(t)}}}};
    const j=await this.call(`${this.fs}${this.db}:runAggregationQuery?key=${this.c.key}`,{structuredAggregationQuery:{structuredQuery:this.q(where),aggregations:[{alias:'n',count:{}}]}});return+j[0].result.aggregateFields.n.integerValue}
  // quickest each sector has ever been done by anybody, in thousandths
  async sectors(){return Promise.all(['s1','s2','s3'].map(async k=>{const j=await this.call(`${this.fs}${this.db}:runQuery?key=${this.c.key}`,{structuredQuery:this.q({orderBy:[{field:{fieldPath:k},direction:'ASCENDING'}],limit:1})});const d=j.find(x=>x.document);return d?+d.document.fields[k].integerValue:null}))}
  async load(){const t=this.me?.t,[top,all,ahead]=await Promise.all([this.top(),this.count(),t?this.count(t):null]);return{top,all,pos:t?ahead+1:null}}
  async send(nick,insta,t,lap,s){const go=async()=>{const tok=await this.token(),u=this.me.u,w=(c,f)=>({update:{name:`${this.db}/${c}/${u}`,fields:f},updateTransforms:[{fieldPath:'at',setToServerValue:'REQUEST_TIME'}]}),S=stringValue=>({stringValue}),I=v=>({integerValue:String(v)});
      return this.call(`${this.fs}${this.db}:commit?key=${this.c.key}`,{writes:[w('private',{insta:S(insta),t:I(t),lap:S(lap)}),w('times',{nick:S(nick),t:I(t),s1:I(s[0]),s2:I(s[1]),s3:I(s[2])})]},tok)};
    await go();this.save({n:nick,i:insta,t})}
  async remove(){const tok=await this.token(),u=this.me.u;await this.call(`${this.fs}${this.db}:commit?key=${this.c.key}`,{writes:['times','private'].map(c=>({delete:`${this.db}/${c}/${u}`}))},tok);this.save({t:null,n:'',i:''})}
}
