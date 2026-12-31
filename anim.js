/* Quebrou, pagou — animacoes. window.Anim (ver CONTRATO.md, secao Anim).
   Regras da casa: o CSS guarda a pose final; aqui so se anima transform e opacity com element.animate;
   o tempo de cada cena e contado por setTimeout (nunca por animation.finished), entao nenhuma Promise fica presa.
   Extras: Anim.fechaCarta(), Anim.limpa(), Anim.prepara([imagens]), Anim.pasta. */
(function () {
  'use strict';
  var TINTA = '#1d1833', OURO = '#ffd23c', MAR = '#0f8f86';
  var CORES = ['#ffd23c', '#ff4d6d', '#2fb7ff', '#3ddc84', '#a06bff', '#ff8f2e', '#ffffff'];
  var camada = null, vivos = new Set(), fila = Promise.resolve(), naFila = 0, geracao = 0, cartaViva = null;

  /* ---------- base ---------- */
  function calmo() { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } }
  function sorteio(a, b) { return a + Math.random() * (b - a); }
  function limite(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function texto(v) { return v == null ? '' : String(v); }
  function dinheiro(v) {
    v = Math.abs(Math.round(Number(v))); if (!isFinite(v)) v = 0;
    return 'R$\u00a0' + v.toLocaleString('pt-BR');
  }
  function cor(v, reserva) { v = texto(v); try { return v && CSS.supports('color', v) ? v : reserva; } catch (e) { return reserva; } }
  function novo(cls, pai, txt, tag) {
    var e = document.createElement(tag || 'div');
    e.className = cls || ''; if (txt != null) e.textContent = txt; if (pai) pai.appendChild(e);
    return e;
  }
  function pos(e, x, y, w, h) {
    e.style.left = x + 'px'; e.style.top = y + 'px';
    if (w != null) e.style.width = w + 'px'; if (h != null) e.style.height = h + 'px';
    return e;
  }
  function pegaCamada() {
    if (!camada || !camada.isConnected) {
      camada = novo('an-camada', document.body); camada.setAttribute('aria-hidden', 'true');
    }
    return camada;
  }
  /* aceita 'cristo', 'img/cristo.webp', url ou data: ; boneco aceita o numero 0-7 */
  function endereco(v) {
    v = texto(v); if (!v) return '';
    return /[./:]/.test(v) ? v : Anim.pasta + v + '.webp';
  }
  function doBoneco(v) { return typeof v === 'number' || /^[0-7]$/.test(texto(v)) ? Anim.pasta + 'b' + v + '0.webp' : endereco(v); }
  function imagem(cls, pai, src) {
    var e = document.createElement('img'); e.className = cls; e.alt = ''; e.decoding = 'async';
    if (!src) e.style.visibility = 'hidden';
    else { e.onerror = function () { e.style.visibility = 'hidden'; }; e.src = src; }
    pai.appendChild(e); return e;
  }
  /* diminui a letra ate caber; o que ainda sobrar vira reticencias */
  function cabe(e, max, min, altura) {
    var t = max;
    for (;;) {
      e.style.fontSize = t + 'px';
      if (t <= min || (e.scrollWidth <= e.clientWidth && (!altura || e.scrollHeight <= altura))) break;
      t = Math.max(min, t - 1);
    }
    return e;
  }

  /* ---------- cena: tempo, cancelamento e limpeza ---------- */
  function Cena(k) { this.k = k; this.calmo = calmo(); this.fim = false; this.soltas = []; vivos.add(this); }
  Cena.prototype.espera = function (ms) {
    var c = this;
    return new Promise(function (ok) {
      if (c.fim || document.hidden) return ok();
      var id, pronto = function () { clearTimeout(id); var i = c.soltas.indexOf(pronto); if (i >= 0) c.soltas.splice(i, 1); ok(); };
      c.soltas.push(pronto); id = setTimeout(pronto, ms * c.k);
    });
  };
  Cena.prototype.para = function () { this.fim = true; this.soltas.slice().forEach(function (f) { f(); }); };
  /* no modo calmo nada se mexe: fica so a pose final */
  Cena.prototype.an = function (e, quadros, dur, atraso, curva, fica) {
    if (!e || this.calmo || this.fim || document.hidden || !e.animate) return null;
    try {
      return e.animate(quadros, { duration: Math.max(1, dur * this.k), delay: (atraso || 0) * this.k, easing: curva || 'linear', fill: fica || 'backwards' });
    } catch (x) { return null; }
  };
  Cena.prototype.some = function (e, dur) {
    if (this.fim || document.hidden || !e.animate) return;
    e.animate([{ opacity: 1 }, { opacity: 0 }], { duration: dur * this.k, easing: 'ease-in', fill: 'forwards' });
  };
  Cena.prototype.imagens = function (raiz) {
    var l = [].slice.call(raiz.querySelectorAll('img')).filter(function (i) { return i.src && !i.complete; });
    if (!l.length) return Promise.resolve();
    raiz.style.visibility = 'hidden';
    return Promise.race([Promise.all(l.map(function (i) { return new Promise(function (ok) { i.addEventListener('load', ok); i.addEventListener('error', ok); }); })), this.espera(350 / this.k)])
      .then(function () { raiz.style.visibility = ''; });
  };
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) return;
    vivos.forEach(function (c) { c.para(); }); tela.zera();
  });

  function fator() { return (Anim.rapido ? 0.45 : 1) * (naFila > 3 ? 0.6 : 1); }

  function roda(monta, o) {
    var c = new Cena(fator()), raiz = novo('an-cena', pegaCamada());
    return Promise.resolve().then(function () { return monta(c, raiz, o); })
      .catch(function (e) { try { console.warn('Anim', e); } catch (x) {} })
      .then(function () { vivos.delete(c); if (!c.manter) raiz.remove(); });
  }
  /* cenas grandes entram em fila: uma termina, a outra comeca */
  function enfileira(monta, fechaAntes) {
    return function (o) {
      var g = geracao; o = o || {}; naFila++;
      var p = fila.then(function () {
        if (g !== geracao) return;
        if (fechaAntes) fechaCarta();
        if (document.hidden && !monta.guarda) return;
        return roda(monta, o);
      }).then(function () { naFila--; }, function () { naFila--; });
      fila = p; return p;
    };
  }

  function palco(c, raiz, semVeu) {
    if (!semVeu) { var v = novo('an-veu', raiz); if (!c.calmo) c.an(v, [{ opacity: 0 }, { opacity: 1 }], 200); }
    var p = novo('an-palco', raiz);
    p.style.transform = 'scale(' + limite(Math.min(innerWidth / 360, innerHeight / 590), 0.4, 1.45).toFixed(3) + ')';
    if (c.calmo && raiz.animate) raiz.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 150 });
    return novo('an-treme', p);
  }

  /* ---------- pecas de movimento ---------- */
  var CAI = 'cubic-bezier(.55,0,.9,.45)', SOBE = 'cubic-bezier(.1,.55,.45,1)', SAI = 'cubic-bezier(.5,-.35,.8,.4)', MOLE = 'cubic-bezier(.2,.8,.3,1)';

  function queda(c, e, alt, dur, atraso, leve) {
    var m = leve ? 0.5 : 1;
    c.an(e, [
      { transform: 'translateY(' + -alt + 'px) scale(.92,1.12)', opacity: 0, easing: 'linear' },
      { transform: 'translateY(' + -alt * .93 + 'px) scale(.92,1.12)', opacity: 1, offset: .06, easing: CAI },
      { transform: 'translateY(0) scale(' + (1 + .32 * m) + ',' + (1 - .36 * m) + ')', offset: .46, easing: SOBE },
      { transform: 'translateY(' + -34 * m + 'px) scale(.93,1.1)', offset: .64, easing: CAI },
      { transform: 'translateY(0) scale(' + (1 + .15 * m) + ',' + (1 - .16 * m) + ')', offset: .8, easing: SOBE },
      { transform: 'translateY(' + -7 * m + 'px) scale(.98,1.03)', offset: .9, easing: CAI },
      { transform: 'none' }], dur, atraso);
    return atraso + dur * .46; /* hora da batida */
  }
  function pula(c, e, dur, atraso) {
    c.an(e, [
      { transform: 'translateY(190px) scale(.8,1.2)', opacity: 0, easing: SOBE },
      { transform: 'translateY(-26px) scale(.94,1.08)', opacity: 1, offset: .5, easing: CAI },
      { transform: 'translateY(0) scale(1.16,.82)', offset: .72, easing: SOBE },
      { transform: 'translateY(-6px) scale(.97,1.04)', offset: .87, easing: CAI },
      { transform: 'none' }], dur, atraso);
  }
  function estala(c, e, dur, atraso) {
    c.an(e, [
      { transform: 'scale(0)', opacity: 0, easing: MOLE }, { transform: 'scale(1.08)', opacity: 1, offset: .55, easing: 'ease-in-out' },
      { transform: 'scale(.95)', offset: .78, easing: 'ease-in-out' }, { transform: 'none' }], dur, atraso);
  }
  function treme(c, e, forca, dur, atraso) {
    var q = [{ transform: 'none' }], n = 7;
    for (var i = 1; i < n; i++) {
      var f = forca * (1 - i / n), s = i % 2 ? 1 : -1;
      q.push({ transform: 'translate(' + (s * f * .55).toFixed(1) + 'px,' + (i === 1 ? f : -s * f * .7).toFixed(1) + 'px) rotate(' + (s * f * .09).toFixed(2) + 'deg)' });
    }
    q.push({ transform: 'none' }); c.an(e, q, dur, atraso, 'ease-out', 'none');
  }
  function onda(c, pai, x, y, tam, atraso, cr) {
    if (c.calmo) return;
    var e = pos(novo('an-onda', pai), x, y); if (cr) e.style.borderColor = cr;
    c.an(e, [{ transform: 'scale(.3)', opacity: .95 }, { transform: 'scale(' + tam + ')', opacity: 0 }], 430, atraso, MOLE, 'none');
  }
  function poeira(c, pai, x, y, larg, atraso, n) {
    if (c.calmo) return;
    for (var i = 0; i < n; i++) {
      var lado = i % 2 ? 1 : -1, e = pos(novo('an-po', pai), x + lado * sorteio(6, 20), y), s = sorteio(.6, 1.15), dx = lado * larg * sorteio(.45, 1);
      c.an(e, [{ transform: 'scale(.3)', opacity: .95 }, { transform: 'translate(' + dx * .75 + 'px,-7px) scale(' + s + ')', opacity: .9, offset: .4 },
        { transform: 'translate(' + dx + 'px,-20px) scale(' + s * .35 + ')', opacity: 0 }], sorteio(380, 560), atraso, MOLE, 'none');
    }
  }
  function cacos(c, pai, x, y, cores, n, atraso) {
    if (c.calmo) return;
    for (var i = 0; i < n; i++) {
      var e = pos(novo('an-caco', pai), x + sorteio(-22, 22), y + sorteio(-40, 0)), dx = sorteio(-105, 105), up = sorteio(35, 105), r = sorteio(-420, 420);
      e.style.background = cores[i % cores.length];
      c.an(e, [{ transform: 'none', opacity: 1, easing: SOBE }, { transform: 'translate(' + dx * .55 + 'px,' + -up + 'px) rotate(' + r * .5 + 'deg)', opacity: 1, offset: .42, easing: CAI },
        { transform: 'translate(' + dx + 'px,' + sorteio(50, 90) + 'px) rotate(' + r + 'deg)', opacity: 0 }], 650, atraso, 'linear', 'none');
    }
  }
  var RAIOS = '';
  function raios(c, pai, cy, atraso, dur, forca) {
    if (!RAIOS) {
      var d = ''; for (var i = 0; i < 14; i++) {
        var a = i * Math.PI / 7, b = a + Math.PI / 14;
        d += 'M50 50L' + (50 + 50 * Math.cos(a)).toFixed(2) + ' ' + (50 + 50 * Math.sin(a)).toFixed(2) + 'L' + (50 + 50 * Math.cos(b)).toFixed(2) + ' ' + (50 + 50 * Math.sin(b)).toFixed(2) + 'Z';
      }
      RAIOS = 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><radialGradient id="g" gradientUnits="userSpaceOnUse" cx="50" cy="50" r="50"><stop offset="0" stop-color="#fff3b0"/><stop offset=".45" stop-color="#ffd23c" stop-opacity=".75"/><stop offset="1" stop-color="#ffd23c" stop-opacity="0"/></radialGradient></defs><path fill="url(#g)" d="' + d + '"/></svg>') + '")';
    }
    var e = novo('an-raios', pai); e.style.top = (cy - 320) + 'px'; e.style.backgroundImage = RAIOS; e.style.opacity = forca || .6;
    c.an(e, [{ transform: 'scale(.2) rotate(-20deg)', opacity: 0, easing: MOLE }, { transform: 'scale(1) rotate(0deg)', opacity: forca || .6, offset: Math.min(.3, 380 / dur) },
      { transform: 'scale(1.04) rotate(' + dur / 90 + 'deg)', opacity: forca || .6 }], dur, atraso, 'linear', 'both');
    return e;
  }
  function placa(pai, x, y, w, fundo, forte, fraco, max) {
    var p = pos(novo('an-placa', pai), x, y, w); p.style.background = fundo;
    cabe(novo('an-contorno an-uma', p, forte), max || 25, 15);
    if (fraco) cabe(novo('an-contorno an-uma an-sub', p, fraco), 17, 11);
    return p;
  }

  /* ---------- escritura (compra e hipoteca) ---------- */
  function escritura(pai, o) {
    var giro = novo('an-giro', pai), cart = novo('an-cart', giro);
    imagem('', novo('an-face an-verso', cart), endereco('sorte'));
    var f = novo('an-face an-frente', cart);
    novo('an-janela', f);
    var mon = imagem('an-mon', f, endereco(o.img));
    if (texto(o.uf)) novo('an-uf', f, texto(o.uf).slice(0, 3));
    var n = novo('an-nome', f); n.style.background = cor(o.cor, MAR);
    cabe(novo('an-contorno an-duas', n, texto(o.nome)), 25, 14, 56);
    var p = novo('an-preco', f);
    cabe(novo('an-uma', p, o.preco == null ? 'Escritura' : dinheiro(o.preco)), 36, 16);
    var sombra = o.sombra ? novo('an-sombra', f) : null;
    var brilho = novo('an-brilho', novo('an-corte', f)); brilho.style.transform = 'rotate(18deg)';
    return { giro: giro, cart: cart, mon: mon, brilho: brilho, sombra: sombra };
  }
  function brilha(c, e, dur, atraso) {
    c.an(e, [{ transform: 'translateX(0) rotate(18deg)', opacity: 1 }, { transform: 'translateX(470px) rotate(18deg)', opacity: 1 }], dur, atraso, 'cubic-bezier(.4,0,.5,1)', 'none');
  }
  function carimba(c, pai, txt, tinta, topo, atraso, cy) {
    var k = novo('an-carimbo', pai); k.style.top = topo + 'px';
    var g = txt.length > 8 ? .68 : 1, d = novo('', k), s = novo('', d, txt, 'span'); k.style.color = tinta;
    if (txt.length > 8) s.style.fontSize = '34px';
    c.an(k, [{ transform: 'translate(26px,-60px) scale(' + 3.1 * g + ') rotate(16deg)', opacity: 0, easing: 'ease-out' },
      { transform: 'translate(16px,-44px) scale(' + 2.7 * g + ') rotate(12deg)', opacity: 1, offset: .38, easing: CAI },
      { transform: 'scale(.86)', opacity: 1, offset: .66, easing: SOBE }, { transform: 'scale(1.07)', offset: .82, easing: 'ease-in-out' }, { transform: 'none' }], 420, atraso);
    return atraso + 420 * .66;
  }

  async function cenaCompra(c, raiz, o) {
    var t = palco(c, raiz); raios(c, t, 205, 120, 1900, .55);
    var sai = novo('an-treme', t), e = escritura(sai, o), quem = texto(o.quem), meu = cor(o.corJogador, MAR);
    var temB = o.boneco != null && o.boneco !== '';
    var b = temB ? imagem('an-bon', sai, doBoneco(o.boneco)) : null; if (b) pos(b, 2, 386, 122, 171);
    var pl = quem ? placa(sai, temB ? 114 : 60, 440, 240, meu, quem, 'comprou!') : null;
    await c.imagens(raiz);
    if (!c.calmo) {
      c.an(e.giro, [{ transform: 'translateY(430px) scale(.35) rotate(-24deg)', opacity: 0, easing: 'cubic-bezier(.15,.7,.35,1)' },
        { transform: 'translateY(-30px) scale(1.08) rotate(4deg)', opacity: 1, offset: .7, easing: 'ease-in-out' }, { transform: 'translateY(6px) scale(.98) rotate(-1deg)', offset: .87, easing: 'ease-in-out' }, { transform: 'none' }], 640);
      c.an(e.cart, [{ transform: 'rotateY(-560deg)', easing: 'cubic-bezier(.2,.65,.35,1)' }, { transform: 'rotateY(16deg)', offset: .84, easing: 'ease-in-out' }, { transform: 'rotateY(0deg)' }], 680);
      c.an(e.mon, [{ transform: 'scale(.6,.2)', easing: SOBE }, { transform: 'scale(.9,1.2)', offset: .45, easing: 'ease-in-out' }, { transform: 'scale(1.07,.92)', offset: .72, easing: 'ease-in-out' }, { transform: 'none' }], 420, 420);
      if (b) pula(c, b, 520, 560);
      if (pl) estala(c, pl, 340, 700);
      brilha(c, e.brilho, 460, 640);
    }
    var bate = carimba(c, sai, 'VENDIDO', '#e0243c', 180, 860);
    if (!c.calmo) { onda(c, sai, 180, 180, 2.3, bate); treme(c, sai, 15, 330, bate); }
    await c.espera(c.calmo ? 900 : bate);
    if (!c.calmo && !c.fim) {
      tela.estoura(0, .66, 48, 1.25, 1); tela.estoura(1, .66, 48, 1.25, -1); tela.estoura(.5, .06, 26, .8);
      if (b) c.an(b, [{ transform: 'none', easing: 'ease-out' }, { transform: 'scale(1.12,.84)', offset: .2, easing: SOBE }, { transform: 'translateY(-32px) scale(.95,1.08)', offset: .5, easing: CAI }, { transform: 'scale(1.12,.86)', offset: .8, easing: 'ease-out' }, { transform: 'none' }], 460, 60);
      brilha(c, e.brilho, 420, 260);
      await c.espera(690);
      c.an(sai, [{ transform: 'none' }, { transform: 'translateY(-14px) scale(1.04)', offset: .35, easing: CAI }, { transform: 'translateY(300px) scale(.3)' }], 270, 0, 'ease-out', 'forwards');
    }
    c.some(raiz, c.calmo ? 150 : 260); await c.espera(c.calmo ? 150 : 265);
  }

  async function cenaHipoteca(c, raiz, o) {
    var volta = !!o.volta, t = palco(c, raiz), sai = novo('an-treme', t);
    var e = escritura(sai, { img: o.img, nome: o.nome, uf: o.uf, cor: o.cor, preco: o.preco, sombra: true });
    e.giro.style.top = '104px';
    if (volta) e.sombra.style.opacity = 0;
    await c.imagens(raiz);
    if (volta) c.an(e.sombra, [{ opacity: 1 }, { opacity: 0 }], 300, 560);
    else c.an(e.sombra, [{ opacity: 0 }, { opacity: 1 }], 220, 480);
    c.an(e.giro, [{ transform: 'translateY(-420px) rotate(10deg)', opacity: 0, easing: 'cubic-bezier(.3,.3,.5,1)' }, { transform: 'translateY(16px) rotate(-2deg)', opacity: 1, offset: .66, easing: 'ease-in-out' }, { transform: 'none' }], 420);
    if (volta) c.an(e.cart, [{ transform: 'rotateY(0deg)', easing: 'cubic-bezier(.4,0,.3,1)' }, { transform: 'rotateY(378deg)', offset: .85, easing: 'ease-in-out' }, { transform: 'rotateY(360deg)' }], 560, 330, 'linear', 'none');
    var bate = carimba(c, sai, volta ? 'RESGATADO' : 'HIPOTECADO', volta ? '#0c8a50' : '#c3203a', 262, volta ? 780 : 500);
    if (!c.calmo) { onda(c, sai, 180, 262, 2.1, bate, volta ? '#8dffc0' : '#fff'); treme(c, sai, 13, 320, bate); if (volta) brilha(c, e.brilho, 420, bate + 60); }
    await c.espera(c.calmo ? 800 : bate + 560);
    if (!c.calmo) c.an(sai, [{ transform: 'none' }, { transform: 'translateY(12px)', offset: .3, easing: CAI }, { transform: 'translateY(-420px) rotate(-7deg)' }], 250, 0, 'ease-out', 'forwards');
    c.some(raiz, c.calmo ? 150 : 250); await c.espera(255);
  }

  /* ---------- obra ---------- */
  var LINHA = { 1: [180], 2: [136, 224], 3: [98, 180, 262], 4: [63, 141, 219, 297] };
  function obra(pai, o, grande) {
    var ilha = novo('an-ilha', pai), mx = grande ? 122 : 180, mt = grande ? 206 : 236;
    var tit = novo('an-abs', pai); pos(tit, 12, 14, 336, 68); tit.style.cssText += 'display:flex;align-items:center;text-align:center';
    var tx = cabe(novo('an-contorno an-duas', tit, texto(o.nome)), 32, 18, 66); tx.style.width = '100%'; tx.style.padding = '3px 4px';
    pos(novo('an-chao', pai), mx - 82, 296, 164, 38);
    var mon = pos(imagem('an-obra', pai, endereco(o.img)), mx - mt / 2, 330 - mt, mt, mt);
    return { ilha: ilha, tit: tit, mon: mon };
  }
  function predio(pai, src, x, base, tam) {
    var ch = pos(novo('an-chao', pai), x - tam * .4, base - tam * .1, tam * .8, tam * .2);
    var e = pos(imagem('an-obra', pai, src), x - tam / 2, base - tam * .9, tam, tam); e.sombra = ch; return e;
  }
  function chegaObra(c, t, d) {
    c.an(d.ilha, [{ transform: 'translateY(60px) scale(.3)', opacity: 0, easing: MOLE }, { transform: 'scale(1.05)', opacity: 1, offset: .65, easing: 'ease-in-out' }, { transform: 'none' }], 320);
    c.an(d.tit, [{ transform: 'translateY(-90px)', opacity: 0, easing: MOLE }, { transform: 'translateY(6px)', opacity: 1, offset: .7 }, { transform: 'none' }], 340, 40);
    c.an(d.mon, [{ transform: 'scale(.5,0)', opacity: 0, easing: SOBE }, { transform: 'scale(.9,1.14)', opacity: 1, offset: .5, easing: 'ease-in-out' }, { transform: 'scale(1.06,.94)', offset: .75, easing: 'ease-in-out' }, { transform: 'none' }], 380, 90);
  }

  async function cenaConstroi(c, raiz, o) {
    var n = limite(Math.round(Number(o.n)) || 1, 1, 5), hotel = n === 5, t = palco(c, raiz);
    if (hotel) raios(c, t, 250, 620, 1500, .7);
    var d = obra(t, o, hotel), casa = endereco(o.imgCasa || 'casa'), xs = LINHA[hotel ? 4 : n], casas = [], i;
    if (!hotel || !c.calmo) for (i = 0; i < xs.length; i++) casas.push(predio(t, casa, xs[i], 384 + (i % 2 ? 5 : 0), hotel ? 82 : 98));
    var h = hotel ? predio(t, endereco(o.imgHotel || 'hotel'), 240, 394, 214) : null;
    var pl = placa(t, 50, 462, 260, cor(o.corJogador, MAR), texto(o.quem) || (hotel ? 'HOTEL!' : n + (n > 1 ? ' casas' : ' casa')),
      texto(o.quem) ? (hotel ? 'construiu um hotel!' : n > 1 ? 'agora tem ' + n + ' casas' : 'construiu uma casa') : '', 27);
    await c.imagens(raiz);
    if (c.calmo) { await c.espera(900); c.some(raiz, 150); await c.espera(150); return; }
    chegaObra(c, t, d);
    var bate = 0, total;
    if (!hotel) {
      casas.forEach(function (e, i) {
        var nova = i === n - 1, a = 260 + i * 95 + (nova && n > 1 ? 60 : 0);
        bate = queda(c, e, nova ? 430 : 260, nova ? 660 : 480, a, !nova);
        c.an(e.sombra, [{ transform: 'scale(.2)', opacity: 0 }, { transform: 'none', opacity: 1 }], bate - a, a, 'ease-in');
        poeira(c, t, xs[i], 384, nova ? 70 : 36, bate, nova ? 8 : 4);
        if (nova) { onda(c, t, xs[i], 372, 1.2, bate); treme(c, t, 11, 280, bate); }
      });
      c.an(pl, [{ transform: 'translateY(150px)', opacity: 0, easing: MOLE }, { transform: 'translateY(-8px)', opacity: 1, offset: .65, easing: 'ease-in-out' }, { transform: 'none' }], 360, bate - 60);
      await c.espera(bate); if (!c.fim) tela.estoura(xs[n - 1] / 360, .56, 22, .7);
      total = 660;
    } else {
      /* as quatro casas se encolhem, saltam e viram o hotel */
      casas.forEach(function (e, i) {
        c.an(e, [{ transform: 'scale(0)', easing: MOLE }, { transform: 'scale(1.08)', offset: .25 }, { transform: 'none', offset: .42 }, { transform: 'scale(1.25,.7)', offset: .62, easing: SOBE },
          { transform: 'translate(' + (240 - xs[i]) * .5 + 'px,-120px) scale(.8,1.1)', offset: .85, easing: 'ease-in' }, { transform: 'translate(' + (240 - xs[i]) + 'px,-150px) scale(0)' }], 560, 150 + i * 30, 'linear', 'both');
        c.an(e.sombra, [{ opacity: 1 }, { opacity: 0 }], 200, 450 + i * 30, 'linear', 'both');
      });
      bate = queda(c, h, 520, 800, 620);
      c.an(h.sombra, [{ transform: 'scale(.2)', opacity: 0 }, { transform: 'none', opacity: 1 }], bate - 620, 620, 'ease-in');
      poeira(c, t, 240, 392, 130, bate, 14); onda(c, t, 240, 376, 2.4, bate, OURO); onda(c, t, 240, 376, 1.7, bate + 90);
      treme(c, t, 22, 420, bate);
      c.an(d.mon, [{ transform: 'none', easing: SOBE }, { transform: 'translateY(-20px) scale(.97,1.05)', offset: .4, easing: CAI }, { transform: 'scale(1.06,.92)', offset: .75 }, { transform: 'none' }], 380, bate + 20, 'linear', 'none');
      estala(c, pl, 400, bate + 40);
      await c.espera(bate);
      if (!c.fim) { tela.estoura(.5, .5, 130, 1.2); tela.estoura(.05, .75, 45, 1.1, 1); tela.estoura(.95, .75, 45, 1.1, -1); }
      total = 900;
    }
    await c.espera(total);
    c.an(t, [{ transform: 'none' }, { transform: 'scale(1.05)', offset: .35, easing: 'ease-in' }, { transform: 'scale(.6)' }], 230, 0, 'ease-out', 'forwards');
    c.some(raiz, 230); await c.espera(235);
  }

  async function cenaDemole(c, raiz, o) {
    /* n = quantas sobraram (4 = o hotel desceu para quatro casas) */
    var n = limite(Math.round(Number(o.n)) || 0, 0, 4), hotel = n === 4, t = palco(c, raiz), d = obra(t, o, hotel), xs = LINHA[hotel ? 4 : n + 1], i, casas = [], alvo;
    var casa = endereco(o.imgCasa || 'casa');
    for (i = 0; i < n; i++) casas.push(predio(t, casa, xs[i], 384 + (i % 2 ? 5 : 0), hotel ? 82 : 98));
    var ax = hotel ? 240 : xs[n];
    if (!c.calmo) alvo = hotel ? predio(t, endereco(o.imgHotel || 'hotel'), ax, 394, 214) : predio(t, casa, ax, 384, 98);
    var pl = placa(t, 60, 466, 240, '#c3203a', hotel ? 'Hotel vendido' : 'Casa vendida', n ? (n > 1 ? 'restam ' + n + ' casas' : 'resta 1 casa') : 'terreno vazio', 27);
    await c.imagens(raiz);
    if (c.calmo) { await c.espera(850); c.some(raiz, 150); await c.espera(150); return; }
    chegaObra(c, t, d);
    casas.forEach(function (e, i) { var a = hotel ? 860 + i * 60 : 180; estala(c, e, 320, a); c.an(e.sombra, [{ opacity: 0 }, { opacity: 1 }], 150, a); });
    var q = [{ transform: 'scale(0)', opacity: 0, easing: MOLE }, { transform: 'none', opacity: 1, offset: .22 }, { transform: 'none', offset: .34 }];
    for (i = 0; i < 6; i++) q.push({ transform: 'translateX(' + (i % 2 ? 5 : -5) + 'px) rotate(' + (i % 2 ? 2.5 : -2.5) + 'deg)', offset: .4 + i * .055 });
    q.push({ transform: 'translateY(-10px) scale(.9,1.14)', offset: .78, opacity: 1, easing: CAI }, { transform: 'translateY(4px) scale(1.5,.08)', opacity: 1, offset: .97 }, { transform: 'translateY(4px) scale(1.5,0)', opacity: 0 });
    c.an(alvo, q, 720, 140, 'linear', 'both');
    c.an(alvo.sombra, [{ opacity: 0 }, { opacity: 1, offset: .25 }, { opacity: 1, offset: .9 }, { opacity: 0 }], 720, 140, 'linear', 'both');
    poeira(c, t, ax, 380, hotel ? 130 : 80, 800, hotel ? 14 : 9);
    cacos(c, t, ax, 372, hotel ? ['#e8554a', '#fff', '#a9d4ee'] : ['#5fd27f', '#fff', '#8a4b2a'], hotel ? 16 : 9, 790);
    treme(c, t, hotel ? 15 : 9, 300, 830);
    c.an(pl, [{ transform: 'translateY(150px)', opacity: 0, easing: MOLE }, { transform: 'translateY(-8px)', opacity: 1, offset: .65 }, { transform: 'none' }], 340, 760);
    await c.espera(1650);
    c.some(raiz, 210); await c.espera(215);
  }

  /* ---------- cartas ---------- */
  async function cenaCarta(c, raiz, o) {
    var prenda = o.k === 'prenda', p = palco(c, raiz), giro = novo('an-giro ' + (prenda ? 'an-prenda' : 'an-sorte'), p), cart = novo('an-cart', giro), src = endereco(o.img || (prenda ? 'prenda' : 'sorte'));
    giro.style.top = '112px';
    imagem('', novo('an-face an-verso', cart), src);
    var f = novo('an-face an-frente', cart), cab = novo('an-cab', f), im = imagem('', cab, src);
    novo('an-contorno', cab, prenda ? 'PRENDA' : 'SORTE');
    var tx = novo('', novo('an-txt', f), texto(o.txt)); cabe(tx, 25, 12, 196);
    if (tx.scrollHeight > 197) { tx.style.display = '-webkit-box'; tx.style.webkitBoxOrient = 'vertical'; tx.style.webkitLineClamp = '13'; }
    var brilho = novo('an-brilho', novo('an-corte', f)); brilho.style.transform = 'rotate(18deg)';
    if (!o.some) { c.manter = true; cartaViva = raiz; }
    await c.imagens(raiz);
    c.an(giro, [{ transform: 'translateY(-560px) rotate(-16deg)', easing: 'cubic-bezier(.3,.2,.5,1)' }, { transform: 'translateY(18px) rotate(3deg)', offset: .3, easing: 'ease-in-out' }, { transform: 'translateY(0) rotate(0deg)', offset: .4, easing: 'ease-out' },
      { transform: 'translateY(8px) scale(.94)', offset: .5, easing: SOBE }, { transform: 'translateY(-34px) scale(1.1)', offset: .7, easing: CAI }, { transform: 'translateY(4px) scale(.98)', offset: .88, easing: 'ease-out' }, { transform: 'none' }], 1000);
    c.an(cart, [{ transform: 'rotateY(180deg)', offset: 0 }, { transform: 'rotateY(180deg)', offset: .42, easing: 'ease-out' }, { transform: 'rotateY(196deg)', offset: .52, easing: 'cubic-bezier(.45,0,.35,1)' }, { transform: 'rotateY(-13deg)', offset: .86, easing: 'ease-in-out' }, { transform: 'rotateY(0deg)' }], 1000);
    c.an(im, [{ transform: 'scale(.4)', easing: SOBE }, { transform: 'translateY(-12px) scale(1.18) rotate(-8deg)', offset: .5, easing: 'ease-in-out' }, { transform: 'scale(.95) rotate(3deg)', offset: .78, easing: 'ease-in-out' }, { transform: 'none' }], 420, 760);
    if (!c.calmo) brilha(c, brilho, 420, 800);
    await c.espera(c.calmo ? 300 : 1200);
    if (!o.some) return;
    await c.espera(limite(500 + texto(o.txt).length * 26, 700, 2600));
    if (!c.calmo) c.an(giro, [{ transform: 'none' }, { transform: 'translateY(14px) scale(1.03)', offset: .35, easing: CAI }, { transform: 'translateY(-560px) rotate(9deg)' }], 260, 0, 'ease-out', 'forwards');
    c.some(raiz, 250); await c.espera(255);
  }
  cenaCarta.guarda = true; /* com a aba escondida a carta ainda precisa ficar na tela */
  function fechaCarta() {
    var r = cartaViva; cartaViva = null;
    if (!r || !r.isConnected) return Promise.resolve();
    var c = new Cena(Anim.rapido ? .45 : 1), g = r.querySelector('.an-giro');
    c.an(g, [{ transform: 'none' }, { transform: 'translateY(-560px) rotate(9deg)' }], 230, 0, SAI, 'forwards');
    c.some(r, 220);
    return c.espera(225).then(function () { vivos.delete(c); r.remove(); });
  }

  /* ---------- faixa ---------- */
  async function cenaFaixa(c, raiz, o) {
    var fx = novo('an-fx', raiz), fundo = cor(o.cor, MAR), pano = novo('an-pano', fx), t1 = novo('an-tira', fx), t2 = novo('an-tira', fx), dentro = novo('an-fx-in', fx);
    pano.style.backgroundColor = fundo; t1.style.top = '-15px'; t2.style.bottom = '-15px';
    dentro.style.transform = 'scale(' + limite(innerWidth / 360, .8, 1.3).toFixed(3) + ')';
    var temB = o.boneco != null && o.boneco !== '';
    var b = temB ? pos(imagem('an-bon', dentro, doBoneco(o.boneco)), 0, -44, 112, 157) : null;
    var tx = pos(novo('an-fx-tx', dentro), temB ? 108 : 14, 0, temB ? 240 : 332);
    cabe(novo('an-contorno an-duas an-tres', tx, texto(o.txt)), 44, 15, 86);
    if (c.calmo) { raiz.animate && raiz.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 150 }); }
    await c.imagens(raiz);
    if (c.calmo) { await c.espera(800); c.some(raiz, 150); await c.espera(150); return; }
    c.an(pano, [{ transform: 'scaleY(0)', opacity: 1, easing: MOLE }, { transform: 'scaleY(1.16)', offset: .6, easing: 'ease-in-out' }, { transform: 'none' }], 260);
    c.an(t1, [{ transform: 'translateX(-110%)', easing: MOLE }, { transform: 'none' }], 300, 60);
    c.an(t2, [{ transform: 'translateX(110%)', easing: MOLE }, { transform: 'none' }], 300, 60);
    c.an(tx, [{ transform: 'translateX(420px) skewX(-18deg)', easing: 'cubic-bezier(.1,.7,.3,1)' }, { transform: 'translateX(-14px) skewX(7deg)', offset: .5, easing: 'ease-in-out' }, { transform: 'translateX(4px) skewX(-2deg)', offset: .68, easing: 'ease-in-out' }, { transform: 'none' }], 520, 90);
    if (b) { b.style.zIndex = 1; pulaFaixa(c, b); }
    await c.espera(860);
    var fora = [{ transform: 'none' }, { transform: 'translateX(-16px)', offset: .3, easing: CAI }, { transform: 'translateX(115%)' }];
    c.an(tx, fora, 240, 0, 'ease-out', 'forwards');
    if (b) c.an(b, [{ transform: 'none' }, { transform: 'scale(1.1,.86)', offset: .3, easing: CAI }, { transform: 'translate(-170px,-20px) rotate(-14deg)' }], 220, 0, 'ease-out', 'forwards');
    c.an(pano, [{ transform: 'none', opacity: 1 }, { transform: 'scaleY(0)', opacity: 1 }], 150, 100, 'ease-in', 'forwards');
    c.an(t1, [{ transform: 'none' }, { transform: 'translateX(110%)' }], 210, 30, 'ease-in', 'forwards');
    c.an(t2, [{ transform: 'none' }, { transform: 'translateX(-110%)' }], 210, 30, 'ease-in', 'forwards');
    await c.espera(255);
  }
  function pulaFaixa(c, b) {
    c.an(b, [{ transform: 'translate(-150px,30px) rotate(-22deg)', easing: SOBE }, { transform: 'translate(4px,-46px) rotate(6deg) scale(.95,1.07)', offset: .42, easing: CAI }, { transform: 'scale(1.18,.8)', offset: .64, easing: SOBE },
      { transform: 'translateY(-12px) scale(.97,1.04)', offset: .8, easing: CAI }, { transform: 'none' }], 560, 110);
  }

  /* ---------- falencia e vitoria ---------- */
  async function cenaFalencia(c, raiz, o) {
    var t = palco(c, raiz), ch = pos(novo('an-chao', t), 90, 372, 180, 36), nome = texto(o.nome);
    ch.style.background = 'rgba(0,0,0,.4)';
    var b = pos(imagem('an-bon', t, doBoneco(o.boneco)), 90, 142, 180, 252);
    var pl = nome ? placa(t, 40, 440, 280, '#5a5370', nome, 'ficou sem dinheiro', 30) : null;
    await c.imagens(raiz);
    if (c.calmo) b.style.transform = 'translate(-98px,-34px) rotate(84deg)';
    c.an(b, [{ transform: 'translateY(-40px) scale(.9)', opacity: 0, easing: MOLE }, { transform: 'none', opacity: 1, offset: .14 }, { transform: 'scale(1.05,.93)', offset: .24, easing: 'ease-in-out' },
      { transform: 'translateX(-6px) rotate(-3deg)', offset: .3 }, { transform: 'translateX(6px) rotate(3deg)', offset: .35 }, { transform: 'translateX(-6px) rotate(-3deg)', offset: .4 }, { transform: 'translateX(5px) rotate(3deg)', offset: .45 },
      { transform: 'translateX(-24px) rotate(-13deg)', offset: .58, easing: CAI }, { transform: 'translate(-98px,-34px) rotate(91deg)', offset: .76, easing: SOBE }, { transform: 'translate(-94px,-46px) rotate(79deg)', offset: .86, easing: CAI }, { transform: 'translate(-98px,-34px) rotate(84deg)' }], 1350, 0, 'linear', 'both');
    c.an(ch, [{ transform: 'scale(.3)', opacity: 0 }, { transform: 'scale(.8)', opacity: 1, offset: .14 }, { transform: 'scale(.8)', offset: .6 }, { transform: 'scale(1.35,1)' }], 1030, 0, 'linear', 'both');
    if (!c.calmo) {
      for (var i = 0; i < 12; i++) { /* o que sobrou no bolso cai no chao */
        var v = pos(novo('an-voo', t), 180, 300), nota = i % 3 === 0; novo(nota ? 'an-nota' : 'an-moeda', v);
        var l = i % 2 ? 1 : -1, dx = l * sorteio(45, 150), r = nota ? sorteio(-260, 260) : 0, up = sorteio(30, 90), y = sorteio(76, 104);
        c.an(v, [{ transform: 'scale(.4)', opacity: 0, easing: SOBE }, { transform: 'translate(' + dx * .5 + 'px,' + -up + 'px) rotate(' + r * .5 + 'deg)', opacity: 1, offset: .35, easing: CAI },
          { transform: 'translate(' + dx * .85 + 'px,' + y + 'px) rotate(' + r + 'deg)', offset: .7, easing: SOBE }, { transform: 'translate(' + dx * .93 + 'px,' + (y - 16) + 'px) rotate(' + r + 'deg)', offset: .84, easing: CAI }, { transform: 'translate(' + dx + 'px,' + y + 'px) rotate(' + r + 'deg)', opacity: 1 }], 700, 330 + i * 38, 'linear', 'both');
      }
      poeira(c, t, 190, 384, 150, 1026, 14); treme(c, t, 17, 380, 1026);
      if (pl) estala(c, pl, 380, 1080);
    }
    var bate = carimba(c, t, 'FALIU!', '#e0243c', 108, 1180);
    if (!c.calmo) { onda(c, t, 180, 108, 2.2, bate, '#ff8595'); treme(c, pl || t, 9, 260, bate); }
    await c.espera(c.calmo ? 1300 : 2350);
    c.some(raiz, 260); await c.espera(265);
  }

  async function cenaVitoria(c, raiz, o) {
    var t = palco(c, raiz), nome = texto(o.nome);
    raios(c, t, 260, 100, 4000, .85);
    var pod = pos(novo('an-podio', t, '1'), 80, 392), b = pos(imagem('an-bon', t, doBoneco(o.boneco)), 78, 122, 204, 286);
    var tit = pos(novo('an-titulo an-contorno', t), 0, 34); tit.style.width = '360px'; tit.style.fontSize = '66px';
    var letras = 'VENCEU!'.split('').map(function (l) { return novo('', tit, l, 'span'); });
    var pl = nome ? placa(t, 30, 494, 300, '#7a3ff0', nome, '', 36) : null;
    await c.imagens(raiz);
    if (c.calmo) { await c.espera(2200); c.some(raiz, 200); await c.espera(200); return; }
    c.an(pod, [{ transform: 'translateY(260px)', easing: 'cubic-bezier(.2,.8,.3,1)' }, { transform: 'translateY(-12px)', offset: .7, easing: 'ease-in-out' }, { transform: 'none' }], 460, 80);
    var bate = queda(c, b, 560, 820, 330);
    c.an(pod, [{ transform: 'none' }, { transform: 'translateY(12px) scale(1.05,.86)', offset: .3, easing: SOBE }, { transform: 'translateY(-4px) scale(.98,1.04)', offset: .65 }, { transform: 'none' }], 320, bate, 'ease-out', 'none');
    poeira(c, t, 180, 396, 130, bate, 10); onda(c, t, 180, 390, 2.4, bate, OURO); treme(c, t, 15, 360, bate);
    letras.forEach(function (l, i) {
      c.an(l, [{ transform: 'translateY(-190px) scale(.7,1.3) rotate(' + (i % 2 ? 24 : -24) + 'deg)', opacity: 0, easing: CAI }, { transform: 'scale(1.25,.7)', opacity: 1, offset: .5, easing: SOBE }, { transform: 'translateY(-15px) scale(.95,1.08)', offset: .72, easing: CAI }, { transform: 'none' }], 520, bate + 90 + i * 60);
      c.an(l, [{ transform: 'none', easing: SOBE }, { transform: 'translateY(-17px) scale(1.06)', offset: .5, easing: CAI }, { transform: 'none' }], 380, 1900 + i * 70, 'linear', 'none');
      c.an(l, [{ transform: 'none', easing: SOBE }, { transform: 'translateY(-17px) scale(1.06)', offset: .5, easing: CAI }, { transform: 'none' }], 380, 2800 + i * 70, 'linear', 'none');
    });
    if (pl) estala(c, pl, 420, 1150);
    [1650, 2230, 2810].forEach(function (a) { /* comemora pulando no podio */
      c.an(b, [{ transform: 'none', easing: 'ease-out' }, { transform: 'scale(1.14,.82)', offset: .2, easing: SOBE }, { transform: 'translateY(-46px) scale(.95,1.07) rotate(' + (a === 2230 ? 5 : -5) + 'deg)', offset: .52, easing: CAI }, { transform: 'scale(1.12,.86)', offset: .82, easing: 'ease-out' }, { transform: 'none' }], 540, a, 'linear', 'none');
    });
    await c.espera(bate); if (!c.fim) tela.estoura(.5, .5, 110, 1.25);
    var onde = [[.2, .2], [.82, .15], [.5, .1], [.12, .36], [.88, .34], [.35, .14], [.7, .22]];
    for (var i = 0; i < onde.length && !c.fim; i++) {
      tela.fogo(onde[i][0], onde[i][1], CORES[i % 6]);
      if (i === 2 || i === 4) { tela.estoura(0, .8, 40, 1.3, 1); tela.estoura(1, .8, 40, 1.3, -1); }
      await c.espera(330);
    }
    await c.espera(620);
    c.some(raiz, 320); await c.espera(325);
  }

  /* ---------- dinheiro voando (pode haver varios ao mesmo tempo) ---------- */
  var voando = [];
  function centroDe(e) {
    if (e == null) return { x: innerWidth / 2, y: innerHeight / 2, banco: true };
    if (!e.getBoundingClientRect || !e.isConnected) return null;
    var r = e.getBoundingClientRect(); if (!r.width && !r.height) return null;
    return { x: limite(r.left + r.width / 2, 14, innerWidth - 14), y: limite(r.top + r.height / 2, 14, innerHeight - 14) };
  }
  function grana(o) {
    o = o || {}; var de, para;
    try { de = centroDe(o.de); para = centroDe(o.para); } catch (e) {}
    if (!de || !para || document.hidden || voando.length > 7) return Promise.resolve();
    return roda(async function (c, raiz) {
      var lugar = 0; while (voando.indexOf(lugar) >= 0) lugar++; voando.push(lugar);
      try {
        if (Math.hypot(de.x - para.x, de.y - para.y) < 24) de = { x: de.x, y: limite(de.y + 150, 20, innerHeight - 20) };
        var dx = para.x - de.x, dy = para.y - de.y, dist = Math.hypot(dx, dy), v = Math.abs(Number(o.v)) || 0;
        var nx, ny, folga; /* o arco abre para o lado em que ha espaco: cima, senao baixo; em voo vertical, para o lado mais livre */
        if (Math.abs(dy) > Math.abs(dx)) { ny = 0; nx = de.x + para.x > innerWidth ? -1 : 1; folga = nx < 0 ? Math.min(de.x, para.x) : innerWidth - Math.max(de.x, para.x); }
        else { nx = 0; ny = Math.min(de.y, para.y) > 90 ? -1 : 1; folga = ny < 0 ? Math.min(de.y, para.y) : innerHeight - Math.max(de.y, para.y); }
        var arco = Math.max(30, Math.min(limite(dist * .3 + 40, 60, 170), folga - 24));
        var n = Math.round(limite(5 + v / 120, 5, voando.length > 3 ? 6 : 12)), chega = 700;
        var val = novo('an-valor', raiz, dinheiro(v)); val.style.zIndex = 2; val.style.maxWidth = innerWidth - 40 + 'px'; val.style.overflow = 'hidden'; val.style.textOverflow = 'ellipsis';
        cabe(val, 27, 13);
        var w = val.offsetWidth, h = val.offsetHeight, desl = (lugar % 4) * (h + 4);
        var vx = limite((de.x + para.x) / 2 - nx * (w / 2 - arco * .25), w * .54 + 8, innerWidth - w * .54 - 8), vy = limite((de.y + para.y) / 2 + ny * (arco * .75 + 46) - h / 2 + (ny < 0 ? -desl : desl), 8, innerHeight - h - 12);
        val.style.left = vx - w / 2 + 'px'; val.style.top = vy + 'px';
        var ox = de.x - vx, oy = de.y - vy - h / 2, fx = para.x - vx, fy = para.y - vy - h / 2;
        if (c.calmo) { val.animate && val.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120 }); await c.espera(700); c.some(raiz, 150); await c.espera(150); return; }
        for (var i = 0; i < n; i++) {
          var a = i * (230 / n), sx = sorteio(-20, 20), sy = sorteio(-14, 14), alt = arco * sorteio(.7, 1.2), nota = i % 3 === 1;
          var X = pos(novo('an-voo', raiz), de.x + sx, de.y + sy), Y = novo('an-y', X), R = novo(nota ? 'an-nota' : 'an-moeda', Y), dur = chega - 60;
          /* x anda reto, y sobe e cai: juntos fazem o arco */
          c.an(X, [{ transform: 'none', opacity: 1, easing: 'cubic-bezier(.45,.1,.6,.95)' }, { transform: 'translate(' + (dx - sx) + 'px,' + (dy - sy) + 'px)', opacity: 1 }], dur, a, 'linear', 'both');
          c.an(Y, [{ transform: 'translate(0,0)', easing: 'cubic-bezier(.2,.6,.5,1)' }, { transform: 'translate(' + nx * alt + 'px,' + ny * alt + 'px)', offset: .5, easing: 'cubic-bezier(.5,0,.8,.4)' }, { transform: 'translate(0,0)' }], dur, a, 'linear', 'both');
          c.an(R, nota ? [{ transform: 'scale(0) rotate(0deg)', opacity: 0 }, { transform: 'scale(1.2) rotate(' + sorteio(-60, 60) + 'deg)', opacity: 1, offset: .2 }, { transform: 'scale(1) rotate(' + sorteio(-160, 160) + 'deg)', opacity: 1, offset: .9 }, { transform: 'scale(.3)', opacity: 0 }]
            : [{ transform: 'scale(0)', opacity: 0 }, { transform: 'scale(1.2)', opacity: 1, offset: .2 }, { transform: 'scale(.25,1.05)', offset: .4 }, { transform: 'scale(1)', offset: .6 }, { transform: 'scale(.25,1)', offset: .78 }, { transform: 'scale(1)', opacity: 1, offset: .92 }, { transform: 'scale(.3)', opacity: 0 }], dur, a, 'linear', 'both');
        }
        c.an(val, [{ transform: 'translate(' + ox + 'px,' + oy + 'px) scale(.2)', opacity: 0, easing: 'cubic-bezier(.15,.7,.4,1)' }, { transform: 'scale(' + (w > 200 ? 1.05 : 1.16) + ')', opacity: 1, offset: .3, easing: 'ease-in-out' }, { transform: 'scale(1)', offset: .42 }, { transform: 'scale(1)', offset: .7, easing: 'cubic-bezier(.5,-.2,.8,.5)' },
          { transform: 'translate(' + fx + 'px,' + fy + 'px) scale(.3)', opacity: 1, offset: .97 }, { transform: 'translate(' + fx + 'px,' + fy + 'px) scale(.2)', opacity: 0 }], 900, 0, 'linear', 'both');
        [620, 780].forEach(function (a, i) {
          var al = pos(novo('an-alvo', raiz), para.x, para.y); if (i) al.style.borderColor = '#fff';
          c.an(al, [{ transform: 'scale(.35)', opacity: 1 }, { transform: 'scale(1.35)', opacity: 0 }], 240, a, MOLE, 'none');
        });
        await c.espera(1020);
      } finally { voando.splice(voando.indexOf(lugar), 1); }
    }, o);
  }

  /* ---------- dados ---------- */
  var LADOS = { 1: 'rotateY(0deg)', 6: 'rotateY(180deg)', 3: 'rotateY(90deg)', 4: 'rotateY(-90deg)', 2: 'rotateX(90deg)', 5: 'rotateX(-90deg)' };
  var VIRA = { 1: [0, 0], 6: [0, 180], 3: [0, -90], 4: [0, 90], 2: [-90, 0], 5: [90, 0] };
  var P = { c: [50, 50], a: [27, 27], b: [73, 73], d: [73, 27], e: [27, 73], f: [27, 50], g: [73, 50] };
  var PINTAS = { 1: 'c', 2: 'ab', 3: 'acb', 4: 'abde', 5: 'abdec', 6: 'abdefg' };
  function dado(pai, v) {
    var d = novo('an-dado', pai), s = novo('an-sd', d), pulo = novo('an-pulo', d), cubo = novo('an-cubo', novo('an-tomba', pulo));
    for (var n = 1; n <= 6; n++) {
      novo('an-miolo', cubo).style.transform = LADOS[n] + ' translateZ(calc(var(--d)*.485))';
      var l = novo('an-lado' + (n === 1 ? ' an-um' : ''), cubo); l.style.transform = LADOS[n] + ' translateZ(calc(var(--d)*.5))';
      PINTAS[n].split('').forEach(function (k) { var i = novo('', l, null, 'i'); i.style.left = P[k][0] + '%'; i.style.top = P[k][1] + '%'; });
    }
    cubo.style.transform = 'rotateX(' + VIRA[v][0] + 'deg) rotateY(' + VIRA[v][1] + 'deg)';
    d.setAttribute('data-v', v); d.sombra = s; d.pulo = pulo; d.cubo = cubo; return d;
  }
  /* rolam por cima de el, param, mostram o valor um instante e somem; com {fica:true} o par fica ate a proxima jogada */
  function dados(o) {
    o = o || {}; var el = o.el;
    if (cartaViva) fechaCarta();
    if (!el || !el.appendChild || !el.isConnected) return Promise.resolve();
    var a = limite(Math.round(Number(o.a)) || 1, 1, 6), b = limite(Math.round(Number(o.b)) || 1, 1, 6), c, cx;
    try {
      if (el._anDados) { el._anDados.c.para(); el._anDados.cx.remove(); el._anDados = null; }
      if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
      cx = novo('an-dados', el);
      var w = el.clientWidth, h = el.clientHeight;
      cx.style.setProperty('--d', Math.round(limite(Math.min(w * .32, h * .62 || 64), 26, 92)) + 'px');
      c = new Cena(fator()); el._anDados = { c: c, cx: cx };
      var L = Math.min(innerWidth * .5, 230);
      [a, b].forEach(function (v, i) {
        var d = dado(cx, v), t = i * 70, x = VIRA[v][0], y = VIRA[v][1], s = i ? -1 : 1, D = 900, k = i ? .8 : 1;
        c.an(d.pulo, [{ transform: 'translate(' + -L + 'px,' + 70 * k + 'px) scale(.7)', opacity: 0, easing: SOBE }, { transform: 'translate(' + -L * .62 + 'px,-78px) scale(1.12)', opacity: 1, offset: .2, easing: CAI }, { transform: 'translate(' + -L * .28 + 'px,0) scale(1.08,.9)', offset: .42, easing: SOBE },
          { transform: 'translate(' + -L * .1 + 'px,' + -40 * k + 'px) scale(1)', offset: .6, easing: CAI }, { transform: 'translate(8px,0) scale(1.07,.91)', offset: .77, easing: SOBE }, { transform: 'translate(4px,-10px)', offset: .87, easing: CAI }, { transform: 'none' }], D, t);
        c.an(d.sombra, [{ transform: 'translateX(' + -L + 'px) scale(.4)', opacity: 0 }, { transform: 'translateX(' + -L * .62 + 'px) scale(.5)', opacity: .4, offset: .2, easing: 'ease-in' }, { transform: 'translateX(' + -L * .28 + 'px)', opacity: 1, offset: .42, easing: 'ease-out' }, { transform: 'translateX(' + -L * .1 + 'px) scale(.7)', opacity: .6, offset: .6, easing: 'ease-in' }, { transform: 'translateX(8px)', opacity: 1, offset: .77 }, { transform: 'none', opacity: 1 }], D, t);
        c.an(d.cubo, [{ transform: 'rotateX(' + (x - 810 * s) + 'deg) rotateY(' + (y - 990) + 'deg)', easing: 'linear' }, { transform: 'rotateX(' + (x - 250 * s) + 'deg) rotateY(' + (y - 330) + 'deg)', offset: .5, easing: 'cubic-bezier(.3,.5,.5,1)' },
          { transform: 'rotateX(' + (x + 9) + 'deg) rotateY(' + (y + 13) + 'deg)', offset: .86, easing: 'ease-in-out' }, { transform: 'rotateX(' + x + 'deg) rotateY(' + y + 'deg)' }], D, t);
      });
    } catch (e) { if (c) vivos.delete(c); if (cx) cx.remove(); el._anDados = null; return Promise.resolve(); }
    comDados.add(el);
    return c.espera(c.calmo ? 800 : o.fica ? 990 : 1270).then(function () {
      if (o.fica || c.fim) return;
      if (!c.calmo) [].forEach.call(cx.children, function (d, i) { c.an(d, [{ transform: 'none', opacity: 1 }, { transform: 'scale(1.1)', opacity: 1, offset: .35, easing: 'ease-in' }, { transform: 'scale(.3)', opacity: 0 }], 170, i * 30, 'ease-out', 'both'); });
      return c.espera(c.calmo ? 0 : 205);
    }).then(function () {
      vivos.delete(c); if (o.fica) return;
      cx.remove(); if (el._anDados && el._anDados.cx === cx) { el._anDados = null; comDados.delete(el); }
    });
  }
  var comDados = new Set();

  /* ---------- canvas unico: confete e fogos ---------- */
  var tela = (function () {
    var cv = null, g = null, ps = [], raf = 0, antes = 0, W = 0, H = 0, vigia = 0, MAX = 380;
    function mede() {
      W = innerWidth; H = innerHeight; var r = Math.min(2, window.devicePixelRatio || 1);
      cv.width = Math.round(W * r); cv.height = Math.round(H * r); g.setTransform(r, 0, 0, r, 0, 0);
    }
    function liga() {
      if (!cv) { cv = novo('an-canvas', pegaCamada(), null, 'canvas'); g = cv.getContext('2d'); if (!g) { zera(); return; } mede(); addEventListener('resize', mede); }
      if (!raf) { antes = 0; raf = requestAnimationFrame(passo); }
      clearTimeout(vigia); vigia = setTimeout(zera, 5000); /* se o rAF for congelado, limpa assim mesmo */
    }
    function zera() {
      ps = []; cancelAnimationFrame(raf); raf = 0; clearTimeout(vigia);
      if (cv) { removeEventListener('resize', mede); cv.width = cv.height = 0; cv.remove(); cv = g = null; }
    }
    function passo(agora) {
      raf = 0; var dt = antes ? Math.min(.04, (agora - antes) / 1000) : .016; antes = agora;
      g.clearRect(0, 0, W, H);
      var vivas = [];
      for (var i = 0; i < ps.length; i++) {
        var p = ps[i]; p.t += dt;
        if (p.t < 0) { vivas.push(p); continue; }
        if (p.t >= p.vida || p.y > H + 30) { if (p.fim) p.fim(p, vivas); continue; }
        var a = Math.pow(p.freio, dt * 60); p.vx *= a; p.vy = p.vy * a + p.peso * dt; p.x += p.vx * dt; p.y += p.vy * dt;
        g.globalAlpha = Math.min(1, (p.vida - p.t) / (p.vida * .3)); g.fillStyle = g.strokeStyle = p.cor;
        if (p.tipo === 'f') { g.lineWidth = p.tam; g.lineCap = 'round'; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * .065, p.y - p.vy * .065); g.stroke(); }
        else {
          p.r += p.vr * dt; p.x += Math.sin(p.t * p.bal + p.r) * 34 * dt;
          var c = Math.cos(p.r), s = Math.sin(p.r), v = Math.cos(p.t * p.vira); g.save(); g.transform(c, s, -s * v, c * v, p.x, p.y);
          if (p.tipo === 'o') { g.beginPath(); g.arc(0, 0, p.tam * .55, 0, 6.3); g.fill(); }
          else { g.fillRect(-p.tam / 2, -p.tam * .32, p.tam, p.tam * .64); if (v < 0) { g.fillStyle = 'rgba(29,24,51,.22)'; g.fillRect(-p.tam / 2, -p.tam * .32, p.tam, p.tam * .64); } }
          g.restore();
        }
        vivas.push(p);
      }
      g.globalAlpha = 1; ps = vivas;
      if (ps.length) raf = requestAnimationFrame(passo); else zera();
    }
    function pode() { return !document.hidden && !calmo(); }
    function estoura(fx, fy, n, forca, lado) {
      if (!pode()) return; liga(); if (!cv) return;
      for (var i = 0; i < n && ps.length < MAX; i++) {
        var a = lado ? -Math.PI / 2 + lado * sorteio(.15, .75) : sorteio(0, Math.PI * 2), v = sorteio(170, 780) * forca;
        ps.push({ tipo: i % 4 === 3 ? 'o' : 'r', x: fx * W, y: fy * H, vx: Math.cos(a) * v * .8, vy: Math.sin(a) * v - (lado ? 60 : 250), peso: 620, freio: .955, cor: CORES[i % CORES.length], tam: sorteio(8, 14), r: sorteio(0, 6), vr: sorteio(-7, 7), vira: sorteio(6, 14), bal: sorteio(2, 5), t: 0, vida: sorteio(1.1, 1.75) });
      }
    }
    function fogo(fx, fy, cr) {
      if (!pode()) return; liga(); if (!cv) return;
      var x = fx * W, y = fy * H, y0 = Math.min(H, y + 260);
      ps.push({ tipo: 'f', x: x, y: y0, vx: 0, vy: -(y0 - y) / .32, peso: 0, freio: 1, cor: '#fff3b0', tam: 4, t: 0, vida: .32, fim: function (q, l) {
        for (var i = 0; i < 44 && l.length < MAX; i++) {
          var a = i / 44 * Math.PI * 2 * (i % 2 ? 1 : 1.02), v = i % 3 ? sorteio(380, 440) : sorteio(170, 240);
          l.push({ tipo: 'f', x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, peso: 130, freio: .95, cor: i % 3 ? cr : '#ffffff', tam: sorteio(3, 5), t: 0, vida: sorteio(.75, 1.1) });
        }
      } });
    }
    return { estoura: estoura, fogo: fogo, zera: zera };
  })();

  function confete(o) {
    var f = limite(Number(o && o.forca) || 1, .2, 3);
    if (document.hidden) return Promise.resolve();
    var c = new Cena(1);
    try { tela.estoura(.5, .42, Math.round(80 * f), .75 + f * .3); if (f >= 1) { tela.estoura(0, .85, 30 * f, 1.25, 1); tela.estoura(1, .85, 30 * f, 1.25, -1); } } catch (e) {}
    return c.espera(c.calmo ? 0 : 1800).then(function () { vivos.delete(c); });
  }

  /* ---------- publico ---------- */
  function limpa() {
    geracao++; vivos.forEach(function (c) { c.para(); }); tela.zera(); cartaViva = null;
    comDados.forEach(function (el) { if (el._anDados) { el._anDados.cx.remove(); el._anDados = null; } }); comDados.clear();
    if (camada) camada.textContent = '';
  }
  var guarda = [];
  function prepara(lista) {
    [].concat(lista || []).forEach(function (s) { var i = new Image(); i.src = typeof s === 'number' ? doBoneco(s) : endereco(s); guarda.push(i); if (guarda.length > 90) guarda.shift(); });
  }
  var Anim = window.Anim = {
    rapido: false, pasta: 'img/',
    dados: dados, compra: enfileira(cenaCompra, true), constroi: enfileira(cenaConstroi), demole: enfileira(cenaDemole), hipoteca: enfileira(cenaHipoteca),
    grana: grana, carta: enfileira(cenaCarta, true), faixa: enfileira(cenaFaixa, true), falencia: enfileira(cenaFalencia, true), vitoria: enfileira(cenaVitoria, true),
    confete: confete, fechaCarta: fechaCarta, limpa: limpa, prepara: prepara
  };
})();
