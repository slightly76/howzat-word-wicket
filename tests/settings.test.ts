import { describe,it,expect,vi } from 'vitest';
import { allMatchRules, animationMultiplier, animationsAllowed, CLASSIC_RULES, DEFAULT_SETTINGS, enabledBowlers, FULL_RULES, loadSettings, matchRules, rulesKey, rulesLabel, saveSettings, SETTINGS_KEY, type GameSettings, wordLayout } from '../src/game/settings';
import { startAttack, advanceAttack, attackEnd, bowlerForOver } from '../src/game/match';
import { startMatch, nextOver, nextWord, bowl, nextBowler } from '../src/game/over';
import { fieldForOver } from '../src/ui/fieldSettings';
import { loadRecords, saveRecords, RECORDS_KEY, recordStorageKey, type InningsSummary } from '../src/game/statistics';
import { createShotOverlay, shotPresentation } from '../src/ui/shotOverlay';

function memoryStorage(){
  const data=new Map<string,string>();
  return {getItem:(key:string)=>data.get(key)??null,setItem:(key:string,value:string)=>{data.set(key,value);}};
}
describe('game preferences',()=>{
  it('defaults to current gameplay and normal animations, including corrupt or missing storage',()=>{
    const store=memoryStorage();
    expect(loadSettings(store)).toEqual(DEFAULT_SETTINGS);
    store.setItem(SETTINGS_KEY,'bad json');
    expect(loadSettings(store)).toEqual(DEFAULT_SETTINGS);
    store.setItem(SETTINGS_KEY,JSON.stringify({fast:false,swing:null,spin:'false',changingFields:false,animation:'invalid'}));
    expect(loadSettings(store)).toEqual({...DEFAULT_SETTINGS,fast:false,changingFields:false});
    expect(loadSettings({getItem(){throw Error();},setItem(){throw Error();}})).toEqual(DEFAULT_SETTINGS);
  });
  it('has sound on for players whose saved settings predate it',()=>{
    const store=memoryStorage();
    store.setItem(SETTINGS_KEY,JSON.stringify({fast:false,swing:true,spin:true,changingFields:true,animation:'slow'}));
    expect(loadSettings(store)).toEqual({...DEFAULT_SETTINGS,fast:false,animation:'slow',sound:true});
  });
  it('round trips independently selected preferences and handles disabled storage',()=>{
    const store=memoryStorage();
    const preferences:GameSettings={...DEFAULT_SETTINGS,fast:false,spin:false,animation:'slow',sound:false,words:'hide'};
    expect(saveSettings(preferences,store)).toBe(true);
    expect(loadSettings(store)).toEqual(preferences);
    expect(saveSettings(preferences)).toBe(false);
    expect(matchRules(preferences)).not.toHaveProperty('animation');
    expect(rulesKey(matchRules(preferences))).toBe('0101');
  });
  it('classic is medium only and the field is fixed, while full cricket changes fields',()=>{
    expect(enabledBowlers(CLASSIC_RULES)).toEqual(['medium']);
    expect(rulesLabel(CLASSIC_RULES)).toBe('Classic');
    expect(rulesLabel(FULL_RULES)).toBe('Full cricket');
    expect(Array.from({length:6},(_,i)=>fieldForOver(i,CLASSIC_RULES.changingFields))).toEqual(Array(6).fill('balanced'));
    expect(Array.from({length:3},(_,i)=>fieldForOver(i,FULL_RULES.changingFields))).toEqual(['balanced','attacking','defensive']);
  });
  it.each(allMatchRules())('keeps only enabled bowlers through every replacement attack (%j)',rules=>{
    const allowed=enabledBowlers(rules);
    let attack=startAttack('test',()=>0.7,'medium',allowed);
    for(let n=0;n<10;n++){
      expect(attack.pair.every(style=>allowed.includes(style))).toBe(true);
      expect(attack.nextPair.every(style=>allowed.includes(style))).toBe(true);
      if(allowed.length>1)expect(attack.pair[0]).not.toBe(attack.pair[1]);
      for(let i=attack.startOver;i<attackEnd(attack);i++)expect(bowlerForOver(attack,i)).toBe(attack.pair[(i-attack.startOver)%2]);
      const advertised=bowlerForOver(attack,attackEnd(attack));
      attack=advanceAttack(attack,attackEnd(attack),'test',()=>0.3);
      expect(attack.pair[0]).toBe(advertised);
    }
  });
  it('keeps an existing innings medium only when settings change',()=>{
    const preferences={...CLASSIC_RULES,animation:'off'} as GameSettings;
    let innings=startMatch('BOWL','test',()=>0,'medium',enabledBowlers(preferences));
    preferences.fast=true;
    for(let over=0;over<14;over++){
      expect(innings.over.bowlingStyle).toBe('medium');
      expect(nextBowler(innings)?.style).toBe('medium');
      for(let i=0;i<6;i++){
        innings=bowl(innings,innings.over.answer).innings;
        if(innings.status==='between-words')innings=nextWord(innings,innings.over.answer==='BOWL'?'CATS':'BOWL');
      }
      innings=nextOver(innings,4,()=>'BOWL','medium',()=>0);
    }
  });
  it('has distinct animation scales and preserves reduced-motion accessibility',()=>{
    expect(animationMultiplier('off')).toBe(0);
    expect(animationMultiplier('fast')).toBeLessThan(1);
    expect(animationMultiplier('normal')).toBe(1);
    expect(animationMultiplier('slow')).toBeGreaterThan(1);
    expect(animationsAllowed('off')).toBe(false);
    vi.stubGlobal('window',{matchMedia:()=>({matches:true})});
    try{expect(animationsAllowed('slow')).toBe(false);}finally{vi.unstubAllGlobals();}
  });
  it('can finish a current cutaway when changing animation speed without duplicate results',()=>{
    vi.useFakeTimers();
    try{
      const show=vi.fn(),hide=vi.fn(),done=vi.fn();
      const overlay=createShotOverlay(show,hide);
      overlay.show(shotPresentation({outcome:'runs',runs:1},false),done,true);
      overlay.finish();overlay.result();vi.runAllTimers();
      expect(done).toHaveBeenCalledTimes(1);
      expect(hide).toHaveBeenCalledTimes(1);
    }finally{vi.useRealTimers();}
  });
  it('preserves existing full-cricket records and separates each custom ruleset, not animation speed',()=>{
    const store=memoryStorage();
    const summary:InningsSummary={mode:'ten',runs:12,balls:6,fours:0,sixes:1,wordsSolved:1,result:'out'};
    expect(recordStorageKey(FULL_RULES)).toBe(RECORDS_KEY);
    expect(new Set(allMatchRules().map(recordStorageKey)).size).toBe(16);
    saveRecords({ten:summary},store);
    expect(loadRecords(store,recordStorageKey(FULL_RULES)).ten).toEqual(summary);
    expect(loadRecords(store,recordStorageKey(CLASSIC_RULES))).toEqual({});
    saveRecords({ten:{...summary,runs:8}},store,recordStorageKey(CLASSIC_RULES));
    expect(loadRecords(store,recordStorageKey(FULL_RULES)).ten?.runs).toBe(12);
    expect(loadRecords(store,recordStorageKey(CLASSIC_RULES)).ten?.runs).toBe(8);
    expect(recordStorageKey(matchRules({...DEFAULT_SETTINGS,animation:'fast'} as GameSettings))).toBe(RECORDS_KEY);
  });
  it('only puts the words beside the pitch where there is room',()=>{
    expect(wordLayout('auto',true)).toBe('beside');
    expect(wordLayout('auto',false)).toBe('dim');
    expect(wordLayout('beside',false)).toBe('dim');
    expect(wordLayout('hide',true)).toBe('hide');
    expect(wordLayout('stay',false)).toBe('stay');
  });
});
