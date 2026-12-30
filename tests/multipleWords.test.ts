import { describe, expect, it } from 'vitest';
import { bowl, nextWord, nextOver, startInnings, currentWordDeliveries, recoveryForBall } from '../src/game/over';
import { ruledOutLetters } from '../src/game/words';
import { ballScorecard, overRuns } from '../src/ui/ballScorecard';

describe('multiple words per six-ball over', () => {
  it('can solve six distinct words in one over; boundaries depend on the actual ball', () => {
    const words=['BOWL','CATS','GAME','BALL','PLAY','TEST'];
    let match=startInnings(words[0]);
    for(let i=0;i<words.length;i++){
      expect(match.over.wordNumber).toBe(i+1);
      expect(match.over.wordStart).toBe(i);
      expect(currentWordDeliveries(match.over)).toHaveLength(0);
      expect(recoveryForBall(match.over.deliveries.length+1)).toBe([6,4,3,2,1,0][i]);
      const result=bowl(match,words[i]);
      expect(result.delivery).toMatchObject({runs:[6,6,6,4,4,4][i],outcome:i<3?'six':i<5?'four':'runs'});
      match=result.innings;
      expect(match.completedOvers).toBe(i===5?1:0);
      expect(match.status).toBe(i===5?'between-overs':'between-words');
      if(i<5) match=nextWord(match,words[i+1]);
    }
    expect(match.score).toBe(30);
    expect(overRuns(match.over.deliveries)).toBe(30);
    expect(ballScorecard(match.over.deliveries,match.status).map(p=>p.symbol)).toEqual(['6','6','6','4','4','4']);
    expect(ballScorecard(match.over.deliveries,match.status)[5].kind).toBe('runs');
    expect(()=>nextWord(match,'WALK')).toThrow();
    const fresh=nextOver(match,6,()=>'WICKET');
    expect(fresh.over).toMatchObject({wordLength:6,wordNumber:1,wordStart:0,deliveries:[]});
    expect(fresh.score).toBe(30);
  });
  it('resets clues while retaining score, appeals, all deliveries and ball number', () => {
    let match=startInnings('WICKET');
    match=bowl(match,'BANANA').innings;
    match=bowl(match,'TICKET').innings;
    match=bowl(match,'WICKET').innings;
    expect(ruledOutLetters(currentWordDeliveries(match.over))).toEqual(new Set(['B','A','N']));
    expect(match.status).toBe('between-words');
    expect(()=>nextOver(match,6,()=>'LETTER')).toThrow();
    expect(()=>nextWord(match,'BOWL')).toThrow();
    expect(()=>nextWord(match,'WICKET')).toThrow();
    expect(bowl(match,'LETTER').innings).toBe(match);
    const saved=match.over.deliveries;
    match=nextWord(match,'LETTER');
    expect(match.over.deliveries).toBe(saved);
    expect(match.over).toMatchObject({wordNumber:2,wordStart:3,wordLength:6,exactPositions:Array(6).fill(false),knownCounts:{},solved:false});
    expect(ruledOutLetters(currentWordDeliveries(match.over)).size).toBe(0);
    expect(match.score).toBe(10);
    expect(match.appeals).toBe(0);
    expect(bowl(match,'ZZZZZZ').innings).toBe(match);
    const solved=bowl(match,'LETTER');
    expect(solved.delivery).toMatchObject({runs:4,outcome:'four',newExact:6});
    expect(solved.innings.over.deliveries).toHaveLength(4);
  });
  it('uses actual ball recovery even for a first guess of a replacement word', () => {
    let match=bowl(startInnings('BOWL'),'BOWL').innings;
    match=nextWord(match,'CATS');
    match=bowl(match,'BOWL').innings;
    match=bowl(match,'BOWL').innings;
    match=bowl(match,'BOWL').innings;
    expect(match.appeals).toBe(3);
    const result=bowl(match,'CATS');
    expect(result.delivery).toMatchObject({runs:4,appealDelta:-1,outcome:'four'});
    expect(result.innings.appeals).toBe(2);
    match=nextWord(result.innings,'GAME');
    const last=bowl(match,'GAME');
    expect(last.delivery).toMatchObject({runs:4,appealDelta:0,outcome:'runs'});
    expect(last.innings).toMatchObject({score:14,appeals:2,status:'between-overs',completedOvers:1});
  });
  it('can be dismissed during a replacement word without treating unused balls as played', () => {
    let match=bowl(startInnings('BOWL'),'BOWL').innings;
    match=nextWord(match,'CATS');
    // Five appeals carried into the later word; dismissal can happen mid-over.
    match={...match,appeals:5};
    const out=bowl(match,'BOWL').innings;
    expect(out).toMatchObject({status:'out',score:6,appeals:6,completedOvers:0});
    expect(ballScorecard(out.over.deliveries,out.status).map(p=>p.symbol)).toEqual(['6','W','–','–','–','–']);
    expect(()=>nextWord(out,'GAME')).toThrow();
    expect(()=>nextOver(out,4,()=>'GAME')).toThrow();
  });
});
