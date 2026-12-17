// Service worker: página offline e avisos (Web Push).
const CACHE = "seudia-v2";
const OFFLINE_URL = "/offline.html";

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.add(OFFLINE_URL)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))),
      )
      .then(() => self.clients.claim()),
  );
});

// Só navegações: se a rede falhar, mostra a página offline.
// Nada de dados do app é guardado em cache (há dinheiro no meio).
self.addEventListener("fetch", (event) => {
  if (event.request.mode !== "navigate") return;
  event.respondWith(fetch(event.request).catch(() => caches.match(OFFLINE_URL)));
});

// Aviso chegou: mostra na tela. O texto vem pronto do servidor.
self.addEventListener("push", (event) => {
  let dados = {};
  try {
    dados = event.data ? event.data.json() : {};
  } catch {
    dados = { body: event.data ? event.data.text() : "" };
  }
  const titulo = dados.title || "Seu Dia";
  event.waitUntil(
    self.registration.showNotification(titulo, {
      body: dados.body || "",
      icon: "/icons/icon-192.png",
      badge: "/icons/icon-192.png",
      tag: dados.tag || undefined,
      data: { url: dados.url || "/" },
    }),
  );
});

// Toque no aviso: abre (ou traz para frente) o app na tela certa.
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const alvo = new URL(event.notification.data?.url || "/", self.location.origin).href;
  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((janelas) => {
        for (const j of janelas) {
          if (j.url.startsWith(self.location.origin) && "focus" in j) {
            return j.focus().then((f) => ("navigate" in f ? f.navigate(alvo) : f));
          }
        }
        return self.clients.openWindow(alvo);
      }),
  );
});
