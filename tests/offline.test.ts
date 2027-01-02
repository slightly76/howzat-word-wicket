import { describe, expect, it } from 'vitest';
import { fingerprint, PUBLIC_FILES, workerSource } from '../src/offline/worker';
import { needsShareMenu } from '../src/offline/install';

const files=['assets/index-a1.js','assets/index-b2.css','assets/rubik-c3.woff2','assets/Teko-d4.ttf','index.html','assets/index-a1.js.map'];
type Listener=(event:unknown)=>void;
/** Runs the written-out worker against a pretend browser. */
function start(source:string,online:{value:boolean}){
  const listeners:Record<string,Listener>={},stores=new Map<string,Map<string,unknown>>(),at='https://x.test/howzat/';
  const href=(name:string|{url:string})=>new URL(typeof name==='string'?name:name.url,at).href;
  const open=async(name:string)=>{
    const store=stores.get(name)??new Map<string,unknown>();stores.set(name,store);
    return {addAll:async(list:{url:string}[])=>{for(const item of list)store.set(href(item),`saved ${href(item)}`);},match:async(url:string)=>store.get(href(url))};
  };
  const caches={open,keys:async()=>[...stores.keys()],delete:async(name:string)=>stores.delete(name)};
  const self={location:at+'sw.js',addEventListener:(name:string,listener:Listener)=>{listeners[name]=listener;},clients:{claim:async()=>{}}};
  const fetch=async(request:string|{url:string})=>{if(!online.value)throw new Error('offline');return {ok:true,from:'network',url:href(request)};};
  class Request{constructor(readonly url:string){}}
  new Function('self','caches','fetch','Request',source)(self,caches,fetch,Request);
  const run=async(name:string)=>{let wait:unknown;listeners[name]({waitUntil:(p:unknown)=>{wait=p;}});await wait;};
  const ask=async(path:string,mode='no-cors')=>{let answer:unknown;listeners.fetch({request:{url:href(path),method:'GET',mode},respondWith:(p:unknown)=>{answer=p;}});return answer===undefined?'left alone':await answer;};
  return {run,ask,stores};
}
describe('playing without a signal',()=>{
  it('saves the page, code, styles, fonts and icons, but no maps',async()=>{
    const worker=start(workerSource(files),{value:true});
    await worker.run('install');
    const [saved]=[...worker.stores.values()];
    expect([...saved.keys()].map(url=>url.replace('https://x.test/howzat/','')).sort())
      .toEqual(['',...PUBLIC_FILES,...files.slice(0,4)].sort());
  });
  it('opens the newest page with a signal and the saved one without',async()=>{
    const online={value:true},worker=start(workerSource(files),online);
    await worker.run('install');
    expect(await worker.ask('./?v=2','navigate')).toMatchObject({from:'network'});
    online.value=false;
    expect(await worker.ask('./?v=2','navigate')).toBe('saved https://x.test/howzat/');
    expect(await worker.ask('assets/index-a1.js')).toBe('saved https://x.test/howzat/assets/index-a1.js');
  });
  it('leaves everything else to the browser',async()=>{
    const worker=start(workerSource(files),{value:true});
    expect(await worker.ask('rubik-license.txt')).toBe('left alone');
    expect(await worker.ask('../other-site/','navigate')).toBe('left alone');
  });
  it('gives each release its own files and clears only its own old ones',async()=>{
    expect(workerSource(files)).toBe(workerSource([...files].reverse()));
    expect(workerSource(files,'one page')).not.toBe(workerSource(files,'another'));
    expect(fingerprint('a')).not.toBe(fingerprint('b'));
    const worker=start(workerSource(files),{value:true});
    worker.stores.set('howzat-old',new Map());worker.stores.set('someone-else',new Map());
    await worker.run('install');await worker.run('activate');
    expect(worker.stores.has('howzat-old')).toBe(false);
    expect(worker.stores.has('someone-else')).toBe(true);
    expect(worker.stores.size).toBe(2);
  });
});
describe('adding to the home screen',()=>{
  it('explains the Share menu only on iPhones and iPads',()=>{
    expect(needsShareMenu({userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)'})).toBe(true);
    expect(needsShareMenu({userAgent:'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',maxTouchPoints:5})).toBe(true);
    expect(needsShareMenu({userAgent:'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',maxTouchPoints:0})).toBe(false);
    expect(needsShareMenu({userAgent:'Mozilla/5.0 (Linux; Android 15; Pixel 9)',maxTouchPoints:5})).toBe(false);
  });
});
