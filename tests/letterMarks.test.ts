import { describe,it,expect } from 'vitest';
import { evaluateGuess, letterMarks, ruledOutLetters } from '../src/game/words';

const guess=(word:string,answer:string)=>({word,marks:evaluateGuess(word,answer)});
describe('keyboard clues',()=>{
  it('leaves unguessed letters unmarked',()=>{
    expect(letterMarks([]).size).toBe(0);
    expect(letterMarks([guess('STARE','PITCH')]).has('P')).toBe(false);
  });
  it('upgrades a letter as its position is found and never downgrades it',()=>{
    const first=guess('STARE','PITCH'),found=guess('BATHE','PITCH');
    expect(letterMarks([first]).get('T')).toBe('present');
    expect(letterMarks([first,found]).get('T')).toBe('exact');
    expect(letterMarks([found,first]).get('T')).toBe('exact');
  });
  it('keeps a matched letter when an extra copy is absent, and agrees with the ruled-out letters',()=>{
    const guesses=[guess('LETTER','TENNIS')];
    const marks=letterMarks(guesses);
    expect(marks.get('E')).toBe('exact');
    expect(marks.get('T')).toBe('present');
    expect([...marks].filter(([,mark])=>mark==='absent').map(([letter])=>letter).sort()).toEqual([...ruledOutLetters(guesses)].sort());
  });
});
