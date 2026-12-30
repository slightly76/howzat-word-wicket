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

export function renderBallScorecard(field: HTMLElement, balls: readonly BallPlate[]) {
  field.replaceChildren(...balls.map(ball => {
    const plate = document.createElement('div');
    plate.className = `ball-plate ball-${ball.kind}`;
    plate.setAttribute('role', 'listitem');
    plate.setAttribute('aria-label', `Ball ${ball.ball}: ${ball.description}`);
    plate.title = ball.description;
    if (ball.kind === 'next') plate.setAttribute('aria-current', 'step');
    const number = document.createElement('span');
    number.className = 'ball-index';
    number.textContent = String(ball.ball);
    number.setAttribute('aria-hidden','true');
    const symbol = document.createElement('strong');
    symbol.className = 'ball-symbol';
    symbol.textContent = ball.symbol;
    symbol.setAttribute('aria-hidden','true');
    plate.append(number, symbol);
    return plate;
  }));
}
