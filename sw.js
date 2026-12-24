// Offline cache for chillMahjong. Bump VERSION with APP_VERSION in js/app.js.
const VERSION = '0.19.0';
const CACHE = `chillmahjong-${VERSION}`;
const SHELL = [
  './', 'index.html', 'manifest.webmanifest', 'css/style.css',
  'js/app.js', 'js/ui.js', 'js/nav.js', 'js/fade.js', 'js/store.js', 'js/sound.js', 'js/tiles.js', 'js/hand.js', 'js/scoring.js',
  'js/game.js', 'js/bots.js', 'js/coach.js', 'js/cast.js', 'js/play.js', 'js/stage.js', 'js/rulespage.js',
  'js/gallery.js', 'js/story.js', 'js/storydata.js', 'js/vocab.js', 'js/vocabpage.js', 'js/sprites.js', 'js/climb.js', 'js/climbpage.js', 'js/boardfit.js', 'js/fireworks.js', 'js/fanplan.js', 'js/net.js', 'js/broker.js', 'js/room.js', 'js/onlinepage.js', 'js/calls.js', 'js/callclips.js',
  'icons/icon.svg', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png',
  ...['lily', 'tao', 'kai', 'bao', 'wen', 'ho', 'chan', 'yip', 'ng', 'mei', 'fong', 'lan', 'xiongdi', 'girl', 'boy'].map((w) => `audio/calls/${w}.m4a`),
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => // 'reload' skips the browser's own cache, which could hand back files from the version before.
    c.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

// Cache first, then network; everything the app needs is in the shell.
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || fetch(e.request)));
});
