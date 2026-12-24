/* service-worker.js — v9.4.36.9762-shell25 最薄壳 SW
   壳/CSS/JS/壁纸全走 beta 服务器直出; SW 只做强制过期: 清旧缓存 + 直通网络,
   不再预缓存 GitHub 资产 (车机慢/旧版残留根源)。 */
'use strict';
const VER = 'v9.4.36.9762-shell25';
self.addEventListener('install', function(e) { self.skipWaiting(); });
self.addEventListener('activate', function(e) {
    e.waitUntil((async function() {
        const names = await caches.keys();
        await Promise.all(names.map(function(n) {
            return n === 'bunny-cc-overrides-v9' ? null : caches.delete(n);
        }));
        await self.clients.claim();
        const clients = await self.clients.matchAll({ type: 'window' });
        clients.forEach(function(c) { c.postMessage({ type: 'SW_UPDATED', version: VER }); });
    })());
});
self.addEventListener('fetch', function(e) {
    // 直通: 一律走网络 (beta immutable 长缓存由 HTTP 头管), 不拦截不缓存
    if (e.request.mode === 'navigate') e.respondWith(fetch(e.request));
});
self.addEventListener('message', function(e) {
    if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting();
});
