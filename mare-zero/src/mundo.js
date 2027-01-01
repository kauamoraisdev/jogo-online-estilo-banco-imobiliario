/* O mapa: carrega visual + colisao, responde raios, anda capsulas e acha caminho.
   Arquivos em dados/mapa/: visual.glb, colisao.glb (nome da malha = material: concreto_*, metal_*, madeira_*, terra_*, vidro_*...), mapa.json {spawns:[[[x,y,z,yaw],...],[...]], sol:[x,y,z], ...}. Sem arquivos usa o mapa de blocos. */
import * as THREE from 'three';
import { json } from './baixa.js';
import { gltf } from './carrega.js';
import { MeshBVH } from 'three-mesh-bvh';
import { J, V, lim } from './base.js';
import { FIS } from './config.js';
import { Mapa } from './mapa.js';
import { leNav } from './nav-pronta.js';
/* quanto cada piso denuncia quem anda (1 = concreto). Usado pela audicao dos bots e pelo caminho silencioso */
export const SOM_PISO = { concreto: 1, metal: 1.45, madeira: 1.2, terra: .75, vidro: 1.5, areia: .6, agua: 1.35, tijolo: 1, tecido: .5 };
export const DX = [0, 1, 1, 1, 0, -1, -1, -1], DZ = [-1, -1, 0, 1, 1, 1, 0, -1]; // 8 direcoes: N NE L SE S SO O NO
const GR = .5, BL = 24, PMAX = 72; // casa da grade (m), blocos de 4 m por lado, pontos por caminho
export const MATS = ['concreto', 'metal', 'madeira', 'terra', 'vidro', 'areia', 'agua', 'tijolo', 'tecido'];
const BLOCOS = [ // greybox: [material, cx,cy,cz, lx,ly,lz]
  ['concreto', 0, -.5, 0, 60, 1, 46], ['tijolo', 0, 3, -23.5, 60, 7, 1], ['tijolo', 0, 3, 23.5, 60, 7, 1], ['tijolo', -30.5, 3, 0, 1, 7, 48], ['tijolo', 30.5, 3, 0, 1, 7, 48],
  ['concreto', -7, 2, -4, .4, 4, 12], ['concreto', 7, 2, 4, .4, 4, 12], ['concreto', -3, 2, -10, 8.4, 4, .4], ['concreto', 3, 2, 10, 8.4, 4, .4], ['concreto', -5, 2, 8, 4, 4, .4], ['concreto', 5, 2, -8, 4, 4, .4], ['metal', 0, 1.3, 0, 2.4, 2.6, 6],
  ['metal', -18, 1.3, -14, 6, 2.6, 2.4], ['metal', 18, 1.3, 14, 6, 2.6, 2.4], ['metal', -16, 1.3, 13, 2.4, 2.6, 6], ['metal', 16, 1.3, -13, 2.4, 2.6, 6], ['madeira', -12, .6, 3, 1.2, 1.2, 1.2], ['madeira', 12, .6, -3, 1.2, 1.2, 1.2], ['areia', -20, .55, 0, .8, 1.1, 4], ['areia', 20, .55, 0, .8, 1.1, 4], ['madeira', -3, .6, -16, 1.6, 1.2, 1.2], ['madeira', 3, .6, 16, 1.6, 1.2, 1.2], ['concreto', -12, .5, -18, 5, 1, .5], ['concreto', 12, .5, 18, 5, 1, .5]];
export const Mundo = {
  grupo: new THREE.Group(), bvh: null, mat: null, dados: null, sol: V(-.45, .8, .38).normalize(), pronto: false,
  async carrega(prog = () => {}) {
    let col, vis, dados; const nav = J.q.has('blocos') ? null : fetch('dados/mapa/nav.bin').then(r => r.ok ? r.arrayBuffer() : null).catch(() => null);
    /* blocos so para teste (?blocos). Sem o mapa de verdade o jogo nao abre: cada um jogaria num lugar diferente */
    if (!J.q.has('blocos')) { dados = await json('dados/mapa/mapa.json'); col = (await gltf('dados/mapa/colisao.glb')).scene; prog(.2); vis = (await gltf('dados/mapa/visual.glb', e => e.total && prog(.2 + .7 * e.loaded / e.total))).scene; }
    if (!col) { this.blocos = true; col = new THREE.Group(); for (const [m, x, y, z, a, b, c] of BLOCOS) { const o = new THREE.Mesh(new THREE.BoxGeometry(a, b, c), new THREE.MeshStandardMaterial({ color: { concreto: '#8d8f90', metal: '#4d6a7d', madeira: '#8a6a45', areia: '#b59c6c', tijolo: '#8b5a48' }[m], roughness: .85 })); o.position.set(x, y, z); o.name = m; o.castShadow = o.receiveShadow = true; col.add(o); } vis = col.clone(); dados = { spawns: [[[-27, 0, -8, -1.57], [-27, 0, -3, -1.57], [-27, 0, 3, -1.57], [-27, 0, 8, -1.57], [-24, 0, -18, -1.57], [-24, 0, 18, -1.57]], [[27, 0, -8, 1.57], [27, 0, -3, 1.57], [27, 0, 3, 1.57], [27, 0, 8, 1.57], [24, 0, -18, 1.57], [24, 0, 18, 1.57]]] }; }
    this.dados = dados; if (!this.blocos) await Mapa.monta(vis, dados); if (dados.sol) this.sol.fromArray(dados.sol).normalize(); this.grupo.add(vis); this.visual = vis; this.montaColisao(col); if (!leNav(this, await nav)) this.montaNav(); this.pronto = true; prog(1);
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
    const n = Math.min(6, Math.max(1, Math.ceil(a.vel.length() * dt / .12))), h = dt / n, alt = a.agachado ? FIS.altAg : FIS.alt, r = FIS.raio, pe = a.chao || a.tAr < .12; let chao = false;
    for (let k = 0; k < n; k++) {
      a.vel.y -= FIS.grav * h; a.pos.addScaledVector(a.vel, h); seg.start.set(a.pos.x, a.pos.y + r, a.pos.z); seg.end.set(a.pos.x, a.pos.y + alt - r, a.pos.z); cx.makeEmpty().expandByPoint(seg.start).expandByPoint(seg.end); cx.min.addScalar(-r); cx.max.addScalar(r); const y0 = seg.start.y, x0 = seg.start.x, z0 = seg.start.z;
      this.bvh.shapecast({ intersectsBounds: b => b.intersectsBox(cx), intersectsTriangle: t => { const d = t.closestPointToSegment(seg, tp, cp); if (d < r) { tv.subVectors(cp, tp); const l = tv.length(); if (l > 1e-6) { tv.multiplyScalar((r - d) / l); seg.start.add(tv); seg.end.add(tv); } } } });
      const dx = seg.start.x - x0, dy = seg.start.y - y0, dz = seg.start.z - z0, l = Math.hypot(dx, dy, dz); if (l > 1e-5) { a.pos.x += dx; a.pos.y += dy; a.pos.z += dz; const c = dy > Math.abs(h * a.vel.y * .25) && dy / l > .55; if (c) { chao = true; a.queda = -a.vel.y; a.vel.y = 0; } else { const q = Math.hypot(dx, dz), hs = pe && q > 1e-5 && a.vel.y < .5 && a.vel.x * dx + a.vel.z * dz < -.3 * q ? this.topo(a.pos, -dx / q, -dz / q, r) : 0; if (hs) { a.pos.y += Math.min(hs, 3 * h); a.vel.y = 0; chao = true; continue; } tv.set(dx / l, dy / l, dz / l); const e = a.vel.dot(tv); if (e < 0) a.vel.addScaledVector(tv, -e); } }
    }
    a.chao = chao; if (a.pos.y < -20) a.caiu = true;
  },
  /* encostou num degrau baixo e plano (ate 0,28 m, o que o corpo ja subia correndo)? Devolve quanto falta subir. Sem isto, quem saia parado e colado nele nao subia */
  topo(p, x, z, r) { const m = f => p.y + .34 - this.toca(tq.set(p.x + x * f, p.y + .34, p.z + z * f), BAIXO, .36), a = m(r + .04); if (!(a - p.y > .02 && a - p.y <= .28)) return 0; return Math.abs(m(r + .14) - a) < .05 ? a - p.y : 0; },
  piso(p) { const r = this.raio(tq.set(p.x, p.y + .4, p.z), BAIXO, 1.2); return r ? r.mat : 'concreto'; },
  nasceEm: null, // treino.js troca os lugares: (time) => [x,y,z,yaw] ou null
  spawn(time, atores) { // o ponto do time mais longe dos inimigos; sem times, qualquer lugar espalhado do mapa que ninguem esteja vendo
    const t = this.nasceEm?.(time, atores); if (t) return t; let l = time < 0 || this.dados.spawns.length < 2 ? this.dados.spawns.flat() : this.dados.spawns[time]; if (time < 0 && this.interesse?.length) l = l.concat(this.interesse.map(i => [this.N.x[i], this.N.y[i], this.N.z[i], this.rumoAberto(i)])); let m = l[0], mv = -1e9;
    /* sorteio de quem nasce (a mesma conta de atores.js), nunca Math.random: efeitos visuais tambem usam Math.random e mudariam o lugar.
       Um sorteio so por nascimento, espalhado pelos lugares: o tamanho da lista (muda com o modo) nao mexe no resto da partida */
    let quem = null, x = 0, n = 0; for (const a of J.atores.values()) if (!atores.includes(a)) { quem = a; break; }
    if (quem?.rs) { x = quem.rs; x ^= x << 13; x ^= x >>> 17; x ^= x << 5; quem.rs = x = x >>> 0 || 1; } else x = Math.random() * 4294967296 >>> 0;
    const sorte = () => { let h = x ^ Math.imul(++n, 0x9E3779B1); h = Math.imul(h ^ h >>> 15, 0x85EBCA6B); h = Math.imul(h ^ h >>> 13, 0xC2B2AE35); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
    for (const s of l) { let d = 99, visto = 0; for (const a of atores) if (a.vivo) { const e = Math.hypot(a.pos.x - s[0], a.pos.z - s[2]); d = Math.min(d, time >= 0 && a.time === time ? e * 4 + 3 : e); if (time < 0 && e < 45 && this.visivel(tq.set(a.pos.x, a.pos.y + 1.6, a.pos.z), tu.set(s[0], s[1] + 1.4, s[2]))) visto = 14; } d = Math.min(d, 40) - visto + sorte() * 6; if (d > mv) { mv = d; m = s; } } return m;
  },
  rumoAberto(i) { let m = 0, v = -1; for (let k = 0; k < 8; k++) if (this.N.ab[i * 8 + k] > v) { v = this.N.ab[i * 8 + k]; m = k; } return Math.atan2(-DX[m], -DZ[m]); },
  /* ===== navegacao (mz-bots) =====
     Grade de 0,5 m so com lugares onde o corpo cabe de pe com folga (raio 0,36), por andar. Cada casa q = {i,x,y,z,v[],custo,gi,gj}; q.i e o indice nas listas de numeros abaixo.
     cel = casas da partida (alcancaveis a partir dos spawns, ida E volta); nos = cel + casas do estande de treino (celTreino). Os bots nunca leem posicao de ator daqui.
     N.viz[i*8+k] = vizinha k (-1 = nao da), N.pulo = precisa pular nesse sentido, N.ab[i*8+k] = quanto da para ver na direcao k (em 0,25 m), N.expo 0..1 = lugar aberto, N.som = barulho do piso,
     N.capB / N.capA = direcoes com cobertura para quem esta agachado / de pe (bit k = direcao k), N.porta = passagem estreita (ninguem para ali).
     Direcao k: (DX[k], DZ[k]), na ordem N, NE, L, SE, S, SO, O, NO (norte = -Z). */
  montaNav() {
    const c = this.caixa, nx = this.nx = Math.ceil((c.max.x - c.min.x) / GR), nz = this.nz = Math.ceil((c.max.z - c.min.z) / GR), todas = [], o = V(), col = this.col = new Int32Array(nx * nz).fill(-1), prox = [], nao = new Map(); this.x0 = c.min.x; this.z0 = c.min.z;
    const chao = (x, y, z, max) => { const r = this.raio(o.set(x, y, z), BAIXO, max); return r && r.n.y >= .68 ? r : null; };
    /* casa (i,j) no andar de quem chega com os pes em y; cria se couber. -1 = nao da */
    const casa = (i, j, y) => {
      if (i < 0 || j < 0 || i >= nx || j >= nz) return -1; const g = i * nz + j; let m = -1, md = 1.3; for (let s = col[g]; s >= 0; s = prox[s]) { const d = Math.abs(todas[s].y - y); if (d < md) { md = d; m = s; } } if (m >= 0) return m; const v = nao.get(g); if (v !== undefined && Math.abs(v - y) < .5) return -1;
      const X = c.min.x + (i + .5) * GR, Z = c.min.z + (j + .5) * GR; let r = chao(X, y + .8, Z, 2.1), x = X, z = Z, torta = false; if (r && !this.cabe(X, r.p.y, Z)) r = null;
      for (let t = 0; t < 8 && !r; t++) { x = X + DX[t] * .17; z = Z + DZ[t] * .17; r = chao(x, y + .8, z, 2.1); if (r && !this.cabe(x, r.p.y, z)) r = null; torta = true; } // encostado: tenta um pouco para o lado
      if (!r) { nao.set(g, y); return -1; } const n = todas.length; todas.push({ i: n, x, y: r.p.y, z, v: [], custo: 1, gi: i, gj: j, mat: r.mat, torta }); prox.push(col[g]); col[g] = n; return n;
    };
    const viz = [], pulo = [], liga = (a, k, b) => { const p = todas[a], q = todas[b], d = Math.abs(p.y - q.y); if ((p.torta || q.torta) && !this.visivel(tq.set(p.x, p.y + .8, p.z), tu.set(q.x, q.y + .8, q.z))) return; const g = d < .05 ? 0 : this.degrau(p, q); if (g < 2) { viz[a * 8 + k] = b; pulo[a * 8 + k] = g; } };
    /* enche a partir dos spawns, so para os 4 lados; depois liga as diagonais e guarda so o que tem ida e volta */
    const regiao = l => {
      const n0 = todas.length, ini = []; for (const s of l) { const i = Math.floor((s[0] - this.x0) / GR), j = Math.floor((s[2] - this.z0) / GR); for (let r = 0, a = -1; r < 9 && a < 0; r++) { a = casa(i + r % 3 - 1, j + (r / 3 | 0) - 1, s[1]); if (a >= 0) ini.push(a); } }
      for (let i = Math.min(n0, ...ini); i < todas.length; i++) { const q = todas[i]; for (let k = 0; k < 8; k += 2) { const b = casa(q.gi + DX[k], q.gj + DZ[k], q.y); if (b >= 0) liga(i, k, b); } }
      const T = todas.length; for (let i = n0; i < T; i++) for (let k = 1; k < 8; k += 2) { const a = viz[i * 8 + k - 1], b = viz[i * 8 + (k + 1) % 8]; if (a === undefined || b === undefined) continue; const m = viz[a * 8 + (k + 1) % 8]; if (m !== undefined && m === viz[b * 8 + k - 1]) liga(i, k, m); }
      const de = Array.from({ length: T }, () => []); for (let i = n0; i < T; i++) for (let k = 0; k < 8; k++) { const s = viz[i * 8 + k]; if (s !== undefined) de[s].push(i); } const ida = new Uint8Array(T), volta = new Uint8Array(T), f = [...ini]; for (const i of f) ida[i] = 1; while (f.length) { const i = f.pop(); for (let k = 0; k < 8; k++) { const s = viz[i * 8 + k]; if (s !== undefined && !ida[s]) { ida[s] = 1; f.push(s); } } } f.push(...ini); for (const i of f) volta[i] = 1; while (f.length) for (const s of de[f.pop()]) if (!volta[s]) { volta[s] = 1; f.push(s); }
      /* lugar onde so se chega pulando (tampo de caixa, mureta) so vale se for grande */
      const bom = i => ida[i] && volta[i], chao0 = new Uint8Array(T), g = ini.slice(), enche = (f, v) => { let n = 0; const l = []; for (const i of f) chao0[i] = v; while (f.length) { const i = f.pop(); n++; l.push(i); for (let k = 0; k < 8; k++) { const s = viz[i * 8 + k]; if (s !== undefined && !chao0[s] && !pulo[i * 8 + k] && bom(s)) { chao0[s] = v; f.push(s); } } } return l; }; enche(g, 1);
      for (let i = n0; i < T; i++) if (bom(i) && !chao0[i]) { const l = enche([i], 2); if (l.length < 60) for (const k of l) ida[k] = 0; }
      return todas.slice(n0).filter(q => bom(q.i));
    };
    const A = regiao(this.dados.spawns.flat()), tr = this.dados.treino, Tr = tr?.jogador ? regiao([tr.jogador, ...(tr.alvos || []).map(a => a.p)]) : [], T = todas.length;
    this.cel = A; this.celTreino = Tr; this.nos = A.concat(Tr); const n = this.nos.length, novo = new Int32Array(T).fill(-1); this.nos.forEach((q, i) => novo[q.i] = i);
    const N = this.N = { n, x: new Float32Array(n), y: new Float32Array(n), z: new Float32Array(n), viz: new Int32Array(n * 8).fill(-1), pulo: new Uint8Array(n * 8), dist: new Float32Array(n * 8), base: new Float32Array(n), som: new Float32Array(n), expo: new Float32Array(n), ab: new Uint8Array(n * 8), capA: new Uint8Array(n), capB: new Uint8Array(n), porta: new Uint8Array(n), bloco: new Uint16Array(n), prox: new Int32Array(n).fill(-1), zona: new Uint8Array(n) };
    col.fill(-1); this.nos.forEach((q, i) => { const a = q.i; for (let k = 0; k < 8; k++) { const s = viz[a * 8 + k], t = s === undefined ? -1 : novo[s]; if (t >= 0) { N.viz[i * 8 + k] = t; N.pulo[i * 8 + k] = pulo[a * 8 + k]; N.dist[i * 8 + k] = Math.hypot(todas[s].x - q.x, todas[s].z - q.z); } } });
    this.nos.forEach((q, i) => { q.i = i; N.x[i] = q.x; N.y[i] = q.y; N.z[i] = q.z; N.som[i] = SOM_PISO[q.mat] || 1; N.zona[i] = i < A.length ? 0 : 1; const g = q.gi * nz + q.gj; N.prox[i] = col[g]; col[g] = i; N.bloco[i] = (q.gi >> 3) * BL + (q.gj >> 3); });
    for (const q of this.nos) { let f = 0; for (let k = 0; k < 8; k++) { const s = N.viz[q.i * 8 + k]; if (s >= 0) q.v.push(this.nos[s]); else f++; } q.custo = f ? 1.6 : 1; }
    for (const q of this.nos) { if (q.custo === 1 && q.v.some(s => s.custo === 1.6)) q.custo = 1.2; } for (const q of this.nos) N.base[q.i] = q.custo;
    this.G = new Float32Array(n); this.M = new Int32Array(n); this.R = new Int32Array(n); this.id = 0; this.hF = new Float32Array(n * 4 + 64); this.hI = new Int32Array(n * 4 + 64); this.fila = []; this.job = null; this.pesoB = new Float32Array(BL * BL);
    this.montaVista(); this.montaObj();
  },
  /* cabe um corpo de pe com folga? (capsula 0,03 maior que a do jogo, acima de um degrau que da para subir) */
  cabe(x, y, z) {
    const r = FIS.raio + .03; seg.start.set(x, y + r + .16, z); seg.end.set(x, y + FIS.alt - r + .02, z); cx.makeEmpty().expandByPoint(seg.start).expandByPoint(seg.end); cx.min.addScalar(-r); cx.max.addScalar(r); let livre = true;
    this.bvh.shapecast({ intersectsBounds: b => livre && b.intersectsBox(cx), intersectsTriangle: t => { if (t.closestPointToSegment(seg, tp, cp) < r) { livre = false; return true; } } }); return livre;
  },
  /* 0 = anda, 1 = precisa pular, 2 = nao da. Mede o piso no meio do caminho (testado: o corpo sobe degrau de ate 0,27 m andando) */
  degrau(a, b) {
    let y = a.y, r = 0; const top = Math.max(a.y, b.y) + .5; for (let k = 1; k <= 6; k++) { let h = b.y; if (k < 6) { const q = this.raio(tq.set(a.x + (b.x - a.x) * k / 6, top, a.z + (b.z - a.z) * k / 6), BAIXO, 2.2); if (!q) return 2; h = q.p.y; } const d = h - y; if (d > .7) return 2; if (d > .24) r = 1; if (d < -1.25) return 2; y = h; } return r;
  },
  /* casa mais proxima de um ponto (busca em aneis na grade; a altura pesa o dobro) */
  pertoI(x, y, z) {
    const N = this.N, nx = this.nx, nz = this.nz, I = lim(Math.floor((x - this.x0) / GR), 0, nx - 1), K = lim(Math.floor((z - this.z0) / GR), 0, nz - 1); let m = -1, d = 1e9;
    for (let r = 0; r < Math.max(nx, nz); r++) { if (m >= 0 && ((r - 1.2) * GR) ** 2 > d && r > 1) break; for (let i = I - r; i <= I + r; i++) { if (i < 0 || i >= nx) continue; const b = i === I - r || i === I + r; for (let j = K - r; j <= K + r; j += b || !r ? 1 : 2 * r) { if (j < 0 || j >= nz) continue; for (let s = this.col[i * nz + j]; s >= 0; s = N.prox[s]) { const e = (N.x[s] - x) ** 2 + (N.z[s] - z) ** 2 + ((N.y[s] - y) * 2) ** 2; if (e < d) { d = e; m = s; } } } } }
    return m;
  },
  perto(x, y, z) { const i = this.pertoI(x, y, z); return i < 0 ? null : this.nos[i]; },
  /* casa exatamente debaixo de um ponto (mesmo andar) ou -1 */
  casa(x, y, z) { const i = Math.floor((x - this.x0) / GR), j = Math.floor((z - this.z0) / GR); if (i < 0 || j < 0 || i >= this.nx || j >= this.nz) return -1; const N = this.N; for (let s = this.col[i * this.nz + j]; s >= 0; s = N.prox[s]) if (Math.abs(N.y[s] - y) < .6) return s; return -1; },
  /* visao de longe em 8 direcoes (uma medida por metro quadrado), exposicao, cobertura e passagens estreitas */
  montaVista() {
    const N = this.N, g = new Map(), o = V(), d = V(); let mx = 0;
    for (let i = 0; i < N.n; i++) { const q = this.nos[i], k = ((q.gi >> 1) * 512 + (q.gj >> 1)) * 16 + Math.round(q.y / 1.2); let a = g.get(k); if (!a) { a = new Uint8Array(8); let s = 0; o.set(q.x, q.y + 1.55, q.z); for (let t = 0; t < 8; t++) { d.set(DX[t], 0, DZ[t]).multiplyScalar(t & 1 ? Math.SQRT1_2 : 1); const r = this.toca(o, d, 40); a[t] = Math.min(255, r * 4); s += Math.min(r, 26); } a.e = s / 208; mx = Math.max(mx, a.e); g.set(k, a); } N.ab.set(a, i * 8); N.expo[i] = a.e; }
    for (let i = 0; i < N.n; i++) N.expo[i] /= mx || 1;
    for (let i = 0; i < N.n; i++) {
      let A = 0, B = 0; const x = N.x[i], y = N.y[i], z = N.z[i]; for (let k = 0; k < 8; k++) { const s = N.viz[i * 8 + k]; if (s >= 0 && (N.viz[s * 8 + k] >= 0 || (this.nos[i].gi + this.nos[i].gj) & 1)) continue; d.set(DX[k], 0, DZ[k]).multiplyScalar(k & 1 ? Math.SQRT1_2 : 1); if (this.toca(o.set(x, y + 1.2, z), d, 1.5) < 1.5) { B |= 1 << k; if (this.toca(o.set(x, y + 1.72, z), d, 1.5) < 1.5) A |= 1 << k; } } N.capA[i] = A; N.capB[i] = B;
      /* estreito: parede perto dos dois lados e livre na outra direcao */
      for (let k = 0; k < 4; k++) { const l = this.vaoAte(i, k), r = this.vaoAte(i, k + 4); if (l + r <= 2 && this.vaoAte(i, (k + 2) % 8) > 1 && this.vaoAte(i, (k + 6) % 8) > 1) { N.porta[i] = 1; break; } }
    }
  },
  vaoAte(i, k) { let n = 0; while (n < 3 && (i = this.N.viz[i * 8 + k]) >= 0) n++; return n; },
  toca(o, d, max) { ray.origin.copy(o); ray.direction.copy(d); const r = this.bvh.raycastFirst(ray, THREE.DoubleSide, 0, max); return r ? r.distance : max; },
  /* ===== A* que pode parar no meio: Mundo.pede(j, de, ate, op) poe na fila; Mundo.passoNav(orc) anda um pouco por passo (o custo por quadro e fixo e o resultado nao depende do fps).
     op: expo = peso de lugar aberto, som = peso do piso barulhento, varia (0..1) + sem = caminhos diferentes para sementes diferentes, medo = [{x,z,r,w}] lugares para evitar.
     j.est: 0 nada, 1 na fila, 2 andando, 3 pronto, 4 sem caminho. Pronto: j.n pontos em j.p (x,y,z), j.pulo[k] = pule para chegar no ponto k, j.comp = metros. */
  novoPedido() { return { est: 0, de: 0, ate: 0, expo: 0, som: 0, varia: 0, sem: 0, medo: null, n: 0, p: new Float32Array(PMAX * 3), pulo: new Uint8Array(PMAX), c: new Int32Array(PMAX), comp: 0 }; },
  pede(j, de, ate, op) { j.de = de; j.ate = ate; j.expo = op?.expo || 0; j.som = op?.som || 0; j.varia = op?.varia || 0; j.sem = op?.sem || 0; j.medo = op?.medo || null; if (de < 0 || ate < 0 || this.N.zona[de] !== this.N.zona[ate]) { j.est = 4; return j; } if (j.est === 1) return j; if (j.est === 2) this.job = null; j.est = 1; this.fila.push(j); return j; },
  cancela(j) { if (j.est === 2) this.job = null; if (j.est === 1) { const k = this.fila.indexOf(j); if (k >= 0) this.fila.splice(k, 1); } j.est = 0; },
  limpaNav() { for (const j of this.fila || []) j.est = 0; if (this.job) this.job.est = 0; this.fila = []; this.job = null; },
  passoNav(orc) { while (orc > 0) { if (!this.job) { const j = this.fila.shift(); if (!j) return; this.job = j; this.abre(j); orc -= 20; } const j = this.job; orc = this.busca(j, orc); if (j.est !== 2) this.job = null; } },
  abre(j) {
    j.est = 2; this.id++; this.nh = 0; const p = this.pesoB; for (let i = 0; i < p.length; i++) p[i] = 1; if (j.varia) for (let i = 0; i < p.length; i++) { let h = Math.imul(i + 1, 374761393) ^ Math.imul(j.sem | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); p[i] += j.varia * (((h ^ (h >>> 16)) >>> 0) / 4294967296); }
    if (j.medo) for (const m of j.medo) { if (!(m.w > 0)) continue; const r = Math.ceil(m.r / (8 * GR)), a = Math.floor((m.x - this.x0) / GR) >> 3, b = Math.floor((m.z - this.z0) / GR) >> 3; for (let i = Math.max(0, a - r); i <= Math.min(BL - 1, a + r); i++) for (let k = Math.max(0, b - r); k <= Math.min(BL - 1, b + r); k++) { const d = Math.hypot(this.x0 + (i * 8 + 4) * GR - m.x, this.z0 + (k * 8 + 4) * GR - m.z); if (d < m.r) p[i * BL + k] += m.w * (1 - d / m.r); } }
    this.G[j.de] = 0; this.M[j.de] = this.id; this.R[j.de] = -1; this.poeH(this.alem(j.de, j.ate), j.de);
  },
  alem(i, b) { const N = this.N; return 1.05 * Math.hypot(N.x[i] - N.x[b], N.z[i] - N.z[b]); },
  poeH(f, q) { const F = this.hF, I = this.hI; let i = this.nh++; while (i) { const p = (i - 1) >> 1; if (F[p] <= f) break; F[i] = F[p]; I[i] = I[p]; i = p; } F[i] = f; I[i] = q; },
  busca(j, orc) {
    const N = this.N, G = this.G, M = this.M, R = this.R, F = this.hF, I = this.hI, id = this.id, B = this.pesoB, viz = N.viz, b = j.ate, bx = N.x[b], bz = N.z[b], wE = j.expo, wS = j.som;
    while (orc-- > 0) {
      if (!this.nh) { j.est = 4; return orc; } const f0 = F[0], q = I[0], u = F[--this.nh], uq = I[this.nh], nh = this.nh; if (nh) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= nh) break; if (c + 1 < nh && F[c + 1] < F[c]) c++; if (F[c] >= u) break; F[i] = F[c]; I[i] = I[c]; i = c; } F[i] = u; I[i] = uq; }
      if (q === b) { this.fecha(j); return orc - 40; } const g0 = G[q], hq = 1.05 * Math.hypot(N.x[q] - bx, N.z[q] - bz); if (f0 > g0 + hq + 1e-3) continue; // copia velha
      for (let e = q * 8, k = e + 8; e < k; e++) { const s = viz[e]; if (s < 0) continue; const g = g0 + N.dist[e] * N.base[s] * B[N.bloco[s]] * (1 + wE * N.expo[s]) * (1 + wS * Math.max(0, N.som[s] - 1)) + (N.pulo[e] ? 3 : 0); if (M[s] !== id || g < G[s] - 1e-4) { M[s] = id; G[s] = g; R[s] = q; if (this.nh < F.length - 1) this.poeH(g + 1.05 * Math.hypot(N.x[s] - bx, N.z[s] - bz), s); } }
    } return 0;
  },
  /* encontrou: refaz o caminho e estica a corda (so corta caminho por onde o corpo passa sem raspar) */
  fecha(j) {
    const N = this.N, R = this.R, c = trilha; let n = 0; for (let i = j.ate; i >= 0 && n < c.length; i = R[i]) c[n++] = i; for (let a = 0, b = n - 1; a < b; a++, b--) { const t = c[a]; c[a] = c[b]; c[b] = t; }
    j.n = 0; j.comp = 0; const poe = (i, p) => { const k = j.n++; j.c[k] = i; j.p[k * 3] = N.x[i]; j.p[k * 3 + 1] = N.y[i]; j.p[k * 3 + 2] = N.z[i]; j.pulo[k] = p; if (k) j.comp += Math.hypot(j.p[k * 3] - j.p[k * 3 - 3], j.p[k * 3 + 2] - j.p[k * 3 - 1]); }, salta = (a, b) => { for (let k = 0; k < 8; k++) if (N.viz[a * 8 + k] === b) return N.pulo[a * 8 + k]; return 0; };
    poe(c[0], 0); for (let i = 0; i < n - 1 && j.n < PMAX;) { let k = i + 1; const p = salta(c[i], c[k]); if (!p) while (k + 1 < n && k - i < 16 && !salta(c[k], c[k + 1]) && this.reta(c[i], c[k + 1])) k++; poe(c[k], p); i = k; } j.est = 3;
  },
  /* da para andar reto da casa a ate a casa b? Confere a grade nos dois ombros (0,38 m para cada lado) */
  reta(a, b) {
    const N = this.N, dx = N.x[b] - N.x[a], dz = N.z[b] - N.z[a], d = Math.hypot(dx, dz); if (d < 1e-3) return true; const n = Math.ceil(d / .25), lx = -dz / d * .38, lz = dx / d * .38; let y0 = N.y[a], y1 = y0, y2 = y0;
    for (let k = 1; k < n; k++) { const x = N.x[a] + dx * k / n, z = N.z[a] + dz * k / n; y0 = this.pisoCasa(x, y0, z); if (y0 < -90) return false; y1 = this.pisoCasa(x + lx, y1, z + lz); if (y1 < -90) return false; y2 = this.pisoCasa(x - lx, y2, z - lz); if (y2 < -90) return false; } return Math.abs(y0 - N.y[b]) < .45;
  },
  pisoCasa(x, y, z) { const N = this.N, i = Math.floor((x - this.x0) / GR), j = Math.floor((z - this.z0) / GR); if (i < 0 || j < 0 || i >= this.nx || j >= this.nz) return -99; for (let s = this.col[i * this.nz + j]; s >= 0; s = N.prox[s]) if (Math.abs(N.y[s] - y) < .4) return N.y[s]; return -99; },
  /* tudo de uma vez (ferramentas e testes): lista de pontos ou null */
  caminho(de, ate, op) { const a = this.pertoI(de.x, de.y, de.z), b = this.pertoI(ate.x, ate.y, ate.z); if (a < 0 || b < 0) return null; for (const q of this.nos) this.N.base[q.i] = q.custo; const j = this.jSo || (this.jSo = this.novoPedido()), i = this.rota(a, b, op, j); return i ? Array.from({ length: j.n }, (_, k) => V(j.p[k * 3], j.p[k * 3 + 1], j.p[k * 3 + 2])) : null; },
  rota(a, b, op, j) { const antes = this.job, f = this.fila; this.job = null; this.fila = []; this.pede(j, a, b, op); while (j.est === 1 || j.est === 2) this.passoNav(1e6); this.fila = f; if (antes) { antes.est = 1; f.unshift(antes); } return j.est === 3; },
  /* ===== procura em volta: anda ate `alc` metros a partir da casa i e guarda as 8 melhores notas de nota(casa, metros). Resultado em achados[0..nAch-1], da melhor para a pior. nota = -1e9 descarta ===== */
  achados: new Int32Array(8), notas: new Float32Array(8), nAch: 0,
  procura(i, alc, nota) {
    const N = this.N, G = this.D2 || (this.D2 = new Float32Array(N.n)), M = this.M2 && this.M2.length === N.n ? this.M2 : (this.D2 = new Float32Array(N.n), this.M2 = new Int32Array(N.n)), D = this.D2, id = this.id2 = (this.id2 || 0) + 1, F = filaB; let a = 0, b = 0; this.nAch = 0; if (i < 0) return 0; F[b++] = i; M[i] = id; D[i] = 0;
    while (a < b) { const q = F[a++], d = D[q], n = nota(q, d); if (n > -1e8) { let k = this.nAch < 8 ? this.nAch++ : (this.notas[7] < n ? 7 : -1); if (k >= 0) { while (k > 0 && this.notas[k - 1] < n) { this.notas[k] = this.notas[k - 1]; this.achados[k] = this.achados[k - 1]; k--; } this.notas[k] = n; this.achados[k] = q; } } for (let e = q * 8, k = e + 8; e < k; e++) { const s = N.viz[e]; if (s < 0 || M[s] === id || N.pulo[e]) continue; const g = d + N.dist[e]; if (g > alc || b >= F.length) continue; M[s] = id; D[s] = g; F[b++] = s; } } return this.nAch;
  },
  /* direcao (0..7) de um deslocamento */
  dir8(dx, dz) { return Math.round(Math.atan2(dx, -dz) / (Math.PI / 4) + 8) % 8; },
  /* a casa i protege de quem esta em (x,z)? 0 nao, 1 agachado, 2 de pe (pela mascara; confirme com um raio) */
  protegeDe(i, x, z) { const N = this.N, k = 1 << this.dir8(x - N.x[i], z - N.z[i]); return N.capA[i] & k ? 2 : N.capB[i] & k ? 1 : 0; },
  /* ===== pontos taticos calculados do mapa =====
     tat.A / tat.B = { c: casa do centro, postos: [casas onde da para ativar], rotas: [ataque[], defesa[]] cada rota = {c: Int32Array de casas do spawn ao objetivo, comp, entra, reune: ultimo lugar escondido, meio,
     expoe: primeira casa a vista de quem vigia, de: a vigia que mais ve a rota},
     vigia: [contra ataque[], contra defesa[]] cada um = {i: casa, olha: casa vigiada, d, nota, baixo: tambem ve agachado} }.  interesse = casas espalhadas para a ronda. cobre = lista de casas com cobertura. */
  montaObj() {
    const N = this.N, obj = this.dados.objetivos || { A: { p: [-8, 0, 0], r: 2.4 }, B: { p: [8, 0, 0], r: 2.4 } }, j = this.novoPedido(), med = V(), olho = V(), alvo = V(), S = this.dados.spawns.map(l => { let x = 0, y = 0, z = 0; for (const s of l) { x += s[0] / l.length; y += s[1] / l.length; z += s[2] / l.length; } return this.pertoI(x, y, z); }); this.tat = {}; this.saidas = S; this.cobre = []; for (let i = 0; i < this.cel.length; i++) if ((N.capA[i] || N.capB[i]) && !N.porta[i]) this.cobre.push(i);
    const dir = (a, b) => med.set(N.x[b] - N.x[a], 0, N.z[b] - N.z[a]).length(), ve = (a, b) => this.visivel(olho.set(N.x[a], N.y[a] + 1.6, N.z[a]), alvo.set(N.x[b], N.y[b] + 1.3, N.z[b]));
    for (const [k, o] of Object.entries(obj)) {
      const c = this.pertoI(o.p[0], o.p[1], o.p[2]), t = this.tat[k] = { c, o, postos: [], rotas: [[], []], vigia: [[], []] }; if (c < 0 || N.zona[c]) continue;
      for (let i = 0; i < this.cel.length; i++) if (Math.hypot(N.x[i] - o.p[0], N.z[i] - o.p[2]) < o.r - .45 && Math.abs(N.y[i] - o.p[1]) < .6) t.postos.push(i); if (!t.postos.length) t.postos.push(c);
      for (const l of [0, 1]) { // ate 4 caminhos bem diferentes: cada um encarece o anterior
        const s = S[l] ?? S[0], medo = [], usou = new Set(); for (let r = 0; r < 7 && t.rotas[l].length < 4; r++) { if (!this.rota(s, c, { expo: .25, medo }, j)) break; const L = []; for (let i = c, g = 0; i >= 0 && g < 4000; i = this.R[i], g++) L.push(i); L.reverse(); let ig = 0; for (const i of L) if (usou.has(N.bloco[i])) ig++; const comp = j.comp, novo = ig / L.length < .72 && (!t.rotas[l].length || comp < t.rotas[l][0].comp * 1.75);
          const noFim = m => { let g = 0, i = L.length - 1; for (; i > 0 && g < m; i--) g += dir(L[i], L[i - 1]); return L[i]; }; if (novo) t.rotas[l].push({ c: Int32Array.from(L), comp, entra: noFim(Math.min(11, comp * .4)), reune: noFim(Math.min(19, comp * .6)), meio: L[L.length * .45 | 0] }); let ac = 0; for (let i = 1; i < L.length; i++) { usou.add(N.bloco[L[i]]); ac += dir(L[i], L[i - 1]); if (ac > 3) { ac = 0; if (i > L.length * .12 && i < L.length * .9) medo.push({ x: N.x[L[i]], z: N.z[L[i]], r: 5, w: .55 }); } } }
      }
      for (const l of [0, 1]) { // vigias contra quem vem do lado l
        const ent = []; for (const r of t.rotas[l]) { let g = 0; const L = r.c; for (let i = L.length - 1; i > 0; i--) { g += dir(L[i], L[i - 1]); if (g > 4.5 && ent.length < 24 && !ent.some(e => dir(e, L[i]) < 3.5)) ent.push(L[i]); if (g > 20) break; } }
        const cand = []; this.procura(c, 15, (i, d) => { if (N.porta[i] || d < 1.5 || !(N.capA[i] | N.capB[i])) return -1e9; cand.push(i, d); return -1e9; });
        const L = []; for (let n = 0; n < cand.length; n += 2) { const i = cand[n]; if ((this.nos[i].gi + this.nos[i].gj) & 1) continue; let m = null; for (const e of ent) { const d = dir(i, e); if (d < 5 || d > 26) continue; const a = this.dir8(N.x[e] - N.x[i], N.z[e] - N.z[i]), cap = N.capA[i] | N.capB[i], lado = (cap >> ((a + 1) % 8) & 1) + (cap >> ((a + 7) % 8) & 1), frente = N.capB[i] >> a & 1 && !(N.capA[i] >> a & 1), nota = lado * 1.1 + (frente ? 1.6 : 0) - Math.abs(d - 13) * .09 - N.expo[i] * 1.6 - cand[n + 1] * .07; if (m && nota <= m.nota) continue; if (ve(i, e)) m = { i, olha: e, d, nota, baixo: this.visivel(olho.set(N.x[i], N.y[i] + 1.1, N.z[i]), alvo.set(N.x[e], N.y[e] + 1.3, N.z[e])) }; } if (m) L.push(m); }
        L.sort((a, b) => b.nota - a.nota); for (const v of L) { if (t.vigia[l].length >= 12) break; if (!t.vigia[l].some(w => dir(w.i, v.i) < 2.6)) t.vigia[l].push(v); }
      }
      /* reune = ultimo lugar escondido antes de a rota ficar a vista de quem vigia; expoe = primeira casa a vista (e para onde vale jogar fumaca); de = a vigia que mais ve a rota */
      for (const l of [0, 1]) for (const r of t.rotas[l]) { const L = r.c, vg = t.vigia[l].slice(0, 7); let g = 0, k = 0, tot = 0; r.de = vg[0] || null; for (; k < L.length - 1 && tot < 9; k++) tot += dir(L[k + 1], L[k]); const conta = vg.map(() => 0); let ex = -1; for (; k < L.length; k += 2) { let n = 0; vg.forEach((v, q) => { if (dir(v.i, L[k]) < 27 && ve(v.i, L[k])) { n++; if (ex < 0 || k - ex < 30) conta[q]++; } }); if (n >= 2 && ex < 0) ex = k; if (ex >= 0 && k - ex > 30) break; }
        if (ex < 0) continue; const m = conta.indexOf(Math.max(...conta)); if (m >= 0) r.de = vg[m]; r.expoe = L[ex]; r.entra = L[ex]; let b = ex; for (g = 0; b > 0 && (g < 2.6 || N.porta[L[b]]); b--) g += dir(L[b], L[b - 1]); r.reune = L[b]; r.meio = L[Math.floor(b * .6)]; }
      t.postos.sort((a, b) => this.bits(N.capA[b] | N.capB[b]) - this.bits(N.capA[a] | N.capB[a]));
    }
    /* pontos de interesse espalhados (o proximo e sempre o mais longe dos ja escolhidos) */
    const esp = (lista, n) => { const l = [], d = new Float32Array(lista.length).fill(1e9); let m = 0; for (let k = 0; k < n && lista.length; k++) { const q = lista[m]; l.push(q.i); let md = -1, mm = 0; for (let i = 0; i < lista.length; i++) { const e = Math.hypot(lista[i].x - q.x, (lista[i].y - q.y) * 3, lista[i].z - q.z); if (e < d[i]) d[i] = e; const v = d[i] * (N.porta[lista[i].i] ? .5 : 1); if (v > md) { md = v; mm = i; } } m = mm; } return l; };
    this.interesse = esp(this.cel, 40); this.interesseTreino = esp(this.celTreino, 12);
  },
  bits(v) { let n = 0; for (; v; v &= v - 1) n++; return n; },
  /* contrato antigo: linha reta livre entre duas casas */
  reto(a, b) { return this.reta(a.i, b.i); }
};
const ray = new THREE.Ray(), tv = V(), tp = V(), cp = V(), tq = V(), tu = V(), seg = new THREE.Line3(), cx = new THREE.Box3(), BAIXO = V(0, -1, 0), CIMA = V(0, 1, 0), trilha = new Int32Array(4096), filaB = new Int32Array(6000);
