'use strict';

const VERSION = '94da43ff3900d07d4f701f19';
const CORE = {
  "index.html": "sha256-w2aOcQCWgYQeqV76CU5qyontnYeeEDiKdNCpq/AqsDo=",
  "dictation.html": "sha256-6U9Ehcu8F7W18EYrr4kOaG+wbYucdxHA5qIbtE66law=",
  "manifest.webmanifest": "sha256-95zNGBb03TZj5vsK9Foruki6Uj5Iw2PftX8Zg7U6s2Y=",
  "assets/apple-touch-icon.png": "sha256-DdjTNsP773Lg1gx4SCQcFFfp7vWkV/ONU7Tg9Q7LPN8=",
  "assets/icon-192.png": "sha256-8/H1YOXXdzkXopO3wL12aDqGLkV4JdHVvHGeWahL6Rs=",
  "assets/icon-512.png": "sha256-d1/l61m/VDimbYREBS5DMcMRJbdl58GQhTvG9BLt3yM=",
  "assets/icon-maskable-512.png": "sha256-bJ6BW5OdSrJJtzfey9ihnIG+h2WfL3lg+5ug014ZWYo=",
  "assets/learning-desk.webp?v=c1e51c10477988b2": "sha256-weUcEEd5iLIOX+orQt2EI1HsuQgM62nujOpaOGd+cK0=",
  "assets/review-flashcards.webp?v=4c31cf37ebf569a6": "sha256-TDHPN+v1aaYuxrCwiJXkZxFCw11+t/5/pboj4CzSRuo="
};
const scope = self.registration.scope;
const prefix = 'kotoba-bjt:' + scope + ':';
const shellName = prefix + 'shell-' + VERSION;
const pdfName = prefix + 'pdf-' + 'be0c7d2efe2aedc819e22f2978eded211222732a7753233a46b7022bd991d992';
const urlFor = path => new URL(path, scope).href;
const coreUrls = new Set(Object.keys(CORE).map(urlFor));
const versionedPaths = new Set([...coreUrls].filter(url => new URL(url).searchParams.has('v'))
  .map(url => url.split('?')[0]));
const pdfUrl = urlFor('source.pdf');

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(shellName);
    // addAll commits the entire shell together. Integrity rejects partial deployments.
    await cache.addAll(Object.entries(CORE).map(([path, integrity]) =>
      new Request(urlFor(path), {cache: 'reload', integrity})
    ));
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith(prefix) &&
      name !== shellName && name !== pdfName).map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', event => {
  if (event.data === 'activate-update') event.waitUntil(self.skipWaiting());
  if (event.data === 'get-release') event.ports[0]?.postMessage(VERSION);
});

async function readPdf(request) {
  const cached = await caches.open(pdfName).catch(() => null);
  const saved = await cached?.match(pdfUrl);
  const range = request.headers.get('Range');
  if (saved && !range) return saved;
  if (saved && /^bytes=\d+-\d*$/.test(range)) {
    const [start, end] = range.slice(6).split('-');
    const bytes = await saved.blob();
    const last = Math.min(end ? Number(end) : bytes.size - 1, bytes.size - 1);
    if (Number(start) <= last) {
      const part = bytes.slice(Number(start), last + 1, 'application/pdf');
      return new Response(part, {status: 206, headers: {
        'Content-Type': 'application/pdf', 'Accept-Ranges': 'bytes',
        'Content-Length': String(part.size), 'Content-Range': `bytes ${start}-${last}/${bytes.size}`
      }});
    }
  }
  try {
    if (range) return await fetch(request);
    const response = await fetch(new Request(request, {integrity: 'sha256-vgx9Lv4q7cgZ4i8peO3tIRIicyp3UyM6RrcCK9mR2ZI='}));
    if (response.status === 200) await cached?.put(pdfUrl, response.clone()).catch(() => {});
    return response;
  } catch {
    return new Response('此设备尚未缓存原书 PDF，请联网后打开。', {
      status: 503, headers: {'Content-Type': 'text/plain; charset=utf-8'}
    });
  }
}

self.addEventListener('fetch', event => {
  const {request} = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || !url.href.startsWith(scope)) return;
  if (url.origin + url.pathname === pdfUrl) {
    event.respondWith(readPdf(request));
    return;
  }
  const pageUrl = url.origin + url.pathname;
  const key = request.mode === 'navigate' && pageUrl === scope ? urlFor('index.html')
    : request.mode === 'navigate' && ['index.html', 'dictation.html'].some(path => urlFor(path) === pageUrl) ? pageUrl
    : url.href;
  if (!coreUrls.has(key)) {
    // An open page from a previous release must never receive newer artwork under an old URL.
    if (versionedPaths.has(pageUrl) && url.searchParams.has('v')) {
      event.respondWith(new Response(null, {status: 404}));
    }
    return;
  }
  event.respondWith((async () => {
    const cache = await caches.open(shellName);
    const saved = await cache.match(key);
    if (saved) return saved;
    return fetch(new Request(key, {cache: 'reload', integrity: CORE[key.slice(scope.length)]}));
  })());
});
