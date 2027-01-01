import { describe,it,expect,vi,afterEach } from 'vitest';
// Exercise the stadium's real dismissal callbacks without a browser/GPU.
vi.mock('phaser',()=>({default:{Scene:class {}}}));
import { StadiumScene } from '../src/scenes/StadiumScene';
import { shotPresentation,SHOT_MOTION_SCALE } from '../src/ui/shotOverlay';
import { type DismissalVisual, type UmpireSignal, type ShotVisual } from '../src/ui/shotVisual';
import { crowdCue,type CrowdCue } from '../src/ui/crowdReaction';

afterEach(()=>vi.useRealTimers());

type SceneHarness={
  dismiss(visual:DismissalVisual):void;
  showUmpire(visual:ShotVisual):void;
  appealToUmpire(visual:DismissalVisual|'appeal'):void;
  pendingBoundaryCaption?:string;
  ball:object;
  motion(config:{duration:number;onComplete?:()=>void}):void;
  breakWicket(uprooted:boolean):void;
  reactCrowd(visual:DismissalVisual,cue:CrowdCue):void;
  umpire:{show(signal:UmpireSignal):void;draw(signal:UmpireSignal,progress:number):void;complete(signal:UmpireSignal):void};
};
describe('bowled dismissal timing',()=>{
  it.each(['wicket','wicket-uprooted'] as const)('%s appeals at contact and reveals the dismissal only after the signal',visual=>{
    vi.useFakeTimers();
    const events:string[]=[];
    const scene=new StadiumScene(undefined,caption=>events.push(caption)) as unknown as SceneHarness;
    scene.ball={};
    scene.motion=config=>{setTimeout(()=>config.onComplete?.(),config.duration*SHOT_MOTION_SCALE);};
    scene.breakWicket=uprooted=>events.push(uprooted?'uprooted':'stumps');
    scene.reactCrowd=(shot,cue)=>{if(crowdCue(shot)===cue)events.push('crowd');};
    scene.umpire={show:signal=>events.push(signal),draw:()=>{},complete:signal=>events.push(signal+'-complete')};
    expect(shotPresentation({outcome:'appeal',runs:0},true,visual).caption).toBe('');
    scene.dismiss(visual);
    vi.advanceTimersByTime(100*SHOT_MOTION_SCALE-1);
    expect(events).toEqual([]);
    vi.advanceTimersByTime(1);
    const impact=[visual==='wicket-uprooted'?'uprooted':'stumps','crowd','HOWZAT?'];
    expect(events).toEqual(impact);
    vi.advanceTimersByTime(Math.floor(300*SHOT_MOTION_SCALE)-1);
    expect(events).toEqual(impact);
    vi.advanceTimersByTime(2);
    expect(events).toEqual([...impact,'out']);
    vi.runAllTimers();
    expect(events).toEqual([...impact,'out','out-complete','BOWLED!']);
  });
});

describe('umpire decision timing',()=>{
  it.each([['ground-four','FOUR!'],['aerial-six','SIX!'],['car-park-six','SIX!'],['ground-four','4 RUNS']] as const)('%s waits for the completed signal (%s)',(visual,caption)=>{
    const result=vi.fn(),show=vi.fn(),draw=vi.fn(),complete=vi.fn();
    const scene=new StadiumScene(undefined,result) as unknown as SceneHarness;
    scene.pendingBoundaryCaption=caption;
    scene.umpire={show,draw,complete};
    scene.motion=config=>{
      expect(result).not.toHaveBeenCalled();
      expect(complete).not.toHaveBeenCalled();
      config.onComplete?.();
    };
    scene.showUmpire(visual);
    expect(show).toHaveBeenCalledTimes(1);
    expect(complete).toHaveBeenCalledTimes(1);
    expect(result).toHaveBeenCalledExactlyOnceWith(caption,true);
  });
  it('shows an appeal first, then NOT OUT only once the umpire has decided',()=>{
    vi.useFakeTimers();
    const result=vi.fn(),complete=vi.fn();
    const scene=new StadiumScene(undefined,result) as unknown as SceneHarness;
    scene.umpire={show:vi.fn(),draw:vi.fn(),complete};
    scene.motion=config=>{setTimeout(()=>config.onComplete?.(),config.duration*SHOT_MOTION_SCALE);};
    scene.appealToUmpire('appeal');
    expect(result).toHaveBeenCalledExactlyOnceWith('HOWZAT?');
    vi.advanceTimersByTime(300*SHOT_MOTION_SCALE);
    expect(complete).not.toHaveBeenCalled();
    expect(result).toHaveBeenCalledTimes(1);
    vi.runAllTimers();
    expect(result).toHaveBeenLastCalledWith('NOT OUT',true);
    expect(complete).toHaveBeenCalledWith('not-out');
  });
});
