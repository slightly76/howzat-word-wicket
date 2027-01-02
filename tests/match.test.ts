import { describe,it,expect,vi } from 'vitest';
import { startAttack, advanceAttack, attackEnd, bowlerForOver, MATCH_FORMATS, type MatchMode } from '../src/game/match';
import { startMatch, startInnings, bowl, nextWord, nextOver, nextBowler } from '../src/game/over';
import { BOWLING_STYLES } from '../src/game/bowling';
import { ballScorecard } from '../src/ui/ballScorecard';

describe('bowling partnerships',()=>{
  it.each(['ten','twenty','test'] as const)('alternates fixed partners for the expected spell duration in %s',mode=>{
    for(const r of [0,.999]){
      const draw=vi.fn(()=>r);
      const attack=startAttack(mode,draw);
      const perBowler=MATCH_FORMATS[mode].spell[r===0?0:1];
      expect(attack.oversPerBowler).toBe(perBowler);
      expect(attack.pair[0]).toBe('medium');
      expect(new Set([...attack.pair,...attack.nextPair])).toEqual(new Set(BOWLING_STYLES));
      const calls=draw.mock.calls.length;
      for(let over=0;over<2*perBowler;over++){
        expect(bowlerForOver(attack,over)).toBe(attack.pair[over%2]);
        expect(advanceAttack(attack,over,mode,draw)).toBe(attack);
      }
      expect(draw.mock.calls.length).toBe(calls);
      expect(attackEnd(attack)).toBe(2*perBowler);
      expect(bowlerForOver(attack,attackEnd(attack))).toBe(attack.nextPair[0]);
      const next=advanceAttack(attack,attackEnd(attack),mode,draw);
      expect(next.pair).toEqual(attack.nextPair);
      expect(next.startOver).toBe(attackEnd(attack));
      expect(new Set([...next.pair,...next.nextPair])).toEqual(new Set(BOWLING_STYLES));
    }
  });
  it('does not change bowler during a solved word, invalid delivery or an over',()=>{
    const initial=startMatch('WICKET','ten',()=>0);
    expect(initial.over.bowlingStyle).toBe('medium');
    expect(nextBowler(initial)).toEqual({style:'fast',change:false});
    expect(bowl(initial,'ZZZZZZ').innings).toBe(initial);
    const match=nextWord(bowl(initial,'WICKET').innings,'LETTER');
    expect(match.attack).toBe(initial.attack);
    expect(match.over.bowlingStyle).toBe('medium');
    expect(nextBowler(match)).toEqual(nextBowler(initial));
  });
});

function playPerfectOver(match:ReturnType<typeof startMatch>){
  for(let ball=0;ball<6;ball++){
    match=bowl(match,match.over.answer).innings;
    if(match.status==='between-words')match=nextWord(match,match.over.answer==='BOWL'?'CATS':'BOWL');
  }
  return match;
}

describe('match formats',()=>{
  it.each([['ten',10],['twenty',20]] as const)('ends %s exactly on ball six of over %i, not as a wicket',(mode,limit)=>{
    let match=startMatch('BOWL',mode,()=>0);
    for(let over=0;over<limit;over++){
      const advertised=nextBowler(match);
      match=playPerfectOver(match);
      expect(match.completedOvers).toBe(over+1);
      expect(match.score).toBe(36*(over+1));
      if(over+1<limit){
        expect(match.status).toBe('between-overs');
        expect(nextBowler(match)).toEqual(advertised);
        const old=match.attack;
        match=nextOver(match,4,()=>'BOWL','medium',()=>0);
        expect(match.over.bowlingStyle).toBe(advertised?.style);
        expect(match.attack===old).toBe(!advertised?.change);
      }
    }
    expect(match.status).toBe('complete');
    expect(match.appeals).toBe(0);
    expect(match.pendingWords).toEqual({});
    expect(nextBowler(match)).toBeUndefined();
    expect(ballScorecard(match.over.deliveries,match.status).every(b=>b.symbol==='6')).toBe(true);
    expect(bowl(match,'CATS').innings).toBe(match);
    expect(()=>nextOver(match,4,()=>'CATS')).toThrow();
    expect(()=>nextWord(match,'CATS')).toThrow();
  });
  it('test mode continues beyond 20 overs and still ends on dismissal',()=>{
    let match=startMatch('BOWL','test',()=>0);
    for(let i=0;i<22;i++){
      match=playPerfectOver(match);
      expect(match.status).toBe('between-overs');
      match=nextOver(match,4,()=>'BOWL','medium',()=>0);
    }
    expect(match.completedOvers).toBe(22);
    expect(bowl(bowl({...match,appeals:5},'FISH').innings,'FISH').innings.status).toBe('out');
  });
  it.each(['ten','twenty','test'] as const)('HOWZAT still dismisses early in %s',(mode:MatchMode)=>{
    const match=bowl(bowl({...startMatch('BOWL',mode,()=>0),appeals:5},'FISH').innings,'FISH').innings;
    expect(match).toMatchObject({status:'out',completedOvers:0,appeals:6});
    expect(nextBowler(match)).toBeUndefined();
    expect(ballScorecard(match.over.deliveries,match.status)[1].symbol).toBe('W');
  });
  it('credits a final unsolved scoring ball without revealing or saving the answer',()=>{
    let match={...startInnings('WICKET','medium','ten'),completedOvers:9};
    for(let i=0;i<5;i++)match=bowl(match,'BANANA').innings;
    const result=bowl(match,'TICKET');
    expect(result.innings).toMatchObject({status:'complete',completedOvers:10,score:4,appeals:4,pendingWords:{},over:{solved:false}});
    expect(ballScorecard(result.innings.over.deliveries,'complete')[5].symbol).toBe('4');
  });
  it('a dismissal on ball six of the final over takes priority over not-out completion',()=>{
    let match={...startInnings('WICKET','medium','ten'),completedOvers:9,appeals:1};
    for(let i=0;i<6;i++)match=bowl(match,'BANANA').innings;
    expect(match).toMatchObject({status:'out',completedOvers:10,appeals:6});
    expect(ballScorecard(match.over.deliveries,match.status)[5].symbol).toBe('W');
  });
  it('resumes prior word clues at the same length under the next bowler',()=>{
    let match=startMatch('WICKET','ten',()=>0);
    match=bowl(match,'TICKET').innings;
    for(let i=0;i<5;i++)match=bowl(match,'BANANA').innings;
    const draw=vi.fn(()=> 'LETTER');
    const resumed=nextOver(match,6,draw);
    expect(draw).not.toHaveBeenCalled();
    expect(resumed.over).toMatchObject({answer:'WICKET',bowlingStyle:'fast',exactPositions:[false,true,true,true,true,true]});
    expect(nextBowler(resumed)).toEqual({style:'medium',change:false});
    expect(bowl(resumed,'WICKET').delivery).toMatchObject({runs:2,appealDelta:-5});
  });
});
