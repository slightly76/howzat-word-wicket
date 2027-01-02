import { describe, expect, it } from 'vitest';
import { bowl, currentWordDeliveries, nextOver, nextWord, startInnings } from '../src/game/over';
import { ruledOutLetters } from '../src/game/words';
import { guessHistoryRows } from '../src/ui/guessHistory';

describe('persistent over guess history', () => {
  it('retains previous attempts and highlights the solved row while showing the next word', () => {
    let match=bowl(startInnings('WICKET'),'BANANA').innings;
    match=bowl(match,'TICKET').innings;
    match=bowl(match,'WICKET').innings;
    match=nextWord(match,'LETTER');
    const rows=guessHistoryRows(match.over,match.status);
    expect(rows.map(r=>r.kind)).toEqual(['completed','completed','solved','empty','pending','pending']);
    expect(rows.map(r=>r.ball)).toEqual([1,2,3,4,5,6]);
    expect(rows.map(r=>r.wordNumber)).toEqual([1,1,1,2,undefined,undefined]);
    expect(rows.map(r=>r.startsWord)).toEqual([false,false,false,true,false,false]);
    expect(rows.map(r=>r.delivery?.word)).toEqual(['BANANA','TICKET','WICKET',undefined,undefined,undefined]);
    expect(ruledOutLetters(currentWordDeliveries(match.over)).size).toBe(0);
    match=bowl(match,'TRAILS').innings;
    expect(guessHistoryRows(match.over,match.status).map(r=>r.kind)).toEqual(['completed','completed','solved','active','empty','pending']);
  });
  it('keeps multiple solved words and all six numbered rows, then clears only at the next over', () => {
    let match=startInnings('BOWL');
    const words=['BOWL','CATS','GAME','BALL','PLAY','TEST'];
    for(let i=0;i<words.length;i++){
      match=bowl(match,words[i]).innings;
      if(i<5) match=nextWord(match,words[i+1]);
      const rows=guessHistoryRows(match.over,match.status);
      expect(rows.length).toBe(6);
      expect(rows.filter(r=>r.kind==='solved')).toHaveLength(i+1);
    }
    const rows=guessHistoryRows(match.over,match.status);
    expect(rows.map(r=>r.ball)).toEqual([1,2,3,4,5,6]);
    expect(rows.map(r=>r.wordNumber)).toEqual([1,2,3,4,5,6]);
    expect(rows.map(r=>r.startsWord)).toEqual([false,true,true,true,true,true]);
    const next=nextOver(match,6,()=>'LETTER');
    expect(guessHistoryRows(next.over,next.status).map(r=>r.kind)).toEqual(['empty','pending','pending','pending','pending','pending']);
  });
  it('never shows a hidden answer or extra prompt on dismissal or a missed final ball', () => {
    let match=bowl(startInnings('WICKET'),'WICKET').innings;
    match=nextWord(match,'LETTER');
    for(let i=0;i<5;i++) match=bowl(match,'BANANA').innings;
    const rows=guessHistoryRows(match.over,match.status);
    expect(match.status).toBe('between-overs');
    expect(rows.map(r=>r.delivery?.word)).toEqual(['WICKET','BANANA','BANANA','BANANA','BANANA','BANANA']);
    expect(rows.map(r=>r.kind)).toEqual(['solved','active','active','active','active','active']);
    const dismissed=bowl(bowl({...startInnings('WICKET'),appeals:5},'BANANA').innings,'BANANA').innings;
    expect(guessHistoryRows(dismissed.over,dismissed.status).map(r=>r.delivery?.word)).toEqual(['BANANA','BANANA',undefined,undefined,undefined,undefined]);
    expect(guessHistoryRows(dismissed.over,dismissed.status).map(r=>r.kind)).toEqual(['active','active','unbowled','unbowled','unbowled','unbowled']);
  });
});
