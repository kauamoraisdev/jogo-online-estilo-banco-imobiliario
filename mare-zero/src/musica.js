/* Musica original (ferramentas/som_musica.py). Dono: mz-som. Tema no menu, em laco; fecho curto de vitoria ou derrota; NADA durante o tiroteio. O tema sai da memoria quando a partida comeca. */
import { E, J } from './base.js';
import { Partida } from './partida.js';
import { Som, NADA, pede } from './som.js';
let tema = NADA, fecho = NADA, tFora = 0, quer = 0;
export const Musica = {
  get tocando() { return tema.viva ? 'tema' : fecho.viva ? 'fecho' : ''; },
  inicia() { E.on('som-tabela', () => { if (J.fase === 'menu') pede('tema'); }); E.on('som', () => { if (J.fase === 'menu') pede('tema', true); }); },
  passo(dt) {
    if (!Som.ctx) return; if (J.fase === 'menu') { tFora = 0; if (!tema.viva && !fecho.viva && J.op.musica > 0 && J.op.som > 0) { if (Som.tem('tema')) tema = Som.toca('tema', { laco: true, prio: 10, ataque: 1.6 }); else if ((quer -= dt) <= 0) { quer = 3; pede('tema', true); } } return; }
    if (tema.viva) tema.para(1.1); if (tFora >= 0 && (tFora += dt) > 1.6) { tFora = -1; Som.larga('tema'); }
  }
};
E.on('partida', d => {
  if (d.fase === 'jogando') pede('fecho'); if (d.fase === 'fim') { const v = Partida.vence, eu = J.eu; if (!eu || v === -1 || v === null || v === undefined) return; const g = Partida.times() ? v === eu.time : v === eu.id; fecho = Som.toca(g ? 'vitoria' : 'derrota', { prio: 10, t: .5 }); } else if (fecho.viva) { fecho.para(.6); fecho = NADA; }
});
E.on('som-refeito', () => { tema = fecho = NADA; });
