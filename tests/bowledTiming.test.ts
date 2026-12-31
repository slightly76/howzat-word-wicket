import { describe,it,expect,vi,afterEach } from 'vitest';
// Exercise the stadium's real dismissal callbacks without a browser/GPU.
vi.mock('phaser',()=>({default:{Scene:class {}}}));
import { StadiumScene } from '../src/scenes/StadiumScene';
import { shotPresentation,SHOT_MOTION_SCALE } from '../src/ui/shotOverlay';
import { type DismissalVisual, type UmpireSignal } from '../src/ui/shotVisual';
import { crowdCue,type CrowdCue } from '../src/ui/crowdReaction';

afterEach(()=>vi.useRealTimers());

type SceneHarness={
  dismiss(visual:DismissalVisual):void;
  ball:object;
  motion(config:{duration:number;onComplete?:()=>void}):void;
  breakWicket(uprooted:boolean):void;
  reactCrowd(visual:DismissalVisual,cue:CrowdCue):void;
  umpire:{show(signal:UmpireSignal):void;draw(signal:UmpireSignal,progress:number):void};
};
describe('bowled dismissal timing',()=>{
  it.each(['wicket','wicket-uprooted'] as const)('%s reveals the caption on contact and only then calls OUT',visual=>{
    vi.useFakeTimers();
    const events:string[]=[];
    const scene=new StadiumScene(undefined,caption=>events.push(caption)) as unknown as SceneHarness;
    scene.ball={};
    scene.motion=config=>{setTimeout(()=>config.onComplete?.(),config.duration*SHOT_MOTION_SCALE);};
    scene.breakWicket=uprooted=>events.push(uprooted?'uprooted':'stumps');
    scene.reactCrowd=(shot,cue)=>{if(crowdCue(shot)===cue)events.push('crowd');};
    scene.umpire={show:signal=>events.push(signal),draw:()=>{}};
    expect(shotPresentation({outcome:'appeal',runs:0},true,visual).caption).toBe('');
    scene.dismiss(visual);
    vi.advanceTimersByTime(100*SHOT_MOTION_SCALE-1);
    expect(events).toEqual([]);
    vi.advanceTimersByTime(1);
    const impact=[visual==='wicket-uprooted'?'uprooted':'stumps','crowd','BOWLED!'];
    expect(events).toEqual(impact);
    vi.advanceTimersByTime(Math.floor(230*SHOT_MOTION_SCALE)-1);
    expect(events).toEqual(impact);
    vi.advanceTimersByTime(2);
    expect(events).toEqual([...impact,'out']);
    vi.runAllTimers();
    expect(events).toEqual([...impact,'out']);
  });
});
