import { emptyStats, countDelivery, type InningsStats } from './statistics';
import { MATCH_FORMATS, startAttack, advanceAttack, bowlerForOver, attackEnd, type BowlingAttack, type MatchMode } from './match';
import { swingBonus, type BowlingStyle } from './bowling';
import { acceptedGuesses, evaluateGuess, normalise, isWordLength, BALLS_PER_OVER, type WordLength, type Mark } from './words';

export const HOWZAT = 'HOWZAT';
export const PARTNER_HINT_COST=1;
export const PARTNER_HINT_MIN_GUESSES=3;
export type PartnerHint={position:number;letter:string};
/** The last guess at a word that still earns a six, then a four. Short words
 * have the most lookalikes, so they allow one more. */
export const boundaryGuesses=(length:WordLength):{six:number;four:number}=>length===4?{six:4,four:6}:{six:3,four:5};
/** Recovery allowance for a solve on balls one through six. */
const RECOVERY_BY_BALL = [6, 4, 3, 2, 1, 0] as const;
export function recoveryForBall(ball: number): number {
  return RECOVERY_BY_BALL[ball - 1] ?? 0;
}
export type Outcome = 'appeal' | 'dot' | 'runs' | 'four' | 'six';
export type Delivery = {
  word: string;
  marks: Mark[];
  newExact: number;
  newExactPositions: boolean[];
  /** Newly established misplaced occurrences, distinct from known yellow clues. */
  newPresentPositions: boolean[];
  newLetters: number;
  runs: number;
  appealDelta: number;
  outcome: Outcome;
  /** Spin pressure appeal, despite a new misplaced discovery. */
  spinPressure?: boolean;
};
export type Over = {
  answer: string;
  bowlingStyle: BowlingStyle;
  spinDotStreak: number;
  wordLength: WordLength;
  deliveries: Delivery[];
  /** Earlier overs of this unfinished word; never counted as balls this over. */
  priorDeliveries: readonly Delivery[];
  /** Index of the first delivery to the current word within the over. */
  wordStart: number;
  wordNumber: number;
  exactPositions: boolean[];
  knownCounts: Readonly<Record<string, number>>;
  solved: boolean;
  /** One paid clue for this word; survives later overs of the same length. */
  partnerHint?:PartnerHint;
};
export type SavedWord = {
  answer: string;
  exactPositions: boolean[];
  knownCounts: Readonly<Record<string, number>>;
  deliveries: readonly Delivery[];
  partnerHint?:PartnerHint;
};
export type Innings = {
  mode: MatchMode;
  attack?: BowlingAttack;
  score: number;
  stats: InningsStats;
  appeals: number;
  completedOvers: number;
  pendingWords: Partial<Record<WordLength, SavedWord>>;
  over: Over;
  status: 'playing' | 'between-words' | 'between-overs' | 'out' | 'complete';
};

function startOver(answer: string, bowlingStyle: BowlingStyle = 'medium'): Over {
  const word = normalise(answer);
  if (!isWordLength(word.length) || !acceptedGuesses.has(word)) throw new Error('Answer is not in the dictionary');
  return { answer: word, bowlingStyle, spinDotStreak: 0, wordLength: word.length, deliveries: [], priorDeliveries: [], wordStart: 0, wordNumber: 1, exactPositions: Array(word.length).fill(false), knownCounts: {}, solved: false };
}
export function startInnings(answer: string, bowlingStyle: BowlingStyle = 'medium', mode:MatchMode='test'): Innings {
  return { mode, score: 0, stats:emptyStats(), appeals: 0, completedOvers: 0, pendingWords: {}, over: startOver(answer,bowlingStyle), status: 'playing' };
}

/** A match, unlike an isolated rules-engine innings, has a bowling partnership. */
export function startMatch(answer:string,mode:MatchMode,random:()=>number=Math.random,opening:BowlingStyle='medium',styles?:readonly BowlingStyle[]):Innings {
  const attack=startAttack(mode,random,opening,styles);
  return {...startInnings(answer,attack.pair[0],mode),attack};
}

export function nextBowler(innings:Innings):{style:BowlingStyle;change:boolean}|undefined {
  if(!innings.attack || innings.status==='out' || innings.status==='complete')return;
  const next=innings.completedOvers+(innings.status==='between-overs'?0:1);
  const limit=MATCH_FORMATS[innings.mode].maxOvers;
  if(limit!==null&&next>=limit)return;
  return {style:bowlerForOver(innings.attack,next),change:next===attackEnd(innings.attack)};
}

/** Resume the unfinished word of the selected length, or lazily draw a fresh one. */
export function nextOver(innings: Innings, length: WordLength, pickAnswer: (length: WordLength) => string, bowlingStyle: BowlingStyle = 'medium', random:()=>number=Math.random): Innings {
  if (innings.status !== 'between-overs') throw new Error('Finish the current over first');
  const attack=innings.attack?advanceAttack(innings.attack,innings.completedOvers,innings.mode,random):undefined;
  const style=attack?bowlerForOver(attack,innings.completedOvers):bowlingStyle;
  const saved = innings.pendingWords[length];
  const fresh = startOver(saved?.answer ?? pickAnswer(length),style);
  if (fresh.wordLength !== length) throw new Error('Answer does not match bowling length');
  const pendingWords = {...innings.pendingWords};
  delete pendingWords[length];
  const over = saved ? {
    ...fresh, exactPositions: [...saved.exactPositions], knownCounts: {...saved.knownCounts}, priorDeliveries: saved.deliveries,
    ...(saved.partnerHint?{partnerHint:saved.partnerHint}:{}),
  } : fresh;
  return { ...innings, ...(attack?{attack}:{}), pendingWords, over, status: 'playing' };
}

/** Only the current word's clues affect the active keyboard and discoveries. */
export function currentWordDeliveries(over: Over): readonly Delivery[] {
  return [...over.priorDeliveries, ...over.deliveries.slice(over.wordStart)];
}

/** A clue is bought between balls; it cannot cause a dismissal, consume a
 * ball, award runs or count as a delivery in the scorecard/statistics. */
export function partnerHintUnavailable(innings:Innings):string|undefined{
  const {over}=innings;
  if(innings.status!=='playing'||over.solved)return 'Ask your partner during an active word.';
  if(over.partnerHint)return 'You have already asked your partner for this word.';
  const attempts=currentWordDeliveries(over).length;
  if(attempts<PARTNER_HINT_MIN_GUESSES){
    const remaining=PARTNER_HINT_MIN_GUESSES-attempts;
    return `Available after three guesses. Make ${remaining} more valid guess${remaining===1?'':'es'}.`;
  }
  if(over.exactPositions.every(Boolean))return 'Every position is already known.';
  if(innings.appeals+PARTNER_HINT_COST>=HOWZAT.length)return 'One more HOWZAT letter would end your innings.';
  return undefined;
}
export function buyPartnerHint(innings:Innings,random:()=>number=Math.random):{innings:Innings;hint?:PartnerHint;error?:string}{
  const error=partnerHintUnavailable(innings);
  if(error)return {innings,error};
  const {over}=innings;
  const unknown=over.exactPositions.flatMap((exact,position)=>exact?[]:[position]);
  // If possible, reveal a completely undiscovered letter. If all letters are
  // known but some positions are missing, reveal one of those positions.
  const newLetters=unknown.filter(i=>!(over.knownCounts[over.answer[i]]??0));
  const choices=newLetters.length?newLetters:unknown;
  const position=choices[Math.min(choices.length-1,Math.max(0,Math.floor(random()*choices.length)))];
  const hint={position,letter:over.answer[position]};
  const exactPositions=[...over.exactPositions];exactPositions[position]=true;
  const knownCounts={...over.knownCounts};
  // A hinted occurrence is already known. Keep multiplicity accurate
  // without awarding a discovery or a run for it on a later guess.
  const established=exactPositions.reduce((count,exact,i)=>count+(exact&&over.answer[i]===hint.letter?1:0),0);
  knownCounts[hint.letter]=Math.max(knownCounts[hint.letter]??0,established);
  return {hint,innings:{...innings,appeals:innings.appeals+PARTNER_HINT_COST,over:{...over,partnerHint:hint,exactPositions,knownCounts}}};
}

export function nextWord(innings: Innings, answer: string): Innings {
  if (innings.status !== 'between-words') throw new Error('Finish the current word first');
  const previous = innings.over;
  const fresh = startOver(answer,previous.bowlingStyle);
  if (fresh.wordLength !== previous.wordLength) throw new Error('Word length must stay the same within an over');
  if (fresh.answer === previous.answer) throw new Error('Choose a different word');
  return {
    ...innings, status: 'playing',
    over: { ...fresh, deliveries: previous.deliveries, wordStart: previous.deliveries.length, wordNumber: previous.wordNumber + 1 },
  };
}

/** One valid guess of the current word length is one ball in a six-ball over.
 * Discoveries persist only within the current word. Correct positions can score once;
 * newly established letter multiplicity counts as a discovery, not as a run.
 */
export function bowl(innings: Innings, input: string): { innings: Innings; delivery?: Delivery; error?: string } {
  if (innings.status !== 'playing') return { innings, error: innings.status === 'between-words' ? 'Start the next word first.' : 'This over is complete.' };
  const word = normalise(input);
  const { over } = innings;
  if (word.length !== over.wordLength || !/^[A-Z]+$/.test(word)) return { innings, error: `Use ${over.wordLength} letters.` };
  if (!acceptedGuesses.has(word)) return { innings, error: 'Not in the dictionary.' };

  const marks = evaluateGuess(word, over.answer);
  const exactPositions = [...over.exactPositions];
  const knownCounts = { ...over.knownCounts };
  const matchedCounts: Record<string, number> = {};
  const newExactPositions: boolean[] = Array(over.wordLength).fill(false);
  const newPresentPositions: boolean[] = Array(over.wordLength).fill(false);
  // Allocate known occurrences to exact matches first, then misplaced matches.
  // This flags only the new yellow occurrences credited by the existing count
  // rule, including a newly established second copy of a known letter.
  const knownRemaining={...over.knownCounts};
  marks.forEach((mark,i)=>{
    if(mark==='exact')knownRemaining[word[i]]=Math.max(0,(knownRemaining[word[i]]??0)-1);
  });
  marks.forEach((mark,i)=>{
    if(mark!=='present')return;
    const letter=word[i];
    if((knownRemaining[letter]??0)>0)knownRemaining[letter]--;
    else newPresentPositions[i]=true;
  });
  let newExact = 0, newLetters = 0;
  for (let i = 0; i < over.wordLength; i++) {
    if (marks[i] === 'exact' && !exactPositions[i]) {
      exactPositions[i] = true;
      newExactPositions[i] = true;
      newExact++;
    }
    if (marks[i] !== 'absent') matchedCounts[word[i]] = (matchedCounts[word[i]] ?? 0) + 1;
  }
  for (const [letter, count] of Object.entries(matchedCounts)) {
    const increase = count - (knownCounts[letter] ?? 0);
    if (increase > 0) {
      newLetters += increase;
      knownCounts[letter] = count;
    }
  }
  // Exact positions discovered across several guesses can prove multiplicity
  // even when no single guess used both positions.
  const establishedExact: Record<string, number> = {};
  exactPositions.forEach((exact, i) => {
    if (exact) establishedExact[over.answer[i]] = (establishedExact[over.answer[i]] ?? 0) + 1;
  });
  for (const [letter, count] of Object.entries(establishedExact)) {
    const increase = count - (knownCounts[letter] ?? 0);
    if (increase > 0) {
      newLetters += increase;
      knownCounts[letter] = count;
    }
  }

  const solved = word === over.answer;
  const ball = over.deliveries.length + 1;
  // Boundary rewards follow the word across overs and reset only for a new
  // word. Recovery remains tied to the actual ball in the current over.
  const attempt = currentWordDeliveries(over).length + 1;
  const allowed = boundaryGuesses(over.wordLength);
  const quick = solved && attempt <= allowed.six;
  const boundary = solved && attempt <= allowed.four;
  const discovery = newExact > 0 || newLetters > 0;
  // The first guess at a word has no clues to go on, so finding nothing is
  // bad luck rather than a mistake: a dot ball, and not one for spin pressure.
  // A later solve uses ordinary position scoring, never an appeal.
  const safeDot = !solved && discovery && newExact === 0;
  const spinPressure = over.bowlingStyle === 'spin' && safeDot && over.spinDotStreak === 1;
  const spinDotStreak = over.bowlingStyle === 'spin' && safeDot && !spinPressure ? 1 : 0;
  const outcome: Outcome = quick ? 'six' : boundary ? 'four' : newExact > 0 ? 'runs' : spinPressure ? 'appeal' : solved || discovery || attempt === 1 ? 'dot' : 'appeal';
  const incremental = over.bowlingStyle === 'fast' ? newExact * 2
    : newExact + (over.bowlingStyle === 'swing' ? swingBonus(word,newExactPositions,over.exactPositions,over.answer,over.knownCounts) : 0);
  const runs = quick ? 6 : boundary ? 4 : Math.min(4, incremental);
  const recovered = solved ? Math.min(innings.appeals, recoveryForBall(ball)) : 0;
  const appealDelta = outcome === 'appeal' ? Math.min(HOWZAT.length-innings.appeals,over.bowlingStyle==='fast'?2:1) : recovered > 0 ? -recovered : 0;
  const appeals = Math.min(HOWZAT.length, innings.appeals + appealDelta);
  const delivery: Delivery = { word, marks, newExact, newExactPositions, newPresentPositions, newLetters, runs, appealDelta, outcome, ...(spinPressure?{spinPressure:true}:{}) };
  const overComplete = ball === BALLS_PER_OVER;
  const completedOvers=innings.completedOvers+(overComplete?1:0);
  const limit=MATCH_FORMATS[innings.mode].maxOvers;
  const limitReached=overComplete&&limit!==null&&completedOvers>=limit;
  const status = appeals === HOWZAT.length ? 'out' : limitReached ? 'complete' : overComplete ? 'between-overs' : solved ? 'between-words' : 'playing';
  const updatedOver = { ...over, deliveries: [...over.deliveries, delivery], spinDotStreak, exactPositions, knownCounts, solved };
  const pendingWords = {...innings.pendingWords};
  if (status === 'between-overs' && !solved) {
    pendingWords[over.wordLength] = {answer:over.answer, exactPositions, knownCounts, deliveries:currentWordDeliveries(updatedOver), ...(over.partnerHint?{partnerHint:over.partnerHint}:{})};
  }
  // A finished innings cannot resume its unfinished words.
  return {
    innings: {
      ...innings,
      pendingWords: status === 'out' || status === 'complete' ? {} : pendingWords,
      score: innings.score + runs, appeals,
      stats:countDelivery(innings.stats,delivery,solved),
      completedOvers,
      over: updatedOver,
      status,
    },
    delivery,
  };
}
