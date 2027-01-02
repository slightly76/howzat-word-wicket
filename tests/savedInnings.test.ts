import { describe,it,expect } from 'vitest';
import { clearInnings, INNINGS_KEY, loadInnings, saveInnings, type SavedInnings } from '../src/game/savedInnings';
import { bowl, buyPartnerHint, nextBowler, nextOver, nextWord, startMatch, type Innings } from '../src/game/over';
import { CLASSIC_RULES, FULL_RULES } from '../src/game/settings';

function memoryStorage(){
  const data=new Map<string,string>();
  return {
    getItem:(key:string)=>data.get(key)??null,
    setItem:(key:string,value:string)=>{data.set(key,value);},
    removeItem:(key:string)=>{data.delete(key);},
  };
}
const play=(innings:Innings,...words:string[])=>words.reduce((state,word)=>{
  const result=bowl(state,word);
  expect(result.error).toBeUndefined();
  return result.innings;
},innings);
const save=(innings:Innings):SavedInnings=>({innings,rules:{...FULL_RULES},played:[innings.over.answer]});
const start=(answer='PITCH')=>startMatch(answer,'ten',()=>0);

describe('saved innings',()=>{
  it('restores an innings exactly, and it plays on identically',()=>{
    const store=memoryStorage();
    const saved={...save(play(start(),'STARE','CLOUT')),rules:{...CLASSIC_RULES}};
    expect(saveInnings(saved,store)).toBe(true);
    const loaded=loadInnings(store)!;
    expect(loaded).toEqual(saved);
    expect(bowl(loaded.innings,'PITCH')).toEqual(bowl(saved.innings,'PITCH'));
    expect(nextBowler(loaded.innings)).toEqual(nextBowler(saved.innings));
  });
  it('restores a replacement word, a partner clue and the gap between overs',()=>{
    const store=memoryStorage();
    const replaced=nextWord(play(start(),'PITCH'),'GLOVE');
    const hinted=buyPartnerHint(play(start(),'STARE','CLOUT','TOUCH'),()=>0);
    expect(hinted.hint).toBeDefined();
    const between=play(start(),'STARE','CLOUT','TOUCH','TOUCH','TOUCH','TOUCH');
    expect(between.status).toBe('between-overs');
    const resumed=nextOver(between,5,()=>'GLOVE');
    const otherLength=nextOver(between,4,()=>'BOWL');
    expect(otherLength.pendingWords[5]?.answer).toBe('PITCH');
    for(const innings of [start(),replaced,hinted.innings,between,resumed,otherLength]){
      expect(saveInnings(save(innings),store)).toBe(true);
      expect(loadInnings(store)?.innings).toEqual(innings);
    }
  });
  it('clears the save once an innings is over',()=>{
    const store=memoryStorage();
    saveInnings(save(start()),store);
    const out=play({...start('FUZZY'),appeals:1},'STALE','STALE','STALE','STALE','STALE','STALE');
    expect(out.status).toBe('out');
    expect(saveInnings(save(out),store)).toBe(false);
    expect(store.getItem(INNINGS_KEY)).toBeNull();
    saveInnings(save(start()),store);
    clearInnings(store);
    expect(loadInnings(store)).toBeUndefined();
  });
  it('ignores damaged and inconsistent saves',()=>{
    const store=memoryStorage();
    const good=save(play(start(),'STARE'));
    const load=(value:unknown)=>{store.setItem(INNINGS_KEY,JSON.stringify(value));return loadInnings(store);};
    const withInnings=(change:object)=>load({...good,innings:{...good.innings,...change}});
    const withOver=(change:object)=>withInnings({over:{...good.innings.over,...change}});
    expect(load(good)).toEqual(good);
    store.setItem(INNINGS_KEY,'bad json');
    expect(loadInnings(store)).toBeUndefined();
    for(const value of [null,[],{},{...good,rules:{}},{...good,played:['QQQQQ']},{...good,played:undefined}])expect(load(value)).toBeUndefined();
    for(const change of [{mode:'toString'},{status:'out'},{status:'between-overs'},{score:-1},{appeals:6},{completedOvers:10},{attack:undefined},{pendingWords:{7:{}}},{stats:{}}])expect(withInnings(change)).toBeUndefined();
    for(const change of [{answer:'QQQQQ'},{answer:'GLOVE'},{wordLength:4},{bowlingStyle:'googly'},{wordStart:9},{exactPositions:[true]},{partnerHint:{position:0,letter:'Z'}},{deliveries:[{}]}])expect(withOver(change)).toBeUndefined();
  });
  it('copes with missing or blocked storage',()=>{
    const fail=()=>{throw Error();};
    const blocked={getItem:fail,setItem:fail,removeItem:fail};
    for(const store of [undefined,blocked]){
      expect(saveInnings(save(start()),store)).toBe(false);
      expect(loadInnings(store)).toBeUndefined();
      expect(()=>clearInnings(store)).not.toThrow();
    }
  });
});
