import { describe, expect, it } from 'vitest';
import { shotVisual, umpireSignalForVisual, SHOT_LINGER_MS } from '../src/ui/shotVisual';
import { shotPresentation } from '../src/ui/shotOverlay';

describe('run-specific cricket scenes',()=>{
  it.each([[1,'single'],[2,'double'],[3,'fielded'],[4,'ground-four']] as const)(
    '%i runs selects %s', (runs,visual)=>{
      expect(shotVisual({outcome:'runs',runs},false)).toBe(visual);
      expect(shotPresentation({outcome:'runs',runs},false).duration).toBe(SHOT_LINGER_MS[visual]);
    }
  );
  it('only adds umpire insets for a surviving appeal or a boundary cutaway',()=>{
    expect(umpireSignalForVisual('appeal')).toBe('not-out');
    expect(umpireSignalForVisual('ground-four')).toBe('four');
    expect(umpireSignalForVisual('aerial-six')).toBe('six');
    for(const visual of ['wicket','defend','single','double','fielded'] as const){
      expect(umpireSignalForVisual(visual)).toBeUndefined();
    }
  });
  it('shows ground and airborne boundaries, not the same generic hit',()=>{
    expect(shotVisual({outcome:'four',runs:4},false)).toBe('ground-four');
    expect(shotVisual({outcome:'six',runs:6},false)).toBe('aerial-six');
    expect(shotVisual({outcome:'dot',runs:0},false)).toBe('defend');
    expect(shotVisual({outcome:'appeal',runs:0},false)).toBe('appeal');
    expect(shotVisual({outcome:'appeal',runs:0},true)).toBe('wicket');
  });
});
