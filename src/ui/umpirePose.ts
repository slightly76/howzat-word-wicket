export type Point = readonly [number,number];
export const FOUR_SHOULDER:Point=[25,26];
export const FOUR_SIGNAL_MS=950;

type Angles = readonly [number,number];
const rest:Angles=[115,90];
const outward:Angles=[170,168];
const across:Angles=[35,-22];
const poses = [
  {time:0,angles:rest},
  {time:.16,angles:outward},
  {time:.38,angles:across},
  {time:.60,angles:outward},
  {time:.82,angles:across},
  {time:1,angles:rest},
] as const;
const upperLength=6.7, forearmLength=7.3;

function pointFrom(origin:Point,length:number,degrees:number):Point {
  const angle=degrees*Math.PI/180;
  return [origin[0]+length*Math.cos(angle),origin[1]+length*Math.sin(angle)];
}
const pixel=([x,y]:Point):Point=>[Math.round(x),Math.round(y)];

/** Sweep across the chest twice using continuous, fixed-length arm segments.
 * Round only the final points; interpolating the wrist independently used to
 * collapse or stretch the elbow as the hand passed the torso. */
export function fourSignalPose(progress:number):{elbow:Point;hand:Point}{
  const p=Math.max(0,Math.min(1,progress));
  const i=poses.findIndex((_,index)=>index<poses.length-1&&p<=poses[index+1].time);
  const a=poses[i],b=poses[i+1];
  const t=(p-a.time)/(b.time-a.time);
  const ease=t*t*(3-2*t);
  const upper=a.angles[0]+(b.angles[0]-a.angles[0])*ease;
  const forearm=a.angles[1]+(b.angles[1]-a.angles[1])*ease;
  const elbow=pointFrom(FOUR_SHOULDER,upperLength,upper);
  const hand=pointFrom(elbow,forearmLength,forearm);
  return {elbow:pixel(elbow),hand:pixel(hand)};
}
