// TeamSport Warrington, for the game's side of things: what the kart can touch, and what the deck covers. The picture is all in helmet/helmet_wh.js
export function hall({J}){const C=J.cover,[x0,z0,w,d]=J.box,inDeck=(x,z)=>C[Math.floor((z-z0)/d*C.length)]?.[Math.floor((x-x0)/w*C[0].length)]==='1';
  return{segs:J.segs,bump:()=>0,bare:()=>.25,keep:null,U:{time:{value:0}},tubes:[],karts:[],inDeck,step(dt){this.U.time.value=(this.U.time.value+dt)%3600}}}
