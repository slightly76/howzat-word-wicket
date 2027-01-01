import type { Position } from './deliveryMotion';
import type { ShotVisual } from './shotVisual';

export type FieldingKind='ground'|'catch';
export const PICKUP_AT=1050;
export const THROW_AT=1710;
export const RETURN_OFFSCREEN_AT=2150;
export const CATCH_AT=1120;
export const FIELDING_TIMELINE:Record<FieldingKind,number>={ground:2240,catch:1930};
// Mockup frames play near real-time after the shared 1.35 game-motion scale.
export const FIELDING_TIME_SCALE=.8;
const fieldingBaseMs=(t:number)=>t*FIELDING_TIME_SCALE;
export function fieldingDurationDelta(visual:ShotVisual):number{
  // Preserve the original post-action hold: old ground sequence was 1000ms,
  // old catch contact 710ms. The crowd and umpire timings are unchanged.
  return visual==='fielded'?fieldingBaseMs(FIELDING_TIMELINE.ground)-1000:
    visual==='caught-field'?fieldingBaseMs(CATCH_AT)-710:0;
}
export type FieldingState={p:FielderPose;ball:Position;phase:string;held:boolean;visible:boolean};
const P=(x:number,y:number):Position=>({x,y}),mix=(a:number,b:number,t:number)=>a+(b-a)*t,clamp=(t:number)=>Math.min(1,Math.max(0,t));
const smooth=(t:number)=>{t=clamp(t);return t*t*(3-2*t)};
const L=(a:Position,b:Position,t:number)=>P(mix(a.x,b.x,t),mix(a.y,b.y,t));

// Coordinates are actual joint positions: hips, shoulders, head, both knees,
// feet, elbows and hands. The ball uses the hand coordinate while held.
export const FIELDER_JOINTS=['hip','shoulder','head','frontKnee','rearKnee','frontFoot','rearFoot','nearElbow','nearHand','farElbow','farHand'] as const;
export type FielderPose=Record<typeof FIELDER_JOINTS[number],Position>;
function pose(arr:number[]):FielderPose{return Object.fromEntries(FIELDER_JOINTS.map((k,i)=>[k,P(arr[i*2],arr[i*2+1])])) as FielderPose}
function blend(a:FielderPose,b:FielderPose,t:number):FielderPose{return Object.fromEntries(FIELDER_JOINTS.map(k=>[k,L(a[k],b[k],t)])) as FielderPose}
function frames(list:readonly (readonly [number,FielderPose])[],time:number):FielderPose{if(time<=list[0][0])return list[0][1];for(let i=1;i<list.length;i++)if(time<=list[i][0])return blend(list[i-1][1],list[i][1],smooth((time-list[i-1][0])/(list[i][0]-list[i-1][0])));return list[list.length-1][1]}
// A planted foot stays at its step's contact point while the other foot swings.
function run(t:number,start:number,end:number,floorStart:number,floorEnd:number,steps=4):FielderPose{
 t=clamp(t);const v=t*steps,i=Math.min(steps-1,Math.floor(v)),u=v-i,dx=(end-start)/steps;
 const x=mix(start,end,t),floor=mix(floorStart,floorEnd,t);
 const stance=P(start+(i+.5)*dx,floor);
 const swing=P(start+(i-.5+2*smooth(u))*dx,floor-5*Math.sin(Math.PI*u));
 const front=i%2===0?stance:swing,rear=i%2===0?swing:stance;
 const hip=P(x,floor-11-Math.sin(Math.PI*u));
 const sh=P(x-3,hip.y-9),head=P(sh.x-2,sh.y-6);
 const nk=P((hip.x+front.x)/2-2,(hip.y+front.y)/2),rk=P((hip.x+rear.x)/2-2,(hip.y+rear.y)/2);
 const a=Math.cos(Math.PI*v),ne=P(sh.x+3*a,sh.y+4),nh=P(sh.x-4+5*a,sh.y+7);
 const fe=P(sh.x-3*a,sh.y+5),fh=P(sh.x-4-5*a,sh.y+7);
 return {hip,shoulder:sh,head,frontKnee:nk,rearKnee:rk,frontFoot:front,rearFoot:rear,nearElbow:ne,nearHand:nh,farElbow:fe,farHand:fh};
}
const groundEnd=run(1,195,154,74,86);
const groundFrames:readonly (readonly [number,FielderPose])[]=[
 [700,groundEnd],
 // Sink the hips, lean over the ball, bend both knees and extend the pickup hand.
 [880,pose([154,73, 147,73, 141,68, 148,78, 158,79, 149,86, 160,86, 143,77, 138,82, 151,77, 145,81])],
 [PICKUP_AT,pose([154,76, 145,77, 139,73, 148,81, 159,80, 149,86, 160,86, 141,80, 137,83, 148,80, 143,82])],
 // Gather the ball into the chest as the legs straighten.
 [1240,pose([154,75, 151,65, 148,59, 149,80, 158,80, 149,86, 160,86, 146,70, 146,67, 155,70, 149,67])],
 // Front foot steps towards the wicket; throwing arm loads back.
 [1470,pose([154,75, 153,65, 151,59, 145,80, 158,81, 141,86, 160,86, 159,61, 164,54, 147,65, 141,61])],
 [1630,pose([151,75, 149,64, 146,58, 143,80, 157,80, 141,86, 160,84, 151,53, 144,55, 147,70, 151,72])],
 // Release is a straight arm out in front, over the planted lead foot.
 [THROW_AT,pose([148,75, 147,66, 143,60, 142,80, 153,79, 141,86, 159,83, 140,62, 136,59, 149,71, 151,71])],
 [1970,pose([140,75, 136,68, 132,62, 141,80, 148,79, 141,86, 148,83, 134,74, 138,77, 140,71, 144,74])],
 [FIELDING_TIMELINE.ground,pose([136,75, 135,65, 133,59, 133,80, 140,80, 131,86, 141,86, 137,71, 135,75, 132,71, 130,75])]
];
const catchEnd=run(1,205,158,74,85);
const catchFrames:readonly (readonly [number,FielderPose])[]=[
 [650,catchEnd],
 [900,pose([155,74, 153,64, 150,58, 150,79, 161,79, 149,85, 161,85, 148,70, 143,65, 155,70, 145,65])],
 [CATCH_AT,pose([155,74, 153,64, 150,58, 150,79, 161,79, 149,85, 161,85, 148,70, 143,65, 155,70, 145,65])],
 // Catch in front of the chest, then absorb the ball by bringing the hands inward.
 [1320,pose([154,76, 152,66, 149,60, 149,81, 160,81, 149,85, 161,85, 148,71, 147,68, 155,71, 149,68])],
 [1500,pose([154,74, 152,64, 150,58, 149,79, 160,79, 149,85, 161,85, 149,68, 147,66, 155,68, 150,66])],
 // Small celebration, showing the ball in the hand.
 [1740,pose([154,70, 153,60, 151,54, 150,76, 160,76, 149,81, 161,81, 153,54, 151,47, 158,57, 163,51])],
 [FIELDING_TIMELINE.catch,pose([154,74, 152,64, 150,58, 149,79, 160,79, 149,85, 161,85, 151,58, 150,51, 156,68, 159,72])]
];
function groundState(t:number):FieldingState{
 const p=t<700?run(t/700,195,154,74,86):frames(groundFrames,t);
 let ball:Position;
 if(t<PICKUP_AT){const v=clamp(t/PICKUP_AT);ball=P(mix(-8,137,1-Math.pow(1-v,1.45)),83)}
 else if(t<=THROW_AT)ball=p.nearHand;
 else{const v=clamp((t-THROW_AT)/440);ball=P(mix(136,-12,v),mix(59,54,v)-9*4*v*(1-v))}
 const phase=t<700?'CHASING':t<PICKUP_AT?'SCOOP':t<1240?'GATHER':t<THROW_AT?'OVERARM THROW':t<RETURN_OFFSCREEN_AT?'RETURN': 'RESET';
 return {p,ball,phase,held:t>=PICKUP_AT&&t<=THROW_AT,visible:t<RETURN_OFFSCREEN_AT};
}
function catchState(t:number):FieldingState{
 const p=t<650?run(t/650,205,158,74,85):frames(catchFrames,t);
 const v=clamp(t/CATCH_AT);
 const ball=t<CATCH_AT?P(mix(-8,143,v),mix(43,65,v)-34*4*v*(1-v)):p.nearHand;
 return {p,ball,phase:t<650?'TRACKING':t<CATCH_AT?'HANDS READY':t<1500?'CATCH SECURED':'CAUGHT!',held:t>=CATCH_AT,visible:true};
}

/** Single timeline drives the player and ball, so pickup, release, and
 * catch cannot drift apart when the animation gets interrupted. */
export function fieldingState(kind:FieldingKind,time:number,lane=0):FieldingState{
  const t=Math.max(0,Math.min(time,FIELDING_TIMELINE[kind]));
  const state=kind==='ground'?groundState(t):catchState(t);
 if(!lane)return state;
 // Shift the whole performance, not just the ball, to this camera's field lane.
 const shift=(p:Position)=>P(p.x,p.y+lane);
 const p=Object.fromEntries(FIELDER_JOINTS.map(k=>[k,shift(state.p[k])])) as FielderPose;
 return {...state,p,ball:shift(state.ball)};
}
