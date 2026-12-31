/* Regras do quiz, sem tela. Roda so no celular de quem comanda a sala. */
(() => {
  const CATS = ['geografia', 'historia', 'ciencia', 'esportes', 'arte', 'entretenimento', 'gerais'], COROA = 7;
  const T = { girar: 25000, gira: 4600, escolhe: 20000, revela: 6500 }, FOLGA = 1800, um = n => Math.floor(Math.random() * n);
  const jogador = p => ({ id: p.id, nome: p.nome, b: p.b, bot: !!p.bot, pts: 0, aj: [2, 2, 2], certas: 0, fora: false });
  const vaiPara = (S, fase, agora) => { S.fase = fase; S.fs++; S.t0 = agora; return S; };
  const novo = (js, op, agora) => vaiPara({ js: js.map(jogador), op: { meta: op.meta, tempo: op.tempo }, vez: 0, fs: 0, n: 0, r: {} }, 'girar', agora);
  const chave = q => { let k = 7; for (const c of q[1] + q[2] + (q[6] || '')) k = (k * 31 + c.charCodeAt(0)) >>> 0; return k.toString(36); };
  /* metade das vezes vem das perguntas escritas a mao, metade das listas; nunca repete enquanto houver nova */
  const sorteia = (cat, nivel, usadas) => {
    const B = window.BANCO[CATS[cat]], novas = l => l.filter(q => q[0] === nivel && !usadas.has(chave(q)));
    let a = novas(B.feitas), b = novas(B.geradas); if (!a.length && !b.length) { for (const q of [...B.feitas, ...B.geradas]) if (q[0] === nivel) usadas.delete(chave(q)); a = novas(B.feitas); b = novas(B.geradas); }
    const l = a.length && (!b.length || Math.random() < .5) ? a : b, q = l[um(l.length)]; usadas.add(chave(q)); return { p: q[1], o: q.slice(2, 6), b: q[6] || '' };   // a certa e sempre a 0; cada celular embaralha do seu jeito
  };
  const gira = (S, agora) => { S.alvo = Math.random() < 1 / 8 ? COROA : um(7); S.cat = S.alvo === COROA ? -1 : S.alvo; S.giro = um(1000) / 1000; vaiPara(S, 'gira', agora); };
  const pergunta = (S, nivel, usadas, agora) => { S.nivel = nivel; S.q = sorteia(S.cat, nivel, usadas); S.r = {}; S.d = {}; S.gan = {}; S.n++; vaiPara(S, 'pergunta', agora); };
  const confere = (S, agora) => {
    const v = S.js[S.vez], certos = S.js.filter(p => S.r[p.id]?.[0] === 0).sort((a, b) => S.r[a.id][1] - S.r[b.id][1]); S.gan = {}; S.roubou = '';
    for (const p of certos) { S.gan[p.id] = p === v ? S.nivel : 1; p.certas++; }
    if (certos.length && !certos.includes(v)) { S.roubou = certos[0].id; S.gan[S.roubou] = S.nivel; }
    for (const p of S.js) p.pts += S.gan[p.id] || 0;
    vaiPara(S, 'revela', agora);
  };
  const passa = (S, agora) => {
    const o = [...S.js].sort((a, b) => b.pts - a.pts); if (o[0].pts >= S.op.meta && (!o[1] || o[0].pts > o[1].pts)) { S.campeao = o[0].id; return vaiPara(S, 'fim', agora); }
    for (let i = 0; i < S.js.length; i++) { S.vez = (S.vez + 1) % S.js.length; if (!S.js[S.vez].fora) break; } vaiPara(S, 'girar', agora);
  };
  /* devolve true se mudou algo; sumido(p) diz se o celular esta sem sinal */
  const tique = (S, agora, usadas, sumido, planos) => {
    const v = S.js[S.vez], t = agora - S.t0, lento = p => p.bot ? 1300 : p.fora || sumido(p) ? 3000 : 0;
    if (S.fase === 'girar') { if (t > (lento(v) || T.girar)) { gira(S, agora); return true; } }
    else if (S.fase === 'gira') { if (t > T.gira) { vaiPara(S, 'escolhe', agora); return true; } }
    else if (S.fase === 'escolhe') { if (t > (lento(v) + (lento(v) ? 900 : 0) || T.escolhe)) { if (S.cat < 0) S.cat = um(7); pergunta(S, v.bot ? 1 + um(3) : 2, usadas, agora); return true; } }
    else if (S.fase === 'pergunta') {
      let m = false; const max = S.op.tempo * 1000;
      for (const p of S.js) if (p.bot && !S.r[p.id]) { const k = S.fs + p.id, pl = planos[k] || (planos[k] = [Math.random() < [0, .82, .62, .42][S.nivel] ? 0 : 1 + um(3), Math.min(max - 500, 2600 + Math.random() * 6500)]); if (t >= pl[1]) { S.r[p.id] = [pl[0], Math.round(pl[1])]; m = true; } }
      if (S.js.every(p => S.r[p.id] || p.fora || sumido(p)) && t > 1500 || t > max + FOLGA) { confere(S, agora); m = true; } return m;
    } else if (S.fase === 'revela' && t > T.revela) { passa(S, agora); return true; }
    return false;
  };
  const age = (S, id, a, usadas, agora) => {
    const p = S.js.find(x => x.id === id); if (!p) return { erro: 'Você não está nesta partida' }; const minha = S.js[S.vez] === p;
    if (a.t === 'sair') { p.fora = true; return {}; }
    if (a.fs !== S.fs) return {};
    if (a.t === 'girar' && S.fase === 'girar' && minha) gira(S, agora);
    else if (a.t === 'cat' && S.fase === 'escolhe' && minha && S.cat < 0 && CATS[a.c]) { S.cat = a.c; S.t0 = agora; S.fs++; }
    else if (a.t === 'nivel' && S.fase === 'escolhe' && minha && S.cat >= 0 && [1, 2, 3].includes(a.n)) pergunta(S, a.n, usadas, agora);
    else if (a.t === 'r' && S.fase === 'pergunta' && !S.r[id] && [-1, 0, 1, 2, 3].includes(a.o)) { S.r[id] = [a.o, Math.max(300, Math.min(S.op.tempo * 1000, +a.ms || 0))]; for (const k of a.aj || []) if (p.aj[k] > 0) p.aj[k]--; }
    else if (a.t === 'dica' && S.fase === 'pergunta' && !S.r[id] && [0, 1, 2].includes(a.k)) S.d[id] = a.k;
    else if (a.t === 'prox' && S.fase === 'revela' && agora - S.t0 > 1500) passa(S, agora);
    return {};
  };
  window.Regras = { CATS, COROA, T, novo, jogador, tique, age, vaiPara };
})();
