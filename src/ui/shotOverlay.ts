import type { Delivery } from '../game/over';

// Keep presentation timings separate from game rules, so a future animation
// speed/disable setting can change them without affecting the innings.
export const SHOT_FADE_MS = 220;
export const SHOT_MOTION_SCALE = 1.35;
const SHOT_DURATIONS = {ordinary:1800, appeal:2200, boundary:2600, wicket:3100} as const;

export type ShotPresentation = { caption: string; duration: number; emphasis: 'ordinary' | 'boundary' | 'appeal' | 'wicket' };

export function shotPresentation(delivery: Pick<Delivery,'outcome' | 'runs'>, out: boolean): ShotPresentation {
  if (out) return { caption: 'WICKET!', duration: SHOT_DURATIONS.wicket, emphasis: 'wicket' };
  if (delivery.outcome === 'six' || delivery.outcome === 'four') {
    return { caption: delivery.outcome === 'six' ? 'SIX!' : 'FOUR!', duration: SHOT_DURATIONS.boundary, emphasis: 'boundary' };
  }
  if (delivery.outcome === 'appeal') return { caption: 'HOWZAT!', duration: SHOT_DURATIONS.appeal, emphasis: 'appeal' };
  return {
    caption: delivery.runs === 0 ? 'DOT BALL' : `${delivery.runs} RUN${delivery.runs === 1 ? '' : 'S'}`,
    duration: SHOT_DURATIONS.ordinary, emphasis: 'ordinary',
  };
}

/** Visual only: superseded timers must not hide a newer shot, nor delay input. */
export function createShotOverlay(show: (shot: ShotPresentation) => void, hide: () => void) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let phase: 'idle' | 'visible' | 'fading' = 'idle';
  function cancel() {
    if (timer !== undefined) clearTimeout(timer);
    timer = undefined;
    if (phase === 'visible') hide();
    phase = 'idle';
  }
  return {
    cancel,
    show(shot: ShotPresentation, finished?: () => void) {
      cancel();
      phase = 'visible';
      show(shot);
      timer = setTimeout(() => {
        phase = 'fading';
        hide();
        // Wait for the scoreboard to be fully back before flying runs to it.
        timer = setTimeout(() => {
          phase = 'idle';
          timer = undefined;
          finished?.();
        }, SHOT_FADE_MS);
      }, shot.duration);
    },
  };
}
