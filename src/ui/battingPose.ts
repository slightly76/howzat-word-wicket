import { STROKE_PROFILES,type Stroke } from './shotDirection';
import type { WordLength } from '../game/words';
import { STRIKER_ORIGIN, STRIKE_X, type Position } from './deliveryMotion';

export type BattingAction='strike'|'power'|'defend'|'leave'|'miss'|'pad'|'edge';
const clamp=(n:number)=>Math.max(0,Math.min(1,n));
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
export const battingPreparation=(progress:number)=>clamp((progress-.53)/.47);
export const battingBacklift=(progress:number)=>clamp((progress-.10)/.48)*(1-clamp((progress-.68)/.32));

/** Side-on pose, in the striker's local coordinate space. Feet stay
 * planted on the pitch and both glove positions follow the bat handle. */
export function battingPose(length:WordLength,progress:number,follow=0,action:BattingAction='strike',recover=0,stroke?:Stroke){
  const returnToRest=1-clamp(recover), preparation=battingPreparation(progress)*returnToRest;
  const avoid=action==='leave'||action==='miss',pad=action==='pad',short=length===4,full=length===6;
  const lift=(avoid?clamp(progress):battingBacklift(progress))*returnToRest;
  const followThrough=clamp(follow)*returnToRest;
  const shift=(short?1:full?-3:-2)*preparation+(avoid?3*preparation:0);
  const drop=(full?2:short?-1:1)*preparation+(avoid?4*preparation:0);
  const hips={x:shift,y:-3+drop};
  const shoulders={x:shift+(short?1:-2),y:-13+drop};
  const head={x:shoulders.x-2,y:shoulders.y-6};
  const front={x:-7-(short||avoid?0:full?5:3)*preparation,y:7};
  const back={x:6+(short||avoid?1:0)*preparation,y:7};
  const kneeFront={x:mix(hips.x-2,front.x,.48)-2,y:1+drop*.25};
  const kneeBack={x:mix(hips.x+2,back.x,.5)+1,y:1+drop*.25};
  const readyGrip={x:-7,y:-7};
  const impactGrip={x:short?-5:-7,y:short?-4:full?-6:-7};
  // Contact takes place just in front of the body (rather than inside it).
  const localContact:Position={x:STRIKE_X-STRIKER_ORIGIN.x,y:(short?70:full?84:79)-STRIKER_ORIGIN.y};
  const contactAngle=Math.atan2(impactGrip.x-localContact.x,localContact.y-impactGrip.y)*180/Math.PI;
  // Direction changes the follow-through, never the blade/ball contact point.
  const specific=stroke&&(action==='strike'||action==='power')?STROKE_PROFILES[stroke]:undefined;
  const grip={x:mix(readyGrip.x,impactGrip.x,preparation)+lift*.8+followThrough*(specific?.gripX??-2),
              y:mix(readyGrip.y,impactGrip.y,preparation)-lift*5+followThrough*(specific?.gripY??-(action==='power'?8:full?3:5))};
  const strokeAngle=action==='defend'?20:action==='edge'?28:specific?(specific.followAngle+(action==='power'?22:0)):(short?42:full?52:82)+(action==='power'?45:0);
  const angle=avoid||pad?mix(16,-110,Math.max(lift,pad?preparation:0)):
    mix(16,contactAngle,preparation)-135*lift+strokeAngle*followThrough;
  const nearElbow={x:mix(shoulders.x-5,grip.x-3,.4),y:mix(shoulders.y+6,grip.y-3,lift*.8)};
  const farElbow={x:shoulders.x+3-lift*2,y:shoulders.y+5-lift*3};
  return {hips,shoulders,head,front,back,kneeFront,kneeBack,grip,nearElbow,farElbow,angle};
}
export function batPoint(grip:Position,angle:number,distance:number):Position{
  const radians=angle*Math.PI/180;
  return {x:grip.x-Math.sin(radians)*distance,y:grip.y+Math.cos(radians)*distance};
}
