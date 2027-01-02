import solutionList from '../data/solutions.json';
import acceptedList from '../data/accepted-guesses.json';
import cricketList from '../data/cricket-words.json';
export const WORD_LENGTHS = [4, 5, 6] as const;
export type WordLength = typeof WORD_LENGTHS[number];
export const isWordLength = (length: number): length is WordLength => WORD_LENGTHS.some(value => value === length);
export const bowlingLengthLabel = (length: WordLength) => ({4:'Short',5:'Good length',6:'Full'})[length];
export const BALLS_PER_OVER = 6;
export const pickBowlingLength = (random = Math.random): WordLength =>
  WORD_LENGTHS[Math.floor(random() * WORD_LENGTHS.length)];
export const solutions: readonly string[] = solutionList;
export const acceptedGuesses: ReadonlySet<string> = new Set(acceptedList);
const pools = WORD_LENGTHS.map(length => solutions.filter(word => word.length === length));

/** Choose a length before choosing a word, so pool size does not bias bowling length. */
export function pickSolution(played: Set<string>, random = Math.random, previous?: string): string {
  let available = pools.map(pool => pool.filter(word => !played.has(word))).filter(pool => pool.length > 0);
  if (!available.length) {
    played.clear();
    available = pools.map(pool => pool.filter(word => word !== previous)).filter(pool => pool.length > 0);
  }
  const pool = available[Math.floor(random() * available.length)];
  const word = pool[Math.floor(random() * pool.length)];
  played.add(word);
  return word;
}
/** A replacement word cannot change the bowler's length. If the pool is
 * exhausted, recycle only words of this length and avoid an immediate repeat. */
export function pickSolutionOfLength(length: WordLength, played: Set<string>, random = Math.random, previous?: string): string {
  const pool = pools[WORD_LENGTHS.indexOf(length)];
  let available = pool.filter(word => !played.has(word) && word !== previous);
  if (!available.length) {
    for (const word of pool) played.delete(word);
    available = pool.filter(word => word !== previous);
  }
  const word = available[Math.floor(random() * available.length)];
  played.add(word);
  return word;
}
/** Cricket terms from the solution pool, drawn more often than their numbers
 * alone would allow. */
export const cricketWords: readonly string[] = cricketList;
export const CRICKET_WORD_CHANCE = 1 / 8;
/** Pick an answer, favouring the theme about one time in eight while unused
 * cricket words of that length remain. */
export function pickAnswer(length: WordLength, played: Set<string>, random = Math.random, previous?: string): string {
  if (random() < CRICKET_WORD_CHANCE) {
    const themed = cricketWords.filter(word => word.length === length && !played.has(word) && word !== previous);
    if (themed.length) {
      const word = themed[Math.floor(random() * themed.length)];
      played.add(word);
      return word;
    }
  }
  return pickSolutionOfLength(length, played, random, previous);
}
export const normalise = (word: string) => word.trim().toUpperCase();
export type Mark = 'exact' | 'present' | 'absent';

/** Consume exact matches first, then remaining letters, so repeats cannot over-score. */
export function evaluateGuess(guess: string, answer: string): Mark[] {
  const g = normalise(guess), a = normalise(answer);
  if (!/^[A-Z]{4,6}$/.test(g) || !/^[A-Z]{4,6}$/.test(a) || g.length !== a.length) throw new Error('Expected two words of the same length (4–6 letters)');
  const marks: Mark[] = Array(a.length).fill('absent');
  const remaining = new Map<string, number>();
  for (let i = 0; i < a.length; i++) {
    if (g[i] === a[i]) marks[i] = 'exact';
    else remaining.set(a[i], (remaining.get(a[i]) ?? 0) + 1);
  }
  for (let i = 0; i < a.length; i++) {
    if (marks[i] === 'exact') continue;
    const count = remaining.get(g[i]) ?? 0;
    if (count > 0) {
      marks[i] = 'present';
      remaining.set(g[i], count - 1);
    }
  }
  return marks;
}

/** Only rule out an entire letter when no submitted occurrence matched.
 * An excess duplicate can be marked absent even though another copy is present.
 */
export function ruledOutLetters(guesses: readonly { word: string; marks: readonly Mark[] }[]): ReadonlySet<string> {
  const missed = new Set<string>();
  const matched = new Set<string>();
  for (const { word, marks } of guesses) {
    for (let i = 0; i < marks.length; i++) {
      (marks[i] === 'absent' ? missed : matched).add(word[i]);
    }
  }
  for (const letter of matched) missed.delete(letter);
  return missed;
}

/** The best clue so far for each guessed letter, for colouring the keyboard.
 * One matched copy outranks any absent duplicate of the same letter. */
export function letterMarks(guesses: readonly { word: string; marks: readonly Mark[] }[]): ReadonlyMap<string, Mark> {
  const rank: Record<Mark, number> = { absent: 0, present: 1, exact: 2 };
  const best = new Map<string, Mark>();
  for (const { word, marks } of guesses) {
    marks.forEach((mark, i) => {
      const previous = best.get(word[i]);
      if (previous === undefined || rank[mark] > rank[previous]) best.set(word[i], mark);
    });
  }
  return best;
}
