import { describe, expect, it } from 'vitest';
import { evaluateGuess, solutions, acceptedGuesses, ruledOutLetters } from '../src/game/words';
import { bowl, startInnings, nextOver, nextWord, currentWordDeliveries, HOWZAT, recoveryForBall } from '../src/game/over';
import acceptedList from '../src/data/accepted-guesses.json';
describe('word feedback', () => {
  it('marks exact and misplaced letters', () => {
    expect(evaluateGuess('WICKET','TICKET')).toEqual(['absent','exact','exact','exact','exact','exact']);
    expect(evaluateGuess('BOWLER','BOWLER')).toEqual(Array(6).fill('exact'));
  });
  it('does not award more repeated letters than the answer contains', () => {
    expect(evaluateGuess('LETTER','TENNIS')).toEqual(['absent','exact','present','absent','absent','absent']);
    expect(evaluateGuess('BANANA','ANCHOR')).toEqual(['absent','present','present','absent','absent','absent']);
  });
  it('ships a broad, unique, sorted offline guess list and a separate large solution pool', () => {
    expect([...acceptedGuesses].filter(word=>word.length===6).length).toBeGreaterThanOrEqual(10000);
    expect(solutions.filter(word=>word.length===6).length).toBeGreaterThanOrEqual(1000);
    expect(acceptedList).toEqual([...acceptedGuesses].sort());
    expect([...solutions].sort()).toEqual(solutions);
    expect(acceptedGuesses.has('ABATED')).toBe(true);
    expect(solutions).not.toContain('ABATED');
  });
  it('accepts British and other common English spelling variants', () => {
    for (const word of ['COLOUR', 'CENTRE', 'HONOUR', 'FAVOUR', 'ARMOUR', 'WHISKY',
      'CENTER', 'COLORS', 'FLAVOR', 'ARMORY', 'HONORS', 'BOGANS']) {
      expect(acceptedGuesses.has(word)).toBe(true);
    }
    expect(bowl(startInnings('WICKET'), 'colour').innings.over.deliveries).toHaveLength(1);
    expect(bowl(startInnings('WICKET'), 'center').innings.over.deliveries).toHaveLength(1);
  });
  it('includes familiar cricket terms as answers, and accepts more obscure ones as guesses', () => {
    for(const word of ['BAILS','CREASE','GOOGLY','HOWZAT','MAIDEN','SEAMER','STUMPS','WICKET','YORKER']) expect(solutions).toContain(word);
    for(const word of ['DOOSRA','JAFFA']) {
      expect(acceptedGuesses.has(word)).toBe(true);
      expect(solutions).not.toContain(word);
    }
  });
  it('keeps all solutions in the accepted list and all words four to six letters', () => {
    expect(new Set(solutions).size).toBe(solutions.length);
    for(const w of solutions) expect(acceptedGuesses.has(w)).toBe(true);
    for(const w of acceptedGuesses) expect(w).toMatch(/^[A-Z]{4,6}$/);
  });
});
describe('keyboard letter feedback', () => {
  it('darkens only submitted letters ruled out of the word', () => {
    let innings = bowl(startInnings('WICKET'), 'TICKET').innings;
    expect([...ruledOutLetters(innings.over.deliveries)]).toEqual([]);
    innings = bowl(innings, 'BANANA').innings;
    expect(ruledOutLetters(innings.over.deliveries)).toEqual(new Set(['B','A','N']));
    innings = bowl(innings, 'WINTER').innings;
    expect(ruledOutLetters(innings.over.deliveries)).toEqual(new Set(['B','A','N','R']));
  });
  it('does not darken a letter with an excess duplicate and a misplaced match', () => {
    const innings = bowl(startInnings('ANCHOR'), 'BANANA').innings;
    expect(ruledOutLetters(innings.over.deliveries)).toEqual(new Set(['B']));
  });
  it('retains no ruled-out letters after advancing to the next word', () => {
    const first = bowl(startInnings('WICKET'), 'BANANA').innings;
    const solved = bowl(first, 'WICKET').innings;
    expect(ruledOutLetters(solved.over.deliveries).size).toBe(3);
    expect(ruledOutLetters(currentWordDeliveries(nextWord(solved, 'LETTER').over)).size).toBe(0);
  });
});
describe('first guess at a word', () => {
  it.each(['medium','fast','swing','spin'] as const)('is a free dot against %s when it finds nothing', style => {
    const first = bowl({ ...startInnings('WICKET',style), appeals:2 },'BANANA');
    expect(first.delivery).toMatchObject({ outcome:'dot', runs:0, newLetters:0, appealDelta:0 });
    expect(first.innings).toMatchObject({ score:0, appeals:2, status:'playing', over:{ spinDotStreak:0 } });
    expect(first.innings.over.deliveries).toHaveLength(1);
    const second = bowl(first.innings,'BANANA');
    expect(second.delivery).toMatchObject({ outcome:'appeal', appealDelta:style==='fast'?2:1 });
  });
  it('is free again for a replacement word, but not for a resumed word', () => {
    let match = nextWord(bowl(startInnings('WICKET'),'WICKET').innings,'LETTER');
    for(let i=0;i<5;i++) match = bowl(match,'BANANA').innings;
    expect(match).toMatchObject({ appeals:4, status:'between-overs' });
    const resumed = nextOver(match,6,()=>'WICKET');
    expect(bowl(resumed,'BANANA').delivery).toMatchObject({ outcome:'appeal', appealDelta:1 });
  });
  it('does not count towards spin pressure', () => {
    const miss = bowl(startInnings('WICKET','spin'),'BANANA').innings;
    const found = bowl(miss,'TOWERS');
    expect(found.delivery).toMatchObject({ outcome:'dot', appealDelta:0 });
    expect(found.innings.over.spinDotStreak).toBe(1);
  });
});
describe('innings scoring', () => {
  it('invalid words never count towards guesses, score or appeals', () => {
    const initial = startInnings('WICKET');
    expect(bowl(initial, 'abc')).toEqual({innings:initial,error:'Use 6 letters.'});
    const invalid=bowl(initial, 'zzzzzz');
    expect(invalid).toEqual({innings:initial,error:'Not in the dictionary.'});
    expect(bowl(invalid.innings,'ZZZZZZ').innings).toBe(initial);
    expect(bowl(invalid.innings,'WICKET').delivery).toMatchObject({outcome:'six',runs:6});
    expect(initial.over.deliveries).toHaveLength(0);
  });
  it('scores new positions only; moving a misplaced letter into its correct position earns a run', () => {
    const initial = startInnings('WICKET');
    const dot = bowl(initial, 'TOWERS');
    expect(dot.delivery).toMatchObject({ outcome: 'dot', runs: 0, newExact: 0, appealDelta: 0 });
    const correct = bowl(dot.innings, 'WINTER');
    expect(correct.delivery).toMatchObject({ outcome: 'runs', runs: 3, newExact: 3 });
    expect(correct.innings.score).toBe(3);
    const repeat = bowl(correct.innings, 'WINTER');
    expect(repeat.delivery).toMatchObject({ outcome: 'appeal', runs: 0, appealDelta: 1, newExact: 0 });
    expect(repeat.innings.score).toBe(3);
    expect(initial.over.deliveries).toHaveLength(0);
    expect(initial.over.exactPositions.every(value => !value)).toBe(true);
  });
  it('caps incremental scoring at four even with five new exact positions', () => {
    const result = bowl(startInnings('WICKET'), 'TICKET');
    expect(result.delivery).toMatchObject({ newExact: 5, runs: 4 });
    expect(result.innings.score).toBe(4);
    expect(result.innings.status).toBe('playing');
  });
  it('counts newly discovered repeated occurrences but not repeated information', () => {
    const first = bowl(startInnings('LETTER'), 'TRAILS');
    expect(first.delivery).toMatchObject({ outcome: 'dot', newExact: 0 });
    expect(first.innings.over.knownCounts.T).toBe(1);
    const second = bowl(first.innings, 'TIGHTS');
    expect(second.delivery).toMatchObject({ outcome: 'dot', newLetters: 1, runs: 0, appealDelta: 0 });
    expect(second.innings.over.knownCounts.T).toBe(2);
    const repeat = bowl(second.innings, 'TIGHTS');
    expect(repeat.delivery).toMatchObject({ outcome: 'appeal', newLetters: 0, runs: 0 });
  });
  it('a solve in one guess earns six instead of incremental runs; appeals cannot become negative', () => {
    const result = bowl(startInnings('WICKET'), 'wicket');
    expect(result.delivery).toMatchObject({ outcome: 'six', runs: 6, appealDelta: 0, newExact: 6 });
    expect(result.innings).toMatchObject({ score: 6, appeals: 0, completedOvers: 0, status: 'between-words' });
    expect(bowl(result.innings, 'TICKET').innings).toBe(result.innings);
  });
  it.each([
    [1,6,6], [2,6,4], [3,6,3], [4,4,2], [5,4,1], [6,4,0],
  ])('ball %i solve awards %i runs and can recover up to %i letters', (ball,runs,recovery) => {
    // Simulate appeals carried from earlier overs so five letters are
    // revealed immediately before the successful guess at each ball. The
    // first miss at a word is free.
    let match = { ...startInnings('WICKET'), appeals: 5-Math.max(0,ball-2) };
    for(let i=1;i<ball;i++) match = bowl(match, 'BANANA').innings;
    expect(match.appeals).toBe(5);
    expect(recoveryForBall(ball)).toBe(recovery);
    const solved = bowl(match,'WICKET');
    expect(solved.delivery).toMatchObject({ runs, appealDelta: recovery ? -Math.min(5,recovery) : 0, outcome: ball<=3?'six':ball<=5?'four':'runs' });
    expect(solved.innings).toMatchObject({ score:runs, appeals:5-Math.min(5,recovery), completedOvers:ball===6?1:0, status:ball===6?'between-overs':'between-words' });
  });
  it('a final-ball solve scores only the one newly correct position and leaves five appeals intact', () => {
    let match = bowl({...startInnings('WICKET'), appeals:1},'TICKET').innings;
    for(let i=0;i<4;i++) match=bowl(match,'BANANA').innings;
    expect(match.appeals).toBe(5);
    const result=bowl(match,'WICKET');
    expect(result.delivery).toMatchObject({outcome:'runs',runs:1,newExact:1,appealDelta:0});
    expect(result.innings).toMatchObject({score:5,appeals:5,status:'between-overs',completedOvers:1,over:{solved:true}});
  });
  it('a final-ball solve with all positions already known is a safe dot ball', () => {
    let match = bowl({...startInnings('WICKET'), appeals:2},'TICKET').innings;
    match = bowl(match,'WINTER').innings;
    for(let i=0;i<3;i++) match=bowl(match,'BANANA').innings;
    expect(match.appeals).toBe(5);
    const result=bowl(match,'WICKET');
    expect(result.delivery).toMatchObject({outcome:'dot',runs:0,newExact:0,appealDelta:0});
    expect(result.innings).toMatchObject({score:5,appeals:5,status:'between-overs',completedOvers:1,over:{solved:true}});
  });
  it('early solves clamp recovery to the number of revealed letters and preserve the rest of the innings', () => {
    let match = { ...startInnings('WICKET'), appeals:1 };
    match = bowl(match, 'BANANA').innings;
    match = bowl(match, 'BANANA').innings;
    const result = bowl(match, 'WICKET');
    expect(result.delivery).toMatchObject({ outcome:'six', runs:6, appealDelta:-2 });
    expect(result.innings).toMatchObject({ score:6, appeals:0, completedOvers:0, status:'between-words' });
    const continued = nextWord(result.innings, 'LETTER');
    expect(continued).toMatchObject({ score:6, appeals:0, completedOvers:0, status:'playing' });
    expect(continued.over.deliveries).toHaveLength(3);
    expect(currentWordDeliveries(continued.over)).toHaveLength(0);
    expect(continued.over.knownCounts).toEqual({});
    expect(continued.over.exactPositions).toEqual(Array(6).fill(false));
    expect(bowl(continued,'LETTER').innings.score).toBe(12);
  });
  it('invalid guesses do not consume a ball or reduce recovery', () => {
    const start = { ...startInnings('WICKET'), appeals: 5 };
    const invalid = bowl(start,'zzzzzz');
    expect(invalid.innings).toBe(start);
    const solved = bowl(invalid.innings,'WICKET');
    expect(solved.delivery).toMatchObject({ runs:6, appealDelta:-5 });
  });
  it('an unsolved sixth ball ends the over without extra penalty or recovery', () => {
    let match = bowl(startInnings('WICKET'),'TICKET').innings;
    for(let i=0;i<4;i++) match = bowl(match,'BANANA').innings;
    expect(match).toMatchObject({ score:4, appeals:4, status:'playing' });
    const finished = bowl(match,'BANANA').innings;
    expect(finished).toMatchObject({ score:4, appeals:5, completedOvers:1, status:'between-overs' });
    expect(finished.over).toMatchObject({ solved:false });
    expect(finished.over.deliveries).toHaveLength(6);
    expect(bowl(finished,'WICKET').innings).toBe(finished);
    const continued = nextOver(finished,6,()=>'LETTER');
    expect(continued).toMatchObject({ score:4, appeals:5, completedOvers:1, status:'playing' });
    expect(continued.over.deliveries).toHaveLength(0);
    expect(continued.over.answer).toBe('WICKET');
    const solved = bowl(continued,'WICKET');
    expect(solved.innings).toMatchObject({ score:5, appeals:0, completedOvers:1, status:'between-words' });
    expect(solved.delivery).toMatchObject({runs:1,outcome:'runs'});
    expect(solved.delivery?.appealDelta).toBe(-5);
  });
  it('a missed sixth ball with new discoveries can still score and then end the over', () => {
    let match = startInnings('WICKET');
    for(let i=0;i<5;i++) match=bowl(match,'BANANA').innings;
    const result=bowl(match,'TICKET');
    expect(result.delivery).toMatchObject({ runs:4, appealDelta:0 });
    expect(result.innings).toMatchObject({ score:4, appeals:4, status:'between-overs', completedOvers:1 });
  });
  it('six appeals end the innings, including on the last ball or before it', () => {
    let match = { ...startInnings('WICKET'), appeals:1 };
    for(let i=0;i<6;i++) match=bowl(match,'BANANA').innings;
    expect(match).toMatchObject({ score:0, appeals:HOWZAT.length, status:'out' });
    expect(match.over.deliveries).toHaveLength(6);
    expect(bowl(match,'WICKET').innings).toBe(match);
    expect(() => nextOver(match,6,()=>'LETTER')).toThrow();
    const safe = bowl({ ...startInnings('WICKET'), appeals: 5 },'BANANA').innings;
    expect(safe).toMatchObject({ appeals:5, status:'playing' });
    const early = bowl(safe,'BANANA').innings;
    expect(early.status).toBe('out');
    expect(early.over.deliveries).toHaveLength(2);
    expect(startInnings('LETTER')).toMatchObject({ score:0, appeals:0, completedOvers:0, status:'playing' });
  });
});
