// Each circuit has a helmet camera of its own, and South Coast one for the day and one for after dark. TeamSport's lives in helmet/helmet.js and is set up for a dim hall: a slow shutter, a soft wide-open lens, noise in the shadows.
// Out in daylight the same little camera does the opposite: a shutter of two or three thousandths, a small sharp picture, hard contrast, strong sharpening, hardly any noise. The numbers below are where each camera starts; the Camera screen moves them and remembers each circuit's apart (ui/camera.js)
import {DIAL as HALL} from '../helmet/helmet.js';
const get=(k,d)=>{try{return JSON.parse(localStorage.getItem('raw.clay.'+k)??'null')??d}catch(e){return d}},track=get('track','cp'),night=track==='sc'&&get('time.sc','night')!=='day';
export const WHERE=track==='sc'?night?'sc.night':'sc.day':'cp';
// where it sits is matched to Zach's own film of the Honda at Clay: low, close behind the wheel, looking along the road (outdoor.js, mount)
const DAY={tilt:0,high:0,vig:.10,fringe:.14,centre:.72,soft:.12,glare:.55,smudge:.10,blur:1,edgeblur:.10,shake:1.35,neck:1.45,wobble:.8,ev:.796,auto:.30,punch:1.18,sat:1.06,warm:.03,grain:.045,gsize:.20,noise:.18,sharp:2.3,crush:.45};
const SET={cp:DAY,'sc.day':{...DAY,sat:1.0,punch:1.12,warm:.0},'sc.night':{tilt:0,high:0}};   // after dark South Coast keeps the hall's camera until its own film says otherwise
export const SHUTTER={cp:.0030,'sc.day':.0036}[WHERE];
export const DIAL=Object.fromEntries(Object.entries(HALL).map(([k,[n,v,a,b]])=>[k,[n,SET[WHERE][k]??v,a,b]]));
