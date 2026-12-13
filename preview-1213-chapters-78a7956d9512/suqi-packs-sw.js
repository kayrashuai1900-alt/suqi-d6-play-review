'use strict';

const cacheName = 'suqi-verified-packs-v1';
const scope = new URL(self.registration.scope);
const parent = new URL('../', scope);
const scopeDirectory = scope.pathname.split('/').filter(Boolean).pop() || '';
const sharedAssets = /^preview(?:-[a-z0-9_-]+)?$/.test(scopeDirectory);
const digestPattern = /^[0-9a-f]{64}$/;
const registrationDigest = new URL(self.location.href).searchParams.get('wasm') || '';
const writes = new Map();

self.addEventListener('install', event => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));

self.addEventListener('fetch', event => {
    const asset = identify(event.request);
    if (!asset) return;

    const delivery = load(event.request, asset);
    event.respondWith(delivery.then(({response}) => response));
    event.waitUntil(delivery.then(({stored}) => stored).catch(() => {}));
});

function identify(request) {
    if (request.method !== 'GET' || request.mode === 'navigate' || request.headers.has('range')) return null;
    const url = new URL(request.url);
    if (url.origin !== scope.origin) return null;

    const roots = sharedAssets ? [scope, parent] : [scope];
    for (const root of roots) {
        if (!url.pathname.startsWith(root.pathname)) continue;
        const path = url.pathname.slice(root.pathname.length);
        const chunk = /^content\/[a-z0-9_-]+-([0-9a-f]{20})\.pck$/.exec(path);
        const startup = root === scope && /^love-([0-9a-f]{12})\.pck$/.exec(path);
        if (chunk || startup) {
            return {key: new URL(path, root).href, digest: (chunk || startup)[1]};
        }
        if (path === 'index.wasm') {
            const digest = url.searchParams.has('suqi-wasm') ? url.searchParams.get('suqi-wasm') : registrationDigest;
            if (!digestPattern.test(digest)) return null;
            const key = new URL(path, root);
            key.searchParams.set('suqi-wasm', digest);
            return {key: key.href, digest};
        }
    }
    return null;
}

async function load(request, asset) {
    const cache = await caches.open(cacheName).catch(() => null);
    if (!cache) return {response: await fetch(request)};

    // A concurrent request for the same immutable response waits for that store.
    // The first response still streams immediately to Godot.
    while (true) {
        const cached = await cache.match(asset.key).catch(() => null);
        if (cached) return {response: cached};
        const pending = writes.get(asset.key);
        if (!pending) break;
        await pending;
    }

    const delivery = fetch(request).then(response => {
        const stored = response.status === 200 && !response.redirected
            ? verifyAndStore(cache, asset, response.clone()) : undefined;
        return {response, stored};
    });
    const pending = delivery.then(({stored}) => stored).catch(() => {}).finally(() => writes.delete(asset.key));
    writes.set(asset.key, pending);
    return delivery;
}

async function verifyAndStore(cache, asset, response) {
    try {
        const bytes = await response.arrayBuffer();
        const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
        const actual = Array.from(hash, value => value.toString(16).padStart(2, '0')).join('');
        if (!actual.startsWith(asset.digest)) return;

        const headers = new Headers(response.headers);
        // The response body is already decoded by Fetch. Cache the bytes with
        // matching metadata even when the origin compressed the wire response.
        headers.delete('Content-Encoding');
        headers.set('Content-Length', String(bytes.byteLength));
        await cache.put(asset.key, new Response(bytes, {status: 200, headers}));
    } catch (_) {
        // Cache failures must leave the network download usable.
    }
}
