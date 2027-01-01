import type { Position } from './deliveryMotion';
import type { ShotVisual } from './shotVisual';
import type { WordLength } from '../game/words';

export const STROKES=['straight-drive','cover-drive','square-cut','pull','leg-glance','lofted-drive'] as const;
export type Stroke=typeof STROKES[number];
type StrokeProfile={exit:Position;lane:number;mirror:boolean;followAngle:number;gripX:number;gripY:number};
export const STROKE_PROFILES:Record<Stroke,StrokeProfile>={
  'straight-drive':{exit:{x:-12,y:86},lane:0,mirror:true,followAngle:72,gripX:-3,gripY:-8},
  'cover-drive':{exit:{x:-12,y:48},lane:-9,mirror:true,followAngle:96,gripX:-1,gripY:-10},
  'square-cut':{exit:{x:332,y:48},lane:-9,mirror:false,followAngle:130,gripX:4,gripY:-3},
  pull:{exit:{x:-12,y:113},lane:7,mirror:true,followAngle:155,gripX:5,gripY:-4},
  'leg-glance':{exit:{x:332,y:109},lane:7,mirror:false,followAngle:35,gripX:2,gripY:-1},
  'lofted-drive':{exit:{x:-12,y:76},lane:-4,mirror:true,followAngle:165,gripX:-2,gripY:-11},
};
const groundByLength:Record<WordLength,readonly Stroke[]>={
  4:['square-cut','pull','leg-glance'],
  5:['straight-drive','cover-drive','square-cut','pull','leg-glance'],
  6:['straight-drive','cover-drive','leg-glance'],
};
const powerByLength:Record<WordLength,readonly Stroke[]>={
  4:['pull','square-cut'],
  5:['lofted-drive','pull','cover-drive'],
  6:['lofted-drive','straight-drive'],
};
export function eligibleStrokes(visual:ShotVisual,length:WordLength):readonly Stroke[]{
  switch(visual){
    case 'single':case 'double':case 'fielded':case 'ground-four':return groundByLength[length];
    case 'aerial-six':case 'car-park-six':return powerByLength[length];
    case 'caught-field':return [...new Set([...groundByLength[length],...powerByLength[length]])];
    case 'caught-bowled':return ['straight-drive'];
    default:return [];
  }
}
/** Cosmetic selection only. Edges, leaves, appeals, bowled and LBW retain their own reactions. */
export function chooseStroke(visual:ShotVisual,length:WordLength,random:()=>number,preferred?:Stroke):Stroke|undefined{
  const choices=eligibleStrokes(visual,length);
  if(!choices.length)return undefined;
  if(preferred&&choices.includes(preferred))return preferred;
  if(choices.length===1)return choices[0];
  return choices[Math.min(choices.length-1,Math.max(0,Math.floor(random()*choices.length)))];
}
export function strokePreview(value:string|null):Stroke|undefined{
  return STROKES.find(stroke=>stroke===value);
}
export const SHOT_EXIT_MS=230;
export const CAUGHT_EXIT_MS=250;
/** The wicket camera follows a projected ground line; height is separate
 * from that line, so a cover drive can recede into the field without
 * looking like a six. All endpoints leave the camera horizontally. */
export function strokeFlight(stroke:Stroke,visual:ShotVisual,contact:Position,progress:number){
  const u=Math.min(1,Math.max(0,progress)),spec=STROKE_PROFILES[stroke];
  const airborne=visual==='aerial-six'||visual==='car-park-six'||visual==='caught-field';
  const shadowY=87+(spec.exit.y-87)*u;
  const arc=airborne?(visual==='caught-field'?21:35):3;
  const endHeight=airborne?(visual==='caught-field'?16:35):0;
  const height=(87-contact.y)*(1-u)+endHeight*u+arc*Math.sin(Math.PI*u);
  return {x:contact.x+(spec.exit.x-contact.x)*u,y:shadowY-height,shadowY};
}
export const outfieldView=(stroke?:Stroke)=>stroke?{mirror:STROKE_PROFILES[stroke].mirror,lane:STROKE_PROFILES[stroke].lane}:{mirror:false,lane:0};
