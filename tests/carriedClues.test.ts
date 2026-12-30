import { describe, expect, it } from 'vitest';
import type { Mark } from '../src/game/words';
import { carriedClueColumns } from '../src/ui/carriedClues';
import { bowl, nextOver, startInnings } from '../src/game/over';

describe('carried discovery strip',()=>{
  it('shows only earlier present and exact marks, deduplicated in the original guessed columns',()=>{
    const columns=carriedClueColumns([
      {word:'BOLT',marks:['exact','present','absent','absent']},
      {word:'BOLT',marks:['exact','present','absent','absent']},
      {word:'BOAR',marks:['exact','present','present','absent']},
      {word:'BALL',marks:['exact','exact','absent','absent']},
    ],4);
    expect(columns).toEqual([
      {clues:[{letter:'B',mark:'exact'}],overflow:0},
      {clues:[{letter:'A',mark:'exact'},{letter:'O',mark:'present'}],overflow:0},
      {clues:[{letter:'A',mark:'present'}],overflow:0},
      {clues:[],overflow:0},
    ]);
    expect(carriedClueColumns([],6)).toEqual(Array.from({length:6},()=>({clues:[],overflow:0})));
  });
  it('prioritises an exact clue and limits the compact display to five with an overflow count',()=>{
    const earlier=[...'ABCDEF'].map((letter,i)=>({word:letter+'ZZZZZ',marks:[i===5?'exact':'present','absent','absent','absent','absent','absent'] as Mark[]}));
    const first=carriedClueColumns(earlier,6)[0];
    expect(first.clues.map(x=>x.letter)).toEqual(['F','A','B','C','D']);
    expect(first.overflow).toBe(1);
  });
  it('new misplaced occurrences are marked only on discovery, including after resuming',()=>{
    const initial=startInnings('LETTER');
    const a=bowl(initial,'TRAILS');
    expect(a.delivery?.newPresentPositions).toEqual([true,true,false,false,true,false]);
    const b=bowl(a.innings,'TIGHTS');
    expect(b.delivery?.newPresentPositions).toEqual([false,false,false,false,true,false]);
    expect(b.delivery?.newLetters).toBe(1);
    let match=b.innings;
    for(let i=0;i<4;i++)match=bowl(match,'TRAILS').innings;
    expect(match.status).toBe('between-overs');
    match=nextOver(match,6,()=>'WICKET');
    const repeat=bowl(match,'TIGHTS');
    expect(repeat.delivery?.newPresentPositions).toEqual(Array(6).fill(false));
    expect(repeat.delivery?.outcome).toBe('appeal');
  });
  it('allocates known occurrences to exact matches before marking a newly discovered yellow copy',()=>{
    const first=bowl(startInnings('LETTER'),'TRAILS');
    const second=bowl(first.innings,'TETHER');
    expect(second.delivery?.marks[2]).toBe('exact');
    expect(second.delivery?.newPresentPositions[0]).toBe(true);
    expect(second.delivery?.newPresentPositions[2]).toBe(false);
  });
});
