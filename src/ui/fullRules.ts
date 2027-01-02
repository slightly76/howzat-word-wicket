import { boundaryGuesses, PARTNER_HINT_COST, PARTNER_HINT_MIN_GUESSES, recoveryForBall } from '../game/over';
import { BALLS_PER_OVER } from '../game/words';
import { BOWLER_RULES, type BowlingStyle } from '../game/bowling';

const WORDS=['no','one','two','three','four','five','six'] as const;
const letters=(n:number)=>`${WORDS[n]} HOWZAT letter${n===1?'':'s'}`;
const five=boundaryGuesses(5),short=boundaryGuesses(4);
const row=(cells:readonly (string|number)[],tag:'td'|'th')=>`<tr>${cells.map((cell,i)=>i===0?`<th scope="row">${cell}</th>`:tag==='th'?`<th scope="col">${cell}</th>`:`<td>${cell}</td>`).join('')}</tr>`;
const bowler=(style:BowlingStyle,text:string)=>`<strong style="color:${BOWLER_RULES[style].colour}">${BOWLER_RULES[style].name}.</strong> ${text}`;

/** Everything the quick guide leaves out, in the order it comes up. Numbers
 * come from the rules themselves wherever they can, so they cannot drift. */
export const FULL_RULES_SECTIONS:readonly {heading:string;points:readonly string[];table?:string}[]=[
  {heading:'Overs and words',points:[
    'Each valid guess is one ball, and every over has six. Words that are not in the dictionary do not count.',
    'Solve a word early and another of the same length follows at once. Your score and HOWZAT letters carry on.',
    'An unsolved word comes back in a later over of the same length with its clues. Tap <strong>Earlier</strong> to see your old guesses.',
  ]},
  {heading:'Scoring',points:[
    'Each letter newly found in the right place scores a run, up to four a ball. A place only scores once.',
    'Solving quickly scores a boundary instead. Guesses count from the start of the word, even across overs.',
    'A later solve scores only the newly found places, and is never an appeal.',
  ],table:`<table><thead>${row(['Solved in','4 letters','5 or 6'],'th')}</thead><tbody>${row(['Six runs',`1–${short.six}`,`1–${five.six}`],'td')}${row(['Four runs',`${short.six+1}–${short.four}`,`${five.six+1}–${five.four}`],'td')}</tbody></table>`},
  {heading:'HOWZAT letters',points:[
    `A guess that finds nothing new adds ${letters(1)}. Your first guess at each new word is free.`,
    'All six letters and you are out.',
    'Solving a word takes letters away. The earlier in the over, the more it removes.',
  ],table:`<table><thead>${row(['Solved on ball',...Array.from({length:BALLS_PER_OVER},(_,i)=>i+1)],'th')}</thead><tbody>${row(['Letters removed',...Array.from({length:BALLS_PER_OVER},(_,i)=>recoveryForBall(i+1))],'td')}</tbody></table>`},
  {heading:'Ask Partner',points:[
    `After ${WORDS[PARTNER_HINT_MIN_GUESSES]} guesses at a word, your partner can show you one letter in its place for ${letters(PARTNER_HINT_COST)}.`,
    'Once per word. It uses no ball, scores no runs and can never get you out.',
  ]},
  {heading:'The bowlers',points:[
    bowler('medium','No extra rules.'),
    bowler('fast',`Each new right place scores two runs, up to four a ball. Finding nothing adds ${letters(2)}.`),
    bowler('swing','Moving a yellow letter into its right place scores two runs, up to four a ball.'),
    bowler('spin',`Two balls in a row that find a letter but score no run add ${letters(1)}.`),
    'Bowlers work in pairs and change after a few overs. The fielders move too, but only for show. Tap the ball beside the bowler’s name for a reminder.',
  ]},
  {heading:'Matches',points:[
    '<strong>Today’s Match:</strong> two overs, once a day, with the same words for everyone.',
    '<strong>10 Overs</strong> and <strong>Twenty20</strong> end after 10 or 20 overs, or when you are out.',
    '<strong>Test Match:</strong> bat until you are out.',
    'Settings can turn off the fast, swing and spin bowlers. Changes to the rules start with your next innings.',
  ]},
  {heading:'The balls beside your guesses',points:[
    'A number is the runs scored and a dot is no run.',
    '<strong>!</strong> is an appeal, <strong>!!</strong> is two letters added and <strong>W</strong> is a wicket.',
  ]},
];
export const fullRulesMarkup=():string=>FULL_RULES_SECTIONS.map(({heading,points,table=''})=>
  `<section><h4>${heading}</h4><ul>${points.map(point=>`<li>${point}</li>`).join('')}</ul>${table}</section>`).join('');
