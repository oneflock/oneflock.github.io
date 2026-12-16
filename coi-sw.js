// The test website runs the farm database (expo-sqlite) in the browser, which needs two security
// headers GitHub Pages can't send. This file is both the service worker that adds them and, loaded
// as a <script>, the code that installs it and reloads the page once. The dev server sends the
// headers itself (metro.config.js), so it never needs this.
if (typeof window === 'undefined') {
  self.addEventListener('install', () => self.skipWaiting());
  self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
  self.addEventListener('fetch', (e) => {
    const r = e.request;
    if (r.cache === 'only-if-cached' && r.mode !== 'same-origin') return;
    if (new URL(r.url).origin !== self.location.origin) return; // Supabase etc. go straight through
    e.respondWith(
      fetch(r).then((res) => {
        if (res.status === 0) return res;
        const h = new Headers(res.headers);
        h.set('Cross-Origin-Embedder-Policy', 'require-corp');
        h.set('Cross-Origin-Opener-Policy', 'same-origin');
        h.set('Cross-Origin-Resource-Policy', 'same-origin');
        return new Response(res.body, { status: res.status, statusText: res.statusText, headers: h });
      }),
    );
  });
} else if (window.crossOriginIsolated) {
  sessionStorage.removeItem('coi-reloaded');
} else if ('serviceWorker' in navigator && window.isSecureContext) {
  navigator.serviceWorker.register(document.currentScript.src).then(() =>
    navigator.serviceWorker.ready.then(() => {
      if (sessionStorage.getItem('coi-reloaded')) return; // tried once already: don't loop
      sessionStorage.setItem('coi-reloaded', '1');
      window.location.reload();
    }),
  );
}
