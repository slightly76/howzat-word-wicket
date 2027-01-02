import { describe, expect, it } from 'vitest';
import { acceptedGuesses, bowlingLengthLabel, evaluateGuess, pickSolution, pickSolutionOfLength, pickAnswer, cricketWords, CRICKET_WORD_CHANCE, solutions } from '../src/game/words';
import { bowl, nextOver, nextWord, startInnings } from '../src/game/over';

describe('bowling lengths', () => {
  it.each([[4, 'Short', 3000, 1000], [5, 'Good length', 6000, 1500], [6,'Full',10000,1000]] as const)(
    '%i-letter %s has its own substantial offline word pool', (length,label,guesses,answers) => {
      expect(bowlingLengthLabel(length)).toBe(label);
      expect([...acceptedGuesses].filter(word=>word.length===length).length).toBeGreaterThanOrEqual(guesses);
      expect(solutions.filter(word=>word.length===length).length).toBeGreaterThanOrEqual(answers);
    });
  it('selects length independently of the number of answers and avoids repeats', () => {
    const played = new Set<string>();
    for(const [random,length] of [[0,4],[0.34,5],[0.67,6],[0,4]]){
      const draws = [random,0];
      expect(pickSolution(played,()=>draws.shift()!).length).toBe(length);
    }
    expect(played.size).toBe(4);
  });
  it('uses remaining lengths when a pool is exhausted and resets after all words', () => {
    const played = new Set(solutions.filter(word=>word.length!==6));
    expect(pickSolution(played,()=>0).length).toBe(6);
    solutions.forEach(word=>played.add(word));
    const previous = solutions.find(word=>word.length===4)!;
    expect(pickSolution(played,()=>0,previous)).not.toBe(previous);
    expect(played.size).toBe(1);
  });
  it('handles exact-first duplicate matching on shorter words', () => {
    expect(evaluateGuess('LULL','BELL')).toEqual(['absent','absent','exact','exact']);
    expect(evaluateGuess('ALLEY','APPLE')).toEqual(['exact','present','absent','present','absent']);
    expect(()=>evaluateGuess('BOWL','BOWLS')).toThrow();
  });
  it.each([['BOWL','CATS'],['BOWLS','TRAIN'],['WICKET','BANANA']])(
    '%s keeps six balls and identical scoring/recovery', (answer,miss) => {
      const first = startInnings(answer);
      expect(first.over.wordLength).toBe(answer.length);
      expect(first.over.exactPositions).toHaveLength(answer.length);
      expect(bowl(first,answer)).toMatchObject({delivery:{runs:6,outcome:'six'}});
      for(const word of ['BOWL','BOWLS','WICKET'].filter(word=>word.length!==answer.length)){
        expect(bowl(first,word)).toMatchObject({innings:first,error:`Use ${answer.length} letters.`});
      }
      let match = {...first,appeals:1};
      for(let i=0;i<3;i++) match = bowl(match,miss).innings;
      expect(match.appeals).toBe(3);
      expect(bowl(match,answer)).toMatchObject({delivery:{runs:answer.length===4?6:4,appealDelta:-2,outcome:answer.length===4?'six':'four'}});
      for(let i=0;i<2;i++) match = bowl(match,miss).innings;
      expect(match.over.deliveries).toHaveLength(5);
      expect(bowl(match,answer)).toMatchObject({delivery:{runs:4,appealDelta:0,outcome:answer.length===4?'four':'runs'}});
      expect(bowl(match,miss).innings).toMatchObject({status:'out',appeals:6});
    });
  it('switches length between overs without resetting the innings', () => {
    let match = bowl(startInnings('WICKET'),'TICKET').innings;
    for(let i=0;i<5;i++) match = bowl(match,'BANANA').innings;
    const short = nextOver(match,4,()=>'BOWL');
    expect(short).toMatchObject({score:4,appeals:5,completedOvers:1,status:'playing',over:{wordLength:4,deliveries:[],exactPositions:[false,false,false,false]}});
    let continued = nextWord(bowl(short,'BOWL').innings,'CATS');
    for(let i=0;i<5;i++) continued=bowl(continued,'BOWL').innings;
    const good = nextOver(continued,5,()=>'BOWLS');
    expect(good).toMatchObject({score:10,appeals:4,completedOvers:2,over:{wordLength:5,exactPositions:Array(5).fill(false),wordNumber:1,wordStart:0}});
  });
  it('picks unused replacements of the same length and recycles only that length if exhausted', () => {
    const four = solutions.filter(word=>word.length===4);
    const played = new Set([four[0],'WICKET']);
    expect(pickSolutionOfLength(4,played,()=>0,four[0])).toBe(four[1]);
    four.forEach(word=>played.add(word));
    const replacement=pickSolutionOfLength(4,played,()=>0,four[0]);
    expect(replacement).toBe(four[1]);
    expect(played).toEqual(new Set(['WICKET',replacement]));
  });
  it('draws every cricket word from the answers, with plenty of each length', () => {
    expect(new Set(cricketWords).size).toBe(cricketWords.length);
    for(const word of cricketWords) expect(solutions).toContain(word);
    for(const length of [4,5,6]) expect(cricketWords.filter(word=>word.length===length).length).toBeGreaterThanOrEqual(20);
  });
  it('favours an unused cricket word one time in eight, then falls back to the full pool', () => {
    const themed = cricketWords.filter(word=>word.length===5);
    const draws = (first:number) => { const values=[first,0,0]; return ()=>values.shift()!; };
    expect(pickAnswer(5,new Set(),draws(CRICKET_WORD_CHANCE-.01))).toBe(themed[0]);
    expect(pickAnswer(5,new Set(),draws(CRICKET_WORD_CHANCE-.01),themed[0])).toBe(themed[1]);
    expect(pickAnswer(5,new Set(),draws(CRICKET_WORD_CHANCE))).toBe(solutions.find(word=>word.length===5));
    const played = new Set(themed);
    expect(themed).not.toContain(pickAnswer(5,played,()=>0));
    expect(played.size).toBe(themed.length+1);
  });
  it('allows one more guess for a boundary on four-letter words only',()=>{
    const results=(answer:string,miss:string)=>Array.from({length:6},(_,misses)=>{
      let match=startInnings(answer);
      for(let i=0;i<misses;i++)match={...bowl(match,miss).innings,appeals:0};
      return bowl(match,answer).delivery?.outcome;
    });
    expect(results('CATS','BOWL')).toEqual(['six','six','six','six','four','four']);
    expect(results('CRANE','BOLTS')).toEqual(['six','six','six','four','four','runs']);
    expect(results('WICKET','BANANA')).toEqual(['six','six','six','four','four','runs']);
  });
  it('never asks for a couple of words that are only allowed as guesses',()=>{
    for(const word of ['SPUNK','KNOB']){
      expect(solutions).not.toContain(word);
      expect(acceptedGuesses.has(word)).toBe(true);
    }
  });
});
