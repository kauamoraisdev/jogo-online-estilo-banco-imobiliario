/* Materiais e luz assada do mapa. mundo.js chama Mapa.monta(cena do visual.glb, mapa.json) logo depois de carregar. Dono: realismo-mapa. */
export const Mapa = { async monta(vis, dados) { vis.traverse(o => { if (o.isMesh) o.matrixAutoUpdate = false; }); }, passo(dt) {} };
