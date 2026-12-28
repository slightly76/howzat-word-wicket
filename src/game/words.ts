import solutionList from '../data/solutions.json';
import acceptedList from '../data/accepted-guesses.json';
export const WORD_LENGTH = 6;
export const BALLS_PER_OVER = 6;
export const solutions: readonly string[] = solutionList;
export const acceptedGuesses: ReadonlySet<string> = new Set(acceptedList);
export const normalise = (word: string) => word.trim().toUpperCase();
export type Mark = 'exact' | 'present' | 'absent';

/** Consume exact matches first, then remaining letters, so repeats cannot over-score. */
export function evaluateGuess(guess: string, answer: string): Mark[] {
  const g = normalise(guess), a = normalise(answer);
  if (!/^[A-Z]{6}$/.test(g) || !/^[A-Z]{6}$/.test(a)) throw new Error('Expected two six-letter words');
  const marks: Mark[] = Array(WORD_LENGTH).fill('absent');
  const remaining = new Map<string, number>();
  for (let i = 0; i < WORD_LENGTH; i++) {
    if (g[i] === a[i]) marks[i] = 'exact';
    else remaining.set(a[i], (remaining.get(a[i]) ?? 0) + 1);
  }
  for (let i = 0; i < WORD_LENGTH; i++) {
    if (marks[i] === 'exact') continue;
    const count = remaining.get(g[i]) ?? 0;
    if (count > 0) {
      marks[i] = 'present';
      remaining.set(g[i], count - 1);
    }
  }
  return marks;
}
