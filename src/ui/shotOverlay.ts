import type { Delivery } from '../game/over';
import type { BowlingStyle } from '../game/bowling';
import { deliveryDurationDelta } from './deliveryMotion';
import { fieldingDurationDelta } from './fieldingPose';
import { runningDurationDelta, PARTNER_TIMELINE_MS } from './runningPose';
import { keeperDurationDelta } from './keeperPose';
import { shotVisual, boundarySignalCaption, isBowledVisual, SHOT_LINGER_MS, type ShotVisual } from './shotVisual';

// Keep presentation timings separate from game rules, so a future animation
// speed/disable setting can change them without affecting the innings.
export const SHOT_FADE_MS = 220;
export const SHOT_MOTION_SCALE = 1.35;


export type ShotPresentation = { caption: string; duration: number; emphasis: 'ordinary' | 'boundary' | 'appeal' | 'wicket' };

export function shotPresentation(delivery: Pick<Delivery,'outcome' | 'runs'>, out: boolean, visual:ShotVisual=shotVisual(delivery,out), style:BowlingStyle='medium'): ShotPresentation {
  const duration=SHOT_LINGER_MS[visual]+Math.round(deliveryDurationDelta(style)*SHOT_MOTION_SCALE)+Math.round(fieldingDurationDelta(visual)*SHOT_MOTION_SCALE)+Math.round(runningDurationDelta(visual)*SHOT_MOTION_SCALE)+Math.round(keeperDurationDelta(visual)*SHOT_MOTION_SCALE);
  if (out) return { caption: isBowledVisual(visual)?'':'HOWZAT?', duration, emphasis: 'wicket' };
  if (delivery.outcome === 'six' || delivery.outcome === 'four') {
    return { caption: '', duration, emphasis: 'boundary' };
  }
  if (delivery.outcome === 'appeal') return { caption: 'HOWZAT?', duration, emphasis: 'appeal' };
  return {
    caption: boundarySignalCaption(delivery,visual)!==undefined?'':delivery.runs === 0 ? 'DOT BALL' : `${delivery.runs} RUN${delivery.runs === 1 ? '' : 'S'}`,
    duration, emphasis: 'ordinary',
  };
}

export function partnerPresentation():ShotPresentation{
  return {caption:'ASK PARTNER',duration:PARTNER_TIMELINE_MS+120,emphasis:'ordinary'};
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
