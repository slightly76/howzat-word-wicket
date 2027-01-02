import { describe, expect, it, vi, afterEach } from 'vitest';
import { createShotOverlay, shotEmphasis, SHOT_FADE_MS, SHOT_RESULT_HOLD_MS } from '../src/ui/shotOverlay';

afterEach(()=>vi.useRealTimers());
const shown=(duration:number)=>({caption:'',duration,emphasis:'ordinary'} as const);
describe('shot overlay',()=>{
  it('distinguishes real boundaries from four ordinary runs, and wickets from appeals',()=>{
    expect(shotEmphasis({outcome:'runs'},false)).toBe('ordinary');
    expect(shotEmphasis({outcome:'four'},false)).toBe('boundary');
    expect(shotEmphasis({outcome:'six'},false)).toBe('boundary');
    expect(shotEmphasis({outcome:'appeal'},false)).toBe('appeal');
    expect(shotEmphasis({outcome:'appeal'},true)).toBe('wicket');
  });
  it('automatically returns to the scoreboard and runs the completion callback once',()=>{
    vi.useFakeTimers();
    const show=vi.fn(),hide=vi.fn(),done=vi.fn();
    const overlay=createShotOverlay(show,hide);
    const shot=shown(2400);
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
    const ordinary=shown(2400);
    const boundary=shown(3600);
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
    const shot=shown(2400);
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
    const shot=shown(3600);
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
    overlay.show(shown(2400),done,true);
    overlay.cancel();overlay.result();vi.runAllTimers();
    expect(hide).toHaveBeenCalledTimes(1);
    expect(done).not.toHaveBeenCalled();
  });

});
