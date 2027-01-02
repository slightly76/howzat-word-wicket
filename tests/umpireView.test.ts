import { describe, expect, it } from 'vitest';
import { PLAY_CAPTION, playKind, playSounds } from '../src/pitch/UmpireView';
import { playTiming, type PlayKind } from '../src/pitch/painter';
import { BOWLING_STYLES } from '../src/game/bowling';

const KINDS=Object.keys(PLAY_CAPTION) as PlayKind[];
describe("umpire's view",()=>{
  it('shows every result as the right kind of shot',()=>{
    expect(playKind({outcome:'six',runs:6},false)).toBe('six');
    expect(playKind({outcome:'four',runs:4},false)).toBe('four');
    expect(playKind({outcome:'runs',runs:4},false)).toBe('four');
    expect([1,2,3].map(runs=>playKind({outcome:'runs',runs},false))).toEqual(['runs1','runs2','runs3']);
    expect(playKind({outcome:'dot',runs:0},false)).toBe('block');
    expect(playKind({outcome:'appeal',runs:0},false)).toBe('miss');
    expect(playKind({outcome:'appeal',runs:0},true)).toBe('bowled');
  });
  it('keeps every ball in order and short, whoever is bowling',()=>{
    for(const style of BOWLING_STYLES)for(const kind of KINDS){
      const {release,contact,signal,end}=playTiming(kind,style);
      expect(release).toBeGreaterThan(0);
      expect(contact).toBeGreaterThan(release);
      expect(signal).toBeGreaterThan(contact);
      expect(end).toBeGreaterThan(signal);
      expect(end).toBeLessThan(4.5);
    }
  });
  it('never makes a sound that gives the result away before the ball is hit',()=>{
    for(const kind of KINDS){
      const timing=playTiming(kind,'medium'),sounds=playSounds(kind,timing);
      expect(sounds.every(([at])=>at>=timing.contact&&at<=timing.signal)).toBe(true);
      expect(sounds.map(([at])=>at)).toEqual(sounds.map(([at])=>at).sort((a,b)=>a-b));
    }
  });
});
