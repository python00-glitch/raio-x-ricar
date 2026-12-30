// Estado do app e pequenas ajudas usadas por todas as telas.
import { D, nomeCarro, anosCarro } from './dados.js';
export const ZAP = '5531995558034', ZAP_TEXTO = '(31) 99555-8034';
export const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const S = { placa: '', digitada: null, trocando: false, m: null, vid: null, ano: null, motor: null, fav: [], pct: 50, rad: 0, rota: '', visao: 0, f: {}, fabPeca: '', aberta: true, ok: false };
const GUARDA = 'raiox-ricar-2';
export const guardar = () => { try { localStorage.setItem(GUARDA, JSON.stringify({ placa: S.placa, vid: S.vid, ano: S.ano, motor: S.motor, fav: S.fav })); } catch { /* sem armazenamento */ } };
export const ler = () => { try { return JSON.parse(localStorage.getItem(GUARDA)) || {}; } catch { return {}; } };
export const carroAtual = () => { const v = D.v?.get(S.vid); return v ? { v, ano: S.ano, motor: S.motor } : null; };
export const zapLink = t => `https://wa.me/${ZAP}?text=${encodeURIComponent(t)}`;
export const titulo = v => `${D.m.get(v.m).nome} ${nomeCarro(v)}`;
export const quando = c => String(c.ano || anosCarro(c.v));
const tr = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
export const IC = {
  inicio: tr('<path d="M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>'), carro: tr('<path d="M4 16v-4l2-5a2 2 0 0 1 2-1h8a2 2 0 0 1 2 1l2 5v4M3 16h18v2.500H3zM7 12.500h10"/>'),
  buscar: tr('<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.500 15.500 21 21"/>'), favoritos: tr('<path d="m12 3.500 2.600 5.400 5.900.8-4.300 4.100 1 5.900-5.200-2.800-5.200 2.800 1-5.900L3.500 9.700l5.900-.8z"/>'),
  menu: tr('<path d="M4 7h16M4 12h16M4 17h16"/>'), volta: tr('<path d="m14.500 5-7 7 7 7"/>'), fechar: tr('<path d="m6 6 12 12M18 6 6 18"/>'), filtro: tr('<path d="M4 7h16M7 12h10M10 17h4"/>'), enviar: tr('<path d="M12 15V4M8 7.500 12 4l4 3.500M5 13v5a1.500 1.500 0 0 0 1.500 1.500h11A1.500 1.500 0 0 0 19 18v-5"/>'),
};
