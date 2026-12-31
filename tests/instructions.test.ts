import { describe, expect, it } from 'vitest';
import { instructionsMarkup, saveSkipInstructions, skipInstructions, SKIP_INSTRUCTIONS_KEY } from '../src/ui/instructions';

describe('quick-start instructions',()=>{
  it('explains how word length and balls are connected, including the revised wording',()=>{
    const html=instructionsMarkup('Complete rules go here.');
    expect(html).toContain('four, five or six-letter word');
    expect(html).toContain('Each valid guess uses one ball');
    expect(html).toContain('Solve a word early and another begins immediately.');
    expect(html).toContain('Unfinished words return in later overs bowled at the same length.');
    expect(html).toContain('NEW WORD · 3 BALLS LEFT');
    expect(html).toContain('Complete rules go here.');
    expect(html).toContain('Spell HOWZAT and you\'re out!');
  });
  it('defaults to showing the guide and persists both checkbox states',()=>{
    const storageData=new Map<string,string>();
    const storage={getItem:(key:string)=>storageData.get(key)??null,setItem:(key:string,value:string)=>{storageData.set(key,value);}};
    expect(skipInstructions(storage)).toBe(false);
    expect(saveSkipInstructions(true,storage)).toBe(true);
    expect(storageData.get(SKIP_INSTRUCTIONS_KEY)).toBe('true');
    expect(skipInstructions(storage)).toBe(true);
    expect(saveSkipInstructions(false,storage)).toBe(true);
    expect(skipInstructions(storage)).toBe(false);
  });
  it('fails safely when storage is unavailable or disabled',()=>{
    const blocked={getItem:()=>{throw Error('blocked');},setItem:()=>{throw Error('blocked');}};
    expect(skipInstructions()).toBe(false);
    expect(skipInstructions(blocked)).toBe(false);
    expect(saveSkipInstructions(true)).toBe(false);
    expect(saveSkipInstructions(true,blocked)).toBe(false);
  });
});
