export type Point = readonly [number,number];
export const FOUR_SHOULDER:Point=[25,26];
export const FOUR_SIGNAL_MS=950;

// Yaw rotates around the standing umpire; elevation controls height.
type Angles = readonly [upperYaw:number,upperElevation:number,forearmYaw:number,forearmElevation:number];
const rest:Angles=[180,63,90,90];
const outward:Angles=[160,32,200,-4];
const across:Angles=[0,32,20,-4];
const poses = [
  {time:0,angles:rest},
  {time:.16,angles:outward},
  {time:.38,angles:across},
  {time:.60,angles:outward},
  {time:.82,angles:across},
  {time:1,angles:rest},
] as const;
const upperLength=6.7, forearmLength=7.3;

function pointFrom(origin:Point,length:number,yawDegrees:number,elevationDegrees:number):Point {
  const yaw=yawDegrees*Math.PI/180;
  const elevation=elevationDegrees*Math.PI/180;
  // Front-on projection of the arm rotating horizontally in 3D. Its
  // perceived length changes naturally as it points toward the camera.
  return [origin[0]+length*Math.cos(elevation)*Math.cos(yaw),origin[1]+length*Math.sin(elevation)];
}
const pixel=([x,y]:Point):Point=>[Math.round(x),Math.round(y)];

/** Lift, swipe horizontally across the chest twice, then lower. Yaw changes
 * during the sweep while elevation stays fixed, so the wrist never dips.
 * Round only the projected points; actual limb lengths remain constant. */
export function fourSignalPose(progress:number):{elbow:Point;hand:Point}{
  const p=Math.max(0,Math.min(1,progress));
  const i=poses.findIndex((_,index)=>index<poses.length-1&&p<=poses[index+1].time);
  const a=poses[i],b=poses[i+1];
  const t=(p-a.time)/(b.time-a.time);
  const ease=t*t*(3-2*t);
  const angle=(index:0|1|2|3)=>a.angles[index]+(b.angles[index]-a.angles[index])*ease;
  const elbow=pointFrom(FOUR_SHOULDER,upperLength,angle(0),angle(1));
  const hand=pointFrom(elbow,forearmLength,angle(2),angle(3));
  return {elbow:pixel(elbow),hand:pixel(hand)};
}
