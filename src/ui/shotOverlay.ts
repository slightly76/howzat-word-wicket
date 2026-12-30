import type { Delivery } from '../game/over';

export type ShotPresentation = { caption: string; duration: number; emphasis: 'ordinary' | 'boundary' | 'appeal' | 'wicket' };

export function shotPresentation(delivery: Pick<Delivery,'outcome' | 'runs'>, out: boolean): ShotPresentation {
  if (out) return { caption: 'WICKET!', duration: 1550, emphasis: 'wicket' };
  if (delivery.outcome === 'six' || delivery.outcome === 'four') {
    return { caption: delivery.outcome === 'six' ? 'SIX!' : 'FOUR!', duration: 1350, emphasis: 'boundary' };
  }
  if (delivery.outcome === 'appeal') return { caption: 'HOWZAT!', duration: 1100, emphasis: 'appeal' };
  return {
    caption: delivery.runs === 0 ? 'DOT BALL' : `${delivery.runs} RUN${delivery.runs === 1 ? '' : 'S'}`,
    duration: 850, emphasis: 'ordinary',
  };
}

/** Visual only: superseded timers must not hide a newer shot, nor delay input. */
export function createShotOverlay(show: (shot: ShotPresentation) => void, hide: () => void) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  function cancel() {
    if (timer !== undefined) {
      clearTimeout(timer);
      timer = undefined;
      hide();
    }
  }
  return {
    cancel,
    show(shot: ShotPresentation, finished?: () => void) {
      cancel();
      show(shot);
      timer = setTimeout(() => {
        timer = undefined;
        hide();
        finished?.();
      }, shot.duration);
    },
  };
}
