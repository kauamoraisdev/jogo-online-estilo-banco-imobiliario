/* Soldados vistos de fora: modelo, andar, mirar, agachar, recarregar, levar tiro, cair. Dono: animacao 2.
   boca(a,v) = ponta do cano do ator no mundo. As areas de acerto (atores.js partes()) sao fixas: o desenho tem que coincidir com elas. */
import * as THREE from 'three';
import { E, J, V } from './base.js';
import { FIS } from './config.js';
const cs = new Map(); let gC, gK, ms;
export const Corpo = {
  async inicia() { gC = new THREE.CapsuleGeometry(.24, 1.1, 4, 10); gK = new THREE.BoxGeometry(.06, .1, .7); ms = ['#4a6a8d', '#8d5a3e', '#5a5a52'].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: .9 })); ms.push(new THREE.MeshStandardMaterial({ color: '#222', roughness: .5 })); },
  boca(a, v) { const y = a.yaw, p = a.pitch; return v.set(a.pos.x - Math.sin(y) * .75 + Math.cos(y) * .16, a.pos.y + 1.42 - .5 * a.ag + Math.sin(p) * .6, a.pos.z - Math.cos(y) * .75 - Math.sin(y) * .16); },
  janela(a, v) { return this.boca(a, v); },
  passo(dt) { for (const [a, g] of cs) if (!J.atores.has(a.id)) { J.cena.remove(g); cs.delete(a); } for (const a of J.atores.values()) { let g = cs.get(a); if (!g) { g = new THREE.Group(); const c = new THREE.Mesh(gC, ms[a.time < 0 ? 2 : a.time]), k = new THREE.Mesh(gK, ms[3]); c.position.y = .8; c.castShadow = true; k.position.set(.16, 1.35, -.4); g.add(c, k); J.cena.add(g); cs.set(a, g); } g.visible = a !== J.eu || !a.vivo; g.position.copy(a.pos); g.rotation.set(0, a.yaw, 0); if (!a.vivo) { g.rotation.x = Math.min(1.5, (J.t - a.tMorte) * 4); if (J.t - a.tMorte > 6) g.visible = false; } g.scale.y = 1 - .28 * a.ag; } }
};
