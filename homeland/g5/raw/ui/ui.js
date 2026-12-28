/* Menus, in-race display, touch controls and menu music. No three.js, no modules, no build step.

   <link rel="stylesheet" href="ui.css"> <script src="music/loops.js"></script> <script src="ui.js"></script>
   RawUI.mount(element)            build the interface inside element (default: document.body)
   RawUI.show(screen, data)        'title' | 'tracks' | 'settings' | 'pause' | 'race' | 'lap' | 'results'
       tracks:   {selected:'cp', best:{cp:41.2, bm:null, sc:null}}            best laps in seconds
       pause:    {track, lap, time, best, lapVoided}
       lap:      {lap, time, delta, best, sectors:[{time,state:'best'|'faster'|'slower'}], isBest, valid, seconds}
                 (drawn over the race, takes no touches, goes by itself after `seconds`, default 4)
       results:  {track, laps:[{time, sectors:[s1,s2,s3], valid}], topSpeed}   topSpeed in mph
   RawUI.hud({time,last,best,delta,speed,lap,message})   call every frame; only what changed is redrawn.
                                                         Leave a key out to keep it, pass null to blank it.
   RawUI.on(event, fn) -> remove   'start' {track, settings}  (fired inside the tap: ask for tilt and full screen here)
                                   'resume' 'restart' 'quit' 'pause' 'track' {id} 'setting' {key,value}
                                   'screen' {name}  'input' {steer,brake,throttle}
   RawUI.driver({name,on})                               a quiet notice in the race: another driver has joined or left
   RawUI.setScene(on)                                    the game is drawing a live scene behind the menus: the still steps aside
   RawUI.input                     {steer -1..1 (left is +), brake 0..1, throttle 0|1} from the touch controls
   RawUI.settings.get(key?) / .set(key, value)           kept in localStorage under raw.ui.*
   RawUI.setTilt(false)            tilting is not available here: hides the choice and says why
   RawUI.setVideo(url)             looping footage behind the menus (muted); the still picture is the fallback
   RawUI.name                      the game's name, the only place it is written

   Plugging into the game: the interface lies over the whole page. In 'race' (and behind 'pause') it is see-through, so put
   the canvas underneath. It owns the thumb controls (read RawUI.input each step; tilt stays with the game's tilt.js) and
   the keys P, Esc, R, H, so take the game's own handlers for those out. Driving keys and gamepads stay with the game.
   Keep best laps in the game and pass them in with show().
*/
(()=>{
'use strict';
const NAME={name:'KARTEL',sub:'Homeland'};            // working title: change it here and nowhere else
const TRACKS=[
  {id:'cp',name:'Clay Pigeon',place:'Dorset, outdoor',sky:'',cond:1,kart:'Zach’s Honda'},
  {id:'bm',name:'TeamSport Bournemouth',place:'Indoor circuit',sky:'Indoors, floodlit hall',kart:'Hire kart'},
  {id:'sc',name:'South Coast Karting',place:'By Bournemouth Airport',sky:'Floodlit',tod:1,dir:1,kart:'Hire kart'},
  {id:'wh',name:'TeamSport Warrington',place:'Bank Quay, indoor',sky:'Daytime. First test',kart:'Hire kart'}];
// the tracks that are ready, in the order they are shown (index.html, RAW_SET). With only one, 'Drive' goes straight there
const SET=window.RAW_SET||TRACKS.map(t=>t.id),ONLY=SET.length===1?SET[0]:null;TRACKS.splice(0,9,...SET.map(id=>TRACKS.find(t=>t.id===id)));
const SHAPES={"cp":{"w":561,"h":1000,"path":"M367,594 365,610 364,626 362,642 363,659 364,675 368,691 373,707 380,721 388,736 397,749 407,763 417,776 427,789 437,802 447,815 456,828 466,841 476,854 486,867 495,881 503,895 508,911 508,927 503,943 494,956 482,968 469,978 455,986 441,994 425,998 409,1000 392,999 376,995 361,988 348,980 335,969 324,956 315,943 306,929 297,916 287,903 276,890 268,876 262,861 264,845 271,830 281,817 292,805 303,793 311,779 317,763 318,747 314,731 307,716 299,702 290,689 280,676 270,663 260,650 250,637 239,624 229,611 219,599 209,586 199,573 189,560 179,546 170,533 160,520 151,506 141,493 131,480 122,467 112,454 102,440 92,427 83,414 73,401 63,388 53,375 43,362 33,349 23,336 13,323 5,308 1,293 1,276 6,261 17,249 31,240 46,234 62,232 78,234 93,240 105,251 114,265 120,280 125,296 130,312 135,327 140,343 145,358 150,374 155,390 160,405 166,420 173,435 181,450 189,464 198,478 208,491 219,503 232,512 248,518 264,517 279,511 292,500 302,488 312,475 322,461 329,447 334,431 335,415 331,399 325,384 318,369 309,355 300,342 291,328 282,314 273,301 264,287 255,273 246,260 237,246 232,230 231,214 230,197 232,181 236,165 244,151 254,138 266,127 279,116 292,107 305,98 319,88 333,80 347,71 361,62 374,53 388,44 401,34 414,24 428,15 442,7 457,2 474,0 490,2 505,7 520,15 533,25 543,37 552,51 557,67 560,83 560,99 560,116 560,132 558,148 556,164 553,181 550,197 546,213 542,228 538,244 532,260 526,275 519,290 512,305 504,319 496,333 486,346 477,360 468,373 458,386 448,400 439,413 430,427 421,441 413,455 405,469 398,484 391,499 384,514 379,529 374,545 371,561 369,577Z","start":[367,594,97],"sect":[[78,407,-128],[367,58,-34]],"len":815},"wh":{"w":1000,"h":374,"path":"M77,371 39,362 8,341 3,304 30,279 67,269 106,266 144,265 183,270 221,275 258,266 280,236 270,200 236,183 198,180 159,178 122,170 99,140 116,108 153,99 191,97 229,91 266,79 293,52 320,24 353,6 391,0 428,10 458,35 484,63 516,84 552,97 591,98 628,88 662,71 692,47 721,22 758,11 796,8 835,6 874,4 911,12 932,43 925,80 905,113 879,142 847,163 811,176 777,193 765,228 790,256 828,266 865,275 903,282 934,304 941,339 911,361 872,363 834,364 795,364 757,363 725,344 719,306 718,267 716,229 732,196 763,210 760,249 775,282 812,290 850,290 889,294 921,314 938,348 968,367 994,340 999,303 980,270 946,253 908,250 871,239 860,205 889,181 926,171 964,163 993,139 989,102 959,78 922,69 883,68 845,73 807,79 768,84 731,94 695,107 662,126 634,153 601,172 563,177 524,175 486,178 447,181 409,184 374,199 354,231 350,269 353,307 350,346 319,365 281,371 242,374 204,374 165,374 126,374 88,373Z","start":[77,371,-171],"sect":[[915,15,39],[957,256,-162]],"len":604},"bm":{"w":1000,"h":752,"path":"M634,26 607,14 579,10 552,17 532,37 522,63 518,92 517,120 516,149 515,177 515,206 515,234 515,263 514,291 514,320 512,348 508,377 498,403 481,426 456,440 428,443 400,436 377,420 361,396 352,369 348,341 348,312 348,284 349,255 349,227 350,198 349,170 347,141 343,113 336,85 325,59 309,36 287,17 261,7 232,7 206,18 187,39 174,64 167,92 163,120 161,148 159,177 159,205 159,234 160,263 160,291 161,320 162,348 163,377 164,405 165,434 167,462 168,491 170,519 172,548 173,576 174,605 175,633 173,662 168,690 158,716 139,738 114,750 85,751 60,739 41,718 30,692 24,664 20,636 18,607 17,579 16,550 16,522 15,493 15,465 14,436 14,407 13,379 13,350 12,322 12,293 11,265 10,236 9,208 8,179 7,151 6,122 6,94 9,65 19,39 37,16 61,3 90,1 117,10 138,28 152,53 160,80 163,109 163,137 163,166 163,194 163,223 163,251 164,280 164,309 163,337 159,365 152,393 140,419 123,441 101,459 76,473 50,486 27,503 11,526 2,553 1,581 8,608 25,631 50,646 77,654 105,660 133,663 162,666 190,668 219,667 247,665 275,660 303,653 330,645 358,637 385,630 413,625 442,623 470,622 499,621 527,618 555,613 583,604 608,591 628,571 644,547 654,521 659,493 661,464 662,436 664,407 668,379 677,352 694,329 718,314 746,310 774,316 797,332 813,355 822,382 824,411 824,439 823,468 822,496 822,525 823,553 827,581 837,608 857,628 884,637 912,635 938,624 959,604 973,580 982,553 987,524 989,496 991,468 993,439 996,411 998,382 1000,354 999,325 992,298 980,272 964,248 944,227 923,208 900,191 876,175 852,161 827,146 803,132 778,117 754,102 730,86 706,71 683,55 658,40Z","start":[634,26,-153],"sect":[[16,522,-91],[534,617,-8]],"len":286},"sc":{"w":1000,"h":477,"path":"M510,163 522,175 533,186 545,198 557,209 569,221 581,232 592,244 605,255 618,265 632,273 648,276 664,273 678,264 687,250 689,234 687,218 686,201 689,185 699,172 714,165 730,164 747,167 762,172 778,176 794,180 811,181 827,183 843,186 859,191 875,197 890,203 905,209 920,215 936,222 950,230 964,238 977,249 986,262 991,278 993,295 993,311 994,328 995,344 996,361 997,377 998,394 999,410 1000,426 999,443 994,459 983,471 968,477 951,476 937,468 928,454 925,438 924,421 924,405 924,388 923,372 921,356 914,341 901,331 885,327 869,330 856,340 849,355 845,371 842,387 840,404 837,420 832,436 825,450 815,464 801,473 785,477 769,477 752,477 736,477 719,477 703,477 686,476 670,476 653,476 637,476 620,475 604,475 587,475 571,474 554,473 538,471 522,466 508,459 495,448 484,436 475,422 467,408 459,393 452,378 444,364 436,349 427,335 417,322 405,311 392,300 378,292 363,286 347,281 331,278 314,276 298,275 281,275 265,277 250,283 235,291 223,302 212,315 204,329 197,344 191,359 183,374 173,387 161,397 146,404 130,408 113,409 97,407 81,403 65,397 50,390 36,381 24,370 13,358 5,343 1,327 0,311 3,295 7,279 12,263 17,247 22,232 28,216 33,201 39,185 44,169 49,154 54,138 59,122 63,106 67,90 70,74 73,58 79,42 89,29 102,20 118,16 134,19 147,29 155,43 157,60 154,76 149,92 143,107 138,123 133,139 132,155 137,171 149,182 165,186 180,181 192,170 199,155 205,140 210,124 216,109 222,93 228,78 236,63 245,49 256,38 270,28 284,19 298,11 313,3 329,0 345,2 360,10 372,21 383,33 394,45 405,58 416,70 427,82 439,94 451,105 463,117 474,128 486,140 498,152Z","start":[510,163,45],"sect":[[964,477,178],[36,381,-143]],"len":445}};
/* values: first one listed in DEF is the default. touch: only on touch screens */
const ROWS=[
  {k:'ctl',label:'Steer by',touch:true,tilt:true,o:[['tilt','Tilting'],['thumb','Thumb']]},
  {k:'feel',label:'Steering feel',o:[['gentle','Gentle'],['normal','Normal'],['quick','Quick']]},
  {k:'pedal',label:'Throttle',touch:true,o:[['auto','Automatic'],['man','Pedal']]},
  {k:'from',label:'Start from',o:[['grid','Standing'],['fly','Rolling'],['pits','Dummy grid']]},
  {k:'sound',label:'Sound',o:[[true,'On'],[false,'Off']]},
  {k:'music',label:'Music',o:[[true,'On'],[false,'Off']]},
  {k:'hall',label:'Music on track',o:[['low','Low'],['normal','Normal'],['high','High'],['max','Max']]},
  {k:'fx',label:'Camera effects',o:[[true,'On'],[false,'Off']]},
  {k:'cam',label:'Camera',o:[['classic','Classic'],['action','Action cam']]},
  {k:'hud',label:'Lap times',o:[['wheel','On the wheel'],[true,'On screen too'],[false,'Hidden']]},
  {k:'mp',label:'Other drivers',o:[[true,'On'],[false,'Off']]},
  {k:'kart',label:'Kart',o:[['hire','Hire kart'],['honda','Zach’s Honda']]},
  {k:'gfx',label:'Graphics',wide:true,o:[['auto','Auto'],['low','Low'],['med','Medium'],['high','High'],['ultra','Max']]}];
const calm=matchMedia('(prefers-reduced-motion: reduce)');
const DEF={ctl:'thumb',feel:'normal',pedal:'man',from:'pits',sound:true,music:true,hall:'normal',fx:!calm.matches,hud:'wheel',mp:true,kart:'hire',gfx:'auto',cam:'classic',track:'cp'};
// a demo (window.DEMO, publish_demo.py) starts from somebody's own settings
Object.assign(DEF,window.DEMO?.opt);
const KEY='raw.ui.';
const store={get(k){try{const v=localStorage.getItem(KEY+k);return v==null?DEF[k]:JSON.parse(v)}catch(e){return DEF[k]}},set(k,v){try{localStorage.setItem(KEY+k,JSON.stringify(v))}catch(e){}}};
const opt={};for(const k in DEF)opt[k]=store.get(k);

const fmt=t=>{if(t==null||!isFinite(t))return'–';const ms=Math.round(t*1000),m=Math.floor(ms/60000),s=(ms-m*60000)/1000;return m?`${m}:${s.toFixed(3).padStart(6,'0')}`:s.toFixed(3)};
const sgn=(d,n=2)=>d==null?'':(d<0?'−':'+')+Math.abs(d).toFixed(n);
const clamp=(x,a,b)=>x<a?a:x>b?b:x;
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const TS=id=>id==='bm'||id==='wh';   // the two TeamSport halls
const track=id=>TRACKS.find(t=>t.id===id)||TRACKS[0];

const listeners={};
const on=(e,f)=>{(listeners[e]??=[]).push(f);return()=>off(e,f)};
const off=(e,f)=>{const a=listeners[e];if(a){const i=a.indexOf(f);if(i>=0)a.splice(i,1)}};
const emit=(e,d)=>{for(const f of listeners[e]||[])try{f(d||{})}catch(x){console.error(x)}};

let root,$,screen=null,from='title',tiltOk=true,data={tracks:{best:{}},pause:{},results:{laps:[]}},lapTimer=0;
const touchy=()=>matchMedia('(pointer: coarse)').matches||root?.classList.contains('force-touch');

/* ---------- markup ---------- */
function outline(id,cls=''){const s=SHAPES[id],P=48;
  const tick=([x,y,a],c,len)=>`<line class="${c}" x1="${-0}" y1="${-len}" x2="0" y2="${len}" transform="translate(${x} ${y}) rotate(${a})"/>`;
  return`<svg class="outline ${cls}" viewBox="${-P} ${-P} ${s.w+2*P} ${s.h+2*P}" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><path class="road" d="${s.path}" pathLength="1000"/>${cls?'':s.sect.map(q=>tick(q,'sect',24)).join('')}${tick(s.start,'start',36)}${cls?'':`<g class="way" transform="translate(${s.start[0]} ${s.start[1]}) rotate(${s.start[2]})"><path d="M22 -62 H70 M52 -80 L72 -62 L52 -44"/></g>`}</svg>`}
const btn=(act,label,cls='')=>`<button type="button" class="btn ${cls}" data-act="${act}">${label}</button>`;
const markup=()=>`
<div class="backdrop"><div class="still"></div><video muted loop playsinline preload="none" hidden></video><div class="shade"></div><div class="grain"></div></div>

<div class="cam" aria-hidden="true">
  <div class="rec"><i></i><span>REC</span><b class="tc">00:00:00:00</b>${window.RAW_BUILD?`<span>${window.RAW_BUILD}</span>`:''}</div>
  <div class="camr"><div class="playing" hidden><i></i><i></i><i></i><span></span></div><div class="batt"><i></i></div></div>
</div>

<section class="screen" data-screen="title" aria-labelledby="ui-name" hidden>
  <h1 id="ui-name" class="brand"><span class="edition">${esc(NAME.name)}</span> <span class="series">${esc(NAME.sub)}</span></h1>
  <nav class="menu list" aria-label="Main menu">${btn('tracks','Drive','primary')}${btn('settings','Settings')}${window.RAWCAM?btn('camera','Camera'):''}<span class="onboard" hidden>${btn('board','Leaderboard')}</span></nav>
  <div class="lastout"><p class="lo-name"></p><p class="lo-label">Best lap</p><p class="lo-best"></p></div>
</section>

<section class="screen" data-screen="tracks" aria-labelledby="h-tracks" hidden>
  <header>${btn('title','Back','back')}<h2 id="h-tracks">Choose a track</h2></header>
  <div class="tracklist" role="radiogroup" aria-label="Track">${TRACKS.map(t=>`<button type="button" class="trk" role="radio" data-track="${t.id}">${outline(t.id,'mini')}<span class="tn">${t.name}</span><span class="tp">${t.place}</span></button>`).join('')}</div>
  <div class="trackmap"></div>
  <dl class="facts"><div><dt>Length</dt><dd class="f-len"></dd></div><div class="wide skyrow"><dt>Conditions</dt><dd class="f-sky"></dd><div class="seg f-tod" role="radiogroup" aria-label="Conditions" hidden><button type="button" role="radio" data-tod="day">Daylight</button><button type="button" role="radio" data-tod="night">After dark</button></div><div class="seg f-cond" role="radiogroup" aria-label="Weather" hidden><button type="button" role="radio" data-cond="bright">Bright sun</button><button type="button" role="radio" data-cond="grey">Overcast</button><button type="button" role="radio" data-cond="fog">Cold and misty</button><button type="button" role="radio" data-cond="wet">Wet</button></div><div class="seg f-wet" role="radiogroup" aria-label="Track" hidden><button type="button" role="radio" data-wet="dry">Dry</button><button type="button" role="radio" data-wet="wet">Wet</button></div></div><div class="wide tyrerow" hidden><dt>Tyres</dt><dd class="seg f-tyre" role="radiogroup" aria-label="Tyres"><button type="button" role="radio" data-tyre="slick">Slicks</button><button type="button" role="radio" data-tyre="wet">Wets</button></dd></div><div class="wide dirrow" hidden><dt>Direction</dt><dd class="seg f-dir" role="radiogroup" aria-label="Direction"><button type="button" role="radio" data-dir="cw">Clockwise</button><button type="button" role="radio" data-dir="acw">Anti-clockwise</button></dd></div><div><dt>Kart</dt><dd class="f-kart"></dd></div><div class="bestrow"><dt>Your best lap</dt><dd class="f-best"></dd></div></dl>
  <div class="go">${btn('start','Go out','primary big')}</div>
</section>

<section class="screen" data-screen="settings" aria-labelledby="h-set" hidden>
  <header>${btn('back','Back','back')}<h2 id="h-set">Settings</h2></header>
  <div class="rows">${ROWS.map(r=>`<div class="set${r.wide?' wide':''}" data-row="${r.k}"><span class="lab" id="l-${r.k}">${r.label}</span><div class="seg" role="radiogroup" aria-labelledby="l-${r.k}">${r.o.map(([v,t],i)=>`<button type="button" role="radio" data-k="${r.k}" data-i="${i}">${t}</button>`).join('')}</div></div>`).join('')}</div>
  <p class="note n-tilt" hidden>To steer by tilting, open the game in Safari or Chrome.</p>
  <p class="note n-keys">Arrow keys or WASD drive. P pauses, R starts again, H hides the lap times.</p>
  <p class="note n-full">For full screen on an iPhone, tap Share, then Add to Home Screen, and open it from there.</p>
</section>

<section class="screen" data-screen="pause" aria-labelledby="h-pause" hidden>
  <div class="col"><h2 id="h-pause">Paused</h2>
    <nav class="menu col-menu" aria-label="Pause menu">${btn('resume','Carry on','primary')}${btn('restart','Start again')}${btn('settings','Settings')}${window.RAWCAM?btn('camera','Camera'):''}${btn('quit','Leave the track')}</nav></div>
  <div class="pinfo"><p class="p-track"></p><dl><div><dt>Lap</dt><dd class="p-lap"></dd></div><div><dt>This lap</dt><dd class="p-time"></dd></div><div><dt>Best</dt><dd class="p-best"></dd></div></dl><p class="p-void" hidden>This lap will not count. The next one will.</p></div>
</section>

<section class="screen" data-screen="results" aria-labelledby="h-res" hidden>
  <header><h2 id="h-res">Your session</h2><p class="r-track"></p><p class="r-board" hidden></p></header>
  <div class="sheet" tabindex="0" role="region" aria-label="Lap times"><table><thead><tr><th scope="col">Lap</th><th scope="col">Time</th><th scope="col">Gap</th><th scope="col" class="s">S1</th><th scope="col" class="s">S2</th><th scope="col" class="s">S3</th></tr></thead><tbody></tbody></table><p class="empty" hidden>No full lap this time. Cross the line twice to set one.</p></div>
  <aside><!-- the leaderboard takes this column later --><dl><div class="hero"><dt>Best lap</dt><dd class="r-best"></dd></div><div><dt>Average</dt><dd class="r-avg"></dd></div><div><dt>Top speed</dt><dd class="r-top"></dd></div></dl></aside>
  <nav class="menu row" aria-label="What next">${btn('start','Go out again','primary')}${ONLY?'':btn('tracks','Change track')}<span class="onboard" hidden>${btn('board','Leaderboard')}</span>${btn('title','Main menu')}</nav>
</section>

<section class="screen" data-screen="board" aria-labelledby="h-board" hidden>
  <header>${btn('unboard','Back','back')}<h2 id="h-board">Leaderboard</h2><div class="seg b-kart" role="radiogroup" aria-label="Kart" hidden><button type="button" role="radio" data-board="hire">TeamSport kart</button><button type="button" role="radio" data-board="honda">Zach’s Honda</button></div></header>
  <div class="sheet" tabindex="0" role="region" aria-label="Quickest laps"><table><thead><tr><th scope="col"><span class="vh">Place</span></th><th scope="col">Driver</th><th scope="col">Lap</th><th scope="col">Gap</th><th scope="col"><span class="vh">Replay</span></th></tr></thead><tbody></tbody></table><p class="empty" hidden></p></div>
  <aside><form class="b-form" novalidate><label for="b-name">Your name</label><div><input id="b-name" type="text" maxlength="16" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="done"><button type="submit" class="btn">Save</button></div></form><p class="b-msg" role="status"></p>
    <dl><div class="hero"><dt>Your best lap</dt><dd class="b-best"></dd></div><div><dt>Your place</dt><dd class="b-pos"></dd></div></dl></aside>
</section>

<section class="screen" data-screen="camera" aria-label="Camera settings" hidden></section>

<section class="screen" data-screen="replay" aria-labelledby="rp-name" hidden>
  <div class="rp-strap"><b>KARTEL</b><h2 id="rp-name"><span class="rp-place"></span> <span class="rp-who"></span></h2><small class="rp-kart"></small></div>
  <div class="rp-tower"><p class="rp-chip"><b class="rp-clock">0.000</b><span class="rp-mph">0 mph</span></p><ol class="rp-rows"></ol></div>
  <div class="rp-bar">${btn('unwatch','Back')}<div class="seg" role="radiogroup" aria-label="Camera"><button type="button" role="radio" data-rcam="side">Trackside</button><button type="button" role="radio" data-rcam="behind">Behind</button></div>${btn('nextlap','Next lap')}</div>
</section>

<div class="hud" hidden>
  <div class="touch" aria-hidden="true"></div>
  <div class="tools"><button type="button" class="icon" data-act="pause" aria-label="Pause"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="bar" d="M8 5v14M16 5v14"/></svg></button></div>
  <div class="timing"><span class="h-time">0.000</span><span class="delta" hidden></span><span class="h-speed">0</span><p class="h-msg" role="status"></p></div>
  <div class="pads" aria-hidden="true">
    <div class="pad steer"><i></i><span>Steer</span></div>
    <div class="pad brake"><i></i><span>Brake</span></div>
    <div class="pad gas"><i></i><span>Throttle</span></div>
  </div>
  <div class="lapcard" role="status" hidden></div>
  <div class="notes"><div class="startcard" hidden><b></b><span></span></div><p class="who" role="status" hidden></p></div>
</div>
<div class="cut" aria-hidden="true"></div>`;

let learnT=0;
/* ---------- screens ---------- */
function show(name,d){
  if(!root)mount();
  if(name==='lap'){if(screen!=='race')show('race');return lapCard(d||{})}
  if(!['title','tracks','settings','pause','race','results','camera','board','replay'].includes(name))throw new Error('RawUI: no screen called '+name);
  if(d&&name in data)data[name]=Object.assign({},data[name],d);
  if(d?.selected&&name==='tracks')setOpt('track',d.selected,true);
  if(name==='settings'&&screen&&screen!=='settings')from=screen;if(name==='board'&&screen!=='board'&&screen!=='replay')boardFrom=screen==='results'?'results':'title';
  const changed=screen!==name,prev=screen;screen=name;
  root.dataset.screen=name;
  root.dataset.under=name==='settings'&&from==='pause'?'race':'';
  for(const s of root.querySelectorAll('.screen'))s.hidden=s.dataset.screen!==name;
  $('.hud').hidden=name!=='race';
  if(name==='race'&&prev!=='race'&&prev!=='pause')startCard();
  if(name!=='race'){whoQ.length=0;clearTimeout(whoT);whoT=0;$('.who').hidden=true;clearTimeout(cardT);$('.startcard').hidden=true}
  if(name==='race'&&prev!=='race'){root.classList.add('learn');clearTimeout(learnT);learnT=setTimeout(()=>root.classList.remove('learn'),prev==='pause'?1500:7000)}
  if(name!=='race'){clearTimeout(lapTimer);$('.lapcard').hidden=true;releaseAll()}
  if(name==='title')drawTitle();if(name==='tracks'){delete $('.trackmap').dataset.id;drawTracks()}if(name==='settings')drawSettings();if(name==='pause')drawPause();if(name==='results')drawResults();if(name==='board')drawBoard();if(name==='race')layoutPads();
  if(changed&&prev&&!calm.matches){const c=$('.cut');c.classList.remove('go');void c.offsetWidth;c.classList.add('go')}
  footage();music.follow();
  if(changed){
    const sec=root.querySelector(`.screen[data-screen="${name}"]`);
    const f=name==='tracks'?sec.querySelector(`[data-track="${opt.track}"]`):sec?.querySelector('.primary')||sec?.querySelector('button');
    if(f&&name!=='camera')f.focus({preventScroll:true});else document.activeElement?.blur?.();
    emit('screen',{name});
  }
}
function drawTitle(){
  const t=track(opt.track),best=data.tracks.best?.[t.id],e=$('.lo-best');
  $('.lo-name').textContent=t.name;e.textContent=best!=null?fmt(best):'No lap yet';e.classList.toggle('none',best==null);
}
/* at the start of a run: where he is and the time to beat, then out of the way */
let cardT=0,whoT=0;const whoQ=[];
function startCard(){
  const t=track(opt.track),best=data.tracks.best?.[t.id],c=$('.startcard');
  c.querySelector('b').textContent=t.name;c.querySelector('span').textContent=best!=null?'Your best '+fmt(best):'Set your first lap';
  c.hidden=true;void c.offsetWidth;c.hidden=false;clearTimeout(cardT);cardT=setTimeout(()=>c.hidden=true,3600);
}
function nextWho(){
  const e=$('.who');whoT=0;const d=screen==='race'?whoQ.shift():null;
  if(!d){e.hidden=true;return}
  e.textContent=d.text||(d.on?`${d.name} is on track`:`${d.name} has left`);e.hidden=true;void e.offsetWidth;e.hidden=false;whoT=setTimeout(nextWho,3200);
}
function say(text){whoQ.push({text});if(!whoT)nextWho()}
function driver(d){
  if(!root||!d?.name||screen!=='race')return;
  whoQ.push({name:String(d.name).slice(0,24),on:d.on!==false});if(whoQ.length>4)whoQ.shift();if(!whoT)nextWho();
}
// South Coast is there by day and after dark: the track module reads this when it loads
function tod(v){try{if(v)localStorage.setItem('raw.clay.time.sc',JSON.stringify(v));return JSON.parse(localStorage.getItem('raw.clay.time.sc')||'"night"')==='day'?'day':'night'}catch(e){return'night'}}
// Clay Pigeon bright, overcast, in cold mist or wet (raw/conditions.js reads this when it loads)
function cond(v){try{if(v)localStorage.setItem('raw.clay.cond.cp',JSON.stringify(v));const c=JSON.parse(localStorage.getItem('raw.clay.cond.cp')||'"grey"');return c==='bright'||c==='fog'||c==='wet'?c:'grey'}catch(e){return'grey'}}
// South Coast dry or wet (raw/conditions.js), and in Clay's wet which tyres are on (the driving reads it)
function wet(v){try{if(v)localStorage.setItem('raw.clay.wet.sc',JSON.stringify(v==='wet'));return localStorage.getItem('raw.clay.wet.sc')==='true'?'wet':'dry'}catch(e){return'dry'}}
function tyre(v){try{if(v)localStorage.setItem('raw.clay.tyre.cp',JSON.stringify(v));return JSON.parse(localStorage.getItem('raw.clay.tyre.cp')||'"slick"')==='wet'?'wet':'slick'}catch(e){return'slick'}}
// and either way round
function dir(v){try{if(v)localStorage.setItem('raw.clay.dir.sc',JSON.stringify(v));return JSON.parse(localStorage.getItem('raw.clay.dir.sc')||'"cw"')==='acw'?'acw':'cw'}catch(e){return'cw'}}
function drawTracks(){
  const t=track(opt.track),s=SHAPES[t.id],back=!!t.dir&&dir()==='acw',best=data.tracks.best?.[back?t.id+'r':t.id];
  for(const b of root.querySelectorAll('.trk')){const sel=b.dataset.track===t.id;b.setAttribute('aria-checked',sel);b.tabIndex=sel?0:-1}
  if($('.trackmap').dataset.id!==t.id){$('.trackmap').dataset.id=t.id;$('.trackmap').innerHTML=outline(t.id)}
  $('.f-len').textContent=s.len+' m';$('.f-sky').textContent=t.sky;$('.f-sky').hidden=!!(t.tod||t.cond);$('.f-tod').hidden=!t.tod;$('.f-cond').hidden=!t.cond;for(const b of root.querySelectorAll('[data-cond]')){const sel=b.dataset.cond===cond();b.setAttribute('aria-checked',sel);b.tabIndex=sel?0:-1}for(const b of root.querySelectorAll('[data-tod]')){const sel=b.dataset.tod===tod();b.setAttribute('aria-checked',sel);b.tabIndex=sel?0:-1}$('.f-wet').hidden=!t.tod;for(const b of root.querySelectorAll('[data-wet]')){const sel=b.dataset.wet===wet();b.setAttribute('aria-checked',sel);b.tabIndex=sel?0:-1}$('.tyrerow').hidden=!(t.cond&&cond()==='wet');for(const b of root.querySelectorAll('[data-tyre]')){const sel=b.dataset.tyre===tyre();b.setAttribute('aria-checked',sel);b.tabIndex=sel?0:-1}$('.dirrow').hidden=!t.dir;for(const b of root.querySelectorAll('[data-dir]')){const sel=b.dataset.dir===dir();b.setAttribute('aria-checked',sel);b.tabIndex=sel?0:-1}$('.trackmap').classList.toggle('back',back);$('.f-kart').textContent=opt.kart==='honda'?'Zach’s Honda':t.kart;
  const e=$('.f-best');e.textContent=best!=null?fmt(best):'No lap yet';e.classList.toggle('none',best==null);
}
function drawSettings(){
  const touch=touchy();
  for(const r of ROWS){const el=root.querySelector(`[data-row="${r.k}"]`);el.hidden=!!(r.touch&&!touch)||(root.dataset.under==='race'&&!TS(opt.track)&&(opt.track==='cp'?/^(kart|hall|mp)$/:/^(hall|mp)$/).test(r.k))||!!(r.tilt&&!tiltOk)||!!r.none;
    const opts=el.querySelectorAll('button');opts.forEach((b,i)=>{const out=r.k==='from'&&opt.track!=='cp',v=out&&opt.from==='pits'?'grid':opt[r.k],sel=r.o[i][0]===v;if(r.k==='from'&&i===2)b.hidden=out;   // only Clay Pigeon has a dummy grid to drive out of
      b.setAttribute('aria-checked',sel);b.tabIndex=sel?0:-1})}
  const fl=root.querySelector('#l-feel');fl.textContent=touch&&opt.ctl==='tilt'&&tiltOk?'Tilt feel':'Steering feel';
  $('.n-tilt').hidden=!(touch&&!tiltOk);$('.n-keys').hidden=touch;
  $('.n-full').hidden=!(touch&&/iPhone/.test(navigator.userAgent)&&!navigator.standalone);
}
function drawPause(){
  const p=data.pause;$('.p-track').textContent=track(p.track||opt.track).name;
  $('.p-lap').textContent=p.lap??'–';$('.p-time').textContent=fmt(p.time);$('.p-best').textContent=fmt(p.best);$('.p-void').hidden=!p.lapVoided;
}
/* the leaderboard: raw/homeboard.js fills it in through RawUI.board({...}) */
let boardFrom='title',onBoard=false;const B_={kart:'hire',rows:[],state:'loading',msg:'',name:''};
function setBoard(o){Object.assign(B_,{bad:false},o);if(root&&screen==='board')drawBoard()}
function boardOn(v){onBoard=v;if(root)for(const e of root.querySelectorAll('.onboard'))e.hidden=!v}
function boardNote(pos,all){if(screen==='race')say(`Leaderboard: ${nth(pos)} of ${all}`);const e=$('.r-board');if(e){e.textContent=`Leaderboard: ${nth(pos)} of ${all}`;e.hidden=false}}
/* watching a lap (raw/replay.js fills it in, a few numbers every frame) */
let rpof=1,ctlT=0;
// the buttons get out of the way of the picture, and come back at a touch
function controls(){root.classList.add('ctl');clearTimeout(ctlT);ctlT=setTimeout(()=>root.classList.remove('ctl'),3600)}
function replay(v){if(!root)return;if('place'in v){$('.rp-place').textContent=nth(v.place);$('.rp-who').textContent=v.name;$('.rp-kart').textContent=`${v.kart==='honda'?'Zach’s Honda':'TeamSport kart'}, TeamSport Bournemouth`;
    $('.rp-rows').innerHTML=(v.rows||[]).map((r,i)=>`<li class="${i+1===v.place?'on':''}"><i>${i+1}</i><span>${esc(r.n)}</span><em>${i?'+'+((r.t-v.rows[0].t)/1000).toFixed(3):fmt(r.t/1000)}</em></li>`).join('');controls()}if('of'in v){rpof=v.of;$('[data-act=nextlap]').hidden=v.of<2}
  if('cam'in v)for(const b of root.querySelectorAll('[data-rcam]')){const on=b.dataset.rcam===v.cam;b.setAttribute('aria-checked',String(on));b.tabIndex=on?0:-1}if('clock'in v){put('rc','.rp-clock',fmt(v.clock));put('rm','.rp-mph',Math.round(v.mph)+' mph')}}
const nth=n=>n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th');
function drawBoard(){const s=root.querySelector('[data-screen=board]'),q=c=>s.querySelector(c),r=B_.rows||[],lead=r[0]?.t;
  q('tbody').innerHTML=r.map((x,i)=>`<tr class="${x.me?'top':''}" style="--i:${Math.min(i,12)}"><th scope="row">${i+1}</th><td>${esc(x.n)}</td><td>${fmt(x.t/1000)}</td><td>${i?'+'+((x.t-lead)/1000).toFixed(3):'Fastest'}</td><td>${i<3?`<button type="button" class="btn watch" data-watch="${i}" aria-label="Watch ${esc(x.n)}’s lap">${B_.fetching===i?'Loading':'Watch'}</button>`:''}</td></tr>`).join('');
  q('table').hidden=!r.length;const e=q('.empty');e.hidden=!!r.length;e.textContent=B_.state==='loading'?'Loading the times':B_.state==='off'?'':'No times yet. Set a clean lap and yours is the first.';
  const m=q('.b-msg'),need=!B_.name&&B_.best;m.textContent=B_.msg||(need?'Add your name and your best lap goes on the board.':!B_.name?'This is the name that goes on the board.':'');m.classList.toggle('bad',!!B_.bad);
  const f=q('#b-name');if(document.activeElement!==f)f.value=B_.name||'';
  q('.b-best').textContent=B_.best?fmt(B_.best/1000):'No lap yet';q('.b-pos').textContent=B_.pos?`${nth(B_.pos)} of ${Math.max(B_.all||0,B_.pos)}`:B_.mine&&!B_.own?'That name has a quicker lap':'Not on it yet';
  q('.b-kart').hidden=!B_.karts;for(const b of s.querySelectorAll('[data-board]')){b.setAttribute('aria-checked',String(b.dataset.board===B_.kart))}}
function drawResults(){
  const r=data.results,laps=r.laps||[],good=laps.filter(l=>l.valid!==false),best=good.length?Math.min(...good.map(l=>l.time)):null;
  $('.r-track').textContent=track(r.track||opt.track).name;
  const bs=[0,1,2].map(i=>{const v=good.map(l=>l.sectors?.[i]).filter(x=>x!=null);return v.length?Math.min(...v):null});
  $('.sheet tbody').innerHTML=laps.map((l,i)=>{const ok=l.valid!==false,top=i===laps.findIndex(x=>x.valid!==false&&x.time===best);
    return`<tr class="${top?'top':ok?'':'void'}" style="--i:${Math.min(i,12)}"><th scope="row">${i+1}</th><td>${fmt(l.time)}</td><td>${!ok?'Not counted':top?'Best':sgn(l.time-best,3)}</td>${[0,1,2].map(j=>{const v=l.sectors?.[j];return`<td class="s${ok&&v!=null&&v===bs[j]?' quick':''}">${fmt(v)}</td>`}).join('')}</tr>`}).join('');
  $('.sheet table').hidden=!laps.length;$('.sheet .empty').hidden=!!laps.length;
  $('.r-best').textContent=fmt(best);$('.r-avg').textContent=good.length?fmt(good.reduce((a,l)=>a+l.time,0)/good.length):'–';
  $('.r-top').textContent=r.topSpeed!=null?Math.round(r.topSpeed)+' mph':'–';
}
function lapCard(d){
  const c=$('.lapcard'),ok=d.valid!==false,sec=(d.sectors||[]).slice(0,3);
  c.innerHTML=`<div class="lc-top"><span class="ln">${d.lap!=null?'Lap '+esc(d.lap):'Lap'}</span><b>${fmt(d.time)}</b>${!ok?'<span class="bad">Not counted</span>':d.delta!=null?`<span class="${d.delta<0?'faster':'slower'}">${sgn(d.delta,3)}</span>`:''}${ok&&d.isBest?'<span class="pb">Your best</span>':''}</div>`+
    (sec.length?`<div class="lc-sec">${sec.map((s,i)=>`<span class="${ok&&['best','faster','slower'].includes(s.state)?s.state:'void'}"><i>S${i+1}</i>${fmt(s.time)}</span>`).join('')}</div>`:'');
  c.hidden=false;root.classList.add('lapping');
  clearTimeout(lapTimer);
  if(d.seconds!==0)lapTimer=setTimeout(()=>{c.hidden=true;root.classList.remove('lapping')},(d.seconds||4)*1000);
}

/* ---------- in-race display ---------- */
const last={};
function put(k,sel,text){if(last[k]!==text){last[k]=text;$(sel).textContent=text}}
function hud(v){
  if(!root)return;
  if('time'in v)put('time','.h-time',v.time==null?'–':fmt(v.time));
  if('speed'in v)put('speed','.h-speed',v.speed==null?'':Math.round(v.speed)+' mph');
  if('message'in v)put('msg','.h-msg',v.message||'');
  if('delta'in v){const e=$('.delta'),t=v.delta==null?'':sgn(v.delta);if(last.delta!==t){last.delta=t;e.textContent=t;e.hidden=!t;e.className='delta '+(v.delta<0?'faster':'slower')}}
}

/* ---------- touch controls ----------
   As in the present game: the thumb can land anywhere. Brake is a slider (lands firm, push up for more, ease down to trail off). */
const input={steer:0,brake:0,throttle:0};
let pt=e=>({x:e.clientX,y:e.clientY});   // window to interface: the game sets this when the stage is turned
const P={s:null,b:null,g:null};let sx=0,by=null,bv=0,bdn=88;
const travel=()=>{const w=root.clientWidth,h=root.clientHeight;return clamp(h>w?w*.34:w*.205,116,240)*({gentle:1.3,normal:1.05,quick:.8}[opt.feel])};
function pads(){
  const s=$('.pad.steer'),b=$('.pad.brake'),g=$('.pad.gas');
  s.style.setProperty('--x',(-input.steer).toFixed(3));s.classList.toggle('on',P.s!=null);
  b.style.setProperty('--p',input.brake.toFixed(3));b.classList.toggle('on',P.b!=null);
  g.classList.toggle('on',!!input.throttle);
  emit('input',{...input});
}
function releaseAll(){const had=P.s!=null||P.b!=null||P.g!=null;P.s=P.b=P.g=null;by=null;input.steer=input.brake=input.throttle=0;if(had)pads()}
function layoutPads(){
  const tilt=opt.ctl==='tilt'&&tiltOk,man=opt.pedal==='man';
  root.classList.toggle('tilt',tilt);root.classList.toggle('manual',man);
  root.classList.toggle('nohud',!opt.hud);root.classList.toggle('onwheel',opt.hud==='wheel'&&TS(opt.track));   // only TeamSport's wheel has a screen on it
}
const at=e=>typeof pt==='function'?pt(e):{x:e.clientX,y:e.clientY};
function sides(el){const r=el.getBoundingClientRect(),a=at({clientX:r.left,clientY:r.top}),b=at({clientX:r.right,clientY:r.bottom});return{l:Math.min(a.x,b.x),r:Math.max(a.x,b.x)}}
/* the whole screen is shared out, so no touch is ever lost: steering has the left, the brake everything from there to the throttle, the throttle the rest.
   With tilting: brake left, throttle right. The newest thumb always wins, in case the phone never said that the last one had lifted */
function zone(x){
  const w=root.clientWidth,man=opt.pedal==='man';
  if(root.classList.contains('tilt'))return man&&x>w/2?'g':'b';
  if(x<w*.56)return's';
  return man&&x>(sides($('.pad.brake')).r+sides($('.pad.gas')).l)/2?'g':'b';
}
function bindTouch(){
  const t=$('.touch'),FIRM=.65,UP=62,SLACK=12;
  const brakeDown=(id,y)=>{P.b=id;by=y;bv=FIRM;bdn=clamp(root.clientHeight-y,72,110);input.brake=bv};
  t.addEventListener('pointerdown',e=>{
    if(e.pointerType==='mouse'&&!root.classList.contains('force-touch'))return;
    if(e.isPrimary)releaseAll();try{t.setPointerCapture(e.pointerId)}catch(x){}
    const{x,y}=at(e),z=zone(x);
    if(z==='b')brakeDown(e.pointerId,y);
    else if(z==='g'){P.g=e.pointerId;input.throttle=1}
    else{P.s=e.pointerId;sx=x;input.steer=0}
    pads();
  });
  t.addEventListener('pointermove',e=>{
    const{x,y}=at(e);
    if(e.pointerId===P.b){
      // a thumb that slides across from the brake to the throttle, or back, takes its pedal with it
      if(!root.classList.contains('tilt')&&zone(x-10)==='g'){P.b=null;input.brake=0;P.g=e.pointerId;input.throttle=1;pads();return}
      // push up for more, ease down to trail off. A small roll of the thumb changes nothing, and a thumb that is down always brakes a little
      const d=by-y;let v=d>0?FIRM+d/UP*(1-FIRM):FIRM+Math.min(0,d+SLACK)/bdn*FIRM;
      if(v>1){by-=(v-1)*UP/(1-FIRM);v=1}else if(v<.15){by=y+(1-.15/FIRM)*bdn+SLACK;v=.15}input.brake=v;pads()}
    else if(e.pointerId===P.g){if(!root.classList.contains('tilt')&&zone(x+10)==='b'){P.g=null;input.throttle=0;brakeDown(e.pointerId,y);pads()}}
    else if(e.pointerId===P.s){const w=travel(),d=sx-x;input.steer=clamp(d>0?d/Math.max(56,Math.min(w,sx-8)):d/w,-1,1);pads()}
  });
  const up=e=>{let hit=false;if(e.pointerId===P.s){P.s=null;input.steer=0;hit=true}if(e.pointerId===P.b){P.b=null;input.brake=0;hit=true}if(e.pointerId===P.g){P.g=null;input.throttle=0;hit=true}if(hit)pads()};
  t.addEventListener('pointerup',up);t.addEventListener('pointercancel',up);
  t.addEventListener('touchstart',e=>{if(e.cancelable)e.preventDefault()},{passive:false});   // stops the iPhone magnifier under a held thumb
  for(const k of['touchend','touchcancel'])t.addEventListener(k,e=>{if(!e.touches.length)releaseAll()});   // every thumb is off: nothing may stay pressed
}

/* ---------- menu music ----------
   music/loops.js (written by make/out.py) sets window.RAW_LOOPS={liquid:{file,start,length,title},jungle:{...},house:{...}}
   On the title screen it comes out of a PA in the hall: the same tune through a room. Elsewhere it is the record itself. */
const music=(()=>{
  let hall=null,spotAt=null,cx,out,bus,dry,direct,wet,send,conv,cur=null,src=null,el=null,gain=null,unlocked=false,turn=0,inRoom=false,offT=0,raced=false;const bufs={},dead=new Set();
  const loops=()=>window.RAW_LOOPS||{};
  const have=k=>loops()[k]&&!dead.has(k);
  const DNB=['liquid','jungle'];
  /* the venue's own radio: music/radio.js sets window.RAW_RADIO=[{file,title,plays}]. Out on the track the songs come round in a shuffled order, one after another with a
     breath between. Only one is ever held decoded. No list, or none of it loads: the drum and bass plays as before */
  let order=[],song=null,gap=0,misses=0;
  const radio=()=>(window.RAW_RADIO||[]).filter(s=>!dead.has(s.file));
  const nextSong=()=>{const all=radio();if(!all.length)return null;order=order.filter(s=>all.includes(s));
    if(!order.length){order=all.slice();for(let i=order.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[order[i],order[j]]=[order[j],order[i]]}if(order.length>1&&order[0]===song)order.push(order.shift())}
    return order.shift()};
  // out on the TeamSport track the hall's own speakers are playing: the same tune, heard from a kart (venue)
  const venue=()=>screen==='race'&&TS(opt.track);
  const wanted=()=>{if(screen==='race')raced=true;
    if(!opt.music||document.hidden||screen==='replay'||(screen==='race'&&!venue()))return null;   // a replay is for listening to the engine
    if((venue()||(cur==='radio'&&(screen==='pause'||(screen==='settings'&&from==='pause'))))&&radio().length)return'radio';   // it plays on, quietly, under the pause screen
    if(raced&&screen==='title'){turn^=1;raced=false}
    if(screen==='tracks'||screen==='results')return have('house')?'house':null;
    return[DNB[turn],DNB[turn^1],'house'].find(have)||null};
  const level=()=>screen==='pause'||(screen==='settings'&&from==='pause')?.22:.6;
  const room=()=>screen==='title'||(screen==='settings'&&from==='title')||screen==null;
  /* a dark concrete hall, about 1.2 s: a few hard reflections off the walls, then a tail that loses its top as it goes */
  function impulse(){
    const sr=cx.sampleRate,n=Math.round(sr*1.25),b=cx.createBuffer(2,n,sr);let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647*2-1;
    const early=[[.0071,.60],[.0113,.46],[.0174,.52],[.0231,.34],[.0293,.38],[.0377,.26],[.0459,.22]];
    const tail=[0,1].map(()=>{const d=new Float32Array(n);let lp=0;
      for(let i=Math.round(sr*.018);i<n;i++){const s=i/sr,a=Math.exp(-2*Math.PI*(5200*Math.exp(-s*2.4)+700)/sr);lp=a*lp+(1-a)*rnd();d[i]=lp*Math.exp(-6.9*s/1.2)*Math.min(1,(s-.018)/.02)}
      return d});
    for(let c=0;c<2;c++){const d=b.getChannelData(c);let e=0;
      for(let i=0;i<n;i++){d[i]=tail[c][i]+.4*tail[c^1][i];e+=d[i]*d[i]}     // only slightly wider than one speaker
      const k=.9/Math.sqrt(e);for(let i=0;i<n;i++)d[i]*=k;
      for(const[time,v]of early){const i=Math.round(sr*time*(c?1.13:1));d[i]+=v*.42*(((i>>3)&1)?-1:1)}}
    return b;
  }
  /* the whole building, from down on the track: no edge to it at all, just a long dark bloom */
  function hallImpulse(){const big=opt.track==='wh',pre=big?.075:0,tail=big?3.2:2.5,sr=cx.sampleRate,n=Math.round(sr*(big?3.6:2.7)),b=cx.createBuffer(2,n,sr);let seed=11;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647*2-1;
    for(let c=0;c<2;c++){const d=b.getChannelData(c);let lp=0,e=0;for(let i=Math.round(pre*sr);i<n;i++){const s=i/sr-pre,a=Math.exp(-2*Math.PI*(1700*Math.exp(-s*1.5)+240)/sr);lp=a*lp+(1-a)*rnd();d[i]=lp*Math.exp(-6.9*s/tail)*Math.min(1,s/(big?.07:.045))}
      for(let i=0;i<n;i++)e+=d[i]*d[i];const k=.95/Math.sqrt(e);for(let i=0;i<n;i++)d[i]*=k}return b}
  function makeHall(){const low=node('BiquadFilter',{type:'lowpass',frequency:900,Q:.55}),low2=node('BiquadFilter',{type:'lowpass',frequency:2200,Q:.5}),bass=node('BiquadFilter',{type:'lowshelf',frequency:125,gain:5.5}),mud=node('BiquadFilter',{type:'peaking',frequency:340,Q:.8,gain:-3}),cut=node('BiquadFilter',{type:'highpass',frequency:38}),near=node('Gain',{gain:.34}),far=node('Gain',{gain:opt.track==='wh'?.52:.80}),end=node('Gain',{gain:0}),c=cx.createConvolver();
    c.normalize=false;c.buffer=hallImpulse();bus.connect(cut);cut.connect(low);low.connect(low2);low2.connect(mud);mud.connect(bass);bass.connect(near);near.connect(end);bass.connect(c);c.connect(far);far.connect(end);end.connect(out);return{low,end,in:cut}}
  const node=(type,o)=>{const x=cx['create'+type]();for(const k in o){if(x[k]?.value!==undefined)x[k].value=o[k];else x[k]=o[k]}return x};
  function graph(){
    cx=new(window.AudioContext||window.webkitAudioContext)();
    out=node('Gain',{gain:1});out.connect(cx.destination);
    bus=node('Gain',{gain:1});                                  // every tune plays into here
    dry=node('BiquadFilter',{type:'lowpass',frequency:18000});direct=node('Gain',{gain:1});bus.connect(dry);dry.connect(direct);direct.connect(out);
    // the room: a little of the speaker straight to the ear, most of it off the walls
    const air=node('BiquadFilter',{type:'lowpass',frequency:4600,Q:.5}),bloom=node('BiquadFilter',{type:'lowshelf',frequency:160,gain:3.5}),lows=node('BiquadFilter',{type:'highpass',frequency:42});
    send=node('Gain',{gain:0});wet=node('Gain',{gain:0});conv=cx.createConvolver();conv.normalize=false;conv.buffer=impulse();
    bus.connect(lows);lows.connect(air);air.connect(bloom);
    const near=node('Gain',{gain:.42});bloom.connect(near);near.connect(wet);
    bloom.connect(send);const tail=node('Gain',{gain:.62});conv.connect(tail);tail.connect(wet);wet.connect(out);
    inRoom=false;
  }
  const VENUE={low:.18,normal:.36,high:.55,max:.78},hallVol=()=>VENUE[opt.hall]??VENUE.normal;   // how loud the hall's speakers are against the kart (Settings, Music on track)
  function place(now){
    const r=room(),t=cx.currentTime,k=now?.01:.35;
    const ve=venue();if(ve&&!hall)hall=makeHall();if(hall)hall.end.gain.setTargetAtTime(ve?hallVol()*(spotAt?.g??1):0,t,ve?.5:.15);
    direct.gain.setTargetAtTime(r||ve?0:cur==='radio'?Math.min(2,hallVol()/VENUE.normal):1,t,k);wet.gain.setTargetAtTime(r?.52:0,t,k);   // as loud as the record, not louder
    dry.frequency.setTargetAtTime(level()<.5?700:18000,t,.1);
    if(r===inRoom)return;inRoom=r;clearTimeout(offT);
    // one convolver, and only running while the room is heard
    if(r){try{send.disconnect()}catch(e){}send.connect(conv);send.gain.setTargetAtTime(1,t,.05)}
    else{send.gain.setTargetAtTime(0,t,.4);offT=setTimeout(()=>{if(!inRoom)try{send.disconnect()}catch(e){}},2600)}
  }
  function playing(k){const n=$('.playing');n.hidden=!k||screen==='race';if(k)n.querySelector('span').textContent=(k==='radio'?song?.title:loops()[k].title)||''}
  // going into a race the tune is pulled down under the engine; between menus it changes quickly
  function stop(){const slow=screen==='race';clearTimeout(gap);if(src){const s=src,g=gain;src=null;s.onended=null;g.gain.setTargetAtTime(0,cx.currentTime,slow?.3:.08);setTimeout(()=>{try{for(const n of s.run||[s])n.stop();s.disconnect();g.disconnect()}catch(e){}},slow?1600:500)}if(el){el.pause();el=null}cur=null;playing(null)}
  async function tune(){   // the next song on the radio
    const s=nextSong();cur='radio';if(!s){cur=null;music.follow();return}
    try{
      for(const o in bufs)delete bufs[o];
      const b=await fetch('raw/ui/'+s.file).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(b=>new Promise((y,n)=>cx.decodeAudioData(b,y,n)));
      if(cur!=='radio'||src)return;song=s;misses=0;
      const g=cx.createGain(),t0=cx.currentTime+.05,run=[...Array(s.plays||1)].map((_,i)=>{const n=cx.createBufferSource();n.buffer=b;n.connect(g);n.start(t0+i*(s.join||b.duration));return n}),n=run.at(-1);   // a short song is played twice, the second coming in on the bar as the first dies away
      g.gain.value=0;g.connect(bus);gain=g;src=n;n.run=run;
      n.onended=()=>{if(src!==n)return;src=null;n.disconnect();g.disconnect();if(cur==='radio')gap=setTimeout(()=>{if(cur==='radio'&&!src)tune()},900)};
      g.gain.setTargetAtTime(level(),cx.currentTime,.12);playing('radio');
    }catch(e){dead.add(s.file);if(cur!=='radio')return;if(++misses<40)tune();else{cur=null;music.follow()}}
  }
  async function start(k){
    if(k==='radio')return tune();
    cur=k;const L=loops()[k];
    if(location.protocol==='file:'){el=new Audio('raw/ui/'+L.file);el.loop=true;el.volume=level();el.onerror=()=>{dead.add(k);if(cur===k)stop()};el.play().then(()=>playing(k),()=>{});return}
    try{
      for(const o in bufs)if(o!==k)delete bufs[o];     // a decoded tune is some 25 MB: keep one
      bufs[k]??=fetch('raw/ui/'+L.file).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(b=>new Promise((y,n)=>cx.decodeAudioData(b,y,n)));
      const b=await bufs[k];if(cur!==k||src)return;
      const s=cx.createBufferSource();s.buffer=b;s.loop=true;s.loopStart=L.start;s.loopEnd=L.start+L.length;
      const g=cx.createGain();g.gain.value=0;s.connect(g);g.connect(bus);gain=g;src=s;s.start(0,L.start);g.gain.setTargetAtTime(level(),cx.currentTime,.12);playing(k);
    }catch(e){delete bufs[k];dead.add(k);if(cur===k){cur=null;playing(null)}}
  }
  return{
    unlock(){if(unlocked&&cx?.state==='running')return;if(!(window.AudioContext||window.webkitAudioContext))return;
      if(!cx){graph();place(true)}cx.resume?.();unlocked=true;this.follow()},
    follow(){if(!unlocked)return;const k=wanted();
      place();
      if(k===cur){if(src)gain.gain.setTargetAtTime(level(),cx.currentTime,.12);if(el)el.volume=level();return}
      stop();if(k)start(k)},
    /* where the kart is: open 0..1 (out in the main hall), up (on the upstairs deck). Under the deck the music is duller and quieter. near 0..1: how close to the speakers, which hang by the start and finish straight */
    spot(g,f){if(spotAt&&Math.abs(spotAt.g-g)<.02&&Math.abs(spotAt.f-f)<20)return;spotAt={g,f};if(hall&&venue()){const t=cx.currentTime;hall.low.frequency.setTargetAtTime(f,t,.35);hall.end.gain.setTargetAtTime(hallVol()*g,t,.35)}},
    get current(){return cur},
    get song(){return cur==='radio'?song:null},
    get context(){return cx||null},
    get room(){return inRoom}
  };
})();

/* ---------- settings ---------- */
function setOpt(k,v,quiet){
  if(!(k in DEF))throw new Error('RawUI: no setting called '+k);
  const row=ROWS.find(r=>r.k===k);if(row&&!row.o.some(o=>o[0]===v))throw new Error(`RawUI: ${k} cannot be ${v}`);
  if(opt[k]===v)return;opt[k]=v;store.set(k,v);if(k==='track'&&root)root.dataset.track=v;
  if(root){if(screen==='settings')drawSettings();if(screen==='tracks'&&k==='track')drawTracks();layoutPads();music.follow()}
  if(!quiet)emit('setting',{key:k,value:v});
}

/* ---------- actions, keyboard ---------- */
function act(a){
  if(ONLY&&a==='tracks')a='start';
  if(a==='tracks')show('tracks');
  else if(a==='title')show('title');
  else if(a==='settings')show('settings');
  else if(a==='board')show('board');
  else if(a==='unboard')show(boardFrom);
  else if(a==='unwatch')show('board');
  else if(a==='nextlap')emit('watch',{next:true});
  else if(a==='camera'){const was=screen;show('camera');emit('camera',{from:was})}
  else if(a==='back'){show(from==='settings'?'title':from);const b=root.querySelector(`.screen[data-screen="${screen}"] [data-act="settings"]`);b?.focus({preventScroll:true})}
  else if(a==='start'){emit('start',{track:screen==='results'?data.results.track||opt.track:opt.track,settings:{...opt}});for(const k in last)delete last[k];show('race')}
  else if(a==='resume'){show('race');emit('resume')}
  else if(a==='restart'){for(const k in last)delete last[k];show('race');emit('restart');startCard()}
  else if(a==='quit'){show('title');emit('quit')}
  else if(a==='pause'){if(screen==='race'){emit('pause');if(screen==='race')show('pause')}}
  else if(a==='eye'){setOpt('hud',opt.hud?false:'wheel')}
}
function onClick(e){
  const b=e.target.closest('button');if(!b||!root.contains(b))return;
  music.unlock();
  if(b.dataset.track){const same=opt.track===b.dataset.track;setOpt('track',b.dataset.track,true);drawTracks();b.focus({preventScroll:true});if(!same)emit('track',{id:opt.track})}
  else if(b.dataset.tod){tod(b.dataset.tod);drawTracks()}
  else if(b.dataset.dir){dir(b.dataset.dir);drawTracks()}
  else if(b.dataset.cond){cond(b.dataset.cond);emit('best',{});drawTracks()}
  else if(b.dataset.wet){wet(b.dataset.wet);emit('best',{});drawTracks()}
  else if(b.dataset.tyre){tyre(b.dataset.tyre);emit('best',{});drawTracks()}
  else if(b.dataset.k){const r=ROWS.find(r=>r.k===b.dataset.k);setOpt(r.k,r.o[+b.dataset.i][0])}
  else if(b.dataset.watch!=null)emit('watch',{i:+b.dataset.watch})
  else if(b.dataset.rcam)emit('replaycam',{cam:b.dataset.rcam})
  else if(b.dataset.act){act(b.dataset.act)}
  else if(b.dataset.board){B_.kart=b.dataset.board;emit('board',{kart:B_.kart})}
}
const visible=el=>!el.closest('[hidden]')&&el.getClientRects().length;
function onKey(e){
  if(e.defaultPrevented||e.metaKey||e.ctrlKey||e.altKey||e.target.matches?.('input'))return;
  const k=e.key;music.unlock();
  if(screen==='race'){   // the driving keys belong to the game
    if(e.repeat)return;
    if(k==='p'||k==='P'||k==='Escape'){act('pause');e.preventDefault()}
    else if(k==='h'||k==='H')act('eye');
    else if(k==='r'||k==='R')act('restart');
    return}
  if(k==='Escape'||((k==='p'||k==='P')&&screen==='pause')){
    const a={tracks:'title',settings:'back',pause:'resume',results:'title',board:'unboard',replay:'unwatch'}[screen];if(screen==='camera'){root.querySelector('[data-do=back]')?.click();e.preventDefault()}else if(a){act(a);e.preventDefault()}return}
  if(!k.startsWith('Arrow')||screen==='camera')return;
  const sec=root.querySelector(`.screen[data-screen="${screen}"]`),f=document.activeElement,dir=k==='ArrowRight'||k==='ArrowDown'?1:-1,side=k==='ArrowLeft'||k==='ArrowRight';
  if(f?.matches?.('.sheet')&&!side)return;
  e.preventDefault();
  if(side&&f?.dataset?.k){const g=[...f.parentElement.children],n=g[clamp(g.indexOf(f)+dir,0,g.length-1)];n.click();n.focus();return}
  if(f?.dataset?.track){const i=TRACKS.findIndex(t=>t.id===f.dataset.track),n=i+dir;
    if(n>=0&&n<TRACKS.length){const b=sec.querySelector(`[data-track="${TRACKS[n].id}"]`);b.click();return}}
  // one stop per group: the chosen option stands for its row
  const list=[...sec.querySelectorAll('button,.sheet')].filter(el=>visible(el)&&el.tabIndex>=0||el===f);
  const i=list.indexOf(f);(list[i<0?0:(i+dir+list.length)%list.length])?.focus();
}

/* ---------- camera chrome and footage ---------- */
const t0=performance.now();let tick=0;
function timecode(){const t=(performance.now()-t0)/1000,p=n=>String(Math.floor(n)).padStart(2,'0');$('.tc').textContent=`${p(t/3600)}:${p(t/60%60)}:${p(t%60)}:${p(t*25%25)}`}
function footage(){
  const v=$('.backdrop video'),menu=screen!=='race'&&screen!=='pause'&&screen!=='camera'&&!(screen==='settings'&&from==='pause');
  if(v.src){if(menu&&!calm.matches&&!document.hidden)v.play().then(()=>{v.hidden=false},()=>{});else v.pause()}
  clearInterval(tick);tick=0;
  if(screen&&screen!=='race'&&!document.hidden){timecode();if(!calm.matches)tick=setInterval(timecode,40)}
}
function setScene(on){if(root)root.dataset.scene=on?'live':''}
function setVideo(url){if(!root)mount();const v=$('.backdrop video');v.hidden=true;if(url)v.src=url;else v.removeAttribute('src');footage()}

function mount(el=document.body){
  if(root)return api;
  root=document.createElement('div');root.id='raw-ui';root.innerHTML=markup();el.appendChild(root);$=s=>root.querySelector(s);
  document.title=`${NAME.name}: ${NAME.sub}`;
  root.addEventListener('click',onClick);addEventListener('keydown',onKey);
  // focus rings only for people using keys: a tap or a click puts them away
  addEventListener('keydown',e=>{if(e.key==='Tab'||e.key.startsWith('Arrow')||e.key==='Enter'||e.key==='Escape')root.classList.add('kb')},{capture:true});
  addEventListener('pointerdown',()=>root.classList.remove('kb'),{capture:true});
  root.dataset.track=opt.track;
  addEventListener('pointerup',()=>music.unlock(),{capture:true});
  root.addEventListener('pointerdown',()=>{if(screen==='replay')controls()});root.addEventListener('pointermove',e=>{if(screen==='replay'&&e.pointerType==='mouse')controls()});root.addEventListener('focusin',()=>{if(screen==='replay')controls()});
  addEventListener('blur',releaseAll);
  document.addEventListener('visibilitychange',()=>{if(document.hidden){releaseAll();if(screen==='race')act('pause')}footage();music.follow()});
  for(const k of['selectstart','contextmenu'])root.addEventListener(k,e=>{if(!e.target.matches?.('input'))e.preventDefault()});
  navigator.getBattery?.().then(b=>{const f=()=>$('.batt').style.setProperty('--b',b.level);f();b.addEventListener('levelchange',f)},()=>{});
  // the name box: its keys are for typing, not driving
  {const f=$('.b-form'),i=$('#b-name');for(const k of['keydown','keyup','keypress'])i.addEventListener(k,e=>e.stopPropagation());f.addEventListener('submit',e=>{e.preventDefault();i.blur();emit('boardname',{name:i.value})})}
  boardOn(onBoard);bindTouch();layoutPads();
  return api;
}
const api={name:`${NAME.name}: ${NAME.sub}`,mount,show,hud,on,off,setVideo,driver,setScene,replay,board:setBoard,boardOn,boardNote,
  setTilt(ok){tiltOk=!!ok;if(root){layoutPads();if(screen==='settings')drawSettings()}},
  get screen(){return screen},
  setPointMap(f){pt=f},
  setGrid(ok){const r=ROWS.find(r=>r.k==='from');r.none=!ok;if(screen==='settings')drawSettings()},
  setBest(b){data.tracks.best=b;if(screen==='title')drawTitle();if(screen==='tracks')drawTracks()},
  get input(){return{...input}},
  settings:{get:k=>k==null?{...opt}:opt[k],set:(k,v)=>setOpt(k,v)},
  music};
window.RawUI=api;
})();
