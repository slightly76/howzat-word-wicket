import { describe, expect, it } from 'vitest';
import { changedDigits, isDismissalWarning } from '../src/ui/scoreboard';
import { bowl, nextWord, currentWordDeliveries, startInnings } from '../src/game/over';

describe('mechanical score plates', () => {
  it('warns only when exactly one appeal remains before dismissal', () => {
    expect(Array.from({length:7},(_,i)=>isDismissalWarning(i,6))).toEqual([false,false,false,false,false,true,false]);
  });
  it('changes only the affected digits', () => {
    expect(changedDigits('042','046')).toEqual([false,false,true]);
    expect(changedDigits('099','100')).toEqual([true,true,true]);
    expect(changedDigits('046','046')).toEqual([false,false,false]);
  });
  it('right-aligns the old numerical display if a new digit is required', () => {
    expect(changedDigits('999','1000')).toEqual([true,true,true,true]);
    expect(changedDigits('1000','000')).toEqual([false,false,false]);
    expect(changedDigits('–','4')).toEqual([true]);
  });
});
describe('newly correct position outlines', () => {
  it('outlines new exact positions, not misplaced or previously known positions', () => {
    let match = startInnings('WICKET');
    const misplaced = bowl(match,'TOWERS');
    expect(misplaced.delivery?.newExactPositions).toEqual([false,false,false,false,false,false]);
    const correct = bowl(misplaced.innings,'WINTER');
    expect(correct.delivery?.newExactPositions).toEqual([true,true,false,false,true,false]);
    const repeat = bowl(correct.innings,'WINTER');
    expect(repeat.delivery?.newExactPositions).toEqual([false,false,false,false,false,false]);
    expect(repeat.innings.over.deliveries[1].newExactPositions).toEqual([true,true,false,false,true,false]);
    expect(repeat.innings.score).toBe(3);
  });
  it('outlines all five new positions even when incremental runs are capped at four', () => {
    const d = bowl(startInnings('WICKET'),'TICKET');
    expect(d.delivery?.newExactPositions).toEqual([false,true,true,true,true,true]);
    expect(d.delivery?.runs).toBe(4);
    const solved = bowl(d.innings,'WICKET');
    expect(solved.delivery?.newExactPositions).toEqual([true,false,false,false,false,false]);
    expect(solved.delivery?.runs).toBe(6);
    expect(currentWordDeliveries(nextWord(solved.innings,'LETTER').over)).toHaveLength(0);
  });
});
