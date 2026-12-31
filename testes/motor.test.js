// node testes/motor.test.js [semente]
'use strict';
const assert = require('assert');
const M = require('../motor.js');
const t0 = Date.now(), semente = +process.argv[2] || 7;
let s = semente;
Math.random = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const R = n => Math.floor(Math.random() * n), J = x => JSON.stringify(x);
const gente = (n, bot) => Array.from({ length: n }, (_, i) => ({ id: 'p' + i, nome: 'J' + i, b: i, bot }));
const passes = M.SORTE.filter(c => c.passe).length;

function confere(S) {
  assert.deepStrictEqual(JSON.parse(J(S)), S, 'S nao sobrevive ao JSON');
  S.js.forEach((p, i) => {
    assert(Number.isInteger(p.din) && p.din >= 0, 'saldo ' + p.din);
    assert(p.pos >= 0 && p.pos < 40 && Number.isInteger(p.pos));
    assert(p.preso >= 0 && p.preso <= 3); if (p.preso) assert.equal(p.pos, 10);
    if (p.fora) { assert.equal(p.din, 0); assert(!S.dono.includes(i)); assert.equal(p.passe, 0); }
  });
  for (let c = 0; c < 40; c++) {
    const C = M.CASAS[c], d = S.dono[c];
    assert(d === null || (C.p && S.js[d] && !S.js[d].fora));
    if (S.hip[c]) assert(d !== null);
    if (S.casas[c]) { assert(C.t === 'lugar' && S.casas[c] <= 5); assert(M.GRUPOS[C.g].every(k => S.dono[k] === d && !S.hip[k] && Math.abs(S.casas[k] - S.casas[c]) <= 1)); }
  }
  assert.equal(S.js.reduce((a, p) => a + p.passe, 0) + S.baralho.sorte.filter(i => M.SORTE[i].passe).length + (S.fase === 'carta' && M.SORTE[S.carta.i].passe ? 1 : 0), passes);
  const viv = S.js.filter(p => !p.fora).length;
  assert.equal(S.fase === 'fim', S.vencedor !== null); assert.equal(S.fase === 'dever', !!S.divida);
  if (S.fase === 'fim') { assert.equal(S.ranking.length, S.js.length); return; }
  assert(viv > 1 && !S.js[S.vez].fora); assert.equal(S.fila.length && S.fase !== 'dever' ? 1 : 0, 0);
  assert.equal(S.fase === 'prenda', S.juiz !== null);
  if (S.divida) assert(!S.js[S.divida.j].fora && (S.divida.para === null || !S.js[S.divida.para].fora));
  // sempre ha alguem que faz o jogo andar
  const anda = ['rolar', 'comprar', 'passar', 'ok', 'julgar', 'pagar', 'falir'];
  assert(S.js.some((_, j) => M.pode(S, j).some(a => anda.includes(a.t))), 'travou em ' + S.fase);
}
// refaz o dinheiro a partir dos eventos
function contas(A, r) {
  const d = A.js.map(p => p.din);
  for (const e of r.ev) if (e.t === 'grana') { assert(e.v > 0); if (e.de !== null) d[e.de] -= e.v; if (e.para !== null) d[e.para] += e.v; }
  const caiu = r.ev.filter(e => e.t === 'falencia' && e.para === null).map(e => e.j);
  r.S.js.forEach((p, i) => { if (caiu.includes(i)) return; const casas = r.ev.some(e => e.t === 'falencia' && e.j === i) ? A.casas.reduce((x, n, c) => x + (A.dono[c] === i ? n * M.CASAS[c].casa / 2 : 0), 0) : 0; assert.equal(d[i] + casas, p.din, 'evento grana nao bate'); });
}
function joga(S, j, a, agora) {
  const antes = J(S), r = M.age(S, j, a, agora);
  assert.equal(J(S), antes, 'age mudou o S recebido');
  if (r.erro) { assert(typeof r.erro === 'string' && !r.S); return null; }
  contas(S, r); confere(r.S); assert.equal(r.S.n, S.n + 1);
  return r.S;
}
const ok = (S, j, a, g) => { const r = M.age(S, j, a, g); assert(!r.erro, J(a) + ' ' + r.erro); contas(S, r); confere(r.S); return r; };
const nao = (S, j, a) => assert(M.age(S, j, a).erro, 'devia recusar ' + J(a));
const comDados = (a, b, f) => { const v = Math.random; let k = 0; Math.random = () => k < 2 ? ([a, b][k++] - .5) / 6 : v(); try { return f(); } finally { Math.random = v; } };
const mesa = (n, bot) => { const S = M.novo(gente(n, !!bot), {}, 0); S.vez = 0; return S; };

// ------------------------------------------------------------ casos escolhidos
(function regras() {
  const ids = 'saida veropeso prenda amazonas imposto aviao lencois sorte jeri jangada castigo pelourinho itaipu lacerda noronha aviao congresso prenda catedral pantanal ferias cataratas sorte botanico gramado aviao pampulha ponte porto masp policia arcos maracana prenda copacabana aviao sorte pao taxa cristo';
  assert.equal(M.CASAS.map(c => c.id).join(' '), ids);
  let S = mesa(3), r;
  r = comDados(1, 2, () => ok(S, 0, { t: 'rolar' })); assert.equal(r.S.fase, 'comprar'); nao(r.S, 1, { t: 'comprar' });
  r = ok(r.S, 0, { t: 'comprar' }); assert.equal(r.S.js[0].din, 1440); assert.equal(r.S.vez, 1); nao(r.S, 0, { t: 'comprar' });
  // cor inteira cobra o dobro; hipotecado nao cobra
  S = mesa(2); S.dono[1] = S.dono[3] = 1; r = comDados(1, 2, () => ok(S, 0, { t: 'rolar' })); assert.equal(r.S.js[1].din, 1508);
  S.hip[3] = true; r = comDados(1, 2, () => ok(S, 0, { t: 'rolar' })); assert.equal(r.S.js[1].din, 1500);
  // aeroportos e companhias
  S = mesa(2); S.dono[5] = S.dono[15] = S.dono[25] = 1; r = comDados(2, 3, () => ok(S, 0, { t: 'rolar' })); assert.equal(r.S.js[1].din, 1600);
  S = mesa(2); S.js[0].pos = 5; S.dono[12] = S.dono[28] = 1; r = comDados(3, 4, () => ok(S, 0, { t: 'rolar' })); assert.equal(r.S.js[1].din, 1570);
  // Saida exata e passando
  S = mesa(2); S.js[0].pos = 35; r = comDados(2, 3, () => ok(S, 0, { t: 'rolar' })); assert.equal(r.S.js[0].din, 1700); assert.equal(r.S.js[0].pos, 0);
  // terceira dupla
  S = mesa(2); S.duplas = 2; r = comDados(4, 4, () => ok(S, 0, { t: 'rolar' })); assert.equal(r.S.js[0].preso, 1); assert.equal(r.S.vez, 1);
  // dupla em lugar neutro joga de novo
  S = mesa(2); r = comDados(5, 5, () => ok(S, 0, { t: 'rolar' })); assert.equal(r.S.vez, 0); assert.equal(r.S.fase, 'rolar'); assert.equal(r.S.js[0].preso, 0);
  // policia nao paga a Saida
  S = mesa(2); S.js[0].pos = 27; r = comDados(1, 2, () => ok(S, 0, { t: 'rolar' })); assert.equal(r.S.js[0].din, 1500); assert.equal(r.S.js[0].preso, 1);
  // prisao: dupla solta e nao repete
  S = r.S; S.vez = 0; S.fase = 'rolar'; r = comDados(5, 5, () => ok(S, 0, { t: 'rolar' })); assert.equal(r.S.js[0].pos, 20); assert.equal(r.S.vez, 1);
  // terceira falha: paga e anda; sem dinheiro, deve e depois anda
  S.js[0].preso = 3; r = comDados(4, 6, () => ok(S, 0, { t: 'rolar' })); assert.equal(r.S.js[0].din, 1450); assert.equal(r.S.js[0].pos, 20);
  S.js[0].din = 10; S.dono[39] = 0; r = comDados(4, 6, () => ok(S, 0, { t: 'rolar' })); assert.equal(r.S.fase, 'dever'); nao(r.S, 0, { t: 'pagar' });
  r = ok(r.S, 0, { t: 'hipotecar', c: 39 }); nao(r.S, 0, { t: 'resgatar', c: 39 }); r = ok(r.S, 0, { t: 'pagar' }); assert.equal(r.S.js[0].pos, 20); assert.equal(r.S.js[0].din, 160);
  // construir por igual, hotel, vender, hipoteca
  S = mesa(2); S.dono[1] = 0; nao(S, 0, { t: 'construir', c: 1 }); S.dono[3] = 0;
  S = ok(S, 0, { t: 'construir', c: 1 }).S; nao(S, 0, { t: 'construir', c: 1 }); nao(S, 0, { t: 'hipotecar', c: 3 });
  for (const c of [3, 1, 3, 1, 3, 1, 3, 1, 3]) S = ok(S, 0, { t: 'construir', c }).S;
  assert.deepEqual([S.casas[1], S.casas[3], S.js[0].din], [5, 5, 1000]); nao(S, 0, { t: 'construir', c: 1 });
  S = ok(S, 0, { t: 'venderCasa', c: 1 }).S; nao(S, 0, { t: 'venderCasa', c: 1 }); assert.equal(S.js[0].din, 1025);
  S = mesa(2); S.dono[39] = 0; S = ok(S, 0, { t: 'hipotecar', c: 39 }).S; assert.equal(S.js[0].din, 1700); S = ok(S, 0, { t: 'resgatar', c: 39 }).S; assert.equal(S.js[0].din, 1480);
  // falencia do da vez para outro jogador, com casas
  S = mesa(3); S.dono[1] = S.dono[3] = 0; S.casas[1] = S.casas[3] = 1; S.dono[39] = 1; S.js[0].din = 5; S.js[0].pos = 36; S.js[0].passe = 1; S.baralho.sorte.splice(S.baralho.sorte.findIndex(i => M.SORTE[i].passe), 1);
  r = comDados(1, 2, () => ok(S, 0, { t: 'rolar' })); assert.equal(r.S.fase, 'dever'); r = ok(r.S, 0, { t: 'falir' });
  assert.equal(r.S.dono[1], 1); assert.equal(r.S.js[1].din, 1555); assert.equal(r.S.js[1].passe, 1); assert.equal(r.S.vez, 1); assert(r.ev.some(e => e.t === 'grupo'));
  // falencia para o banco libera tudo
  S = mesa(3); S.dono[1] = 0; S.hip[1] = true; S.js[0].din = 5; r = comDados(1, 3, () => ok(S, 0, { t: 'rolar' })); r = ok(r.S, 0, { t: 'falir' }); assert.equal(r.S.dono[1], null); assert.equal(r.S.hip[1], false);
  // cada um te paga: um quebra no meio, os outros seguem pagando
  const carta = (S, f) => { const i = M.SORTE.findIndex(f); S.fase = 'carta'; S.carta = { k: 'sorte', i, txt: M.SORTE[i].txt }; return S; };
  S = mesa(4); S.js[1].din = 3; S.js[2].din = 4; carta(S, c => c.todos > 0); r = ok(S, 0, { t: 'ok' }); assert.equal(r.S.divida.j, 1); nao(r.S, 0, { t: 'falir' });
  r = ok(r.S, 1, { t: 'falir' }); assert.equal(r.S.divida.j, 2); r = ok(r.S, 2, { t: 'falir' }); assert.equal(r.S.js[0].din, 1537); assert.equal(r.S.vez, 3);
  S = mesa(2); S.js[1].din = 3; carta(S, c => c.todos > 0); r = ok(S, 0, { t: 'ok' }); r = ok(r.S, 1, { t: 'falir' }); assert.equal(r.S.fase, 'fim'); assert.equal(r.S.vencedor, 0);
  assert.deepEqual(M.pode(r.S, 0), []); nao(r.S, 0, { t: 'rolar' }); assert.equal(M.bot(r.S), null);
  // eu pago a cada um e quebro no meio
  S = mesa(4); S.js[0].din = 30; carta(S, c => c.todos < 0); r = ok(S, 0, { t: 'ok' }); r = ok(r.S, 0, { t: 'falir' }); assert.equal(r.S.js[2].din, 1510); assert.equal(r.S.vez, 1);
  // voltar 3 cai em outra carta (36 -> 33)
  S = mesa(3); S.js[0].pos = 36; carta(S, c => c.volta); r = ok(S, 0, { t: 'ok' }); assert.equal(r.S.fase, 'prenda'); assert.equal(r.S.juiz, 1); nao(r.S, 0, { t: 'julgar', ok: true }); nao(r.S, 1, { t: 'julgar', ok: 'sim' });
  let q = ok(r.S, 1, { t: 'julgar', ok: true }); assert.equal(q.S.js[0].din, 1600);
  q = ok(r.S, 0, { t: 'bot', j: 1, liga: true }); assert.equal(q.S.juiz, 2); q = ok(q.S, 0, { t: 'bot', j: 2, liga: true }); assert.equal(q.S.juiz, 0);
  // ofertas
  S = mesa(3); S.dono[1] = 0; S.dono[3] = 1; const of = { t: 'propor', para: 1, dou: [1], quero: [3], din: 50 };
  r = ok(S, 0, of, 1); nao(r.S, 2, { t: 'aceitar' }); nao(r.S, 0, { t: 'aceitar' }); assert(M.age(r.S, 0, of, 2).erro);
  q = ok(r.S, 1, { t: 'aceitar' }); assert.deepEqual([q.S.dono[1], q.S.dono[3], q.S.js[0].din], [1, 0, 1450]); nao(q.S, 1, { t: 'aceitar' });
  assert.equal(ok(r.S, 0, { t: 'hipotecar', c: 1 }).S.oferta, null); assert.equal(ok(r.S, 0, { t: 'cancelar' }).S.oferta, null); assert.equal(ok(r.S, 1, { t: 'recusar' }).S.oferta, null);
  for (const x of [{ para: 0 }, { para: 9 }, { para: '1' }, { dou: [1, 1] }, { dou: [3] }, { dou: null }, { quero: [2] }, { quero: [1.5] }, { quero: ['3'] }, { din: 1.5 }, { din: '50' }, { din: NaN }, { din: Infinity }, { din: 99999 }, { din: -99999 }, { dou: [], quero: [], din: 5 }, { dou: [], din: 0 }]) nao(S, 0, { ...of, ...x });
  // oferta com quem faliu cai
  S = mesa(3); S.dono[1] = 0; S.dono[5] = 1; S.oferta = { de: 1, para: 0, dou: [5], quero: [1], din: 0, ate: 1e15 }; S.js[0].din = 5; S.fase = 'dever'; S.divida = { j: 0, v: 200, para: null, m: 'x' };
  assert.equal(ok(S, 0, { t: 'falir' }).S.oferta, null);
  // hora do fim
  S = M.novo(gente(3), { minutos: 1 }, 1000); S.vez = 0; S.dono[39] = 2; S.js[0].preso = 1; S.js[0].pos = 10;
  r = comDados(1, 2, () => ok(S, 0, { t: 'rolar' }, 60999)); assert.equal(r.S.fase, 'rolar'); r = comDados(1, 2, () => ok(S, 0, { t: 'rolar' }, 61000)); assert.equal(r.S.fase, 'fim'); assert.equal(r.S.vencedor, 2);
  for (const n of [0, 1, 9]) assert.throws(() => M.novo(gente(n), {}, 0));
})();

// -------------------------------------------------------------- so maquinas
const tab = {}; let passos = 0;
for (let n = 2; n <= 8; n++) {
  const turnos = []; let semFim = 0;
  for (let k = 0; k < 60; k++) {
    let S = M.novo(gente(n, true), { prendas: k % 3 > 0 }, 0), seguidas = 0, turno = 0, i = 0;
    for (; S.fase !== 'fim' && S.turno < 3000; i++) {
      const b = M.bot(S, i); assert(b, 'maquina parou em ' + S.fase);
      const N = joga(S, b.j, b.acao, i * 1000); assert(N, 'maquina fez jogada invalida ' + J(b)); S = N; passos++;
      if (S.turno === turno) assert(++seguidas < 300, 'laco na mesma vez'); else { turno = S.turno; seguidas = 0; }
    }
    if (S.fase === 'fim') turnos.push(S.turno); else semFim++;
  }
  turnos.sort((a, b) => a - b);
  tab[n] = { media: Math.round(turnos.reduce((a, b) => a + b, 0) / turnos.length), mediana: turnos[turnos.length >> 1], maior: turnos[turnos.length - 1], semFim };
}
console.table(tab);

// ------------------------------------------------ acoes aleatorias e lixo da rede
const lixo = [null, undefined, -1, 40, 1.5, '3', NaN, Infinity, {}, [], true, '__proto__', 1e99];
const tipos = ['rolar', 'comprar', 'passar', 'ok', 'julgar', 'fianca', 'passe', 'pagar', 'falir', 'construir', 'venderCasa', 'hipotecar', 'resgatar', 'propor', 'aceitar', 'recusar', 'cancelar', 'bot', 'constructor', ''];
const qq = f => R(6) ? f() : lixo[R(lixo.length)];
let boas = 0, ruins = 0, fins = 0; const usadas = {};
for (let k = 0; k < 250; k++) {
  const n = 2 + k % 7; let S = M.novo(gente(n, false).map(p => ({ ...p, bot: !R(3) })), { dinheiro: [1500, 300, 60][k % 3], prendas: !!R(2), minutos: R(4) ? 0 : 8 }, 0);
  for (let i = 0; i < 700 && S.fase !== 'fim'; i++) {
    let j, a; const d = R(10), g = i * 1000;
    if (d < 6) { j = R(n); const p = M.pode(S, j).filter(x => x.t !== 'propor'); if (!p.length) continue; a = p[R(p.length)]; if (a.t === 'falir' && R(3)) continue; const N = joga(S, j, a, g); assert(N, 'pode mentiu: ' + J(a)); usadas[a.t] = 1; S = N; boas++; continue; }
    if (d < 7) { const b = M.bot(S, g); if (!b) continue; const N = joga(S, b.j, b.acao, g); assert(N); S = N; continue; }
    j = qq(() => R(n)); const meus = [], dele = []; const para = R(n); S.dono.forEach((x, c) => { if (x === j) meus.push(c); else if (x === para) dele.push(c); });
    const t = R(3) ? tipos[R(tipos.length)] : 'propor';
    a = R(40) ? { t, c: qq(() => R(40)), ok: qq(() => !R(2)), j: qq(() => R(n)), liga: qq(() => !R(2)), para: qq(() => para), dou: qq(() => meus.filter(() => !R(3))), quero: qq(() => dele.filter(() => !R(3))), din: qq(() => R(400) - 200) } : lixo[R(lixo.length)];
    const permitido = typeof j === 'number' && S.js[j] && a && !['propor', 'bot'].includes(a.t) ? M.pode(S, j).some(x => x.t === a.t && (x.c === undefined || x.c === a.c)) : null;
    const N = joga(S, j, a, g);
    if (N) { usadas[a.t] = 1; boas++; if (permitido !== null) assert(permitido, 'aceitou fora do pode: ' + J(a)); S = N; } else ruins++;
  }
  if (S.fase === 'fim') fins++;
}
assert.equal(Object.keys(usadas).length, 18, 'acoes nunca aceitas: ' + tipos.filter(t => !usadas[t]));
console.log(`semente ${semente}: ${passos} passos de maquina; aleatorio: ${boas} aceitas, ${ruins} recusadas, ${fins} terminadas; ${((Date.now() - t0) / 1000).toFixed(1)} s. TUDO CERTO`);
