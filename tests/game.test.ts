import { describe, expect, it } from 'vitest';
import { evaluateGuess, solutions, acceptedGuesses } from '../src/game/words';
import { bowl, startOver } from '../src/game/over';
describe('word feedback', () => {
  it('marks exact and misplaced letters', () => {
    expect(evaluateGuess('WICKET','TICKET')).toEqual(['absent','exact','exact','exact','exact','exact']);
    expect(evaluateGuess('BOWLER','BOWLER')).toEqual(Array(6).fill('exact'));
  });
  it('does not award more repeated letters than the answer contains', () => {
    expect(evaluateGuess('LETTER','TENNIS')).toEqual(['absent','exact','present','absent','absent','absent']);
    expect(evaluateGuess('BANANA','ANCHOR')).toEqual(['absent','present','present','absent','absent','absent']);
  });
  it('keeps all solutions in the accepted list and all words six letters', () => {
    expect(new Set(solutions).size).toBe(solutions.length);
    for(const w of solutions) expect(acceptedGuesses.has(w)).toBe(true);
    for(const w of acceptedGuesses) expect(w).toMatch(/^[A-Z]{6}$/);
  });
});
describe('practice over', () => {
  it('does not consume a ball on invalid or duplicate guesses', () => {
    const initial=startOver('WICKET');
    expect(bowl(initial,'abc').over).toBe(initial);
    expect(bowl(initial,'zzzzzz').over).toBe(initial);
    const next=bowl(initial,'TICKET').over;
    expect(bowl(next,'ticket').over).toBe(next);
    expect(initial.deliveries).toHaveLength(0);
  });
  it('ends on a correct answer', () => {
    const result=bowl(startOver('WICKET'),'wicket').over;
    expect(result.status).toBe('won');
    expect(bowl(result,'TICKET').over).toBe(result);
  });
  it('ends after six legal deliveries, but a sixth-ball solve wins', () => {
    let current=startOver('WICKET');
    for(const word of ['TICKET','ORANGE','PENCIL','GARDEN','CHERRY']) current=bowl(current,word).over;
    expect(current.status).toBe('playing');
    expect(bowl(current,'CASTLE').over.status).toBe('lost');
    expect(bowl(current,'WICKET').over.status).toBe('won');
  });
});
