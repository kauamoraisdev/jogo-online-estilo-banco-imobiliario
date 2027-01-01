/* Soldado em 3D na tela inicial, de pe no mapa de verdade, com a luz do lugar e a arma que o jogador escolheu. Dono: mz-menus.
   Capa.entra() coloca (um operador ao acaso por abertura do jogo) · Capa.sai() tira e libera. A camera e camMenu (camera.js), que enquadra CAPA sempre no espaco livre a direita. */
import { J, um } from '../base.js';
import { ARMAS } from '../config.js';
import { Corpo } from '../corpo.js';
import { Mundo } from '../mundo.js';
import { Sonda, skinDe } from '../skins.js';
import { CAPA } from '../camera.js';
import { arma1 } from './fluxo.js';
let g = null, de = '', qual = -1;
const passo = dt => g?.userData.passo(J.op.reduz ? .004 : dt);
export const Capa = {
  get obj() { return g; },
  entra() {
    const k = arma1(), s = skinDe(null, k) || '', id = k + s; if (g && id === de) return; this.sai(); if (!J.cena || !Mundo.pronto || !Corpo.vitrine || !ARMAS[k]) return; if (qual < 0) qual = um(6);
    try { g = Corpo.vitrine(qual > 2 ? 1 : 0, qual % 3, k, s); } catch (e) { console.warn('capa', e.message); } if (!g) return; de = id;
    g.position.set(CAPA.x, CAPA.y, CAPA.z); g.rotation.y = CAPA.yaw + Math.PI + .38; g.traverse(m => { if (m.isMesh) m.castShadow = true; }); g.updateMatrixWorld(true);
    const p = g.position.clone(); p.y += 1.2; const l = Sonda.em(p, Sonda.novo()) || null; if (l) g.userData.estudio({ amb: Array.from({ length: 6 }, (_, i) => [0, 1, 2].map(c => l.amb[i * 3 + c] * 1.15)), sol: Mundo.solEm(p) }); J.cena.add(g); J.capa = passo;
  },
  sai() { if (!g) return; J.capa = null; g.userData.solta?.(); g.removeFromParent(); g = null; de = ''; }
};
