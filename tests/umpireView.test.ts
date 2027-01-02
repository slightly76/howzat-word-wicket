import { describe, expect, it } from 'vitest';
import { choosePlay, PLAY_KINDS, PLAYS, playSounds, VARIETY, type PlayKind } from '../src/pitch/plays';
import { OUTFIELD } from '../src/pitch/outfield';
import { playTiming } from '../src/pitch/painter';
import { BOWLING_STYLES } from '../src/game/bowling';

const ball=(outcome:'six'|'four'|'runs'|'dot'|'appeal',runs=0)=>({outcome,runs});
const rolls=Array.from({length:400},(_,i)=>i/400);
const kinds=(list:readonly (readonly [PlayKind,number])[])=>list.map(([kind])=>kind).sort();
const shown=(...[delivery,out,field]:[ReturnType<typeof ball>,boolean,'balanced'|'defensive'])=>
  [...new Set(rolls.map(roll=>choosePlay(delivery,out,field,()=>roll)))].sort();
describe("umpire's view",()=>{
  it('shows every result as the right kind of shot, in all its versions',()=>{
    expect(shown(ball('six',6),false,'balanced')).toEqual(kinds(VARIETY.six));
    expect(shown(ball('four',4),false,'balanced')).toEqual(kinds(VARIETY.four));
    expect(shown(ball('runs',4),false,'balanced')).toEqual(kinds(VARIETY.four));
    expect([1,2,3].map(runs=>shown(ball('runs',runs),false,'balanced'))).toEqual([['runs1'],['runs2'],['runs3']]);
    expect(shown(ball('dot'),false,'balanced')).toEqual(kinds(VARIETY.dot));
    expect(shown(ball('appeal'),false,'balanced')).toEqual(kinds(VARIETY.appeal));
    expect(shown(ball('appeal'),true,'balanced')).toEqual(kinds(VARIETY.out));
  });
  it('matches the umpire to the result',()=>{
    for(const [kind] of VARIETY.six)expect(PLAYS[kind].sign).toBe('six');
    for(const [kind] of VARIETY.four)expect(PLAYS[kind].sign).toBe('four');
    for(const [kind] of VARIETY.dot)expect(PLAYS[kind].sign).toBeNull();
    for(const [kind] of VARIETY.appeal)expect(PLAYS[kind].sign).toBe('no');
    for(const [kind] of VARIETY.out)expect(PLAYS[kind].sign).toBe('out');
  });
  it('never takes a slip catch without a slip',()=>{
    expect(shown(ball('appeal'),true,'defensive')).not.toContain('caught-slip');
    expect(shown(ball('appeal'),true,'balanced')).toContain('caught-slip');
  });
  it('does not show the same version twice running',()=>{
    for(const roll of rolls)for(const previous of ['six','four','block','miss'] as const)
      for(const delivery of [ball('six',6),ball('four',4),ball('dot'),ball('appeal')])
        expect(choosePlay(delivery,false,'balanced',()=>roll,previous)).not.toBe(previous);
  });
  it('appeals in the same way whether or not the batter is out',()=>{
    expect(PLAYS.lbw.signal).toBe(PLAYS.pad.signal);
    expect(PLAYS.lbw.moment).toBe(PLAYS.pad.moment);
    expect(PLAYS['caught-behind'].signal).toBe(PLAYS.miss.signal);
    expect(PLAYS['caught-behind'].moment).toBe(PLAYS.miss.moment);
  });
  it('keeps every ball in order and short, whoever is bowling',()=>{
    for(const style of BOWLING_STYLES)for(const kind of PLAY_KINDS){
      const {release,contact,signal,end}=playTiming(kind,style);
      expect(release).toBeGreaterThan(0);
      expect(contact).toBeGreaterThan(release);
      expect(signal).toBeGreaterThan(contact);
      expect(end).toBeGreaterThan(signal);
      // Only the trip to the car park may linger.
      expect(end).toBeLessThan(kind==='six-car'?6.5:5);
    }
  });
  it('follows every ball but a single out of the picture, and is back before the umpire signals',()=>{
    for(const kind of PLAY_KINDS){
      const shown=OUTFIELD[kind],leaves=/^(six|four|runs[23])/.test(kind)&&kind!=='six-car';
      expect(shown!==undefined).toBe(leaves);
      if(shown){expect(shown[0]).toBeGreaterThan(0);expect(shown[1]).toBeGreaterThan(shown[0]+1);expect(shown[1]).toBeLessThanOrEqual(PLAYS[kind].signal);}
    }
  });
  it('never makes a sound that gives the result away before the ball is hit',()=>{
    for(const kind of PLAY_KINDS){
      const timing=playTiming(kind,'medium'),sounds=playSounds(kind,timing);
      expect(sounds.every(([at])=>at>=timing.contact&&at<=timing.signal)).toBe(true);
      expect(sounds.map(([at])=>at)).toEqual(sounds.map(([at])=>at).sort((a,b)=>a-b));
    }
  });
});
