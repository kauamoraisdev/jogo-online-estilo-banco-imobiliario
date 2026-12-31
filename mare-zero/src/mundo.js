/* O mapa: carrega visual + colisao, responde raios, anda capsulas e acha caminho.
   Arquivos em dados/mapa/: visual.glb, colisao.glb (nome da malha = material: concreto_*, metal_*, madeira_*, terra_*, vidro_*...), mapa.json {spawns:[[[x,y,z,yaw],...],[...]], sol:[x,y,z], ...}. Sem arquivos usa o mapa de blocos. */
import * as THREE from 'three';
import { gltf } from './carrega.js';
import { MeshBVH } from 'three-mesh-bvh';
import { J, V, lim } from './base.js';
import { FIS } from './config.js';
import { Mapa } from './mapa.js';
export const MATS = ['concreto', 'metal', 'madeira', 'terra', 'vidro', 'areia', 'agua', 'tijolo', 'tecido'];
const BLOCOS = [ // greybox: [material, cx,cy,cz, lx,ly,lz]
  ['concreto', 0, -.5, 0, 60, 1, 46], ['tijolo', 0, 3, -23.5, 60, 7, 1], ['tijolo', 0, 3, 23.5, 60, 7, 1], ['tijolo', -30.5, 3, 0, 1, 7, 48], ['tijolo', 30.5, 3, 0, 1, 7, 48],
  ['concreto', -7, 2, -4, .4, 4, 12], ['concreto', 7, 2, 4, .4, 4, 12], ['concreto', -3, 2, -10, 8.4, 4, .4], ['concreto', 3, 2, 10, 8.4, 4, .4], ['concreto', -5, 2, 8, 4, 4, .4], ['concreto', 5, 2, -8, 4, 4, .4], ['metal', 0, 1.3, 0, 2.4, 2.6, 6],
  ['metal', -18, 1.3, -14, 6, 2.6, 2.4], ['metal', 18, 1.3, 14, 6, 2.6, 2.4], ['metal', -16, 1.3, 13, 2.4, 2.6, 6], ['metal', 16, 1.3, -13, 2.4, 2.6, 6], ['madeira', -12, .6, 3, 1.2, 1.2, 1.2], ['madeira', 12, .6, -3, 1.2, 1.2, 1.2], ['areia', -20, .55, 0, .8, 1.1, 4], ['areia', 20, .55, 0, .8, 1.1, 4], ['madeira', -3, .6, -16, 1.6, 1.2, 1.2], ['madeira', 3, .6, 16, 1.6, 1.2, 1.2], ['concreto', -12, .5, -18, 5, 1, .5], ['concreto', 12, .5, 18, 5, 1, .5]];
export const Mundo = {
  grupo: new THREE.Group(), bvh: null, mat: null, dados: null, sol: V(-.45, .8, .38).normalize(), pronto: false,
  async carrega(prog = () => {}) {
    let col, vis, dados;
    if (!J.q.has('blocos')) try { dados = await (await fetch('dados/mapa/mapa.json')).json(); col = (await gltf('dados/mapa/colisao.glb')).scene; prog(.2); vis = (await gltf('dados/mapa/visual.glb', e => e.total && prog(.2 + .7 * e.loaded / e.total))).scene; } catch (e) { console.warn('sem mapa, usando blocos', e.message); col = vis = null; }
    if (!col) { this.blocos = true; col = new THREE.Group(); for (const [m, x, y, z, a, b, c] of BLOCOS) { const o = new THREE.Mesh(new THREE.BoxGeometry(a, b, c), new THREE.MeshStandardMaterial({ color: { concreto: '#8d8f90', metal: '#4d6a7d', madeira: '#8a6a45', areia: '#b59c6c', tijolo: '#8b5a48' }[m], roughness: .85 })); o.position.set(x, y, z); o.name = m; o.castShadow = o.receiveShadow = true; col.add(o); } vis = col.clone(); dados = { spawns: [[[-27, 0, -8, -1.57], [-27, 0, -3, -1.57], [-27, 0, 3, -1.57], [-27, 0, 8, -1.57], [-24, 0, -18, -1.57], [-24, 0, 18, -1.57]], [[27, 0, -8, 1.57], [27, 0, -3, 1.57], [27, 0, 3, 1.57], [27, 0, 8, 1.57], [24, 0, -18, 1.57], [24, 0, 18, 1.57]]] }; }
    this.dados = dados; if (!this.blocos) await Mapa.monta(vis, dados); if (dados.sol) this.sol.fromArray(dados.sol).normalize(); this.grupo.add(vis); this.visual = vis; this.montaColisao(col); this.montaNav(); this.pronto = true; prog(1);
  },
  montaColisao(col) {
    col.updateMatrixWorld(true); const pos = [], idx = [], mat = [], v = V(); let b = 0;
    col.traverse(o => { if (!o.isMesh) return; const nome = (o.name || o.parent.name || '').toLowerCase(), m = Math.max(0, MATS.findIndex(x => nome.startsWith(x))), g = o.geometry, p = g.attributes.position; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); pos.push(v.x, v.y, v.z); mat.push(m); } if (g.index) for (let i = 0; i < g.index.count; i++) idx.push(b + g.index.getX(i)); else for (let i = 0; i < p.count; i++) idx.push(b + i); b += p.count; });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); this.geo = g; this.mat = Uint8Array.from(mat); this.bvh = new MeshBVH(g, { targetLeafSize: 6 }); g.computeBoundingBox(); this.caixa = g.boundingBox;
  },
  /* primeiro ponto atingido: {p, n, dist, mat} ou null */
  raio(o, d, max = 200) { ray.origin.copy(o); ray.direction.copy(d); const r = this.bvh.raycastFirst(ray, THREE.DoubleSide, 0, max); if (!r) return null; const n = r.face.normal; if (n.dot(d) > 0) n.negate(); return { p: r.point, n, dist: r.distance, mat: MATS[this.mat[r.face.a]] }; },
  visivel(a, b) { tv.subVectors(b, a); const d = tv.length(); if (d < .05) return true; ray.origin.copy(a); ray.direction.copy(tv.divideScalar(d)); return !this.bvh.raycastFirst(ray, THREE.DoubleSide, 0, d - .05); },
  solEm(p) { ray.origin.copy(p).addScaledVector(this.sol, .05); ray.direction.copy(this.sol); return this.bvh.raycastFirst(ray, THREE.DoubleSide, 0, 120) ? 0 : 1; },
  /* anda a capsula do ator (pos = pes). Atualiza a.pos, a.vel, a.chao, a.piso */
  anda(a, dt) {
    const n = Math.min(6, Math.max(1, Math.ceil(a.vel.length() * dt / .12))), h = dt / n, alt = a.agachado ? FIS.altAg : FIS.alt, r = FIS.raio; let chao = false;
    for (let k = 0; k < n; k++) {
      a.vel.y -= FIS.grav * h; a.pos.addScaledVector(a.vel, h); seg.start.set(a.pos.x, a.pos.y + r, a.pos.z); seg.end.set(a.pos.x, a.pos.y + alt - r, a.pos.z); cx.makeEmpty().expandByPoint(seg.start).expandByPoint(seg.end); cx.min.addScalar(-r); cx.max.addScalar(r); const y0 = seg.start.y, x0 = seg.start.x, z0 = seg.start.z;
      this.bvh.shapecast({ intersectsBounds: b => b.intersectsBox(cx), intersectsTriangle: t => { const d = t.closestPointToSegment(seg, tp, cp); if (d < r) { tv.subVectors(cp, tp); const l = tv.length(); if (l > 1e-6) { tv.multiplyScalar((r - d) / l); seg.start.add(tv); seg.end.add(tv); } } } });
      const dx = seg.start.x - x0, dy = seg.start.y - y0, dz = seg.start.z - z0, l = Math.hypot(dx, dy, dz); if (l > 1e-5) { a.pos.x += dx; a.pos.y += dy; a.pos.z += dz; const c = dy > Math.abs(h * a.vel.y * .25) && dy / l > .55; if (c) { chao = true; a.queda = -a.vel.y; a.vel.y = 0; } else { tv.set(dx / l, dy / l, dz / l); const e = a.vel.dot(tv); if (e < 0) a.vel.addScaledVector(tv, -e); } }
    }
    a.chao = chao; if (a.pos.y < -20) a.caiu = true;
  },
  piso(p) { const r = this.raio(tq.set(p.x, p.y + .4, p.z), BAIXO, 1.2); return r ? r.mat : 'concreto'; },
  spawn(time, atores) { // o ponto do time mais longe dos inimigos
    const l = time < 0 || this.dados.spawns.length < 2 ? this.dados.spawns.flat() : this.dados.spawns[time]; let m = l[0], mv = -1;
    for (const s of l) { let d = 99; for (const a of atores) if (a.vivo) { const e = Math.hypot(a.pos.x - s[0], a.pos.z - s[2]); d = Math.min(d, time >= 0 && a.time === time ? e * 4 + 3 : e); } d += Math.random() * 6; if (d > mv) { mv = d; m = s; } } return m;
  },
  /* ===== caminho: grade de pisos alcancaveis + A* ===== */
  montaNav() {
    const c = this.caixa, P = .5, nx = Math.ceil((c.max.x - c.min.x) / P), nz = Math.ceil((c.max.z - c.min.z) / P), cel = [], por = new Map(), o = V(), chave = (i, j) => i * 4096 + j;
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const x = c.min.x + (i + .5) * P, z = c.min.z + (j + .5) * P; let y = c.max.y + 1; for (let k = 0; k < 6; k++) { const r = this.raio(o.set(x, y, z), BAIXO, y - c.min.y + 1); if (!r) break; y = r.p.y - .06; if (r.n.y < .68) continue; if (this.raio(o.set(x, r.p.y + .1, z), CIMA, 1.7)) continue; let livre = true; for (const [a, b] of LADOS) for (const h of [.45, 1.3]) if (livre && this.raio(o.set(x, r.p.y + h, z), tv.set(a, 0, b), .4)) livre = false; if (!livre) continue; const q = { i: cel.length, x, y: r.p.y, z, v: [], g: 0, custo: 1 }; cel.push(q); const kk = chave(i, j); (por.get(kk) || por.set(kk, []).get(kk)).push(q); q.gi = i; q.gj = j; } }
    for (const q of cel) for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if (a || b) { const l = por.get(chave(q.gi + a, q.gj + b)); if (l) for (const s of l) if (Math.abs(s.y - q.y) < (a && b ? .5 : .42)) { if (a && b && !(por.has(chave(q.gi + a, q.gj)) && por.has(chave(q.gi, q.gj + b)))) continue; q.v.push(s); } }
    // so o que da pra alcancar a partir dos spawns
    const vis = new Set(), fila = []; this.cel = cel; for (const s of this.dados.spawns.flat()) { const q = this.perto(s[0], s[1], s[2]); if (q && !vis.has(q)) { vis.add(q); fila.push(q); } } while (fila.length) for (const s of fila.pop().v) if (!vis.has(s)) { vis.add(s); fila.push(s); }
    this.cel = [...vis]; this.cel.forEach((q, i) => { q.i = i; q.v = q.v.filter(s => vis.has(s)); q.custo = q.v.length < 8 ? 1.6 : 1; });
  },
  perto(x, y, z) { let m = null, d = 1e9; for (const q of this.cel) { const e = (q.x - x) ** 2 + (q.z - z) ** 2 + ((q.y - y) * 2) ** 2; if (e < d) { d = e; m = q; } } return m; },
  caminho(de, ate, lim2 = 6000) {
    const a = this.perto(de.x, de.y, de.z), b = this.perto(ate.x, ate.y, ate.z); if (!a || !b) return null; const n = this.cel.length; if (!this.G || this.G.length !== n) { this.G = new Float32Array(n); this.M = new Int32Array(n); this.R = new Int32Array(n); this.id = 0; } const id = ++this.id, G = this.G, M = this.M, R = this.R, h = [], H = q => Math.hypot(q.x - b.x, q.z - b.z), poe = (f, q) => { let i = h.length; h.push([f, q]); while (i) { const p = (i - 1) >> 1; if (h[p][0] <= f) break; h[i] = h[p]; i = p; h[i] = [f, q]; } }, tira = () => { const t = h[0], u = h.pop(); if (h.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= h.length) break; if (c + 1 < h.length && h[c + 1][0] < h[c][0]) c++; if (h[c][0] >= u[0]) break; h[i] = h[c]; i = c; } h[i] = u; } return t[1]; };
    G[a.i] = 0; M[a.i] = id; R[a.i] = -1; poe(H(a), a); let k = 0; while (h.length && k++ < lim2) { const q = tira(); if (q === b) break; for (const s of q.v) { const g = G[q.i] + Math.hypot(s.x - q.x, s.z - q.z) * s.custo; if (M[s.i] !== id || g < G[s.i] - 1e-4) { M[s.i] = id; G[s.i] = g; R[s.i] = q.i; poe(g + H(s), s); } } }
    if (M[b.i] !== id) return null; const c = []; for (let i = b.i; i >= 0; i = R[i]) c.push(this.cel[i]); c.reverse(); const l = [c[0]]; for (let i = 0; i < c.length - 1;) { let j = Math.min(c.length - 1, i + 14); for (; j > i + 1; j--) if (Math.abs(c[j].y - c[i].y) < .3 && this.reto(c[i], c[j])) break; l.push(c[j]); i = j; } return l.map(q => V(q.x, q.y, q.z));
  },
  reto(a, b) { const d = Math.hypot(b.x - a.x, b.z - a.z), nx = -(b.z - a.z) / d * .3, nz = (b.x - a.x) / d * .3; for (const s of [-1, 1]) for (const h of [.4, 1.2]) if (!this.visivel(tq.set(a.x + nx * s, a.y + h, a.z + nz * s), tu.set(b.x + nx * s, b.y + h, b.z + nz * s))) return false; return true; }
};
const ray = new THREE.Ray(), tv = V(), tp = V(), cp = V(), tq = V(), tu = V(), seg = new THREE.Line3(), cx = new THREE.Box3(), BAIXO = V(0, -1, 0), CIMA = V(0, 1, 0), LADOS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
