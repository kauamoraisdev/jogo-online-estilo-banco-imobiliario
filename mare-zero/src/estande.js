/* Mobilia do estande de treino. Nao ha arquivo novo: recorta moveis que ja existem na oficina (com a luz assada deles) e repete nas laterais do estande; so aparece durante o treino, entao a partida nao paga nada. Tudo fica fora das pistas e depois do balcao, onde o jogador nao chega. Dono: diretor.
   Estande.mostra(sim) */
import * as THREE from 'three';
import { J } from './base.js';
import { Mapa } from './mapa.js';
/* [x0,y0,z0, x1,y1,z1 da caixa de recorte na oficina], depois onde o centro vai no estande [x, z, meia volta?] */
const PECAS = [
  [[-1.75, -.01, 11.7, -.05, 1.6, 13.1], [-9.6, 33.05], [9.9, 26.9]],
  [[-9.65, -.01, 13.4, -8.15, 1.5, 15.0], [-11.9, 33.1, 1], [1.2, 33.1], [7.6, 26.95, 1]],
  [[4.3, -.01, 1.18, 5.5, 2.3, 2.0], [-7.4, 26.5], [-1.2, 26.5]],
  [[13.0, -.01, 1.3, 15.4, 1.1, 2.0], [-4.3, 26.55], [-3.2, 33.4, 1], [11.2, 33.4, 1]],
  [[18.95, -.01, 6.6, 19.75, 1.3, 7.95], [3.4, 26.85], [-6.2, 33.2]],
  [[15.5, -.01, 10.2, 16.95, 1.0, 11.6], [5.6, 33.0], [12.4, 27.0]],
  [[-7.75, -.01, 2.5, -6.25, 1.75, 3.9], [-11.6, 26.95], [4.6, 27.0, 1], [8.6, 33.05]]];
let g = null;
function recorta(m, c) { // triangulos inteiros dentro da caixa
  const p = m.geometry.attributes.position, ix = m.geometry.index, k = m.scale.x, d = [], f = i => { const x = p.getX(i) * k, y = p.getY(i) * k, z = p.getZ(i) * k; return x > c[0] && y > c[1] && z > c[2] && x < c[3] && y < c[4] && z < c[5]; }; if (!ix) return d;
  for (let t = 0; t < ix.count; t += 3) { const a = ix.getX(t), b = ix.getX(t + 1), e = ix.getX(t + 2); if (f(a) && f(b) && f(e)) d.push(a, b, e); } return d;
}
function copia(a, ids, muda) { const A = a.array, n = a.itemSize, s = a.isInterleavedBufferAttribute ? a.data.stride : n, o = a.isInterleavedBufferAttribute ? a.offset : 0, B = a.isInterleavedBufferAttribute ? a.data.array : A, r = new B.constructor(ids.length * 4); ids.forEach((i, q) => { for (let j = 0; j < n; j++) r[q * 4 + j] = B[i * s + o + j]; }); muda?.(r); return [r, n, a.normalized]; }
function letreiro(t) { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#123844'; x.fillRect(0, 0, 256, 128); x.strokeStyle = '#c9c6b8'; x.lineWidth = 5; x.strokeRect(9, 9, 238, 110); x.fillStyle = '#e9e5d6'; x.font = '700 84px "Barlow Condensed", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, 128, 69); const r = new THREE.CanvasTexture(c); r.colorSpace = THREE.SRGBColorSpace; r.anisotropy = 4; return r; }
function monta() {
  g = new THREE.Group(); const sombra = []; if (!Mapa.malhas.length) return;
  for (const m of Mapa.malhas) {
    const [fam, reg, lm] = m.name.split('-'); if (reg !== 'oficina' || !['metal', 'props', 'parede'].includes(fam)) continue; const k = m.scale.x, at = m.geometry.attributes, partes = [];
    for (const [c, ...onde] of PECAS) { const ids = recorta(m, c); if (!ids.length) continue; const cx = (c[0] + c[3]) / 2, cz = (c[2] + c[5]) / 2; for (const [x, z, v] of onde) partes.push({ ids, x, z, cx, cz, s: v ? -1 : 1 }); } if (!partes.length) continue;
    const q = 32767 / k, geo = new THREE.BufferGeometry(), tot = partes.reduce((n, p) => n + p.ids.length, 0);
    for (const nome in at) { let vira = null, n = 0, norm = false, o = 0; for (const p of partes) { const [r, tam, nz] = copia(at[nome], p.ids, a => { if (nome === 'position') for (let i = 0; i < a.length; i += 4) { a[i] = Math.round((a[i] / q - p.cx) * p.s * q + p.x * q); a[i + 2] = Math.round((a[i + 2] / q - p.cz) * p.s * q + p.z * q); } else if (nome === 'normal' && p.s < 0) for (let i = 0; i < a.length; i += 4) { a[i] = -a[i]; a[i + 2] = -a[i + 2]; } }); vira ||= new r.constructor(tot * 4); vira.set(r, o); o += r.length; n = tam; norm = nz; } const b = new THREE.InterleavedBuffer(vira, 4); geo.setAttribute(nome, new THREE.InterleavedBufferAttribute(b, n, 0, norm)); }
    const r = Mapa.malhas.find(a => a.name.startsWith(fam + '-treino')), n = new THREE.Mesh(geo, fam === 'parede' ? Mapa.malhas.find(a => a.name === fam + '-treino-' + lm)?.material || m.material : r?.material || m.material); n.scale.copy(m.scale); n.receiveShadow = true; n.renderOrder = m.renderOrder; g.add(n);
  }
  /* sombra de contato e placas de distancia */
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), d = x.createRadialGradient(32, 32, 8, 32, 32, 32); d.addColorStop(0, 'rgba(0,0,0,.72)'); d.addColorStop(.55, 'rgba(0,0,0,.42)'); d.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = d; x.fillRect(0, 0, 64, 64); for (const [b, ...onde] of PECAS) for (const [px, pz] of onde) sombra.push([px, pz, (b[3] - b[0]) * 1.3, (b[5] - b[2]) * 1.35]);
  const s = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), sombra.length), M = new THREE.Matrix4(); sombra.forEach(([px, pz, l, p], i) => s.setMatrixAt(i, M.makeScale(l, 1, p).setPosition(px, .012, pz))); s.frustumCulled = false; s.renderOrder = 4; g.add(s);
  for (const [px, t] of [[-5.4, '10 m'], [4.6, '20 m'], [13.9, '30 m']]) for (const pz of [26.75, 33.25]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(1.1, .55), new THREE.MeshBasicMaterial({ map: letreiro(t), color: 0x8f8f8f })); p.position.set(px, 3.1, pz); p.rotation.y = -Math.PI / 2; g.add(p); }
}
export const Estande = { mostra(sim) { if (sim && !g) try { monta(); } catch (e) { console.warn('estande', e.message); g = new THREE.Group(); } if (g && !g.parent) J.cena?.add(g); if (g) g.visible = !!sim; } };
