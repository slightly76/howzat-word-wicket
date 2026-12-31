import { describe, expect, it } from 'vitest';
import { commentaryMood, mouthOpen, speechDuration, overCommentary } from '../src/ui/commentator';

describe('pavilion commentator',()=>{
  it('reacts to delivery results without changing them',()=>{
    expect(commentaryMood()).toBe('neutral');
    expect(commentaryMood({outcome:'dot',runs:0})).toBe('neutral');
    expect(commentaryMood({outcome:'runs',runs:1})).toBe('pleased');
    expect(commentaryMood({outcome:'four',runs:4})).toBe('pleased');
    expect(commentaryMood({outcome:'six',runs:6})).toBe('pleased');
    expect(commentaryMood({outcome:'appeal',runs:0})).toBe('concerned');
    expect(commentaryMood({outcome:'appeal',runs:0},true)).toBe('out');
  });
  it('finishes speaking and never leaves the mouth open',()=>{
    const duration=speechDuration('Nicely played!');
    expect(duration).toBe(550);
    expect(mouthOpen(0,duration)).toBe(false);
    expect(mouthOpen(120,duration)).toBe(true);
    expect(mouthOpen(350,duration)).toBe(false);
    expect(mouthOpen(duration,duration)).toBe(false);
    expect(speechDuration('Long commentary. '.repeat(40))).toBe(2400);
  });
});


describe('over announcements',()=>{
  it('introduces the actual opening bowler, formation and word length',()=>{
    expect(overCommentary('medium','balanced',6,false,'opening')).toBe('Medium pace to open. Balanced field. Find a 6-letter word.');
  });
  it('announces each bowling style and field setting',()=>{
    expect(overCommentary('fast','attacking',4,false,'rotation','balanced')).toContain('Fast bowling from the other end. Attacking field.');
    expect(overCommentary('spin','defensive',5,false,'rotation','attacking')).toContain('Spin bowling from the other end. Defensive field.');
    expect(overCommentary('swing','balanced',6,false,'rotation','defensive')).toContain('Swing bowling from the other end. Balanced field.');
  });
  it('distinguishes a fresh attack and retains the resumed word guidance',()=>{
    expect(overCommentary('swing','attacking',5,true,'new-attack','balanced')).toBe('New attack: swing bowling. Attacking field. Resume your 5-letter word; see earlier guesses.');
  });
  it('does not claim a field change if the field stays the same',()=>{
    expect(overCommentary('medium','balanced',4,false,'rotation','balanced')).toContain('Still a balanced field.');
  });
});
