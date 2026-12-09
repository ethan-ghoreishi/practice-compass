import { cleanupOutdatedCaches, createHandlerBoundToURL, matchPrecache, precacheAndRoute } from 'workbox-precaching';
import { NavigationRoute, registerRoute } from 'workbox-routing';

// ---------------------------------------------------------------------------
// The app's service worker (built by vite-plugin-pwa's injectManifest into
// sw.js): the precache, offline navigation and SKIP_WAITING the generated
// worker always had, plus ONE answer — the release it carries. That answer is
// the build stamp compiled into THIS worker's own bytes, beside the precache it
// installs, so a page can ask the exact worker waiting behind it which release
// it would serve (src/components/appUpdate.ts). A re-installed worker of the
// same release — the same app with different worker bytes — answers the same.
// ---------------------------------------------------------------------------

declare const self: {
  __WB_MANIFEST: Parameters<typeof precacheAndRoute>[0];
  skipWaiting(): Promise<void>;
  addEventListener(type: 'message', listener: (event: MessageEvent & { waitUntil(promise: Promise<unknown>): void }) => void): void;
};

self.addEventListener('message', (event) => {
  const type = (event.data as { type?: unknown } | null)?.type;
  if (type === 'SKIP_WAITING') void self.skipWaiting();
  else if (type === 'RELEASE') event.ports[0]?.postMessage(__APP_VERSION__);
  else if (type === 'HAS_ROUTE' && event.ports[0]) {
    const assets = event.data.assets as string[];
    const check = Promise.all(['index.html', ...assets].map((asset) => matchPrecache(asset)));
    event.waitUntil(check.then(
      (responses) => event.ports[0].postMessage(responses.every((response) => response?.ok)),
      () => event.ports[0].postMessage(false),
    ));
  }
});

precacheAndRoute(self.__WB_MANIFEST);
cleanupOutdatedCaches();
registerRoute(new NavigationRoute(createHandlerBoundToURL('index.html')));
