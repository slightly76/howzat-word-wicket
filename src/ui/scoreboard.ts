import { animationsAllowed, animationMultiplier, type AnimationSpeed } from '../game/settings';
let speed:AnimationSpeed='normal';
export function setScoreboardAnimationSpeed(value:AnimationSpeed){speed=value;}
/** Align the old digits on the right so only changed score plates flip.
 * A number growing from 999 to 1000 gets a new leading plate.
 */
export function changedDigits(previous: string, current: string): boolean[] {
  return Array.from(current, (digit, i) => {
    const previousIndex = previous.length - current.length + i;
    return previous[previousIndex] !== digit;
  });
}

function motionAllowed(): boolean {
  return animationsAllowed(speed);
}

function flip(plate: HTMLElement, previous: string) {
  if (!motionAllowed() || typeof plate.animate !== 'function') return;
  // The outgoing face is a temporary overlay; the new value stays in the
  // document immediately so animations cannot affect the game state.
  plate.querySelector('.plate-previous')?.remove();
  plate.querySelector('.plate-face')?.getAnimations?.().forEach(animation => animation.cancel());
  let face = plate.querySelector<HTMLElement>('.plate-face');
  if (!face) {
    face = document.createElement('span');
    face.className = 'plate-face';
    face.textContent = plate.textContent;
    plate.replaceChildren(face);
  }
  const old = document.createElement('span');
  old.className = 'plate-previous';
  old.dataset.value = previous;
  old.setAttribute('aria-hidden','true');
  plate.append(old);
  const outgoing = old.animate([
    { transform: 'perspective(180px) rotateX(0deg)', opacity: 1 },
    { transform: 'perspective(180px) rotateX(85deg)', opacity: 0 },
  ], { duration: 150*animationMultiplier(speed), easing: 'ease-in', fill: 'both' });
  outgoing.finished.then(() => old.remove(), () => old.remove());
  face.animate([
    { transform: 'perspective(180px) rotateX(-80deg)', opacity: 0 },
    { transform: 'perspective(180px) rotateX(0deg)', opacity: 1 },
  ], { duration: 220*animationMultiplier(speed), delay: 135*animationMultiplier(speed), easing: 'ease-out', fill: 'backwards' });
}

/** Re-render a number only on change. Initial values are static. */
export function setPlateValue(field: HTMLElement, value: string, label = value) {
  const previous = field.dataset.value;
  if (previous === value) return;
  field.dataset.value = value;
  field.setAttribute('role', 'group');
  field.setAttribute('aria-label', label);
  const changed = changedDigits(previous ?? '', value);
  const digits = Array.from(value, (digit, i) => {
    const plate = document.createElement('span');
    // The point in 3.2 overs is painted on the board, not hung on a plate.
    plate.className = digit === '.' ? 'score-point' : digit === '–' ? 'score-digit score-none' : 'score-digit';
    plate.textContent = digit;
    plate.setAttribute('aria-hidden', 'true');
    if (previous !== undefined && changed[i]) {
      const prior = previous[previous.length - value.length + i] ?? '';
      flip(plate, prior);
    }
    return plate;
  });
  field.replaceChildren(...digits);
}

/** The next appeal will dismiss the batter, not just reveal another letter. */
export const isDismissalWarning = (count: number, total: number, penalty=1) => total > 0 && count < total && count >= total - penalty;

/** Only changed appeal plates get replaced. Keep their authoritative letter
 * and colour on a single, static DOM node: persistent 3D flip layers could
 * leave stale grey lettering on red plates on mobile browsers.
 */
export function setAppealPlates(field: HTMLElement, letters: string, count: number, penalty=1) {
  const previous = field.dataset.count === undefined ? undefined : Number(field.dataset.count);
  const danger = isDismissalWarning(count, letters.length,penalty);
  field.classList.toggle('appeal-danger', danger);
  field.setAttribute('aria-label', `${letters}: ${count} of ${letters.length} letters revealed${danger ? '. One more appeal ends the innings.' : ''}`);
  if (previous === count) return;
  field.dataset.count = String(count);
  const makePlate = (letter: string, revealed: boolean) => {
    const plate = document.createElement('span');
    plate.textContent = letter;
    plate.className = revealed ? 'revealed' : 'waiting';
    plate.setAttribute('aria-hidden', 'true');
    return plate;
  };
  if (previous === undefined) {
    field.replaceChildren(...Array.from(letters, (letter, i) => makePlate(letter, i < count)));
    return;
  }
  Array.from(field.children).forEach((element, i) => {
    const revealed = i < count;
    if ((i < previous) === revealed) return;
    const plate = makePlate(letters[i], revealed);
    element.replaceWith(plate);
    // A brief border flash gives feedback without animating the glyph or
    // sharing transform state with the existing dismissal-warning jiggle.
    if (motionAllowed() && typeof plate.animate === 'function') {
      plate.animate([
        { borderColor: '#ffe5a8' },
        { borderColor: revealed ? '#dc9169' : '#514b3c' },
      ], { duration: 240*animationMultiplier(speed), easing: 'ease-out' });
    }
  });
}

export function clearRunFlight() {
  document.querySelectorAll('.run-flight').forEach(node => node.remove());
}

/** Draw the eye to the ball just bowled once its shot animation has ended. */
export function popBall(ball: Element | null | undefined) {
  if (!ball || !motionAllowed() || typeof ball.animate !== 'function') return;
  ball.animate([
    { transform: 'scale(1)' }, { transform: 'scale(1.28)', offset: .4 }, { transform: 'scale(1)' },
  ], { duration: 320*animationMultiplier(speed), easing: 'ease-out' });
}

/** Visual-only run counter: no timers or promises feed back into gameplay. */
export function flyRuns(from: HTMLElement, to: HTMLElement, runs: number, boundary: boolean) {
  clearRunFlight();
  if (runs <= 0 || !motionAllowed() || typeof from.animate !== 'function') return;
  const start = from.getBoundingClientRect(), end = to.getBoundingClientRect();
  const x = start.left + start.width / 2, y = start.top + start.height / 2;
  const endX = end.left + end.width / 2, endY = end.top + end.height / 2;
  const visible = (rect: DOMRect) => rect.top >= 0 && rect.bottom <= window.innerHeight &&
    rect.left >= 0 && rect.right <= window.innerWidth;
  if (!visible(start) || !visible(end)) return;
  const badge = document.createElement('span');
  badge.className = 'run-flight' + (boundary ? ' boundary' : '');
  badge.textContent = '+' + runs;
  badge.setAttribute('aria-hidden', 'true');
  badge.style.left = x + 'px';
  badge.style.top = y + 'px';
  document.body.append(badge);
  const dx = endX - x, dy = endY - y;
  const animation = badge.animate([
    { transform: 'translate(-50%, -50%) scale(.8)', opacity: 0, offset: 0 },
    { transform: 'translate(-50%, -50%) scale(1.12)', opacity: 1, offset: .15 },
    { transform: `translate(-50%, -50%) translate(${dx * .8}px, ${dy * .8}px) scale(1)`, opacity: 1, offset: .75 },
    { transform: `translate(-50%, -50%) translate(${dx}px, ${dy}px) scale(.65)`, opacity: 0, offset: 1 },
  ], { duration: (boundary ? 660 : 480)*animationMultiplier(speed), easing: 'cubic-bezier(.2,.65,.3,1)' });
  animation.finished.then(() => badge.remove(), () => badge.remove());
}
