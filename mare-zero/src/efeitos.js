/* Clarao, tracos, faiscas, poeira, marcas de bala, capsulas, sangue, fumaca, explosao. Dono: animacao 3. */
import * as THREE from 'three';
import { E, J, V, rnd } from './base.js';
import { granadas } from './combate.js';
import { Arma1p } from './arma1p.js';
import { Corpo } from './corpo.js';
const pontos = []; let gG = new Map(), linhas = [];
export const Efeitos = {
  async inicia() { this.g = new THREE.Group(); J.cena.add(this.g); this.geo = new THREE.SphereGeometry(.03, 6, 4); this.m = { f: new THREE.MeshBasicMaterial({ color: '#ffc46b' }), p: new THREE.MeshBasicMaterial({ color: '#9a9386' }), s: new THREE.MeshBasicMaterial({ color: '#7a0d08' }) }; this.gr = new THREE.MeshStandardMaterial({ color: '#39452f', roughness: .6 }); this.li = new THREE.LineBasicMaterial({ color: '#ffd9a0', transparent: true, opacity: .5 }); },
  solta(p, n, tipo, k) { for (let i = 0; i < k; i++) { const m = new THREE.Mesh(this.geo, this.m[tipo]); m.position.copy(p); this.g.add(m); pontos.push({ m, v: V(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).multiplyScalar(2).addScaledVector(n, 2.5), t: J.t + rnd(.2, .5) }); } },
  passo(dt) { for (let i = pontos.length - 1; i >= 0; i--) { const q = pontos[i]; q.v.y -= 9 * dt; q.m.position.addScaledVector(q.v, dt); if (J.t > q.t) { this.g.remove(q.m); pontos.splice(i, 1); } } for (const [g, m] of gG) if (!granadas.includes(g)) { this.g.remove(m); gG.delete(g); } for (const g of granadas) { let m = gG.get(g); if (!m) { m = new THREE.Mesh(this.geo, this.gr); m.scale.setScalar(1.6); this.g.add(m); gG.set(g, m); } m.position.copy(g.p); } for (let i = linhas.length - 1; i >= 0; i--) if (J.t > linhas[i].t) { this.g.remove(linhas[i].l); linhas[i].l.geometry.dispose(); linhas.splice(i, 1); } }
};
E.on('tiro', d => { const b = d.a === J.eu ? Arma1p.boca(V()) : Corpo.boca(d.a, V()); for (const h of d.hits) { if (h.n) Efeitos.solta(h.p, h.n, h.alvo ? 's' : h.mat === 'metal' ? 'f' : 'p', 4); } const u = d.hits[d.hits.length - 1]; if (u && Math.random() < .6) { const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([b, u.p]), Efeitos.li); Efeitos.g.add(l); linhas.push({ l, t: J.t + .05 }); } });
E.on('explosao', d => { Efeitos.solta(d.p, V(0, 1, 0), 'f', 40); Efeitos.solta(d.p, V(0, 1, 0), 'p', 40); });
