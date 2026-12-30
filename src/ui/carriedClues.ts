import type { Delivery } from '../game/over';

export const MAX_CARRIED_CLUES=5;
export type CarriedClue = {letter:string;mark:'exact'|'present'};

/** Only replay actual prior guesses, never inspect the hidden answer.
 * Keep one chip per letter per guessed column, exact first. */
export function carriedClueColumns(
  prior:readonly Pick<Delivery,'word'|'marks'>[],
  length:number,
): {clues:CarriedClue[];overflow:number}[] {
  return Array.from({length},(_,column)=>{
    const seen=new Map<string,CarriedClue['mark']>();
    for(const {word,marks} of prior){
      const mark=marks[column];
      if(mark==='exact'||mark==='present'){
        const letter=word[column];
        if(seen.get(letter)!=='exact')seen.set(letter,mark);
      }
    }
    const sorted=Array.from(seen,([letter,mark])=>({letter,mark}))
      .sort((a,b)=>Number(b.mark==='exact')-Number(a.mark==='exact'));
    return {clues:sorted.slice(0,MAX_CARRIED_CLUES),overflow:Math.max(0,sorted.length-MAX_CARRIED_CLUES)};
  });
}
