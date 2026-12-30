import { describe, expect, it } from 'vitest';
import { shotVisual, dotBallAction, CAR_PARK_SIX_CHANCE, umpireSignalForVisual, SHOT_LINGER_MS } from '../src/ui/shotVisual';
import { shotPresentation } from '../src/ui/shotOverlay';

describe('run-specific cricket scenes',()=>{
  it.each([[1,'single'],[2,'double'],[3,'fielded'],[4,'ground-four']] as const)(
    '%i runs selects %s', (runs,visual)=>{
      expect(shotVisual({outcome:'runs',runs},false)).toBe(visual);
      expect(shotPresentation({outcome:'runs',runs},false).duration).toBe(SHOT_LINGER_MS[visual]);
    }
  );
  it('alternates defensive shots and leaves for dot balls only',()=>{
    const visual=shotVisual({outcome:'dot',runs:0},false);
    expect([0,1,2,3].map(n=>dotBallAction(visual,n))).toEqual([
      'defensive-shot','leave','defensive-shot','leave',
    ]);
    for(const other of ['appeal','wicket','single','double','fielded','ground-four','aerial-six','car-park-six'] as const){
      expect(dotBallAction(other,1)).toBeUndefined();
    }
    expect(shotPresentation({outcome:'dot',runs:0},false)).toMatchObject({
      caption:'DOT BALL',emphasis:'ordinary',duration:SHOT_LINGER_MS.defend,
    });
  });
  it('only adds umpire insets for a surviving appeal or a boundary cutaway',()=>{
    expect(umpireSignalForVisual('appeal')).toBe('not-out');
    expect(umpireSignalForVisual('ground-four')).toBe('four');
    expect(umpireSignalForVisual('aerial-six')).toBe('six');
    expect(umpireSignalForVisual('car-park-six')).toBe('six');
    for(const visual of ['wicket','defend','single','double','fielded'] as const){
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
    expect(shotVisual(six,true,()=>0)).toBe('wicket');
    expect(shotVisual({outcome:'four',runs:4},false,()=>0)).toBe('ground-four');
    expect(shotPresentation(six,false,'car-park-six')).toEqual({
      caption:'SIX!',emphasis:'boundary',duration:SHOT_LINGER_MS['car-park-six'],
    });
    expect(SHOT_LINGER_MS['car-park-six']).toBeGreaterThan(SHOT_LINGER_MS['aerial-six']);
  });
  it('shows ground and airborne boundaries, not the same generic hit',()=>{
    expect(shotVisual({outcome:'four',runs:4},false)).toBe('ground-four');
    expect(shotVisual({outcome:'six',runs:6},false)).toBe('aerial-six');
    expect(shotVisual({outcome:'dot',runs:0},false)).toBe('defend');
    expect(shotVisual({outcome:'appeal',runs:0},false)).toBe('appeal');
    expect(shotVisual({outcome:'appeal',runs:0},true)).toBe('wicket');
  });
});
