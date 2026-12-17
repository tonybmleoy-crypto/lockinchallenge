import { readdir, readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { join } from 'node:path'
async function files(dir) {
  const entries = await readdir(dir, { withFileTypes: true })
  return (
    await Promise.all(
      entries.map((e) =>
        e.isDirectory() ? files(join(dir, e.name)) : join(dir, e.name),
      ),
    )
  ).flat()
}
const assets = (await files('dist')).filter((p) => p !== 'dist/sw.js').sort()
const hash = createHash('sha256')
for (const p of assets) {
  hash.update(p)
  hash.update(await readFile(p))
}
const version = hash.digest('hex').slice(0, 16)
await writeFile(
  'dist/sw.js',
  `
const prefix='lock-in:'+self.registration.scope+':';
const cacheName=prefix+'${version}';
const files=${JSON.stringify(['./', ...assets.map((p) => './' + p.slice(5))])};
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(cacheName);
 const requests=files.map(file=>new Request(new URL(file,self.registration.scope),{cache:'reload'}));
 await cache.addAll(requests);
 await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==cacheName).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
 if(event.request.method!=='GET'||!event.request.url.startsWith(self.registration.scope))return;
 event.respondWith(caches.open(cacheName).then(async c=>await c.match(event.request,{ignoreVary:true})||(event.request.mode==='navigate'?await c.match('./index.html'):undefined)||fetch(event.request)));
});
`,
)
