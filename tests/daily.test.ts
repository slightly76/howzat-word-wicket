import { describe, expect, it } from 'vitest';
import { currentStreak, DAILY_INNINGS_KEY, DAILY_LOG_KEY, dailyBall, dailyDate, dailyNumber, dailyPlan, loadDaily, loadDailyLog, recordDaily, saveDaily, saveDailyLog, shareText, startDaily, type DailyGame, type DailyLog, type DailyResult } from '../src/game/daily';
import { bowl, nextOver, nextWord } from '../src/game/over';
import { INNINGS_KEY, loadInnings } from '../src/game/savedInnings';
import { inningsSummary } from '../src/game/statistics';
import { deliveryReport } from '../src/ui/commentary';
import { acceptedGuesses } from '../src/game/words';

const DAY='2027-01-02';
function memoryStorage(){
  const data=new Map<string,string>();
  return {
    getItem:(key:string)=>data.get(key)??null,
    setItem:(key:string,value:string)=>{data.set(key,value);},
    removeItem:(key:string)=>{data.delete(key);},
  };
}
/** Solve every word, or guess the same wrong word every ball. */
function play(date:string,balls:number,solve:boolean):DailyGame{
  let {innings,balls:log}=startDaily(date);
  const plan=dailyPlan(date);
  for(let i=0;i<balls;i++){
    const {length,words}=plan.overs[innings.completedOvers];
    const miss=[...acceptedGuesses].find(word=>word.length===length&&!words.includes(word))!;
    const result=bowl(innings,solve?innings.over.answer:miss);
    innings=result.innings;
    log=[...log,dailyBall(result.delivery!,innings.status==='out')];
    if(innings.status==='between-words')innings=nextWord(innings,words[innings.over.wordNumber]);
    else if(innings.status==='between-overs'&&i<balls-1){
      const next=plan.overs[innings.completedOvers];
      innings=nextOver(innings,next.length,()=>next.words[0]);
    }
  }
  return {date,innings,balls:log};
}
const result=(date:string,runs:number):DailyResult=>({date,balls:['runs'],summary:{mode:'daily',runs,balls:1,fours:0,sixes:0,wordsSolved:0,result:'out'}});

describe('daily match',()=>{
  it('uses the local calendar day and counts from the first one',()=>{
    expect(dailyDate(new Date(2027,0,2,23,59))).toBe('2027-01-02');
    expect(dailyDate(new Date(2027,8,9,0,0))).toBe('2027-09-09');
    expect([DAY,'2027-01-03','2028-01-02'].map(dailyNumber)).toEqual([1,2,366]);
  });
  it('gives everyone the same words and bowlers, which change each day',()=>{
    expect(dailyPlan(DAY)).toEqual(dailyPlan(DAY));
    expect(startDaily(DAY)).toEqual(startDaily(DAY));
    const plans=Array.from({length:60},(_,i)=>dailyPlan(dailyDate(new Date(2027,0,2+i))));
    expect(new Set(plans.map(plan=>plan.overs[0].words[0])).size).toBeGreaterThan(50);
    for(const {overs} of plans){
      expect(overs).toHaveLength(2);
      expect(overs[0].length).not.toBe(overs[1].length);
      for(const {length,words} of overs){
        expect(words).toHaveLength(6);
        expect(words.every(word=>word.length===length&&acceptedGuesses.has(word))).toBe(true);
      }
      expect(new Set(overs.flatMap(over=>over.words)).size).toBe(12);
    }
  });
  it('lasts two overs, whether or not any words are solved',()=>{
    const perfect=play(DAY,12,true);
    expect(perfect.innings).toMatchObject({status:'complete',completedOvers:2,score:72});
    expect(perfect.balls).toEqual(Array(12).fill('boundary'));
    expect(play(DAY,6,true).innings.status).toBe('between-overs');
  });
  it('resumes only an unfinished match from the same day, separately from longer matches',()=>{
    const store=memoryStorage();
    for(const balls of [0,1,6,7]){
      const game=play(DAY,balls,true);
      saveDaily(game,store);
      expect(loadDaily(DAY,store)).toEqual(game);
      expect(loadDaily('2027-01-03',store)).toBeUndefined();
    }
    expect(loadInnings(store)).toBeUndefined();
    store.setItem(INNINGS_KEY,JSON.stringify({innings:play(DAY,1,true).innings,rules:{fast:true,swing:true,spin:true,changingFields:true},played:[]}));
    expect(loadInnings(store)).toBeUndefined();
    saveDaily(play(DAY,12,true),store);
    expect(store.getItem(DAILY_INNINGS_KEY)).toBeNull();
  });
  it('ignores damaged saves, or ones with different words',()=>{
    const store=memoryStorage(),game=play(DAY,2,true);
    const load=(value:unknown)=>{store.setItem(DAILY_INNINGS_KEY,JSON.stringify(value));return loadDaily(DAY,store);};
    expect(load(game)).toEqual(game);
    const other=play('2027-01-05',2,true);
    for(const value of [null,{},{...game,balls:['runs']},{...game,balls:['runs','six']},{...other,date:DAY}])expect(load(value)).toBeUndefined();
    expect(loadDaily(DAY)).toBeUndefined();
  });
  it('counts each day once, and a streak only over consecutive days',()=>{
    const store=memoryStorage();
    let log:DailyLog=loadDailyLog(store);
    expect(log).toEqual({streak:0,best:0,played:0});
    const add=(date:string,runs:number)=>{const next=recordDaily(log,result(date,runs));log=next.log;return next.newBest;};
    expect(add('2027-02-28',20)).toBe(false);
    expect(add('2027-02-28',70)).toBe(false);
    expect(add('2027-03-01',25)).toBe(true);
    expect(log).toMatchObject({streak:2,best:25,played:2});
    expect([currentStreak(log,'2027-03-01'),currentStreak(log,'2027-03-02'),currentStreak(log,'2027-03-03')]).toEqual([2,2,0]);
    add('2027-03-03',5);
    expect(log).toMatchObject({streak:1,best:25,played:3});
    saveDailyLog(log,store);
    expect(loadDailyLog(store)).toEqual(log);
    store.setItem(DAILY_LOG_KEY,'{"streak":"many"}');
    expect(loadDailyLog(store)).toEqual({streak:0,best:0,played:0});
  });
  it('shares the balls without giving any words away',()=>{
    const game=play(DAY,7,false);
    const summary={...inningsSummary(play(DAY,12,true).innings)!,runs:9,balls:7,result:'out' as const};
    const text=shareText({date:DAY,summary,balls:['dot','appeal','runs','boundary','dot','dot','wicket']});
    expect(text).toBe('Howzat! Daily match 1\n9 runs, all out\n⚪🟠🟢🟡⚪⚪\n🔴\nhttps://slightly76.github.io/howzat-word-wicket/');
    for(const word of dailyPlan(DAY).overs.flatMap(over=>over.words))expect(text.toUpperCase()).not.toContain(word);
    expect(game.balls).toHaveLength(7);
  });
  it('never says that a word will return',()=>{
    const before=play(DAY,5,false).innings;
    const {length,words}=dailyPlan(DAY).overs[0];
    const scoring=[...acceptedGuesses].find(word=>word.length===length&&!words.includes(word)&&bowl(before,word).delivery!.runs>0)!;
    const last=bowl(before,scoring);
    expect(last.innings.status).toBe('between-overs');
    expect(deliveryReport(last.innings,last.delivery!).facts).not.toContain('back');
  });
});
