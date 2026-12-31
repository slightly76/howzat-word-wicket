import { describe, expect, it, vi } from 'vitest';
import { changedDigits, isDismissalWarning, setAppealPlates } from '../src/ui/scoreboard';
import { bowl, nextWord, currentWordDeliveries, startInnings } from '../src/game/over';

describe('mechanical score plates', () => {
  it('warns only when exactly one appeal remains before dismissal', () => {
    expect(Array.from({length:7},(_,i)=>isDismissalWarning(i,6))).toEqual([false,false,false,false,false,true,false]);
  });
  it('changes only the affected digits', () => {
    expect(changedDigits('042','046')).toEqual([false,false,true]);
    expect(changedDigits('099','100')).toEqual([true,true,true]);
    expect(changedDigits('046','046')).toEqual([false,false,false]);
  });
  it('right-aligns the old numerical display if a new digit is required', () => {
    expect(changedDigits('999','1000')).toEqual([true,true,true,true]);
    expect(changedDigits('1000','000')).toEqual([false,false,false]);
    expect(changedDigits('–','4')).toEqual([true]);
  });
});
describe('newly correct position outlines', () => {
  it('outlines new exact positions, not misplaced or previously known positions', () => {
    let match = startInnings('WICKET');
    const misplaced = bowl(match,'TOWERS');
    expect(misplaced.delivery?.newExactPositions).toEqual([false,false,false,false,false,false]);
    const correct = bowl(misplaced.innings,'WINTER');
    expect(correct.delivery?.newExactPositions).toEqual([true,true,false,false,true,false]);
    const repeat = bowl(correct.innings,'WINTER');
    expect(repeat.delivery?.newExactPositions).toEqual([false,false,false,false,false,false]);
    expect(repeat.innings.over.deliveries[1].newExactPositions).toEqual([true,true,false,false,true,false]);
    expect(repeat.innings.score).toBe(3);
  });
  it('outlines all five new positions even when incremental runs are capped at four', () => {
    const d = bowl(startInnings('WICKET'),'TICKET');
    expect(d.delivery?.newExactPositions).toEqual([false,true,true,true,true,true]);
    expect(d.delivery?.runs).toBe(4);
    const solved = bowl(d.innings,'WICKET');
    expect(solved.delivery?.newExactPositions).toEqual([true,false,false,false,false,false]);
    expect(solved.delivery?.runs).toBe(6);
    expect(currentWordDeliveries(nextWord(solved.innings,'LETTER').over)).toHaveLength(0);
  });
});

describe('appeal plate rendering', () => {
  // A small DOM stand-in exercises the rendering contract without requiring
  // an installed browser or adding a DOM dependency to the test suite.
  class Plate {
    dataset: Record<string, string> = {};
    className = '';
    textContent = '';
    children: Plate[] = [];
    parent?: Plate;
    attributes: Record<string, string> = {};
    animations: Keyframe[][] = [];
    classList = { toggle: (name: string, force: boolean) => {
      this.className = force ? name : '';
      return force;
    } };
    setAttribute(name: string, value: string) { this.attributes[name] = value; }
    replaceChildren(...children: Plate[]) {
      this.children = children;
      children.forEach(child => child.parent = this);
    }
    replaceWith(replacement: Plate) {
      const parent = this.parent!;
      parent.children[parent.children.indexOf(this)] = replacement;
      replacement.parent = parent;
    }
    animate(frames: Keyframe[]) { this.animations.push(frames); }
  }

  it('replaces only changed letters with static text during reveals and recovery', () => {
    vi.stubGlobal('document', { createElement: () => new Plate() });
    vi.stubGlobal('window', { matchMedia: () => ({ matches: false }) });
    try {
      const field = new Plate();
      const render = (count: number, penalty = 1) =>
        setAppealPlates(field as unknown as HTMLElement, 'HOWZAT', count, penalty);
      render(0);
      const initial = [...field.children];
      render(1);
      expect(field.children[0]).not.toBe(initial[0]);
      expect(field.children[0].className).toBe('revealed');
      expect(field.children[0].textContent).toBe('H');
      expect(field.children[0].children).toHaveLength(0);
      expect(field.children[0].animations[0]).toEqual([{borderColor:'#ffe5a8'},{borderColor:'#dc9169'}]);
      const h = field.children[0];
      render(2);
      expect(field.children[0]).toBe(h);
      expect(field.children.slice(0,2).map(p=>p.className)).toEqual(['revealed','revealed']);
      const both = [...field.children];
      render(2);
      expect(field.children).toEqual(both);
      render(1);
      expect(field.children[0]).toBe(h);
      expect(field.children[1]).not.toBe(both[1]);
      expect(field.children[1].className).toBe('waiting');
      expect(field.children.map(p=>p.textContent).join('')).toBe('HOWZAT');
      render(4,2);
      expect(field.className).toBe('appeal-danger');
      expect(field.attributes['aria-label']).toContain('4 of 6 letters revealed');
      render(4,1);
      expect(field.className).toBe('');
      render(0);
      expect(field.children.every(p=>p.className==='waiting' && p.children.length===0)).toBe(true);
    } finally { vi.unstubAllGlobals(); }
  });

  it('keeps reveals static with reduced motion', () => {
    vi.stubGlobal('document', { createElement: () => new Plate() });
    vi.stubGlobal('window', { matchMedia: () => ({ matches: true }) });
    try {
      const field = new Plate();
      setAppealPlates(field as unknown as HTMLElement, 'HOWZAT', 0);
      setAppealPlates(field as unknown as HTMLElement, 'HOWZAT', 2);
      expect(field.children[0].className).toBe('revealed');
      expect(field.children.every(p=>p.animations.length===0)).toBe(true);
    } finally { vi.unstubAllGlobals(); }
  });
});
