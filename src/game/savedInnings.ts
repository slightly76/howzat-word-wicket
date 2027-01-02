import { BOWLING_STYLES, type BowlingStyle } from './bowling';
import { attackEnd, MATCH_FORMATS, type BowlingAttack, type MatchMode } from './match';
import { HOWZAT, type Delivery, type Innings, type Over, type PartnerHint, type SavedWord } from './over';
import { matchRules, type MatchRules } from './settings';
import { acceptedGuesses, BALLS_PER_OVER, evaluateGuess, isWordLength, WORD_LENGTHS } from './words';

export const INNINGS_KEY='howzat.innings.v1';
export type SavedInnings={innings:Innings;rules:MatchRules;played:string[]};
type InningsStorage=Pick<Storage,'getItem'|'setItem'|'removeItem'>;

/** Only an innings with something left to play is worth resuming. */
function resumable(innings:Innings):boolean{
  return innings.status==='playing'||innings.status==='between-overs';
}
export function saveInnings(saved:SavedInnings,storage?:InningsStorage):boolean{
  if(!resumable(saved.innings)){clearInnings(storage);return false;}
  try{
    if(!storage)return false;
    storage.setItem(INNINGS_KEY,JSON.stringify(saved));
    return true;
  }catch{return false;}
}
export function clearInnings(storage?:InningsStorage):void{
  try{storage?.removeItem(INNINGS_KEY);}catch{/* Storage is optional. */}
}
/** A damaged save, or one from an incompatible version, is ignored rather
 * than allowed to break the game. */
export function loadInnings(storage?:InningsStorage):SavedInnings|undefined{
  try{
    const raw=storage?.getItem(INNINGS_KEY);
    if(!raw)return;
    const value:unknown=JSON.parse(raw);
    if(!isObject(value)||!validRules(value.rules)||!validInnings(value.innings)||value.innings.mode==='daily'
      ||!Array.isArray(value.played)||!value.played.every(isWord))return;
    return {innings:value.innings,rules:matchRules(value.rules),played:value.played};
  }catch{return;}
}

type Fields=Record<string,unknown>;
function isObject(value:unknown):value is Fields{
  return !!value&&typeof value==='object'&&!Array.isArray(value);
}
function isCount(value:unknown):value is number{
  return typeof value==='number'&&Number.isSafeInteger(value)&&value>=0;
}
function isWord(value:unknown):value is string{
  return typeof value==='string'&&acceptedGuesses.has(value);
}
function isStyle(value:unknown):value is BowlingStyle{
  return BOWLING_STYLES.includes(value as BowlingStyle);
}
function areFlags(value:unknown,length:number):value is boolean[]{
  return Array.isArray(value)&&value.length===length&&value.every(flag=>typeof flag==='boolean');
}
function validRules(value:unknown):value is MatchRules{
  return isObject(value)&&(['fast','swing','spin','changingFields'] as const).every(rule=>typeof value[rule]==='boolean');
}
function validDelivery(value:unknown,length:number):value is Delivery{
  return isObject(value)&&isWord(value.word)&&value.word.length===length
    &&Array.isArray(value.marks)&&value.marks.length===length&&value.marks.every(mark=>['exact','present','absent'].includes(mark))
    &&areFlags(value.newExactPositions,length)&&areFlags(value.newPresentPositions,length)
    &&isCount(value.newExact)&&isCount(value.newLetters)&&isCount(value.runs)&&value.runs<=6
    &&Number.isSafeInteger(value.appealDelta)
    &&['appeal','dot','runs','four','six'].includes(value.outcome as string);
}
/** Feedback for the current answer must agree with that answer. */
function validWordDeliveries(value:unknown,answer:string):value is Delivery[]{
  return Array.isArray(value)&&value.every(d=>validDelivery(d,answer.length)
    &&evaluateGuess(d.word,answer).every((mark,i)=>mark===d.marks[i]));
}
function validHint(value:unknown,answer:string):value is PartnerHint|undefined{
  return value===undefined||(isObject(value)&&isCount(value.position)&&value.position<answer.length&&value.letter===answer[value.position]);
}
function validKnowledge(value:Fields,answer:string):boolean{
  return areFlags(value.exactPositions,answer.length)
    &&isObject(value.knownCounts)&&Object.values(value.knownCounts).every(isCount)
    &&validHint(value.partnerHint,answer);
}
function validSavedWord(value:unknown,length:number):value is SavedWord{
  return isObject(value)&&isWord(value.answer)&&value.answer.length===length
    &&validKnowledge(value,value.answer)&&validWordDeliveries(value.deliveries,value.answer);
}
function validOver(value:unknown):value is Over{
  if(!isObject(value)||!isWord(value.answer)||!isWordLength(value.answer.length))return false;
  const {answer,deliveries,wordStart}=value;
  return value.wordLength===answer.length&&isStyle(value.bowlingStyle)&&isCount(value.spinDotStreak)
    &&isCount(value.wordNumber)&&value.wordNumber>0&&typeof value.solved==='boolean'
    &&validKnowledge(value,answer)&&validWordDeliveries(value.priorDeliveries,answer)
    &&Array.isArray(deliveries)&&deliveries.length<=BALLS_PER_OVER&&deliveries.every(d=>validDelivery(d,answer.length))
    &&isCount(wordStart)&&wordStart<=deliveries.length&&validWordDeliveries(deliveries.slice(wordStart),answer);
}
function validAttack(value:unknown,completedOvers:number):value is BowlingAttack{
  const isPair=(pair:unknown)=>Array.isArray(pair)&&pair.length===2&&pair.every(isStyle);
  return isObject(value)&&Array.isArray(value.enabled)&&value.enabled.length>0&&value.enabled.every(isStyle)
    &&isPair(value.pair)&&isPair(value.nextPair)
    &&isCount(value.startOver)&&isCount(value.oversPerBowler)&&value.oversPerBowler>0
    &&completedOvers>=value.startOver&&completedOvers<=attackEnd(value as BowlingAttack);
}
export function validInnings(value:unknown):value is Innings{
  if(!isObject(value)||typeof value.mode!=='string'||!Object.hasOwn(MATCH_FORMATS,value.mode))return false;
  const {over,stats,pendingWords,completedOvers,status}=value;
  const limit=MATCH_FORMATS[value.mode as MatchMode].maxOvers;
  if(!validOver(over)||!isObject(stats)||!isObject(pendingWords)||!isCount(completedOvers))return false;
  const betweenOvers=status==='between-overs';
  const balls=over.deliveries.length;
  return (betweenOvers?balls===BALLS_PER_OVER&&completedOvers>0:status==='playing'&&balls<BALLS_PER_OVER&&!over.solved)
    &&(limit===null||completedOvers<limit)
    &&isCount(value.score)&&isCount(value.appeals)&&value.appeals<HOWZAT.length
    &&isCount(stats.balls)&&isCount(stats.fours)&&isCount(stats.sixes)&&isCount(stats.wordsSolved)
    &&stats.balls===completedOvers*BALLS_PER_OVER+(betweenOvers?0:balls)
    &&validAttack(value.attack,completedOvers)
    &&Object.entries(pendingWords).every(([length,word])=>WORD_LENGTHS.some(n=>String(n)===length)&&validSavedWord(word,Number(length)));
}
