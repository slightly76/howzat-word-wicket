import { enabledBowlers, FULL_RULES } from './settings';
import { startMatch, type Delivery, type Innings } from './over';
import { validInnings } from './savedInnings';
import type { InningsSummary } from './statistics';
import { BALLS_PER_OVER, pickAnswer, WORD_LENGTHS, type WordLength } from './words';

/** One short match a day. Everything that could differ between players is
 * derived from the date, so no server is needed. */
export const DAILY_OVERS=2;
export const DAILY_INNINGS_KEY='howzat.daily-innings.v1';
export const DAILY_LOG_KEY='howzat.daily-log.v1';
const FIRST_DAY='2027-01-02';
const GAME_URL='https://slightly76.github.io/howzat-word-wicket/';
const DAY_MS=86_400_000;

export type DailyPlan={overs:{length:WordLength;words:string[]}[]};
export type DailyBall='dot'|'runs'|'boundary'|'appeal'|'wicket';
export type DailyGame={date:string;innings:Innings;balls:DailyBall[]};
export type DailyResult={date:string;summary:InningsSummary;balls:DailyBall[]};
export type DailyLog={last?:DailyResult;streak:number;best:number;played:number};
type DailyStorage=Pick<Storage,'getItem'|'setItem'|'removeItem'>;

/** The player's own calendar day, so a new match arrives at local midnight. */
export function dailyDate(now=new Date()):string{
  const pad=(n:number)=>String(n).padStart(2,'0');
  return `${now.getFullYear()}-${pad(now.getMonth()+1)}-${pad(now.getDate())}`;
}
const dayIndex=(date:string)=>Math.round(Date.parse(`${date}T00:00:00Z`)/DAY_MS);
export const dailyNumber=(date:string)=>dayIndex(date)-dayIndex(FIRST_DAY)+1;

/** A small repeatable generator (FNV-1a seed, mulberry32 sequence). */
function seededRandom(seed:string):()=>number{
  let state=2166136261;
  for(const char of seed)state=Math.imul(state^char.charCodeAt(0),16777619);
  return ()=>{
    state=(state+0x6d2b79f5)|0;
    let t=Math.imul(state^(state>>>15),1|state);
    t=(t+Math.imul(t^(t>>>7),61|t))^t;
    return ((t^(t>>>14))>>>0)/4294967296;
  };
}
/** Fix a word for every ball in advance: how quickly one player solves must
 * not change the words that another player sees. The lengths differ, so an
 * unfinished first word cannot return in the second over. */
export function dailyPlan(date:string):DailyPlan{
  const random=seededRandom(`howzat ${date} words`),played=new Set<string>();
  const lengths=[...WORD_LENGTHS] as WordLength[];
  return {overs:Array.from({length:DAILY_OVERS},()=>{
    const [length]=lengths.splice(Math.floor(random()*lengths.length),1);
    return {length,words:Array.from({length:BALLS_PER_OVER},()=>pickAnswer(length,played,random))};
  })};
}
export function startDaily(date:string):DailyGame{
  const answer=dailyPlan(date).overs[0].words[0];
  const innings=startMatch(answer,'daily',seededRandom(`howzat ${date} bowlers`),'medium',enabledBowlers(FULL_RULES));
  return {date,innings,balls:[]};
}
export function dailyBall(delivery:Pick<Delivery,'outcome'>,out:boolean):DailyBall{
  const {outcome}=delivery;
  return out?'wicket':outcome==='four'||outcome==='six'?'boundary':outcome;
}

const BALLS:readonly unknown[]=['dot','runs','boundary','appeal','wicket'];
function areBalls(value:unknown,length:number):value is DailyBall[]{
  return Array.isArray(value)&&value.length===length&&value.every(ball=>BALLS.includes(ball));
}
const isObject=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==='object';
const isCount=(value:unknown):value is number=>Number.isSafeInteger(value)&&(value as number)>=0;
const isDate=(value:unknown):value is string=>typeof value==='string'&&/^\d{4}-\d\d-\d\d$/.test(value)&&!Number.isNaN(Date.parse(value));

export function saveDaily(game:DailyGame,storage?:DailyStorage):void{
  try{
    if(game.innings.status==='out'||game.innings.status==='complete')storage?.removeItem(DAILY_INNINGS_KEY);
    else storage?.setItem(DAILY_INNINGS_KEY,JSON.stringify(game));
  }catch{/* Storage is optional. */}
}
/** Resume today's match only, and only if it still uses today's words. */
export function loadDaily(date:string,storage?:DailyStorage):DailyGame|undefined{
  try{
    const value:unknown=JSON.parse(storage?.getItem(DAILY_INNINGS_KEY)??'null');
    if(!isObject(value)||value.date!==date||!validInnings(value.innings)||value.innings.mode!=='daily')return;
    const innings=value.innings,{over,completedOvers,status}=innings;
    const words=dailyPlan(date).overs[completedOvers-(status==='between-overs'?1:0)].words;
    if(words[over.wordNumber-1]!==over.answer||!areBalls(value.balls,innings.stats.balls))return;
    return {date,innings,balls:value.balls};
  }catch{return;}
}
export function loadDailyLog(storage?:DailyStorage):DailyLog{
  const empty:DailyLog={streak:0,best:0,played:0};
  try{
    const value:unknown=JSON.parse(storage?.getItem(DAILY_LOG_KEY)??'null');
    if(!isObject(value)||!isCount(value.streak)||!isCount(value.best)||!isCount(value.played)||!isObject(value.last))return empty;
    const {date,summary,balls}=value.last;
    if(!isDate(date)||!isObject(summary)||!(['runs','balls','fours','sixes','wordsSolved'] as const).every(key=>isCount(summary[key]))
      ||!['out','not-out'].includes(summary.result as string)||!areBalls(balls,summary.balls as number))return empty;
    return value as DailyLog;
  }catch{return empty;}
}
/** Count each day once. Missing a day starts a new run of days. */
export function recordDaily(log:DailyLog,result:DailyResult):{log:DailyLog;newBest:boolean}{
  const gap=log.last?dayIndex(result.date)-dayIndex(log.last.date):undefined;
  if(gap!==undefined&&gap<=0)return {log,newBest:false};
  const newBest=log.played>0&&result.summary.runs>log.best;
  return {newBest,log:{last:result,streak:gap===1?log.streak+1:1,best:Math.max(log.best,result.summary.runs),played:log.played+1}};
}
export function saveDailyLog(log:DailyLog,storage?:DailyStorage):void{
  try{storage?.setItem(DAILY_LOG_KEY,JSON.stringify(log));}catch{/* Storage is optional. */}
}
/** A run of days lasts until the end of the day after the last match. */
export function currentStreak(log:DailyLog,date:string):number{
  return log.last&&dayIndex(date)-dayIndex(log.last.date)<=1?log.streak:0;
}

const SYMBOLS:Record<DailyBall,string>={dot:'⚪',runs:'🟢',boundary:'🟡',appeal:'🟠',wicket:'🔴'};
/** Safe to share: no words, letters or clues. */
export function shareText({date,summary,balls}:DailyResult):string{
  const overs=Array.from({length:Math.ceil(balls.length/BALLS_PER_OVER)},(_,i)=>
    balls.slice(i*BALLS_PER_OVER,(i+1)*BALLS_PER_OVER).map(ball=>SYMBOLS[ball]).join(''));
  const runs=`${summary.runs} run${summary.runs===1?'':'s'}, ${summary.result==='out'?'all out':'not out'}`;
  return [`Howzat! Daily match ${dailyNumber(date)}`,runs,...overs,GAME_URL].join('\n');
}
