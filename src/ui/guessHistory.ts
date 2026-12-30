import type { Delivery, Innings, Over } from '../game/over';

export type GuessHistoryRow = {
  ball: number;
  wordNumber: number;
  delivery?: Delivery;
  kind: 'active' | 'completed' | 'solved' | 'empty';
  startsWord: boolean;
};

/** Each visible row is a real delivery, or the next ball's empty prompt.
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
  if (status === 'playing' && over.deliveries.length === over.wordStart) {
    rows.push({ ball: over.deliveries.length + 1, wordNumber, kind: 'empty', startsWord });
  }
  return rows;
}
