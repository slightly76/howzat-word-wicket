import { NON_STRIKER_ORIGIN,STRIKER_ORIGIN,type Position } from './deliveryMotion';
import type { ShotVisual } from './shotVisual';

export type RunCount=1|2;
const P=(x:number,y:number):Position=>({x,y}),mix=(a:number,b:number,t:number)=>a+(b-a)*t,clamp=(t:number)=>Math.min(1,Math.max(0,t));
const smooth=(t:number)=>{t=clamp(t);return t*t*(3-2*t)};
const L=(a:Position,b:Position,t:number)=>P(mix(a.x,b.x,t),mix(a.y,b.y,t));

// One shared distance/stride clock for each player; the standing foot's x
// position remains fixed while the other leg swings past it.
export const RUN=850,REACH=280,HOLD=110,LEG=RUN+REACH+HOLD,TURN=290,SETTLE=330;
export const RUN_TIMELINE:Record<RunCount,number>={1:LEG+SETTLE,2:LEG*2+TURN+SETTLE};
export const RUNNING_TIME_SCALE=.75;
export const RUN_CREASE={left:103,right:231};
const STOP={left:115,right:219};
export const RUNNER_JOINTS=['hip','shoulder','head','frontKnee','rearKnee','frontFoot','rearFoot','nearElbow','grip','farElbow','farHand'] as const;
export type RunnerPose=Record<typeof RUNNER_JOINTS[number],Position>&{angle:number;face:number;floor:number};
function blend(a:RunnerPose,b:RunnerPose,t:number):RunnerPose{
 return {...Object.fromEntries(RUNNER_JOINTS.map(k=>[k,L(a[k],b[k],t)])),angle:mix(a.angle,b.angle,t),face:t<.5?a.face:b.face,floor:mix(a.floor,b.floor,t)} as RunnerPose;
}
function runPose(start:number,end:number,floorStart:number,floorEnd:number,t:number,dir:number):RunnerPose{
 t=clamp(t);const steps=Math.max(4,Math.round(Math.abs(end-start)/14)),v=t*steps,i=Math.min(steps-1,Math.floor(v)),u=v-i,dx=(end-start)/steps;
 const x=mix(start,end,t),floor=mix(floorStart,floorEnd,smooth(Math.min(1,t*3)));
 const stand=P(start+(i+.5)*dx,floor);
 const swing=P(start+(i-.5+2*smooth(u))*dx,floor-5*Math.sin(Math.PI*u));
 const front=i%2===0?stand:swing,rear=i%2===0?swing:stand;
 const hip=P(x,floor-12-Math.sin(Math.PI*u)*1.1),shoulder=P(x+dir*4,hip.y-9),head=P(shoulder.x+dir*2,shoulder.y-6);
 const knee=(f:Position)=>P(mix(hip.x,f.x,.5)+dir*2.5,mix(hip.y,f.y,.5)-.7);
 const a=Math.cos(Math.PI*v);
 const nearElbow=P(shoulder.x-dir*(3+a),shoulder.y+5);
 const grip=P(shoulder.x+dir*(1+2*a),shoulder.y+9+Math.abs(a));
 const farElbow=P(shoulder.x+dir*(2-4*a),shoulder.y+5),farHand=P(shoulder.x+dir*(4-6*a),shoulder.y+1+2*a);
 return {hip,shoulder,head,frontKnee:knee(front),rearKnee:knee(rear),frontFoot:front,rearFoot:rear,nearElbow,grip,farElbow,farHand,angle:-dir*56+4*a,face:dir,floor};
}
function groundPose(x:number,floor:number,dir:number):RunnerPose{
 const hip=P(x,floor-11),shoulder=P(x+dir*5,floor-17),head=P(x+dir*7,floor-23);
 const frontFoot=P(x+dir*7,floor),rearFoot=P(x-dir*7,floor);
 return {hip,shoulder,head,frontKnee:P(x+dir*5,floor-6),rearKnee:P(x-dir*3,floor-5),frontFoot,rearFoot,nearElbow:P(x+dir*7,floor-15),grip:P(x+dir*9,floor-17*Math.cos(Math.PI/4)),farElbow:P(x-dir*2,floor-13),farHand:P(x-dir*6,floor-12),angle:dir*45,face:dir,floor};
}
function standingPose(x:number,floor:number,dir:number):RunnerPose{
 return {hip:P(x,floor-11),shoulder:P(x,floor-21),head:P(x+dir,floor-27),frontKnee:P(x+dir*3,floor-6),rearKnee:P(x-dir*3,floor-6),frontFoot:P(x+dir*4,floor),rearFoot:P(x-dir*4,floor),nearElbow:P(x+dir*3,floor-16),grip:P(x+dir*5,floor-17),farElbow:P(x-dir*4,floor-16),farHand:P(x-dir*3,floor-12),angle:0,face:dir,floor};
}
function legPose(start:number,stop:number,initialFloor:number,lane:number,dir:number,time:number):RunnerPose{
 const reachStart=stop-dir*13;
 const runningEnd=runPose(start,reachStart,initialFloor,lane,1,dir),ground=groundPose(stop,lane,dir);
 if(time<RUN)return runPose(start,reachStart,initialFloor,lane,time/RUN,dir);
 if(time<RUN+REACH)return blend(runningEnd,ground,smooth((time-RUN)/REACH));
 return ground;
}
function finishPose(stop:number,lane:number,dir:number,time:number):RunnerPose{
 const ground=groundPose(stop,lane,dir),end=stop+dir*20;
 // A pair of short recovery strides takes the whole player safely over the crease.
 const walk=runPose(stop,end,lane,lane,clamp(time/SETTLE),dir);
 if(time<100)return blend(ground,walk,smooth(time/100));
 return time<210?walk:blend(walk,standingPose(end,lane,dir),smooth((time-210)/(SETTLE-210)));
}
export function runnerPose(index:0|1,time:number,runs:RunCount):RunnerPose{
 time=Math.max(0,Math.min(time,RUN_TIMELINE[runs]));
 const dir=index===0?1:-1,lane=index===0?95:74,initialFloor=index===0?NON_STRIKER_ORIGIN.y+7:STRIKER_ORIGIN.y+7;
 const start=index===0?NON_STRIKER_ORIGIN.x:STRIKER_ORIGIN.x,stop=dir===1?STOP.right:STOP.left,backStop=dir===1?STOP.left:STOP.right;
 if(time<LEG)return legPose(start,stop,initialFloor,lane,dir,time);
 if(runs===1)return finishPose(stop,lane,dir,clamp((time-LEG)/SETTLE)*SETTLE);
 const secondStart=runPose(stop,backStop+dir*13,lane,lane,0,-dir);
 const grounded=groundPose(stop,lane,dir);
 if(time<LEG+TURN){
   const v=clamp((time-LEG)/TURN);
   // The plant/ground pose becomes a low, balanced pivot. Both feet remain
   // near the crease while the torso turns and the bat stays in the hand.
   const pivot=standingPose(stop,lane,dir);
   pivot.hip.y+=2;pivot.shoulder.y+=2;pivot.head.y+=2;pivot.grip.y+=3;pivot.angle=0;
   return v<.48?blend(grounded,pivot,smooth(v/.48)):blend(pivot,secondStart,smooth((v-.48)/.52));
 }
 const t=time-LEG-TURN;
 if(t<LEG)return legPose(stop,backStop,lane,lane,-dir,t);
 return finishPose(backStop,lane,-dir,clamp((t-LEG)/SETTLE)*SETTLE);
}
export function runningBatTip(p:RunnerPose):Position{const a=p.angle*Math.PI/180;return P(p.grip.x+17*Math.sin(a),p.grip.y+17*Math.cos(a))}

// The original visual spent 360 base milliseconds per run. Preserve its
// post-run hold while giving the new action enough time to finish.
export function runningDurationDelta(visual:ShotVisual):number{
 const runs=visual==='single'?1:visual==='double'?2:0;
 return runs?RUN_TIMELINE[runs]*RUNNING_TIME_SCALE-runs*360:0;
}

// The partner chat uses the same articulated batsmen and depth lanes as
// running, but is a stroll between deliveries, not a scoring action.
export const PARTNER_TIMELINE_MS=3100;
export const PARTNER_MEET_MS=1000;
export const PARTNER_REVEAL_MS=1580;
export const PARTNER_RETURN_MS=2140;
const PARTNER_TURN_MS=180;
function stroll(start:number,end:number,floorStart:number,floorEnd:number,time:number,dir:number):RunnerPose{
 const t=clamp(time),p=runPose(start,end,floorStart,floorEnd,t,dir);
 const rise=2*Math.sin(Math.PI*t);
 p.angle*=.55;p.hip.y-=rise;p.shoulder.y-=rise;p.head.y-=rise;
 return t<.16?blend(standingPose(start,floorStart,dir),p,smooth(t/.16)):
   t>.84?blend(p,standingPose(end,floorEnd,dir),smooth((t-.84)/.16)):p;
}
function conversationPose(x:number,floor:number,dir:number,time:number,speaks:boolean):RunnerPose{
 const p=standingPose(x,floor,dir),t=clamp(time),wave=Math.sin(Math.PI*t);
 const gesture=wave*(speaks?1:.3);
 p.farElbow=L(p.farElbow,P(p.shoulder.x+dir*7,p.shoulder.y+4),gesture);
 p.farHand=L(p.farHand,P(p.shoulder.x+dir*13,p.shoulder.y-2),gesture);
 if(!speaks){
   const nod=Math.sin(Math.PI*clamp((t-.4)/.6));
   p.head.y+=2*nod;p.head.x+=dir*nod;
 }
 return p;
}
export function partnerPose(index:0|1,time:number):RunnerPose{
 const dir=index===0?1:-1,origin=index===0?NON_STRIKER_ORIGIN:STRIKER_ORIGIN;
 const start=origin.x,stop=index===0?145:175,from=origin.y+7,to=index===0?90:83;
 const t=Math.max(0,Math.min(time,PARTNER_TIMELINE_MS));
 if(t<PARTNER_MEET_MS)return stroll(start,stop,from,to,t/PARTNER_MEET_MS,dir);
 if(t<PARTNER_RETURN_MS)return conversationPose(stop,to,dir,(t-PARTNER_MEET_MS)/(PARTNER_RETURN_MS-PARTNER_MEET_MS),index===0);
 if(t<PARTNER_RETURN_MS+PARTNER_TURN_MS){
   return blend(standingPose(stop,to,dir),standingPose(stop,to,-dir),smooth((t-PARTNER_RETURN_MS)/PARTNER_TURN_MS));
 }
 return stroll(stop,start,to,from,(t-PARTNER_RETURN_MS-PARTNER_TURN_MS)/(PARTNER_TIMELINE_MS-PARTNER_RETURN_MS-PARTNER_TURN_MS),-dir);
}
