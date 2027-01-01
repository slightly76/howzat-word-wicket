import type { BowlingStyle } from '../game/bowling';
import type { WordLength } from '../game/words';
import { bounceProgress,deliveryTarget,DELIVERY_PROFILES,type Position } from './deliveryMotion';
import type { ShotVisual } from './shotVisual';

const P=(x:number,y:number):Position=>({x,y}),mix=(a:number,b:number,t:number)=>a+(b-a)*t,clamp=(t:number)=>Math.min(1,Math.max(0,t));
const smooth=(t:number)=>{t=clamp(t);return t*t*(3-2*t)};
const lerpP=(a:Position,b:Position,t:number)=>P(mix(a.x,b.x,t),mix(a.y,b.y,t));

// Keeper motion in pitch coordinates. Both gloves follow the same catch
// point, with the near glove slightly ahead of the other glove.
export const KEEPER_JOINTS=['hip','sh','head','fk','bk','front','back','ne','nh','fe','fh'] as const;
export type KeeperPose=Record<typeof KEEPER_JOINTS[number],Position>;
export type KeeperAction='leave'|'defend'|'edge';
export type KeeperState={p:KeeperPose;phase:string;held:boolean};
function keeperBlend(a:KeeperPose,b:KeeperPose,t:number):KeeperPose{return Object.fromEntries(KEEPER_JOINTS.map(k=>[k,lerpP(a[k],b[k],t)])) as KeeperPose}
function keeperBase(x:number,floor:number,height:number,reach=0):KeeperPose{
 const hip=P(x,floor-mix(6.5,12,height)),sh=P(x-mix(4,1,height),floor-mix(12,23,height));
 const h=P(sh.x-2,sh.y-6);
 const front=P(x-5,floor),back=P(x+5,floor);
 const fk=P(mix(hip.x-2,front.x,.5)-3*(1-height),mix(hip.y,floor,.47)),bk=P(mix(hip.x+2,back.x,.5)+2*(1-height),mix(hip.y,floor,.52));
 const nh=P(x-10-reach,floor-mix(2,20,height)),fh=P(nh.x+3,nh.y+1);
 const ne=P(mix(sh.x,nh.x,.48)+1,mix(sh.y,nh.y,.55)+2),fe=P(mix(sh.x+3,fh.x,.5)+2,mix(sh.y,fh.y,.56)+2);
 return {hip,sh,head:h,fk,bk,front,back,ne,nh,fe,fh};
}
const takeHeight=(length:WordLength,kind:KeeperAction)=>kind==='edge'?.90:length===4?1:length===5?.55:.10;
export const keeperOrigin=(style:BowlingStyle)=>style==='spin'?269:style==='fast'?286:278;
export const RECEIVE_MS=400,ABSORB_MS=180,CELEBRATE_MS=380;
export const KEEPER_POST_MS:Record<KeeperAction,number>={leave:RECEIVE_MS+ABSORB_MS+400,defend:RECEIVE_MS+450,edge:RECEIVE_MS+ABSORB_MS+CELEBRATE_MS};
export const KEEPER_TIME_SCALE=.8;
export function keeperState(length:WordLength,style:BowlingStyle,time:number,kind:KeeperAction):KeeperState{
 const s=DELIVERY_PROFILES[style],x=keeperOrigin(style),floor=84;
 const contact=s.approachMs+s.flightMs,post=Math.max(0,time-contact);
 const t=clamp((time-s.approachMs)/s.flightMs);
 const bounce=bounceProgress(length,deliveryTarget(length));
 const ready=keeperBase(x,floor,0);
 const upright=keeperBase(x,floor,1);
 upright.nh=P(x-6,73);upright.fh=P(x-3,74);upright.ne=P(x-2,69);upright.fe=P(x+3,69);
 const take=keeperBase(x-(kind==='edge'?3:0),floor,takeHeight(length,kind),kind==='edge'?1:0);
 // Start in a relaxed stance and sink as the bowler approaches.
 if(time<s.approachMs)return {p:keeperBlend(upright,ready,smooth(time/(s.approachMs*.50))),phase:'GETTING SET',held:false};
 if(time<contact){
   const raise=smooth((t-bounce)/Math.max(.001,1-bounce));
   const previewTake=keeperBlend(ready,keeperBase(x,floor,takeHeight(length,'leave')),.72);
   return {p:keeperBlend(ready,previewTake,raise),phase:t<bounce?'LOW & READY':'FOLLOW THE BOUNCE',held:false};
 }
 const before=keeperBlend(ready,keeperBase(x,floor,takeHeight(length,'leave')),.72);
 if(kind==='defend'){
   const watch=keeperBase(x-1,floor,.12);
   const p=post<RECEIVE_MS?keeperBlend(before,watch,smooth(post/RECEIVE_MS)):keeperBlend(watch,upright,smooth((post-RECEIVE_MS)/450));
   return {p,phase:post<RECEIVE_MS?'TRACK THE SHOT':'RESET',held:false};
 }
 if(post<RECEIVE_MS)return {p:keeperBlend(before,take,smooth(post/RECEIVE_MS)),phase:kind==='edge'?'REACT TO THE EDGE':'GATHER',held:false};
 // After contact, flex the elbows to absorb the ball into the gloves.
 const absorb=keeperBase(take.hip.x,floor,Math.max(.55,takeHeight(length,kind)));
 absorb.nh=P(take.nh.x+4,take.nh.y-1);absorb.fh=P(absorb.nh.x+3,absorb.nh.y+1);
 absorb.ne=P(absorb.nh.x+3,absorb.nh.y+3);absorb.fe=P(absorb.fh.x+3,absorb.fh.y+3);
 if(post<RECEIVE_MS+ABSORB_MS)return {p:keeperBlend(take,absorb,smooth((post-RECEIVE_MS)/ABSORB_MS)),phase:'BALL SECURED',held:true};
 const stand=keeperBase(x,floor,1);
 stand.nh=P(x-6,69);stand.fh=P(x-3,70);stand.ne=P(x-2,72);stand.fe=P(x+3,71);
 if(kind==='leave')return {p:keeperBlend(absorb,stand,smooth((post-RECEIVE_MS-ABSORB_MS)/400)),phase:'COLLECTED',held:true};
 const celebrate=keeperBase(x,floor-2,1);
 celebrate.nh=P(x-3,47);celebrate.ne=P(x-6,54);celebrate.fh=P(x+9,50);celebrate.fe=P(x+6,56);
 return {p:keeperBlend(absorb,celebrate,smooth((post-RECEIVE_MS-ABSORB_MS)/CELEBRATE_MS)),phase:'CAUGHT BEHIND!',held:true};
}

/** Ball coordinates after contact with/past the striker. Once secured,
 * the ball follows the glove exactly instead of running a separate tween. */
export function keeperBall(length:WordLength,style:BowlingStyle,kind:KeeperAction,post:number,state:KeeperState):Position{
 const target=deliveryTarget(length),v=clamp(post/RECEIVE_MS);
 if(kind==='defend')return P(mix(target.x,208,v),mix(target.y,87,smooth(v)));
 if(state.held)return state.p.nh;
 const take=keeperBase(keeperOrigin(style)-(kind==='edge'?3:0),84,takeHeight(length,kind),kind==='edge'?1:0);
 return P(mix(target.x,take.nh.x,v),mix(target.y,take.nh.y,v)-(kind==='edge'?5:0)*Math.sin(Math.PI*v));
}

/** Preserve the previous post-action hold, even on the longer leave. */
export function keeperDurationDelta(visual:ShotVisual):number{
 return visual==='defend'?KEEPER_POST_MS.leave*KEEPER_TIME_SCALE-330:
   visual==='caught-behind'?RECEIVE_MS*KEEPER_TIME_SCALE-290:0;
}
