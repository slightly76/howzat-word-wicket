import { describe, expect, it } from 'vitest';
import { shotVisual, SHOT_LINGER_MS } from '../src/ui/shotVisual';
import { shotPresentation } from '../src/ui/shotOverlay';

describe('run-specific cricket scenes',()=>{
  it.each([[1,'single'],[2,'double'],[3,'fielded'],[4,'ground-four']] as const)(
    '%i runs selects %s', (runs,visual)=>{
      expect(shotVisual({outcome:'runs',runs},false)).toBe(visual);
      expect(shotPresentation({outcome:'runs',runs},false).duration).toBe(SHOT_LINGER_MS[visual]);
    }
  );
  it('shows ground and airborne boundaries, not the same generic hit',()=>{
    expect(shotVisual({outcome:'four',runs:4},false)).toBe('ground-four');
    expect(shotVisual({outcome:'six',runs:6},false)).toBe('aerial-six');
    expect(shotVisual({outcome:'dot',runs:0},false)).toBe('defend');
    expect(shotVisual({outcome:'appeal',runs:0},false)).toBe('appeal');
    expect(shotVisual({outcome:'appeal',runs:0},true)).toBe('wicket');
  });
});
