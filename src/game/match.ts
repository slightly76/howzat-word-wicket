import { BOWLING_STYLES, type BowlingStyle } from './bowling';

export const MATCH_FORMATS = {
  ten: {name:'10 Overs', maxOvers:10, spell:[2,3]},
  twenty: {name:'Twenty20', maxOvers:20, spell:[3,4]},
  test: {name:'Test Match', maxOvers:null, spell:[5,6]},
} as const;
export type MatchMode = keyof typeof MATCH_FORMATS;

type Pair = readonly [BowlingStyle,BowlingStyle];
export type BowlingAttack = {
  pair: Pair;
  nextPair: Pair;
  startOver: number;
  oversPerBowler: number;
};

function pick<T>(values:readonly T[], random:()=>number):T {
  return values[Math.floor(random()*values.length)];
}

function replacementPair(pair:Pair,random:()=>number):Pair {
  const remaining=BOWLING_STYLES.filter(style=>!pair.includes(style));
  const first=pick(remaining,random);
  return [first,remaining.find(style=>style!==first)!];
}

function spellLength(mode:MatchMode,random:()=>number):number {
  return pick(MATCH_FORMATS[mode].spell,random);
}

/** A partnership opens with medium pace (unless explicitly previewing a style).
 * Preselect the replacement so the next-bowler preview cannot change on render. */
export function startAttack(mode:MatchMode,random:()=>number=Math.random,opening:BowlingStyle='medium'):BowlingAttack {
  const pair:Pair=[opening,pick(BOWLING_STYLES.filter(style=>style!==opening),random)];
  return {pair,nextPair:replacementPair(pair,random),startOver:0,oversPerBowler:spellLength(mode,random)};
}

export function attackEnd(attack:BowlingAttack):number {
  return attack.startOver+2*attack.oversPerBowler;
}

/** Over indices are zero-based. A and B alternate; nextPair is committed in advance. */
export function bowlerForOver(attack:BowlingAttack,overIndex:number):BowlingStyle {
  if(overIndex<attack.startOver||overIndex>attackEnd(attack))throw new Error('Over outside this bowling spell');
  if(overIndex===attackEnd(attack))return attack.nextPair[0];
  return attack.pair[(overIndex-attack.startOver)%2];
}

export function advanceAttack(attack:BowlingAttack,overIndex:number,mode:MatchMode,random:()=>number=Math.random):BowlingAttack {
  if(overIndex<attack.startOver||overIndex>attackEnd(attack))throw new Error('Over outside this bowling spell');
  if(overIndex<attackEnd(attack))return attack;
  const pair=attack.nextPair;
  return {pair,nextPair:replacementPair(pair,random),startOver:overIndex,oversPerBowler:spellLength(mode,random)};
}
