import type { Delivery, Innings, Over } from '../game/over';
import { BALLS_PER_OVER } from '../game/words';

export type GuessHistoryRow = {
  ball: number;
  wordNumber?: number;
  delivery?: Delivery;
  kind: 'active' | 'completed' | 'solved' | 'empty' | 'pending' | 'unbowled';
  startsWord: boolean;
};

/** Reserve one row for each ball, including the next prompt and unused balls.
 * Previous words stay on the scorecard without becoming current-word clues.
 * Derive solved rows only from submitted marks, never from a hidden answer.
 */
export function guessHistoryRows(over: Over, status: Innings['status']): GuessHistoryRow[] {
  let wordNumber = 1;
  let startsWord = false;
  const rows: GuessHistoryRow[] = over.deliveries.map((delivery, index) => {
    const solved = delivery.marks.every(mark => mark === 'exact');
    const kind = solved ? 'solved' : index < over.wordStart || over.solved ? 'completed' : 'active';
    const row: GuessHistoryRow = { ball: index + 1, wordNumber, delivery, kind, startsWord };
    startsWord = solved;
    if (solved) wordNumber++;
    return row;
  });
  while (rows.length < BALLS_PER_OVER) {
    const next = (status === 'playing' || status === 'between-words') && rows.length === over.deliveries.length;
    rows.push(next
      ? { ball: rows.length + 1, wordNumber, kind: 'empty', startsWord }
      : { ball: rows.length + 1, kind: status === 'playing' || status === 'between-words' ? 'pending' : 'unbowled', startsWord: false });
  }
  return rows;
}
