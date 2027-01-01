import {describe,it,expect,vi,afterEach} from 'vitest';
import {partnerPose,PARTNER_TIMELINE_MS,PARTNER_MEET_MS,PARTNER_REVEAL_MS,PARTNER_RETURN_MS,RUNNER_JOINTS,runningBatTip,type RunnerPose} from '../src/ui/runningPose';
import {NON_STRIKER_ORIGIN,STRIKER_ORIGIN} from '../src/ui/deliveryMotion';
import {partnerPresentation,SHOT_MOTION_SCALE} from '../src/ui/shotOverlay';
import type {PartnerHint} from '../src/game/over';
vi.mock('phaser',()=>({default:{Scene:class {}}}));
import {StadiumScene} from '../src/scenes/StadiumScene';

describe('partner conversation poses',()=>{
  it.each([0,1] as const)('walks player %i to the meeting and back to their own crease',index=>{
    const origin=index===0?NON_STRIKER_ORIGIN:STRIKER_ORIGIN;
    const start=partnerPose(index,0),meeting=partnerPose(index,PARTNER_MEET_MS);
    const end=partnerPose(index,PARTNER_TIMELINE_MS);
    expect(start.hip.x).toBe(origin.x);expect(end.hip.x).toBe(origin.x);
    expect(meeting.hip.x).toBe(index===0?145:175);
    expect(meeting.face).toBe(index===0?1:-1);
    expect(end.face).toBe(-meeting.face);
    expect(end.floor).toBe(start.floor);
    let last=start;
    for(let t=1;t<=PARTNER_TIMELINE_MS;t++){
      const p=partnerPose(index,t);
      for(const key of RUNNER_JOINTS){
        expect(Math.hypot(p[key].x-last[key].x,p[key].y-last[key].y)).toBeLessThan(1);
      }
      const tip=runningBatTip(p);
      expect(Math.hypot(tip.x-p.grip.x,tip.y-p.grip.y)).toBeCloseTo(17);
      last=p;
    }
  });
  it('keeps the gesture and nod between the walking phases',()=>{
    const start=partnerPose(0,PARTNER_MEET_MS),middle=partnerPose(0,PARTNER_REVEAL_MS);
    expect(middle.hip.x).toBe(start.hip.x);
    expect(middle.farHand.x).toBeGreaterThan(start.farHand.x);
    expect(partnerPose(1,PARTNER_REVEAL_MS+300).head.y).toBeGreaterThan(partnerPose(1,PARTNER_MEET_MS).head.y);
    expect(PARTNER_MEET_MS).toBeLessThan(PARTNER_REVEAL_MS);
    expect(PARTNER_REVEAL_MS).toBeLessThan(PARTNER_RETURN_MS);
    expect(partnerPresentation().duration).toBeGreaterThan(PARTNER_TIMELINE_MS);
  });
});
type Actor={setVisible:(v:boolean)=>Actor;clear:()=>Actor;setText:(value:string)=>Actor};
const actor=():Actor=>{const a={setVisible:vi.fn(()=>a),clear:vi.fn(()=>a),setText:vi.fn(()=>a)};return a;};
type Harness={
 ready:boolean;reset:()=>void;playPartnerHint(hint:PartnerHint,style:'medium',field:'balanced',length:5,reveal:()=>void):boolean;
 batter:{body:Actor};nonStriker:{body:Actor};bowlingWicket:{body:Actor};stumps:{body:Actor};
 partnerBubble:Actor;partnerBubbleTitle:Actor;partnerBubbleLetter:Actor;
 runningBehindBowler:Actor;runningGraphic:Actor;
 drawRunner:(p:RunnerPose,helmet:number,g:Actor)=>void;drawRunningWickets:(g:Actor)=>void;resetWicket:()=>void;
 motion:(c:{targets:{progress:number};duration:number;onUpdate:()=>void;onComplete:()=>void})=>void;
};
function sceneHarness(){
 const scene=new StadiumScene() as unknown as Harness;
 scene.ready=true;scene.reset=vi.fn();
 scene.batter={body:actor()};scene.nonStriker={body:actor()};scene.bowlingWicket={body:actor()};scene.stumps={body:actor()};
 scene.partnerBubble=actor();scene.partnerBubbleTitle=actor();scene.partnerBubbleLetter=actor();
 scene.runningGraphic=actor();scene.runningBehindBowler=actor();scene.drawRunner=vi.fn();scene.drawRunningWickets=vi.fn();scene.resetWicket=vi.fn();
 return scene;
}
afterEach(()=>vi.unstubAllGlobals());
describe('partner cutaway playback',()=>{
 it('reveals the purchased clue once at the chat, then restores the pitch',()=>{
   vi.stubGlobal('window',{matchMedia:()=>({matches:false})});
   const scene=sceneHarness(),reveal=vi.fn();
   scene.motion=c=>{
     expect(c.duration*SHOT_MOTION_SCALE).toBeCloseTo(PARTNER_TIMELINE_MS);
     for(const ms of [PARTNER_MEET_MS,PARTNER_REVEAL_MS-1]){
       c.targets.progress=ms/PARTNER_TIMELINE_MS;c.onUpdate();
       expect(reveal).not.toHaveBeenCalled();
       expect(scene.partnerBubbleLetter.setText).toHaveBeenLastCalledWith('…');
     }
     c.targets.progress=(PARTNER_REVEAL_MS+1)/PARTNER_TIMELINE_MS;c.onUpdate();c.onUpdate();
     expect(reveal).toHaveBeenCalledOnce();
     expect(scene.partnerBubbleTitle.setText).toHaveBeenLastCalledWith('POSITION 3');
     expect(scene.partnerBubbleLetter.setText).toHaveBeenLastCalledWith('K');
     c.targets.progress=1;c.onUpdate();c.onComplete();
   };
   expect(scene.playPartnerHint({position:2,letter:'K'},'medium','balanced',5,reveal)).toBe(true);
   expect(scene.reset).toHaveBeenCalledWith('balanced','medium');
   expect(reveal).toHaveBeenCalledOnce();
   expect(scene.batter.body.setVisible).toHaveBeenLastCalledWith(true);
   expect(scene.nonStriker.body.setVisible).toHaveBeenLastCalledWith(true);
   expect(scene.partnerBubble.setVisible).toHaveBeenLastCalledWith(false);
   expect(scene.resetWicket).toHaveBeenCalledOnce();
   const calls=vi.mocked(scene.drawRunner).mock.calls;
   for(let i=0;i<calls.length;i+=2){
     expect(calls[i][2]).toBe(scene.runningBehindBowler);
     expect(calls[i+1][2]).toBe(scene.runningGraphic);
   }
 });
 it('returns false without animating when reduced motion is requested',()=>{
   vi.stubGlobal('window',{matchMedia:()=>({matches:true})});
   const scene=sceneHarness(),reveal=vi.fn();
   expect(scene.playPartnerHint({position:0,letter:'A'},'medium','balanced',5,reveal)).toBe(false);
   expect(scene.reset).not.toHaveBeenCalled();expect(reveal).not.toHaveBeenCalled();
 });
});
