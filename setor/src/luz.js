/* Luz ambiente por ponto do mapa (sondas) para tudo que se mexe. Dono: realismo-luz.
   Luz.em(p, alvo): alvo = {sol:0..1, cor:THREE.Color} ; Luz.aplica(material): liga o material do soldado/arma a essa luz. */
import * as THREE from 'three';
import { Mundo } from './mundo.js';
export const Luz = { async inicia() {}, em(p, alvo = { sol: 1, cor: new THREE.Color(1, 1, 1) }) { alvo.sol = Mundo.pronto ? Mundo.solEm(p) : 1; return alvo; }, aplica(m) { return m; }, passo(dt) {} };
