// Each circuit has a helmet camera of its own, and South Coast one for the day and one for after dark. TeamSport's lives in helmet/helmet.js and is set up for a dim hall: a slow shutter, a soft wide-open lens, noise in the shadows.
// Out in daylight the same little camera does the opposite: a shutter of two or three thousandths, a small sharp picture, hard contrast, strong sharpening, hardly any noise. The numbers below are where each camera starts; the Camera screen moves them and remembers each circuit's apart (ui/camera.js)
import {DIAL as HALL} from '../helmet/helmet.js';
import {COND} from './conditions.js';
const get=(k,d)=>{try{return JSON.parse(localStorage.getItem('raw.clay.'+k)??'null')??d}catch(e){return d}},track=get('track','cp'),night=track==='sc'&&get('time.sc','night')!=='day';
// a second camera to choose (Settings, Camera): the little action camera as people know it. Wider and more bent, a hard sharp middle with the edges left soft and fringed, a fast shutter by day, punchy and a touch cool, exposure that is always catching up
export const CAM=get('cam','classic')==='action'?1:0;
export const WHERE=track==='sc'?night?'sc.night':'sc.day':'cp';
// where it sits is matched to Zach's own film of the Honda at Clay: low, close behind the wheel, looking along the road (outdoor.js, mount)
const DAY={tilt:0,high:0,vig:.10,fringe:.14,centre:.72,soft:.12,glare:.55,smudge:.10,blur:1,edgeblur:.10,shake:1.35,neck:1.45,wobble:.8,ev:.796,auto:.30,punch:1.18,sat:1.06,warm:.03,grain:.045,gsize:.20,noise:.18,sharp:1.6,crush:.45,clear:.5};
const SET={cp:{...DAY,vig:.07,blur:.85,sharp:1.0,crush:.7,soft:.30,noise:.10,grain:.022,punch:1.10,warm:.0},'sc.day':{...DAY,sat:1.0,punch:1.12,warm:.0},'sc.night':{tilt:0,high:0,vig:.35,fringe:.22,centre:.66,soft:.30,glare:1.3,smudge:.35,blur:.8,edgeblur:.25,shake:1.35,neck:1.45,wobble:.8,noise:.85,grain:.22,sharp:1.5,clear:.45,crush:.8,punch:1.12,sat:1.08}};   // after dark: there is no film of South Coast at night, so these are what a small camera does under floodlights: a longer shutter than by day but half the hall's, noise in the shadows, soft
export const SHUTTER={cp:.0030,'sc.day':.0036,'sc.night':.0065}[WHERE];
// Clay in other weather (conditions.js): what each does to the camera's settings, over Clay's own
const AIR={fog:{sat:.92,punch:1.02,glare:.75,soft:.36,noise:.16},grey:{sat:1.0,punch:1.08},dry:{sat:1.02,punch:1.10,glare:.60},low:{sat:1.02,punch:1.12,glare:.95,smudge:.22},wet:{sat:.94,punch:1.08,glare:.85,soft:.40,smudge:.30,noise:.20},bright:{ev:1.05,auto:.20,sat:.94,punch:1.0,crush:.55,blur:.45,glare:.80,smudge:.14,noise:.04,grain:.016,vig:.04,warm:.01}}[COND]||{};
const ACT=CAM?{view:1.12,lens:1.02,centre:.50,soft:.62,fringe:.40,vig:.20,edgeblur:.55,sharp:1.35,crush:.30,auto:.62,wobble:1.5,smudge:.16,...(night?{ev:.52,blur:1.0,noise:1.1,grain:.26,punch:1.16,sat:.98,glare:1.5}:{blur:.30,noise:.06,grain:.012,punch:1.26,sat:1.14,warm:-.03,glare:.50})}:{};
// and on a bright day the action camera holds the same pale picture instead of its own punch and colour
if(CAM&&COND==='bright')Object.assign(ACT,{ev:.98,auto:.30,punch:1.10,sat:.96,warm:0,vig:.12,blur:.25});
export const DIAL=Object.fromEntries(Object.entries(HALL).map(([k,[n,v,a,b]])=>[k,[n,ACT[k]??AIR[k]??SET[WHERE][k]??v,a,b]]));
// the last step of the picture, per circuit, from its own films.
// hue: more (or less) colour in what is red, green, blue; then how much lighter or darker the greens. tone: middle greys up, bright things up, dark things down, the black level. gain: white balance
export const GRADE={
  cp:{hue:[.55,.02,.14,0],tone:[.38,.45,.44,.005],gain:[1.030,.996,.945],grass:[-.07,-.08,.06]},
  'sc.day':{hue:[0,-.14,0,.0],tone:[.02,-.24,-.12,.032],gain:[.944,.968,.984]},
  'sc.night':{hue:[0,0,0,0],tone:[0,0,0,.015],gain:[.972,.980,.970],lamp:[.42,.34,.022]},   // lamp: how soft the top end is, how much colour lit grass loses, the lamps' streak
}[WHERE];
const AIRG={fog:{hue:[.20,-.05,0,0],tone:[.10,.10,.10,.030],gain:[.985,.990,1.0],grass:[0,0,0]},grey:{hue:[.35,0,.05,0],tone:[.22,.25,.25,.018],gain:[1.0,.992,.980],grass:[-.02,-.02,0]},dry:{hue:[.45,0,.12,0],tone:[.30,.40,.36,.010],gain:[1.02,.996,.955],grass:[0,0,0]},low:{hue:[.40,0,.10,0],tone:[.26,.35,.22,.012],gain:[1.015,.996,.965],grass:[0,-.03,0]},wet:{hue:[.30,-.05,0,0],tone:[.14,.20,.20,.022],gain:[.985,.992,1.0],grass:[-.02,-.02,0]},bright:{hue:[.10,-.08,0,0],tone:[.18,.04,.07,.008],gain:[.958,.955,.952],grass:[-.12,-.105,-.20],lamp:[.10,.04,0]}};if(AIRG[COND])Object.assign(GRADE,AIRG[COND]);
