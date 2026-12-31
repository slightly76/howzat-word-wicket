import { BOWLING_STYLES, type BowlingStyle } from '../game/bowling';

export type Position = {x:number;y:number};
type Profile = {startX:number;approachMs:number;flightMs:number;bounceT:number;bounceY:number;loft:number;drift:number;turn:number;strides:number};
// Base milliseconds; the stadium applies the shared shot-motion scale.
// Medium retains the original approach and flight duration.
export const DELIVERY_PROFILES:Record<BowlingStyle,Profile>={
  medium:{startX:74,approachMs:270,flightMs:345,bounceT:.53,bounceY:85,loft:3,drift:0,turn:0,strides:2},
  fast:{startX:38,approachMs:230,flightMs:215,bounceT:.60,bounceY:87,loft:1,drift:0,turn:0,strides:4},
  swing:{startX:68,approachMs:270,flightMs:400,bounceT:.60,bounceY:76,loft:3,drift:-9,turn:0,strides:3},
  spin:{startX:86,approachMs:220,flightMs:650,bounceT:.67,bounceY:85,loft:41,drift:0,turn:10,strides:1},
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

export function deliveryFlight(style:BowlingStyle,progress:number,target:Position){
  const spec=DELIVERY_PROFILES[style],t=clamp(progress),before=t<spec.bounceT;
  const phase=before?t/spec.bounceT:(t-spec.bounceT)/(1-spec.bounceT);
  const x=mix(RELEASE.x,target.x,t);
  // The side-on camera projects lateral movement onto pitch depth. A
  // drifting shadow distinguishes sideways swing/turn from a high lob.
  const bounceDepth=spec.bounceY+2-87;
  const shadowY=before?87+bounceDepth*Math.sin(Math.PI*phase/2):mix(87+bounceDepth,87,phase)+spec.turn*Math.sin(Math.PI*phase)*.75;
  const y=before?mix(RELEASE.y,spec.bounceY,phase)-spec.loft*4*phase*(1-phase)+spec.drift*Math.sin(Math.PI*phase)*(1-phase)
    :mix(spec.bounceY,target.y,phase)-5*Math.sin(Math.PI*phase)+spec.turn*Math.sin(Math.PI*phase)*.7;
  return {x,y,shadowY,bounced:!before};
}

export function deliveryDurationDelta(style:BowlingStyle):number{
  const total=(profile:Profile)=>profile.approachMs+profile.flightMs;
  return total(DELIVERY_PROFILES[style])-total(DELIVERY_PROFILES.medium);
}

export function deliveryPreviewStyle(value:string|null):BowlingStyle|undefined {
  return BOWLING_STYLES.find(style=>value===`delivery-${style}`);
}
