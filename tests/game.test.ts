import { describe, expect, it } from 'vitest';
import { evaluateGuess, solutions, acceptedGuesses, ruledOutLetters } from '../src/game/words';
import { bowl, startInnings, nextOver, HOWZAT } from '../src/game/over';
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
    expect(acceptedGuesses.size).toBeGreaterThanOrEqual(10000);
    expect(solutions.length).toBeGreaterThanOrEqual(1000);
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
  it('keeps all solutions in the accepted list and all words six letters', () => {
    expect(new Set(solutions).size).toBe(solutions.length);
    for(const w of solutions) expect(acceptedGuesses.has(w)).toBe(true);
    for(const w of acceptedGuesses) expect(w).toMatch(/^[A-Z]{6}$/);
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
    expect(ruledOutLetters(nextOver(solved, 'LETTER').over.deliveries).size).toBe(0);
  });
});
describe('innings scoring', () => {
  it('invalid words never count towards guesses, score or appeals', () => {
    const initial = startInnings('WICKET');
    expect(bowl(initial, 'abc').innings).toBe(initial);
    expect(bowl(initial, 'zzzzzz').innings).toBe(initial);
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
    expect(result.innings).toMatchObject({ score: 6, appeals: 0, completedOvers: 1, status: 'between-overs' });
    expect(bowl(result.innings, 'TICKET').innings).toBe(result.innings);
  });
  it('a third-guess solve earns six, removes exactly one appeal, and advances the innings', () => {
    let match = startInnings('WICKET');
    match = bowl(match, 'BANANA').innings;
    match = bowl(match, 'BANANA').innings;
    const result = bowl(match, 'WICKET');
    expect(result.delivery).toMatchObject({ outcome: 'six', runs: 6, appealDelta: -1 });
    expect(result.innings).toMatchObject({ score: 6, appeals: 1, completedOvers: 1, status: 'between-overs' });
    const continued = nextOver(result.innings, 'LETTER');
    expect(continued).toMatchObject({ score: 6, appeals: 1, completedOvers: 1, status: 'playing' });
    expect(continued.over.deliveries).toHaveLength(0);
    expect(continued.over.knownCounts).toEqual({});
    expect(continued.over.exactPositions).toEqual(Array(6).fill(false));
    expect(bowl(continued, 'LETTER').innings.score).toBe(12);
  });
  it('a fourth-guess solve awards four with no appeal recovery', () => {
    let match = startInnings('WICKET');
    for(let i=0;i<3;i++) match = bowl(match, 'BANANA').innings;
    const result = bowl(match, 'WICKET');
    expect(result.delivery).toMatchObject({ outcome: 'four', runs: 4, appealDelta: 0 });
    expect(result.innings).toMatchObject({ score: 4, appeals: 3, status: 'between-overs' });
  });
  it('there is no six-guess limit; scoring continues until HOWZAT is complete', () => {
    let match = bowl(startInnings('WICKET'), 'TICKET').innings;
    for(let i=0;i<5;i++) match = bowl(match, 'BANANA').innings;
    expect(match.over.deliveries).toHaveLength(6);
    expect(match).toMatchObject({ score: 4, appeals: 5, status: 'playing' });
    const solved = bowl(match, 'WICKET').innings;
    expect(solved).toMatchObject({ score: 8, appeals: 5, status: 'between-overs' });
    const out = bowl(match, 'BANANA').innings;
    expect(out).toMatchObject({ score: 4, appeals: HOWZAT.length, status: 'out' });
    expect(bowl(out, 'WICKET').innings).toBe(out);
    expect(() => nextOver(out, 'LETTER')).toThrow();
    expect(startInnings('LETTER')).toMatchObject({ score: 0, appeals: 0, completedOvers: 0, status: 'playing' });
  });
});
