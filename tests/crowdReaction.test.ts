import { describe,expect,it } from 'vitest';
import { crowdCue,crowdJumpOffset,CROWD_REACTION_MS,OUT_FIELD_ROPE_EDGE } from '../src/ui/crowdReaction';
import { SHOT_LINGER_MS } from '../src/ui/shotVisual';

describe('crowd reaction',()=>{
  it.each(['ground-four','aerial-six'] as const)('cheers once the ball crosses the rope: %s',visual=>{
    expect(crowdCue(visual)).toBe('boundary');
    expect(OUT_FIELD_ROPE_EDGE).toBe(261);
  });
  it.each(['caught-field','caught-behind','caught-bowled'] as const)('cheers on the completed catch: %s',visual=>{
    expect(crowdCue(visual)).toBe('catch');
  });
  it('reacts to broken stumps and the LBW verdict, not the initial appeal',()=>{
    expect(crowdCue('wicket')).toBe('stumps');
    expect(crowdCue('wicket-uprooted')).toBe('stumps');
    expect(crowdCue('lbw')).toBe('verdict');
    expect(crowdCue('appeal')).toBeUndefined();
  });
  it.each(['defend','single','double','fielded','car-park-six'] as const)('leaves the crowd still for %s',visual=>{
    expect(crowdCue(visual)).toBeUndefined();
  });
  it('staggered jumps stay within whole pixel bounds and return to the resting pose',()=>{
    for(let i=0;i<50;i++){
      expect(crowdJumpOffset(0,i,4)).toBe(0);
      expect(crowdJumpOffset(1,i,4)).toBe(0);
      for(let t=0;t<=100;t++){
        const offset=crowdJumpOffset(t/100,i,4);
        expect(Number.isInteger(offset)).toBe(true);
        expect(offset).toBeGreaterThanOrEqual(0);
        expect(offset).toBeLessThanOrEqual(4);
      }
    }
    expect(crowdJumpOffset(.1,0,4)).toBeGreaterThan(0);
    expect(crowdJumpOffset(.1,4,4)).toBe(0);
    expect(CROWD_REACTION_MS).toBeLessThan(SHOT_LINGER_MS['ground-four']);
  });
});
