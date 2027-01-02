import type { BowlingStyle } from '../game/bowling';
import { BOWLER_RULES } from '../game/bowling';
import { currentWordDeliveries, HOWZAT, type Delivery, type Innings, type PartnerHint } from '../game/over';
import { oversFaced } from '../game/statistics';
import { BALLS_PER_OVER } from '../game/words';
import { commentaryMood, type CommentaryMood } from './commentator';
import type { FieldSetting } from './fieldSettings';
import { isDismissalWarning } from './scoreboard';

/** What the commentator says out loud, by situation. Keep each line short
 * enough for a single row on a small phone, and free of facts: the line below
 * carries those. The shot animation varies, so never name the shot, the
 * fielder or the way a batter got out. */
export const LINES={
  opening:['Here we go, then.','A fine day for it.','Settle in, everyone.','Welcome to the ground.','Kettle on? Good.'],
  medium:['Steady as you like.','Good honest medium pace.','Line and length, I expect.','Nothing fancy from here.'],
  fast:['Here comes the quick.','Hold on to your hats.','A long run-up, this one.','Helmet on, I think.'],
  swing:['It might do a bit.','Watch this one bend.','Clouds are rolling in.','Plenty of swing about.'],
  spin:['On comes the spinner.','Time for some turn.','Flight and guile, now.','Here comes the slow stuff.'],
  welcome:['Now, where were we?','Back from tea, I see.','Good, you’re back.','Right, on we go.'],
  // While a shot plays out: these must suit every possible result.
  waiting:['In comes the bowler.','All eyes on the middle.','Here’s the next one.','Right, watch this.','The crowd goes quiet.'],
  six:['That’s gone all the way.','Into the next parish.','Mind the tea urn!','Well, that ball’s lost.','No doubt about that one.'],
  four:['Timed to perfection.','Nobody’s stopping that.','Lovely shot. Just lovely.','Away to the rope.','That raced away.'],
  single:['Just the one.','A gentle single.','Every little helps.','Ticking along nicely.'],
  runs:['Good running, this.','Nicely worked away.','That’ll do very well.','Sharp running, that.'],
  late:['Got there in the end.','Not pretty, but it counts.','Patience rewarded.','Better late than never.'],
  dot:['No run, but a good look.','Watchful.','Having a think out there.','No hurry. Plenty of time.'],
  free:['Just getting an eye in.','A loosener, that one.','No harm done.','We’ll say no more of that.'],
  pinned:['Tied down a little here.','The spinner likes this.','It’s getting a bit sticky.','The fielders creep in.'],
  appeal:['Big shout! Not out.','The umpire’s unmoved.','Close. Rather too close.','Hearts in mouths there.'],
  squeezed:['The pressure tells.','That’s been coming.','Two dots too many.','The spinner’s delighted.'],
  brink:['Hanging on by a thread.','I can hardly look.','Careful now. Very careful.','Nervy, this.'],
  unfinished:['That’s the over.','We’ll come back to that.','Unfinished business, that.','A puzzle for later.'],
  partner:['A quiet word mid-pitch.','Two heads are better.','Good advice, at a price.','A little conference here.'],
  out:['Well, that’s that.','It’s a long walk back.','Oh dear, oh dear.','Bad luck. Tea, anyone?'],
  complete:['And that’s the innings.','Batted right through.','Not out! Well played.','They’ll be clapping that in.'],
  unknownWord:['I don’t know that one.','Not in my scorebook.','Is that a word?','We’ll bowl that again.'],
  shortWord:['Not quite ready yet.','Still taking guard.','A bit short, that.','Hold on, hold on.'],
} as const satisfies Record<string,readonly string[]>;
export type Situation=keyof typeof LINES;
export type CommentaryTone='plain'|'boundary'|'runs'|'appeal'|'out'|BowlingStyle;
export type Commentary={line:string;facts:string;mood:CommentaryMood;tone:CommentaryTone};
export type Report=Omit<Commentary,'line'>&{situation:Situation};

/** Pick a line, never the one used last time in the same situation. */
export function createLinePicker(random:()=>number=Math.random):(situation:Situation)=>string{
  const previous=new Map<Situation,string>();
  return situation=>{
    const choices=(LINES[situation] as readonly string[]).filter(line=>line!==previous.get(situation));
    const line=choices[Math.min(choices.length-1,Math.floor(random()*choices.length))];
    previous.set(situation,line);
    return line;
  };
}

const count=(n:number,noun:string)=>`${n} ${noun}${n===1?'':'s'}`;
const letters=(n:number)=>count(n,'HOWZAT letter');

/** Report the ball just bowled. Pass the innings as it stands after that
 * ball, before any replacement word has started. */
export function deliveryReport(innings:Innings,d:Delivery):Report{
  const {over,status}=innings;
  const mood=commentaryMood(d,status==='out');
  const report=(situation:Situation,facts:string,tone:CommentaryTone):Report=>({situation,facts,mood,tone});
  if(status==='out')return report('out',`All out for ${innings.score} after ${oversFaced(innings.stats.balls)} overs.`,'out');
  if(status==='complete')return report('complete',`${count(innings.score,'run')} from ${innings.completedOvers} overs, not out.`,'boundary');
  const boundary=d.outcome==='four'||d.outcome==='six';
  if(over.solved){
    const remaining=BALLS_PER_OVER-over.deliveries.length;
    const facts=[`${count(d.runs,'run')}, solved in ${currentWordDeliveries(over).length}.`];
    if(d.appealDelta<0)facts.push(`${letters(-d.appealDelta)} removed.`);
    facts.push(remaining>0?`${count(remaining,'ball')} left.`:'End of the over.');
    return report(d.outcome==='six'?'six':d.outcome==='four'?'four':'late',facts.join(' '),boundary?'boundary':'runs');
  }
  if(d.outcome==='appeal'){
    const facts=`${d.spinPressure?'Two safe dots in a row.':'Nothing new found.'} ${letters(d.appealDelta)} added.`;
    const brink=isDismissalWarning(innings.appeals,HOWZAT.length,over.bowlingStyle==='fast'?2:1);
    return report(brink?'brink':d.spinPressure?'squeezed':'appeal',facts,'appeal');
  }
  const found=d.runs>0?`${count(d.runs,'run')}. ${count(d.newExact,'new letter')} in the right place.`
    :d.newLetters===0?'Nothing found, but a first guess is free.':'New letter found. No runs, no appeal.';
  // Words never carry over in the daily match.
  if(status==='between-overs'&&innings.mode!=='daily')return report('unfinished',`${found} This word will be back.`,d.runs>0?'runs':'plain');
  if(d.runs>0)return report(d.runs===1?'single':d.runs>=4?'four':'runs',found,'runs');
  if(d.newLetters===0)return report('free',found,'plain');
  if(over.spinDotStreak===1&&status==='playing')return report('pinned','New letter found. Another safe dot adds a HOWZAT letter.','spin');
  return report('dot',found,'plain');
}

/** Said while the ball is in play, so he never gives away the result. */
export function waitingReport(guess:string,style:BowlingStyle):Report{
  return {situation:'waiting',facts:`You played ${guess}.`,mood:'neutral',tone:style};
}

const FIELDS:Record<FieldSetting,string>={balanced:'balanced field',attacking:'attacking field',defensive:'defensive field'};
export function overReport(style:BowlingStyle,field:FieldSetting,wordLength:number,resumed:boolean,opening=false):Report{
  const bowler=style==='medium'?'Medium pace':`${BOWLER_RULES[style].name} bowling`;
  const word=resumed?`Your ${wordLength}-letter word returns.`:`Find a ${wordLength}-letter word.`;
  return {situation:opening?'opening':style,facts:`${bowler}, ${FIELDS[field]}. ${word}`,mood:'neutral',tone:style};
}
export function welcomeReport(innings:Innings):Report{
  const next=innings.status==='playing'?`Find a ${innings.over.wordLength}-letter word.`:'Ready for the next over.';
  return {situation:'welcome',facts:`${count(innings.score,'run')} from ${oversFaced(innings.stats.balls)} overs. ${next}`,mood:'neutral',tone:innings.over.bowlingStyle};
}
export function partnerReport(hint:PartnerHint,cost:number):Report{
  return {situation:'partner',facts:`${hint.letter} goes in position ${hint.position+1}. ${letters(cost)} added.`,mood:'neutral',tone:'appeal'};
}
export function rejectedReport(error:string,tooShort:boolean):Report{
  return {situation:tooShort?'shortWord':'unknownWord',facts:`${error} No ball used.`,mood:'concerned',tone:'appeal'};
}
