/* Faz o app abrir sem internet: guarda uma cópia dos arquivos no aparelho.
   Com internet, sempre busca a versão mais nova; sem internet, usa a cópia guardada.
   As manchetes e os textos não passam por aqui: ficam salvos pelo próprio app. */
var CACHE = 'noticias-arquivos-v4';
var FILES = ['./', 'index.html', 'css/style.css', 'manifest.webmanifest', 'icons/icon-180.png', 'icons/icon-192.png',
  'js/app.js', 'js/config.js', 'js/texto.js', 'js/tempo.js', 'js/secoes.js', 'js/fontes-padrao.js', 'js/cartao.js', 'js/itens.js', 'js/rss2json.js', 'js/descobrir.js',
  'js/store.js', 'js/dom.js', 'js/tela-noticias.js', 'js/tela-leituras.js', 'js/tela-fontes.js'];

self.addEventListener('install', function (ev) {
  ev.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES.map(function (f) { return new Request(f, { cache: 'no-cache' }); })); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (ev) {
  ev.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (ev) {
  var req = ev.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  ev.respondWith(
    // 'no-cache' obriga o navegador a conferir cada arquivo com o servidor. Sem isso, logo após
    // uma publicação ele mistura arquivos novos com antigos guardados e o app não abre.
    fetch(req, { cache: 'no-cache' }).then(function (res) {
      if (res && res.ok) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(req, copy); }); }
      return res;
    }).catch(function () {
      return caches.match(req, { ignoreSearch: true }).then(function (hit) { return hit || caches.match('index.html'); });
    })
  );
});
