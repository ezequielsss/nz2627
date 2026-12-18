'use strict';
// Only cache this project's fixed, public assets. No GPS data or map tiles.
const PREFIX='nz-family:'+self.registration.scope+':';
const CACHE=PREFIX+'v1.2.0';
const ASSETS=['./','./index.html','./style.css','./app.js','./data.js','./explore.js','./manifest.webmanifest','./icon.svg','./icon-192.png','./icon-512.png'];
const ALLOWED=new Set(ASSETS.map(p=>new URL(p,self.registration.scope).href));
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(PREFIX)&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||!ALLOWED.has(e.request.url))return;
 e.respondWith(caches.open(CACHE).then(async c=>(await c.match(e.request))||fetch(e.request)));
});
