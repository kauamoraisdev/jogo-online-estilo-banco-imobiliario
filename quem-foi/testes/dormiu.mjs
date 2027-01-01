/* Uma pessoa com o jogo aberto que nunca toca em nada: o jogo segue por ela, nunca acusa por ela e so mostra carta que ela tem?  node testes/dormiu.mjs [partidas] */
import { Regras as R, semente, mesa, copia } from './motor.mjs'; import { conta } from './ajuda.mjs';
const diz = conta(), N = +process.argv[2] || 60, esperas = [], resp = []; let acusou = 0, mentiu = 0, presas = 0, fins = 0;
for (let k = 0; k < N; k++) {
  R.sorte = semente(7000 + k); const js = mesa(3 + k % 6, true); js[0].bot = false; const S = R.novo(js, { tempo: 120, nivel: 'medio' }, 0), eu = S.js.findIndex(p => p.id === 'p0'); let t = 0, vez0 = null, fase = null, desde = 0, n = 0;
  while (S.fase !== 'fim' && n++ < 200000) {
    const minha = S.vez === eu && S.fase !== 'abre', q = R.quem(S) === eu, ch = S.fs + S.fase; if (minha && vez0 === null) vez0 = Math.max(t, S.livre); if (!minha && vez0 !== null) { esperas.push((t - vez0) / 1000); vez0 = null; } if (q && S.fase === 'responde' && fase !== ch) desde = Math.max(t, S.livre); const antes = { f: S.fase, q, pal: copia(S.pal), ac: S.acu }; fase = ch; t += 500;
    if (R.tique(S, t)) { if (antes.q && S.acu && !antes.ac && S.acu.q === eu) acusou++; if (antes.q && antes.f === 'responde') { resp.push((t - desde) / 1000); if (S.pal && S.pal.resp === eu && !S.js[eu].mao.includes(S.pal.carta)) mentiu++; } }
  }
  if (S.fase === 'fim') fins++; else presas++;
}
esperas.sort((a, b) => a - b); resp.sort((a, b) => a - b); const m = a => a[a.length >> 1];
diz(fins === N, 'com uma pessoa dormindo a partida sempre acaba', `${fins} de ${N}`); diz(!acusou, 'o jogo nunca acusa por ela', acusou); diz(resp.length > 20 && !mentiu, 'responde por ela com carta que ela tem', `${resp.length} respostas, ${m(resp)} s cada (a maior ${resp[resp.length - 1]} s)`);
diz(esperas[esperas.length - 1] <= 200, 'a mesa nao espera mais de 200 s por vez dela', `meio ${m(esperas)} s, maior ${esperas[esperas.length - 1]} s, ${esperas.length} vezes`); diz.fim();
