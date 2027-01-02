import { describe, it, expect } from 'vitest';
import { bowl, nextWord, nextOver, startInnings } from '../src/game/over';
import { swingBonus, BOWLING_STYLES } from '../src/game/bowling';
import { ballScorecard } from '../src/ui/ballScorecard';
import { isDismissalWarning } from '../src/ui/scoreboard';
import { bowlerIcon } from '../src/ui/bowlerPresentation';

describe('bowling styles',()=>{
  it('fast doubles newly correct positions, capped at four, not previously scored positions',()=>{
    const one=bowl(startInnings('WICKET','fast'),'WOMBAT');
    expect(one.delivery).toMatchObject({newExact:2,runs:4});
    const repeat=bowl(one.innings,'WOMBAT');
    expect(repeat.delivery).toMatchObject({runs:0,appealDelta:2,outcome:'appeal'});
    expect(ballScorecard(repeat.innings.over.deliveries,'playing')[1]).toMatchObject({symbol:'!!',description:'Appeal — two HOWZAT letters added'});
  });
  it('fast can dismiss at four letters and cannot exceed six',()=>{
    expect(isDismissalWarning(4,6,2)).toBe(true);
    expect(isDismissalWarning(3,6,2)).toBe(false);
    for(const count of [4,5]){
      const safe=bowl({...startInnings('WICKET','fast'),appeals:count},'BANANA');
      expect(safe.delivery).toMatchObject({outcome:'dot',appealDelta:0});
      const result=bowl(safe.innings,'BANANA');
      expect(result.delivery?.appealDelta).toBe(6-count);
      expect(result.innings).toMatchObject({appeals:6,status:'out'});
      expect(ballScorecard(result.innings.over.deliveries,'out')[1].symbol).toBe('W');
    }
  });
  it('swing only doubles known yellow occurrences moved to green, with normal scoring for fresh letters',()=>{
    // TOWERS discovers W, T and E; WOMBAT newly places W and T.
    const dot=bowl(startInnings('WICKET','swing'),'TOWERS');
    expect(dot.delivery).toMatchObject({outcome:'dot',runs:0});
    expect(bowl(dot.innings,'WOMBAT').delivery).toMatchObject({newExact:2,runs:4});
    expect(bowl(startInnings('WICKET','swing'),'WOMBAT').delivery).toMatchObject({newExact:2,runs:2});
    // One prior known occurrence cannot double two newly correct copies.
    expect(swingBonus('LETTER',[false,false,true,true,false,false],Array(6).fill(false),'LETTER',{T:1})).toBe(1);
    // A known exact copy cannot be used as a yellow bonus, even if this guess moved it.
    expect(swingBonus('LATTER',[false,false,false,true,false,false],[false,false,true,false,false,false],'LETTER',{T:1})).toBe(0);
  });
  it('spin penalises the second consecutive safe dot but preserves discoveries',()=>{
    const first=bowl(startInnings('LETTER','spin'),'TRAILS');
    expect(first.delivery).toMatchObject({outcome:'dot',appealDelta:0});
    expect(first.innings.over.spinDotStreak).toBe(1);
    expect(bowl(first.innings,'ZZZZZZ').innings).toBe(first.innings);
    const second=bowl(first.innings,'TIGHTS');
    expect(second.delivery).toMatchObject({outcome:'appeal',spinPressure:true,appealDelta:1,newLetters:1,runs:0});
    expect(second.innings.over.knownCounts.T).toBe(2);
    expect(second.innings.over.spinDotStreak).toBe(0);
    expect(ballScorecard(second.innings.over.deliveries,'playing')[1].description).toContain('Spin pressure');
  });
  it('spin pressure resets on scoring, an appeal or a solve',()=>{
    const first=bowl(startInnings('LETTER','spin'),'TRAILS').innings;
    const appeal=bowl(first,'TRAILS').innings;
    expect(appeal.over.spinDotStreak).toBe(0);
    expect(bowl(appeal,'TIGHTS').delivery?.outcome).toBe('dot');
    expect(bowl(first,'BETTER').innings.over.spinDotStreak).toBe(0);
    const solved=bowl(first,'LETTER').innings;
    expect(solved.score).toBe(6);
    expect(nextWord(solved,'WICKET').over).toMatchObject({bowlingStyle:'spin',spinDotStreak:0});
  });
  it.each(BOWLING_STYLES)('keeps solve rewards, recovery and style after a mid-over solve (%s)',style=>{
    const result=bowl({...startInnings('WICKET',style),appeals:5},'WICKET');
    expect(result.delivery).toMatchObject({outcome:'six',runs:6,appealDelta:-5});
    expect(nextWord(result.innings,'LETTER').over.bowlingStyle).toBe(style);
  });
  it('resumes clues under a new style and does not carry spin pressure into the next over',()=>{
    let match=startInnings('LETTER','spin');
    for(const guess of ['BETTER','BANANA','BANANA','BANANA','BANANA','TRAILS'])match=bowl(match,guess).innings;
    expect(match.status).toBe('between-overs');
    const resumed=nextOver(match,6,()=>'WICKET','fast');
    expect(resumed.over).toMatchObject({answer:'LETTER',bowlingStyle:'fast',spinDotStreak:0});
    expect(resumed.over.exactPositions).toEqual(match.over.exactPositions);
    expect(resumed.over.priorDeliveries).toHaveLength(6);
  });
  it('points the spin arrowhead along the clockwise motion at the arc endpoint',()=>{
    expect(bowlerIcon('spin')).toContain('M26 64 A34 34 0 1 1 74 64 M74 49 L74 64 L89 64');
  });
  it('all icons contain an actual stitched ball and the approved colours',()=>{
    for(const [style,colour] of [['medium','#ddd5b7'],['fast','#88d7ff'],['swing','#f5a043'],['spin','#b7a0e8']] as const){
      expect(bowlerIcon(style)).toContain(colour);
      expect(bowlerIcon(style)).not.toContain('shape-rendering');
      expect(bowlerIcon(style)).toContain('<circle r="21"');
      expect(bowlerIcon(style)).toContain('M-6 -20 Q10 0 -6 20');
    }
  });
});
