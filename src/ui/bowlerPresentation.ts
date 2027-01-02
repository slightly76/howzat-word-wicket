import { BOWLER_RULES, type BowlingStyle } from '../game/bowling';

export const BOWLER_INTRO_MS = 3600;

/** Smooth, high-contrast interface symbols. The cutaway portraits remain pixel art. */
export function bowlerIcon(style:BowlingStyle):string{
  const colour=BOWLER_RULES[style].colour;
  const trail={
    medium:'',
    fast:'<path d="M10 23H47 M2 40H42 M15 57H47"/>',
    swing:'<path d="M9 28 Q36 1 81 15 L69 3 M81 15 L64 19 M91 52 Q64 79 19 65 L31 77 M19 65 L36 61"/>',
    spin:'<path d="M26 64 A34 34 0 1 1 74 64 M74 49 L74 64 L89 64"/>',
  }[style];
  const x=style==='fast'?68:50;
  return `<svg viewBox="0 0 100 80" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
    <g stroke="${colour}" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round">${trail}</g>
    <g transform="translate(${x} 40) rotate(-32)">
      <circle r="21" fill="${colour}"/>
      <g stroke="#203d32" stroke-width="2.8" fill="none" stroke-linecap="round">
        <path d="M-6 -20 Q10 0 -6 20 M0 -21 Q16 0 0 21"/>
        <path d="M-3 -15 L4 -17 M1 -8 L8 -10 M3 0 H10 M1 8 L8 10 M-3 15 L4 17"/>
      </g>
      <path d="M-15 -7 Q-13 -13 -8 -15" stroke="#fff" opacity=".65" stroke-width="3" stroke-linecap="round" fill="none"/>
    </g>
  </svg>`;
}
