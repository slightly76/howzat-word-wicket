import { describe, expect, it } from 'vitest';
import { FULL_RULES_SECTIONS, fullRulesMarkup } from '../src/ui/fullRules';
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
  it('splits the full rules into short sections that follow the real rules',()=>{
    expect(FULL_RULES_SECTIONS.map(section=>section.heading)).toEqual([
      'Overs and words','Scoring','HOWZAT letters','Ask Partner','The bowlers','Matches','The balls beside your guesses',
    ]);
    for(const {points} of FULL_RULES_SECTIONS)for(const point of points)expect(point.length).toBeLessThan(260);
    const html=fullRulesMarkup();
    expect(html).toContain('<th scope="row">Six runs</th><td>1–4</td><td>1–3</td>');
    expect(html).toContain('<th scope="row">Four runs</th><td>5–6</td><td>4–5</td>');
    expect(html).toContain('<td>6</td><td>4</td><td>3</td><td>2</td><td>1</td><td>0</td>');
    expect(html).toContain('After three guesses at a word, your partner can show you one letter in its place for one HOWZAT letter.');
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
