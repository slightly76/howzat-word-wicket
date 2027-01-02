import { LOGO_WICKET } from '../pitch/title';

/** The wordmark, lettered like the calls in a match. The exclamation mark is a
 * wicket: three stumps losing their bails, with the ball for its dot. */
export function logoMarkup():string{
  const tiles=(word:string,mark:string)=>`<span class="logo-tiles">${[...word].map(letter=>`<i class="${mark}">${letter}</i>`).join('')}</span>`;
  return `<div class="logo" role="img" aria-label="Howzat! Word Wicket">
    <span class="logo-main" aria-hidden="true">HOWZAT<canvas id="logo-wicket" width="${LOGO_WICKET.width}" height="${LOGO_WICKET.height}"></canvas></span>
    <span class="logo-sub" aria-hidden="true">${tiles('WORD','exact')}${tiles('WICKET','present')}</span>
  </div>`;
}
