import { describe, expect, it, vi } from 'vitest';
import { bowl, nextOver, nextWord, startInnings, currentWordDeliveries } from '../src/game/over';
import { pickBowlingLength, ruledOutLetters } from '../src/game/words';
import { guessHistoryRows } from '../src/ui/guessHistory';

describe('unfinished words persist by bowling length',()=>{
  it('keeps all three independent words and resumes without consuming a fresh draw or re-scoring clues',()=>{
    let match=startInnings('BOWL');
    // A first correct spot and several misses, but avoid dismissal by solving
    // an earlier word in each intervening over.
    for(const guess of ['BOLT','BOLT','BOLT','BOLT','BOLT','BOLT']) match=bowl(match,guess).innings;
    expect(match.status).toBe('between-overs');
    expect(match.pendingWords[4]?.answer).toBe('BOWL');
    match=nextOver(match,5,()=>'APPLE');
    match=bowl(match,'APPLE').innings;
    match=nextWord(match,'CRANE');
    for(const guess of ['CRATE','CRATE','CRATE','CRATE','CRATE']) match=bowl(match,guess).innings;
    expect(match.pendingWords[5]?.answer).toBe('CRANE');
    match=nextOver(match,6,()=>'WICKET');
    match=bowl(match,'WICKET').innings;
    match=nextWord(match,'LETTER');
    for(const guess of ['TETTER','TETTER','TETTER','TETTER','TETTER']) match=bowl(match,guess).innings;
    expect(match.pendingWords[6]?.answer).toBe('LETTER');
    const draw=vi.fn(()=> 'CATS');
    match=nextOver(match,4,draw);
    expect(draw).not.toHaveBeenCalled();
    expect(match.over.answer).toBe('BOWL');
    expect(match.over.deliveries).toHaveLength(0);
    expect(currentWordDeliveries(match.over)).toHaveLength(6);
    expect(match.over.exactPositions).toEqual([true,true,false,false]);
    expect(ruledOutLetters(currentWordDeliveries(match.over))).toEqual(new Set(['T']));
    expect(guessHistoryRows(match.over,match.status).map(row=>row.kind)).toEqual(['empty','pending','pending','pending','pending','pending']);
    expect(match.pendingWords[5]?.answer).toBe('CRANE');
    expect(match.pendingWords[6]?.answer).toBe('LETTER');
    const repeat=bowl(match,'BOLT');
    expect(repeat.delivery).toMatchObject({runs:0,newExact:0,newLetters:0,outcome:'appeal'});
    const solved=bowl(match,'BOWL');
    expect(solved.delivery).toMatchObject({runs:2,outcome:'runs',newExact:2});
    expect(solved.innings.pendingWords[4]).toBeUndefined();
    const fresh=nextWord(solved.innings,'CATS');
    expect(fresh.over.priorDeliveries).toHaveLength(0);
    expect(fresh.over.exactPositions).toEqual([false,false,false,false]);
  });
  it.each([
    [1,6,'six'],[2,6,'six'],[3,4,'four'],[4,4,'four'],[5,4,'runs'],
  ] as const)('retains %i prior attempts when awarding %i runs on the first ball of a resumed over', (prior,runs,outcome)=>{
    const earlier=['BOWL','GAME','BALL','PLAY','TEST'];
    const completed=6-prior;
    let match=startInnings(earlier[0]);
    for(let i=0;i<completed;i++){
      match=bowl(match,earlier[i]).innings;
      match=nextWord(match,i===completed-1?'CATS':earlier[i+1]);
    }
    for(let i=0;i<prior;i++)match=bowl(match,'BOWL').innings;
    expect(match.status).toBe('between-overs');
    expect(match.pendingWords[4]?.deliveries).toHaveLength(prior);
    // The first miss at the word was free.
    const appeals=prior-1;
    expect(match.appeals).toBe(appeals);
    match=nextOver(match,4,()=>{throw Error('must resume');});
    expect(currentWordDeliveries(match.over)).toHaveLength(prior);
    const result=bowl(match,'CATS');
    expect(result.delivery).toMatchObject({runs,outcome,appealDelta:appeals?-appeals:0});
    expect(result.innings.appeals).toBe(0);
    expect(result.innings.over.deliveries).toHaveLength(1);
    expect(result.innings.status).toBe('between-words');
  });
  it('preserves only the final unfinished word and clears saved words when dismissed',()=>{
    let match=bowl(startInnings('BOWL'),'BOWL').innings;
    match=nextWord(match,'CATS');
    for(let i=0;i<5;i++) match=bowl(match,'BOWL').innings;
    expect(match.pendingWords[4]?.answer).toBe('CATS');
    expect(match.pendingWords[4]?.deliveries).toHaveLength(5);
    const same=nextOver({...match,appeals:5},4,()=>{throw Error('must resume');});
    expect(same.over.priorDeliveries).toHaveLength(5);
    const out=bowl(same,'BOWL').innings;
    expect(out.status).toBe('out');
    expect(out.pendingWords).toEqual({});
    expect(startInnings('BOWL').pendingWords).toEqual({});
  });
  it('chooses lengths independently of the number of saved or available words',()=>{
    expect([0,.34,.67].map(value=>pickBowlingLength(()=>value))).toEqual([4,5,6]);
  });
});
