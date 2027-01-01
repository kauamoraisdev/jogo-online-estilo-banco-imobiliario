/* Quem Foi? - cabeca das maquinas. Recebe so Regras.vista(S, id): o mesmo que uma pessoa naquela cadeira pode saber.
   facil: esquece metade do que os outros perguntaram; medio: usa tudo o que viu; dificil: tambem conta cartas e junta pistas. */
(raiz => {
  'use strict';
  const FAIXA = [[0, 8], [8, 16], [16, 27]], um = n => raiz.Regras.um(n), escolhe = l => l[um(l.length)];
  /* esquecimento fixo: a mesma pista e sempre lembrada ou sempre esquecida */
  const lembra = (v, k) => { let h = 7; for (const c of v.js[v.eu].id + v.id + k) h = Math.imul(h ^ c.charCodeAt(0), 0x5bd1e995) ^ (h >>> 13); return (h >>> 5) % 2 === 0; };

  /* tem[i][k]: 1 tem, -1 nao tem, 0 nao sei. env[k] igual, para o envelope */
  const deduz = (v, nivel) => {
    const n = v.js.length, tem = v.js.map(() => new Int8Array(27)), env = new Int8Array(27), usa = nivel === 'dificil';
    const pos = (i, k) => { if (tem[i][k] === 1) return false; tem[i][k] = 1; env[k] = -1; for (let j = 0; j < n; j++) if (j !== i) tem[j][k] = -1; return true; }, nega = (i, k) => { if (tem[i][k]) return false; tem[i][k] = -1; return true; };
    for (let k = 0; k < 27; k++) v.mao.includes(k) ? pos(v.eu, k) : nega(v.eu, k); for (const [k, de] of v.vistas) pos(de, k);
    const pistas = []; v.hist.forEach(([q, b, o, s, nao, resp], x) => { if (nivel === 'facil' && q !== v.eu && !lembra(v, x)) return; const t = [b, 8 + o, 16 + s]; for (const i of nao) for (const k of t) nega(i, k); if (resp >= 0 && resp !== v.eu && nivel !== 'facil') pistas.push([resp, t]); });
    for (let muda = true; muda;) {
      muda = false;
      for (const [i, t] of pistas) { if (t.some(k => tem[i][k] === 1)) continue; const r = t.filter(k => tem[i][k] === 0); if (r.length === 1) muda = pos(i, r[0]) || muda; }
      if (usa) for (let i = 0; i < n; i++) { if (i === v.eu) continue; let sim = 0, talvez = 0; for (let k = 0; k < 27; k++) { if (tem[i][k] === 1) sim++; else if (!tem[i][k]) talvez++; } if (!talvez) continue; if (sim === v.js[i].n) { for (let k = 0; k < 27; k++) muda = nega(i, k) || muda; } else if (sim + talvez === v.js[i].n) { for (let k = 0; k < 27; k++) if (!tem[i][k]) muda = pos(i, k) || muda; } }
      for (let k = 0; k < 27; k++) if (!env[k] && tem.every(t => t[k] === -1)) { env[k] = 1; muda = true; }
      for (const [a, z] of FAIXA) { let certo = -1, abertas = []; for (let k = a; k < z; k++) { if (env[k] === 1) certo = k; else if (!env[k]) abertas.push(k); } if (certo >= 0) { for (const k of abertas) { env[k] = -1; muda = true; } } else if (abertas.length === 1) { env[abertas[0]] = 1; muda = true; } }
      /* fora do envelope e so uma pessoa pode ter: e dela */
      if (usa) for (let k = 0; k < 27; k++) if (env[k] === -1 && !tem.some(t => t[k] === 1)) { const l = []; for (let i = 0; i < n; i++) if (!tem[i][k]) l.push(i); if (l.length === 1) muda = pos(l[0], k) || muda; }
    }
    return { tem, env, certas: FAIXA.map(([a, z]) => { for (let k = a; k < z; k++) if (env[k] === 1) return k; return -1; }), abertas: FAIXA.map(([a, z]) => { const r = []; for (let k = a; k < z; k++) if (!env[k]) r.push(k); return r; }) };
  };

  const decide = (v, nivel = 'medio') => {
    const R = raiz.Regras, D = deduz(v, nivel), eu = v.js[v.eu], [cb, co, cs] = D.certas, sabe = cb >= 0 && co >= 0 && cs >= 0;
    if (v.fase === 'responde') {
      const t = [v.pal.b, 8 + v.pal.o, 16 + v.pal.s], l = v.mao.filter(k => t.includes(k)); if (l.length < 2 || nivel === 'facil') return { t: 'mostra', k: escolhe(l) };
      const ja = l.filter(k => v.mostrei.some(([c, q]) => c === k && q === v.pal.q)); if (ja.length) return { t: 'mostra', k: escolhe(ja) };
      const outra = l.filter(k => v.mostrei.some(([c]) => c === k)); return { t: 'mostra', k: escolhe(nivel === 'dificil' && outra.length ? outra : l) };
    }
    if (sabe && ['vez', 'palpite', 'depois'].includes(v.fase)) return { t: 'acusar', b: cb, o: co - 8, s: cs - 16 };
    if (v.fase === 'depois') return { t: 'fim' };
    /* quanto interessa entrar em cada comodo: 3 ainda em duvida, 2 serve para isolar pessoa e objeto, 0 alguem ja tem */
    const int = s => { const k = 16 + s; return cs >= 0 ? (k === cs || v.mao.includes(k) ? 2 : .4) : !D.env[k] ? 3 : v.mao.includes(k) ? 1 : .2; }, p = v.pos[eu.b];
    if (v.fase === 'palpite' || (v.fase === 'vez' && v.pode.palpite && int(p.s) >= 1)) {
      const pega = (f, certa) => { const ab = D.abertas[f], minhas = v.mao.filter(k => R.tipo(k) === f); if (certa >= 0) return minhas.length && um(2) ? escolhe(minhas) : certa; if (nivel === 'dificil' && minhas.length && ab.length > 1 && D.abertas[1 - f].length > 1 && um(4) === 0) return escolhe(minhas); return escolhe(ab); };
      return { t: 'palpite', b: pega(0, cb), o: pega(1, co) - 8 };
    }
    if (v.fase === 'vez') { if (v.pode.passagem && int(raiz.Mapa.salas[p.s].passagem) >= 2 && um(10) < 8) return { t: 'passagem' }; return { t: 'rolar' }; }
    /* anda: entra no melhor comodo ao alcance; se nenhum interessa, chega perto do mais proximo que interessa */
    const al = R.alcance(v, eu.b, v.d[0] + v.d[1]), bons = al.salas.map(s => [int(s) + um(100) / 200, s]).sort((a, b) => b[0] - a[0]); if (bons.length && bons[0][0] >= (nivel === 'facil' ? .9 : 1)) return { t: 'ir', s: bons[0][1] };
    let m = null, nota = 1e9; for (const [c, l] of al.casas) { const d = R.distancias({ c, l }); let x = 1e9; d.forEach((q, s) => { const i = int(s); if (i >= 1) x = Math.min(x, q + (3 - i) * 2); }); if (d.some(q => q === 1)) x += .6; x += um(100) / 200; if (x < nota) { nota = x; m = { t: 'ir', c, l }; } }
    return m || (bons.length ? { t: 'ir', s: bons[0][1] } : { t: 'ficar' });
  };
  raiz.Maquina = { decide, deduz }; if (typeof module === 'object' && module.exports) module.exports = raiz.Maquina;
})(typeof window !== 'undefined' ? window : globalThis);
