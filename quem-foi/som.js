/* Som do Quem Foi?  (dono: agente som; arquivos em som/, feitos por ferramentas-som/)
   Som.libera()            no primeiro toque (o proprio som.js tambem escuta os toques, porque no iPhone so o fim do toque vale)
   Som.toca(nome, vol, op) vol 0 a 1,5. op: { tom: 1, pan: -1 a 1, t: atraso em s }. Devolve { para(), dura }. Nome que nao existe nao faz nada
   Som.musica('menu' | 'casa' | 'suspense' | false) · Som.ambiente(true | false) chuva, vento, estalos e relogio de parede
   Som.mudo = true | false (fica guardado) · Som.volume({ musica, efeitos }) de 0 a 1 · Som.dura(nome) = segundos do som mais longo com esse nome
   Caminho: voz -> efeitos | musica | ambiente -> soma -> teto -> geral -> alto-falante. Parado (mudo ou aba escondida) = contexto suspenso, nao gasta bateria. */
(function () {
  'use strict';
  const W = window, D = document, CHAVE = 'qf-mudo', VOZES = 14;
  const DIR = (() => { try { return new URL('som/', D.currentScript.src).href; } catch { return 'som/'; } })();
  // nome: [arquivo, ganho, [[inicio depois da marca, duracao], ...]]
  const TAB = /*TAB*/{
    clique: ['efeitos', 0.416, [[0.2,0.191],[0.4489,0.189],[0.6954,0.19]]],
    abre: ['efeitos', 0.295, [[0.9437,0.535],[1.5363,0.535]]],
    fecha: ['efeitos', 0.459, [[2.1295,0.361],[2.5485,0.361]]],
    suavez: ['efeitos', 0.562, [[2.9673,2.125]]],
    erro: ['efeitos', 0.37, [[5.1501,0.45]]],
    entra: ['efeitos', 0.399, [[5.6576,1.235]]],
    sai: ['efeitos', 0.355, [[6.9509,1.279]]],
    carta: ['efeitos', 0.448, [[8.2877,0.405],[8.7503,0.361],[9.1697,0.377],[9.605,0.383],[10.0461,0.407]]],
    cartavira: ['efeitos', 0.48, [[10.511,0.328],[10.897,0.319],[11.2737,0.311],[11.6423,0.354]]],
    naotem: ['efeitos', 0.359, [[12.0548,0.505],[12.618,0.51],[13.186,0.526]]],
    lapis: ['efeitos', 0.235, [[13.7701,0.436],[14.2645,0.456],[14.7788,0.307],[15.1436,0.513],[15.7143,0.485]]],
    relogio: ['efeitos', 0.297, [[16.2575,0.348],[16.6639,0.38]]],
    dadosacode: ['efeitos', 0.748, [[17.1015,1.481],[18.6401,1.246],[19.9437,1.735]]],
    dadosrola: ['efeitos', 0.635, [[21.7364,1.307],[23.1014,1.387],[24.5463,1.645],[26.2496,1.177],[27.4843,1.108]]],
    passomadeira: ['efeitos', 0.33, [[28.6501,0.344],[29.0522,0.36],[29.4701,0.358],[29.8863,0.335],[30.2792,0.36],[30.697,0.36]]],
    passotapete: ['efeitos', 0.272, [[31.1152,0.297],[31.4701,0.325],[31.8531,0.303],[32.2145,0.32],[32.5926,0.317]]],
    passopedra: ['efeitos', 0.307, [[32.9674,0.463],[33.4885,0.472],[34.0182,0.495],[34.5709,0.479],[35.1074,0.481]]],
    porta: ['efeitos', 0.567, [[35.6467,1.892],[37.597,2.283],[39.9378,1.903]]],
    palpite: ['cenas', 0.562, [[0.2,2.564],[2.8218,2.578],[5.4582,2.578]]],
    mostra: ['cenas', 0.561, [[8.0938,2.135]]],
    reparte: ['cenas', 0.523, [[10.2869,2.005]]],
    lacre: ['cenas', 0.505, [[12.3498,0.661]]],
    passagem: ['cenas', 0.562, [[13.069,3.535],[16.6625,3.319]]],
    acusa: ['cenas', 0.794, [[20.0395,3.549]]],
    envelope: ['cenas', 0.82, [[23.6468,2.442]]],
    certo: ['cenas', 0.708, [[26.1465,2.612]]],
    errado: ['cenas', 0.631, [[28.8168,2.133]]],
    vitoria: ['cenas', 0.891, [[31.0083,5.305]]],
    derrota: ['cenas', 0.708, [[36.371,5.148]]],
    misterio: ['cenas', 0.501, [[41.5769,1.518]]],
    trovao: ['casarao', 0.631, [[0.2,5.995],[6.2527,3.778],[10.0889,5.332]]],
    estalo: ['casarao', 0.111, [[15.4787,1.511],[17.048,2.158],[19.2636,1.913],[21.2349,1.293],[22.586,0.977]]]
  }/*FIM*/;
  // musicas e ambiente: arquivo, ganho e pontos da volta (segundos depois da marca)
  const MUS = /*MUS*/{"ambiente": {"a": "ambiente", "g": 0.114, "ini": 0.5, "volta": [0.4704, 26.4704]}, "menu": {"a": "menu", "g": 0.501, "ini": 0.5, "volta": [0.51088, 76.87453], "entra": 0.6}, "casa": {"a": "casa", "g": 0.251, "passo": 16, "partes": {"bA": [0.2, 17.2], "bB": [17.48, 17.2], "pA": [34.76, 17.6], "pB": [52.44, 17.2], "f1": [69.72, 7.6], "f2": [77.4, 7.6], "f3": [85.08, 7.6], "f4": [92.76, 7.6], "ar": [100.44, 7.8]}, "entra": 2.0}, "suspense": {"a": "suspense", "g": 0.631, "ini": 0.2, "volta": [13.65006, 25.65006], "entra": 0.15}}/*FIMMUS*/;
  const FRACOS = /^(passo|clique|lapis|relogio|carta)/, VARIA = /^(passo|dados|carta|naotem|lapis|clique|porta)/;   // FRACOS cedem a vez quando ha vozes demais; VARIA muda um pouco a afinacao
  const ABAIXA = { palpite: [.35, 2.2], mostra: [.5, 1.2], acusa: [.12, 3], certo: [.15, 2.6], errado: [.15, 2.6], vitoria: [0, 6.5], derrota: [0, 5.5], passagem: [.5, 3], misterio: [.3, 2.2], trovao: [.6, 3], suavez: [.5, 1.2] };   // a musica recua: [ate quanto, por quantos segundos]
  const nada = () => {}, NADA = Object.freeze({ para: nada, dura: 0 });
  let c = null, no = null, mudo = false, vol = { musica: 1, efeitos: 1 }, quer = false, chove = false, tPedi = 0, visto = [0, 0], relogio = 0;
  const pac = {}, bytes = {}, vozes = [], ultimo = {}, quando = {}, medida = { tocadas: 0, cortadas: 0, perdidas: 0, maximo: 0, refeito: 0 };
  try { mudo = localStorage.getItem(CHAVE) === '1'; } catch {}
  const ativo = () => !mudo && !D.hidden, limite = (v, a, b) => v < a ? a : v > b ? b : v, entre = (a, b) => a + Math.random() * (b - a);

  /* ---------- arquivos: baixa uma vez, abre fora da linha principal, acha a marca ---------- */
  function baixa(p) {
    return bytes[p] || (bytes[p] = fetch(DIR + p + '.mp3').then(r => { if (!r.ok) throw Error(p + ' ' + r.status); return r.arrayBuffer(); }).catch(e => { delete bytes[p]; throw e; }));
  }
  const LEVE = /^(casa|ambiente|casarao)$/;   // arquivos de 24 kHz: abertos assim ocupam metade da memoria do celular
  function abre(ab, p) {   // por fora do contexto do jogo: da para abrir antes do primeiro toque
    const O = W.OfflineAudioContext || W.webkitOfflineAudioContext, vai = hz => new Promise((ok, ruim) => { const r = (hz === 48000 && c || new O(1, 1, hz)).decodeAudioData(ab.slice(0), ok, ruim); if (r && r.catch) r.catch(ruim); });
    return LEVE.test(p) ? vai(24000).catch(() => vai(48000)) : vai(48000);
  }
  function carrega(p) {
    if (pac[p]) return pac[p].vai;
    const q = pac[p] = { b: null, m: 0, falhas: 0 };
    q.vai = baixa(p).then(a => abre(a, p)).then(b => {
      const x = b.getChannelData(0), n = Math.min(x.length, b.sampleRate * .16 | 0); let k = 0;
      for (let i = 1; i < n; i++) if (Math.abs(x[i]) > Math.abs(x[k])) k = i;
      q.m = k / b.sampleRate; q.b = b; return q;
    }).catch(e => { delete pac[p]; if (W.console) console.info('som: ' + p + ' nao abriu (' + (e && e.message || e) + ')'); return null; });
    return q.vai;
  }

  /* ---------- contexto ---------- */
  function monta() {
    const A = W.AudioContext || W.webkitAudioContext; if (!A) return false;
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
    try { c = new A({ latencyHint: 'interactive' }); } catch { try { c = new A(); } catch { c = null; return false; } }
    const g = v => { const x = c.createGain(); x.gain.value = v; return x; };
    no = { efeitos: g(vol.efeitos), musica: g(vol.musica), recua: g(1), ambiente: g(vol.efeitos), soma: g(1.35), teto: c.createDynamicsCompressor(), geral: g(.82) };
    const t = no.teto; t.threshold.value = -5; t.knee.value = 4; t.ratio.value = 20; t.attack.value = .002; t.release.value = .14;
    no.efeitos.connect(no.soma); no.musica.connect(no.recua); no.recua.connect(no.soma); no.ambiente.connect(no.soma); no.soma.connect(t); t.connect(no.geral); no.geral.connect(c.destination);
    c.onstatechange = () => { if (c && c.state !== 'running' && ativo()) { setTimeout(acorda, 250); setTimeout(acorda, 1500); } };   // ligacao, alarme, fone que saiu
    const s = c.createBufferSource(); s.buffer = c.createBuffer(1, 1, 22050); s.connect(c.destination); s.start(0);
    visto = [performance.now(), 0]; return true;
  }
  function acorda() { if (c && c.state !== 'running' && c.state !== 'closed' && ativo()) try { const r = c.resume(); if (r && r.catch) r.catch(nada); } catch {} }
  function dorme() { if (c && c.state === 'running') try { const r = c.suspend(); if (r && r.catch) r.catch(nada); } catch {} }
  // contexto que nao volta mais (acontece no iPhone depois de muito tempo bloqueado): faz outro e continua de onde estava
  function refaz() {
    const v = c, m = Musica.agora, a = Ambiente.ligado; vozes.length = 0; Musica.larga(); Ambiente.larga();
    try { v.onstatechange = null; const r = v.close(); if (r && r.catch) r.catch(nada); } catch {}
    c = null; tPedi = 0; for (const k in quando) delete quando[k]; medida.refeito++; if (!monta()) return; acorda(); if (m) Musica.toca(m); if (a) Ambiente.liga();
  }
  function libera() {
    if (!ativo()) return;
    if (!c) { if (!monta()) return; acorda(); pede(); if (quer) Musica.toca(quer); if (chove) Ambiente.liga(); if (!relogio) relogio = setInterval(passo, 500); return; }
    const t = performance.now();
    if (c.state === 'running') { tPedi = 0; if (t - visto[0] > 700) { if (c.currentTime === visto[1]) return refaz(); visto = [t, c.currentTime]; } return; }
    if (c.state === 'closed' || (tPedi && t - tPedi > 1500)) return refaz();
    tPedi = tPedi || t; acorda();
  }
  let pediu = false;
  function pede() { if (pediu) return; pediu = true; if (Object.keys(TAB).length) carrega('efeitos').then(() => setTimeout(() => carrega('cenas').then(() => carrega('casarao')), 400)); }
  function passo() { if (!c || c.state !== 'running') return; visto = [performance.now(), c.currentTime]; Musica.passo(); Ambiente.passo(); }

  /* ---------- vozes ---------- */
  function some(v, s) {   // abaixa em s segundos e para, sem estalo
    if (v.fim) return; v.fim = true; const t = c.currentTime;
    try { v.g.gain.cancelScheduledValues(t); v.g.gain.setValueAtTime(v.g.gain.value, t); v.g.gain.linearRampToValueAtTime(0, t + s); v.s.stop(t + s + .02); } catch {}
  }
  function cabe(nome) {
    if (vozes.length < VOZES) return true;
    const i = vozes.findIndex(v => !v.fim && FRACOS.test(v.nome)); if (i < 0) { if (FRACOS.test(nome)) return false; some(vozes[0], .03); vozes.splice(0, 1); } else { some(vozes[i], .02); vozes.splice(i, 1); }
    medida.cortadas++; return true;
  }
  function sorteia(nome, n) {   // nunca repete a anterior; com 5 ou mais, nem a de antes dela
    if (n < 2) return 0; const u = ultimo[nome] || (ultimo[nome] = []); let k; do k = Math.random() * n | 0; while (u.includes(k)); u.push(k); while (u.length > (n > 4 ? 2 : 1)) u.shift(); return k;
  }
  function toca(nome, v = 1, op = {}) {
    const q = Object.prototype.hasOwnProperty.call(TAB, nome) ? TAB[nome] : null; v = Number(v); if (!(v > 0)) v = v === 0 || v < 0 ? 0 : 1;
    if (!q || !v || !c || !ativo()) return NADA; op = op || {};
    const p = pac[q[0]]; if (!p || !p.b) { const t0 = performance.now(), ct = { para() { this.nao = true; }, dura: dura(nome) }; carrega(q[0]).then(() => { if (!ct.nao && performance.now() - t0 < 350 && pac[q[0]]) { const r = toca(nome, v, op); ct.para = r.para; } else medida.perdidas++; }); return ct; }
    const t = c.currentTime, ja = quando[nome]; if (ja !== undefined && t - ja < .03 && !op.t && !op.em && c.state === 'running') return NADA; if (!op.t && !op.em) quando[nome] = t;
    if (!cabe(nome)) { medida.perdidas++; return NADA; }
    const k = op.qual != null ? op.qual % q[2].length : sorteia(nome, q[2].length), [a, d] = q[2][k], s = c.createBufferSource(), g = c.createGain(), va = VARIA.test(nome);
    s.buffer = p.b; s.playbackRate.value = (op.tom || 1) * (va ? entre(.965, 1.035) : 1); g.gain.value = limite(v, 0, 1.5) * q[1] * (va ? entre(.88, 1.1) : 1); s.connect(g); let sai = g;
    if (op.pan && c.createStereoPanner) { sai = c.createStereoPanner(); sai.pan.value = limite(op.pan, -1, 1); g.connect(sai); } sai.connect(no.efeitos);
    const e = op.em ? Math.max(t, op.em) : t + (op.t || 0), voz = { s, g, nome, fim: false }; s.start(e, p.m + a, d); vozes.push(voz); medida.tocadas++; medida.maximo = Math.max(medida.maximo, vozes.length);
    s.onended = () => { const i = vozes.indexOf(voz); if (i >= 0) vozes.splice(i, 1); try { g.disconnect(); sai.disconnect(); } catch {} };
    if (ABAIXA[nome] && v > .25) recua(e, ...ABAIXA[nome]);
    return { para: (x = .06) => some(voz, x), dura: d };
  }
  function recua(t, ate, d) { const r = no.recua.gain; try { r.cancelScheduledValues(t); r.setTargetAtTime(ate, t, .06); r.setTargetAtTime(1, t + d, .55); } catch {} }
  const dura = nome => Object.prototype.hasOwnProperty.call(TAB, nome) ? Math.max(...TAB[nome][2].map(x => x[1])) : 0;

  /* ---------- musica: toca em volta pela gravacao (emenda dentro do proprio arquivo) ---------- */
  const Musica = {
    agora: null, v: null,
    toca(nome) {
      if (this.agora === nome && this.v) return; this.agora = nome; if (!c || !MUS[nome]) { this.cala(1); return; }
      const M = MUS[nome]; carrega(M.a).then(p => { if (!p || this.agora !== nome || this.v && this.v.nome === nome) return; this.cala(nome === 'suspense' ? .5 : 1.4); this.comeca(nome, M, p); });
    },
    comeca(nome, M, p) {
      const g = c.createGain(), t = c.currentTime + .05; g.connect(no.musica); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(M.g, t + (M.entra || .8)); let s;
      if (M.partes) s = this.casa(g, M, p, t + .3);
      else { s = c.createBufferSource(); s.buffer = p.b; s.loop = true; s.loopStart = p.m + M.volta[0]; s.loopEnd = p.m + M.volta[1]; s.connect(g); s.start(t, p.m + M.ini); }
      this.v = { s, g, nome, fim: false };
    },
    /* musica da partida: trechos de 16 s sorteados. Baixo e piano entram e saem, o vibrafone fala de vez em quando, ha pausas so com a chuva, e depois da pausa o tom muda */
    casa(g, M, p, t) {
      const fontes = new Set, L = { t, n: 0, har: 'A', tom: 0, frases: [], stop(q) { for (const f of fontes) try { f.stop(q); } catch {} L.t = Infinity; } };
      const poe = (k, q, v, r) => { const [a, d] = M.partes[k], f = c.createBufferSource(), h = c.createGain(); f.buffer = p.b; f.playbackRate.value = r; h.gain.value = v; f.connect(h); h.connect(g); f.start(q, p.m + a, d); fontes.add(f); f.onended = () => { fontes.delete(f); try { h.disconnect(); } catch {} }; };
      L.passo = agora => {
        while (L.t < agora + 2) {
          const q = Math.max(L.t, agora + .05), r = Math.pow(2, L.tom / 12), d = M.passo / r, x = Math.random(); L.n++;
          if (L.n > 3 && L.vazio !== L.n - 1 && L.n - (L.vazio || 0) > 3 && x < .22) { L.vazio = L.n; L.tom = [-2, -1, 0, 0, 1, 2].filter(k => k !== L.tom)[Math.random() * 5 | 0] || 0; L.har = 'A'; if (Math.random() < .5) poe('ar', q + .5, .8, r); L.t = q + entre(6, 11); continue; }
          const y = L.n === 1 ? .5 : Math.random(), baixo = y < .78, piano = y > .2; if (baixo) poe('b' + L.har, q, entre(.85, 1.05), r); if (piano) poe('p' + L.har, q, entre(.75, 1.05), r);
          if (L.n > 1 && Math.random() < (baixo && piano ? .62 : .5)) { const l = ['f1', 'f2', 'f3', 'f4'].filter(k => !L.frases.includes(k)), k = l[Math.random() * l.length | 0]; L.frases.push(k); if (L.frases.length > 2) L.frases.shift(); poe(k, q + [1, 2, 4, 5][Math.random() * 4 | 0] / r, entre(.75, 1.05), r); } else if (!baixo && Math.random() < .6) poe('ar', q + 2 / r, .9, r);
          L.har = L.har === 'A' ? (Math.random() < .6 ? 'B' : 'A') : (Math.random() < .8 ? 'A' : 'B'); L.t = q + d;
        }
      };
      L.passo(c.currentTime); return L;
    },
    cala(s) { const v = this.v; this.v = null; if (v && c) { some(v, s); const a = MUS[v.nome] && MUS[v.nome].a; if (v.nome === 'menu') setTimeout(() => { if (this.agora !== 'menu') delete pac[a]; }, s * 1000 + 300); } },   // a do menu e grande: sai da memoria durante a partida
    larga() { this.v = null; }, passo() { const v = this.v; if (v && v.s.passo) v.s.passo(c.currentTime); }
  };

  /* ---------- ambiente ---------- */
  const Ambiente = {
    ligado: false, v: null, tEst: 0, tRel: 0, nRel: 0,
    liga() {
      this.ligado = true; const M = MUS.ambiente; if (!c || !M || this.v) return;
      carrega(M.a).then(p => { if (!p || !this.ligado || this.v || !c) return; const s = c.createBufferSource(), g = c.createGain(), t = c.currentTime + .05; s.buffer = p.b; s.loop = true; s.loopStart = p.m + M.volta[0]; s.loopEnd = p.m + M.volta[1]; s.connect(g); g.connect(no.ambiente); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(M.g, t + 2.5); s.start(t, p.m + entre(M.volta[0], M.volta[1] - 1)); this.v = { s, g, fim: false }; this.tEst = t + entre(8, 20); this.tRel = t + entre(4, 12); this.nRel = 0; });
    },
    desliga() { this.ligado = false; const v = this.v; this.v = null; if (v && c) some(v, 1.5); },
    larga() { this.v = null; },
    passo() {   // estalo de madeira de vez em quando; o relogio de parede aparece por um tempo e some
      if (!this.v) return; const t = c.currentTime;
      if (t > this.tEst) { this.tEst = t + entre(14, 42); toca('estalo', entre(.5, 1), { pan: entre(-.7, .7), tom: entre(.88, 1.08) }); }
      while (this.tRel < t + 1) {   // marcado adiantado, para a batida nao tremer
        if (!this.nRel) { this.nRel = 2 * (entre(8, 22) | 0); this.kRel = 0; this.lado = entre(-.6, .6); this.tRel = Math.max(this.tRel, t + .1); }
        const q = this.kRel++, n = this.nRel; toca('relogio', .42 * Math.min(1, (q + 1) / 5, (n - q) / 5), { pan: this.lado, tom: .84, em: this.tRel, qual: q % 2 }); this.tRel += 1;
        if (this.kRel >= n) { this.nRel = 0; this.tRel += entre(35, 90); }
      }
    }
  };

  /* ---------- telefone: liga, troca de aplicativo, aba escondida ---------- */
  for (const n of ['pointerup', 'touchend', 'click', 'keydown']) W.addEventListener(n, libera, { capture: true, passive: true });
  D.addEventListener('visibilitychange', () => { D.hidden ? dorme() : acorda(); });
  W.addEventListener('pagehide', dorme); for (const n of ['pageshow', 'focus']) W.addEventListener(n, acorda);
  const cedo = () => setTimeout(() => { if (!mudo) pede(); }, 900); D.readyState === 'complete' ? cedo() : W.addEventListener('load', cedo);

  W.Som = {
    libera, toca, dura, nomes: () => Object.keys(TAB),
    musica(n) { n = n || false; quer = n; if (!n) { Musica.agora = null; if (c) Musica.cala(1.2); return; } if (c && !mudo) Musica.toca(n); },
    ambiente(x) { chove = !!x; chove ? c && !mudo && Ambiente.liga() : Ambiente.desliga(); },
    get mudo() { return mudo; }, set mudo(x) { x = !!x; if (x === mudo) return; mudo = x; try { localStorage.setItem(CHAVE, x ? '1' : '0'); } catch {} if (x) return dorme(); if (!c) return libera(); acorda(); if (quer) Musica.toca(quer); if (chove) Ambiente.liga(); },
    volume(o) { o = o || {}; for (const k of ['musica', 'efeitos']) if (o[k] != null && isFinite(o[k])) vol[k] = limite(+o[k], 0, 1); if (c) { const t = c.currentTime; no.musica.gain.setTargetAtTime(vol.musica, t, .05); no.efeitos.gain.setTargetAtTime(vol.efeitos, t, .05); no.ambiente.gain.setTargetAtTime(vol.efeitos, t, .05); } return { ...vol }; },
    get teste() { return { c, no, pac, vozes, medida, TAB, MUS, Musica, Ambiente, refaz, ultimoK: n => ultimo[n] && ultimo[n].slice(-1)[0] }; }
  };
})();
