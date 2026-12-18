// _worker.js for the Cloudflare Pages project "smiteoracle".
// Serves the built site from the "site" branch of github.com/Snicker13/smiteoracle, which the
// "Build site" GitHub Action updates on every push to main. Every path without a file extension
// gets index.html, so direct links and refreshes work. Responses are cached at Cloudflare's edge.
const ORIGIN = 'https://raw.githubusercontent.com/Snicker13/smiteoracle/site';
const TYPES = {
  html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8',
  json: 'application/json', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp',
  ico: 'image/x-icon', woff2: 'font/woff2', woff: 'font/woff', txt: 'text/plain; charset=utf-8', xml: 'application/xml',
};

export default {
  async fetch(request) {
    if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('Method not allowed', { status: 405 });
    const url = new URL(request.url);
    let path = decodeURIComponent(url.pathname);
    if (path.includes('..')) return new Response('Bad request', { status: 400 });
    const ext = (path.match(/\.([a-z0-9]+)$/i) || [])[1]?.toLowerCase();
    const isFile = Boolean(ext);
    if (!isFile) path = '/index.html';
    const hashed = path.startsWith('/assets/');
    // Hashed assets never change: cache them for a year. Everything else (index.html) bypasses
    // Cloudflare's cache so a new build is visible as soon as GitHub serves it.
    const upstream = await fetch(
      ORIGIN + encodeURI(path),
      hashed ? { cf: { cacheEverything: true, cacheTtl: 31536000 } } : { cache: 'no-store' },
    );
    if (!upstream.ok) {
      return new Response(isFile ? 'Not found' : 'Site is being deployed, try again in a minute.', {
        status: upstream.status === 404 ? 404 : 502,
        headers: { 'content-type': 'text/plain; charset=utf-8' },
      });
    }
    const headers = new Headers({
      'content-type': TYPES[isFile ? ext : 'html'] || 'application/octet-stream',
      'cache-control': hashed ? 'public, max-age=31536000, immutable' : 'public, max-age=60',
      'x-content-type-options': 'nosniff',
      'referrer-policy': 'strict-origin-when-cross-origin',
    });
    return new Response(request.method === 'HEAD' ? null : upstream.body, { status: 200, headers });
  },
};
