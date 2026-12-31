/* Arma e maos em primeira pessoa: modelo, balanco, coice, mirar, recarregar, trocar, faca, granada. Dono: animacao 1.
   boca(v) = ponta do cano no mundo. */
import * as THREE from 'three';
import { E, J, V, suave } from './base.js';
import { ARMAS } from './config.js';
let g, m, coice = 0;
export const Arma1p = {
  async inicia() { g = this.g = new THREE.Group(); J.camera.add(g); m = new THREE.Mesh(new THREE.BoxGeometry(.05, .09, .5), new THREE.MeshStandardMaterial({ color: '#2b2e31', roughness: .45, metalness: .7 })); g.add(m); this.bocaO = new THREE.Object3D(); this.bocaO.position.set(0, .02, -.3); g.add(this.bocaO); },
  boca(v) { return this.bocaO.getWorldPosition(v); },
  janela(v) { return this.bocaO.getWorldPosition(v); },
  passo(dt) { const a = J.eu; g.visible = !!a && a.vivo && J.fase === 'jogo'; if (!g.visible) return; const w = ARMAS[a.arma]; g.visible = !(w.luneta && a.ads > .93); coice = suave(coice, 0, 14, dt); const k = a.ads, f = a.estado === 'sacando' ? Math.min(1, (J.t - a.t0) / (a.t1 - a.t0)) : 1, r = a.estado === 'recarregando' ? Math.sin(Math.min(1, (J.t - a.t0) / (a.t1 - a.t0)) * Math.PI) : 0; g.position.set(.13 * (1 - k), -.12 + .06 * k - (1 - f) * .25 - r * .08, -.38 + coice * .05); g.rotation.set(coice * .06 - (1 - f) * .7, 0, r * .5); }
};
E.on('tiro', d => { if (d.a === J.eu) coice = 1; });
