/* SunuPermis — service worker : cache des pages et ressources statiques. */
"use strict";

const CACHE_NAME = "sunupermis-v54";
const CORE_ASSETS = [
  "/",
  "index.html",
  "permis.html",
  "code-route.html",
  "priorites.html",
  "conduire.html",
  "manoeuvres.html",
  "videotheque.html",
  "quiz.html",
  "examen.html",
  "progression.html",
  "glossaire.html",
  "conseils-examen.html",
  "carte-senegal.html",
  "espace-auto-ecole.html",
  "profil.html",
  "compte.html",
  "admin.html",
  "offres.html",
  "css/style.css",
  "css/pages-experience.css",
  "js/main.js",
  "js/theme.js",
  "js/layout.js",
  "js/pwa-install.js",
  "js/compte.js",
  "js/i18n.js",
  "js/data-panneaux.js",
  "js/data-balises.js",
  "js/data-quiz.js",
  "js/data-videos.js",
  "js/data-glossaire.js",
  "js/data-manoeuvres.js",
  "js/data-villes.js",
  "js/data-auto-ecoles.js",
  "js/auto-ecole-portal.js",
  "js/signs.js",
  "js/quiz.js",
  "js/exam.js",
  "js/progress.js",
  "js/progress-sync.js",
  "js/api.js",
  "js/raoul-chat.js",
  "js/voice-assistant.js",
  "js/admin.js",
  "js/sign-learning.js",
  "assets/icon-192.svg",
  "assets/icon-512.svg",
  "manifest.json"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.all(
        CORE_ASSETS.map((asset) =>
          cache.add(asset).catch((error) => {
            console.warn("[SunuPermis] Ressource non mise en cache :", asset, error);
            return null;
          })
        )
      )
    )
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;

  const cachedResponse = caches.match(request);
  const networkResponse = fetch(request).then((response) => {
    if (response && response.ok) {
      const copy = response.clone();
      caches
        .open(CACHE_NAME)
        .then((cache) => cache.put(request, copy))
        .catch(() => {});
    }
    return response;
  });

  event.waitUntil(
    networkResponse.then(
      () => undefined,
      () => undefined
    )
  );

  event.respondWith(
    (async () => {
      const cached = await cachedResponse;
      if (cached) return cached;
      try {
        return await networkResponse;
      } catch (error) {
        if (request.mode === "navigate") {
          const fallback = await caches.match("index.html");
          if (fallback) return fallback;
        }
        return new Response("", {
          status: 503,
          statusText: "Service Unavailable"
        });
      }
    })()
  );
});
