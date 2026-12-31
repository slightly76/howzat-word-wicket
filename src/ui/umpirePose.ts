export type Point = readonly [number,number];
export const FOUR_SHOULDER:Point=[25,26];
export const FOUR_SIGNAL_MS=950;
type ArmPose = {elbow:Point;hand:Point};
const rest:ArmPose={elbow:[22,32],hand:[22,39]};
const outward:ArmPose={elbow:[19,30],hand:[13,29]};
const across:ArmPose={elbow:[31,30],hand:[37,29]};
const pixel=([x,y]:Point):Point=>[Math.round(x),Math.round(y)];
const mix=(a:Point,b:Point,t:number):Point=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
const smooth=(t:number)=>t*t*(3-2*t);

function transition(a:ArmPose,b:ArmPose,t:number):ArmPose {
  const eased=smooth(t);
  return {elbow:mix(a.elbow,b.elbow,eased),hand:mix(a.hand,b.hand,eased)};
}

/** Animate in screen space: no projected joints collapsing into one pixel
 * as the arm points at the camera. The elbow stays bent at mid-sweep,
 * while the hand travels horizontally across the chest. */
export function fourSignalPose(progress:number):ArmPose {
  const p=Math.max(0,Math.min(1,progress));
  let pose:ArmPose;
  if(p<=.16)pose=transition(rest,outward,p/.16);
  else if(p>=.82)pose=transition(across,rest,(p-.82)/.18);
  else {
    const sweep=(p-.16)/.22;
    const phase=Math.min(2,Math.floor(sweep));
    const t=smooth(sweep-phase);
    const s=phase===1?1-2*t:2*t-1;
    pose={elbow:[25+6*s,30+2*(1-s*s)],hand:[25+12*s,29]};
  }
  return {elbow:pixel(pose.elbow),hand:pixel(pose.hand)};
}

type PixelRun = readonly [x:number,y:number,width:number];

function distanceSquaredToSegment(x:number,y:number,a:Point,b:Point):number {
  const dx=b[0]-a[0],dy=b[1]-a[1];
  const lengthSquared=dx*dx+dy*dy;
  const t=lengthSquared===0?0:Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/lengthSquared));
  return (x-a[0]-dx*t)**2+(y-a[1]-dy*t)**2;
}

/** Rasterize the sleeve as the union of two round-ended segments. Never
 * ask the renderer to join a thick line at a reversing or overlapping
 * elbow: that can produce crossed quads or a flickering joint. */
export function fourSleeveRuns(pose:ArmPose,radius:number):PixelRun[] {
  const points=[FOUR_SHOULDER,pose.elbow,pose.hand];
  const minX=Math.floor(Math.min(...points.map(p=>p[0]))-radius);
  const maxX=Math.ceil(Math.max(...points.map(p=>p[0]))+radius);
  const minY=Math.floor(Math.min(...points.map(p=>p[1]))-radius);
  const maxY=Math.ceil(Math.max(...points.map(p=>p[1]))+radius);
  const runs:PixelRun[]=[];
  for(let y=minY;y<maxY;y++){
    let start:number|undefined;
    for(let x=minX;x<=maxX;x++){
      const inside=x<maxX&&Math.min(
        distanceSquaredToSegment(x+.5,y+.5,FOUR_SHOULDER,pose.elbow),
        distanceSquaredToSegment(x+.5,y+.5,pose.elbow,pose.hand)
      )<=radius*radius;
      if(inside){if(start===undefined)start=x;}
      else if(start!==undefined){runs.push([start,y,x-start]);start=undefined;}
    }
  }
  return runs;
}
