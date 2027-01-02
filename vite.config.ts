import { defineConfig, type Plugin } from 'vite';
import { workerSource } from './src/offline/worker';

/** Lists the finished files in a service worker, so the game opens with no signal. */
const offline=():Plugin=>({
  name:'howzat-offline',
  apply:'build',
  enforce:'post',
  generateBundle:{order:'post',handler(_options,bundle){
    const page=bundle['index.html'];
    this.emitFile({type:'asset',fileName:'sw.js',source:workerSource(Object.keys(bundle),page?.type==='asset'?String(page.source):'')});
  }},
});
export default defineConfig({ base: './', plugins: [offline()] });
