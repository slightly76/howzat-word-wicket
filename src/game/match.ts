import { BOWLING_STYLES, type BowlingStyle } from './bowling';

export const MATCH_FORMATS = {
  daily: {name:"Today's Match", maxOvers:2, spell:[1,1]},
  ten: {name:'10 Overs', maxOvers:10, spell:[2,3]},
  twenty: {name:'Twenty20', maxOvers:20, spell:[3,4]},
  test: {name:'Test Match', maxOvers:null, spell:[5,6]},
} as const;
export type MatchMode = keyof typeof MATCH_FORMATS;
/** Formats that can be played at any time, with personal bests by ruleset. */
export const OPEN_FORMATS = ['ten','twenty','test'] as const satisfies readonly MatchMode[];

type Pair = readonly [BowlingStyle,BowlingStyle];
export type BowlingAttack = {
  enabled: readonly BowlingStyle[];
  pair: Pair;
  nextPair: Pair;
  startOver: number;
  oversPerBowler: number;
};

function pick<T>(values:readonly T[], random:()=>number):T {
  return values[Math.floor(random()*values.length)];
}

function replacementPair(pair:Pair,enabled:readonly BowlingStyle[],random:()=>number):Pair {
  // New bowlers take priority, but smaller attacks reuse eligible styles.
  // Medium-only represents two bowlers of the same style.
  const remaining=enabled.filter(style=>!pair.includes(style));
  const first=pick(remaining.length?remaining:enabled,random);
  const other=remaining.filter(style=>style!==first);
  const fallback=enabled.filter(style=>style!==first);
  return [first,other[0]??(fallback.length?pick(fallback,random):first)];
}

function spellLength(mode:MatchMode,random:()=>number):number {
  return pick(MATCH_FORMATS[mode].spell,random);
}

/** A partnership opens with medium pace (unless explicitly previewing a style).
 * Preselect the replacement so the next-bowler preview cannot change on render. */
export function startAttack(mode:MatchMode,random:()=>number=Math.random,opening:BowlingStyle='medium',styles:readonly BowlingStyle[]=BOWLING_STYLES):BowlingAttack {
  const enabled=BOWLING_STYLES.filter(style=>style==='medium'||styles.includes(style));
  const first=enabled.includes(opening)?opening:'medium';
  const others=enabled.filter(style=>style!==first);
  const pair:Pair=[first,others.length?pick(others,random):first];
  return {enabled,pair,nextPair:replacementPair(pair,enabled,random),startOver:0,oversPerBowler:spellLength(mode,random)};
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
  return {enabled:attack.enabled,pair,nextPair:replacementPair(pair,attack.enabled,random),startOver:overIndex,oversPerBowler:spellLength(mode,random)};
}
