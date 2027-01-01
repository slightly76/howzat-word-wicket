import { describe,it,expect,vi } from 'vitest';
import { runnerPose,runningBatTip,RUNNER_JOINTS,RUN_CREASE,RUN,REACH,LEG,TURN,RUN_TIMELINE,RUNNING_TIME_SCALE,runningDurationDelta,type RunCount,type RunnerPose } from '../src/ui/runningPose';
import { DELIVERY_PROFILES } from '../src/ui/deliveryMotion';
import { BOWLING_STYLES } from '../src/game/bowling';
import { shotPresentation,SHOT_MOTION_SCALE } from '../src/ui/shotOverlay';
vi.mock('phaser',()=>({default:{Scene:class {}}}));
import { StadiumScene } from '../src/scenes/StadiumScene';
const dist=(a:{x:number;y:number},b:{x:number;y:number})=>Math.hypot(a.x-b.x,a.y-b.y);

describe('running between wickets',()=>{
  it.each([1,2] as const)('%i runs keep joints and carried bats continuous',runs=>{
    for(const index of [0,1] as const){
      let last=runnerPose(index,0,runs);
      for(let t=1;t<=RUN_TIMELINE[runs];t++){
        const p=runnerPose(index,t,runs);
        for(const k of RUNNER_JOINTS){
          expect(Number.isFinite(p[k].x)&&Number.isFinite(p[k].y)).toBe(true);
          expect(dist(p[k],last[k])).toBeLessThan(2);
        }
        const tip=runningBatTip(p);
        expect(dist(tip,p.grip)).toBeCloseTo(17);
        expect(dist(tip,runningBatTip(last))).toBeLessThan(2);
        last=p;
      }
    }
  });
  it.each([1,2] as const)('%i runs separate the players at crossing and ground both bats beyond each crease',runs=>{
    for(let t=0;t<=RUN_TIMELINE[runs];t+=8){
      const near=runnerPose(0,t,runs),far=runnerPose(1,t,runs);
      if(Math.abs(near.hip.x-far.hip.x)<10)expect(near.floor-far.floor).toBeGreaterThanOrEqual(19);
    }
    for(const index of [0,1] as const){
      for(const t of runs===1?[RUN+REACH]:[RUN+REACH,LEG+TURN+RUN+REACH]){
        const p=runnerPose(index,t,runs),tip=runningBatTip(p);
        const crease=p.face>0?RUN_CREASE.right:RUN_CREASE.left;
        expect((tip.x-crease)*p.face).toBeGreaterThan(3);
        expect(tip.y).toBeCloseTo(p.floor);
      }
      const end=runnerPose(index,RUN_TIMELINE[runs],runs);
      expect(end.hip.x>160).toBe(runs===1?index===0:index===1);
    }
  });
  it('starts the return only after a grounded first run and a turn',()=>{
    for(const index of [0,1] as const){
      const planted=runnerPose(index,LEG,2),pivot=runnerPose(index,LEG+TURN*.48,2),back=runnerPose(index,LEG+TURN,2);
      expect(planted.hip.x).toBeCloseTo(pivot.hip.x);
      expect(pivot.hip.x).toBeCloseTo(back.hip.x);
      expect(back.face).toBe(-planted.face);
      expect(runningBatTip(pivot).y).toBeLessThan(pivot.floor+4);
    }
  });
  it.each(BOWLING_STYLES)('keeps %s shot visible until both batsmen have settled',style=>{
    const delivery=DELIVERY_PROFILES[style].approachMs+DELIVERY_PROFILES[style].flightMs;
    for(const runs of [1,2] as const){
      const visual=runs===1?'single':'double';
      expect(shotPresentation({outcome:'runs',runs},false,visual,style).duration)
        .toBeGreaterThan((delivery+230+RUN_TIMELINE[runs]*RUNNING_TIME_SCALE)*SHOT_MOTION_SCALE);
    }
    expect(runningDurationDelta('fielded')).toBe(0);
    expect(runningDurationDelta('ground-four')).toBe(0);
  });
});

type RunningLayer={setVisible(v:boolean):void;clear():void};
type WicketHarness={body:{x:number;y:number;setVisible(v:boolean):void};stumps:{setPosition(x:number,y:number):{setAngle(a:number):void}}[];bails:{setPosition(x:number,y:number):{setAngle(a:number):void}}[]};
type SceneHarness={drawRunningWickets(layer:RunningLayer):void;resetWicket():void;bowlingWicket:WicketHarness;stumps:WicketHarness;rect(layer:RunningLayer,x:number,y:number,w:number,h:number,c:number):void;runBetweenWickets(runs:RunCount):void;batter:{body:{setVisible(v:boolean):void}};nonStriker:{body:{setVisible(v:boolean):void}};runningGraphic:RunningLayer;runningBehindBowler:RunningLayer;drawRunner(p:RunnerPose,helmet:number,layer:RunningLayer):void;motion(config:{targets:{progress:number};duration:number;onUpdate:()=>void;onComplete:()=>void}):void};
describe('shared running animation',()=>{
  it.each([1,2] as const)('%i runs hide the standing sprites and draw each lane from the same clock',runs=>{
    const caption=vi.fn();
    const scene=new StadiumScene(undefined,caption) as unknown as SceneHarness;
    const batter=vi.fn(),nonStriker=vi.fn(),graphic=vi.fn(),frames:RunnerPose[]=[],layers:RunningLayer[]=[];
    scene.batter={body:{setVisible:batter}};scene.nonStriker={body:{setVisible:nonStriker}};
    const wicket=(x:number):WicketHarness=>({body:{x,y:87,setVisible:vi.fn()},stumps:[],bails:[]});
    scene.bowlingWicket=wicket(89);scene.stumps=wicket(245);
    const paintOrder:string[]=[];
    scene.rect=(layer,x,y,w,h,c)=>{
      expect(layer).toBe(scene.runningBehindBowler);
      expect([0xf0dfb3,0xf4e8cb]).toContain(c);
      paintOrder.push('wicket');
    };
    scene.runningGraphic={setVisible:graphic,clear:()=>{}};
    scene.runningBehindBowler={setVisible:vi.fn(),clear:vi.fn()};
    scene.drawRunner=(p,_,layer)=>{frames.push(p);layers.push(layer);paintOrder.push(layer===scene.runningBehindBowler?'far':'near');};
    scene.motion=config=>{
      expect(config.duration).toBe(RUN_TIMELINE[runs]*RUNNING_TIME_SCALE);
      for(const progress of [.25,.5,.75]){config.targets.progress=progress;config.onUpdate();expect(caption).not.toHaveBeenCalled();}
      config.targets.progress=1;config.onComplete();
    };
    scene.runBetweenWickets(runs);
    expect(caption).toHaveBeenCalledExactlyOnceWith(runs===1?'1 RUN':'2 RUNS',true);
    expect(batter).toHaveBeenCalledWith(false);expect(nonStriker).toHaveBeenCalledWith(false);
    expect(graphic).toHaveBeenCalledWith(true);
    expect(scene.runningBehindBowler.setVisible).toHaveBeenCalledWith(true);
    expect(frames).toEqual([0,.25,.5,.75,1].flatMap(t=>[runnerPose(1,t*RUN_TIMELINE[runs],runs),runnerPose(0,t*RUN_TIMELINE[runs],runs)]));
    for(const [i] of frames.entries()){
      if(i%2===0)expect(layers[i]).toBe(scene.runningBehindBowler);
      else expect(layers[i]).toBe(scene.runningGraphic);
    }
    if(runs===2)expect(layers.at(-1)).toBe(scene.runningGraphic);
    // Real wicket rectangles are painted after the far runner and before the
    // near runner, every frame, with the original wicket sprites hidden.
    expect(paintOrder).toEqual(Array.from({length:5},()=>['far',...Array(10).fill('wicket'),'near']).flat());
    expect(scene.bowlingWicket.body.setVisible).toHaveBeenCalledWith(false);
    expect(scene.stumps.body.setVisible).toHaveBeenCalledWith(false);
    scene.resetWicket();
    expect(scene.bowlingWicket.body.setVisible).toHaveBeenLastCalledWith(true);
    expect(scene.stumps.body.setVisible).toHaveBeenLastCalledWith(true);
  });
});
