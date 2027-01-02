import {describe,it,expect,vi} from 'vitest';
import {bowl,buyPartnerHint,partnerHintUnavailable,startInnings,nextOver,nextWord,currentWordDeliveries,PARTNER_HINT_COST,type Innings} from '../src/game/over';

function guess(match:Innings,word:string):Innings{
  const result=bowl(match,word);
  expect(result.error).toBeUndefined();
  return result.innings;
}
function eligible(){
  let match=startInnings('WICKET');
  for(const word of ['BANANA','WHEELS','LETTER'])match=guess(match,word);
  expect(match.status).toBe('playing');
  expect(partnerHintUnavailable(match)).toBeUndefined();
  return match;
}

describe('Ask Partner',()=>{
  it('requires three valid guesses at the current word, not three balls in the over',()=>{
    const random=vi.fn(()=>0);
    let match=startInnings('WICKET');
    for(const word of ['BANANA','WHEELS']){
      expect(buyPartnerHint(match,random).innings).toBe(match);
      match=guess(match,word);
    }
    expect(buyPartnerHint(match,random).error).toContain('1 more');
    expect(bowl(match,'XXXXXX').innings).toBe(match);
    match=guess(match,'WICKET');
    match=nextWord(match,'LETTER');
    expect(currentWordDeliveries(match.over)).toHaveLength(0);
    expect(buyPartnerHint(match,random).error).toContain('three guesses');
    expect(random).not.toHaveBeenCalled();
  });
  it('charges exactly one appeal letter and reveals a new correct position, without a ball, score or stats change',()=>{
    const before=eligible();
    const {innings:after,hint}=buyPartnerHint(before,()=>0);
    expect(hint).toBeDefined();
    const {position,letter}=hint!;
    expect(before.over.exactPositions[position]).toBe(false);
    expect(before.over.knownCounts[letter]??0).toBe(0);
    expect(letter).toBe(before.over.answer[position]);
    expect(after.over.exactPositions[position]).toBe(true);
    expect(after.over.partnerHint).toEqual(hint);
    expect(after.over.knownCounts[letter]).toBe(1);
    expect(after.score).toBe(before.score);
    expect(PARTNER_HINT_COST).toBe(1);
    expect(after.appeals).toBe(before.appeals+1);
    expect(after.stats).toBe(before.stats);
    expect(after.over.deliveries).toBe(before.over.deliveries);
    expect(after.completedOvers).toBe(before.completedOvers);
    expect(after.status).toBe('playing');
    expect(after.over.spinDotStreak).toBe(before.over.spinDotStreak);
    expect(before.over.partnerHint).toBeUndefined();
    const twice=buyPartnerHint(after,()=>0);
    expect(twice.innings).toBe(after);
    expect(twice.error).toContain('already asked');
  });
  it('never awards the paid position again when guessed or solved late',()=>{
    let match=eligible();
    const purchased=buyPartnerHint(match,()=>0);match=purchased.innings;
    // The paid position isn't a newly discovered exact position, even on
    // a later word solve under the existing boundary rules.
    const filled=['WICKED','WICKET'];
    const r=bowl(match,filled[0]);
    expect(r.delivery?.newExactPositions[purchased.hint!.position]).toBe(false);
    const solve=bowl(r.innings,filled[1]);
    expect(solve.delivery?.newExactPositions[purchased.hint!.position]).toBe(false);
    expect(solve.delivery?.outcome).toBe('four'); // ordinary fourth/fifth-guess rules
    const fresh=nextWord(solve.innings,'LETTER');
    expect(fresh.over.partnerHint).toBeUndefined();
  });
  it.each([5,6])('refuses the purchase at %i appeal letters without consuming RNG or changing state',appeals=>{
    const match={...eligible(),appeals};
    const random=vi.fn(()=>0);
    const r=buyPartnerHint(match,random);
    expect(r.error).toContain('end your innings');expect(r.innings).toBe(match);
    expect(random).not.toHaveBeenCalled();
  });
  it('allows a purchase with four appeal letters and refuses if the innings is not active',()=>{
    const before={...eligible(),appeals:4};
    expect(buyPartnerHint(before,()=>0).innings.appeals).toBe(5);
    for(const status of ['out','complete','between-overs','between-words'] as const)
      expect(buyPartnerHint({...before,status}).error).toContain('active word');
  });
  it('preserves the clue and used flag when the word resumes after a different length',()=>{
    let match=eligible();
    const purchase=buyPartnerHint(match,()=>0);match=purchase.innings;
    // The remaining balls are real guesses; new positions keep the innings alive.
    for(const word of ['TICKET','WICKED','WICKER'])match=guess(match,word);
    expect(match.status).toBe('between-overs');
    expect(match.pendingWords[6]?.partnerHint).toEqual(purchase.hint);
    match=nextOver(match,4,()=>'BOWL');
    expect(match.over.partnerHint).toBeUndefined();
    // A quick solve clears appeals; finish the intervening over with different words.
    const words=['BOWL','CATS','GAME','BALL','PLAY','TEST'];
    for(const [i,word] of words.entries()){
      match=guess(match,word);
      if(i<5)match=nextWord(match,words[i+1]);
    }
    match=nextOver(match,6,()=>{throw Error('must resume');});
    expect(match.over.partnerHint).toEqual(purchase.hint);
    expect(match.over.exactPositions[purchase.hint!.position]).toBe(true);
    expect(currentWordDeliveries(match.over)).toHaveLength(6);
    expect(buyPartnerHint(match).error).toContain('already asked');
    const result=bowl(match,'WICKET');
    expect(result.delivery?.newExactPositions[purchase.hint!.position]).toBe(false);
    expect(result.delivery?.runs).toBe(0);
  });
  it('accounts for a second occurrence of an already known letter',()=>{
    let match=startInnings('LETTER');
    for(let i=0;i<3;i++)match=guess(match,'LATHER');
    expect(match.over.knownCounts.E).toBe(1);
    const result=buyPartnerHint(match,()=>0);
    expect(result.hint).toEqual({position:1,letter:'E'});
    expect(result.innings.over.knownCounts.E).toBe(2);
    const solved=bowl(result.innings,'LETTER');
    expect(solved.delivery?.newExactPositions[1]).toBe(false);
    expect(solved.delivery?.newLetters).toBe(1); // second T only, not second E
  });
  it('can reveal a known misplaced occurrence without inflating multiplicity',()=>{
    let match=eligible();
    match={...match,over:{...match.over,knownCounts:Object.fromEntries([...match.over.answer].map(l=>[l,1]))}};
    const {innings,hint}=buyPartnerHint(match,()=>.999);
    expect(hint).toBeDefined();
    expect(innings.over.knownCounts[hint!.letter]).toBe(1);
    expect(innings.over.exactPositions[hint!.position]).toBe(true);
  });
});
