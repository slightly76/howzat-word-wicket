import type { Delivery } from '../game/over';

// Keep presentation timings separate from game rules, so a future animation
// speed/disable setting can change them without affecting the innings.
export const SHOT_FADE_MS = 220;
export const SHOT_RESULT_HOLD_MS = 700;

export type ShotPresentation = { caption: string; duration: number; /** Least time to show the result. */ hold?: number; emphasis: 'ordinary' | 'boundary' | 'appeal' | 'wicket' };

export function shotEmphasis(delivery:Pick<Delivery,'outcome'>,out:boolean):ShotPresentation['emphasis']{
  return out?'wicket':delivery.outcome==='six'||delivery.outcome==='four'?'boundary':delivery.outcome==='appeal'?'appeal':'ordinary';
}

/** Visual only: superseded timers must not hide a newer shot, nor delay input. */
export function createShotOverlay(show: (shot: ShotPresentation) => void, hide: () => void) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let phase: 'idle' | 'visible' | 'fading' = 'idle';
  let awaitingResult=false, earliestHide=0, hold=SHOT_RESULT_HOLD_MS;
  let finished: (()=>void)|undefined;
  function cancel() {
    if (timer !== undefined) clearTimeout(timer);
    timer = undefined;
    if (phase === 'visible') hide();
    phase = 'idle';
    awaitingResult=false;
    finished=undefined;
  }
  function scheduleHide(delay:number){
    timer=setTimeout(()=>{
      phase='fading';
      hide();
      timer=setTimeout(()=>{
        phase='idle';
        timer=undefined;
        const done=finished;
        finished=undefined;
        done?.();
      },SHOT_FADE_MS);
    },delay);
  }
  return {
    cancel,
    finish(){
      const done=finished;
      cancel();
      done?.();
    },
    show(shot: ShotPresentation, done?: () => void, waitForResult=false) {
      cancel();
      phase='visible';
      finished=done;
      earliestHide=Date.now()+shot.duration;
      awaitingResult=waitForResult;
      hold=shot.hold??SHOT_RESULT_HOLD_MS;
      show(shot);
      if(!waitForResult)scheduleHide(shot.duration);
    },
    // An actual scene event, not a guessed timer. Even if rendering stalls,
    // the completed result gets its own readable hold before the wipe.
    result(){
      if(phase!=='visible'||!awaitingResult)return;
      awaitingResult=false;
      scheduleHide(Math.max(hold,earliestHide-Date.now()));
    },
  };
}
