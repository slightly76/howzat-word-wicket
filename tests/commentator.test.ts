import { describe, expect, it } from 'vitest';
import { commentaryMood, mouthOpen, speechDuration } from '../src/ui/commentator';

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
