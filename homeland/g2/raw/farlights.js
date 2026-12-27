// After dark at South Coast there is more alight than the circuit. Read off a night lap filmed there (Ben, 27 December 2026: "there's quite a lot of lights that are not part of the circuit that are also visible in the racing"):
// the clubhouse with its lit canopy, the road past it with signals and street lamps, the units and the airport strung along the horizon to the north and east, a few red ones up high, houses behind the trees to the west.
// [x, height above the ground there, z, colour, how strong]. x is east, z is south, metres
const WH=[1,.97,.90],CO=[.80,1,.95],WA=[1,.66,.30],GR=[.05,1,.42],RE=[1,.10,.06];
export function farLights(gz){const L=[],put=(az,d,h,c,p)=>{const a=az*Math.PI/180;L.push([Math.cos(a)*d,h,-Math.sin(a)*d,c,p])};let s=77;const r=()=>(s=(s*16807)%2147483647)/2147483647;
  // the canopy along the front of the clubhouse: a row of tubes, and the lit end of the shop
  for(let i=0;i<5;i++){const x=-45+i*2.75,y=43.9;L.push([x,(gz?.(x,y)||0)+2.75,-y,WH,.016])}
  for(const[x,y,h]of[[-29.2,43.2,2.5],[-22.4,43.1,2.6],[-15.2,43.0,2.5]])L.push([x,(gz?.(x,y)||0)+h,-y,WA,.022]);L.push([-61.2,(gz?.(-61.2,41.5)||0)+2.4,-41.5,WA,.020]);
  // the road beyond it, north-west: two sets of signals on green, street lamps, somebody's yard
  put(131,190,5.2,GR,.10);put(134,196,5.0,GR,.07);put(112,230,5.6,GR,.05);for(const[a,d,h]of[[98,210,8],[104,240,8],[118,215,8],[127,260,8.5],[141,240,8],[150,230,8]])put(a,d,h,WA,.09);put(122,205,4,WH,.10);put(146,220,4,WH,.07);put(108,260,5,CO,.08);
  // north-east to east: the units, then the airport, one long broken string along the horizon with a bright knot in it
  for(let i=0;i<19;i++){const a=11+i*3.1+r()*2.6;put(a,380+r()*240,5+r()*7,r()<.55?WH:r()<.5?CO:WA,.02+.12*r()**3)}for(let i=0;i<6;i++)put(40+i*2.6+r()*2,330+r()*50,8+r()*6,i%3?CO:WH,.12+.32*r());
  // south-east: the far side of the runway
  for(let i=0;i<9;i++)put(312+i*5.2+r()*3,460+r()*200,6+r()*5,r()<.5?CO:WH,.03+.14*r()*r());
  put(338,620,26,RE,.10);put(22,520,24,RE,.10);put(52,470,22,RE,.08);put(204,420,21,RE,.08);
  // west, in and out of the trees
  for(let i=0;i<9;i++)put(158+i*5.4+r()*3,170+r()*110,3.2+r()*3,r()<.55?WA:WH,.02+.05*r());
  return L}
