/* Partidas inteiras de maquina contra maquina, com conferencia a cada passo. node testes/regras.test.cjs [partidas por mesa] */
const fs = require('fs'), path = require('path'), J = path.join(__dirname, '..'); globalThis.window = globalThis; if (fs.existsSync(path.join(J, 'mapa.js'))) globalThis.Mapa = require(path.join(J, 'mapa.js')) || globalThis.Mapa; else require('./anim-mapa.js');
const R = require(path.join(J, 'regras.js')); require(path.join(J, 'maquina.js')); let mal = 0, n = 0; const ok = (c, t, x) => { n++; if (!c) { mal++; if (mal < 12) console.log('FALHOU', t, x ?? ''); } };
const N = +(process.argv[2] || 60); globalThis.Mapa.provisoria && console.log('(planta provisoria)');
const confere = (S, a) => {
  const todas = [...S.env, ...S.js.flatMap(p => p.mao)].sort((x, y) => x - y); ok(todas.length === 27 && todas.every((k, i) => k === i), 'as 27 cartas', todas.length);
  const oc = S.pos.filter(p => p.s == null).map(p => p.l * 100 + p.c); ok(new Set(oc).size === oc.length, 'duas pecas na mesma casa'); ok(S.pos.every(p => p.s != null || Mapa.grade[p.l][p.c] === '.'), 'peca fora do corredor'); const vg = S.pos.filter(p => p.s != null).map(p => p.s * 10 + p.v); ok(new Set(vg).size === vg.length, 'mesma vaga');
  const pub = R.fecha(S, 'ABCD'), t = JSON.stringify({ ...pub, cofre: 0 }); ok(!/"mao"|"vistas"|"mostrei"/.test(t) && pub.env === null && !(pub.pal && pub.pal.carta != null), 'segredo na parte aberta'); ok(JSON.stringify(R.abre(JSON.parse(JSON.stringify(pub)), 'ABCD')) === JSON.stringify(R.abre(JSON.parse(JSON.stringify(R.fecha(R.abre(pub, 'ABCD'), 'ABCD'))), 'ABCD')) && JSON.stringify(R.abre(pub, 'ABCD').js.map(p => p.mao)) === JSON.stringify(S.js.map(p => p.mao)), 'cofre abre igual');
};
for (const nivel of ['facil', 'medio', 'dificil']) for (let g = 3; g <= 8; g++) {
  let rod = 0, acert = 0, err = 0, max = 0, pal = 0, tempo = 0; const cad = Array(g).fill(0);
  for (let x = 0; x < N; x++) {
    const bs = R.mistura([...Array(8).keys()]), S = R.novo(Array.from({ length: g }, (_, i) => ({ id: 'm' + i, nome: 'M' + i, b: bs[i], bot: true })), { tempo: 60, nivel }, 0); let t = 0, k = 0; const ini = S.vez; confere(S);
    while (S.fase !== 'fim' && k++ < 6000) { t = Math.max(t, S.livre) + S.pensa; const f = S.fs; R.tique(S, t); ok(S.fs !== f, 'parou em ' + S.fase); confere(S); for (const p of S.js) { const v = R.vista(S, p.id), i = S.js.indexOf(p); ok(!(v.pal && v.pal.carta != null && v.pal.q !== i && v.pal.resp !== i), 'viu carta alheia'); } }
    ok(S.fase === 'fim', 'partida sem fim', nivel + ' ' + g); rod += S.rodada; max = Math.max(max, S.rodada); pal += S.hist.length; tempo += t; if (S.venc != null) { acert++; cad[(S.venc - ini + g) % g]++; } err += S.js.filter(p => p.elim).length;
  }
  ok(err === 0, 'maquina acusou errado', err); console.log(nivel.padEnd(8), g, 'na mesa | rodadas', (rod / N).toFixed(1), 'max', max, '| palpites', (pal / N).toFixed(1), '| minutos', (tempo / N / 60000).toFixed(1), '| acertos', acert + '/' + N, '| por lugar', cad.join(' '));
}
console.log(mal ? mal + ' FALHAS de ' + n : 'tudo certo: ' + n + ' conferencias'); process.exit(mal ? 1 : 0);
