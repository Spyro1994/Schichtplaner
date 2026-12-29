'use strict';
// Bump APP_VERSION whenever the shipped app shell changes.
const APP_VERSION = '12.0-pdf-video-hours-timeoff-compact';
const scope = new URL(self.registration.scope);
const cachePrefix = 'shiftvario-shell:' + scope.href + ':';
const cacheName = cachePrefix + APP_VERSION;
const shellPaths = ['./', 'manifest.webmanifest', 'pwa.js', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png', 'ShiftVario-Videoanleitung.mp4',
  ...["pdf-extract.mjs", "pdf-parser.mjs", "vendor/pdfjs/cmaps/78-EUC-H.bcmap", "vendor/pdfjs/cmaps/78-EUC-V.bcmap", "vendor/pdfjs/cmaps/78-H.bcmap", "vendor/pdfjs/cmaps/78-RKSJ-H.bcmap", "vendor/pdfjs/cmaps/78-RKSJ-V.bcmap", "vendor/pdfjs/cmaps/78-V.bcmap", "vendor/pdfjs/cmaps/78ms-RKSJ-H.bcmap", "vendor/pdfjs/cmaps/78ms-RKSJ-V.bcmap", "vendor/pdfjs/cmaps/83pv-RKSJ-H.bcmap", "vendor/pdfjs/cmaps/90ms-RKSJ-H.bcmap", "vendor/pdfjs/cmaps/90ms-RKSJ-V.bcmap", "vendor/pdfjs/cmaps/90msp-RKSJ-H.bcmap", "vendor/pdfjs/cmaps/90msp-RKSJ-V.bcmap", "vendor/pdfjs/cmaps/90pv-RKSJ-H.bcmap", "vendor/pdfjs/cmaps/90pv-RKSJ-V.bcmap", "vendor/pdfjs/cmaps/Add-H.bcmap", "vendor/pdfjs/cmaps/Add-RKSJ-H.bcmap", "vendor/pdfjs/cmaps/Add-RKSJ-V.bcmap", "vendor/pdfjs/cmaps/Add-V.bcmap", "vendor/pdfjs/cmaps/Adobe-CNS1-0.bcmap", "vendor/pdfjs/cmaps/Adobe-CNS1-1.bcmap", "vendor/pdfjs/cmaps/Adobe-CNS1-2.bcmap", "vendor/pdfjs/cmaps/Adobe-CNS1-3.bcmap", "vendor/pdfjs/cmaps/Adobe-CNS1-4.bcmap", "vendor/pdfjs/cmaps/Adobe-CNS1-5.bcmap", "vendor/pdfjs/cmaps/Adobe-CNS1-6.bcmap", "vendor/pdfjs/cmaps/Adobe-CNS1-UCS2.bcmap", "vendor/pdfjs/cmaps/Adobe-GB1-0.bcmap", "vendor/pdfjs/cmaps/Adobe-GB1-1.bcmap", "vendor/pdfjs/cmaps/Adobe-GB1-2.bcmap", "vendor/pdfjs/cmaps/Adobe-GB1-3.bcmap", "vendor/pdfjs/cmaps/Adobe-GB1-4.bcmap", "vendor/pdfjs/cmaps/Adobe-GB1-5.bcmap", "vendor/pdfjs/cmaps/Adobe-GB1-UCS2.bcmap", "vendor/pdfjs/cmaps/Adobe-Japan1-0.bcmap", "vendor/pdfjs/cmaps/Adobe-Japan1-1.bcmap", "vendor/pdfjs/cmaps/Adobe-Japan1-2.bcmap", "vendor/pdfjs/cmaps/Adobe-Japan1-3.bcmap", "vendor/pdfjs/cmaps/Adobe-Japan1-4.bcmap", "vendor/pdfjs/cmaps/Adobe-Japan1-5.bcmap", "vendor/pdfjs/cmaps/Adobe-Japan1-6.bcmap", "vendor/pdfjs/cmaps/Adobe-Japan1-UCS2.bcmap", "vendor/pdfjs/cmaps/Adobe-Korea1-0.bcmap", "vendor/pdfjs/cmaps/Adobe-Korea1-1.bcmap", "vendor/pdfjs/cmaps/Adobe-Korea1-2.bcmap", "vendor/pdfjs/cmaps/Adobe-Korea1-UCS2.bcmap", "vendor/pdfjs/cmaps/B5-H.bcmap", "vendor/pdfjs/cmaps/B5-V.bcmap", "vendor/pdfjs/cmaps/B5pc-H.bcmap", "vendor/pdfjs/cmaps/B5pc-V.bcmap", "vendor/pdfjs/cmaps/CNS-EUC-H.bcmap", "vendor/pdfjs/cmaps/CNS-EUC-V.bcmap", "vendor/pdfjs/cmaps/CNS1-H.bcmap", "vendor/pdfjs/cmaps/CNS1-V.bcmap", "vendor/pdfjs/cmaps/CNS2-H.bcmap", "vendor/pdfjs/cmaps/CNS2-V.bcmap", "vendor/pdfjs/cmaps/ETHK-B5-H.bcmap", "vendor/pdfjs/cmaps/ETHK-B5-V.bcmap", "vendor/pdfjs/cmaps/ETen-B5-H.bcmap", "vendor/pdfjs/cmaps/ETen-B5-V.bcmap", "vendor/pdfjs/cmaps/ETenms-B5-H.bcmap", "vendor/pdfjs/cmaps/ETenms-B5-V.bcmap", "vendor/pdfjs/cmaps/EUC-H.bcmap", "vendor/pdfjs/cmaps/EUC-V.bcmap", "vendor/pdfjs/cmaps/Ext-H.bcmap", "vendor/pdfjs/cmaps/Ext-RKSJ-H.bcmap", "vendor/pdfjs/cmaps/Ext-RKSJ-V.bcmap", "vendor/pdfjs/cmaps/Ext-V.bcmap", "vendor/pdfjs/cmaps/GB-EUC-H.bcmap", "vendor/pdfjs/cmaps/GB-EUC-V.bcmap", "vendor/pdfjs/cmaps/GB-H.bcmap", "vendor/pdfjs/cmaps/GB-V.bcmap", "vendor/pdfjs/cmaps/GBK-EUC-H.bcmap", "vendor/pdfjs/cmaps/GBK-EUC-V.bcmap", "vendor/pdfjs/cmaps/GBK2K-H.bcmap", "vendor/pdfjs/cmaps/GBK2K-V.bcmap", "vendor/pdfjs/cmaps/GBKp-EUC-H.bcmap", "vendor/pdfjs/cmaps/GBKp-EUC-V.bcmap", "vendor/pdfjs/cmaps/GBT-EUC-H.bcmap", "vendor/pdfjs/cmaps/GBT-EUC-V.bcmap", "vendor/pdfjs/cmaps/GBT-H.bcmap", "vendor/pdfjs/cmaps/GBT-V.bcmap", "vendor/pdfjs/cmaps/GBTpc-EUC-H.bcmap", "vendor/pdfjs/cmaps/GBTpc-EUC-V.bcmap", "vendor/pdfjs/cmaps/GBpc-EUC-H.bcmap", "vendor/pdfjs/cmaps/GBpc-EUC-V.bcmap", "vendor/pdfjs/cmaps/H.bcmap", "vendor/pdfjs/cmaps/HKdla-B5-H.bcmap", "vendor/pdfjs/cmaps/HKdla-B5-V.bcmap", "vendor/pdfjs/cmaps/HKdlb-B5-H.bcmap", "vendor/pdfjs/cmaps/HKdlb-B5-V.bcmap", "vendor/pdfjs/cmaps/HKgccs-B5-H.bcmap", "vendor/pdfjs/cmaps/HKgccs-B5-V.bcmap", "vendor/pdfjs/cmaps/HKm314-B5-H.bcmap", "vendor/pdfjs/cmaps/HKm314-B5-V.bcmap", "vendor/pdfjs/cmaps/HKm471-B5-H.bcmap", "vendor/pdfjs/cmaps/HKm471-B5-V.bcmap", "vendor/pdfjs/cmaps/HKscs-B5-H.bcmap", "vendor/pdfjs/cmaps/HKscs-B5-V.bcmap", "vendor/pdfjs/cmaps/Hankaku.bcmap", "vendor/pdfjs/cmaps/Hiragana.bcmap", "vendor/pdfjs/cmaps/KSC-EUC-H.bcmap", "vendor/pdfjs/cmaps/KSC-EUC-V.bcmap", "vendor/pdfjs/cmaps/KSC-H.bcmap", "vendor/pdfjs/cmaps/KSC-Johab-H.bcmap", "vendor/pdfjs/cmaps/KSC-Johab-V.bcmap", "vendor/pdfjs/cmaps/KSC-V.bcmap", "vendor/pdfjs/cmaps/KSCms-UHC-H.bcmap", "vendor/pdfjs/cmaps/KSCms-UHC-HW-H.bcmap", "vendor/pdfjs/cmaps/KSCms-UHC-HW-V.bcmap", "vendor/pdfjs/cmaps/KSCms-UHC-V.bcmap", "vendor/pdfjs/cmaps/KSCpc-EUC-H.bcmap", "vendor/pdfjs/cmaps/KSCpc-EUC-V.bcmap", "vendor/pdfjs/cmaps/Katakana.bcmap", "vendor/pdfjs/cmaps/NWP-H.bcmap", "vendor/pdfjs/cmaps/NWP-V.bcmap", "vendor/pdfjs/cmaps/RKSJ-H.bcmap", "vendor/pdfjs/cmaps/RKSJ-V.bcmap", "vendor/pdfjs/cmaps/Roman.bcmap", "vendor/pdfjs/cmaps/UniCNS-UCS2-H.bcmap", "vendor/pdfjs/cmaps/UniCNS-UCS2-V.bcmap", "vendor/pdfjs/cmaps/UniCNS-UTF16-H.bcmap", "vendor/pdfjs/cmaps/UniCNS-UTF16-V.bcmap", "vendor/pdfjs/cmaps/UniCNS-UTF32-H.bcmap", "vendor/pdfjs/cmaps/UniCNS-UTF32-V.bcmap", "vendor/pdfjs/cmaps/UniCNS-UTF8-H.bcmap", "vendor/pdfjs/cmaps/UniCNS-UTF8-V.bcmap", "vendor/pdfjs/cmaps/UniGB-UCS2-H.bcmap", "vendor/pdfjs/cmaps/UniGB-UCS2-V.bcmap", "vendor/pdfjs/cmaps/UniGB-UTF16-H.bcmap", "vendor/pdfjs/cmaps/UniGB-UTF16-V.bcmap", "vendor/pdfjs/cmaps/UniGB-UTF32-H.bcmap", "vendor/pdfjs/cmaps/UniGB-UTF32-V.bcmap", "vendor/pdfjs/cmaps/UniGB-UTF8-H.bcmap", "vendor/pdfjs/cmaps/UniGB-UTF8-V.bcmap", "vendor/pdfjs/cmaps/UniJIS-UCS2-H.bcmap", "vendor/pdfjs/cmaps/UniJIS-UCS2-HW-H.bcmap", "vendor/pdfjs/cmaps/UniJIS-UCS2-HW-V.bcmap", "vendor/pdfjs/cmaps/UniJIS-UCS2-V.bcmap", "vendor/pdfjs/cmaps/UniJIS-UTF16-H.bcmap", "vendor/pdfjs/cmaps/UniJIS-UTF16-V.bcmap", "vendor/pdfjs/cmaps/UniJIS-UTF32-H.bcmap", "vendor/pdfjs/cmaps/UniJIS-UTF32-V.bcmap", "vendor/pdfjs/cmaps/UniJIS-UTF8-H.bcmap", "vendor/pdfjs/cmaps/UniJIS-UTF8-V.bcmap", "vendor/pdfjs/cmaps/UniJIS2004-UTF16-H.bcmap", "vendor/pdfjs/cmaps/UniJIS2004-UTF16-V.bcmap", "vendor/pdfjs/cmaps/UniJIS2004-UTF32-H.bcmap", "vendor/pdfjs/cmaps/UniJIS2004-UTF32-V.bcmap", "vendor/pdfjs/cmaps/UniJIS2004-UTF8-H.bcmap", "vendor/pdfjs/cmaps/UniJIS2004-UTF8-V.bcmap", "vendor/pdfjs/cmaps/UniJISPro-UCS2-HW-V.bcmap", "vendor/pdfjs/cmaps/UniJISPro-UCS2-V.bcmap", "vendor/pdfjs/cmaps/UniJISPro-UTF8-V.bcmap", "vendor/pdfjs/cmaps/UniJISX0213-UTF32-H.bcmap", "vendor/pdfjs/cmaps/UniJISX0213-UTF32-V.bcmap", "vendor/pdfjs/cmaps/UniJISX02132004-UTF32-H.bcmap", "vendor/pdfjs/cmaps/UniJISX02132004-UTF32-V.bcmap", "vendor/pdfjs/cmaps/UniKS-UCS2-H.bcmap", "vendor/pdfjs/cmaps/UniKS-UCS2-V.bcmap", "vendor/pdfjs/cmaps/UniKS-UTF16-H.bcmap", "vendor/pdfjs/cmaps/UniKS-UTF16-V.bcmap", "vendor/pdfjs/cmaps/UniKS-UTF32-H.bcmap", "vendor/pdfjs/cmaps/UniKS-UTF32-V.bcmap", "vendor/pdfjs/cmaps/UniKS-UTF8-H.bcmap", "vendor/pdfjs/cmaps/UniKS-UTF8-V.bcmap", "vendor/pdfjs/cmaps/V.bcmap", "vendor/pdfjs/cmaps/WP-Symbol.bcmap", "vendor/pdfjs/iccs/CGATS001Compat-v2-micro.icc", "vendor/pdfjs/pdf.mjs", "vendor/pdfjs/pdf.worker.mjs", "vendor/pdfjs/standard_fonts/FoxitDingbats.pfb", "vendor/pdfjs/standard_fonts/FoxitFixed.pfb", "vendor/pdfjs/standard_fonts/FoxitFixedBold.pfb", "vendor/pdfjs/standard_fonts/FoxitFixedBoldItalic.pfb", "vendor/pdfjs/standard_fonts/FoxitFixedItalic.pfb", "vendor/pdfjs/standard_fonts/FoxitSerif.pfb", "vendor/pdfjs/standard_fonts/FoxitSerifBold.pfb", "vendor/pdfjs/standard_fonts/FoxitSerifBoldItalic.pfb", "vendor/pdfjs/standard_fonts/FoxitSerifItalic.pfb", "vendor/pdfjs/standard_fonts/FoxitSymbol.pfb", "vendor/pdfjs/standard_fonts/LiberationSans-Bold.ttf", "vendor/pdfjs/standard_fonts/LiberationSans-BoldItalic.ttf", "vendor/pdfjs/standard_fonts/LiberationSans-Italic.ttf", "vendor/pdfjs/standard_fonts/LiberationSans-Regular.ttf", "vendor/pdfjs/wasm/jbig2.wasm", "vendor/pdfjs/wasm/openjpeg.wasm", "vendor/pdfjs/wasm/openjpeg_nowasm_fallback.js", "vendor/pdfjs/wasm/qcms_bg.wasm"]];
const shellUrls = shellPaths.map(path => new URL(path, scope).href);
const home = shellUrls[0];
const index = new URL('index.html', scope).href;
const shellAssets = new Set(shellUrls.slice(1));

self.addEventListener('install', event => {
  // All app-shell files must be available before installation succeeds.
  // Never force an update into an open app: forms or local edits may be in progress.
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.addAll(shellUrls.map(url => new Request(url, {cache:'reload', credentials:'same-origin'})));
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    // Only remove this exact deployment's prior shell caches; never touch localStorage.
    for (const key of await caches.keys()) {
      if (key.startsWith(cachePrefix) && key !== cacheName) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

async function offlineNavigation(request) {
  // Keep the installed version coherent, including pwa.js. Network access is
  // used only if the installed cache has disappeared (e.g. browser eviction).
  try {
    const cache = await caches.open(cacheName);
    const cached = await cache.match(home);
    if (cached) return cached;
  } catch { /* Browser storage can be unavailable; try the network. */ }
  try {
    return await fetch(request);
  } catch {
    return new Response('ShiftVario konnte offline nicht geöffnet werden. Bitte einmal mit Internetverbindung starten.', {
      status: 503,
      headers: {'Content-Type': 'text/plain; charset=utf-8'}
    });
  }
}
async function shellAsset(request) {
  try {
    const cache = await caches.open(cacheName);
    const cached = await cache.match(request);
    if (cached) return cached;
  } catch { /* Browser storage can be unavailable; try the network. */ }
  return fetch(request);
}


// Video players (especially Safari) normally request byte ranges. Serve
// these from the complete public static video asset, including offline.
const videoUrl = new URL('ShiftVario-Videoanleitung.mp4', scope).href;
async function videoAsset(request) {
  const range = request.headers.get('Range');
  if (!range) return shellAsset(request);
  let cached;
  try {
    cached = await (await caches.open(cacheName)).match(videoUrl);
  } catch { /* Browser storage can be unavailable. */ }
  if (!cached) return fetch(request);
  const bytes = await cached.arrayBuffer();
  const length = bytes.byteLength;
  const match = /^bytes=(\d*)-(\d*)$/.exec(range);
  const unsatisfiable = () => new Response(null, {
    status: 416, headers: {'Content-Range': 'bytes */' + length, 'Accept-Ranges': 'bytes'}
  });
  if (!match || (!match[1] && !match[2]) || !length) return unsatisfiable();
  const start = match[1] ? Number(match[1]) : Math.max(0, length - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(Number(match[2]), length - 1) : length - 1;
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start < 0 || start >= length || end < start) return unsatisfiable();
  return new Response(bytes.slice(start, end + 1), {
    status: 206,
    headers: {'Content-Type': 'video/mp4', 'Accept-Ranges': 'bytes',
      'Content-Range': 'bytes ' + start + '-' + end + '/' + length,
      'Content-Length': String(end - start + 1)}
  });
}

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== scope.origin) return;
  // Do not handle other pages, private assets, APIs, exports or PDF requests.
  // Only serve the exact app path (including benign navigation query strings).
  if (req.mode === 'navigate') {
    url.search = '';
    url.hash = '';
    if (url.href === home || url.href === index) {
      // Trigger normal browser worker-update checks, no auto reload.
      event.respondWith(offlineNavigation(req));
    }
  } else if (url.href === videoUrl) {
    event.respondWith(videoAsset(req));
  } else if (shellAssets.has(url.href)) {
    event.respondWith(shellAsset(req));
  }
});
