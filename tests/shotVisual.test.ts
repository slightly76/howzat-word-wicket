import { describe, expect, it } from 'vitest';
import { shotVisual, dotBallAction, dismissalVisual, dismissalPreviewRoll, dismissalCaption, DISMISSAL_VARIANTS, CAR_PARK_SIX_CHANCE, umpireSignalForVisual, SHOT_LINGER_MS } from '../src/ui/shotVisual';
import { shotPresentation, SHOT_MOTION_SCALE } from '../src/ui/shotOverlay';
import { DELIVERY_PROFILES } from '../src/ui/deliveryMotion';
import { fieldingDurationDelta } from '../src/ui/fieldingPose';
import { runningDurationDelta } from '../src/ui/runningPose';
import { keeperDurationDelta } from '../src/ui/keeperPose';
const runUpExtension=Math.round((DELIVERY_PROFILES.medium.approachMs-270)*SHOT_MOTION_SCALE);

describe('run-specific cricket scenes',()=>{
  it.each([[1,'single'],[2,'double'],[3,'fielded'],[4,'ground-four']] as const)(
    '%i runs selects %s', (runs,visual)=>{
      expect(shotVisual({outcome:'runs',runs},false)).toBe(visual);
      expect(shotPresentation({outcome:'runs',runs},false).duration).toBe(SHOT_LINGER_MS[visual]+runUpExtension+Math.round(fieldingDurationDelta(visual)*SHOT_MOTION_SCALE)+Math.round(runningDurationDelta(visual)*SHOT_MOTION_SCALE)+Math.round(keeperDurationDelta(visual)*SHOT_MOTION_SCALE));
    }
  );
  it('alternates defensive shots and leaves for dot balls only',()=>{
    const visual=shotVisual({outcome:'dot',runs:0},false);
    expect([0,1,2,3].map(n=>dotBallAction(visual,n))).toEqual([
      'defensive-shot','leave','defensive-shot','leave',
    ]);
    for(const other of ['appeal','wicket','single','double','fielded','ground-four','aerial-six','car-park-six','wicket-uprooted','caught-field','caught-behind','caught-slip','caught-bowled','lbw'] as const){
      expect(dotBallAction(other,1)).toBeUndefined();
    }
    expect(shotPresentation({outcome:'dot',runs:0},false)).toMatchObject({
      caption:'DOT BALL',emphasis:'ordinary',duration:SHOT_LINGER_MS.defend+runUpExtension+Math.round(keeperDurationDelta("defend")*SHOT_MOTION_SCALE),
    });
  });
  it('adds correct umpire insets for appeals, boundaries and adjudicated dismissals',()=>{
    expect(umpireSignalForVisual('appeal')).toBe('not-out');
    expect(umpireSignalForVisual('ground-four')).toBe('four');
    expect(umpireSignalForVisual('aerial-six')).toBe('six');
    expect(umpireSignalForVisual('car-park-six')).toBe('six');
    for(const visual of ['wicket','wicket-uprooted','caught-field','caught-behind','caught-slip','caught-bowled','lbw'] as const)expect(umpireSignalForVisual(visual)).toBe('out');
    for(const visual of ['defend','single','double','fielded'] as const){
      expect(umpireSignalForVisual(visual)).toBeUndefined();
    }
  });
  it('chooses the car park with a one-in-thirty chance only on sixes',()=>{
    const six={outcome:'six',runs:6} as const;
    expect(CAR_PARK_SIX_CHANCE).toBe(1/30);
    expect(shotVisual(six,false,()=>0)).toBe('car-park-six');
    expect(shotVisual(six,false,()=>CAR_PARK_SIX_CHANCE-0.00001)).toBe('car-park-six');
    expect(shotVisual(six,false,()=>CAR_PARK_SIX_CHANCE)).toBe('aerial-six');
    expect(shotVisual(six,false,()=>0.9)).toBe('aerial-six');
    expect(shotVisual(six,true,()=>0)).toBe('wicket-uprooted');
    expect(shotVisual({outcome:'four',runs:4},false,()=>0)).toBe('ground-four');
    expect(shotPresentation(six,false,'car-park-six')).toEqual({
      caption:'',emphasis:'boundary',duration:SHOT_LINGER_MS['car-park-six']+runUpExtension,
    });
    expect(SHOT_LINGER_MS['car-park-six']).toBeGreaterThan(SHOT_LINGER_MS['aerial-six']);
  });
  it('chooses seven dismissal scenes with a rare single-stump variant and deterministic previews',()=>{
    const out={outcome:'appeal',runs:0} as const;
    expect(DISMISSAL_VARIANTS.reduce((n,x)=>n+x.weight,0)).toBe(100);
    expect(DISMISSAL_VARIANTS[0].weight).toBe(4);
    expect(DISMISSAL_VARIANTS[0].weight).toBeLessThan(Math.min(...DISMISSAL_VARIANTS.slice(1).map(x=>x.weight)));
    for(const {visual,preview} of DISMISSAL_VARIANTS){
      const roll=dismissalPreviewRoll(preview)!;
      expect(dismissalVisual(roll)).toBe(visual);
      expect(shotVisual(out,true,()=>roll)).toBe(visual);
      expect(shotVisual(out,false,()=>roll)).toBe('appeal');
      expect(shotPresentation(out,true,visual)).toMatchObject({
        caption:visual==='wicket'||visual==='wicket-uprooted'?'':'HOWZAT?',
        duration:SHOT_LINGER_MS[visual]+runUpExtension+Math.round(fieldingDurationDelta(visual)*SHOT_MOTION_SCALE)+Math.round(runningDurationDelta(visual)*SHOT_MOTION_SCALE)+Math.round(keeperDurationDelta(visual)*SHOT_MOTION_SCALE),emphasis:'wicket',
      });
      expect(SHOT_LINGER_MS[visual]).toBeGreaterThan(SHOT_LINGER_MS.appeal);
    }
    expect(dismissalPreviewRoll('unknown')).toBeUndefined();
    expect(dismissalCaption('caught-field')).toBe('CAUGHT!');
    expect(dismissalCaption('caught-behind')).toBe('CAUGHT BEHIND!');
    expect(dismissalCaption('caught-slip')).toBe('CAUGHT AT SLIP!');
    expect(dismissalCaption('caught-bowled')).toBe('CAUGHT & BOWLED!');
    expect(dismissalCaption('lbw')).toBe('LBW!');
  });
  it('shows ground and airborne boundaries, not the same generic hit',()=>{
    expect(shotVisual({outcome:'four',runs:4},false)).toBe('ground-four');
    expect(shotVisual({outcome:'six',runs:6},false)).toBe('aerial-six');
    expect(shotVisual({outcome:'dot',runs:0},false)).toBe('defend');
    expect(shotVisual({outcome:'appeal',runs:0},false)).toBe('appeal');
    expect(shotVisual({outcome:'appeal',runs:0},true)).toBe('wicket');
  });
});
