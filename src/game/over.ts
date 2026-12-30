import { acceptedGuesses, evaluateGuess, normalise, isWordLength, BALLS_PER_OVER, type WordLength, type Mark } from './words';

export const HOWZAT = 'HOWZAT';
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
  newLetters: number;
  runs: number;
  appealDelta: number;
  outcome: Outcome;
};
export type Over = {
  answer: string;
  wordLength: WordLength;
  deliveries: Delivery[];
  exactPositions: boolean[];
  knownCounts: Readonly<Record<string, number>>;
  solved: boolean;
};
export type Innings = {
  score: number;
  appeals: number;
  completedOvers: number;
  over: Over;
  status: 'playing' | 'between-overs' | 'out';
};

function startOver(answer: string): Over {
  const word = normalise(answer);
  if (!isWordLength(word.length) || !acceptedGuesses.has(word)) throw new Error('Answer is not in the dictionary');
  return { answer: word, wordLength: word.length, deliveries: [], exactPositions: Array(word.length).fill(false), knownCounts: {}, solved: false };
}
export function startInnings(answer: string): Innings {
  return { score: 0, appeals: 0, completedOvers: 0, over: startOver(answer), status: 'playing' };
}

export function nextOver(innings: Innings, answer: string): Innings {
  if (innings.status !== 'between-overs') throw new Error('Finish the current over first');
  return { ...innings, over: startOver(answer), status: 'playing' };
}

/** One valid guess of the current word length is one ball in a six-ball over.
 * Discoveries persist only within that over. Correct positions can score once;
 * newly established letter multiplicity counts as a discovery, not as a run.
 */
export function bowl(innings: Innings, input: string): { innings: Innings; delivery?: Delivery; error?: string } {
  if (innings.status !== 'playing') return { innings, error: 'This over is complete.' };
  const word = normalise(input);
  const { over } = innings;
  if (word.length !== over.wordLength || !/^[A-Z]+$/.test(word)) return { innings, error: `Use ${over.wordLength} letters.` };
  if (!acceptedGuesses.has(word)) return { innings, error: 'Not in the dictionary.' };

  const marks = evaluateGuess(word, over.answer);
  const exactPositions = [...over.exactPositions];
  const knownCounts = { ...over.knownCounts };
  const matchedCounts: Record<string, number> = {};
  const newExactPositions: boolean[] = Array(over.wordLength).fill(false);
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
  const quick = solved && ball <= 3;
  const boundary = solved && ball < BALLS_PER_OVER;
  const discovery = newExact > 0 || newLetters > 0;
  // A last-ball solve is an ordinary scoring shot, never a boundary or appeal.
  const outcome: Outcome = quick ? 'six' : boundary ? 'four' : newExact > 0 ? 'runs' : solved || discovery ? 'dot' : 'appeal';
  const runs = quick ? 6 : boundary ? 4 : Math.min(4, newExact);
  const recovered = solved ? Math.min(innings.appeals, recoveryForBall(ball)) : 0;
  const appealDelta = outcome === 'appeal' ? 1 : recovered > 0 ? -recovered : 0;
  const appeals = Math.min(HOWZAT.length, innings.appeals + appealDelta);
  const delivery: Delivery = { word, marks, newExact, newExactPositions, newLetters, runs, appealDelta, outcome };
  const overComplete = solved || ball === BALLS_PER_OVER;
  const status = appeals === HOWZAT.length ? 'out' : overComplete ? 'between-overs' : 'playing';
  return {
    innings: {
      score: innings.score + runs, appeals,
      completedOvers: innings.completedOvers + (status === 'between-overs' ? 1 : 0),
      over: { ...over, deliveries: [...over.deliveries, delivery], exactPositions, knownCounts, solved },
      status,
    },
    delivery,
  };
}
