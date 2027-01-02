/** Chrome's offer to install, which it makes only when it is ready. */
type InstallOffer=Event&{prompt():Promise<unknown>};
type HomeScreen={button:HTMLButtonElement;hint:HTMLElement};

/** iPhones and iPads have no such offer: the player has to use the Share menu.
 * An iPad calls itself a Mac, but no Mac has a touch screen. */
export function needsShareMenu({userAgent,maxTouchPoints=0}:{userAgent:string;maxTouchPoints?:number}):boolean{
  return /iPhone|iPad|iPod/.test(userAgent)||(/Macintosh/.test(userAgent)&&maxTouchPoints>1);
}
const installed=()=>window.matchMedia?.('(display-mode: standalone)').matches===true||(navigator as Navigator&{standalone?:boolean}).standalone===true;

/** Keep a copy for when there is no signal. Any failure leaves an ordinary website. */
export function saveForOffline(){
  const native=(window as Window&{Capacitor?:{isNativePlatform?():boolean}}).Capacitor?.isNativePlatform?.();
  if(!import.meta.env.PROD||native||!('serviceWorker' in navigator))return;
  window.addEventListener('load',()=>{navigator.serviceWorker.register('./sw.js').catch(()=>{});});
  // Ask the browser not to clear an installed game's records to save space.
  if(installed())void navigator.storage?.persist?.().catch(()=>{});
}
/** Show the button only where it can do something. */
export function offerHomeScreen({button,hint}:HomeScreen){
  let offer:InstallOffer|undefined;
  const hide=()=>{button.hidden=true;hint.hidden=true;};
  hide();
  if(installed())return;
  window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();offer=event as InstallOffer;button.hidden=false;});
  window.addEventListener('appinstalled',hide);
  if(import.meta.env.PROD&&needsShareMenu(navigator))button.hidden=false;
  button.onclick=()=>{
    if(offer){void offer.prompt().catch(()=>{});offer=undefined;hide();return;}
    hint.hidden=!hint.hidden;
    button.setAttribute('aria-expanded',String(!hint.hidden));
  };
}
