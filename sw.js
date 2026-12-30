// Guarda o app no aparelho para abrir rápido e funcionar sem internet.
// A versão muda sozinha com `python ferramentas/versao.py`; rode sempre que mexer em js, css ou data.
const V = 'raiox-255be0bb';
const BASE = V + '-base', PESADO = V + '-pesado';
// Fotos, fichas por montadora e carros em 3D ocupam muito: ficam só os últimos usados.
const LIMITES = [[/\/img\/cat\//, 45], [/\/modelos\//, 12], [/\/data\/cat\//, 14]];

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('raiox-') && n !== BASE && n !== PESADO).map(n => caches.delete(n)))).then(() => clients.claim())));

async function enxuga(c, [parte, max]) {
  const l = (await c.keys()).filter(r => parte.test(new URL(r.url).pathname));
  await Promise.all(l.slice(0, Math.max(0, l.length - max)).map(r => c.delete(r)));
}

self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const limite = LIMITES.find(l => l[0].test(u.pathname));
  e.respondWith((async () => {
    const c = await caches.open(limite ? PESADO : BASE);
    // a página inicial tenta a internet primeiro, para receber a versão nova; sem sinal, abre a guardada
    if (e.request.mode === 'navigate') {
      try { const r = await fetch(e.request); if (r.ok) c.put(e.request, r.clone()); return r; } catch (erro) { for (const q of [e.request, './', './index.html']) { const tem = await c.match(q, { ignoreSearch: true }); if (tem) return tem; } throw erro; }
    }
    const tem = await c.match(e.request.url); if (tem) return tem;      // endereço exato: com ignoreSearch o navegador relê o cofre inteiro
    const r = await fetch(e.request);
    if (r.status === 200) { const copia = r.clone(); e.waitUntil(c.put(e.request, copia).then(async () => limite && !await c.match('inteiro') && enxuga(c, limite)).catch(() => {})); }
    return r;
  })());
});
