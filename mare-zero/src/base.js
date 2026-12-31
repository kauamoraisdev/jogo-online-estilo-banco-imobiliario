/* Coisas que todo modulo usa: eventos (E), estado do jogo (J) e utilidades. Nenhum modulo importa outro modulo "de cima". */
import * as THREE from 'three';
export const E = { m: new Map(), on(n, f) { (this.m.get(n) || this.m.set(n, []).get(n)).push(f); return f; }, emit(n, d) { for (const f of this.m.get(n) || []) try { f(d); } catch (e) { console.error('evento', n, e); } } };
export const pega = (k, p) => { try { const v = JSON.parse(localStorage.getItem('mz-' + k)); return v ?? p; } catch { return p; } };
export const guarda = (k, v) => { try { localStorage.setItem('mz-' + k, JSON.stringify(v)); } catch {} };
export const toque = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window;
const Q = new URLSearchParams(location.search);
/* op = preferencias do jogador (salvas); qual = nivel grafico em uso: ver NIV em render.js */
export const J = {
  fase: 'menu', t: 0, dt: 0, quadro: 0, atores: new Map(), eu: null, dono: true, online: false, q: Q,
  op: { nome: '', sens: 1, sensY: 1, sensMira: .75, sensLuneta: .75, sensGiro: 1, tremor: false, acelera: true, inverte: false, segura: { mira: false, agacha: false }, fov: 74, qualidade: 'auto', som: 1, musica: .5, giro: 0, canhoto: false, ajuda: true, arma1: 'serra4', arma2: 'cais9', skins: {}, vibra: true, reduz: false, floreio: true, contraste: false, brilho: 1, volAmb: .8, volInt: .7, volVoz: 1, fpsMax: 0, ...pega('op', {}) },
  qual: Q.get('q') || 'equilibrado', cena: null, camera: null, render: null
};
export const salvaOp = () => { guarda('op', J.op); E.emit('opcoes', J.op); };
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const lim = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t;
/* aproximacao suave que independe do fps: k = velocidade (1/s) */
export const suave = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt);
export const ang = a => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
export const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a), um = n => Math.floor(Math.random() * n), sorte = l => l[um(l.length)];
export const dirDe = (yaw, pitch, v = V()) => v.set(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));
