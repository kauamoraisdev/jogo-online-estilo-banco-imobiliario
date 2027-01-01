/* Quem Foi? - animacoes. window.Anim (ver docs/CONTRATO.md).
   Regras da casa: so se anima transform e opacity; o CSS guarda a pose final; o tempo de cada cena e contado por relogio (nunca por animation.finished), por isso nenhuma Promise fica presa.
   Alem do contrato:
   - Anim.aoSom = (nome, volume) => {}   chamado no instante certo de cada som. As pisadas vao para aoPasso(tipo): madeira, tapete ou pedra.
   - Anim.prepara() guarda as imagens antes da partida; termina sempre (no maximo 12 s). Anim.limpa() tira toda cena da tela.
   - Anim.cartaEl(carta) devolve a carta pronta (moldura e nome); a largura vem do font-size: 1em = a largura toda.
   - o aceita 0..7 ou a carta 8..15; s aceita 0..10 ou a carta 16..26.
   - letra: variaveis CSS --qa-titulo e --qa-texto (ver o comeco do anim.css). */
(function () {
  'use strict';
  const CORES = ['#2f6fde', '#2aa35a', '#ee7d1c', '#8a4bd6', '#17b5b8', '#d7322f', '#f2c21b', '#f0609e'];
  const PESSOAS = ['Dona Celeste', 'Doutor Ramiro', 'Chef Genaro', 'Madame Ivone', 'Capitão Nestor', 'Tina Faísca', 'Seu Osório', 'Lola Luar'];
  const OBJETOS = ['Atiçador de lareira', 'Estatueta de bronze', 'Frigideira de ferro', 'Taco de sinuca', 'Tesoura de jardim', 'Vidro de veneno', 'Pistola antiga', 'Abridor de cartas'];
  const SALAS = ['Cozinha', 'Sala de Jantar', 'Adega', 'Estufa', 'Biblioteca', 'Escritório', 'Sala de Música', 'Salão de Jogos', 'Sala de Estar', 'Suíte', 'Garagem'];
  const COMO = ['o', 'a', 'a', 'o', 'a', 'o', 'a', 'o'], ONDE = ['na', 'na', 'na', 'na', 'na', 'no', 'na', 'no', 'na', 'na', 'na'];
  const PISO = ['pedra', 'tapete', 'pedra', 'pedra', 'tapete', 'tapete', 'madeira', 'tapete', 'tapete', 'tapete', 'pedra'];   // mapa.js pode trazer salas[k].piso

  /* ---------- miudezas ---------- */
  const limite = (v, a, b) => v < a ? a : v > b ? b : v, mistura = (a, b, t) => a + (b - a) * t, sorteio = (a, b) => a + Math.random() * (b - a);
  const suave = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, solta = t => 1 - Math.pow(1 - t, 3);
  const veloz = () => limite(+Anim.vel || 1, 0.1, 3);   // Anim.vel: 1 normal, 0.55 rapido
  const agora = () => performance.now();
  const calmo = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  const novo = (cls, pai, txt, tag) => { const e = document.createElement(tag || 'div'); e.className = cls || ''; if (txt != null) e.textContent = txt; if (pai) pai.appendChild(e); return e; };
  const obj = o => o == null ? null : o >= 8 ? o - 8 : +o, sal = s => s == null ? null : s >= 16 ? s - 16 : +s;
  const nomeDe = k => { try { if (window.Regras && Regras.nome) return Regras.nome(k); } catch (e) {} return k < 8 ? PESSOAS[k] : k < 16 ? OBJETOS[k - 8] : SALAS[k - 16]; };
  const som = (nome, v) => { if (Anim.rapido || document.hidden) return; try { Anim.aoSom && Anim.aoSom(nome, v == null ? 1 : v); } catch (e) { console.warn('Anim som', e); } };
  const arte = k => Anim.pasta + (k < 8 ? 'pessoas/p' + k : k < 16 ? 'objetos/o' + (k - 8) : 'salas/s' + (k - 16)) + '.webp';
  const fotos = new Map();
  /* imagem guardada: {img, ok, falhou}, avisa quem pediu quando chega */
  const foto = (src, aviso) => {
    let f = fotos.get(src);
    if (!f) { f = { img: new Image(), ok: false, falhou: false, quem: [] }; fotos.set(src, f); const fim = ok => () => { f.ok = ok; f.falhou = !ok; f.quem.splice(0).forEach(g => { try { g(f); } catch (e) {} }); }; f.img.onload = fim(true); f.img.onerror = fim(false); f.img.decoding = 'async'; f.img.src = src; }
    if (aviso) { if (f.ok || f.falhou) aviso(f); else f.quem.push(aviso); }
    return f;
  };

  /* =====================================================================
     PALCO: tabuleiro, pecas, camera
     ===================================================================== */
  const palcos = new Set(); let coberto = 0;
  const PW = 160, PH = 200, PX = 80, PY = 180;   // quadro da folha de passos e onde ficam os pes
  function palco(el, op) {
    op = op || {}; if (el.__palco) el.__palco.fecha();
    const M = window.Mapa, I = M.img, DX = I.dx, DY = I.dy, C = M.C, L = M.L, letra = (c, l) => (M.grade[l] || '')[c] || '#';
    const X = c => I.x0 + c * DX, Y = l => I.y0 + l * DY, salaEm = (c, l) => { const k = letra(c, l).charCodeAt(0) - 97; return k >= 0 && k < M.salas.length ? k : null; };
    const ALT = DX * 2.3, LAR = ALT * PW / PH;   // tamanho da peca no tabuleiro
    if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
    const raiz = novo('qa-palco', el), mundo = novo('qa-mundo', raiz), tab = novo('qa-tab', mundo, null, 'img');
    tab.alt = ''; tab.draggable = false; mundo.style.fontSize = DX / 10 + 'px'; mundo.style.width = tab.style.width = I.w + 'px'; mundo.style.height = tab.style.height = I.h + 'px';
    ['cima', 'baixo', 'esq', 'dir'].forEach(l => { const e = novo('qa-borda qa-' + l, mundo), v = l === 'cima' || l === 'baixo'; e.style[v ? 'width' : 'height'] = (v ? I.w : I.h) + 'px'; e.style[v ? 'height' : 'width'] = (v ? I.y0 - DY / 2 : I.x0 - DX / 2) * 0.8 + 'px'; });
    const fogo = novo('qa-camada', mundo), realcos = novo('qa-camada', mundo), nomes = novo('qa-camada', mundo), pecas = novo('qa-camada', mundo);
    const chuva = novo('qa-chuva', raiz, null, 'canvas'), raio = novo('qa-raio', raiz); [chuva, raio].forEach(e => e.setAttribute('aria-hidden', 'true'));
    let morto = false, W = 1, H = 1, sMin = 1, sMax = 3, borda = { cima: 0, baixo: 0, esq: 0, dir: 0 };
    tab.onerror = () => { tab.onerror = null; try { tab.src = plantaReserva(M); } catch (e) {} }; tab.src = Anim.pasta + 'tabuleiro.webp';

    /* retangulo de cada comodo, pela grade */
    const rets = M.salas.map((s, k) => { let a = 99, b = 99, c = -1, d = -1; for (let l = 0; l < L; l++) for (let x = 0; x < C; x++) if (salaEm(x, l) === k) { a = Math.min(a, x); c = Math.max(c, x); b = Math.min(b, l); d = Math.max(d, l); } return c < 0 ? s.foco.slice() : [a, b, c, d]; });
    let casa = [99, 99, -1, -1]; for (let l = 0; l < L; l++) for (let c = 0; c < C; c++) if (letra(c, l) !== '#') casa = [Math.min(casa[0], c), Math.min(casa[1], l), Math.max(casa[2], c), Math.max(casa[3], l)];
    if (M.casa) casa = M.casa;

    /* ---------- relogio do palco ---------- */
    const ativos = new Set(); let quadro = 0, antes = 0, cochilo = 0, ultimo = 0, sujo = true;
    const parado = () => morto || Anim.rapido || document.hidden || !raiz.isConnected || W < 2;
    const acorda = () => { if (!quadro && !morto && !document.hidden) { clearTimeout(cochilo); cochilo = 0; quadro = requestAnimationFrame(bate); } };
    /* move: chama fn(0..1) durante dur ms. Termina sempre: por quadro, por cao de guarda, por aba escondida ou por cancelamento */
    const move = (dur, fn, dono) => {
      dur *= veloz();
      if (parado() || dur <= 0) { fn(1); sujo = true; acorda(); return Promise.resolve(); }
      return new Promise(ok => {
        const m = { t0: 0, dur, fn, dono, u: 0 }; m.fim = () => { if (!ativos.delete(m)) return; clearTimeout(m.cao); try { fn(1); } catch (e) { console.warn('Anim', e); } sujo = true; ok(); };
        const vigia = () => { if (!ativos.has(m)) return; if (!parado() && agora() - ultimo < 500 && m.u < 1) m.cao = setTimeout(vigia, 400); else m.fim(); };
        m.cao = setTimeout(vigia, dur + 700); ativos.add(m); acorda();
      });
    };
    const termina = dono => { [...ativos].forEach(m => { if (!dono || m.dono === dono) m.fim(); }); };
    const bate = t => {
      quadro = 0; if (morto) return; if (!raiz.isConnected) { termina(); return; }
      const dt = antes ? Math.min(60, t - antes) : 16; antes = t; ultimo = agora();
      [...ativos].forEach(m => { if (!ativos.has(m)) return; if (!m.t0) m.t0 = t - 1; m.u = Math.min(1, (t - m.t0) / m.dur); if (m.u >= 1) m.fim(); else { try { m.fn(m.u); } catch (e) { console.warn('Anim', e); m.fim(); } } });
      /* cena de tela cheia por cima: o palco descansa */
      if (coberto > 0 && !ativos.size) { antes = 0; cochilo = setTimeout(acorda, 160); return; }
      segueCam(dt); inercia(dt); respira(t); const molha = chove(t); pinta();
      if (ativos.size || segue || voo || sujo || molha) acorda(); else { antes = 0; cochilo = setTimeout(acorda, 110); }
    };

    /* ---------- camera ---------- */
    const cam = { x: I.w / 2, y: I.h / 2, s: 1 }; let segue = null, voo = null, modo = 'inteiro', mexeu = 0, volta = 0;
    const meioX = () => borda.esq + (W - borda.esq - borda.dir) / 2, meioY = () => borda.cima + (H - borda.cima - borda.baixo) / 2, larg = () => Math.max(40, W - borda.esq - borda.dir), alto = () => Math.max(40, H - borda.cima - borda.baixo);
    const prende = (v, folga) => {
      v.s = limite(v.s, sMin * (folga ? 0.85 : 1), sMax * (folga ? 1.15 : 1)); const w = larg() / v.s, h = alto() / v.s, f = folga || 0;
      const eixo = (c, t, q) => q >= t ? t / 2 + limite(c - t / 2, -f, f) : limite(c, q / 2 - f, t - q / 2 + f); v.x = eixo(v.x, I.w, w); v.y = eixo(v.y, I.h, h); return v;
    };
    const mede = () => {
      const w = raiz.clientWidth, h = raiz.clientHeight; if (w < 2 || h < 2) { W = w; H = h; return; } const era = modo === 'inteiro' || W < 2, rel = cam.s / sMin; W = w; H = h;
      sMin = Math.min(larg() / I.w, alto() / I.h); sMax = Math.max(sMin * 2.6, Math.min(1.6, 62 / DX)); if (era) { cam.x = I.w / 2; cam.y = I.h / 2; cam.s = sMin; } else cam.s = rel * sMin; prende(cam); ajustaChuva(); sujo = true; escolheNomes(); acorda();
    };
    /* interrompe a camera onde ela esta, sem pular para o fim do movimento */
    const freia = () => { const a = { ...cam }; termina(cam); Object.assign(cam, a); voo = null; sujo = true; };
    const camera = (alvo, dur) => {
      freia(); const a = { ...cam }, b = prende({ ...alvo }); if (calmo()) dur = 0;
      const perto = Math.hypot((a.x - b.x) * b.s, (a.y - b.y) * b.s) < 2 && Math.abs(a.s / b.s - 1) < 0.01; if (perto) { Object.assign(cam, b); sujo = true; escolheNomes(); acorda(); return Promise.resolve(); }
      const k = Math.log(b.s / a.s);
      return move(dur, t => { const u = suave(t), s = a.s * Math.exp(k * u), v = Math.abs(k) < 0.02 ? u : (1 / s - 1 / a.s) / (1 / b.s - 1 / a.s); cam.s = s; cam.x = mistura(a.x, b.x, v); cam.y = mistura(a.y, b.y, v); if (t >= 1) Object.assign(cam, b); sujo = true; }, cam).then(escolheNomes);
    };
    const segueCam = dt => { if (!segue) return; const p = segue.p, q = prende({ x: X(p.x), y: Y(p.y) - DY * 0.5, s: segue.s }), f = 1 - Math.exp(-dt / 260), g = 1 - Math.exp(-dt / 420); cam.x = mistura(cam.x, q.x, f); cam.y = mistura(cam.y, q.y, f); cam.s = cam.s * Math.pow(q.s / cam.s, g); prende(cam); sujo = true; };
    const inercia = dt => { if (!voo) return; voo.t += dt; const f = Math.exp(-dt / 230); cam.x -= voo.x * dt / cam.s; cam.y -= voo.y * dt / cam.s; voo.x *= f; voo.y *= f; const q = prende({ ...cam }); cam.x = q.x; cam.y = q.y; sujo = true; if (Math.hypot(voo.x, voo.y) < 0.02) { voo = null; escolheNomes(); } };
    const paraTela = (x, y) => [(x - cam.x) * cam.s + meioX(), (y - cam.y) * cam.s + meioY()], paraMundo = (x, y) => [(x - meioX()) / cam.s + cam.x, (y - meioY()) / cam.s + cam.y];

    /* ---------- pecas ---------- */
    const gente = new Map(), coisas = new Map(); let vez = null, eu = null;
    const vagaDe = (s, v) => { const q = M.salas[s].vagas; return q[(v || 0) % q.length]; }, coisaDe = (s, v) => { const q = M.salas[s].coisas; return q[(v || 0) % q.length]; };
    const criaPeca = b => {
      const e = novo('qa-peca', pecas), p = { b, e, x: 0, y: 0, h: 0, s: null, v: 0, lin: 3, qd: 0, esp: false, anda: false, geste: 0, prox: 0, ritmo: sorteio(300, 430), chave: '', z: null, op: 1, sobe: 0, am: 1 };
      e.style.setProperty('--cor', CORES[b]); p.sombra = novo('qa-sombra', e); p.anel = novo('qa-anel', e); p.corpo = novo('qa-corpo', e); p.tela = novo('', p.corpo, null, 'canvas'); p.tela.width = PW; p.tela.height = PH; p.eu = novo('qa-eu', e); novo('', p.eu);
      const u = DX; Object.assign(p.sombra.style, { width: u * 1.05 + 'px', height: u * 0.56 + 'px', left: -u * 0.47 + 'px', top: -u * 0.26 + 'px' }); Object.assign(p.anel.style, { width: u * 1.16 + 'px', height: u * 1.0 + 'px', left: -u * 0.58 + 'px', top: -u * 0.5 + 'px' });
      Object.assign(p.corpo.style, { width: LAR + 'px', height: ALT + 'px', left: -LAR * PX / PW + 'px', top: -ALT * PY / PH + 'px' }); p.eu.style.top = -ALT * 0.8 + 'px';
      p.ctx = p.tela.getContext('2d'); p.folha = foto(Anim.pasta + 'passos/p' + b + '.webp', () => { p.chave = ''; sujo = true; acorda(); }); p.qd = Math.floor(Math.random() * 4); gente.set(b, p); return p;
    };
    const peca = b => gente.get(b) || criaPeca(b);
    const criaCoisa = o => {
      const e = novo('qa-coisa', pecas), p = { o, e, x: 0, y: 0, h: 0, s: null, v: 0, op: 1, am: 1, z: null }, t = DX * 1.25; p.sombra = novo('qa-sombra', e); p.corpo = novo('qa-corpo', e); const i = novo('', p.corpo, null, 'img'); i.alt = ''; i.draggable = false; i.onerror = () => { i.style.visibility = 'hidden'; }; i.src = Anim.pasta + 'objetos/o' + o + '-p.webp';
      Object.assign(p.sombra.style, { width: t * 0.72 + 'px', height: t * 0.34 + 'px', left: -t * 0.34 + 'px', top: -t * 0.1 + 'px' }); Object.assign(p.corpo.style, { width: t + 'px', height: t + 'px', left: -t / 2 + 'px', top: -t * 0.72 + 'px' }); coisas.set(o, p); return p;
    };
    const coisa = o => coisas.get(o) || criaCoisa(o);
    const desenha = p => {
      const lin = p.lin, qd = p.qd, k = lin + '.' + qd + '.' + p.esp + '.' + p.folha.ok; if (k === p.chave) return; p.chave = k; const x = p.ctx; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, PW, PH); if (p.esp) x.setTransform(-1, 0, 0, 1, PW, 0);
      if (p.folha.ok) { try { x.drawImage(p.folha.img, qd * PW, lin * PH, PW, PH, 0, 0, PW, PH); return; } catch (e) {} } peao(x, CORES[p.b], qd, lin);
    };
    /* gente parada respira, cada um no seu ritmo; de vez em quando alguem pensa */
    const respira = t => gente.forEach(p => {
      if (p.anda) return; if (p.geste && t > p.geste) { p.geste = 0; p.lin = 3; p.qd = 0; p.prox = 0; } if (t < p.prox) return; p.prox = t + p.ritmo * sorteio(0.9, 1.15); p.lin = 3;
      if (p.geste) p.qd = p.gq + ((p.qd + 1) & 1); else { p.qd = p.qd > 3 ? 0 : (p.qd + 1) & 3; if (p.qd === 0 && Math.random() < 0.035) { p.geste = t + 1900; p.gq = 4; p.qd = 4; } } sujo = true;
    });
    const encosta = p => { p.e.style.zIndex = p.z = Math.round(p.y * 10) + 20; };
    let sPintado = -1, mundoT = ''; const leva1 = (p, t) => { if (t !== p.tr) p.e.style.transform = p.tr = t; };
    const pinta = () => {
      if (!sujo) return; sujo = false; const s = cam.s, mudou = Math.abs(s - sPintado) > 1e-5; const mt = 'translate3d(' + (meioX() - cam.x * s).toFixed(2) + 'px,' + (meioY() - cam.y * s).toFixed(2) + 'px,0) scale(' + s.toFixed(5) + ')'; if (mt !== mundoT) mundo.style.transform = mundoT = mt;
      const g = tamanho(s); gente.forEach(p => {
        desenha(p); leva1(p, 'translate3d(' + X(p.x).toFixed(1) + 'px,' + Y(p.y).toFixed(1) + 'px,0) scale(' + g.toFixed(3) + ')'); const z = Math.round(p.y * 10) + 20; if (z !== p.z) encosta(p);
        const co = 'translate3d(0,' + (-p.h * DX).toFixed(1) + 'px,0)' + (p.am === 1 ? '' : ' scale(' + (2 - p.am).toFixed(3) + ',' + p.am.toFixed(3) + ')'); if (co !== p.co) p.corpo.style.transform = p.co = co;
        const so = (1 - Math.min(0.5, p.h * 0.28)).toFixed(3); if (so !== p.so) { p.so = so; p.sombra.style.transform = 'scale(' + so + ')'; } const oc = p.op.toFixed(3); if (oc !== p.oc) p.e.style.opacity = p.oc = oc;
        const af = p.sobe ? 'translate3d(0,' + (p.sobe * 100).toFixed(1) + '%,0)' : ''; if (af !== p.af) p.tela.style.transform = p.af = af;
        if (mudou && p.b === eu) p.eu.style.transform = 'scale(' + (limite(s, 0.34, 0.8) / (s * g)).toFixed(3) + ')';
      });
      coisas.forEach(p => { leva1(p, 'translate3d(' + X(p.x).toFixed(1) + 'px,' + Y(p.y).toFixed(1) + 'px,0) scale(' + g.toFixed(3) + ')'); const z = Math.round(p.y * 10) + 15; if (z !== p.z) p.e.style.zIndex = p.z = z; const co = 'translate3d(0,' + (-p.h * DX).toFixed(1) + 'px,0) rotate(' + (p.gira || 0).toFixed(1) + 'deg)'; if (co !== p.co) p.corpo.style.transform = p.co = co; const so = (1 - Math.min(0.6, p.h * 0.28)).toFixed(3); if (so !== p.so) { p.so = so; p.sombra.style.transform = 'scale(' + so + ')'; } });
      if (mudou) { sPintado = s; poeNomes(); }
    };
    /* de longe a peca cresce um pouco para se ver quem e */
    const tamanho = s => limite(Math.pow(30 / (DX * s), 0.42), 1, 1.28);

    /* ---------- nomes dos comodos: no chao, embaixo das pessoas, na posicao mais livre ---------- */
    const FN = 20, rotulos = M.salas.map((s, k) => { const e = novo('qa-nome', nomes), t = novo('', e, null, 'span'); const p = s.nome.split(' '); let corte = p.length; if (p.length > 1) { corte = p.length - 1; if (p.length === 3) corte = p[1].length < 4 ? 2 : 1; } return { k, e, t, um: s.nome, dois: p.length > 1 ? p.slice(0, corte).join(' ') + '\n' + p.slice(corte).join(' ') : s.nome, pos: 0, txt: null, w1: 0, w2: 0 }; });
    const medeNomes = () => rotulos.forEach(r => { r.t.textContent = r.um; r.w1 = r.t.offsetWidth; r.t.textContent = r.dois; r.w2 = r.t.offsetWidth; r.txt = r.dois; });
    /* onde o nome pode ficar: o lugar que a planta sugere, no alto, embaixo ou no meio */
    const lugares = (k, h) => { const q = rets[k], m = (q[0] + q[2]) / 2, o = M.salas[k].rotulo; return [o ? [o[0], Math.max(o[1], q[1] - 0.42 + h / 2)] : [m, q[1] - 0.42 + h / 2], [m, q[1] - 0.42 + h / 2], [m, q[3] + 0.42 - h / 2], [m, (q[1] + q[3]) / 2]]; };
    const letraNome = s => limite(11.2 * Math.pow(s / sMin, 0.55), 11.2, W > 600 ? 22 : 18) * (W > 600 ? 1.18 : 1);
    const poeNomes = () => { const s = cam.s; if (!rotulos[0].w1 || rotulos[0].w1 < 4) medeNomes(); const f = letraNome(s); rotulos.forEach(r => {
      const q = rets[r.k], w = (q[2] - q[0] + 1) * DX * s, cabe = r.w1 * f / FN <= w - 4, txt = cabe ? r.um : r.dois; if (txt !== r.txt) { r.t.textContent = r.txt = txt; } const linhas = txt.includes('\n') ? 2 : 1, h = f * 1.12 * linhas / s / DY;
      const [x, y] = lugares(r.k, h)[r.pos]; r.e.style.transform = 'translate3d(' + X(x).toFixed(1) + 'px,' + Y(y).toFixed(1) + 'px,0) scale(' + (f / FN / s).toFixed(4) + ')'; }); };
    function escolheNomes() {
      if (morto || W < 2) return; const s = cam.s, f = letraNome(s), g = tamanho(s), cx = []; gente.forEach(p => { const w = LAR * g * 0.5 / DX, h = ALT * g * 0.74 / DY; cx.push([p.x - w / 2, p.y - h, p.x + w / 2, p.y + 0.12, 3]); }); coisas.forEach(p => { const w = 1.1 * g; cx.push([p.x - w / 2, p.y - w * 0.7, p.x + w / 2, p.y + 0.3, 1]); });
      if (!rotulos[0].w1 || rotulos[0].w1 < 4) medeNomes();
      rotulos.forEach(r => { const q = rets[r.k], w = Math.min(q[2] - q[0] + 1, r.w1 * f / FN / s / DX), cabe = r.w1 * f / FN <= (q[2] - q[0] + 1) * DX * s - 4, h = f * 1.12 * (cabe || r.um === r.dois ? 1 : 2) / s / DY, ls = lugares(r.k, h); let melhor = 0, nota = 1e9;
        ls.forEach(([m, y], i) => { let n = [0, 0.12, 0.14, 0.5][i] + (i === r.pos ? -0.05 : 0); cx.forEach(b => { const a = Math.min(m + w / 2, b[2]) - Math.max(m - w / 2, b[0]), d = Math.min(y + h / 2, b[3]) - Math.max(y - h / 2, b[1]); if (a > 0 && d > 0) n += a * d * b[4]; }); if (n < nota) { nota = n; melhor = i; } }); { const [m, y] = ls[melhor]; cx.push([m - w / 2, y - h / 2 - 0.25, m + w / 2, y + h / 2 + 0.25, 1.5]); }
        if (melhor !== r.pos) { r.pos = melhor; if (!calmo() && !Anim.rapido && r.t.animate) r.t.animate([{ opacity: 0 }, { opacity: 1 }], 320); } });
      poeNomes();
    }

    /* ---------- casas possiveis ---------- */
    let real = null;
    const realca = r => {
      const velho = realcos.firstChild; if (velho) { while (realcos.children.length > 1) realcos.lastChild.remove(); velho.style.animation = 'none'; if (!parado() && !calmo() && velho.animate) { velho.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: 'forwards' }); setTimeout(() => velho.remove(), 190); } else velho.remove(); }
      rotulos.forEach(q => q.e.classList.remove('qa-aceso')); real = null; if (!r || (!(r.casas || []).length && !(r.salas || []).length)) return Promise.resolve();
      const casas = (r.casas || []).map(q => Array.isArray(q) ? q : [q.c, q.l]), salas = (r.salas || []).map(sal), cj = novo('qa-realce', realcos), k = (c, l) => c + ',' + l; real = { casas, tem: new Set(casas.map(q => k(q[0], q[1]))), salas: new Set(salas) };
      /* distancia em passos a partir da peca da vez, para a onda sair dela */
      const p = gente.get(vez) || gente.get(eu), d = new Map(), fila = []; if (p) { if (p.s != null) M.salas[p.s].portas.forEach(o => { if (real.tem.has(k(o.c, o.l))) { d.set(k(o.c, o.l), 1); fila.push([o.c, o.l]); } }); else { d.set(k(Math.round(p.x), Math.round(p.y)), 0); fila.push([Math.round(p.x), Math.round(p.y)]); } }
      for (let i = 0; i < fila.length; i++) { const [c, l] = fila[i], n = d.get(k(c, l)) + 1; [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([a, b]) => { const q = k(c + a, l + b); if (real.tem.has(q) && !d.has(q)) { d.set(q, n); fila.push([c + a, l + b]); } }); }
      let longe = 1; casas.forEach(([c, l]) => { const n = d.get(k(c, l)) || (p ? Math.round(Math.abs(c - p.x) + Math.abs(l - p.y)) : 1); longe = Math.max(longe, n); const e = novo('qa-casa', cj), i = novo('', e); Object.assign(e.style, { width: DX + 'px', height: DY + 'px', left: X(c) - DX / 2 + 'px', top: Y(l) - DY / 2 + 'px' }); e.style.animationDelay = n * 45 + 'ms'; i.style.animationDelay = n * 95 + 'ms'; });
      salas.forEach((s, j) => { const q = rets[s]; if (!q) return; const e = aceso(s); e.style.left = X(q[0] - 1) - DX / 2 + 'px'; e.style.top = Y(q[1] - 1) - DY / 2 + 'px'; e.style.width = (q[2] - q[0] + 3) * DX + 'px'; e.style.height = (q[3] - q[1] + 3) * DY + 'px'; e.style.animationDelay = Math.min(longe, 8) * 45 + j * 60 + 'ms'; cj.appendChild(e); rotulos[s].e.classList.add('qa-aceso'); });
      return Promise.resolve();
    };
    /* desenho parado do comodo aceso: chao banhado de luz e um fio dourado no contorno */
    const luzes = {};
    const aceso = s => {
      const q = rets[s], U = 26, V = U * DY / DX, w = q[2] - q[0] + 3, h = q[3] - q[1] + 3, t = document.createElement('canvas'); t.width = Math.round(w * U); t.height = Math.round(h * V); t.className = 'qa-sala'; if (luzes[s]) { t.getContext('2d').drawImage(luzes[s], 0, 0); return t; } const x = t.getContext('2d'), dentro = (c, l) => salaEm(c, l) === s;
      const chao = new Path2D(), fio = new Path2D(); for (let l = q[1]; l <= q[3]; l++) for (let c = q[0]; c <= q[2]; c++) if (dentro(c, l)) { const a = (c - q[0] + 1) * U, b = (l - q[1] + 1) * V; chao.rect(a - 0.5, b - 0.5, U + 1, V + 1); if (!dentro(c - 1, l)) { fio.moveTo(a, b); fio.lineTo(a, b + V); } if (!dentro(c + 1, l)) { fio.moveTo(a + U, b); fio.lineTo(a + U, b + V); } if (!dentro(c, l - 1)) { fio.moveTo(a, b); fio.lineTo(a + U, b); } if (!dentro(c, l + 1)) { fio.moveTo(a, b + V); fio.lineTo(a + U, b + V); } }
      const g = x.createRadialGradient(t.width / 2, t.height / 2, 4, t.width / 2, t.height / 2, Math.max(t.width, t.height) * 0.6); g.addColorStop(0, 'rgba(255,205,105,.07)'); g.addColorStop(1, 'rgba(255,190,80,.34)'); x.fillStyle = g; x.fill(chao); x.lineCap = x.lineJoin = 'round'; [[9, 0.14], [5.5, 0.28], [2.6, 1]].forEach(([e, a]) => { x.lineWidth = e; x.strokeStyle = 'rgba(255,214,120,' + a + ')'; x.stroke(fio); });
      const copia = document.createElement('canvas'); copia.width = t.width; copia.height = t.height; copia.getContext('2d').drawImage(t, 0, 0); luzes[s] = copia; return t;
    };

    /* ---------- toque ---------- */
    const acha = (px, py) => {
      const [wx, wy] = paraMundo(px, py), fc = (wx - I.x0) / DX, fl = (wy - I.y0) / DY, c = Math.round(fc), l = Math.round(fl), sala = salaEm(c, l), cru = { c, l, sala }; if (!real) return cru;
      if (real.tem.has(c + ',' + l)) return { c, l, sala: null, certo: true }; if (sala != null && real.salas.has(sala)) return { c, l, sala, certo: true };
      const ex = DX * cam.s, ey = DY * cam.s, ate = Math.max(24, ex * 0.6); let melhor = null, nota = 1e9;
      const prova = (a, b, r) => { const x = Math.abs(fc - a), y = Math.abs(fl - b), d = Math.hypot(Math.max(0, x - 0.5) * ex, Math.max(0, y - 0.5) * ey); if (d > ate) return; const n = d + Math.hypot(x * ex, y * ey) * 0.05; if (n < nota) { nota = n; melhor = r; } };
      real.casas.forEach(q => prova(q[0], q[1], { c: q[0], l: q[1], sala: null, certo: true })); real.salas.forEach(s => { const q = rets[s]; for (let b = q[1]; b <= q[3]; b++) for (let a = q[0]; a <= q[2]; a++) if (salaEm(a, b) === s) prova(a, b, { c: a, l: b, sala: s, certo: true }); });
      return melhor || cru;
    };
    const marca = r => { if (calmo() || Anim.rapido) return; const e = novo('qa-toque', realcos); e.style.left = X(r.c) + 'px'; e.style.top = Y(r.l) + 'px'; e.style.width = e.style.height = DX * 1.5 + 'px'; e.style.margin = -DX * 0.75 + 'px'; if (e.animate) e.animate([{ transform: 'scale(.35,.31)', opacity: 0.95 }, { transform: 'scale(1,.88)', opacity: 0 }], { duration: 420, easing: 'ease-out', fill: 'forwards' }); setTimeout(() => e.remove(), 430); };
    const dedos = new Map(); let gesto = null, espera = 0, tocado = null;
    const local = ev => { const r = raiz.getBoundingClientRect(), k = r.width ? W / r.width : 1; return [(ev.clientX - r.left) * k, (ev.clientY - r.top) * k]; };
    const larga = () => { segue = null; clearTimeout(volta); volta = 0; freia(); mexeu = agora(); };
    const desce = ev => {
      if (ev.pointerType === 'mouse' && ev.button) return; const [x, y] = local(ev); dedos.set(ev.pointerId, { x, y }); try { raiz.setPointerCapture(ev.pointerId); } catch (e) {} voo = null;
      if (dedos.size === 1) gesto = { x, y, x0: x, y0: y, arrasta: false, pinca: false, mouse: ev.pointerType === 'mouse', rastro: [[agora(), x, y]] }; else if (dedos.size === 2 && gesto) { larga(); const [a, b] = [...dedos.values()]; gesto.pinca = true; gesto.d = Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)); gesto.s = cam.s; gesto.m = paraMundo((a.x + b.x) / 2, (a.y + b.y) / 2); }
    };
    const mexe = ev => {
      const q = dedos.get(ev.pointerId); if (!q || !gesto) return; [q.x, q.y] = local(ev);
      if (gesto.pinca) { if (dedos.size < 2) return; const [a, b] = [...dedos.values()], d = Math.hypot(a.x - b.x, a.y - b.y), v = { s: limite(gesto.s * d / gesto.d, sMin * 0.85, sMax * 1.15) }; v.x = gesto.m[0] - ((a.x + b.x) / 2 - meioX()) / v.s; v.y = gesto.m[1] - ((a.y + b.y) / 2 - meioY()) / v.s; Object.assign(cam, prende(v, 40 / v.s)); modo = 'livre'; mexeu = agora(); sujo = true; return acorda(); }
      if (!gesto.arrasta) { if (Math.hypot(q.x - gesto.x0, q.y - gesto.y0) < (gesto.mouse ? 5 : 11)) return; gesto.arrasta = true; gesto.x = q.x; gesto.y = q.y; larga(); raiz.classList.add('qa-arrasta'); return; }
      const v = { s: cam.s, x: cam.x - (q.x - gesto.x) / cam.s, y: cam.y - (q.y - gesto.y) / cam.s }, p = prende({ ...v }); v.x = p.x + (v.x - p.x) * 0.35; v.y = p.y + (v.y - p.y) * 0.35; Object.assign(cam, prende(v, 46 / cam.s)); gesto.x = q.x; gesto.y = q.y; gesto.rastro.push([agora(), q.x, q.y]); if (gesto.rastro.length > 8) gesto.rastro.shift(); if (cam.s > sMin * 1.02) modo = 'livre'; mexeu = agora(); sujo = true; acorda();
    };
    const sobe = (ev, cancelou) => {
      if (!dedos.delete(ev.pointerId) || !gesto) return; if (dedos.size) { if (gesto.pinca && dedos.size === 1) { const a = [...dedos.values()][0]; gesto.pinca = false; gesto.arrasta = true; gesto.x = a.x; gesto.y = a.y; gesto.rastro = []; } return; }
      const g = gesto; gesto = null; raiz.classList.remove('qa-arrasta'); if (g.pinca || g.arrasta) {
        const q = prende({ ...cam }), fora = Math.hypot(q.x - cam.x, q.y - cam.y) * cam.s > 1 || Math.abs(q.s / cam.s - 1) > 0.003; if (q.s <= sMin * 1.03) { modo = 'inteiro'; camera({ x: I.w / 2, y: I.h / 2, s: sMin }, 240); return; } if (fora) { camera(q, 260); return; }
        const t = agora(), r = g.rastro.filter(a => t - a[0] < 110); if (!cancelou && r.length > 1) { const a = r[0], b = r[r.length - 1], dt = Math.max(12, t - a[0]), vx = (b[1] - a[1]) / dt, vy = (b[2] - a[2]) / dt; if (Math.hypot(vx, vy) > 0.12 && !calmo()) { voo = { x: limite(vx, -3, 3), y: limite(vy, -3, 3), t: 0 }; acorda(); return; } } escolheNomes(); return;
      }
      if (!cancelou) toca(g.x0, g.y0);
    };
    const avisa = (x, y) => { const r = acha(x, y); marca(r); try { op.aoTocar && op.aoTocar({ c: r.c, l: r.l, sala: r.sala }); } catch (e) { console.warn('Anim aoTocar', e); } };
    const toca = (x, y) => {
      /* casa acesa responde na hora; fora dela espera um instante para saber se vem o segundo toque */
      if (tocado && agora() - tocado.t < 320 && Math.hypot(x - tocado.x, y - tocado.y) < 42) { clearTimeout(espera); tocado = null; larga(); const perto = cam.s > sMin * 1.35; if (perto) { modo = 'inteiro'; camera({ x: I.w / 2, y: I.h / 2, s: sMin }, 380); } else { const [wx, wy] = paraMundo(x, y), s = Math.min(sMax, sMin * 2.3); modo = 'livre'; camera({ s, x: wx - (x - meioX()) / s, y: wy - (y - meioY()) / s }, 380); } return; }
      if (acha(x, y).certo) { tocado = null; clearTimeout(espera); avisa(x, y); return; } clearTimeout(espera); tocado = { x, y, t: agora() }; const v = { ...cam }; espera = setTimeout(() => { tocado = null; if (!morto) { const [sx, sy] = [(x - meioX()) / v.s + v.x, (y - meioY()) / v.s + v.y], [a, b] = paraTela(sx, sy); avisa(a, b); } }, 260);
    };
    const roda = ev => { ev.preventDefault(); larga(); const [x, y] = local(ev), m = paraMundo(x, y), s = limite(cam.s * Math.exp(-ev.deltaY * (ev.ctrlKey ? 0.012 : 0.0022)), sMin, sMax); cam.s = s; cam.x = m[0] - (x - meioX()) / s; cam.y = m[1] - (y - meioY()) / s; prende(cam); modo = s <= sMin * 1.02 ? 'inteiro' : 'livre'; sujo = true; clearTimeout(roda.t); roda.t = setTimeout(escolheNomes, 160); acorda(); };
    const naoDeixa = ev => ev.preventDefault(), subiu = ev => sobe(ev, false), caiu = ev => sobe(ev, true);
    raiz.addEventListener('pointerdown', desce); raiz.addEventListener('pointermove', mexe); raiz.addEventListener('pointerup', subiu); raiz.addEventListener('pointercancel', caiu); raiz.addEventListener('wheel', roda, { passive: false }); ['gesturestart', 'contextmenu', 'dragstart'].forEach(t => raiz.addEventListener(t, naoDeixa)); raiz.addEventListener('touchmove', naoDeixa, { passive: false });

    /* ---------- movimento das pecas ---------- */
    const piso = p => { const s = salaEm(Math.round(p.x), Math.round(p.y)); return s == null ? 'madeira' : M.salas[s].piso || PISO[s] || 'madeira'; };
    const pisa = p => { if (Anim.rapido || document.hidden) return; const t = piso(p); if (op.aoPasso) { try { op.aoPasso(t); } catch (e) { console.warn('Anim aoPasso', e); } } else som('passo' + t, 0.6); };
    const LADO = { N: [0, -1], S: [0, 1], L: [1, 0], O: [-1, 0] };
    const portaDe = (s, q) => { const ps = M.salas[s].portas; return ps.find(o => o.c === q[0] && o.l === q[1]) || null; };
    /* pontos do corredor ate dentro do comodo, passando pelo vao */
    const vao = (s, o) => { const d = LADO[o.dir], r = []; for (let i = 1; i <= 3; i++) { const q = [o.c + d[0] * i, o.l + d[1] * i]; r.push(q); if (salaEm(q[0], q[1]) === s) break; } return r; };
    const vira = (p, dx, dy) => { if (Math.abs(dx) > Math.abs(dy) * 0.9) { p.lin = 1; p.esp = dx < 0; } else { p.lin = dy < 0 ? 2 : 0; p.esp = false; } };
    const para = p => { p.anda = false; p.lin = 3; p.qd = 0; p.esp = false; p.prox = 0; p.h = 0; p.am = 1; p.op = 1; p.sobe = 0; p.corpo.classList.remove('qa-corta'); p.e.classList.remove('qa-fundo'); sujo = true; acorda(); };
    /* tira a peca do que estava fazendo (leva ao fim na hora) e devolve a vez dela */
    const toma = p => { p.n = (p.n || 0) + 1; termina(p); return p.n; };
    const caminha = (p, pts, ms, portasEm) => {
      const q = [[p.x, p.y]]; pts.forEach(a => { const b = q[q.length - 1]; if (Math.hypot(a[0] - b[0], a[1] - b[1]) > 0.03) q.push(a); }); if (q.length < 2) return Promise.resolve(); const ac = [0]; for (let i = 1; i < q.length; i++) ac.push(ac[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], (q[i][1] - q[i - 1][1])));
      const T = ac[ac.length - 1], rampa = Math.min(0.5, 0.5 / T) * 0.5, anda = t => { const a = rampa, v = 1 / (1 - a); return t < a ? v * t * t / (2 * a) : t > 1 - a ? 1 - v * (1 - t) * (1 - t) / (2 * a) : v * (t - a / 2); }; let i = 1, pes = 0, abriu = 0; p.anda = true;
      return move(ms(T), u => {
        const d = anda(u) * T; while (i < q.length - 1 && d > ac[i]) i++; const a = q[i - 1], b = q[i], f = limite((d - ac[i - 1]) / (ac[i] - ac[i - 1] || 1), 0, 1); p.x = mistura(a[0], b[0], f); p.y = mistura(a[1], b[1], f); if (u >= 1) { p.x = q[q.length - 1][0]; p.y = q[q.length - 1][1]; } else vira(p, b[0] - a[0], b[1] - a[1]);
        p.qd = (Math.floor(d * 4) + Anim.pe) & 7; const n = Math.floor(d + 0.02); if (n > pes && u < 1) { pes = n; pisa(p); } if (portasEm && abriu < portasEm.length && d >= portasEm[abriu]) { abriu++; if (u < 1) som('porta', 0.7); } sujo = true;
      }, p);
    };
    /* enquanto alguem anda a camera chega perto e acompanha; se a pessoa mexeu na camera ha pouco, ela manda */
    const acompanha = (p, pts) => {
      clearTimeout(volta); volta = 0; if (calmo() || parado() || agora() - mexeu < 2500) return false; const xs = [p.x, ...pts.map(q => q[0])], ys = [p.y, ...pts.map(q => q[1])], w = (Math.max(...xs) - Math.min(...xs) + 5) * DX, h = (Math.max(...ys) - Math.min(...ys) + 6) * DY, s = limite(Math.min(larg() / w, alto() / h), sMin * 1.25, sMin * 2.1);
      freia(); segue = { p, s: modo === 'inteiro' ? s : Math.max(Math.min(cam.s, sMin * 2.6), sMin * 1.25) }; if (modo === 'inteiro') modo = 'segue'; return true;
    };
    const desacompanha = p => { if (!segue || segue.p !== p) return; segue = null; escolheNomes(); if (modo === 'segue') { clearTimeout(volta); volta = setTimeout(() => { if (modo === 'segue') { modo = 'inteiro'; camera({ x: I.w / 2, y: I.h / 2, s: sMin }, 600); } }, 900); } };

    async function anda(b, casas, fim) {
      const p = peca(b), n = toma(p), pts = [], portas = []; casas = (casas || []).map(q => Array.isArray(q) ? q : [q.c, q.l]); const s = fim ? sal(fim.sala != null ? fim.sala : fim.s) : null, v = fim ? fim.vaga != null ? fim.vaga : fim.v : 0; const mede = () => { let d = 0, a = [p.x, p.y]; pts.forEach(q => { d += Math.hypot(q[0] - a[0], q[1] - a[1]); a = q; }); return d; };
      if (p.s != null && casas.length) { const o = portaDe(p.s, casas[0]); if (o) { pts.push(...vao(p.s, o).reverse()); portas.push(mede() + 0.2); } }
      casas.forEach(q => pts.push(q)); const de = casas.length ? casas[casas.length - 1] : [Math.round(p.x), Math.round(p.y)]; if (s != null) { const o = portaDe(s, de); if (o) { portas.push(mede() + 0.4); pts.push(...vao(s, o)); } pts.push(vagaDe(s, v)); } if (!pts.length) return; const fimP = pts[pts.length - 1]; p.s = s; p.v = v || 0;
      if (calmo() || parado()) { p.x = fimP[0]; p.y = fimP[1]; para(p); escolheNomes(); return; }
      /* cabe na duracao combinada em Regras.DUR.anda */
      const max = 540 + casas.length * 250 + (s != null ? 480 : 0); acompanha(p, pts); await caminha(p, pts, d => Math.min(max, 240 + d * 228), portas); if (n !== p.n) return; para(p); desacompanha(p); escolheNomes();
    }
    /* puxado por um palpite: salta pelo alto e pousa no comodo */
    async function voa(p, a, b, alto, dur) {
      const d = Math.hypot(b[0] - a[0], b[1] - a[1]), h = Math.min(alto + d * 0.12, 3.4); await move(dur, t => { const u = suave(limite((t - 0.08) / 0.8, 0, 1)), g = limite(t / 0.88, 0, 1); p.x = mistura(a[0], b[0], u); p.y = mistura(a[1], b[1], u); p.h = h * 4 * g * (1 - g); if (p.o != null) p.gira = Math.sin(g * Math.PI) * 14 * (b[0] < a[0] ? -1 : 1); p.am = t > 0.88 && p.b != null ? 1 - 0.1 * Math.sin((t - 0.88) / 0.12 * Math.PI) : t < 0.1 && p.b != null ? 1 - 0.08 * Math.sin(t / 0.1 * Math.PI) : 1; if (t >= 1) { p.h = 0; p.am = 1; p.gira = 0; } sujo = true; }, p); poeira(b);
    }
    const poeira = q => { if (parado() || calmo()) return; const e = novo('qa-poeira', realcos); e.style.width = DX * 1.7 + 'px'; e.style.height = DX * 1.7 + 'px'; e.style.left = X(q[0]) - DX * 0.85 + 'px'; e.style.top = Y(q[1]) - DX * 0.85 + 'px'; if (e.animate) e.animate([{ transform: 'scale(.3,.26)', opacity: 0.9 }, { transform: 'scale(1,.88)', opacity: 0 }], { duration: 380, easing: 'ease-out', fill: 'forwards' }); setTimeout(() => e.remove(), 390); };
    const aVista = q => { const [x, y] = paraTela(X(q[0]), Y(q[1])); return x > borda.esq + 10 && y > borda.cima + 30 && x < W - borda.dir - 10 && y < H - borda.baixo - 10; };
    const mostraLugar = s => { if (calmo() || parado() || agora() - mexeu < 2500 || aVista(vagaDe(s, 0)) && aVista(vagaDe(s, 7))) return; P.foca({ sala: s }); };
    async function leva(b, s, v) { const p = peca(b), n = toma(p); s = sal(s); const a = [p.x, p.y], q = vagaDe(s, v); p.s = s; p.v = v || 0; if (Math.hypot(a[0] - q[0], a[1] - q[1]) < 0.05) return; if (calmo() || parado()) { p.x = q[0]; p.y = q[1]; para(p); escolheNomes(); return; } p.anda = true; p.lin = 3; p.qd = 0; mostraLugar(s); await voa(p, a, q, 1.3, 840); if (n !== p.n) return; para(p); escolheNomes(); }
    async function levaObjeto(o, s, v) { o = obj(o); s = sal(s); const nova = !coisas.has(o), p = coisa(o), n = toma(p), q = coisaDe(s, v); if (nova) { p.x = q[0]; p.y = q[1] - 2; } const a = [p.x, p.y]; p.s = s; p.v = v || 0; if (Math.hypot(a[0] - q[0], a[1] - q[1]) < 0.05) return; if (calmo() || parado()) { p.x = q[0]; p.y = q[1]; p.h = 0; sujo = true; acorda(); escolheNomes(); return; } mostraLugar(s); await voa(p, a, q, 1.1, 840); if (n !== p.n) return; escolheNomes(); }

    /* passagem secreta: tampa levanta, a pessoa desce, a camera viaja, ela sai do outro lado */
    const buracoDe = s => M.salas[s].alcapao || [(rets[s][0] + rets[s][2]) / 2, rets[s][1] + 0.6];
    const buraco = q => { const e = novo('qa-buraco', realcos); novo('qa-furo', e); novo('qa-tampa', e); Object.assign(e.style, { width: DX * 1.3 + 'px', height: DY * 1.3 + 'px', left: X(q[0]) - DX * 0.65 + 'px', top: Y(q[1]) - DY * 0.65 + 'px' }); requestAnimationFrame(() => e.classList.add('qa-aberto')); return e; };
    const fechaBuraco = e => { e.classList.remove('qa-aberto'); setTimeout(() => e.remove(), 260); };
    async function passagem(b, s, v) {
      const p = peca(b), n = toma(p), de = p.s; s = sal(s); const q = vagaDe(s, v); p.s = s; p.v = v || 0; const chega = () => { p.x = q[0]; p.y = q[1]; para(p); escolheNomes(); }; if (calmo() || parado() || de == null) { som('passagem'); chega(); return; }
      const a = buracoDe(de), z = buracoDe(s), livre = agora() - mexeu > 2500, antes = modo; clearTimeout(volta); segue = null; let f1 = null, f2 = null; const sai = () => { [f1, f2].forEach(e => e && e.remove()); };
      const pe = [a[0], a[1] + 0.05], d1 = Math.hypot(pe[0] - p.x, pe[1] - p.y); if (livre) { modo = 'segue'; camera({ x: X(a[0]), y: Y(a[1]), s: sMin * 1.9 }, 480); } f1 = buraco(a); await caminha(p, [pe], () => Math.min(480, 160 + d1 * 130)); if (n !== p.n) { sai(); return; }
      som('passagem'); p.anda = true; p.lin = 0; p.qd = 0; p.esp = false; p.corpo.classList.add('qa-corta'); p.e.classList.add('qa-fundo'); await move(330, t => { p.sobe = t * t; sujo = true; }, p); if (n !== p.n) { sai(); return; } p.op = 0; fechaBuraco(f1);
      if (livre) camera({ x: X(z[0]), y: Y(z[1]), s: sMin * 1.9 }, 520); await move(430, () => {}, p); if (n !== p.n) { sai(); return; } p.x = z[0]; p.y = z[1] + 0.05; p.op = 1; p.sobe = 1; sujo = true; f2 = buraco(z); await move(360, t => { p.sobe = 1 - solta(t); sujo = true; }, p); if (n !== p.n) { sai(); return; }
      p.corpo.classList.remove('qa-corta'); p.e.classList.remove('qa-fundo'); p.sobe = 0; fechaBuraco(f2); const d2 = Math.hypot(q[0] - p.x, q[1] - p.y); await caminha(p, [q], () => Math.min(480, 160 + d2 * 130)); if (n !== p.n) return; para(p); escolheNomes(); if (livre && antes === 'inteiro' && modo === 'segue') volta = setTimeout(() => { if (modo === 'segue') { modo = 'inteiro'; camera({ x: I.w / 2, y: I.h / 2, s: sMin }, 600); } }, 900);
    }

    /* ---------- clima: chuva so fora do casarao, relampago raro, lareira ---------- */
    const cx = chuva.getContext('2d'); let gotas = [], molhado = 0, lento = 0, leve = false, tRaio = agora() + sorteio(9000, 26000);
    function ajustaChuva() { const q = Math.min(1.5, window.devicePixelRatio || 1); chuva.width = Math.round(W * q); chuva.height = Math.round(H * q); cx.setTransform(q, 0, 0, q, 0, 0); const n = Math.round(limite(W * H / 3600, 50, 150)); gotas = Array.from({ length: n }, () => ({ x: Math.random() * (W + 60), y: Math.random() * H, z: sorteio(0.45, 1) })); }
    const chove = t => {
      if (calmo() || Anim.rapido || leve || P.clima === false) { if (molhado) { cx.clearRect(0, 0, W, H); molhado = 0; } return false; } const dt = molhado ? Math.min(80, t - molhado) : 33; if (dt < 28 && molhado) return true; if (dt > 55) { if (++lento > 90) leve = true; } else if (lento) lento--; molhado = t;
      const [ax, ay] = paraTela(X(casa[0] - 0.9), Y(casa[1] - 1.3)), [bx, by] = paraTela(X(casa[2] + 0.9), Y(casa[3] + 0.9)); cx.clearRect(0, 0, W, H); if (ax > 2 || ay > 2 || bx < W - 2 || by < H - 2) {
        cx.lineCap = 'round'; for (let f = 0; f < 2; f++) { cx.beginPath(); cx.strokeStyle = f ? 'rgba(205,226,240,.34)' : 'rgba(180,208,228,.2)'; cx.lineWidth = f ? 1.15 : 0.8; gotas.forEach(g => { if ((g.z > 0.72) !== !!f) return; g.y += g.z * dt * 0.62; g.x -= g.z * dt * 0.09; if (g.y > H + 12) { g.y = -14; g.x = Math.random() * (W + 60); } if (g.x < -8) g.x += W + 60; const e = g.z * 13; if (g.x > ax && g.x < bx && g.y > ay && g.y < by) return; cx.moveTo(g.x, g.y); cx.lineTo(g.x + e * 0.145, g.y - e); }); cx.stroke(); } }
      if (t > tRaio) { tRaio = t + sorteio(24000, 62000); relampago(0.3); setTimeout(() => { if (!morto) som('trovao', 0.3); }, sorteio(700, 1900)); } return true;
    };
    const relampago = f => { if (raio.animate) raio.animate([{ opacity: 0 }, { opacity: f, offset: 0.06 }, { opacity: f * 0.15, offset: 0.16 }, { opacity: f * 0.85, offset: 0.24 }, { opacity: f * 0.3, offset: 0.36 }, { opacity: 0 }], { duration: 620 }); };
    /* brilho que treme. mapa.js pode trazer luzes: [[c,l,raio em casas]]; sem isso, so a lareira da Sala de Estar, medida na imagem */
    (M.luzes || (salaEm(10, 0) === 8 ? [[10.7, 0.15, 1.9]] : [])).forEach(q => { const e = novo('qa-fogo', fogo), r = (q[2] || 2.6) * DX; Object.assign(e.style, { width: r * 2 + 'px', height: r * 1.76 + 'px', left: X(q[0]) - r + 'px', top: Y(q[1]) - r * 0.88 + 'px' }); if (!calmo() && e.animate) { const k = []; for (let i = 0; i < 14; i++) { const v = sorteio(0.5, 1); k.push({ opacity: v, transform: 'scale(' + (0.94 + v * 0.08).toFixed(3) + ')' }); } k.push(k[0]); e.animate(k, { duration: sorteio(2600, 3600), iterations: Infinity, easing: 'ease-in-out' }); } });

    /* ---------- o que a tela usa ---------- */
    const P = {
      el: raiz, clima: true,
      poe(o) {
        o = o || {}; const fica = new Set(); (o.pessoas || []).forEach((q, i) => { const b = q.b != null ? q.b : i, p = peca(b), s = sal(q.sala != null ? q.sala : q.s); toma(p); fica.add(b); if (s != null) { const v = q.vaga != null ? q.vaga : q.v || 0, a = vagaDe(s, v); p.s = s; p.v = v; p.x = a[0]; p.y = a[1]; } else { p.s = null; p.x = q.c; p.y = q.l; } if (segue && segue.p === p) segue = null; if (p.anda || p.h || p.op !== 1 || p.sobe) para(p); }); if (o.pessoas) gente.forEach((p, b) => { if (!fica.has(b)) { toma(p); p.e.remove(); gente.delete(b); } });
        const ha = new Set(); (o.objetos || []).forEach((q, i) => { const k = obj(q.o != null ? q.o : i), p = coisa(k), s = sal(q.sala != null ? q.sala : q.s), a = coisaDe(s, q.vaga != null ? q.vaga : q.v || 0); toma(p); ha.add(k); p.s = s; p.x = a[0]; p.y = a[1]; p.h = 0; p.gira = 0; }); if (o.objetos) coisas.forEach((p, k) => { if (!ha.has(k)) { toma(p); p.e.remove(); coisas.delete(k); } });
        [...realcos.querySelectorAll('.qa-buraco,.qa-poeira')].forEach(e => e.remove()); if ('vez' in o) P.vez(o.vez); if ('eu' in o) { eu = o.eu; gente.forEach(p => p.e.classList.toggle('qa-meu', p.b === eu)); sPintado = -1; } sujo = true; escolheNomes(); pinta(); acorda(); return Promise.resolve();
      },
      /* troca so o anel da vez, sem mexer em mais nada */
      vez(b) { vez = b; gente.forEach(p => p.e.classList.toggle('qa-vez', p.b === b)); return Promise.resolve(); },
      anda, leva, levaObjeto, passagem, realca,
      /* gesto: 'pensa' ou 'aponta', por um tempinho */
      gesto(b, qual) { const p = gente.get(b); if (p && !p.anda && !parado()) { p.geste = agora() + 1700; p.gq = qual === 'aponta' ? 6 : 4; p.qd = p.gq; p.lin = 3; p.prox = 0; acorda(); } return Promise.resolve(); },
      /* zoom 1 = casarao inteiro; 2 = duas vezes mais perto */
      foca(o) {
        clearTimeout(volta); volta = 0; segue = null; if (!o) { modo = 'inteiro'; return camera({ x: I.w / 2, y: I.h / 2, s: sMin }, 620); } modo = 'foco';
        /* {casas, salas}: enquadra tudo isso e mais a peca da vez */
        if (o.casas || o.salas) { const r = [...(o.casas || []).map(q => [q[0], q[1], q[0], q[1]]), ...(o.salas || []).map(k => rets[sal(k)])], p = gente.get(vez); if (p) r.push([p.x, p.y - 1, p.x, p.y]); if (!r.length) return Promise.resolve(); const a = [Math.min(...r.map(q => q[0])) - 1.1, Math.min(...r.map(q => q[1])) - 1.3, Math.max(...r.map(q => q[2])) + 1.1, Math.max(...r.map(q => q[3])) + 1.1]; return camera({ x: X((a[0] + a[2]) / 2), y: Y((a[1] + a[3]) / 2), s: limite(Math.min(larg() / ((a[2] - a[0]) * DX), alto() / ((a[3] - a[1]) * DY)), sMin, sMin * 2.2) }, 620); }
        const s = sal(o.sala); if (s != null) { const f = M.salas[s].foco, w = (f[2] - f[0] + 2.4) * DX, h = (f[3] - f[1] + 3) * DY; return camera({ x: X((f[0] + f[2]) / 2), y: Y((f[1] + f[3]) / 2) - DY * 0.3, s: Math.min(larg() / w, alto() / h, sMin * 3) }, 620); }
        return camera({ x: X(o.c), y: Y(o.l), s: sMin * (o.zoom || 2.2) }, 620);
      },
      /* faixa coberta por botoes da tela, em px: o casarao se ajeita no que sobra */
      margem(o) { borda = { cima: 0, baixo: 0, esq: 0, dir: 0, ...o }; mede(); return Promise.resolve(); },
      relampago() { if (!parado() && !calmo()) relampago(0.5); return Promise.resolve(); },
      /* onde esta na tela (px da janela) a peca b, ou o comodo {sala}: para balao e carta que voa */
      onde(o) { const r = raiz.getBoundingClientRect(); let x, y; if (o && o.sala != null) { const q = rets[sal(o.sala)]; x = (q[0] + q[2]) / 2; y = (q[1] + q[3]) / 2; } else if (o && o.c != null) { x = o.c; y = o.l; } else { const p = gente.get(o); if (!p) return null; x = p.x; y = p.y - 1; } const [a, b] = paraTela(X(x), Y(y)); return { x: r.left + a, y: r.top + b }; },
      camera: () => ({ ...cam, zoom: cam.s / sMin, modo }), casaNaTela: (c, l) => { const r = raiz.getBoundingClientRect(), [a, b] = paraTela(X(c), Y(l)); return { x: r.left + a, y: r.top + b }; },
      fecha() { if (morto) return Promise.resolve(); termina(); morto = true; cancelAnimationFrame(quadro); clearTimeout(cochilo); clearTimeout(volta); clearTimeout(espera); ob && ob.disconnect(); document.removeEventListener('visibilitychange', some); window.removeEventListener('resize', mede); palcos.delete(P); raiz.remove(); if (el.__palco === P) delete el.__palco; return Promise.resolve(); }
    };
    const some = () => { if (document.hidden) { cancelAnimationFrame(quadro); quadro = 0; clearTimeout(cochilo); termina(); } else { antes = 0; sujo = true; acorda(); } };
    document.addEventListener('visibilitychange', some); let ob = null; if (window.ResizeObserver) { ob = new ResizeObserver(mede); ob.observe(raiz); } else window.addEventListener('resize', mede);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (!morto) { medeNomes(); escolheNomes(); } }); el.__palco = P; palcos.add(P); mede(); acorda(); setTimeout(() => Anim.prepara(), 900); return P;
  }
  /* boneco simples, se a folha de passos nao chegou */
  function peao(x, cor, qd, lin) { const b = lin === 3 ? 0 : Math.abs((qd % 4) - 2) * 3; x.fillStyle = cor; x.beginPath(); x.moveTo(52, 180); x.quadraticCurveTo(58, 110 - b, 80, 96 - b); x.quadraticCurveTo(102, 110 - b, 108, 180); x.closePath(); x.fill(); x.beginPath(); x.arc(80, 72 - b, 24, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,.35)'; x.beginPath(); x.arc(72, 64 - b, 8, 0, 7); x.fill(); }
  /* planta desenhada pela grade, se a imagem do tabuleiro falhar */
  function plantaReserva(M) { const I = M.img, k = 0.5, t = document.createElement('canvas'); t.width = I.w * k; t.height = I.h * k; const x = t.getContext('2d'); x.scale(k, k); x.fillStyle = '#16303a'; x.fillRect(0, 0, I.w, I.h); const CH = ['#7d8f94', '#7a4a34', '#5f5750', '#4f7a5b', '#6b4a33', '#5a4b3a', '#8a5f3c', '#3f6a58', '#8a4f3f', '#6d5577', '#6c7075']; M.grade.forEach((q, l) => [...q].forEach((g, c) => { const a = I.x0 + (c - 0.5) * I.dx, b = I.y0 + (l - 0.5) * I.dy, n = g.charCodeAt(0) - 97; x.fillStyle = g === '#' ? '#0e1d25' : g === '.' ? ((c + l) & 1 ? '#a9794a' : '#b58453') : g === '+' ? '#7c2f2b' : CH[n] || '#555'; x.fillRect(a, b, I.dx + 0.5, I.dy + 0.5); })); return t.toDataURL('image/jpeg', 0.85); }

  const Anim = window.Anim = {
    rapido: false, vel: 1, pasta: 'img/', aoSom: null, pe: 0, palco, arte, CORES,
    prepara() { const l = ['tabuleiro.webp', 'verso.webp', 'envelope.webp', 'envelope-aberto.webp'].map(f => Anim.pasta + f); for (let b = 0; b < 8; b++) l.push(Anim.pasta + 'passos/p' + b + '.webp', Anim.pasta + 'objetos/o' + b + '-p.webp'); for (let k = 0; k < 27; k++) l.push(arte(k)); return new Promise(ok => { let n = l.length; const t = setTimeout(ok, 12000); l.forEach(f => foto(f, () => { if (!--n) { clearTimeout(t); ok(); } })); }); }
  };

  /* =====================================================================
     CENAS. Cada uma cabe na duracao de Regras.DUR (em Anim.vel 1). Toque pula para a pose final; outro toque fecha.
     ===================================================================== */
  const AMBAR = '#f2b53c', vivas = new Set(); let camada = null, fila = Promise.resolve(), turno = 0, abertaMostra = null;
  const pegaCamada = () => { if (!camada || !camada.isConnected) { camada = novo('qa-cenas', document.body); } return camada; };
  const escapa = s => String(s == null ? '' : s);
  function cena(cls, o) {
    o = o || {}; const c = { k: o.semVel ? 1 : veloz(), calmo: calmo(), fim: false, pulou: false, segurando: false, t0: agora() }, soltas = new Set(), anims = [];
    c.u = limite(Math.min(innerWidth / 360, innerHeight / 640), 0.62, 1.75); c.W = innerWidth; c.H = innerHeight;
    const r = c.raiz = novo('qa-cena ' + cls, pegaCamada()); r.style.setProperty('--u', c.u.toFixed(3) + 'px'); r.setAttribute('aria-hidden', 'true');
    c.px = v => v * c.u;
    /* espera: solta no tempo, no toque, na aba escondida ou no fim da cena */
    const pausa = (ms, firme) => new Promise(ok => { if (c.fim || (c.pulou && !firme)) return ok(); let id = 0; const f = () => { clearTimeout(id); soltas.delete(f); ok(); }; f.firme = firme; soltas.add(f); id = setTimeout(f, Math.max(0, ms * (firme === 2 ? 1 : c.k))); });
    c.espera = ms => pausa(ms, 0);
    c.ate = ms => { const falta = ms - (agora() - c.t0) / c.k; return falta > 0 ? pausa(falta, 0) : Promise.resolve(); };   // conta desde o comeco da cena: atraso de um passo nao empurra os outros
    c.segura = (ms, fixo) => { c.segurando = true; return pausa(c.pulou ? Math.min(ms, 1100) : ms, fixo ? 2 : 1); };
    c.an = (e, q, d, a, curva, fica) => { if (!e || !e.animate || c.fim || c.calmo) return null; try { const x = e.animate(q, { duration: Math.max(1, d * c.k), delay: (a || 0) * c.k, easing: curva || 'cubic-bezier(.2,.8,.3,1)', fill: fica || 'both' }); anims.push(x); if (c.pulou) x.finish(); return x; } catch (x) { return null; } };
    /* mola: passa um pouco do ponto e volta */
    c.mola = (e, de, para, d, a) => c.an(e, [{ transform: de, opacity: 0, easing: 'cubic-bezier(.2,.7,.3,1)' }, { opacity: 1, offset: 0.35 }, { transform: para, opacity: 1 }], d, a, 'cubic-bezier(.3,1.45,.5,1)');
    c.surge = (e, d, a, dy) => c.an(e, [{ opacity: 0, transform: 'translate3d(0,' + c.px(dy == null ? 14 : dy) + 'px,0)' }, { opacity: 1, transform: 'none' }], d || 260, a);
    c.treme = (f, d) => c.an(c.palco || r, [0, 1, -0.8, 0.6, -0.4, 0.2, 0].map((v, i) => ({ transform: 'translate3d(' + c.px(v * f * (i % 2 ? 1 : -0.6)) + 'px,' + c.px(v * f) + 'px,0)' })), d || 300, 0, 'linear', 'none');
    c.clarao = f => { if (c.calmo) return; const e = novo('qa-clarao', r); c.an(e, [{ opacity: 0 }, { opacity: f, offset: 0.07 }, { opacity: f * 0.12, offset: 0.2 }, { opacity: f * 0.8, offset: 0.3 }, { opacity: 0 }], 560, 0, 'linear'); setTimeout(() => e.remove(), 620 * c.k + 30); };
    c.pula = () => { if (c.fim || agora() - c.t0 < 280) return; if (c.pulou || c.segurando) { c.acaba(); return; } c.pulou = true; anims.forEach(a => { try { if (a.effect.getComputedTiming().iterations !== Infinity) a.finish(); } catch (e) {} }); [...soltas].forEach(f => { if (!f.firme) f(); }); };
    c.acaba = () => { c.fim = true; [...soltas].forEach(f => f()); };
    c.limpa = () => { if (c.limpo) return; c.limpo = true; c.fim = true; [...soltas].forEach(f => f()); vivas.delete(c); r.style.pointerEvents = 'none'; const tira = () => { anims.forEach(a => { try { a.cancel(); } catch (e) {} }); r.remove(); if (camada && !camada.firstChild) { camada.remove(); camada = null; } }; if (document.hidden || c.calmo || Anim.rapido || !r.animate || !r.isConnected) return tira(); try { r.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 170, easing: 'ease-in', fill: 'forwards' }); } catch (e) {} setTimeout(tira, 180); };
    if (!o.solta) { r.classList.add('qa-toca'); r.addEventListener('pointerdown', ev => { ev.preventDefault(); ev.stopPropagation(); c.pula(); }); r.addEventListener('touchstart', ev => ev.preventDefault(), { passive: false }); ['click', 'pointerup'].forEach(t => r.addEventListener(t, ev => ev.stopPropagation())); } vivas.add(c); return c;
  }
  /* roda a cena e garante a limpeza, aconteca o que acontecer */
  const passa = async (cls, o, monta) => { if (Anim.rapido || (document.hidden && !(o && o.guarda))) return; const c = cena(cls, o), cheia = o && o.solta ? 0 : 1; const t = cheia ? setTimeout(() => { coberto++; c.cobre = true; }, 480) : 0; try { await monta(c); } catch (e) { console.warn('Anim', e); } clearTimeout(t); if (c.cobre) coberto--; c.limpa(); };
  /* cenas de tela cheia: uma de cada vez, na ordem em que foram pedidas */
  const emFila = f => (...a) => { const t = turno, p = fila.then(() => t === turno ? f(...a) : undefined).catch(e => console.warn('Anim', e)); fila = p; if (abertaMostra) abertaMostra.cede(); return p; };
  document.addEventListener('visibilitychange', () => { if (document.hidden) [...vivas].forEach(c => { if (!c.guarda) c.acaba(); }); });

  /* ---------- pecas das cenas ---------- */
  const figura = (src, pai, cls) => { const i = novo(cls || '', pai, null, 'img'); i.alt = ''; i.draggable = false; i.onerror = () => { i.style.visibility = 'hidden'; }; i.src = src; return i; };
  const cartaEl = (k, pai) => { const e = novo('qa-carta', pai), f = novo('qa-foto', e); if (k < 8) f.style.setProperty('--cor', CORES[k]); figura(arte(k), f); const n = nomeDe(k); novo('qa-legenda' + (n.length > 15 ? ' qa-longo' : ''), e, n); return e; };
  const versoEl = pai => { const e = novo('qa-verso', pai); figura(Anim.pasta + 'verso.webp', e); return e; };
  /* carta de duas faces; L = largura em unidades de 1/360 da tela */
  const viraEl = (pai, k, L) => { const e = novo('qa-vira' + (L < 125 ? ' qa-miuda' : ''), pai), g = novo('qa-giro', e); e.style.setProperty('--l', L); const f = novo('qa-face', g); if (k != null) cartaEl(k, f); else versoEl(f); const t = novo('qa-face qa-tras', g); versoEl(t); e.giro = g; return e; };
  const rosto = (b, pai, cls) => { const e = novo('qa-rosto ' + (cls || ''), pai); e.style.setProperty('--cor', CORES[b] || AMBAR); if (b != null) { const i = novo('', e); i.style.backgroundImage = 'url("' + arte(b) + '")'; } return e; };
  /* diminui a letra ate caber na largura (e em no maximo n linhas) */
  const cabe = (e, max, min, linhas) => { const u = parseFloat(e.closest('.qa-cena').style.getPropertyValue('--u')) || 1; let t = max; for (; t > min; t--) { e.style.fontSize = t * u + 'px'; const lh = parseFloat(getComputedStyle(e).lineHeight) || t * u * 1.1; if (e.scrollWidth <= e.clientWidth + 1 && (!linhas || e.scrollHeight <= lh * linhas + 3)) break; } e.style.fontSize = Math.max(t, min) * u + 'px'; return e; };
  const meio = (el, reserva) => { try { if (el && el.__palco && window.Mapa) { const e = Mapa.envelope, q = el.__palco.onde({ c: e[0], l: e[1] }); return { x: q.x, y: q.y, w: 40 }; } const r = el && el.getBoundingClientRect && el.isConnected !== false ? el.getBoundingClientRect() : null; if (r && (r.width || r.height)) return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height, r }; } catch (e) {} return reserva; };
  const t3 = (x, y, s, r) => 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) translate(-50%,-50%) rotate(' + (r || 0) + 'deg) scale(' + (s == null ? 1 : s) + ')';
  const minusc = t => t.charAt(0).toLowerCase() + t.slice(1);
  const comO = o => 'com ' + COMO[o] + ' ' + minusc(nomeDe(8 + o)), naS = s => ONDE[s] + ' ' + nomeDe(16 + s);
  /* faiscas que pulam de um ponto (cera, carimbo) */
  const estilhaco = (c, pai, x, y, cor, n, forca) => { if (c.calmo || c.pulou) return; for (let i = 0; i < n; i++) { const e = novo('qa-lasca', pai), a = sorteio(0, 6.283), d = c.px(sorteio(0.5, 1) * forca); e.style.background = cor; e.style.left = x; e.style.top = y; const t = sorteio(3, 7); e.style.width = e.style.height = c.px(t) + 'px'; c.an(e, [{ transform: 'translate3d(0,0,0) scale(1)', opacity: 1 }, { transform: 'translate3d(' + Math.cos(a) * d + 'px,' + (Math.sin(a) * d * 0.7 + c.px(18)) + 'px,0) scale(.2)', opacity: 0 }], sorteio(380, 620), 0, 'cubic-bezier(.15,.7,.5,1)'); } };

  /* ---------- faixa: de quem e a vez, avisos curtos ---------- */
  const faixa = (o, dur) => passa('qa-solta qa-faixa-c', { solta: true }, async c => {
    const p = document.querySelector('.qa-palco'), r = p && p.getBoundingClientRect(), y = r && r.height > 100 ? r.top + r.height * (o.grande ? 0.3 : 0.2) : innerHeight * 0.28, f = novo('qa-faixa' + (o.grande ? ' qa-grande' : ''), c.raiz); f.style.top = y + 'px'; f.style.setProperty('--cor', o.cor || AMBAR); novo('qa-pano', f); const d = novo('qa-dentro', f); if (o.b != null) rosto(o.b, d); const t = novo('qa-dizer', d); if (o.cima) novo('qa-cima-t', t, o.cima); const g = novo('qa-tit', t, o.texto); cabe(g, o.grande ? 40 : 27, 15);
    c.an(f.firstChild, [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], 240); c.an(d, [{ transform: 'translate3d(' + -c.px(60) + 'px,0,0)', opacity: 0 }, { transform: 'none', opacity: 1 }], 280, 80); if (o.b != null) c.an(d.firstChild, [{ transform: 'scale(.4)' }, { transform: 'scale(1)' }], 320, 90, 'cubic-bezier(.3,1.6,.5,1)'); await c.ate(dur - 190);
    c.an(d, [{ transform: 'none', opacity: 1 }, { transform: 'translate3d(' + c.px(50) + 'px,0,0)', opacity: 0 }], 170, 0, 'ease-in'); await c.ate(dur - 20);
  });
  Anim.vez = (nome, b, minha) => faixa({ texto: minha ? 'Sua vez!' : escapa(nome), cima: minha ? '' : 'Vez de', b, cor: CORES[b], grande: minha }, 1060);
  Anim.ninguem = () => faixa({ texto: 'Ninguém tem!', cima: 'Nenhuma dessas cartas' }, 1440);
  Anim.preso = (nome, b) => faixa({ texto: 'Sem saída!', cima: escapa(nome), b, cor: CORES[b] }, 1150);

  /* ---------- dados: trajetoria calculada, com quiques; cada jogada sai diferente ---------- */
  const mul = (a, b) => { const r = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) r.push(a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j]); return r; };
  const giroEixo = (x, y, z, a) => { const n = Math.hypot(x, y, z) || 1; x /= n; y /= n; z /= n; const c = Math.cos(a), s = Math.sin(a), t = 1 - c; return [t * x * x + c, t * x * y - s * z, t * x * z + s * y, t * x * y + s * z, t * y * y + c, t * y * z - s * x, t * x * z - s * y, t * y * z + s * x, t * z * z + c]; };
  const H = Math.PI / 2, FACES = { 1: [0, 0], 6: [Math.PI, 0], 2: [0, H], 5: [0, -H], 3: [H, 0], 4: [-H, 0] };   // giro em x e em y de cada face a partir da frente
  const faceM = v => mul(giroEixo(0, 1, 0, FACES[v][1]), giroEixo(1, 0, 0, FACES[v][0]));
  const transp = m => [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]];
  const css3 = (m, x, y, z) => 'matrix3d(' + [m[0], m[3], m[6], 0, m[1], m[4], m[7], 0, m[2], m[5], m[8], 0, x, y, z || 0, 1].map(v => +v.toFixed(4)).join(',') + ')';
  const PINTAS = { 1: [[2, 2]], 2: [[1, 1], [3, 3]], 3: [[1, 1], [2, 2], [3, 3]], 4: [[1, 1], [1, 3], [3, 1], [3, 3]], 5: [[1, 1], [1, 3], [2, 2], [3, 1], [3, 3]], 6: [[1, 1], [2, 1], [3, 1], [1, 3], [2, 3], [3, 3]] };
  const LUZ = (() => { const v = [-0.45, -0.62, 0.64], n = Math.hypot(...v); return v.map(a => a / n); })();
  const cubo = (pai, lado) => { const e = novo('qa-dado', pai), fs = []; for (let v = 1; v <= 6; v++) { const m = faceM(v), f = novo('qa-lado', e), d = lado / 2; f.style.transform = css3(m, m[2] * d, m[5] * d, m[8] * d); f.style.width = f.style.height = lado + 'px'; f.style.margin = -d + 'px'; const miolo = novo('qa-miolo', e); miolo.style.width = miolo.style.height = lado * 0.94 + 'px'; miolo.style.margin = -lado * 0.47 + 'px'; miolo.style.transform = css3(m, m[2] * d * 0.94, m[5] * d * 0.94, m[8] * d * 0.94); PINTAS[v].forEach(([x, y]) => { const q = novo('qa-pinta' + (v === 1 ? ' qa-as' : ''), f); q.style.left = x * 25 + '%'; q.style.top = y * 25 + '%'; }); const s = novo('qa-breu', f); fs.push({ n: [m[2], m[5], m[8]], s }); } return { e, fs }; };
  const jogaDado = (c, pai, v, alvo, de, lado, ROLA) => {
    /* para com a face v para cima, com um giro qualquer no plano, visto de cima e um pouco de lado */
    const mesa = giroEixo(1, 0, 0, 0.5), fimR = mul(mesa, mul(giroEixo(0, 0, 1, sorteio(-0.62, 0.62)), transp(faceM(v)))), sombra = novo('qa-sdado', pai), { e, fs } = cubo(pai, lado); sombra.style.width = lado * 1.5 + 'px'; sombra.style.height = lado * 1.1 + 'px'; sombra.style.margin = -lado * 0.42 + 'px 0 0 ' + -lado * 0.68 + 'px';
    const q1 = sorteio(0.3, 0.37), q2 = q1 + sorteio(0.22, 0.27), q3 = q2 + sorteio(0.13, 0.17), q = [0, q1, q2, q3, Math.min(0.93, q3 + 0.1)], alt = [0, 1.15, 0.46, 0.17, 0.05].map(a => a * sorteio(0.88, 1.12)), dir = Math.atan2(alvo[1] - de[1], alvo[0] - de[0]), desvio = sorteio(-0.5, 0.5);
    /* cada trecho entre quiques gira num eixo proprio; somam de tras para a frente, para terminar certinho */
    const trechos = [[sorteio(4.6, 6.4), 0], [sorteio(2.6, 3.8), sorteio(-0.5, 0.5)], [sorteio(1.3, 1.9), sorteio(-0.8, 0.8)], [sorteio(0.4, 0.75), sorteio(-0.9, 0.9)]], eixo = i => { const a = dir + H + trechos[i][1] + desvio * 0.4; return [Math.cos(a), Math.sin(a), sorteio(-0.35, 0.35)]; }, eixos = trechos.map((_, i) => eixo(i));
    const N = 44, qs = [], ss = [], es = fs.map(() => []); for (let i = 0; i <= N; i++) {
      const t = i / N; let k = 0; while (k < 3 && t >= q[k + 1]) k++; const fim = k === 3 ? q[4] : q[k + 1], f = limite((t - q[k]) / (fim - q[k]), 0, 1), z = k === 0 ? alt[1] * (1 - f * f) * 1.25 : alt[k + 1 > 4 ? 4 : k + 1] * 4 * f * (1 - f); let R = fimR; for (let j = 3; j >= 0; j--) { const falta = j > k ? trechos[j][0] : j === k ? trechos[j][0] * (1 - f) : 0; if (falta) R = mul(giroEixo(...eixos[j], -falta), R); }
      const a = 1 - Math.pow(1 - limite(t / q[4], 0, 1), 2.1), x = mistura(de[0], alvo[0], a) + Math.sin(a * Math.PI) * desvio * lado, y = mistura(de[1], alvo[1], a), h = z * lado * 1.5; qs.push({ transform: css3(R, x, y - h * 0.86, h) + ' scale3d(1,1,1)', offset: t }); const ab = Math.min(1, h / (lado * 2)); ss.push({ transform: 'translate3d(' + (x + h * 0.32).toFixed(1) + 'px,' + (y + lado * 0.3 + h * 0.12).toFixed(1) + 'px,0) scale(' + (1 + ab * 0.35).toFixed(3) + ')', opacity: +(0.85 - ab * 0.5).toFixed(3), offset: t });
      fs.forEach((g, j) => { const n = [R[0] * g.n[0] + R[1] * g.n[1] + R[2] * g.n[2], R[3] * g.n[0] + R[4] * g.n[1] + R[5] * g.n[2], R[6] * g.n[0] + R[7] * g.n[1] + R[8] * g.n[2]], l = n[0] * LUZ[0] + n[1] * LUZ[1] + n[2] * LUZ[2]; es[j].push({ opacity: +limite(0.5 - l * 0.56, 0, 0.72).toFixed(3), offset: t }); });
    }
    e.style.transform = qs[N].transform; sombra.style.transform = ss[N].transform; sombra.style.opacity = ss[N].opacity; fs.forEach((g, j) => { g.s.style.opacity = es[j][N].opacity; c.an(g.s, es[j], ROLA, 0, 'linear'); }); c.an(e, qs, ROLA, 0, 'linear'); c.an(sombra, ss, ROLA, 0, 'linear'); return q.slice(1, 4);
  };
  Anim.dados = (a, b, el) => passa('qa-solta', { solta: true }, async c => {
    a = limite(Math.round(a) || 1, 1, 6); b = limite(Math.round(b) || 1, 1, 6); const r = el && el.getBoundingClientRect && el.isConnected ? el.getBoundingClientRect() : null, R = r && r.width > 20 ? r : { left: 0, top: 0, width: innerWidth, height: innerHeight }, lado = limite(Math.min(R.width, R.height) * 0.17, 32, 86), cx = R.left + R.width / 2, cy = R.top + R.height * 0.56, ROLA = c.calmo ? 0 : 1420, fundo = novo('qa-fdado', c.raiz);
    Object.assign(fundo.style, { left: cx + 'px', top: cy + 'px', width: lado * 6.4 + 'px', height: lado * 4.6 + 'px', margin: -lado * 2.3 + 'px 0 0 ' + -lado * 3.2 + 'px' }); c.an(fundo, [{ opacity: 0 }, { opacity: 1 }], 200);
    const m = novo('qa-mesa', c.raiz); m.style.left = cx + 'px'; m.style.top = cy + 'px'; m.style.perspective = lado * 13 + 'px'; const lad = Math.random() < 0.5 ? -1 : 1, ang = sorteio(-0.35, 0.95), L = Math.max(R.width, lado * 5) * 0.62, org = [lad * L * Math.cos(ang), L * Math.sin(ang) + lado], sep = lado * sorteio(0.82, 1), inc = sorteio(-0.3, 0.3) * lado, p1 = [-sep, -inc], p2 = [sep, inc];
    som('dadosrola'); const q = jogaDado(c, m, a, lad < 0 ? p1 : p2, org, lado, ROLA); await c.espera(c.calmo ? 0 : 70); jogaDado(c, m, b, lad < 0 ? p2 : p1, [org[0] - lad * lado * 0.4, org[1] + lado * sorteio(0.6, 1.3)], lado, ROLA); void q; await c.ate(ROLA + 90);
    const s = novo('qa-soma', c.raiz, String(a + b)); s.style.left = cx + 'px'; s.style.top = cy - lado * 1.95 + 'px'; c.an(s, [{ transform: 'translate(-50%,-50%) scale(.3)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }], 240, 0, 'cubic-bezier(.3,1.7,.5,1)'); await c.ate(c.calmo ? 900 : 1840);
  });

  /* ---------- carta fechada passando de um para outro; bolha de quem nao tem ---------- */
  Anim.naoTem = el => passa('qa-solta', { solta: true }, async c => {
    const p = meio(el, { x: innerWidth / 2, y: innerHeight * 0.2, w: 40, h: 40 }), baixo = p.y < innerHeight * 0.5, e = novo('qa-bolha' + (baixo ? '' : ' qa-acima'), c.raiz), t = novo('', e, 'Não tem', 'span'), y = p.y + (baixo ? 1 : -1) * ((p.h || 40) / 2 + 5); som('naotem'); e.style.top = y + 'px'; const w = t.offsetWidth, x = limite(p.x, w / 2 + 6, innerWidth - w / 2 - 6); e.style.left = x + 'px'; e.style.setProperty('--bico', p.x - x + 'px');
    c.an(t, [{ transform: 'translate(-50%,0) scale(.3)', opacity: 0 }, { transform: 'translate(-50%,0) scale(1)', opacity: 1 }], 220, 0, 'cubic-bezier(.3,1.6,.5,1)'); c.an(e, [0, -5, 5, -4, 3, 0].map(v => ({ transform: 'translate3d(' + c.px(v) + 'px,0,0)' })), 340, 200, 'linear'); await c.ate(900);
  });
  Anim.passaCarta = (de, para) => passa('qa-solta', { solta: true }, async c => {
    const a = meio(de, { x: innerWidth * 0.2, y: innerHeight * 0.15, w: 40 }), b = meio(para, { x: innerWidth * 0.8, y: innerHeight * 0.15, w: 40 }), L = 84, e = novo('qa-voa', c.raiz), lado = b.x >= a.x ? 1 : -1, meioY = limite(Math.max(a.y, b.y) + innerHeight * 0.2, 90, innerHeight * 0.62), mx = (a.x + b.x) / 2; e.style.width = c.px(L) + 'px'; versoEl(e); som('mostra');
    e.style.transform = t3(b.x, b.y, 0.35, 0); const s0 = 0.35; c.an(e, [{ transform: t3(a.x, a.y, s0 * 0.6, -14 * lado), opacity: 0, easing: 'cubic-bezier(.2,.7,.4,1)' }, { transform: t3(mistura(a.x, mx, 0.55), mistura(a.y, meioY, 0.8), 0.95, -7 * lado), opacity: 1, offset: 0.3, easing: 'cubic-bezier(.3,.3,.6,1)' }, { transform: t3(mistura(mx, b.x, 0.2), meioY, 1.08, 3 * lado), opacity: 1, offset: 0.56, easing: 'cubic-bezier(.5,0,.8,.5)' }, { transform: t3(b.x, b.y, s0, 9 * lado), opacity: 1, offset: 0.95 }, { transform: t3(b.x, b.y, s0 * 0.5, 9 * lado), opacity: 0 }], 1180, 0, 'linear'); await c.ate(c.calmo ? 700 : 1200);
  });

  /* ---------- a carta revelada, so para quem perguntou ---------- */
  Anim.mostra = emFila((carta, nome) => passa('qa-alta qa-veu', { semVel: true, guarda: true }, async c => {
    c.guarda = true; carta = +carta; const q = novo('qa-coluna', c.raiz), t = novo('qa-tit qa-sobe', q, escapa(nome) ? escapa(nome) + ' mostrou' : 'Carta mostrada'), v = viraEl(q, carta, 236), d = novo('qa-dica', q, 'Toque para fechar'); cabe(t, 30, 16); const nasceu = agora(); let fechou = false;
    c.pula = () => { if (agora() - nasceu > 550) { fechou = true; c.acaba(); } }; abertaMostra = { cede() { const falta = 3600 - (agora() - nasceu); setTimeout(() => c.acaba(), Math.max(0, falta)); } };
    c.surge(t, 260, 120); c.mola(v, 'translate3d(0,' + -c.px(330) + 'px,0) rotate(-9deg) scale(.5)', 'none', 480); c.an(v.giro, [{ transform: 'rotateY(180deg)' }, { transform: 'rotateY(180deg)', offset: 0.35 }, { transform: 'rotateY(0deg)' }], 900, 0, 'cubic-bezier(.4,0,.2,1)'); setTimeout(() => { if (!c.fim) som('cartavira'); }, 380); c.an(d, [{ opacity: 0 }, { opacity: 1 }], 300, 1100); await c.segura(12000, true); abertaMostra = null; if (fechou) som('fecha', 0.6);
  }));

  /* ---------- palpite: cena de filme, curta ---------- */
  let ultimoJeito = 0;
  Anim.palpite = emFila(o => passa('qa-filme', {}, async c => {
    const b = +o.b, k = obj(o.o), s = sal(o.s), jeito = ultimoJeito = (ultimoJeito + 1 + Math.floor(Math.random() * 2)) % 3, q = novo('qa-quadro', c.raiz), f = figura(arte(16 + s), q, 'qa-cenario'); novo('qa-penumbra', q); c.palco = q;
    const cab = novo('qa-cab', q); if (o.de != null) rosto(+o.de, cab); const ct = novo('qa-dizer', cab); novo('qa-cima-t', ct, 'Palpite de'); cabe(novo('qa-tit', ct, escapa(o.quem)), 26, 15);
    const mesa = novo('qa-duas', q), c1 = viraEl(mesa, b, 132), c2 = viraEl(mesa, 8 + k, 132), g1 = sorteio(-7, -3), g2 = sorteio(3, 7); c1.style.transform = 'rotate(' + g1 + 'deg)'; c2.style.transform = 'translate3d(0,' + c.px(14) + 'px,0) rotate(' + g2 + 'deg)';
    const tx = novo('qa-frase', q), l1 = novo('qa-tit', tx, nomeDe(b)), l2 = novo('qa-linha', tx, comO(k)), l3 = novo('qa-linha', tx, naS(s) + '?'); cabe(l1, 34, 20); cabe(l2, 20, 14); cabe(l3, 20, 14);
    /* entrada: duas cortinas pretas abrem; o comodo desliza devagar, de um jeito diferente a cada vez */
    const c0 = novo('qa-cortina', c.raiz), cb = novo('qa-cortina qa-deb', c.raiz); [[c0, -1], [cb, 1]].forEach(([e, v]) => c.an(e, [{ transform: 'none' }, { transform: 'translate3d(0,' + v * 101 + '%,0)' }], 420, 60, 'cubic-bezier(.6,0,.2,1)')); [c0, cb].forEach((e, i) => { e.style.transform = 'translate3d(0,' + (i ? 101 : -101) + '%,0)'; }); c.an(q, [{ opacity: 0 }, { opacity: 1 }], 120);
    const J = [['scale(1.22) translate3d(-4%,0,0)', 'scale(1.1) translate3d(3%,0,0)'], ['scale(1.06)', 'scale(1.24)'], ['scale(1.24) translate3d(3%,2%,0)', 'scale(1.1) translate3d(-3%,-1%,0)']][jeito]; c.an(f, [{ transform: J[0] }, { transform: J[1] }], 3600, 0, 'linear'); som('palpite'); c.surge(cab, 300, 260, -16);
    const lado = jeito === 1 ? -1 : 1, entra = (e, v, a, y) => c.an(e, [{ transform: 'translate3d(' + c.px(v * 250) + 'px,' + c.px(60) + 'px,0) rotate(' + v * 24 + 'deg)', opacity: 0 }, { opacity: 1, offset: 0.3 }, { transform: 'translate3d(0,' + c.px(y) + 'px,0) rotate(' + a + 'deg)', opacity: 1 }], 460, 0, 'cubic-bezier(.25,1.3,.45,1)');
    const par = lado > 0 ? [[c1, -1, g1, 0], [c2, 1, g2, 14]] : [[c1, -1, g1, 0], [c2, 1, g2, 14]]; [c1, c2, l1, l2, l3].forEach(e => { e.style.visibility = 'hidden'; }); const ve = e => { e.style.visibility = ''; };
    await c.ate(430); ve(c1); ve(l1); entra(...par[0]); c.surge(l1, 260, 130); som('carta'); await c.ate(950); ve(c2); ve(l2); entra(...par[1]); c.surge(l2, 260, 130); som('carta', 0.9); await c.ate(1500); ve(l3); c.surge(l3, 280); await c.ate(1700); await c.segura(1650);
  }));

  /* ---------- acusacao ---------- */
  const fileira = (c, pai, ks, L) => { const e = novo('qa-tres', pai); return ks.map(k => viraEl(e, k, L)); };
  const frase = (pai, b, k, s, fim) => { const tx = novo('qa-frase', pai), a = [novo('qa-tit', tx, nomeDe(b)), novo('qa-linha', tx, comO(k)), novo('qa-linha', tx, naS(s) + (fim || ''))]; cabe(a[0], 34, 20); cabe(a[1], 20, 14); cabe(a[2], 20, 14); return a; };
  Anim.acusa = emFila(o => passa('qa-tenso', {}, async c => {
    const b = +o.b, k = obj(o.o), s = sal(o.s), q = novo('qa-coluna', c.raiz); c.palco = q; const foco = novo('qa-holofote', c.raiz); c.raiz.insertBefore(foco, q);
    const t = novo('qa-topo', q); cabe(novo('qa-tit', t, escapa(o.quem)), 38, 18); const sub = novo('qa-linha qa-amb', t, 'faz a acusação'), tres = fileira(c, q, [b, 8 + k, 16 + s], 106), fr = frase(q, b, k, s, '!'), tudo = [t, ...tres, ...fr]; tudo.forEach(e => { e.style.visibility = 'hidden'; }); const ve = e => { e.style.visibility = ''; };
    /* a luz da casa falha e cai */
    c.an(c.raiz, [0, 0.55, 0.2, 0.75, 0.4, 1].map(v => ({ opacity: v })), 460, 0, 'linear'); som('acusa'); await c.ate(480); c.clarao(0.95); som('trovao'); ve(t); c.an(t, [{ opacity: 0, transform: 'scale(1.5)' }, { opacity: 1, transform: 'none' }], 300, 60); void sub; c.an(foco, [{ opacity: 0 }, { opacity: 1 }], 600, 200);
    for (let i = 0; i < 3; i++) { await c.ate(1000 + i * 560); ve(tres[i]); ve(fr[i]); tres[i].style.transform = 'rotate(' + [-3, 1, 3][i] + 'deg)'; c.an(tres[i], [{ transform: 'translate3d(0,' + -c.px(40) + 'px,0) rotate(' + [-14, 8, 14][i] + 'deg) scale(2.3)', opacity: 0 }, { opacity: 1, offset: 0.5 }, { transform: 'rotate(' + [-3, 1, 3][i] + 'deg) scale(1)', opacity: 1 }], 260, 0, 'cubic-bezier(.5,0,.9,.6)'); c.surge(fr[i], 240, 200); await c.ate(1000 + i * 560 + 250); c.treme(5, 260); som('carta'); }
    await c.ate(2760); c.clarao(0.6); som('trovao', 0.6); await c.segura(1230);
  }));
  Anim.errou = emFila(o => passa('qa-tenso', {}, async c => {
    const q = novo('qa-coluna', c.raiz); c.palco = q; const b = o.b != null ? +o.b : null, r = b != null ? rosto(b, q, 'qa-enorme') : null, cb = novo('qa-carimbo qa-mau', q), ci = novo('', cb, 'Errou!', 'span'), l = novo('qa-linha', q, (escapa(o.quem) ? escapa(o.quem) + ' está ' : '') + 'fora da disputa'); void ci; cabe(l, 21, 14);
    if (r) c.mola(r, 'scale(.6)', 'none', 380); await c.ate(420); cb.classList.add('qa-on'); c.an(cb, [{ transform: 'rotate(-22deg) scale(3)', opacity: 0 }, { opacity: 1, offset: 0.5 }, { transform: 'rotate(-9deg) scale(1)', opacity: 1 }], 230, 0, 'cubic-bezier(.5,0,.9,.6)'); await c.ate(640); c.treme(7); c.surge(l, 280, 80); await c.segura(2000);
  }));

  /* ---------- envelope ---------- */
  Anim.envelope = emFila(o => passa('qa-alta qa-escuro', {}, async c => {
    const tem = o.b != null && o.o != null && o.s != null, ks = tem ? [+o.b, 8 + obj(o.o), 16 + sal(o.s)] : [null, null, null]; const foco = novo('qa-holofote', c.raiz), q = novo('qa-abre', c.raiz), ROT = ['Quem?', 'Com o quê?', 'Onde?']; c.palco = q;
    const tit = novo('qa-tit qa-pergunta', q, 'O envelope…'), lugar = novo('qa-tres qa-lugares', q), casas = ks.map(() => novo('qa-lugar', lugar)), env = novo('qa-env', q), fe = figura(Anim.pasta + 'envelope.webp', env), ab = figura(Anim.pasta + 'envelope-aberto.webp', env), jan = novo('qa-janela', q); cabe(tit, 34, 18); ab.style.opacity = 0;
    c.an(foco, [{ opacity: 0 }, { opacity: 1 }], 500); c.mola(env, 'translate3d(0,' + c.px(160) + 'px,0) scale(.7)', 'none', 460, 80); c.surge(tit, 300, 250, -12); await c.ate(650); c.an(env, [0, -1.4, 1.6, -2, 2.2, -2.4, 2.4, 0].map(v => ({ transform: 'rotate(' + v + 'deg)' })), 560, 0, 'linear'); await c.ate(1230); som('envelope'); fe.style.opacity = 0; ab.style.opacity = 1; c.an(env, [{ transform: 'scale(1.09)' }, { transform: 'none' }], 320, 0, 'cubic-bezier(.3,1.5,.5,1)'); estilhaco(c, env, '50%', '56%', '#b3261e', 14, 120); c.treme(4, 220);
    for (let i = 0; i < 3; i++) {
      const T = 1560 + i * 1290, v = viraEl(jan, ks[i], 108); v.classList.add('qa-salta'); const w = c.px(108), jr = jan.getBoundingClientRect(), lr = casas[i].getBoundingClientRect(), x0 = jr.width / 2, dx = lr.left + lr.width / 2 - (jr.left + x0), yL = lr.top - jr.top, hc = v.offsetHeight, yE = jr.height, yM = jr.height - c.px(150) - hc / 2, GR = Math.min(1.75, (innerWidth * 0.72) / w); v.style.transform = 'translate3d(' + dx + 'px,' + yL + 'px,0)';
      if (c.pulou) { continue; } v.style.visibility = 'hidden'; await c.ate(T); v.style.visibility = ''; if (tem) tit.textContent = ROT[i]; if (tem) c.an(tit, [{ opacity: 0, transform: 'scale(.8)' }, { opacity: 1, transform: 'none' }], 220); som('carta', 0.8);
      c.an(v, [{ transform: 'translate3d(0,' + yE + 'px,0) scale(.9)', easing: 'cubic-bezier(.2,.7,.3,1)' }, { transform: 'translate3d(0,' + yM + 'px,0) scale(' + GR + ')', offset: 0.36, easing: 'linear' }, { transform: 'translate3d(0,' + (yM - c.px(4)) + 'px,0) scale(' + GR + ')', offset: 0.72, easing: 'cubic-bezier(.5,0,.2,1)' }, { transform: 'translate3d(' + dx + 'px,' + yL + 'px,0) scale(1)' }], 1230, 0, 'linear'); if (tem) { c.an(v.giro, [{ transform: 'rotateY(180deg)' }, { transform: 'rotateY(180deg)', offset: 0.2 }, { transform: 'rotateY(0deg)', offset: 0.46 }, { transform: 'rotateY(0deg)' }], 1230, 0, 'cubic-bezier(.4,0,.4,1)'); setTimeout(() => { if (!c.fim && !c.pulou) som('cartavira'); }, 330 * c.k); }
    }
    await c.ate(1560 + 3 * 1290 + 20); tit.style.visibility = 'hidden'; c.an(env, [{ transform: 'none', opacity: 1 }, { transform: 'translate3d(0,' + c.px(60) + 'px,0) scale(.9)', opacity: 0 }], 260, 0, 'ease-in'); env.style.opacity = 0;
    const ve = novo('qa-veredito', q), cb = novo('qa-carimbo qa-on' + (o.certo ? '' : ' qa-mau'), ve), t = novo('', cb, o.certo ? 'Caso resolvido!' : tem ? 'Caso sem dono' : 'Errou!', 'span'), nm = escapa(o.quem), l = novo('qa-linha', ve, o.certo ? (nm ? nm + ' descobriu tudo' : 'O mistério acabou') : tem ? 'Ninguém descobriu a tempo' : (nm ? nm + ' está ' : '') + 'fora da disputa'); cabe(t, 38, 20); cabe(l, 21, 14); som(o.certo ? 'certo' : 'errado');
    c.an(cb, [{ transform: 'rotate(-16deg) scale(2.6)', opacity: 0 }, { opacity: 1, offset: 0.5 }, { transform: 'rotate(-5deg) scale(1)', opacity: 1 }], 240, 60, 'cubic-bezier(.5,0,.9,.6)'); c.surge(l, 280, 340); await c.espera(290); c.treme(7); if (o.certo) estilhaco(c, ve, '50%', '30%', AMBAR, 16, 190); await c.segura(1500);
  }));

  /* ---------- final ---------- */
  Anim.fim = emFila(o => passa('qa-alta qa-veu qa-final', {}, async c => {
    o = o || {}; const b = o.b != null ? +o.b : null, festa = b != null, tela = novo('qa-papel', c.raiz, null, 'canvas'), q = novo('qa-coluna', c.raiz); if (festa) { const f = novo('qa-holofote', c.raiz); c.raiz.insertBefore(f, tela); c.an(f, [{ opacity: 0 }, { opacity: 1 }], 500); const r = rosto(b, q, 'qa-enorme qa-ouro'); c.mola(r, 'scale(.3) rotate(-14deg)', 'none', 560, 60); } else { const e = novo('qa-env qa-solto', q); figura(Anim.pasta + 'envelope-aberto.webp', e); c.mola(e, 'scale(.5)', 'none', 480); }
    const t = novo('qa-tit', q, o.ganhou ? 'Você desvendou o caso!' : festa ? escapa(o.nome) || nomeDe(b) : 'O mistério venceu!'), l = novo('qa-linha', q, o.ganhou ? 'Parabéns, detetive!' : festa ? 'desvendou o caso' : 'Ninguém desvendou o caso'); cabe(t, 40, 20, 2); cabe(l, 22, 14, 2); c.surge(t, 340, 380, 22); c.surge(l, 300, 620); som(o.ganhou ? 'vitoria' : 'derrota'); const d = novo('qa-dica', q, 'Toque para continuar'); c.an(d, [{ opacity: 0 }, { opacity: 1 }], 300, 1500);
    c.pula = () => { if (agora() - c.t0 > 700) c.acaba(); }; if (festa) confete(c, tela, b, o.ganhou ? 96 : 50); await c.segura(6200, true);
  }));
  const confete = (c, t, b, n) => {
    if (c.calmo) return; const q = Math.min(1.25, window.devicePixelRatio || 1), W = c.W, H2 = c.H; t.width = W * q; t.height = H2 * q; const x = t.getContext('2d'), CO = [CORES[b], AMBAR, '#fff3cf', '#e2402c', '#17b5b8'], ps = Array.from({ length: n }, (_, i) => { const esq = i & 1, a = sorteio(-1.25, -0.75), v = sorteio(0.55, 1.15) * H2 / 620; return { x: esq ? -10 : W + 10, y: H2 * 0.78, vx: Math.cos(a) * v * (esq ? 1 : -1) * 0.8, vy: Math.sin(a) * v, r: sorteio(0, 6), g: sorteio(-0.012, 0.012), f: sorteio(0, 6), w: sorteio(5, 10) * c.u, h: sorteio(8, 15) * c.u, c: CO[i % CO.length], a: sorteio(0, 500) }; }); let antes = 0, idade = 0;
    const passo = h => { if (c.fim || !t.isConnected || document.hidden) return; const dt = antes ? Math.min(40, h - antes) : 16; antes = h; idade += dt; x.setTransform(q, 0, 0, q, 0, 0); x.clearRect(0, 0, W, H2); let vivos = 0; ps.forEach(p => { if (idade < p.a) { vivos++; return; } p.vy += 0.00082 * dt; p.vx *= 1 - 0.0011 * dt; if (p.vy > 0.16) p.vy += (0.16 - p.vy) * 0.02 * dt / 16; p.x += (p.vx + Math.sin(p.f + idade * 0.003) * 0.03) * dt; p.y += p.vy * dt; p.r += p.g * dt; if (p.y > H2 + 20) return; vivos++; x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.scale(1, Math.cos(p.f + idade * 0.008)); x.fillStyle = p.c; x.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); x.restore(); }); if (vivos) requestAnimationFrame(passo); else x.clearRect(0, 0, W, H2); }; requestAnimationFrame(passo);
  };

  /* ---------- abertura: tres cartas no envelope, lacre e cartas para cada um ---------- */
  Anim.reparte = emFila(o => passa('qa-escuro', {}, async c => {
    o = o || {}; const W = c.W, Hh = c.H, u = c.px, mao = (o.mao || []).slice(), alvos = (o.alvos || []).map((e, i, a) => meio(e, { x: W * (i + 0.5) / a.length, y: 40, w: 40 })), q = novo('qa-livre', c.raiz); c.palco = q; const X0 = W / 2, L = 92, yP = Hh / 2 - u(118), yE = Hh / 2 + u(122), lw = u(L), lh = lw * 4 / 3;
    const tit = novo('qa-tit qa-alto', q), dizer = t => { tit.textContent = t; cabe(tit, 33, 17); c.an(tit, [{ opacity: 0, transform: 'translate3d(0,' + u(10) + 'px,0)' }, { opacity: 1, transform: 'none' }], 260); }; tit.style.top = Hh / 2 - u(286) + 'px'; c.an(c.raiz, [{ opacity: 0 }, { opacity: 1 }], 260, 0, 'linear');
    const poe = (e, x, y, s, r) => { e.style.transform = t3(x, y, s, r); return e; }, baralho = (x, y) => { const e = novo('qa-monte', q); e.style.width = lw + 'px'; e.style.height = lh + 'px'; for (let i = 0; i < 3; i++) versoEl(e).style.transform = 'translate3d(' + -i * u(1.6) + 'px,' + -i * u(2.4) + 'px,0)'; return poe(e, x, y); };
    const env = novo('qa-env qa-solto', q), fe = figura(Anim.pasta + 'envelope.webp', env), ab = figura(Anim.pasta + 'envelope-aberto.webp', env); fe.style.opacity = 0; poe(env, X0, yE); const ew = env.offsetWidth, eh = env.offsetHeight;
    if (!c.pulou) {
      const xs = [-1, 0, 1].map(v => X0 + v * u(108)), ms = xs.map(x => baralho(x, yP)), ro = ['Pessoa', 'Objeto', 'Cômodo'].map((t, i) => { const e = novo('qa-linha qa-rot', q, t); e.style.left = xs[i] + 'px'; e.style.top = yP + lh / 2 + u(8) + 'px'; return e; });
      dizer('Uma carta de cada…'); som('reparte'); ms.forEach((m, i) => c.an(m, [{ transform: t3(xs[i], -lh, 1, [-20, 8, 20][i]), opacity: 1 }, { transform: t3(xs[i], yP, 1, 0), opacity: 1 }], 420, i * 90, 'cubic-bezier(.2,1.1,.4,1)')); ro.forEach((e, i) => c.surge(e, 240, 380 + i * 90)); c.an(env, [{ transform: t3(X0, Hh + eh, 1, 6) }, { transform: t3(X0, yE, 1, 0) }], 460, 200, 'cubic-bezier(.2,1.1,.4,1)');
      const jan = novo('qa-corte', q), boca = yE - eh * 0.13; jan.style.height = boca + 'px'; const sobe = ms.map((m, i) => { const e = versoEl(jan); e.classList.add('qa-voa'); e.style.width = lw + 'px'; poe(e, xs[i], yP); e.style.visibility = 'hidden'; return e; });
      for (let i = 0; i < 3; i++) { await c.ate(880 + i * 430); if (c.pulou) break; sobe[i].style.visibility = ''; const py = boca - lh * 0.62; c.an(sobe[i], [{ transform: t3(xs[i], yP - u(7), 1, 0) }, { transform: t3(mistura(xs[i], X0, 0.55), yP - u(46), 1.1, (1 - i) * 9), offset: 0.34, easing: 'cubic-bezier(.4,0,.5,1)' }, { transform: t3(X0, py, 1, 0), offset: 0.66, easing: 'cubic-bezier(.5,0,.8,.6)' }, { transform: t3(X0, boca + lh * 0.62, 0.98, 0) }], 640, 0, 'cubic-bezier(.2,.6,.4,1)'); som('carta'); }
      await c.ate(2330); ro.forEach(e => c.an(e, [{ opacity: 1 }, { opacity: 0 }], 160)); ms.forEach((m, i) => { c.an(m, [{ transform: t3(xs[i], yP, 1, 0) }, { transform: t3(X0, yP, 1, 0) }], 320, 620, 'cubic-bezier(.5,0,.2,1)'); poe(m, X0, yP); });
      /* fecha a aba e carimba o lacre */
      if (!c.pulou) { som('fecha', 0.6); c.an(ab, [{ transform: 'none', opacity: 1 }, { transform: 'scale(1,.8)', opacity: 1, offset: 0.75 }, { transform: 'scale(1,.74)', opacity: 0 }], 190, 0, 'ease-in'); c.an(fe, [{ opacity: 0 }, { opacity: 1 }], 70, 110, 'linear'); } fe.style.opacity = 1; ab.style.opacity = 0; jan.remove(); const cera = novo('qa-cera', env), ca = novo('qa-sinete', env); novo('', ca); if (c.pulou) { cera.remove(); ca.remove(); }
      c.an(cera, [{ transform: 'scale(0)' }, { transform: 'scale(1)' }], 200, 130, 'ease-out'); ca.style.transform = 'translate3d(0,' + -u(260) + 'px,0)'; c.an(ca, [{ transform: 'translate3d(0,' + -u(300) + 'px,0) rotate(12deg)', opacity: 0 }, { transform: 'translate3d(0,' + -u(70) + 'px,0) rotate(0deg)', opacity: 1, offset: 0.45, easing: 'cubic-bezier(.6,0,1,.6)' }, { transform: 'none', opacity: 1, offset: 0.62 }, { transform: 'none', opacity: 1, offset: 0.76, easing: 'ease-in' }, { transform: 'translate3d(0,' + -u(240) + 'px,0) rotate(-8deg)', opacity: 0 }], 760, 160, 'ease-out');
      await c.ate(2330 + 160 + 480); if (!c.pulou) { cera.remove(); som('lacre'); c.treme(8, 300); estilhaco(c, env, '50%', '56%', '#b3261e', 12, 90); dizer('Lacrado!'); } await c.ate(3420); ca.remove();
      const z = meio(o.envelope, { x: X0, y: Hh / 2, w: 40 }); c.an(env, [{ transform: t3(X0, yE, 1, 0), opacity: 1 }, { transform: t3(mistura(X0, z.x, 0.5), yE + u(20), 0.9, -4), opacity: 1, offset: 0.3 }, { transform: t3(z.x, z.y, Math.max(0.12, (z.w || 40) * 1.1 / ew), 0), opacity: 1, offset: 0.9 }, { transform: t3(z.x, z.y, 0.12, 0), opacity: 0 }], 620, 0, 'cubic-bezier(.5,0,.3,1)'); env.style.opacity = 0;
      /* reparte o resto, uma carta para cada um, em rodadas */
      await c.ate(3700); if (!c.pulou && alvos.length) { ms[0].style.visibility = ms[1].style.visibility = 'hidden'; tit.style.top = yP + lh / 2 + u(34) + 'px'; dizer('O resto é repartido'); const T = 24, pas = 1500 / T; for (let i = 0; i < T; i++) { const a = alvos[i % alvos.length], e = versoEl(q); e.classList.add('qa-voa'); e.style.width = lw + 'px'; e.style.opacity = 0; const gi = sorteio(-170, 170); c.an(e, [{ transform: t3(X0, yP, 1, 0), opacity: 1 }, { transform: t3(a.x, a.y, 0.26, gi), opacity: 1, offset: 0.9 }, { transform: t3(a.x, a.y, 0.14, gi), opacity: 0 }], 380, i * pas, 'cubic-bezier(.3,0,.4,1)', 'both'); if (i % 3 === 0) setTimeout(() => { if (!c.fim && !c.pulou) som('carta', 0.45); }, i * pas * c.k); } await c.ate(3700 + 1500); ms.forEach(m => { m.style.visibility = 'hidden'; }); await c.ate(3700 + 1560); }
      ms.forEach(m => m.remove()); [...q.querySelectorAll('.qa-voa')].forEach(e => e.remove()); env.style.visibility = 'hidden'; ro.forEach(e => e.remove());
    }
    /* a minha mao */
    tit.style.top = Hh / 2 - u(286) + 'px'; if (mao.length) { dizer('Suas cartas'); const n = mao.length, lin = n > 3 ? 2 : 1, col = Math.ceil(n / lin), cw = Math.min(n === 4 ? 120 : n > 6 ? 85 : 104, (352 - (col - 1) * 4) / col), ch = cw * 1.645, y0 = Hh / 2 - u((lin * ch + (lin - 1) * 8) / 2) + u(10); mao.forEach((k, i) => { const e = viraEl(q, k, cw), l = Math.floor(i / col), nl = Math.min(col, n - l * col), x = X0 + u((i - l * col - (nl - 1) / 2) * (cw + 4)), y = y0 + u(l * (ch + 8) + ch / 2); e.classList.add('qa-salta'); e.style.transform = t3(x, y, 1, 0); c.an(e, [{ transform: t3(X0, Hh + u(ch), 0.8, 0), opacity: 1 }, { transform: t3(x, y, 1, 0), opacity: 1 }], 420, i * 45, 'cubic-bezier(.2,1.15,.4,1)'); c.an(e.giro, [{ transform: 'rotateY(180deg)' }, { transform: 'rotateY(0deg)' }], 320, 330 + i * 60, 'cubic-bezier(.4,0,.2,1)'); }); som('cartavira'); await c.ate(5900); await c.segura(1480); }
  }));

  Anim.cartaEl = k => cartaEl(k); Anim.limpa = () => { turno++; [...vivas].forEach(c => { c.acaba(); }); fila = Promise.resolve(); return Promise.resolve(); };
})();
