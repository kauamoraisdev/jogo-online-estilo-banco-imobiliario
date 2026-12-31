/* Materiais e luz assada do mapa. mundo.js chama Mapa.monta(cena do visual.glb, mapa.json) logo depois de carregar. Dono: mz-mapa. (versao inicial: cores simples) */
import * as THREE from 'three';
const COR = { piso: [.8, .8, .78, .7], piso_of: [.62, .64, .64, .5], concreto: [.74, .74, .72, .85], reboco: [1, 1, 1, .85], telha: [1, 1, 1, .5], cont: [1, 1, 1, .6], chapa: [1, 1, 1, .55], xadrez: [.7, .7, .7, .5], madeira: [.8, .7, .55, .8], persiana: [1, 1, 1, .6], areia: [.76, .68, .5, .95], translucida: [.9, .95, .9, .4] };
export const Mapa = {
  uniforms: {},
  async monta(vis, dados) { const mats = new Map(); vis.traverse(o => { if (!o.isMesh) return; const n = o.material.name; if (!mats.has(n)) { const c = COR[n] || [1, 1, 1, .6]; mats.set(n, new THREE.MeshStandardMaterial({ name: n, color: new THREE.Color(c[0], c[1], c[2]), roughness: c[3], vertexColors: true, ...(n === 'grade' ? { transparent: true, opacity: .35, depthWrite: false } : {}) })); } o.material = mats.get(n); o.castShadow = n !== 'grade'; o.receiveShadow = true; o.matrixAutoUpdate = false; }); },
  passo(dt) {}
};
