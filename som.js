/* Quebrou, pagou - sons e musica sintetizados na hora (WebAudio puro).
   Uso: Som.libera() em toque; Som.toca('dado'); Som.mudo = true; Som.musica(true). */
(function () {
  'use strict';
  var W = typeof window !== 'undefined' ? window : globalThis;
  var CHAVE = 'qp-mudo';
  var MAX_VOZES = 10;      // sons ao mesmo tempo
  var VOL_MUSICA = 0.28;    // a gravacao da musica ja sai baixa

  /* ---------- tijolos: k = {c: contexto, o: saida, fontes: [], fim} ---------- */
  function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  function acaso(a, b) { return a + Math.random() * (b - a); }

  // ganho com ataque e queda ate zero de verdade, para nao estalar
  function envelope(k, t, a, d, v, segura) {
    var g = k.c.createGain(), p = g.gain;
    v = Math.max(v, 0.0002);
    p.setValueAtTime(0, t);
    p.linearRampToValueAtTime(v, t + a);
    if (segura) p.setValueAtTime(v, t + a + segura);
    p.exponentialRampToValueAtTime(v * 0.003, t + d);
    p.linearRampToValueAtTime(0, t + d + 0.008);
    return g;
  }
  function liga(k, fonte, t, d, desloca) {
    if (desloca == null) fonte.start(t); else fonte.start(t, desloca);
    fonte.stop(t + d + 0.012);
    k.fontes.push(fonte);
    k.fim = Math.max(k.fim, t + d + 0.012);
  }
  // nota simples: f -> f2 (deslize), t inicio, d duracao, v volume
  function tom(k, o) {
    var c = k.c, t = o.t, d = o.d, a = Math.min(o.a || 0.003, d * 0.4);
    var osc = c.createOscillator(), g = envelope(k, t, a, d, o.v, o.segura);
    osc.type = o.tipo || 'sine';
    osc.frequency.setValueAtTime(o.f, t);
    if (o.f2) osc.frequency.exponentialRampToValueAtTime(o.f2, t + (o.dd || d));
    osc.connect(g);
    if (o.filtro) {
      var b = c.createBiquadFilter();
      b.type = 'lowpass'; b.Q.value = 0.7; b.frequency.value = o.filtro;
      g.connect(b); b.connect(k.o);
    } else g.connect(k.o);
    liga(k, osc, t, d);
  }
  var chiados = typeof WeakMap === 'function' ? new WeakMap() : null;
  function chiado(c) {
    var b = chiados && chiados.get(c);
    if (b) return b;
    b = c.createBuffer(1, c.sampleRate, c.sampleRate);
    var x = b.getChannelData(0);
    for (var i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1;
    if (chiados) chiados.set(c, b);
    return b;
  }
  function ruido(k, o) {
    var c = k.c, t = o.t, d = o.d, s = c.createBufferSource(), f = c.createBiquadFilter();
    s.buffer = chiado(c); s.loop = true;
    f.type = o.tipo || 'bandpass'; f.Q.value = o.q || 1;
    f.frequency.setValueAtTime(o.f, t);
    if (o.f2) f.frequency.exponentialRampToValueAtTime(o.f2, t + d);
    var g = envelope(k, t, Math.min(o.a || 0.002, d * 0.6), d, o.v, o.segura);
    s.connect(f); f.connect(g); g.connect(k.o);
    liga(k, s, t, d, Math.random() * 0.9);
  }

  /* ---------- instrumentos ---------- */
  function madeira(k, t, f, v) {              // toquinho de madeira
    tom(k, { f: f * 1.06, f2: f, dd: 0.03, t: t, d: 0.13, v: v });
    tom(k, { f: f * 2.76, t: t, d: 0.05, v: v * 0.35 });
    ruido(k, { f: f * 4, q: 1.5, t: t, d: 0.018, v: v * 0.6 });
  }
  function marimba(k, t, f, v, d) {
    d = d || 0.45;
    tom(k, { f: f, t: t, d: d, v: v });
    tom(k, { f: f * 3.93, t: t, d: d * 0.28, v: v * 0.28 });
    tom(k, { f: f * 2, t: t, d: d * 0.5, v: v * 0.14, tipo: 'triangle' });
  }
  function sino(k, t, f, v, d) {
    [[1, 1, 1], [2.01, 0.45, 0.7], [2.99, 0.28, 0.5], [4.17, 0.16, 0.32], [5.43, 0.09, 0.2]].forEach(function (p) {
      tom(k, { f: f * p[0], t: t, d: d * p[2], v: v * p[1], a: 0.002 });
    });
  }
  function moedinha(k, t, f, v, d) {          // parciais tortos = metal pequeno
    d = d || 0.22;
    [[1, 1, 1], [1.48, 0.7, 0.8], [2.14, 0.5, 0.55], [2.87, 0.25, 0.35]].forEach(function (p) {
      tom(k, { f: f * p[0], t: t, d: d * p[2], v: v * p[1], a: 0.001 });
    });
    ruido(k, { f: 7000, q: 0.8, t: t, d: 0.012, v: v * 0.6 });
  }
  function batida(k, t, f, v, d) {            // pancada grave
    tom(k, { f: f * 2.2, f2: f, dd: 0.06, t: t, d: d || 0.2, v: v });
    ruido(k, { tipo: 'lowpass', f: 900, t: t, d: 0.05, v: v * 0.7 });
  }
  // metal de sopro: serra com filtro que abre, vibrato e deslize no fim
  function metal(k, o) {
    var c = k.c, t = o.t, d = o.d, f = o.f, b = c.createBiquadFilter();
    var g = envelope(k, t, 0.025, d, o.v, d * 0.6);
    b.type = 'lowpass'; b.Q.value = 1.2;
    b.frequency.setValueAtTime(f * 1.5, t);
    b.frequency.linearRampToValueAtTime(f * (o.brilho || 6), t + 0.05);
    b.frequency.linearRampToValueAtTime(f * 2.2, t + d);
    b.connect(g); g.connect(k.o);
    [-5, 5].forEach(function (cents, i) {
      var s = c.createOscillator();
      s.type = 'sawtooth'; s.detune.value = cents;
      s.frequency.setValueAtTime(f * 0.965, t);
      s.frequency.exponentialRampToValueAtTime(f, t + 0.045);
      if (o.cai) {
        s.frequency.setValueAtTime(f, t + d * 0.35);
        s.frequency.exponentialRampToValueAtTime(f * o.cai, t + d);
      }
      if (o.vibra) {
        var l = c.createOscillator(), lg = c.createGain();
        l.frequency.value = 5.6;
        lg.gain.setValueAtTime(0, t);
        lg.gain.linearRampToValueAtTime(f * o.vibra, t + d * 0.4);
        l.connect(lg); lg.connect(s.frequency);
        liga(k, l, t, d);
      }
      s.connect(b);
      liga(k, s, t, d);
    });
  }
  function acorde(k, t, d, v, notas) {
    notas.forEach(function (m) { metal(k, { f: hz(m), t: t, d: d, v: v / notas.length * 1.6 }); });
  }

  /* ---------- os sons ---------- */
  var SONS = {
    dado: function (k, t) {
      // dois dados quicando: intervalos vao encurtando ate parar, ~1,1 s
      var h = [[0, 1], [0.055, 0.7], [0.2, 0.85], [0.27, 0.65], [0.4, 0.7], [0.5, 0.6], [0.6, 0.5], [0.69, 0.5],
        [0.77, 0.4], [0.84, 0.36], [0.9, 0.3], [0.95, 0.26], [0.99, 0.2]];
      h.forEach(function (x, i) {
        var q = t + x[0] + (i ? acaso(-0.008, 0.008) : 0), v = x[1], f = acaso(0.88, 1.14);
        ruido(k, { f: (i % 2 ? 2900 : 2200) * f, q: 2.2, t: q, d: 0.035, v: v * 1.3 });
        tom(k, { f: (i % 2 ? 1750 : 1350) * f, t: q, d: 0.03, v: v * 0.35, tipo: 'triangle' });
        tom(k, { f: 380 * f, f2: 210, t: q, d: 0.07, v: v * 0.55 });
      });
    },
    passo: function (k, t, n) { madeira(k, t, 430 * Math.pow(2, Math.min(n || 0, 14) / 14), 0.8); },
    moeda: function (k, t) {
      [[0, 2350], [0.07, 2790], [0.15, 2500], [0.21, 3130]].forEach(function (x, i) {
        moedinha(k, t + x[0], x[1] * acaso(0.98, 1.02), 0.5 - i * 0.06, i === 3 ? 0.32 : 0.16);
      });
    },
    paga: function (k, t) {
      ruido(k, { f: 2600, f2: 1100, q: 0.8, t: t, d: 0.2, a: 0.05, v: 0.35 });
      [[0.06, 2700], [0.14, 2250], [0.23, 1850]].forEach(function (x) { moedinha(k, t + x[0], x[1], 0.42, 0.2); });
    },
    compra: function (k, t) {
      [0, 0.05, 0.1].forEach(function (d, i) {   // teclas da caixa
        ruido(k, { f: 1700 + i * 350, q: 1.5, t: t + d, d: 0.035, v: 0.7 });
        tom(k, { f: 240 + i * 30, f2: 170, t: t + d, d: 0.05, v: 0.45 });
      });
      sino(k, t + 0.17, 2093, 0.5, 0.9);
      sino(k, t + 0.25, 2637, 0.35, 0.75);
      ruido(k, { f: 700, f2: 1500, q: 1, t: t + 0.27, d: 0.17, a: 0.08, v: 0.4 });   // gaveta
      batida(k, t + 0.44, 150, 0.6, 0.14);
      [0.5, 0.57, 0.65].forEach(function (d, i) { moedinha(k, t + d, 2500 + i * 280, 0.2, 0.18); });
    },
    grupo: function (k, t) {
      [67, 71, 74, 79, 83, 86].forEach(function (m, i) { marimba(k, t + i * 0.075, hz(m), 0.5, 0.5); });
      [79, 83, 86, 91].forEach(function (m) { sino(k, t + 0.48, hz(m), 0.2, 0.8); });
    },
    constroi: function (k, t) {
      [0, 0.17, 0.34].forEach(function (d, i) {
        var q = t + d, v = 0.7 + i * 0.15;
        madeira(k, q, 300 + i * 45, v);
        moedinha(k, q, 1500 + i * 130, v * 0.22, 0.1);
        ruido(k, { tipo: 'lowpass', f: 1800, t: q, d: 0.03, v: v * 0.6 });
      });
      marimba(k, t + 0.5, hz(84), 0.35, 0.3);
    },
    hotel: function (k, t) {
      acorde(k, t, 0.15, 0.6, [60, 64, 67]);
      acorde(k, t + 0.16, 0.15, 0.6, [60, 64, 67]);
      acorde(k, t + 0.32, 0.2, 0.65, [65, 69, 72]);
      acorde(k, t + 0.54, 0.75, 0.75, [67, 72, 76]);
      [0, 0.32, 0.54].forEach(function (d) { batida(k, t + d, 110, 0.6, 0.22); });
      [84, 88, 91, 96].forEach(function (m, i) { sino(k, t + 0.58 + i * 0.07, hz(m), 0.16, 0.6); });
    },
    demole: function (k, t) {
      ruido(k, { tipo: 'lowpass', f: 2200, f2: 250, t: t, d: 0.55, a: 0.01, v: 0.7 });
      batida(k, t, 95, 0.8, 0.3);
      [0.09, 0.17, 0.27, 0.36, 0.48].forEach(function (d, i) { madeira(k, t + d, (520 - i * 65) * acaso(0.93, 1.07), 0.55 - i * 0.06); });
    },
    hipoteca: function (k, t) {
      ruido(k, { f: 3200, f2: 1500, q: 0.7, t: t, d: 0.13, a: 0.05, v: 0.35 });
      batida(k, t + 0.15, 130, 0.9, 0.16);       // carimbo
      ruido(k, { f: 1200, q: 0.9, t: t + 0.15, d: 0.05, v: 0.6 });
      marimba(k, t + 0.27, hz(67), 0.45, 0.25);
      marimba(k, t + 0.39, hz(62), 0.45, 0.4);
    },
    sorte: function (k, t) {
      [76, 81, 83, 88, 93].forEach(function (m, i) { sino(k, t + i * 0.055, hz(m), 0.28, 0.5); });
      ruido(k, { f: 3500, f2: 8000, q: 1.5, t: t, d: 0.4, a: 0.2, v: 0.12 });
    },
    prenda: function (k, t) {                    // mola travessa
      [[0, 190, 520], [0.17, 250, 690]].forEach(function (x) {
        tom(k, { f: x[1], f2: x[2], t: t + x[0], d: 0.15, v: 0.55, tipo: 'triangle' });
      });
      marimba(k, t + 0.36, hz(70), 0.5, 0.22);
      marimba(k, t + 0.46, hz(76), 0.5, 0.4);
    },
    cumpriu: function (k, t) {
      [72, 76, 81].forEach(function (m, i) { marimba(k, t + i * 0.09, hz(m), 0.55, 0.45); });
      [0.2, 0.31, 0.42, 0.5, 0.6].forEach(function (d) {   // palminhas
        ruido(k, { f: acaso(1200, 1700), q: 1.1, t: t + d, d: 0.06, v: 0.55 });
        ruido(k, { f: 2100, q: 1.2, t: t + d + 0.014, d: 0.05, v: 0.3 });
      });
    },
    falhou: function (k, t) {
      metal(k, { f: hz(58), t: t, d: 0.2, v: 0.4, brilho: 5 });
      metal(k, { f: hz(54), t: t + 0.22, d: 0.42, v: 0.42, brilho: 5, cai: 0.84 });
    },
    prisao: function (k, t) {
      for (var i = 0; i < 6; i++) {              // grade correndo no trilho
        moedinha(k, t + i * 0.055, 820 + i * 35, 0.16 + i * 0.02, 0.07);
        ruido(k, { f: 1500, q: 2, t: t + i * 0.055, d: 0.04, v: 0.3 });
      }
      var q = t + 0.36;                          // e batendo
      batida(k, q, 85, 0.8, 0.3);
      [[311, 0.45, 0.9], [467, 0.35, 0.8], [743, 0.3, 0.6], [1129, 0.22, 0.45], [1810, 0.15, 0.3]].forEach(function (p) {
        tom(k, { f: p[0], t: q, d: p[2], v: p[1], a: 0.002 });
      });
      ruido(k, { f: 2400, q: 0.7, t: q, d: 0.07, v: 0.7 });
      ruido(k, { f: 3300, q: 3, t: q + 0.27, d: 0.025, v: 0.8 });   // trinco
      tom(k, { f: 900, f2: 600, t: q + 0.31, d: 0.04, v: 0.35, tipo: 'triangle' });
    },
    solto: function (k, t) {
      ruido(k, { f: 3300, q: 3, t: t, d: 0.025, v: 0.8 });
      ruido(k, { f: 2500, q: 3, t: t + 0.07, d: 0.03, v: 0.8 });
      tom(k, { f: 380, f2: 860, t: t + 0.12, d: 0.2, v: 0.22, tipo: 'triangle', a: 0.03 });
      [72, 79, 84].forEach(function (m, i) { marimba(k, t + 0.27 + i * 0.09, hz(m), 0.5, 0.45); });
    },
    oferta: function (k, t) {                    // toc toc na porta + pergunta
      madeira(k, t, 360, 0.8);
      madeira(k, t + 0.12, 360, 0.75);
      marimba(k, t + 0.3, hz(74), 0.45, 0.3);
      marimba(k, t + 0.41, hz(81), 0.45, 0.5);
    },
    troca: function (k, t) {
      ruido(k, { f: 700, f2: 3000, q: 1.6, t: t, d: 0.22, a: 0.1, v: 0.5 });
      ruido(k, { f: 3000, f2: 700, q: 1.6, t: t + 0.15, d: 0.24, a: 0.1, v: 0.5 });
      [[0, 74], [0.1, 79], [0.24, 78], [0.34, 86]].forEach(function (x) { marimba(k, t + x[0], hz(x[1]), 0.45, 0.35); });
    },
    recusa: function (k, t) {
      marimba(k, t, hz(71), 0.6, 0.18);
      marimba(k, t + 0.13, hz(65), 0.6, 0.32);
      madeira(k, t + 0.13, 260, 0.4);
    },
    falencia: function (k, t) {                  // trombone triste
      [62, 61, 60].forEach(function (m, i) { metal(k, { f: hz(m), t: t + i * 0.36, d: 0.33, v: 0.42, brilho: 5, vibra: 0.006 }); });
      metal(k, { f: hz(59), t: t + 1.08, d: 1.05, v: 0.46, brilho: 5, vibra: 0.022, cai: 0.86 });
      batida(k, t + 2.02, 90, 0.5, 0.25);
    },
    vitoria: function (k, t) {
      [[0, 0.13, [60, 64, 67]], [0.15, 0.13, [60, 64, 67]], [0.3, 0.13, [60, 64, 67]], [0.45, 0.4, [65, 69, 72]],
        [0.9, 0.2, [62, 67, 71]], [1.12, 0.2, [65, 69, 74]], [1.35, 1.35, [67, 72, 76]]].forEach(function (x) {
        acorde(k, t + x[0], x[1], 0.7, x[2]);
      });
      [0, 0.45, 0.9, 1.35, 1.8, 2.25].forEach(function (d, i) { batida(k, t + d, i % 2 ? 100 : 75, 0.6, 0.28); });
      for (var i = 0; i < 20; i++) ruido(k, { f: 6000, q: 0.8, t: t + i * 0.1125, d: 0.05, v: i % 4 === 0 || i % 4 === 3 ? 0.22 : 0.1 });
      [84, 88, 91, 96, 91, 96, 100].forEach(function (m, i) { sino(k, t + 1.45 + i * 0.12, hz(m), 0.15, 0.7); });
      sino(k, t + 2.7, hz(96), 0.22, 0.9);
    },
    suavez: function (k, t) {
      [[0, 76], [0.2, 81]].forEach(function (x) {
        tom(k, { f: hz(x[1]), t: t + x[0], d: 0.85, v: 0.5, a: 0.008 });
        tom(k, { f: hz(x[1]) * 2, t: t + x[0], d: 0.5, v: 0.12, a: 0.008 });
        tom(k, { f: hz(x[1]) * 3.01, t: t + x[0], d: 0.25, v: 0.05, a: 0.006 });
      });
    },
    saida: function (k, t) {
      [67, 72, 76, 79].forEach(function (m, i) { marimba(k, t + i * 0.07, hz(m), 0.5, 0.4); });
      [0.3, 0.37, 0.45, 0.52].forEach(function (d, i) { moedinha(k, t + d, 2300 + i * 260, 0.26, 0.2); });
    },
    clique: function (k, t) {
      tom(k, { f: 950, f2: 620, t: t, d: 0.045, v: 0.6, tipo: 'triangle' });
      ruido(k, { f: 3000, q: 1.5, t: t, d: 0.012, v: 0.3 });
    },
    erro: function (k, t) {
      [0, 0.13].forEach(function (d) {
        tom(k, { f: 233, f2: 208, t: t + d, d: 0.11, v: 0.4, tipo: 'square', filtro: 1300, a: 0.006 });
      });
    }
  };
  // equilibrio de volume entre os sons (medido em testes/som.js)
  var VOL = { dado: 1.6, passo: 1.7, clique: 2.2, erro: 1.8, recusa: 1.3, paga: 1.2, moeda: 1.1, constroi: 1.2, compra: 1.05,
    suavez: 0.75, saida: 0.8, grupo: 0.85, solto: 0.85, cumpriu: 0.85, prenda: 0.9, hipoteca: 1.2, prisao: 1.2, falencia: 1.05 };
  // sons que fazem a musica abaixar
  var IMPORTANTE = { compra: 1, grupo: 1, hotel: 1, prisao: 1, falencia: 1, vitoria: 1, suavez: 1, sorte: 1, prenda: 1, cumpriu: 1, falhou: 1, solto: 1, oferta: 1, troca: 1 };

  // desenha um som em qualquer contexto (ao vivo ou offline)
  function desenha(c, destino, nome, t, forca, n) {
    var bus = c.createGain();
    var k = { c: c, o: bus, fontes: [], fim: t };
    bus.gain.value = 0.5 * (VOL[nome] || 1) * forca;
    bus.connect(destino);
    SONS[nome](k, t, n);
    return k;
  }

  // final da corrente: compressor + curva que nunca passa de 0,95
  function mesa(c, destino) {
    var ent = c.createGain(), comp = c.createDynamicsCompressor(), nivel = c.createGain(), teto = c.createWaveShaper();
    comp.threshold.value = -14; comp.knee.value = 10; comp.ratio.value = 6;
    comp.attack.value = 0.003; comp.release.value = 0.16;
    nivel.gain.value = 0.7;
    var N = 2049, x, curva = new Float32Array(N);
    for (var i = 0; i < N; i++) {
      x = i / (N - 1) * 2 - 1;
      var m = Math.abs(x);
      if (m > 0.6) m = 0.6 + 0.35 * Math.tanh((m - 0.6) / 0.35);
      curva[i] = x < 0 ? -m : m;
    }
    teto.curve = curva;
    ent.connect(comp); comp.connect(nivel); nivel.connect(teto); teto.connect(destino);
    return ent;
  }

  /* ---------- musica: samba leve original, 16 compassos, gravada uma vez e repetida ---------- */
  var S16 = 60 / 92 / 4, DUR = S16 * 16 * 16;
  // [baixo, quinta do baixo, tres notas do violao]
  var HARM = [[48, 43, 64, 69, 74], [45, 52, 61, 67, 70], [50, 45, 60, 65, 69], [43, 50, 59, 65, 69],
    [52, 47, 62, 67, 71], [45, 52, 61, 67, 71], [50, 45, 60, 65, 69], [43, 50, 59, 65, 69],
    [53, 48, 64, 69, 72], [54, 48, 63, 69, 72], [55, 48, 64, 67, 71], [45, 52, 61, 67, 70],
    [50, 45, 60, 65, 69], [53, 48, 62, 68, 72], [48, 43, 64, 67, 69], [43, 50, 60, 65, 69]];
  var LEVADA = [[0, 3, 6, 10, 13], [2, 5, 8, 11, 14]];
  var TAMB = [[0, 3, 5, 7, 10, 12, 14], [1, 3, 6, 8, 10, 13, 15]];
  var CANTO = [[2, 76, 5, 79, 8, 81, 11, 79], [0, 76, 6, 73, 10, 76], [2, 77, 5, 81, 8, 84, 11, 81], [0, 83, 6, 79, 10, 77],
    [2, 79, 5, 83, 8, 86, 11, 83], [0, 81, 3, 79, 6, 76, 12, 73], [2, 74, 5, 77, 8, 81, 13, 77], [0, 79, 6, 74],
    [0, 81, 4, 84, 7, 88, 12, 84], [0, 81, 6, 84, 11, 87], [0, 88, 6, 86, 10, 83], [0, 85, 6, 81, 10, 79],
    [2, 77, 5, 81, 8, 86, 11, 84], [0, 80, 6, 84, 10, 86], [0, 88, 4, 84, 7, 79, 10, 81], [0, 79, 8, 77, 11, 74]];
  function compoe(c, destino) {
    var k = { c: c, o: destino, fontes: [], fim: 0 };
    for (var b = 0; b < 16; b++) {
      var t0 = b * 16 * S16, h = HARM[b], i, t;
      for (i = 0; i < 16; i++) {                 // ganza, com um balancinho
        t = t0 + (i + (i % 4 === 1 ? 0.1 : i % 4 === 3 ? -0.08 : 0)) * S16;
        ruido(k, { f: 6500, q: 0.9, t: t, d: 0.05, a: 0.012, v: [0.06, 0.025, 0.035, 0.055][i % 4] });
      }
      [[0, 0], [6, 1], [8, 1], [14, 0]].forEach(function (x) {  // baixo
        var m = h[x[1]];
        if (x[0] === 14 && b < 15) m = HARM[b + 1][0];
        tom(k, { f: hz(m), t: t0 + x[0] * S16, d: 0.34, v: x[0] === 8 || x[0] === 0 ? 0.2 : 0.12, tipo: 'triangle', filtro: 700, a: 0.008 });
      });
      batida(k, t0 + 4 * S16, 92, 0.07, 0.18);   // surdo
      batida(k, t0 + 12 * S16, 74, 0.12, 0.26);
      LEVADA[b % 2].forEach(function (p, q) {
        for (var n = 2; n < 5; n++) tom(k, { f: hz(h[n]), t: t0 + p * S16 + (n - 2) * 0.007, d: q % 2 ? 0.2 : 0.3, v: 0.06, tipo: 'triangle', filtro: 2200, a: 0.004 });
      });
      if (b % 8 > 3) TAMB[b % 2].forEach(function (p) { tom(k, { f: 780, f2: 640, t: t0 + p * S16, d: 0.045, v: 0.03, tipo: 'triangle' }); });
      for (i = 0; i < CANTO[b].length; i += 2) marimba(k, t0 + CANTO[b][i] * S16, hz(CANTO[b][i + 1] - 12), 0.13, 0.5);
    }
  }
  // grava o loop e soma a sobra do fim no comeco: a emenda fica perfeita
  function gravaMusica() {
    var Off = W.OfflineAudioContext || W.webkitOfflineAudioContext, off, taxa = 24000;
    if (!Off) return Promise.reject(new Error('sem audio offline'));
    var n = function () { return Math.round(DUR * taxa); };
    try { off = new Off(1, n() + taxa, taxa); }
    catch (e) { taxa = 44100; off = new Off(1, n() + taxa, taxa); }
    compoe(off, off.destination);
    return new Promise(function (ok, ruim) {
      off.oncomplete = function (e) { ok(e.renderedBuffer); };
      var p = off.startRendering();
      if (p && p.catch) p.catch(ruim);
    }).then(function (r) {
      var x = r.getChannelData(0), N = n(), y = off.createBuffer(1, N, taxa), z = y.getChannelData(0);
      z.set(x.subarray(0, N));
      for (var i = N; i < x.length; i++) z[i - N] += x[i];
      return y;
    });
  }

  /* ---------- ao vivo ---------- */
  var ctx = null, entrada = null, busMusica = null, volGeral = null;
  var vozes = [], ultimo = {}, passos = 0, espera = [], pediu = 0;
  var mudo = false, querMusica = false, fita = null, gravando = null, tocando = null, abaixadaAte = 0;
  var visto = null;                              // {r: relogio real, a: relogio do audio}
  try { mudo = W.localStorage.getItem(CHAVE) === '1'; } catch (e) { }

  function agora() { return Date.now(); }
  function escondida() { return !!(W.document && W.document.hidden); }
  function calado(p) { if (p && p.catch) p.catch(function () { }); return p; }

  function larga() {                             // joga fora um contexto que travou
    var c = ctx;
    ctx = entrada = busMusica = volGeral = tocando = visto = null;
    vozes = []; espera = []; pediu = 0; abaixadaAte = 0;
    if (c) { c.onstatechange = null; try { calado(c.close()); } catch (e) { } }
  }
  function cria() {
    var AC = W.AudioContext || W.webkitAudioContext;
    if (!AC) return false;
    var ua = W.navigator && W.navigator.userActivation;
    if (ua && !ua.hasBeenActive) return false;   // ainda nao houve toque
    var c = new AC();
    ctx = c;
    volGeral = c.createGain(); volGeral.gain.value = mudo ? 0 : 1;
    entrada = c.createGain();
    busMusica = c.createGain(); busMusica.gain.value = VOL_MUSICA;
    entrada.connect(volGeral); busMusica.connect(volGeral);
    volGeral.connect(mesa(c, c.destination));
    c.onstatechange = function () { if (ctx === c && c.state === 'running') pronto(); };
    return true;
  }
  function pronto() {
    pediu = 0;
    var f = espera; espera = [];
    f.forEach(function (x) { if (agora() - x[2] < 500) toca(x[0], x[1]); });
    atualizaMusica();
  }

  // chamar em todo toque: barato quando ja esta tudo certo
  function libera() {
    try {
      if (escondida()) return;
      if (ctx && ctx.state === 'closed') larga();
      if (ctx && ctx.state === 'running') {
        pediu = 0;
        // iPhone as vezes volta do bloqueio dizendo 'running' com o relogio parado
        var r = agora(), a = ctx.currentTime;
        if (!visto || a > visto.a) { visto = { r: r, a: a }; return; }
        if (r - visto.r < 700) return;
        larga();
      }
      // pediu para retomar ha um tempo e nao voltou ('interrupted' preso): recomeca
      if (ctx && pediu && agora() - pediu > 1500) larga();
      if (!ctx && !cria()) return;
      var c = ctx;
      if (c.state !== 'running') {
        if (!pediu) pediu = agora();
        calado(c.resume());
        var s = c.createBufferSource();          // toque mudo: destrava o Safari
        s.buffer = c.createBuffer(1, 1, c.sampleRate); s.connect(c.destination); s.start(0);
      } else pronto();
    } catch (e) { }
  }

  function solta(v) { try { v.o.disconnect(); } catch (e) { } }
  function limpaVozes(t) {
    vozes = vozes.filter(function (v) { if (v.fim > t) return true; solta(v); return false; });
  }
  function corta(v, t) {                         // tira a voz com um fade curtinho
    v.o.gain.setTargetAtTime(0, t, 0.008);
    v.fontes.forEach(function (f) { try { f.stop(t + 0.06); } catch (e) { } });
    setTimeout(function () { solta(v); }, 150);
  }

  function toca(nome, forca) {
    try {
      if (mudo || !SONS.hasOwnProperty(nome) || !ctx || escondida()) return;
      forca = forca == null ? 1 : Math.max(0, Math.min(1.5, +forca || 0));
      if (!forca) return;
      if (ctx.state !== 'running') {             // acabou de tocar na tela: espera um instante
        if (pediu && agora() - pediu < 500 && espera.length < 4) espera.push([nome, forca, agora()]);
        return;
      }
      var t = ctx.currentTime, antes = ultimo[nome];
      if (antes && t >= antes && t - antes < 0.03) return;   // repetido no mesmo instante so soma volume
      ultimo[nome] = t;
      if (nome === 'passo') passos = antes && t >= antes && t - antes < 0.75 ? passos + 1 : 0;
      limpaVozes(t);
      while (vozes.length >= MAX_VOZES) {        // sai a mais antiga, poupando as importantes
        var i = 0;
        while (i < vozes.length && vozes[i].imp) i++;
        if (i === vozes.length) i = 0;
        corta(vozes.splice(i, 1)[0], t);
      }
      var v = desenha(ctx, entrada, nome, t + 0.005, forca, passos);
      v.imp = !!IMPORTANTE[nome];
      vozes.push(v);
      if (v.imp) abaixa(t, v.fim);
      var c = ctx;
      setTimeout(function () { if (ctx === c) limpaVozes(c.currentTime); }, (v.fim - t) * 1000 + 120);
    } catch (e) { }
  }

  function abaixa(t, fim) {
    fim = Math.max(fim, abaixadaAte); abaixadaAte = fim;
    var p = busMusica.gain;
    p.cancelScheduledValues(t);
    p.setTargetAtTime(VOL_MUSICA * 0.25, t, 0.05);
    p.setTargetAtTime(VOL_MUSICA, fim, 0.35);
  }

  function atualizaMusica() {
    if (!ctx) return;
    var quer = querMusica && !mudo;
    if (!quer) {
      if (tocando) {
        var x = tocando, t = ctx.currentTime; tocando = null;
        x.g.gain.setTargetAtTime(0, t, 0.08);
        x.s.stop(t + 0.6);
        x.s.onended = function () { try { x.g.disconnect(); } catch (e) { } };
      }
      return;
    }
    if (tocando || ctx.state !== 'running') return;
    if (!fita) {
      if (!gravando) gravando = gravaMusica().then(function (b) { fita = b; atualizaMusica(); }).catch(function () { });
      return;
    }
    var s = ctx.createBufferSource(), g = ctx.createGain(), a = ctx.currentTime;
    s.buffer = fita; s.loop = true;
    g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime(1, a + 1.2);
    s.connect(g); g.connect(busMusica); s.start(a);
    tocando = { s: s, g: g };
  }

  var Som = {
    libera: libera,
    toca: toca,
    musica: function (liga) { querMusica = !!liga; try { atualizaMusica(); } catch (e) { } },
    nomes: Object.keys(SONS),
    // para testes
    _: { desenha: desenha, mesa: mesa, gravaMusica: gravaMusica, VOL: VOL, VOL_MUSICA: VOL_MUSICA,
      estado: function () { return { ctx: ctx, vozes: vozes.length, musica: !!tocando, passos: passos, bus: busMusica && busMusica.gain.value }; } }
  };
  Object.defineProperty(Som, 'mudo', {
    enumerable: true,
    get: function () { return mudo; },
    set: function (v) {
      mudo = !!v;
      try { W.localStorage.setItem(CHAVE, mudo ? '1' : '0'); } catch (e) { }
      try {
        if (!mudo) libera();
        if (ctx) volGeral.gain.setTargetAtTime(mudo ? 0 : 1, ctx.currentTime, 0.02);
        atualizaMusica();
      } catch (e) { }
    }
  });
  W.Som = Som;

  /* rede de seguranca: qualquer toque libera; aba escondida silencia */
  if (W.document && W.document.addEventListener) {
    ['touchend', 'click', 'keydown'].forEach(function (e) {
      W.document.addEventListener(e, libera, { capture: true, passive: true });
    });
    W.document.addEventListener('visibilitychange', function () {
      if (!ctx) return;
      try {
        visto = null; pediu = 0; espera = [];
        if (escondida()) calado(ctx.suspend());
        else if (ctx.state !== 'running') calado(ctx.resume());
      } catch (e) { }
    });
  }
})();
