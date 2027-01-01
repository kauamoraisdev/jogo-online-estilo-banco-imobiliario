/* prova da planta: node blender/planta-confere.js  (sai com 1 se algo estiver errado) */
const fs = require('fs'), path = require('path');
const M = require((process.argv[2] || '-')[0] !== '-' ? path.resolve(process.argv[2]) : '../mapa.js');
const mov = JSON.parse(fs.readFileSync(path.join(__dirname, 'planta-moveis.json')));
let erros = 0, provas = 0;
const ok = (b, t) => { provas++; if (!b) { erros++; console.log('ERRO:', t); } };
const D = { N: [0, -1], S: [0, 1], L: [1, 0], O: [-1, 0] }, VZ = Object.values(D);
const g = (c, l) => (M.grade[l] || '')[c] || '#', dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
ok(M.grade.length === M.L && M.grade.every(x => x.length === M.C), 'tamanho da grade');
ok(M.grade.every(x => /^[#.+a-k]+$/.test(x)), 'letra estranha');
ok(M.salas.length === 11 && M.inicio.length === 8, '11 comodos e 8 inicios');
const corr = []; for (let l = 0; l < M.L; l++) for (let c = 0; c < M.C; c++) if (g(c, l) === '.') corr.push(c + ',' + l);
function mede(c, l, fora) { // passos em casas de corredor
  const d = { [c + ',' + l]: 0 }, f = [[c, l]];
  for (const [x, y] of f) for (const [a, b] of VZ) { const k = (x + a) + ',' + (y + b); if (g(x + a, y + b) === '.' && !(k in d) && k !== fora) { d[k] = d[x + ',' + y] + 1; f.push([x + a, y + b]); } }
  return d;
}
ok(Object.keys(mede(...M.inicio[0])).length === corr.length, 'corredor partido em pedacos');
// corredor nunca mais largo que 2 (fora a volta do hall e as esquinas): conta blocos 3x3
let largo = 0; for (const k of corr) { const [c, l] = k.split(',').map(Number); let t = 1; for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) if (g(c + a, l + b) !== '.') t = 0; largo += t; }
ok(largo <= 4, 'corredor largo demais: ' + largo);
const frente = new Set();
M.salas.forEach((s, k) => {
  const le = String.fromCharCode(97 + k), n = s.nome;
  ok(M.grade.join('').includes(le), n + ' sem chao');
  // comodo inteirico
  const cs = []; for (let l = 0; l < M.L; l++) for (let c = 0; c < M.C; c++) if (g(c, l) === le) cs.push([c, l]);
  const v = new Set([cs[0].join()]), f = [cs[0]]; for (const [x, y] of f) for (const [a, b] of VZ) if (g(x + a, y + b) === le && !v.has((x + a) + ',' + (y + b))) { v.add((x + a) + ',' + (y + b)); f.push([x + a, y + b]); }
  ok(v.size === cs.length, n + ' partido');
  ok(s.portas.length >= 2 && s.portas.length <= 4, n + ': quantidade de portas');
  s.portas.forEach(p => { const d = D[p.dir]; frente.add(p.c + ',' + p.l); ok(d && g(p.c, p.l) === '.' && g(p.c + d[0], p.l + d[1]) === le, `${n}: porta ${p.c},${p.l},${p.dir} fora do lugar`); });
  // longe de parede: distancia ate a borda do piso do comodo
  const dentro = (c, l) => g(Math.round(c), Math.round(l)) === le;
  const folga = (q, r) => { for (let a = 0; a < 16; a++) if (!dentro(q[0] + r * Math.cos(a * Math.PI / 8), q[1] + r * Math.sin(a * Math.PI / 8))) return false; return true; };
  ok(s.vagas.length === 8 && s.coisas.length === 8, n + ': 8 vagas e 8 lugares');
  const F = Object.entries(mov[k]), dr = (q, r) => Math.hypot(Math.max(r[0] - q[0], 0, q[0] - r[2]), Math.max(r[1] - q[1], 0, q[1] - r[3]));
  s.vagas.forEach((q, i) => {
    ok(folga(q, 0.5), `${n}: vaga ${i} perto da parede`);
    s.vagas.forEach((w, j) => j > i && ok(dist(q, w) >= 0.9, `${n}: vagas ${i} e ${j} juntas ${dist(q, w).toFixed(2)}`));
    F.forEach(([m, r]) => ok(dr(q, r) >= 0.4, `${n}: vaga ${i} encosta em ${m} ${dr(q, r).toFixed(2)}`));
    s.portas.forEach(p => { const d = D[p.dir]; ok(dist(q, [p.c + d[0], p.l + d[1]]) >= 0.85, `${n}: vaga ${i} na porta ${p.c},${p.l}`); });
    if (s.alcapao) ok(dist(q, s.alcapao) >= 0.85, `${n}: vaga ${i} no alcapao`);
  });
  s.coisas.forEach((q, i) => {
    ok(folga(q, 0.2), `${n}: objeto ${i} na parede`);
    s.coisas.forEach((w, j) => j > i && ok(dist(q, w) >= 0.75, `${n}: objetos ${i} e ${j} juntos ${dist(q, w).toFixed(2)}`));
    s.vagas.forEach((w, j) => ok(dist(q, w) >= 0.7, `${n}: objeto ${i} na vaga ${j} ${dist(q, w).toFixed(2)}`));
    if (s.alcapao) ok(dist(q, s.alcapao) >= 0.85, `${n}: objeto ${i} no alcapao`);
    s.portas.forEach(p => { const d = D[p.dir]; ok(dist(q, [p.c + d[0], p.l + d[1]]) >= 0.85, `${n}: objeto ${i} na porta`); });
  });
  s.portas.forEach(p => { const d = D[p.dir], q = [p.c + d[0], p.l + d[1]]; F.forEach(([m, r]) => ok(dr(q, r) >= 0.35, `${n}: ${m} tampa a porta ${p.c},${p.l}`)); });
  if (s.alcapao) F.forEach(([m, r]) => ok(dr(s.alcapao, r) >= 0.3, `${n}: ${m} em cima do alcapao`));
  ok((s.passagem === null) === (s.alcapao === null), n + ': passagem sem alcapao');
  if (s.passagem !== null) ok(M.salas[s.passagem].passagem === k && s.passagem !== k, n + ': passagem de mao unica');
  const [a, b, c, d] = s.foco; ok(cs.every(([x, y]) => x >= a && x <= c && y >= b && y <= d), n + ': foco corta o comodo');
});
ok(M.salas.filter(s => s.passagem !== null).length === 4, 'dois pares de passagens');
// passos como no motor: sair pisa na casa da porta (1), anda, entrar gasta 1. De todo comodo, 3 outros com ate 8; de toda porta, 2 outros com ate 10
const alcance = [], porPorta = [];
M.salas.forEach((s, k) => {
  const melhor = {};
  s.portas.forEach(p => {
    const d = mede(p.c, p.l); let n = 0;
    M.salas.forEach((t, j) => { if (j !== k) { const m = Math.min(...t.portas.map(q => d[q.c + ',' + q.l])) + 2; melhor[j] = Math.min(melhor[j] || 99, m); if (m <= 10) n++; } });
    porPorta.push(n); ok(n >= 2, `${s.nome} porta ${p.c},${p.l}: so ${n} comodos com ate 10`);
  });
  const perto = Object.entries(melhor).filter(x => x[1] <= 8).sort((a, b) => a[1] - b[1]);
  if (process.argv.includes('-v')) console.log(s.nome.padEnd(15), perto.map(x => M.salas[x[0]].nome + ' ' + x[1]).join(', '));
  alcance.push(perto.length); ok(perto.length >= 3, `${s.nome}: so ${perto.map(x => M.salas[x[0]].nome + ' ' + x[1])}`);
});
const ini = M.inicio.map(([c, l]) => { const d = mede(c, l), r = M.salas.map(t => Math.min(...t.portas.map(q => d[q.c + ',' + q.l])) + 1).sort((a, b) => a - b); ok(g(c, l) === '.', 'inicio fora'); ok(!frente.has(c + ',' + l), `inicio ${c},${l} na frente de porta`); return r; });
ok(new Set(M.inicio.map(String)).size === 8, 'inicio repetido');
for (const n of [0, 1, 2]) { const x = ini.map(r => r[n]); ok(Math.max(...x) - Math.min(...x) <= (n ? 4 : 2), `inicio injusto no ${n + 1}o comodo: ${x}`); }
// uma peca parada em qualquer casa nao tranca comodo nenhum
for (const k of corr) {
  const base = mede(9, k === '9,14' ? 8 : 14, k);
  M.salas.forEach(s => ok(s.portas.some(p => p.c + ',' + p.l !== k && (p.c + ',' + p.l) in base), `${s.nome} trancado por uma peca em ${k}`));
}
const I = M.img; ok(Math.abs(I.dy / I.dx - Math.sin(62 * Math.PI / 180)) < 1e-6, 'dy'); ok(I.x0 - I.dx / 2 > 0 && I.x0 + (M.C - 0.5) * I.dx < I.w && I.y0 + (M.L - 0.5) * I.dy < I.h, 'imagem corta a planta');
console.log(`${provas} provas, ${erros} erros. Corredor: ${corr.length} casas. Comodos ao alcance de 8 passos ${Math.min(...alcance)} a ${Math.max(...alcance)} (por porta, ate 10: ${Math.min(...porPorta)} a ${Math.max(...porPorta)}). Inicios (comodo mais perto, 2o, 3o): ${ini.map(r => r.slice(0, 3).join('/')).join(' ')}`);
process.exit(erros ? 1 : 0);
