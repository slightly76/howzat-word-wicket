import { acceptedGuesses, BALLS_PER_OVER, evaluateGuess, normalise, type Mark } from './words';
export type Delivery = { word: string; marks: Mark[] };
export type Status = 'playing' | 'won' | 'lost';
export type Over = { answer: string; deliveries: Delivery[]; status: Status };
export function startOver(answer: string): Over {
  const word = normalise(answer);
  if (!acceptedGuesses.has(word)) throw new Error('Answer is not in the dictionary');
  return { answer: word, deliveries: [], status: 'playing' };
}
export function bowl(over: Over, input: string): { over: Over; error?: string } {
  const word = normalise(input);
  if (over.status !== 'playing') return { over, error: 'This over is complete.' };
  if (!/^[A-Z]{6}$/.test(word)) return { over, error: 'Use six letters.' };
  if (!acceptedGuesses.has(word)) return { over, error: 'Not in the practice dictionary.' };
  if (over.deliveries.some(d => d.word === word)) return { over, error: 'Already played that word.' };
  const deliveries = [...over.deliveries, { word, marks: evaluateGuess(word, over.answer) }];
  const status = word === over.answer ? 'won' : deliveries.length === BALLS_PER_OVER ? 'lost' : 'playing';
  return { over: { ...over, deliveries, status } };
}
