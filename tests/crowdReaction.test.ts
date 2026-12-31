import { describe,expect,it } from 'vitest';
import { crowdCue,crowdJumpOffset,crowdPlacard,placardHolder,placardRaised,PLACARD_GLYPHS,CROWD_REACTION_MS,OUT_FIELD_ROPE_EDGE } from '../src/ui/crowdReaction';
import { SHOT_LINGER_MS } from '../src/ui/shotVisual';

describe('crowd reaction',()=>{
  it.each(['ground-four','aerial-six'] as const)('cheers once the ball crosses the rope: %s',visual=>{
    expect(crowdCue(visual)).toBe('boundary');
    expect(OUT_FIELD_ROPE_EDGE).toBe(261);
  });
  it.each(['caught-field','caught-behind','caught-slip','caught-bowled'] as const)('cheers on the completed catch: %s',visual=>{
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
  it('uses only the appropriate confirmed-event sign',()=>{
    expect(crowdPlacard('ground-four')).toBe('4');
    expect(crowdPlacard('aerial-six')).toBe('6');
    for(const shot of ['wicket','wicket-uprooted','caught-field','caught-behind','caught-slip','caught-bowled','lbw'] as const)expect(crowdPlacard(shot)).toBe('OUT');
    for(const shot of ['defend','single','double','fielded','appeal','car-park-six'] as const)expect(crowdPlacard(shot)).toBeUndefined();
  });
  it('keeps placards sparse, staggered and hidden at rest',()=>{
    expect(Array.from({length:3},(_,r)=>Array.from({length:64},(_,c)=>placardHolder('pitch',r,c))).flat().filter(Boolean)).toHaveLength(2);
    expect(placardHolder('pitch',1,2)).toBe(false);
    expect(Array.from({length:7},(_,r)=>Array.from({length:5},(_,c)=>placardHolder('outfield',r,c))).flat().filter(Boolean)).toHaveLength(1);
    for(let i=0;i<35;i++){
      expect(placardRaised(0,i)).toBe(false);
      expect(placardRaised(.5,i)).toBe(true);
      expect(placardRaised(1,i)).toBe(false);
    }
    expect(PLACARD_GLYPHS['4']).toHaveLength(7);
    expect(PLACARD_GLYPHS['6']).toHaveLength(7);
    expect(PLACARD_GLYPHS.O).toHaveLength(5);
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
