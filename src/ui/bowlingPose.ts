import type { BowlingStyle } from '../game/bowling';
import { DELIVERY_PROFILES, type Position } from './deliveryMotion';

const clamp=(t:number)=>Math.min(1,Math.max(0,t));
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
// Pose coordinates in native pitch pixels. Use joint interpolation rather than swapping sprites.
const P=(x:number,y:number):Position=>({x,y});
const smooth=(t:number)=>{t=clamp(t);return t*t*(3-2*t)};
const polar=(p:Position,angle:number,len:number)=>P(p.x+Math.sin(angle*Math.PI/180)*len,p.y+Math.cos(angle*Math.PI/180)*len);
const arm=(shoulder:Position,angle:number,bend=0):[Position,Position]=>{const elbow=polar(shoulder,angle,6.2);return [elbow,polar(elbow,angle+bend,Math.sqrt(157)-6.2)]};
const releaseAngle=-180-Math.atan2(6,11)*180/Math.PI;
export const followThroughMs=(style:BowlingStyle)=>style==='fast'?450:style==='spin'?410:430;
/** Time in base milliseconds from beginning of the run-up. Coordinates
 * are in pitch space, so the ball is released from the actual hand. */
export function bowlingPose(key:BowlingStyle,time:number){
 const s=DELIVERY_PROFILES[key];
 const u=Math.max(0,time)/s.approachMs;
 const fast=key==='fast',spin=key==='spin',swing=key==='swing';
 const gather=.66, plant=.83;
 let hip:Position,sh:Position,front:Position,back:Position,kf:Position,kb:Position,bowl:number,lead:number,bend:number,leadBend:number;
 if(u<gather){
   const v=clamp(u/gather),cycle=v*s.strides*2*Math.PI;
   const x=mix(s.startX,87,fast?Math.pow(v,1.25):v);
   const step=spin?3:fast?8:5;
   const a=Math.sin(cycle), b=Math.cos(cycle);
   hip=P(x,75-Math.abs(b)*1.1);sh=P(x+(fast?4:2),65-Math.abs(b)*1.1);
   front=P(x+step*a,86-Math.max(0,b)*5);
   back=P(x-step*a,86-Math.max(0,-b)*5);
   kf=P(mix(hip.x-1,front.x,.5)+2,79-Math.max(0,b)*2);
   kb=P(mix(hip.x+1,back.x,.5)+2,79-Math.max(0,-b)*2);
   bowl=-15-35*a; bend=spin? -65:-42;
   lead=20+42*a;leadBend=65;
 }else if(u<=1){
   const v=clamp((u-gather)/(1-gather));
   const g=smooth((u-gather)/(plant-gather)),d=smooth((u-plant)/(1-plant));
   hip=P(mix(87,94,v),mix(73.9,75,g)-Math.sin(v*Math.PI)*(fast?2:1));
   sh=P(mix(fast?91:89,97,v),mix(63.9,65,g)-Math.sin(v*Math.PI));
   // Landing: back foot braces, front leg strides towards the batter and plants before release.
   back=P(mix(87,88,g)-d*(fast?2:0),86-Math.sin(g*Math.PI)*2-d*2);
   const stride=fast?108:spin?100:swing?105:103;
   front=P(mix(87,stride,g),mix(81,86,g)-Math.sin(g*Math.PI)*(fast?4:spin?2:3));
   kf=P(mix(hip.x,front.x,.58)+mix(1.5,1,g),mix(77,mix(hip.y,front.y,.51),g));
   kb=P(mix(hip.x,back.x,.50)+mix(2.5,-1,g),mix(79,mix(hip.y,back.y,.48),g));
   // Bowling arm circles behind the body, straightens, then reaches over the head.
   bowl=v<.42?mix(-15,-67,smooth(v/.42)):mix(-67,releaseAngle,smooth((v-.42)/.58));
   bend=mix(spin?-65:-42,0,smooth(v/.80));
   // Opposite arm points up the pitch, then folds against the body.
   lead=v<.47?mix(20,158,smooth(v/.47)):mix(158,18,smooth((v-.47)/.53));
   leadBend=v<.47?mix(65,4,smooth(v/.47)):mix(4,105,smooth((v-.47)/.53));
 }else{
   const v=clamp((time-s.approachMs)/followThroughMs(key));
   const move=smooth(v),step=smooth((v-.28)/.72);
   const stride=fast?108:spin?100:swing?105:103;
   hip=P(94+move*(fast?21:spin?6:13),75+Math.sin(v*Math.PI)*2);
   sh=P(97+move*(fast?24:spin?7:15),65+Math.sin(v*Math.PI)*(fast?5:2));
   front=P(stride+Math.max(0,step-.5)*4,86);
   back=P(mix(fast?86:88,fast?121:spin?106:113,step),84+step*2-Math.sin(step*Math.PI)*(fast?8:spin?4:6));
   kf=P(mix(hip.x,front.x,mix(.58,.55,move))+1,mix(hip.y,front.y,mix(.51,.5,move)));
   kb=P(mix(hip.x,back.x,.5)+mix(-1,2,move),mix(hip.y,back.y,mix(.48,.5,move))-Math.sin(step*Math.PI)*2);
   bowl=mix(releaseAngle,-348,smooth(v/.72));bend=spin?mix(0,68,v):mix(0,22,v);
   lead=mix(18,-25,move);leadBend=mix(105,38,move);
 }
 // The bowling hand is exactly (103,54) at the instant of release.
 const head=P(sh.x+1,sh.y-6);
 const near=arm(sh,bowl,bend),far=arm(P(sh.x-2,sh.y+1),lead,leadBend);
 return {hip,sh,head,kf,kb,front,back,near,far,phase:u===0?'rest':u<gather?'run':u<plant?'gather':u<1?'plant':u===1?'release':'follow'};
}
