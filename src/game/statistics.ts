import type { Delivery, Innings } from './over';
import type { MatchMode } from './match';
import { MATCH_FORMATS } from './match';
import { BALLS_PER_OVER } from './words';
import { rulesKey, type MatchRules } from './settings';

export type InningsStats={
  balls:number;
  fours:number;
  sixes:number;
  wordsSolved:number;
};
export type InningsSummary=InningsStats & {
  mode:MatchMode;
  runs:number;
  result:'out'|'not-out';
};

export function emptyStats():InningsStats {
  return {balls:0,fours:0,sixes:0,wordsSolved:0};
}

/** Count each valid delivery once, independently of over/word history.
 * Four-run position scoring is not a solved-word boundary. */
export function countDelivery(stats:InningsStats,delivery:Pick<Delivery,'outcome'>,solved:boolean):InningsStats {
  return {
    balls:stats.balls+1,
    fours:stats.fours+(delivery.outcome==='four'?1:0),
    sixes:stats.sixes+(delivery.outcome==='six'?1:0),
    wordsSolved:stats.wordsSolved+(solved?1:0),
  };
}
export function strikeRate(runs:number,balls:number):number {
  return balls===0?0:100*runs/balls;
}
export function oversFaced(balls:number):string {
  return `${Math.floor(balls/BALLS_PER_OVER)}.${balls%BALLS_PER_OVER}`;
}

/** Only genuine terminal innings can be recorded; no hidden answer or
 * submitted word is included. */
export function inningsSummary(innings:Innings):InningsSummary|undefined {
  if(innings.status!=='complete'&&innings.status!=='out')return;
  return {...innings.stats,mode:innings.mode,runs:innings.score,result:innings.status==='out'?'out':'not-out'};
}
export type RecordBook=Partial<Record<MatchMode,InningsSummary>>;
export function updatePersonalBest(book:RecordBook,summary:InningsSummary):{book:RecordBook;newBest:boolean}{
  const previous=book[summary.mode];
  if(previous&&previous.runs>=summary.runs)return {book,newBest:false};
  return {book:{...book,[summary.mode]:{...summary}},newBest:true};
}

export const RECORDS_KEY='howzat.personal-bests.v1';
// Preserve existing full-cricket records and isolate each custom ruleset.
export function recordStorageKey(rules:MatchRules):string{
  const key=rulesKey(rules);
  return key==='1111'?RECORDS_KEY:RECORDS_KEY+'.'+key;
}
type RecordStorage=Pick<Storage,'getItem'|'setItem'>;
function isCount(value:unknown):value is number{
  return typeof value==='number'&&Number.isSafeInteger(value)&&value>=0;
}
function validSummary(value:unknown,mode:MatchMode):value is InningsSummary{
  if(!value||typeof value!=='object')return false;
  const s=value as Partial<InningsSummary>;
  const limit=MATCH_FORMATS[mode].maxOvers;
  return s.mode===mode&&(s.result==='out'||s.result==='not-out')
    &&isCount(s.runs)&&isCount(s.balls)&&s.balls>0
    &&isCount(s.fours)&&isCount(s.sixes)&&isCount(s.wordsSolved)
    &&s.fours+s.sixes<=s.wordsSolved&&s.wordsSolved<=s.balls
    &&s.runs<=s.balls*6&&s.fours*4+s.sixes*6<=s.runs
    &&(limit===null||s.balls<=limit*BALLS_PER_OVER)
    &&(s.result==='out'||(limit!==null&&s.balls===limit*BALLS_PER_OVER));
}
export function loadRecords(storage?:RecordStorage,key=RECORDS_KEY):RecordBook{
  try{
    const raw=storage?.getItem(key);
    if(!raw)return {};
    const value:unknown=JSON.parse(raw);
    if(!value||typeof value!=='object')return {};
    const book:RecordBook={};
    for(const mode of Object.keys(MATCH_FORMATS) as MatchMode[]){
      const record=(value as Record<string,unknown>)[mode];
      if(validSummary(record,mode)){
        const {runs,balls,fours,sixes,wordsSolved,result}=record;
        book[mode]={mode,runs,balls,fours,sixes,wordsSolved,result};
      }
    }
    return book;
  }catch{return {};}
}

export function saveRecords(book:RecordBook,storage?:RecordStorage,key=RECORDS_KEY):boolean{
  try{
    if(!storage)return false;
    storage.setItem(key,JSON.stringify(book));
    return true;
  }catch{return false;}
}
