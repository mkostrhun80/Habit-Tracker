const CACHE='navyky-shell-v9';
const ASSETS=['./','./index.html','./styles.css?v=9','./app.mjs?v=9','./core.mjs?v=9','./interaction.mjs?v=9','./wallpaper-night.svg','./icon.svg','./icon-192.png','./icon-512.png','./manifest.webmanifest'];
self.addEventListener('install',event=>{event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS)).then(()=>self.skipWaiting()));});
self.addEventListener('activate',event=>{event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('navyky-shell-')&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',event=>{
 if(event.request.method!=='GET'||new URL(event.request.url).origin!==self.location.origin)return;
 const allowed=new Set(ASSETS.map(path=>new URL(path,self.registration.scope).href));
 if(event.request.mode==='navigate'){event.respondWith(fetch(event.request).catch(()=>caches.match(new URL('./index.html',self.registration.scope))));return;}
 if(allowed.has(event.request.url))event.respondWith(caches.match(event.request).then(cached=>cached||fetch(event.request)));
});
