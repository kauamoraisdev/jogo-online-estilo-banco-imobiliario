// node testes/som.js  -> mede cada som em OfflineAudioContext e confere o uso ao vivo
const { chromium } = require('playwright'), path = require('path');
const arq = path.join(__dirname, '../som.js');
let falhas = 0;
const ok = (c, m) => { if (!c) falhas++; console.log((c ? 'ok    ' : 'FALHA ') + m); };
(async () => {
  const nav = await chromium.launch();
  const cx = await nav.newContext();
  await cx.route('**/*', r => r.fulfill({ contentType: 'text/html', body: '<button style="width:200px;height:200px">x</button>' }));
  const abre = async (antes) => {
    const p = await cx.newPage(); p.erros = [];
    p.on('pageerror', e => p.erros.push(e.message));
    if (antes) await p.addInitScript(antes);
    await p.goto('http://jogo.teste/'); await p.addScriptTag({ path: arq });
    return p;
  };
  const p = await abre();
  const med = await p.evaluate(async () => {
    const T = 44100, R = {};
    const mede = (b) => {
      const x = b.getChannelData(0); let pico = 0, fim = 0, ini = 0, nan = 0;
      for (let i = 0; i < x.length; i++) { const a = Math.abs(x[i]); if (a !== a) nan++; if (a > pico) pico = a; if (a > 0.001) { fim = i; if (!ini) ini = i; } }
      let forte = 0; const J = 4410;
      for (let i = 0; i + J <= x.length; i += J / 2) { let s = 0; for (let j = 0; j < J; j++) s += x[i + j] ** 2; forte = Math.max(forte, Math.sqrt(s / J)); }
      return { pico, dur: fim / T, ini: ini / T, forte, nan, ultimo: Math.abs(x[x.length - 1]) };
    };
    // fone=true imita alto-falante de celular (corta graves)
    const rende = (dur, f, fone) => { const c = new OfflineAudioContext(1, dur * T, T); let d = c.destination;
      if (fone) { d = c.createBiquadFilter(); d.type = 'highpass'; d.frequency.value = 400; d.connect(c.destination); }
      f(c, Som._.mesa(c, d)); return c.startRendering(); };
    for (const n of Som.nomes) {
      R[n] = mede(await rende(4.5, (c, m) => Som._.desenha(c, m, n, 0.01, 1, 0)));
      R[n].fone = mede(await rende(4.5, (c, m) => Som._.desenha(c, m, n, 0.01, 1, 0), true)).forte;
    }
    const caos = mede(await rende(4.5, (c, m) => ['vitoria','hotel','falencia','prisao','compra','grupo','dado','demole','saida','constroi'].forEach(n => Som._.desenha(c, m, n, 0.01, 1.5, 0))));
    const t0 = performance.now(), fita = await Som._.gravaMusica(), ms = performance.now() - t0;
    const mus = mede(await rende(43, (c, m) => { const s = c.createBufferSource(), g = c.createGain(); g.gain.value = Som._.VOL_MUSICA; s.buffer = fita; s.loop = true; s.connect(g); g.connect(m); s.start(); }));
    const x = fita.getChannelData(0); let d = 0; for (let i = 1; i < x.length; i++) d = Math.max(d, Math.abs(x[i] - x[i - 1]));
    return { R, caos, mus, ms, seg: fita.duration, emenda: Math.abs(x[0] - x[x.length - 1]), salto: d };
  });
  const f = (n) => n.toFixed(3);
  for (const [n, m] of Object.entries(med.R)) {
    ok(m.pico > 0.05 && m.pico < 1 && m.forte > 0.01 && !m.nan && m.dur > 0.03 && m.dur < 4 && m.ultimo < 1e-4,
      `${n.padEnd(9)} pico ${f(m.pico)}  dura ${f(m.dur)}s  rms ${f(m.forte)}  no celular ${f(m.fone)}`);
  }
  ok(med.caos.pico < 1 && !med.caos.nan, `10 sons juntos com forca 1.5: pico ${f(med.caos.pico)}`);
  ok(med.mus.pico > 0.02 && med.mus.pico < 0.25, `musica: loop ${f(med.seg)}s, pico ${f(med.mus.pico)}, rms ${f(med.mus.forte)}, gravada em ${med.ms | 0}ms`);
  ok(med.emenda <= med.salto, `emenda do loop ${med.emenda.toFixed(4)} (maior passo normal ${med.salto.toFixed(4)})`);

  // ao vivo
  // (evaluate do Playwright ja conta como toque, entao isto roda dentro do HTML da pagina)
  const p0 = await cx.newPage();
  await p0.route('**/*', r => r.fulfill({ contentType: 'text/html', body: '<script>' + require('fs').readFileSync(arq, 'utf8') + "</script><script>Som.musica(true); Som.toca('dado'); Som.libera(); window.semToque = !Som._.estado().ctx</script>" }));
  await p0.goto('http://jogo.teste/');
  await p.evaluate(() => Som.musica(true));
  ok(await p0.evaluate(() => window.semToque === true), 'sem toque nao cria AudioContext');
  await p.evaluate(() => document.querySelector('button').addEventListener('click', () => { Som.libera(); Som.toca('clique'); window.v1 = Som._.estado().vozes; }, { once: true }));
  await p.click('button');
  await p.waitForFunction(() => Som._.estado().musica, null, { timeout: 15000 });
  ok(true, 'primeiro toque libera e a musica comeca');
  const vivo = await p.evaluate(async () => {
    const dorme = (m) => new Promise(r => setTimeout(r, m)), E = Som._.estado, o = {};
    const real = E().ctx; o.estado = real.state;
    await dorme(300); o.normal = E().bus; Som.toca('compra'); await dorme(350); o.baixa = E().bus;
    for (const n of Som.nomes.concat(Som.nomes)) { Som.toca(n); await dorme(4); } o.vozes = E().vozes;
    Som.toca('naoexiste'); Som.toca('toString'); Som.toca('dado', NaN);
    await dorme(900); for (let i = 0; i < 4; i++) { Som.toca('passo'); await dorme(120); } o.sobe = E().passos;
    await dorme(900); Som.toca('passo'); o.zera = E().passos;
    await dorme(4500); o.sobra = E().vozes; o.volta = E().bus;
    // interrompido: resume falha uma vez, depois funciona
    await real.suspend(); Object.defineProperty(real, 'state', { configurable: true, get: () => 'interrupted' });
    real.resume = () => Promise.reject(new Error('x'));
    Som.libera(); Som.toca('dado'); o.mesmo = E().ctx === real; await dorme(1600); Som.libera(); await dorme(400);
    o.novo = E().ctx !== real && E().ctx.state; o.musicaVoltou = E().musica;
    Object.defineProperty(E().ctx, 'currentTime', { configurable: true, get: () => 5 }); const c2 = E().ctx;
    Som.libera(); await dorme(800); Som.libera(); await dorme(300); o.parado = E().ctx !== c2 && E().ctx.state;
    Som.mudo = true; o.semMusica = !E().musica; Som.toca('dado'); o.mudas = E().vozes; o.guardou = localStorage.getItem('qp-mudo');
    return o;
  });
  ok(vivo.estado === 'running' && vivo.baixa < vivo.normal * 0.5 && Math.abs(vivo.volta - vivo.normal) < 0.02, `musica abaixa e volta: ${f(vivo.normal)} > ${f(vivo.baixa)} > ${f(vivo.volta)}`);
  ok(vivo.vozes <= 10 && vivo.vozes > 5 && vivo.sobra === 0, `limite de vozes: ${vivo.vozes}, depois ${vivo.sobra}`);
  ok(vivo.sobe === 3 && vivo.zera === 0, 'passo sobe e recomeca');
  ok(vivo.mesmo && vivo.novo === 'running' && vivo.musicaVoltou, "'interrupted' preso (simulado): recria e a musica volta");
  ok(vivo.parado === 'running', 'relogio parado (simulado): recria');
  ok(vivo.semMusica && vivo.mudas === 0 && vivo.guardou === '1', 'mudo cala tudo e guarda');
  ok(!p.erros.length, 'sem erros na pagina ' + p.erros);
  const p2 = await abre(); ok(await p2.evaluate(() => Som.mudo === true), 'mudo lembrado ao reabrir');
  const p3 = await abre(() => { delete window.AudioContext; delete window.webkitAudioContext; delete window.OfflineAudioContext; Object.defineProperty(window, 'localStorage', { get() { throw new Error('bloqueado'); } }); });
  await p3.click('button');
  await p3.evaluate(() => { Som.libera(); Som.musica(true); Som.mudo = false; Som.nomes.forEach(n => Som.toca(n)); });
  ok(!p3.erros.length, 'sem audio e sem localStorage nada quebra ' + p3.erros);
  await nav.close();
  console.log(falhas ? falhas + ' falha(s)' : 'tudo certo'); process.exit(falhas ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
