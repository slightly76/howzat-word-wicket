import { acceptedGuesses, evaluateGuess, normalise, WORD_LENGTH, type Mark } from './words';

export const HOWZAT = 'HOWZAT';
export type Outcome = 'appeal' | 'dot' | 'runs' | 'four' | 'six';
export type Delivery = {
  word: string;
  marks: Mark[];
  newExact: number;
  newExactPositions: boolean[];
  newLetters: number;
  runs: number;
  appealDelta: -1 | 0 | 1;
  outcome: Outcome;
};
export type Over = {
  answer: string;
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
  if (!acceptedGuesses.has(word)) throw new Error('Answer is not in the dictionary');
  return { answer: word, deliveries: [], exactPositions: Array(WORD_LENGTH).fill(false), knownCounts: {}, solved: false };
}
export function startInnings(answer: string): Innings {
  return { score: 0, appeals: 0, completedOvers: 0, over: startOver(answer), status: 'playing' };
}

export function nextOver(innings: Innings, answer: string): Innings {
  if (innings.status !== 'between-overs') throw new Error('Finish the current over first');
  return { ...innings, over: startOver(answer), status: 'playing' };
}

/** One submitted word plays all six letter-positions of the current over.
 * Discoveries persist only within that over. Correct positions can score once;
 * newly established letter multiplicity counts as a discovery, not as a run.
 */
export function bowl(innings: Innings, input: string): { innings: Innings; delivery?: Delivery; error?: string } {
  if (innings.status !== 'playing') return { innings, error: 'This over is complete.' };
  const word = normalise(input);
  if (!/^[A-Z]{6}$/.test(word)) return { innings, error: 'Use six letters.' };
  if (!acceptedGuesses.has(word)) return { innings, error: 'Not in the dictionary.' };

  const { over } = innings;
  const marks = evaluateGuess(word, over.answer);
  const exactPositions = [...over.exactPositions];
  const knownCounts = { ...over.knownCounts };
  const matchedCounts: Record<string, number> = {};
  const newExactPositions: boolean[] = Array(WORD_LENGTH).fill(false);
  let newExact = 0, newLetters = 0;
  for (let i = 0; i < WORD_LENGTH; i++) {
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
  const quick = solved && over.deliveries.length + 1 <= 3;
  const discovery = newExact > 0 || newLetters > 0;
  const outcome: Outcome = quick ? 'six' : solved ? 'four' : newExact > 0 ? 'runs' : discovery ? 'dot' : 'appeal';
  const runs = quick ? 6 : solved ? 4 : Math.min(4, newExact);
  const appealDelta = quick && innings.appeals > 0 ? -1 : outcome === 'appeal' ? 1 : 0;
  const appeals = Math.min(HOWZAT.length, innings.appeals + appealDelta);
  const delivery: Delivery = { word, marks, newExact, newExactPositions, newLetters, runs, appealDelta, outcome };
  const status = appeals === HOWZAT.length ? 'out' : solved ? 'between-overs' : 'playing';
  return {
    innings: {
      score: innings.score + runs, appeals,
      completedOvers: innings.completedOvers + (solved ? 1 : 0),
      over: { ...over, deliveries: [...over.deliveries, delivery], exactPositions, knownCounts, solved },
      status,
    },
    delivery,
  };
}
