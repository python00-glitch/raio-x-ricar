// Grava uma página que tem window.quadro(t). Uso: node gravar.mjs URL LARGURA ALTURA FPS INICIO FIM SAIDA(.mp4|.webp|.png) [navegadores=1]
import { spawn } from 'child_process'; import fs from 'fs'; import os from 'os'; import path from 'path';
const [, , url, W, H, FPS, A, B, saida, N = 1] = process.argv, fps = +FPS, n0 = Math.round(+A * fps), n1 = Math.round(+B * fps), dorme = ms => new Promise(r => setTimeout(r, ms));
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe'].find(f => fs.existsSync(f));
async function abrir(k) {
  const porta = 9400 + Math.floor(Math.random() * 500), ud = fs.mkdtempSync(path.join(os.tmpdir(), 'grava')); const p = spawn(EDGE, ['--headless=new', `--remote-debugging-port=${porta}`, `--user-data-dir=${ud}`, '--no-first-run', '--hide-scrollbars', '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--force-color-profile=srgb', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--disable-features=CalculateNativeWinOcclusion', 'about:blank'], { stdio: 'ignore' });
  let v; for (let i = 0; i < 60 && !v; i++) { await dorme(250); try { v = await (await fetch(`http://127.0.0.1:${porta}/json/version`)).json(); } catch { /* ainda abrindo */ } }
  const t = await (await fetch(`http://127.0.0.1:${porta}/json/new?about:blank`, { method: 'PUT' })).json(), ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r); let id = 0; const esp = new Map();
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id) { esp.get(d.id)?.(d.result || d.error); esp.delete(d.id); } else if (d.method === 'Runtime.exceptionThrown') console.log('ERRO', d.params.exceptionDetails.exception?.description?.slice(0, 500)); else if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') console.log('console', d.params.args.map(a => a.value || a.description).join(' ').slice(0, 300)); };
  const c = (method, params = {}) => new Promise(r => { const n = ++id; esp.set(n, r); ws.send(JSON.stringify({ id: n, method, params })); });
  await c('Page.enable'); await c('Runtime.enable'); await c('Emulation.setDeviceMetricsOverride', { width: +W, height: +H, deviceScaleFactor: 1, mobile: false }); await c('Emulation.setFocusEmulationEnabled', { enabled: true }); await c('Page.bringToFront'); await c('Page.navigate', { url });
  const js = async e => { const x = await c('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); if (x.exceptionDetails) throw new Error(x.exceptionDetails.exception?.description || x.exceptionDetails.text); return x.result?.value; };
  for (let i = 0; i < 160; i++) { await dorme(250); if (await js('!!window.quadro')) break; if (i === 159) throw new Error('a página não ficou pronta'); }
  return { js, foto: async () => { for (let v = 0; v < 6; v++) { const x = await Promise.race([c('Page.captureScreenshot', { format: 'png', optimizeForSpeed: true }), dorme(5000)]); if (x?.data) return Buffer.from(x.data, 'base64'); console.log('captura travou, tentando de novo'); await c('Page.bringToFront'); } throw new Error('captura travada'); }, fim: async () => { ws.close(); p.kill(); await dorme(400); try { fs.rmSync(ud, { recursive: true, force: true }); } catch { /* o sistema limpa depois */ } } };
}
const t0 = Date.now(); let feitos = 0; const gasto = [0, 0];
async function parte(k, a, b, arq) {
  const nav = await abrir(k); const ff = /\.png$/.test(arq) ? null : spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'png', '-i', '-', '-c:v', 'libx264', '-preset', 'fast', '-crf', '12', '-pix_fmt', 'yuv444p', arq], { stdio: ['pipe', 'inherit', 'inherit'] });
  try { for (let i = a; i < b; i++) { const q0 = Date.now(); await nav.js(`quadro(${i / fps})`); const q1 = Date.now(), f = await nav.foto(); gasto[0] += q1 - q0; gasto[1] += Date.now() - q1; if (!ff) fs.writeFileSync(arq, f); else if (!ff.stdin.write(f)) await new Promise(r => ff.stdin.once('drain', r)); if (++feitos % 30 === 0) console.log(feitos, 'de', n1 - n0, Math.round((Date.now() - t0) / 1000) + 's', 'desenho', Math.round(gasto[0] / feitos), 'ms, captura', Math.round(gasto[1] / feitos), 'ms'); } } finally { await nav.fim(); }
  if (ff) { ff.stdin.end(); await new Promise(r => ff.on('close', r)); }
}
if (/,/.test(A)) { const nav = await abrir(0); let i = 0; for (const t of A.split(',')) { await nav.js(`quadro(${+t})`); fs.writeFileSync(saida.replace('.png', `_${String(i++).padStart(2, '0')}.png`), await nav.foto()); } await nav.fim(); }      // vários instantes: folha de prova
else if (/\.png$/.test(saida)) await parte(0, n0, n0 + 1, saida);
else {
  const q = Math.min(+N, n1 - n0), arqs = [...Array(q)].map((_, k) => `${saida}.p${k}.mp4`), corte = k => n0 + Math.round((n1 - n0) * k / q); await Promise.all(arqs.map((a, k) => parte(k, corte(k), corte(k + 1), a)));
  const lista = `${saida}.txt`; fs.writeFileSync(lista, arqs.map(a => `file '${path.resolve(a).replace(/\\/g, '/')}'`).join('\n')); await new Promise(r => spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', lista, '-c', 'copy', saida], { stdio: 'inherit' }).on('close', r)); [...arqs, lista].forEach(f => fs.unlinkSync(f));
}
console.log('pronto', saida, Math.round((Date.now() - t0) / 1000) + 's'); process.exit(0);
