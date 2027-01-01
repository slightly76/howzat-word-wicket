import { describe,it,expect,vi } from 'vitest';
import { fieldingState,FIELDER_JOINTS,FIELDING_TIMELINE,FIELDING_TIME_SCALE,PICKUP_AT,THROW_AT,CATCH_AT,RETURN_OFFSCREEN_AT,fieldingDurationDelta,type FieldingKind,type FieldingState } from '../src/ui/fieldingPose';
import { SHOT_MOTION_SCALE,shotPresentation } from '../src/ui/shotOverlay';
import { DELIVERY_PROFILES } from '../src/ui/deliveryMotion';
import { BOWLING_STYLES } from '../src/game/bowling';
import { CROWD_REACTION_MS } from '../src/ui/crowdReaction';
vi.mock('phaser',()=>({default:{Scene:class {}}}));
import { StadiumScene } from '../src/scenes/StadiumScene';

const dist=(a:{x:number;y:number},b:{x:number;y:number})=>Math.hypot(a.x-b.x,a.y-b.y);
describe('articulated fielding actions',()=>{
  it.each(['ground','catch'] as const)('%s has continuous joint and ball positions',kind=>{
    let last=fieldingState(kind,0);
    for(let t=1;t<=FIELDING_TIMELINE[kind];t++){
      const state=fieldingState(kind,t);
      for(const k of FIELDER_JOINTS){
        const joint=state.p[k];
        expect(Number.isFinite(joint.x)&&Number.isFinite(joint.y)).toBe(true);
        expect(dist(joint,last.p[k])).toBeLessThan(1);
      }
      expect(dist(state.ball,last.ball)).toBeLessThan(1);
      if(state.held)expect(state.ball).toEqual(state.p.nearHand);
      last=state;
    }
  });
  it('gathers the rolling ball at the hand, plants and releases it towards the offscreen wicket',()=>{
    const pickup=fieldingState('ground',PICKUP_AT),release=fieldingState('ground',THROW_AT);
    expect(pickup.ball).toEqual({x:137,y:83});
    expect(pickup.held).toBe(true);
    expect(fieldingState('ground',PICKUP_AT-1).held).toBe(false);
    expect(release.ball).toEqual({x:136,y:59});
    expect(fieldingState('ground',THROW_AT+1).held).toBe(false);
    expect(fieldingState('ground',THROW_AT+200).ball.x).toBeLessThan(release.ball.x);
    expect(fieldingState('ground',RETURN_OFFSCREEN_AT)).toMatchObject({visible:false,ball:{x:-12}});
    expect(fieldingState('ground',1470).p.frontFoot).toEqual(release.p.frontFoot);
  });
  it('catches with both hands in front of the chest before raising the ball',()=>{
    const ready=fieldingState('catch',CATCH_AT-1),caught=fieldingState('catch',CATCH_AT);
    expect(ready.held).toBe(false);expect(caught.held).toBe(true);
    expect(caught.ball).toEqual({x:143,y:65});
    expect(caught.ball.y).toBeGreaterThanOrEqual(caught.p.shoulder.y);
    expect(caught.ball.x).toBeLessThan(caught.p.shoulder.x);
    expect(dist(caught.p.farHand,caught.ball)).toBeLessThan(3);
    const raised=fieldingState('catch',1740);
    expect(raised.ball.y).toBeLessThan(raised.p.head.y);
    expect(raised.ball).toEqual(raised.p.nearHand);
  });
  it.each(BOWLING_STYLES)('%s overlay lasts through the return and the catch celebration',style=>{
    const delivery=(DELIVERY_PROFILES[style].approachMs+DELIVERY_PROFILES[style].flightMs);
    const ground=shotPresentation({outcome:'runs',runs:3},false,'fielded',style);
    const caught=shotPresentation({outcome:'appeal',runs:0},true,'caught-field',style);
    expect(ground.duration).toBeGreaterThan((delivery+230+FIELDING_TIMELINE.ground*FIELDING_TIME_SCALE)*SHOT_MOTION_SCALE);
    expect(caught.duration).toBeGreaterThan((delivery+250+CATCH_AT*FIELDING_TIME_SCALE+CROWD_REACTION_MS)*SHOT_MOTION_SCALE);
    expect(fieldingDurationDelta('ground-four')).toBe(0);
    expect(fieldingDurationDelta('caught-behind')).toBe(0);
  });
});

type SceneHarness={animateFielding(kind:FieldingKind):void;drawFielding(state:FieldingState,kind:FieldingKind):void;decideOut(visual:string):void;motion(config:{targets:{progress:number};onUpdate:()=>void;onComplete:()=>void}):void};
describe('fielding scene timing',()=>{
  it.each(['ground','catch'] as const)('%s triggers a decision only after a catch is in hand, and only once',kind=>{
    const caption=vi.fn();
    const scene=new StadiumScene(undefined,caption) as unknown as SceneHarness;
    const decisions:string[]=[];
    let drawn:FieldingState|undefined;
    scene.drawFielding=state=>{drawn=state;};
    scene.decideOut=visual=>{expect(drawn?.held).toBe(true);decisions.push(visual);};
    scene.motion=config=>{
      config.targets.progress=(CATCH_AT-1)/FIELDING_TIMELINE[kind];config.onUpdate();
      expect(decisions).toEqual([]);
      config.targets.progress=(CATCH_AT+1)/FIELDING_TIMELINE[kind];config.onUpdate();
      expect(decisions).toEqual(kind==='catch'?['caught-field']:[]);
      expect(caption).not.toHaveBeenCalled();
      config.targets.progress=1;config.onUpdate();config.onComplete();
    };
    scene.animateFielding(kind);
    if(kind==='ground')expect(caption).toHaveBeenCalledExactlyOnceWith('3 RUNS',true);
    else expect(caption).not.toHaveBeenCalled();
    expect(decisions).toEqual(kind==='catch'?['caught-field']:[]);
  });
});
