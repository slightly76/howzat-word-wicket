import { describe, expect, it } from 'vitest';
import { renderSound, resultCue, Sounds, SOUND_CUES, SOUND_RATE } from '../src/ui/sound';

function seeded(){let seed=7;return ()=>(seed=seed*16807%2147483647)/2147483647;}
describe('generated sounds',()=>{
  it.each([...SOUND_CUES])('draws %s without clipping, gaps or a click at the end',cue=>{
    const wave=renderSound(cue,seeded());
    let peak=0;
    for(const value of wave)peak=Math.max(peak,Math.abs(value));
    expect(wave.every(Number.isFinite)).toBe(true);
    expect(peak).toBeGreaterThan(.2);
    expect(peak).toBeLessThanOrEqual(.801);
    expect(Math.abs(wave[wave.length-1])).toBe(0);
    expect(wave.length/SOUND_RATE).toBeLessThanOrEqual(2.6);
  });
  it('sums up a ball in one sound when there is no animation',()=>{
    expect(resultCue({outcome:'six',runs:6},false)).toBe('cheer');
    expect(resultCue({outcome:'runs',runs:2},false)).toBe('clap');
    expect(resultCue({outcome:'appeal',runs:0},false)).toBe('sigh');
    expect(resultCue({outcome:'appeal',runs:0},true)).toBe('out');
    expect(resultCue({outcome:'dot',runs:0},false)).toBeUndefined();
  });
});
describe('sound player',()=>{
  it('makes nothing until unlocked, and never when switched off',()=>{
    let made=0;
    const sounds=new Sounds(()=>{made++;throw Error('no audio');});
    sounds.play('bat');
    expect(made).toBe(0);
    sounds.enabled=false;sounds.unlock();
    expect(made).toBe(0);
  });
  it('carries on without sound when the device has none',()=>{
    const sounds=new Sounds(()=>{throw Error('no audio');});
    sounds.unlock();sounds.play('cheer');sounds.sample('bat');sounds.hush();sounds.suspend();
    expect(sounds.enabled).toBe(true);
  });
});
