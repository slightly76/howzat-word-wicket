import { describe, expect, it, vi, afterEach } from 'vitest';
import { boundarySignalCaption } from '../src/ui/shotVisual';
import { createShotOverlay, shotPresentation, SHOT_FADE_MS, SHOT_RESULT_HOLD_MS } from '../src/ui/shotOverlay';

afterEach(()=>vi.useRealTimers());
describe('shot overlay',()=>{
  it('distinguishes real boundaries from four ordinary runs and keeps important shots on screen longer',()=>{
    const ordinary=shotPresentation({outcome:'runs',runs:4},false);
    const boundary=shotPresentation({outcome:'four',runs:4},false);
    const appeal=shotPresentation({outcome:'appeal',runs:0},false);
    const out=shotPresentation({outcome:'appeal',runs:0},true);
    expect(ordinary).toMatchObject({caption:'',emphasis:'ordinary'});
    expect(boundary).toMatchObject({caption:'',emphasis:'boundary'});
    expect(boundarySignalCaption({outcome:'runs',runs:4},'ground-four')).toBe('4 RUNS');
    expect(boundarySignalCaption({outcome:'four',runs:4},'ground-four')).toBe('FOUR!');
    expect(appeal.caption).toBe('');
    expect(out.caption).toBe('');
    expect(boundary.duration).toBe(ordinary.duration);
    expect(boundary.duration).toBeGreaterThan(shotPresentation({outcome:'runs',runs:1},false).duration);
    expect(out.duration).toBeGreaterThan(appeal.duration);
  });
  it.each(['aerial-six','car-park-six'] as const)('keeps SIX hidden until the %s umpire signal',visual=>{
    const delivery={outcome:'six',runs:6} as const;
    expect(shotPresentation(delivery,false,visual).caption).toBe('');
    expect(boundarySignalCaption(delivery,visual)).toBe('SIX!');
    expect(boundarySignalCaption({outcome:'runs',runs:1},'single')).toBeUndefined();
    expect(shotPresentation({outcome:'runs',runs:1},false).caption).toBe('');
  });
  it('automatically returns to the scoreboard and runs the completion callback once',()=>{
    vi.useFakeTimers();
    const show=vi.fn(),hide=vi.fn(),done=vi.fn();
    const overlay=createShotOverlay(show,hide);
    const shot=shotPresentation({outcome:'runs',runs:1},false);
    overlay.show(shot,done);
    expect(show).toHaveBeenCalledWith(shot);
    vi.advanceTimersByTime(shot.duration-1);
    expect(hide).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(hide).toHaveBeenCalledTimes(1);
    expect(done).not.toHaveBeenCalled();
    vi.advanceTimersByTime(SHOT_FADE_MS-1);
    expect(done).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(done).toHaveBeenCalledTimes(1);
  });
  it('cancels on input and never lets an old timer hide a newer delivery',()=>{
    vi.useFakeTimers();
    const show=vi.fn(),hide=vi.fn(),done=vi.fn();
    const overlay=createShotOverlay(show,hide);
    const ordinary=shotPresentation({outcome:'dot',runs:0},false);
    const boundary=shotPresentation({outcome:'six',runs:6},false);
    overlay.show(ordinary,done);
    vi.advanceTimersByTime(400);
    overlay.show(boundary,done);
    expect(hide).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(ordinary.duration);
    expect(hide).toHaveBeenCalledTimes(1);
    overlay.cancel();
    expect(hide).toHaveBeenCalledTimes(2);
    vi.runAllTimers();
    expect(done).not.toHaveBeenCalled();
    expect(hide).toHaveBeenCalledTimes(2);
  });
  it('does not complete an old fade when a new shot appears',()=>{
    vi.useFakeTimers();
    const show=vi.fn(),hide=vi.fn(),oldDone=vi.fn(),newDone=vi.fn();
    const overlay=createShotOverlay(show,hide);
    const shot=shotPresentation({outcome:'runs',runs:1},false);
    overlay.show(shot,oldDone);
    vi.advanceTimersByTime(shot.duration);
    expect(hide).toHaveBeenCalledTimes(1);
    overlay.show(shot,newDone);
    vi.advanceTimersByTime(SHOT_FADE_MS);
    expect(oldDone).not.toHaveBeenCalled();
    expect(hide).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(shot.duration);
    expect(newDone).toHaveBeenCalledTimes(1);
  });
  it('holds a late result on screen rather than hiding it on a fixed timer',()=>{
    vi.useFakeTimers();
    const hide=vi.fn(),done=vi.fn();
    const overlay=createShotOverlay(()=>{},hide);
    const shot=shotPresentation({outcome:'four',runs:4},false);
    overlay.show(shot,done,true);
    vi.advanceTimersByTime(shot.duration+1000);
    expect(hide).not.toHaveBeenCalled();
    overlay.result();
    vi.advanceTimersByTime(SHOT_RESULT_HOLD_MS-1);
    expect(hide).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(hide).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(SHOT_FADE_MS);
    expect(done).toHaveBeenCalledTimes(1);
  });
  it('ignores a late result after cancellation',()=>{
    vi.useFakeTimers();
    const hide=vi.fn(),done=vi.fn();
    const overlay=createShotOverlay(()=>{},hide);
    overlay.show(shotPresentation({outcome:'dot',runs:0},false),done,true);
    overlay.cancel();overlay.result();vi.runAllTimers();
    expect(hide).toHaveBeenCalledTimes(1);
    expect(done).not.toHaveBeenCalled();
  });

});
