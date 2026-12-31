import { BOWLING_STYLES, type BowlingStyle } from '../game/bowling';
import type { WordLength } from '../game/words';

export type Position = {x:number;y:number};
type Profile = {startX:number;approachMs:number;flightMs:number;loft:number;drift:number;turn:number;strides:number};
// Base milliseconds; the stadium applies the shared shot-motion scale.
// Medium retains the original approach and flight duration.
export const DELIVERY_PROFILES:Record<BowlingStyle,Profile>={
  medium:{startX:68,approachMs:270,flightMs:345,loft:3,drift:0,turn:0,strides:2},
  fast:{startX:38,approachMs:230,flightMs:215,loft:1,drift:0,turn:0,strides:4},
  swing:{startX:68,approachMs:270,flightMs:400,loft:3,drift:-9,turn:0,strides:3},
  spin:{startX:78,approachMs:220,flightMs:650,loft:41,drift:0,turn:10,strides:1},
};
export const RELEASE:Position={x:103,y:54};
const clamp=(t:number)=>Math.max(0,Math.min(1,t));
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
export type BowlingAction='rest'|'run'|'windup'|'release'|'follow';

export function approachPose(style:BowlingStyle,progress:number){
  const spec=DELIVERY_PROFILES[style],t=clamp(progress);
  const action:BowlingAction=t===1?'release':t===0?'rest':t>.76?'windup':'run';
  const frame=t>0&&t<.76?1+(Math.floor(t*spec.strides*2)%2):0;
  return {x:mix(spec.startX,96,t),y:79-(action==='run'?Math.round(2*Math.sin(t*Math.PI*spec.strides)**2):0),action,frame};
}

/** Length is independent of bowling style. These are the approved side-on
 * bounce positions and contact heights for a four-, five- or six-letter word. */
export const DELIVERY_LENGTHS:Record<WordLength,{bounceX:number;contactY:number;rise:number}> = {
  4:{bounceX:146,contactY:70,rise:5},
  5:{bounceX:177,contactY:79,rise:2},
  6:{bounceX:214,contactY:84,rise:.6},
};
export const STRIKE_X=220;
export const NON_STRIKER_ORIGIN:Position={x:86,y:92};
export const STRIKER_ORIGIN:Position={x:228,y:79};
export function deliveryTarget(length:WordLength,lbw=false):Position{
  return {x:STRIKE_X,y:lbw?Math.max(82,DELIVERY_LENGTHS[length].contactY):DELIVERY_LENGTHS[length].contactY};
}
export function bounceProgress(length:WordLength,target:Position):number{
  return (DELIVERY_LENGTHS[length].bounceX-RELEASE.x)/(target.x-RELEASE.x);
}
export function deliveryFlight(style:BowlingStyle,progress:number,target:Position,length:WordLength=5){
  const spec=DELIVERY_PROFILES[style],t=clamp(progress),bounceT=bounceProgress(length,target),before=t<bounceT;
  const phase=before?t/bounceT:(t-bounceT)/(1-bounceT);
  const x=mix(RELEASE.x,target.x,t);
  const turnScale=Math.min(1,(target.x-DELIVERY_LENGTHS[length].bounceX)/35);
  // Swing approaches with a curved path; spin's lateral turn begins only
  // after the bounce. Both return to the outcome-specific contact point.
  const shadowY=before?87+spec.drift*Math.sin(Math.PI*phase):87+spec.turn*Math.sin(Math.PI*phase)*.75*turnScale;
  const y=before?mix(RELEASE.y,85,phase)-spec.loft*4*phase*(1-phase)+spec.drift*Math.sin(Math.PI*phase)*(1-phase)
    :mix(85,target.y,phase)-DELIVERY_LENGTHS[length].rise*Math.sin(Math.PI*phase)+spec.turn*Math.sin(Math.PI*phase)*.12*turnScale;
  return {x,y,shadowY,bounced:!before};
}

export function deliveryDurationDelta(style:BowlingStyle):number{
  const total=(profile:Profile)=>profile.approachMs+profile.flightMs;
  return total(DELIVERY_PROFILES[style])-total(DELIVERY_PROFILES.medium);
}

export function deliveryPreviewStyle(value:string|null):BowlingStyle|undefined {
  return BOWLING_STYLES.find(style=>value===`delivery-${style}`);
}
