import { describe, expect, it } from 'vitest';
import { bowl, nextWord, startInnings, type Innings } from '../src/game/over';
import type { BowlingStyle } from '../src/game/bowling';
import { createLinePicker, deliveryReport, LINES, overReport, partnerReport, rejectedReport, waitingReport, welcomeReport, type Situation } from '../src/ui/commentary';

/** Play guesses in turn and report the last of them. */
function report(style:BowlingStyle,guesses:string[],change:Partial<Innings>={}){
  let innings:Innings={...startInnings('WICKET',style,'ten'),...change};
  let result=bowl(innings,guesses[0]);
  for(const guess of guesses.slice(1))result=bowl(result.innings,guess);
  return deliveryReport(result.innings,result.delivery!);
}
describe('commentator lines',()=>{
  it('has several different short lines for every situation',()=>{
    for(const lines of Object.values(LINES)){
      expect(lines.length).toBeGreaterThanOrEqual(4);
      expect(new Set(lines).size).toBe(lines.length);
      for(const line of lines)expect(line.length).toBeLessThanOrEqual(28);
    }
  });
  it('never repeats the previous line in the same situation, and uses them all',()=>{
    let seed=1;
    const pick=createLinePicker(()=>(seed=seed*16807%2147483647)/2147483647);
    for(const situation of Object.keys(LINES) as Situation[]){
      const heard=Array.from({length:60},()=>pick(situation));
      heard.forEach((line,i)=>{if(i>0)expect(line).not.toBe(heard[i-1]);});
      expect(new Set(heard).size).toBe(LINES[situation].length);
    }
    expect(createLinePicker(()=>1)('six')).toBe(LINES.six[LINES.six.length-1]);
  });
});
describe('commentator facts',()=>{
  it('reports a quick solve with recovery and the balls left',()=>{
    expect(report('medium',['BANANA','WICKET'],{appeals:1})).toEqual({situation:'six',facts:'6 runs, solved in 2. 1 HOWZAT letter removed. 4 balls left.',mood:'pleased',tone:'boundary'});
    expect(report('medium',['WICKET']).facts).toBe('6 runs, solved in 1. 5 balls left.');
  });
  it('reports runs, dots and free first guesses',()=>{
    expect(report('medium',['WOMBAT'])).toMatchObject({situation:'runs',facts:'2 runs. 2 new letters in the right place.',tone:'runs'});
    expect(report('medium',['TOWERS'])).toMatchObject({situation:'dot',facts:'New letter found. No runs, no appeal.'});
    expect(report('fast',['BANANA'])).toMatchObject({situation:'free',facts:'Nothing found, but a first guess is free.',mood:'neutral'});
  });
  it('reports appeals, spin pressure and being one mistake from out',()=>{
    expect(report('medium',['BANANA','BANANA'])).toMatchObject({situation:'appeal',facts:'Nothing new found. 1 HOWZAT letter added.',mood:'concerned'});
    expect(report('fast',['BANANA','BANANA']).facts).toBe('Nothing new found. 2 HOWZAT letters added.');
    expect(report('fast',['BANANA','BANANA'],{appeals:2}).situation).toBe('brink');
    expect(report('medium',['BANANA','BANANA'],{appeals:2}).situation).toBe('appeal');
    expect(report('spin',['TOWERS'])).toMatchObject({situation:'pinned',facts:'New letter found. Another safe dot adds a HOWZAT letter.'});
  });
  it('reports the end of an over and of an innings without revealing the word',()=>{
    const misses=Array<string>(6).fill('BANANA');
    expect(report('medium',misses)).toMatchObject({situation:'brink',facts:'Nothing new found. 1 HOWZAT letter added.'});
    const found=report('medium',[...misses.slice(1),'TOWERS']);
    expect(found).toMatchObject({situation:'unfinished',facts:'New letter found. No runs, no appeal. This word will be back.'});
    const out=report('medium',['BANANA','BANANA'],{appeals:5});
    expect(out).toEqual({situation:'out',facts:'All out for 0 after 0.2 overs.',mood:'out',tone:'out'});
    const complete=report('medium',[...misses.slice(1),'TICKET'],{completedOvers:9});
    expect(complete).toMatchObject({situation:'complete',facts:'4 runs from 10 overs, not out.'});
    for(const {facts} of [found,out,complete])expect(facts).not.toContain('WICKET');
  });
  it('counts a late solve from the start of that word',()=>{
    let innings=nextWord(bowl(startInnings('LETTER'),'LETTER').innings,'WICKET');
    const result=bowl(innings,'WICKET');
    expect(deliveryReport(result.innings,result.delivery!).facts).toBe('6 runs, solved in 1. 4 balls left.');
    expect(report('medium',[...Array<string>(5).fill('TICKET'),'WICKET'])).toMatchObject({situation:'late',facts:'1 run, solved in 6. End of the over.'});
  });
  it('introduces each over with its bowler, field and word',()=>{
    expect(overReport('medium','balanced',6,false,true)).toEqual({situation:'opening',facts:'Medium pace, balanced field. Find a 6-letter word.',mood:'neutral',tone:'medium'});
    expect(overReport('fast','attacking',4,false)).toMatchObject({situation:'fast',facts:'Fast bowling, attacking field. Find a 4-letter word.',tone:'fast'});
    expect(overReport('spin','defensive',5,true).facts).toBe('Spin bowling, defensive field. Your 5-letter word returns.');
  });
  it('gives nothing away while the ball is in play',()=>{
    expect(waitingReport('WOMBAT','spin')).toEqual({situation:'waiting',facts:'You played WOMBAT.',mood:'neutral',tone:'spin'});
  });
  it('covers partner clues, rejected guesses and resumed innings',()=>{
    expect(partnerReport({letter:'K',position:3},2).facts).toBe('K goes in position 4. 2 HOWZAT letters added.');
    expect(rejectedReport('Not in the dictionary.',false)).toMatchObject({situation:'unknownWord',facts:'Not in the dictionary. No ball used.'});
    expect(rejectedReport('Use 6 letters.',true).situation).toBe('shortWord');
    expect(welcomeReport(bowl(startInnings('WICKET'),'WOMBAT').innings).facts).toBe('2 runs from 0.1 overs. Find a 6-letter word.');
  });
});
