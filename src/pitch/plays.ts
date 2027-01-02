import type { Delivery } from '../game/over';
import type { FieldSetting } from '../ui/fieldSettings';
import type { SoundCue } from '../ui/sound';

/** Every way a ball can look. The innings decides the result; this only
 * decides which version of that result to show. */
export const PLAY_KINDS=['six','six-pull','six-board','six-car','four','four-cut','four-pull','runs1','runs2','runs3','block','leave','miss','pad',
  'bowled','bowled-rare','lbw','caught','caught-behind','caught-slip','caught-bowled','run-out'] as const;
export type PlayKind=typeof PLAY_KINDS[number];
export type Signal='six'|'four'|'out'|'no'|null;
/** All times are in seconds after the ball reaches the batter.
 * moment: when the wicket falls, or the fielders start to appeal. */
type PlaySpec={caption:string;sign:Signal;signal:number;end:number;moment?:number;asks?:boolean;sounds:readonly (readonly [number|'signal',SoundCue])[]};
const OUT=(caption:string,moment:number,signal:number,sounds:PlaySpec['sounds'],asks=false):PlaySpec=>
  ({caption,sign:'out',moment,signal,end:signal+1.1,asks,sounds:[...sounds,['signal','out']]});
export const PLAYS:Readonly<Record<PlayKind,PlaySpec>>={
  six:{caption:'Six!',sign:'six',signal:1.3,end:2.3,sounds:[[0,'power'],[.85,'cheer']]},
  'six-pull':{caption:'Six!',sign:'six',signal:1.3,end:2.3,sounds:[[0,'power'],[.85,'cheer']]},
  'six-board':{caption:'Six!',sign:'six',signal:1.5,end:2.5,sounds:[[0,'bat'],[.7,'block'],[.95,'cheer']]},
  'six-car':{caption:'Six!',sign:'six',signal:3.5,end:4.5,sounds:[[0,'power'],[1.85,'glass'],[3.4,'cheer']]},
  four:{caption:'Four!',sign:'four',signal:1.2,end:2.2,sounds:[[0,'bat'],[.75,'cheer']]},
  'four-cut':{caption:'Four!',sign:'four',signal:1.2,end:2.2,sounds:[[0,'bat'],[.8,'cheer']]},
  'four-pull':{caption:'Four!',sign:'four',signal:1.2,end:2.2,sounds:[[0,'bat'],[.75,'cheer']]},
  runs1:{caption:'One run',sign:null,signal:.9,end:1.15,sounds:[[0,'bat'],['signal','clap']]},
  runs2:{caption:'Two runs',sign:null,signal:1.5,end:1.75,sounds:[[0,'bat'],['signal','clap']]},
  runs3:{caption:'Three runs',sign:null,signal:2,end:2.25,sounds:[[0,'bat'],['signal','clap']]},
  block:{caption:'',sign:null,signal:.7,end:.85,sounds:[[0,'block']]},
  leave:{caption:'',sign:null,signal:.7,end:.85,sounds:[[.1,'glove']]},
  miss:{caption:'Not out',sign:'no',moment:.18,asks:true,signal:1.5,end:2.25,sounds:[[.1,'glove'],[.25,'appeal'],['signal','sigh']]},
  pad:{caption:'Not out',sign:'no',moment:.12,asks:true,signal:1.5,end:2.25,sounds:[[0,'pad'],[.25,'appeal'],['signal','sigh']]},
  bowled:OUT('Bowled!',.1,1.15,[[.04,'stumps'],[.25,'appeal']]),
  'bowled-rare':OUT('Bowled!',.1,1.25,[[.04,'stumps'],[.25,'appeal']]),
  lbw:OUT('LBW!',.12,1.5,[[0,'pad'],[.25,'appeal']],true),
  caught:OUT('Caught!',1.1,1.75,[[0,'bat'],[1.1,'glove'],[1.2,'appeal']]),
  'caught-behind':OUT('Caught behind!',.18,1.5,[[0,'edge'],[.12,'glove'],[.25,'appeal']],true),
  'caught-slip':OUT('Caught at slip!',.28,1.4,[[0,'edge'],[.28,'glove'],[.4,'appeal']],true),
  'caught-bowled':OUT('Caught & bowled!',.5,1.3,[[0,'bat'],[.5,'glove'],[.6,'appeal']]),
  'run-out':OUT('Run out!',1.2,2,[[0,'bat'],[1.2,'stumps'],[1.35,'appeal']],true),
};
/** How often each version turns up, out of the total for its result. */
type Choices=readonly (readonly [PlayKind,number])[];
export const VARIETY:Readonly<Record<'six'|'four'|'dot'|'appeal'|'out',Choices>>={
  six:[['six',12],['six-pull',10],['six-board',6],['six-car',2]],
  four:[['four',10],['four-cut',9],['four-pull',9]],
  dot:[['block',3],['leave',2]],
  appeal:[['miss',3],['pad',2]],
  out:[['bowled',22],['bowled-rare',4],['lbw',18],['caught',20],['caught-behind',12],['caught-slip',12],['caught-bowled',9],['run-out',9]],
};
/** With no slip in the field, that catch cannot happen. `previous` is the last
 * play shown, which is never repeated while the result offers another. */
export function choosePlay(delivery:Pick<Delivery,'outcome'|'runs'>,out:boolean,field:FieldSetting,random:()=>number=Math.random,previous?:PlayKind):PlayKind{
  const result=out?'out':delivery.outcome==='six'?'six':delivery.outcome==='appeal'?'appeal':delivery.outcome==='four'||delivery.runs>=4?'four':
    delivery.runs>0?undefined:'dot';
  if(!result)return delivery.runs===3?'runs3':delivery.runs===2?'runs2':'runs1';
  const choices=VARIETY[result].filter(([kind])=>kind!==previous&&!(kind==='caught-slip'&&field==='defensive'));
  let roll=random()*choices.reduce((sum,[,weight])=>sum+weight,0);
  for(const [kind,weight] of choices)if((roll-=weight)<0)return kind;
  return choices[0][0];
}
export type PlayTiming={release:number;contact:number;signal:number;end:number};
/** Sounds in order, in seconds from the start of the run-up. */
export function playSounds(kind:PlayKind,{contact,signal}:PlayTiming):[number,SoundCue][]{
  return PLAYS[kind].sounds.map(([at,cue])=>[at==='signal'?signal:contact+at,cue]);
}
/** When a six meets the scoreboard, and the car park takes over the picture. */
export const BOARD_HIT=.7;
export const CAR_PARK={from:1.15,crash:1.85,turn:2.25,to:3.3} as const;
