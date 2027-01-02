/** Files copied from public/ that the game needs without a signal. */
export const PUBLIC_FILES=['manifest.webmanifest','icon-192.png','icon-512.png'] as const;
const CACHE='howzat-';

/** A short fingerprint, so that each release keeps its own set of files. */
export function fingerprint(text:string):string{
  let h=2166136261;
  for(let i=0;i<text.length;i++)h=Math.imul(h^text.charCodeAt(i),16777619);
  return (h>>>0).toString(36);
}
/** The service worker, written out when the game is built.
 *
 * With a signal, opening the game always fetches the newest page, so an update
 * shows at once. With none, or a very slow one, it opens from the saved copy.
 * A new release waits until every open copy of the game is closed before it
 * replaces the saved one, so a match in progress never loses its files. */
export function workerSource(built:readonly string[],page=''):string{
  const files=['./',...PUBLIC_FILES,...built.filter(name=>/\.(js|css|woff2|ttf)$/.test(name)).sort()];
  return `const CACHE=${JSON.stringify(CACHE+fingerprint(files.join('\n')+page))};
const FILES=${JSON.stringify(files)};
const HOME=new URL('./',self.location).href;
const SAVED=new Set(FILES.map(name=>new URL(name,self.location).href));
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(FILES.map(name=>new Request(name,{cache:'reload'})))));
});
self.addEventListener('activate',event=>{
  event.waitUntil(caches.keys()
    .then(names=>Promise.all(names.filter(name=>name.startsWith(${JSON.stringify(CACHE)})&&name!==CACHE).map(name=>caches.delete(name))))
    .then(()=>self.clients.claim()));
});
const saved=url=>caches.open(CACHE).then(cache=>cache.match(url));
async function page(url){
  const copy=await saved(HOME);
  const fresh=fetch(url,{cache:'no-cache'}).then(response=>{if(!response.ok)throw new Error('No page');return response;});
  if(!copy)return fresh;
  const late=new Promise(resolve=>setTimeout(()=>resolve(copy),3000));
  return Promise.race([fresh.catch(()=>copy),late]);
}
self.addEventListener('fetch',event=>{
  const {request}=event,url=request.url.split(/[?#]/)[0];
  if(request.method!=='GET')return;
  if(request.mode==='navigate'){
    if(url===HOME||url===HOME+'index.html')event.respondWith(page(request.url));
  }else if(SAVED.has(url))event.respondWith(saved(url).then(copy=>copy||fetch(request)));
});
`;
}
