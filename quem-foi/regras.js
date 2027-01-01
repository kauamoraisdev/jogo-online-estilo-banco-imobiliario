/* Quem Foi? - regras puras, sem tela e sem rede. Quem cria a sala roda este motor; os outros recebem o estado.
   Carta = 0..26: pessoa 0..7, objeto 8..15, comodo 16..26. Nada aqui decide pela tela: a tela le Regras.vista(S, id), que esconde o que a pessoa nao pode saber. */
(raiz => {
  'use strict';
  const M = raiz.Mapa || (typeof require === 'function' ? require('./mapa.js') : null);
  const PESSOAS = ['Dona Celeste', 'Doutor Ramiro', 'Chef Genaro', 'Madame Ivone', 'Capitão Nestor', 'Tina Faísca', 'Seu Osório', 'Lola Luar'];
  const OBJETOS = ['Atiçador de lareira', 'Estatueta de bronze', 'Frigideira de ferro', 'Taco de sinuca', 'Tesoura de jardim', 'Vidro de veneno', 'Pistola antiga', 'Abridor de cartas'];
  const SALAS = ['Cozinha', 'Sala de Jantar', 'Adega', 'Estufa', 'Biblioteca', 'Escritório', 'Sala de Música', 'Salão de Jogos', 'Sala de Estar', 'Suíte', 'Garagem'];
  const CORES = ['#2f6fde', '#2aa35a', '#ee7d1c', '#8a4bd6', '#17b5b8', '#d7322f', '#f2c21b', '#f0609e'];
  const NP = 8, NO = 8, NS = 11, TOTAL = 27, MIN = 3, MAX = 8;
  const nome = k => k < 8 ? PESSOAS[k] : k < 16 ? OBJETOS[k - 8] : SALAS[k - 16], tipo = k => k < 8 ? 0 : k < 16 ? 1 : 2;

  /* sorteio justo: sem resto torto e sem semente previsivel */
  let sorteia = n => { const b = new Uint32Array(1), lim = Math.floor(4294967296 / n) * n; do raiz.crypto.getRandomValues(b); while (b[0] >= lim); return b[0] % n; };
  const um = n => sorteia(n), mistura = a => { for (let i = a.length - 1; i > 0; i--) { const k = um(i + 1); [a[i], a[k]] = [a[k], a[i]]; } return a; };

  /* quanto cada animacao demora, para o relogio e as maquinas esperarem quem esta vendo */
  const DUR = { reparte: 7600, vez: 1100, dados: 1900, anda: e => 600 + e.cam.length * 250 + (e.s == null ? 0 : 500), passagem: 2200, palpite: 3600, leva: 900, naotem: 950, mostrou: 1300, ninguem: 1500, acusa: 4200, errou: 3200, preso: 1200, envelope: 7500 };

  /* ================= mapa ================= */
  const chave = (c, l) => l * 100 + c, VIZ = [[0, -1, 'N'], [1, 0, 'L'], [0, 1, 'S'], [-1, 0, 'O']], livre = (c, l) => M.grade[l]?.[c] === '.';
  let portasEm = null; const portas = () => { if (portasEm) return portasEm; portasEm = new Map(); M.salas.forEach((s, k) => s.portas.forEach(p => { const q = chave(p.c, p.l); if (!portasEm.has(q)) portasEm.set(q, []); portasEm.get(q).push(k); })); return portasEm; };
  /* aonde da para chegar com n passos: casas -> caminho, comodos -> caminho ate a porta. Entrar no comodo gasta um passo */
  const alcance = (S, b, n) => {
    const p = S.pos[b], ocup = new Set(); S.pos.forEach((q, i) => { if (i !== b && q.s == null) ocup.add(chave(q.c, q.l)); });
    const de = new Map(), casas = new Map(), salas = new Map(), fila = []; const cam = q => { const r = []; while (q != null) { r.unshift([q % 100, Math.floor(q / 100)]); q = de.get(q); } return r; };
    if (p.s != null) for (const o of M.salas[p.s].portas) { const q = chave(o.c, o.l); if (!ocup.has(q) && !de.has(q)) { de.set(q, null); fila.push([q, 1]); } }
    if (p.s == null) { const q = chave(p.c, p.l); de.set(q, null); fila.push([q, 0]); }
    for (let i = 0; i < fila.length; i++) {
      const [q, d] = fila[i], c = q % 100, l = Math.floor(q / 100); if (d > n) continue; if (d > 0) casas.set(q, d); if (d >= n) continue;
      for (const k of portas().get(q) || []) if (k !== p.s && !salas.has(k)) salas.set(k, { d: d + 1, q });
      for (const [x, y] of VIZ) { const v = chave(c + x, l + y); if (livre(c + x, l + y) && !ocup.has(v) && !de.has(v)) { de.set(v, q); fila.push([v, d + 1]); } }
    }
    const inicio = p.s == null ? 1 : 0; // o caminho comeca na casa seguinte a peca
    return { casas: [...casas.keys()].map(q => [q % 100, Math.floor(q / 100)]), salas: [...salas.keys()], caminho: a => { const q = a.s != null ? salas.get(a.s)?.q : casas.has(chave(a.c, a.l)) ? chave(a.c, a.l) : undefined; return q === undefined ? null : cam(q).slice(inicio); } };
  };
  /* distancia em passos de onde a peca esta ate cada comodo, sem contar quem esta no caminho (as maquinas usam para escolher o rumo) */
  const distancias = (p) => {
    const r = Array(NS).fill(99), v = new Map(), f = []; if (p.s != null) { r[p.s] = 0; for (const o of M.salas[p.s].portas) { v.set(chave(o.c, o.l), 1); f.push(chave(o.c, o.l)); } } else { v.set(chave(p.c, p.l), 0); f.push(chave(p.c, p.l)); }
    for (let i = 0; i < f.length; i++) { const q = f[i], d = v.get(q), c = q % 100, l = Math.floor(q / 100); for (const k of portas().get(q) || []) r[k] = Math.min(r[k], d + 1); for (const [x, y] of VIZ) { const w = chave(c + x, l + y); if (livre(c + x, l + y) && !v.has(w)) { v.set(w, d + 1); f.push(w); } } } return r;
  };
  const vaga = (S, s, b) => { const u = new Set(S.pos.filter((p, i) => i !== b && p.s === s).map(p => p.v)); for (let v = 0; v < 8; v++) if (!u.has(v)) return v; return 0; };
  const vagaObj = (S, s, o) => { const u = new Set(S.obj.filter((p, i) => i !== o && p.s === s).map(p => p.v)); for (let v = 0; v < 8; v++) if (!u.has(v)) return v; return 0; };

  /* ================= partida ================= */
  const conta = (S, e, agora) => { e.i = ++S.ne; const r = S.js[S.vez]?.bot && e.t !== 'reparte' && e.t !== 'envelope' ? S.op.ritmo : 1; if (r !== 1) e.r = r; S.ev.push(e); if (S.ev.length > 40) S.ev.shift(); const d = DUR[e.t]; S.livre = Math.max(S.livre, agora) + (typeof d === 'function' ? d(e) : d || 0) * r; };
  const fase = (S, f) => { S.fase = f; S.fs++; S.pensa = (900 + um(1500)) * (S.js[S.vez]?.bot ? S.op.ritmo : 1); };
  const novo = (gente, op, agora) => {
    const js = mistura(gente.map(({ id, nome: n, b, bot }) => ({ id, nome: n, b, bot: !!bot, fora: false, elim: false, mao: [], vistas: [], mostrei: [] })));
    const env = [um(NP), 8 + um(NO), 16 + um(NS)], monte = mistura([...Array(TOTAL).keys()].filter(k => !env.includes(k))), des = um(js.length); monte.forEach((k, i) => js[(i + des) % js.length].mao.push(k)); js.forEach(p => p.mao.sort((a, b) => a - b));
    const S = { id: Math.random().toString(36).slice(2, 8), js, env, op: { tempo: op?.tempo ?? 90, nivel: op?.nivel || 'medio', ritmo: op?.ritmo || 1 }, pos: M.inicio.map(([c, l]) => ({ c, l })), obj: [], veio: Array(NP).fill(false), vez: um(js.length), comeca: 0, rodada: 1, d: null, pal: null, acu: null, venc: null, hist: [], ev: [], ne: 0, fs: 0, livre: agora, pensa: 0, fase: '' };
    S.comeca = S.vez;
    /* quem nao tem dono comeca espalhado pelos comodos: assim ninguem parado tranca corredor */
    const soltos = mistura([...Array(NS).keys()]); let z = 0; for (let b = 0; b < NP; b++) if (!js.some(p => p.b === b)) { const s = soltos[z++]; S.pos[b] = { s, v: vaga(S, s, b) }; }
    mistura([...Array(NS).keys()]).slice(0, NO).forEach((s, o) => { S.obj[o] = { s, v: 0 }; });
    conta(S, { t: 'reparte' }, agora); fase(S, 'abre'); return S;
  };
  const ativos = S => S.js.filter(p => !p.elim), daVez = S => S.js[S.vez];
  const quem = S => S.fase === 'responde' ? S.pal.resp : ['vez', 'anda', 'palpite', 'depois'].includes(S.fase) ? S.vez : -1;
  const comecaVez = (S, agora) => { conta(S, { t: 'vez', q: S.vez }, agora); S.d = null; S.pal = null; S.auto = false; fase(S, 'vez'); };
  const passa = (S, agora) => { S.veio[daVez(S).b] = false; if (ativos(S).every(p => p.fora)) return acaba(S, null, agora); let v = S.vez; do { v = (v + 1) % S.js.length; if (v === S.comeca) S.rodada++; } while (S.js[v].elim); S.vez = v; comecaVez(S, agora); };
  const acaba = (S, v, agora) => { S.venc = v; conta(S, { t: 'envelope', q: v }, agora); fase(S, 'fim'); };
  const poeNaSala = (S, b, s) => { S.pos[b] = { s, v: vaga(S, s, b) }; };
  const podePassagem = S => { const p = S.pos[daVez(S).b]; return p.s != null && M.salas[p.s].passagem != null; }, podePalpite = S => S.pos[daVez(S).b].s != null && (S.fase === 'palpite' || (S.fase === 'vez' && S.veio[daVez(S).b]));

  const A = {
    rolar(S, i, a, agora) { if (S.fase !== 'vez') return 'Agora não dá'; S.d = [1 + um(6), 1 + um(6)]; conta(S, { t: 'dados', q: i, d: S.d }, agora); const r = alcance(S, S.js[i].b, S.d[0] + S.d[1]); if (!r.casas.length && !r.salas.length) { conta(S, { t: 'preso', q: i }, agora); return passa(S, agora); } fase(S, 'anda'); },
    passagem(S, i, a, agora) { if (S.fase !== 'vez' || !podePassagem(S)) return 'Aqui não tem passagem secreta'; const b = S.js[i].b, de = S.pos[b].s, s = M.salas[de].passagem; poeNaSala(S, b, s); conta(S, { t: 'passagem', q: i, b, de, s, v: S.pos[b].v }, agora); S.veio[b] = false; fase(S, 'palpite'); },
    ir(S, i, a, agora) { if (S.fase !== 'anda') return 'Role os dados primeiro'; const b = S.js[i].b, al = a.s != null ? { s: a.s } : { c: a.c, l: a.l }, cam = alcance(S, b, S.d[0] + S.d[1]).caminho(al); if (!cam) return 'Não dá para chegar aí'; S.veio[b] = false; if (al.s != null) { poeNaSala(S, b, al.s); conta(S, { t: 'anda', q: i, b, cam, s: al.s, v: S.pos[b].v }, agora); return fase(S, 'palpite'); } S.pos[b] = { c: al.c, l: al.l }; conta(S, { t: 'anda', q: i, b, cam }, agora); passa(S, agora); },
    ficar(S, i, a, agora) { if (S.fase !== 'anda' && S.fase !== 'palpite') return 'Agora não dá'; passa(S, agora); },
    palpite(S, i, a, agora) {
      if (!podePalpite(S)) return 'Entre num cômodo para dar um palpite'; if (!(a.b >= 0 && a.b < NP && a.o >= 0 && a.o < NO && Number.isInteger(a.b) && Number.isInteger(a.o))) return 'Escolha uma pessoa e um objeto';
      const s = S.pos[S.js[i].b].s, eu = S.js[i].b; S.veio[eu] = false; S.pal = { q: i, b: a.b, o: a.o, s, nao: [], resp: -1, carta: null }; conta(S, { t: 'palpite', q: i, b: a.b, o: a.o, s }, agora);
      if (S.pos[a.b].s !== s) { poeNaSala(S, a.b, s); S.veio[a.b] = true; conta(S, { t: 'leva', b: a.b, s, v: S.pos[a.b].v }, agora); } if (S.obj[a.o].s !== s) { S.obj[a.o] = { s, v: vagaObj(S, s, a.o) }; conta(S, { t: 'leva', o: a.o, s, v: S.obj[a.o].v }, agora); }
      const tres = [a.b, 8 + a.o, 16 + s]; for (let k = 1; k < S.js.length; k++) { const j = (i + k) % S.js.length; if (S.js[j].mao.some(c => tres.includes(c))) { S.pal.resp = j; break; } S.pal.nao.push(j); conta(S, { t: 'naotem', q: j }, agora); }
      if (S.pal.resp < 0) { conta(S, { t: 'ninguem', q: i }, agora); S.hist.push([i, a.b, a.o, s, S.pal.nao, -1]); return fase(S, 'depois'); } fase(S, 'responde');
    },
    mostra(S, i, a, agora) { const p = S.pal; if (S.fase !== 'responde' || p.resp !== i) return 'Não é sua vez de mostrar'; if (!S.js[i].mao.includes(a.k) || ![p.b, 8 + p.o, 16 + p.s].includes(a.k)) return 'Essa carta não serve'; p.carta = a.k; S.js[p.q].vistas.push([a.k, i]); S.js[i].mostrei.push([a.k, p.q]); S.hist.push([p.q, p.b, p.o, p.s, p.nao, i]); conta(S, { t: 'mostrou', q: i, para: p.q }, agora); fase(S, 'depois'); },
    fim(S, i, a, agora) { if (S.fase !== 'depois') return 'Agora não dá'; passa(S, agora); },
    acusar(S, i, a, agora) {
      if (!['vez', 'palpite', 'depois'].includes(S.fase)) return S.fase === 'anda' ? 'Ande primeiro' : 'Espere um pouco para acusar'; if (![a.b, a.o, a.s].every(Number.isInteger) || a.b < 0 || a.b >= NP || a.o < 0 || a.o >= NO || a.s < 0 || a.s >= NS) return 'Escolha pessoa, objeto e cômodo';
      const certo = S.env[0] === a.b && S.env[1] === 8 + a.o && S.env[2] === 16 + a.s; S.acu = { q: i, b: a.b, o: a.o, s: a.s, certo }; conta(S, { t: 'acusa', q: i, b: a.b, o: a.o, s: a.s }, agora); if (certo) return acaba(S, i, agora);
      const p = S.js[i]; p.elim = true; conta(S, { t: 'errou', q: i }, agora); const q = S.pos[p.b]; if (q.s == null) { const d = distancias(q); poeNaSala(S, p.b, d.indexOf(Math.min(...d))); conta(S, { t: 'leva', b: p.b, s: S.pos[p.b].s, v: S.pos[p.b].v }, agora); } passa(S, agora);
    }
  };
  /* devolve texto de erro ou nada */
  const age = (S, id, a, agora) => { const i = S.js.findIndex(p => p.id === id); if (i >= 0 && a?.t === 'voltei') { /* quem dormiu tocou na tela: volta a mandar e o prazo recomeca */ const p = S.js[i], au = S.auto && S.vez === i; if (p.sono || au) { p.sono = false; if (au) S.auto = false; if (quem(S) === i) S.livre = Math.max(S.livre, agora); } return; } if (i < 0 || !Object.prototype.hasOwnProperty.call(A, a?.t)) return 'Agora não dá'; if (a.fs !== undefined && a.fs !== S.fs) return ''; if (quem(S) !== i) return a.t === 'mostra' ? 'Não é sua vez de mostrar' : 'Não é a sua vez'; const r = A[a.t](S, i, a, agora) || undefined; if (!r) { S.js[i].sono = false; if (S.vez === i) S.auto = false; } return r; };
  /* quanto a pessoa tem para jogar. Estourou uma vez: a maquina termina aquela vez (S.auto), e dali em diante ela tem pouco tempo (sono) ate tocar em algo de novo */
  const prazo = S => { const p = S.js[quem(S)]; if (!S.op.tempo || !p) return 0; if (S.fase === 'responde') return Math.min(p.sono ? 15 : 40, S.op.tempo); if (S.fase === 'depois') return Math.min(40, S.op.tempo); return p.sono ? 20 : S.op.tempo; };
  /* o relogio: abre a partida, faz as maquinas jogarem e joga por quem dormiu. auto(p) = a maquina joga por essa pessoa agora? */
  const tique = (S, agora, auto) => {
    if (S.fase === 'fim' || agora < S.livre) return false; if (S.fase === 'abre') { comecaVez(S, agora); return true; }
    const i = quem(S), p = S.js[i], maq = p.bot || p.fora || auto?.(p) || (S.auto && i === S.vez), dt = agora - S.livre, lim = (prazo(S) || Infinity) * 1000; if (maq ? dt < S.pensa : dt < lim) return false;
    if (!maq && ['vez', 'anda', 'palpite'].includes(S.fase)) p.sono = S.auto = true;
    let a = raiz.Maquina.decide(vista(S, p.id), p.bot ? S.op.nivel : 'medio'); if (!p.bot && a.t === 'acusar') a = { t: { vez: 'rolar', palpite: 'ficar', depois: 'fim' }[S.fase] }; /* ninguem acusa no lugar de uma pessoa */ const e = A[a.t](S, i, a, agora); if (e) { console.error('maquina', S.fase, a, e); if (S.fase === 'responde') A.mostra(S, i, { k: p.mao.find(c => [S.pal.b, 8 + S.pal.o, 16 + S.pal.s].includes(c)) }, agora); else passa(S, agora); } return true;
  };
  const encerra = (S, agora) => { if (S.fase !== 'fim') acaba(S, null, agora); };
  /* o que esta pessoa pode saber. A tela e as maquinas so usam isto */
  const vista = (S, id) => {
    const eu = S.js.findIndex(p => p.id === id), m = S.js[eu], pal = S.pal && { ...S.pal, carta: eu >= 0 && (S.pal.q === eu || S.pal.resp === eu) ? S.pal.carta : null };
    return { id: S.id, eu, js: S.js.map(p => ({ id: p.id, nome: p.nome, b: p.b, bot: p.bot, fora: p.fora, elim: p.elim, sono: !!p.sono, n: p.mao.length })), mao: m?.mao || [], vistas: m?.vistas || [], mostrei: m?.mostrei || [], env: S.fase === 'fim' || m?.elim ? S.env : null, op: S.op, pos: S.pos, obj: S.obj, veio: S.veio, vez: S.vez, rodada: S.rodada, d: S.d, pal, acu: S.acu && { ...S.acu, certo: S.fase === 'fim' && S.acu.certo }, venc: S.venc, hist: S.hist, ev: S.ev, ne: S.ne, fs: S.fs, fase: S.fase, livre: S.livre, quem: quem(S), prazo: S.fase === 'fim' || S.fase === 'abre' ? 0 : prazo(S), auto: !!S.auto, pode: { passagem: S.fase === 'vez' && podePassagem(S), palpite: S.fase !== 'fim' && S.fase !== 'abre' && podePalpite(S) } };
  };

  /* as cartas viajam embaralhadas: quem espiar a conexao nao le a mao dos outros de cara. Nao e cofre de banco: o codigo da sala abre, e por isso outro celular consegue assumir a partida */
  const fluxo = t => { let a = 0x9e3779b9, b = 0x243f6a88; for (const ch of t) { a = Math.imul(a ^ ch.charCodeAt(0), 0x85ebca6b); a ^= a >>> 13; b = Math.imul(b + a, 0xc2b2ae35); b ^= b >>> 16; } return () => { a = (a + 0x6d2b79f5) | 0; let x = Math.imul(a ^ b ^ a >>> 15, 1 | a); x = (x + Math.imul(x ^ x >>> 7, 61 | x)) ^ x; return ((x ^ x >>> 14) >>> 0) & 255; }; };
  const cifra = (t, ch) => { const f = fluxo('qf' + ch); return btoa(String.fromCharCode(...[...unescape(encodeURIComponent(t))].map(x => x.charCodeAt(0) ^ f()))); }, decifra = (c, ch) => { const f = fluxo('qf' + ch); return decodeURIComponent(escape([...atob(c)].map(x => String.fromCharCode(x.charCodeAt(0) ^ f())).join(''))); };
  const fecha = (S, cod) => { const sal = S.id + S.fs + '.' + S.ne, c = cifra(JSON.stringify([S.env, S.js.map(p => [p.mao, p.vistas, p.mostrei]), S.pal?.carta ?? null, S.acu?.certo ?? null]), cod + sal); return { ...S, env: null, js: S.js.map(({ mao, vistas, mostrei, ...p }) => p), pal: S.pal && { ...S.pal, carta: null }, acu: S.acu && { ...S.acu, certo: null }, cofre: [sal, c] }; };
  const abre = (o, cod) => { if (!Array.isArray(o.cofre)) return o; const [sal, c] = o.cofre, [env, js, carta, certo] = JSON.parse(decifra(c, cod + sal)), S = { ...o, env, js: o.js.map((p, i) => ({ ...p, mao: js[i][0], vistas: js[i][1], mostrei: js[i][2] })) }; delete S.cofre; if (S.pal) S.pal = { ...S.pal, carta }; if (S.acu) S.acu = { ...S.acu, certo }; return S; };

  const R = raiz.Regras = { PESSOAS, OBJETOS, SALAS, CORES, TOTAL, MIN, MAX, DUR, nome, tipo, um, mistura, novo, age, tique, encerra, quem, vista, alcance, distancias, fecha, abre, cifra, decifra, set sorte(f) { sorteia = f; } };
  if (typeof module === 'object' && module.exports) module.exports = R;
})(typeof window !== 'undefined' ? window : globalThis);
