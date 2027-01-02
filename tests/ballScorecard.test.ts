import { describe, expect, it } from 'vitest';
import { ballScorecard, overRuns } from '../src/ui/ballScorecard';
import { bowl, nextOver, nextWord, startInnings } from '../src/game/over';

describe('ball-by-ball scoreboard', () => {
  it('starts with six unbowled plates and one highlighted next ball', () => {
    const innings = startInnings('WICKET');
    const plates = ballScorecard(innings.over.deliveries, innings.status);
    expect(plates.map(p => p.ball)).toEqual([1,2,3,4,5,6]);
    expect(plates.map(p => p.symbol)).toEqual(['–','–','–','–','–','–']);
    expect(plates.map(p => p.kind)).toEqual(['next','pending','pending','pending','pending','pending']);
  });
  it('distinguishes an ordinary dot, appeal, runs, and a solved-word boundary', () => {
    let innings = startInnings('WICKET');
    for (const guess of ['TOWERS','BANANA','TICKET','WICKET']) innings = bowl(innings,guess).innings;
    const plates = ballScorecard(innings.over.deliveries, innings.status);
    expect(plates.map(p => p.symbol)).toEqual(['•','!','4','4','–','–']);
    expect(plates.map(p => p.kind)).toEqual(['dot','appeal','runs','boundary','next','pending']);
    expect(overRuns(innings.over.deliveries)).toBe(8);
  });
  it('keeps earlier plates and the next-ball marker across replacement words', () => {
    const innings = bowl(startInnings('WICKET'),'WICKET').innings;
    const plates = ballScorecard(innings.over.deliveries, innings.status);
    expect(plates.map(p => p.symbol)).toEqual(['6','–','–','–','–','–']);
    expect(plates.map(p => p.kind)).toEqual(['boundary','next','pending','pending','pending','pending']);
    let match = nextWord(innings,'LETTER');
    expect(ballScorecard(match.over.deliveries,match.status)).toEqual(plates);
    for(let i=0;i<5;i++) match=bowl(match,'BANANA').innings;
    expect(match.status).toBe('between-overs');
    expect(overRuns(match.over.deliveries)).toBe(6);
    const next = nextOver(match,4,()=>'BOWL');
    expect(overRuns(next.over.deliveries)).toBe(0);
    expect(ballScorecard(next.over.deliveries,next.status)[0].kind).toBe('next');
    expect(next.score).toBe(6);
  });
  it('shows W only when dismissed, including if the innings ends before ball six', () => {
    const safe = bowl({...startInnings('WICKET'), appeals:5},'BANANA').innings;
    const innings = bowl(safe,'BANANA').innings;
    const plates = ballScorecard(innings.over.deliveries,innings.status);
    expect(plates.map(p => p.symbol)).toEqual(['•','W','–','–','–','–']);
    expect(plates[1].kind).toBe('wicket');
    let full = {...startInnings('WICKET'), appeals:1};
    for(let i=0;i<6;i++)full=bowl(full,'BANANA').innings;
    expect(ballScorecard(full.over.deliveries,full.status).map(p=>p.symbol)).toEqual(['•','!','!','!','!','W']);
  });
  it('keeps all six completed balls on an unsolved over, without implying dismissal', () => {
    let innings = bowl(startInnings('WICKET'),'TICKET').innings;
    for(let i=0;i<5;i++)innings=bowl(innings,'BANANA').innings;
    expect(innings.status).toBe('between-overs');
    expect(ballScorecard(innings.over.deliveries,innings.status).map(p=>p.symbol)).toEqual(['4','!','!','!','!','!']);
    expect(overRuns(innings.over.deliveries)).toBe(4);
  });
  it('shows six-attempt solves as ordinary runs or dots rather than boundary plates', () => {
    let match = bowl(startInnings('WICKET'),'TICKET').innings;
    for(let i=0;i<4;i++) match=bowl(match,'BANANA').innings;
    const solved=bowl(match,'WICKET').innings;
    expect(ballScorecard(solved.over.deliveries,solved.status)[5]).toMatchObject({symbol:'1',kind:'runs'});
    let noClues = startInnings('WICKET');
    for(let i=0;i<5;i++) noClues=bowl(noClues,'BANANA').innings;
    const four=bowl(noClues,'WICKET').innings;
    expect(ballScorecard(four.over.deliveries,four.status)[5]).toMatchObject({symbol:'4',kind:'runs'});
    let allKnown = bowl(startInnings('WICKET'),'TICKET').innings;
    allKnown=bowl(allKnown,'WINTER').innings;
    for(let i=0;i<3;i++) allKnown=bowl(allKnown,'BANANA').innings;
    const dot=bowl(allKnown,'WICKET').innings;
    expect(ballScorecard(dot.over.deliveries,dot.status)[5]).toMatchObject({symbol:'•',kind:'dot'});
  });
  it('shows a boundary plate for a fresh word solved on the final ball',()=>{
    const words=['BOWL','CATS','GAME','BALL','PLAY','TEST'];
    let match=startInnings(words[0]);
    for(let i=0;i<words.length;i++){
      match=bowl(match,words[i]).innings;
      if(i<words.length-1)match=nextWord(match,words[i+1]);
    }
    expect(ballScorecard(match.over.deliveries,match.status)[5]).toMatchObject({symbol:'6',kind:'boundary'});
    expect(overRuns(match.over.deliveries)).toBe(36);
    expect(match.status).toBe('between-overs');
  });
  it('does not count invalid guesses as balls', () => {
    const innings = bowl(startInnings('WICKET'),'ZZZZZZ').innings;
    expect(ballScorecard(innings.over.deliveries,innings.status)[0].kind).toBe('next');
  });
});
