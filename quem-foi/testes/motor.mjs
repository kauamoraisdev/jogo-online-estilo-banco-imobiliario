/* Carrega mapa, regras e maquina no Node. Sem mapa.js usa a planta inventada dos testes da animacao. */
import fs from 'fs'; import path from 'path'; import vm from 'vm'; import { createRequire } from 'module'; import { JOGO, AQUI } from './ajuda.mjs';
const rq = createRequire(import.meta.url), f = path.join(JOGO, 'mapa.js'), real = fs.existsSync(f);
if (real) { const m = rq(f); globalThis.Mapa = globalThis.Mapa || m; } else { const w = {}; vm.runInNewContext(fs.readFileSync(path.join(AQUI, 'anim-mapa.js'), 'utf8'), { window: w, Math, String }); globalThis.Mapa = w.Mapa; }
export const Mapa = globalThis.Mapa, mapaReal = real, Regras = rq(path.join(JOGO, 'regras.js'));
const q = path.join(JOGO, 'maquina.js'); export const temMaquina = fs.existsSync(q); if (temMaquina) { const m = rq(q); globalThis.Maquina = globalThis.Maquina || m; } export const Maquina = globalThis.Maquina;
/* acaso com semente, para repetir um erro */
export const semente = s => { let a = s >>> 0; return n => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = (t + Math.imul(t ^ t >>> 7, 61 | t)) ^ t; return Math.floor(((t ^ t >>> 14) >>> 0) / 4294967296 * n); }; };
export const mesa = (n, bot = false, pulo = 0) => Array.from({ length: n }, (_, i) => ({ id: 'p' + i, nome: 'P' + i, b: (i + pulo) % 8, bot }));
export const copia = o => JSON.parse(JSON.stringify(o));
if (!real) console.log('(mapa.js ainda nao existe: usando planta inventada)');
