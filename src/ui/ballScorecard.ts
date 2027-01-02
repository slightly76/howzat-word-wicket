import { BALLS_PER_OVER } from '../game/words';
import type { Delivery, Innings } from '../game/over';

export type BallKind = 'next' | 'pending' | 'unbowled' | 'dot' | 'appeal' | 'wicket' | 'runs' | 'boundary';
export type BallPlate = { ball: number; symbol: string; kind: BallKind; description: string };

/** A ball is a submitted guess, never a letter position. Six plates remain
 * visible across multiple words, including if dismissed before ball six.
 */
export function ballScorecard(
  deliveries: readonly (Pick<Delivery, 'runs' | 'outcome'> & Partial<Pick<Delivery,'appealDelta'|'spinPressure'>>)[],
  status: Innings['status'],
): BallPlate[] {
  return Array.from({ length: BALLS_PER_OVER }, (_, index) => {
    const ball = index + 1;
    const delivery = deliveries[index];
    if (!delivery) {
      if (status !== 'playing' && status !== 'between-words') return { ball, symbol: '–', kind: 'unbowled', description: 'Not bowled' };
      return index === deliveries.length
        ? { ball, symbol: '–', kind: 'next', description: 'Next ball' }
        : { ball, symbol: '–', kind: 'pending', description: 'Yet to be bowled' };
    }
    if (delivery.outcome === 'appeal') {
      return status === 'out' && index === deliveries.length - 1
        ? { ball, symbol: 'W', kind: 'wicket', description: 'Wicket — innings over' }
        : { ball, symbol: delivery.appealDelta===2?'!!':'!', kind: 'appeal', description: delivery.spinPressure ? 'Spin pressure — one HOWZAT letter added' : `Appeal — ${delivery.appealDelta===2?'two HOWZAT letters':'one HOWZAT letter'} added` };
    }
    if (delivery.outcome === 'dot') return { ball, symbol: '•', kind: 'dot', description: 'Dot ball — no runs, no appeal' };
    const boundary = delivery.outcome === 'four' || delivery.outcome === 'six';
    return {
      ball, symbol: String(delivery.runs), kind: boundary ? 'boundary' : 'runs',
      description: `${delivery.runs} run${delivery.runs === 1 ? '' : 's'}${boundary ? ' — word solved' : ''}`,
    };
  });
}

export function overRuns(deliveries: readonly Pick<Delivery, 'runs'>[]): number {
  return deliveries.reduce((total, delivery) => total + delivery.runs, 0);
}

/** Show each delivery as a cricket ball. Empty rings carry no text, and a
 * divider marks where a new word starts within the over. */
export function renderBallScorecard(field: HTMLElement, balls: readonly BallPlate[], wordStarts: readonly boolean[] = []) {
  field.replaceChildren(...balls.map((ball, index) => {
    const slot = document.createElement('div');
    slot.className = 'ball-slot' + (wordStarts[index] ? ' ball-word-start' : '');
    slot.setAttribute('role', 'listitem');
    slot.setAttribute('aria-label', `Ball ${ball.ball}: ${ball.description}`);
    slot.title = ball.description;
    if (ball.kind === 'next') slot.setAttribute('aria-current', 'step');
    const face = document.createElement('strong');
    face.className = `ball ball-${ball.kind}`;
    // A dot is drawn in CSS so it sits exactly in the middle of the ball.
    face.textContent = ['next', 'pending', 'unbowled', 'dot'].includes(ball.kind) ? '' : ball.symbol;
    face.setAttribute('aria-hidden','true');
    slot.append(face);
    return slot;
  }));
}
