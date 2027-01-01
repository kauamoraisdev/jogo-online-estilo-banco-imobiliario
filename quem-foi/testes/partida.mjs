/* Partida inteira contra maquinas, so tocando na tela: da tela inicial ate comecar a segunda.  node testes/partida.mjs [mesa]
   mesa de 3: a pessoa acerta a acusacao (o robo olha o envelope so para escolher o que tocar) | de 5: erra, assiste e a maquina acaba | de 8: joga ate o fim natural, sem acusar */
import { nav, servidor, celular, conta, dorme, mede, FORA } from './ajuda.mjs'; import { digita, estado, joga, fechaCena } from './jogador.mjs';
const so = +process.argv[2] || 0, diz = conta(), srv = await servidor(8464), b = await nav();
const casos = [{ mesa: 3, w: 320, h: 568, fim: 'certo' }, { mesa: 5, w: 390, h: 844, fim: 'errado' }, { mesa: 8, w: 360, h: 640, fim: 'natural' }].filter(c => !so || c.mesa === so);
const roda = async ({ mesa, w, h, fim }) => {
  const T = `mesa de ${mesa} em ${w}x${h}`, c = await celular(b, srv, { dpr: 1, w, h }), pg = c.pg, t0 = Date.now(), seg = () => Math.round((Date.now() - t0) / 1000) + ' s', feitos = {}, falhas = []; globalThis.__folhas = [];
  const foto = n => pg.screenshot({ path: `${FORA}/partida-${mesa}-${n}.png` }).catch(() => {}), E = () => estado(pg), ate = async (f, t = 20000) => { const z = Date.now() + t; for (;;) { const r = await f().catch(() => null); if (r) return r; if (Date.now() > z) return false; await dorme(150); } };
  await digita(pg, 'nome', 'Ana'); await pg.tap('#solo'); await dorme(400); await pg.tap('#c' + (mesa - 1)); const L = await ate(async () => { const e = await E(); return e?.lobby?.length === mesa && e.lobby; }); diz(!!L, T + ': sala com as maquinas certas', L); await dorme(400); await foto('espera');
  const comeca = async () => { const e = pg.getByRole('button', { name: /Abrir o caso|Começar/ }).first(); await e.scrollIntoViewIfNeeded(); await e.tap(); return ate(async () => (await E())?.fase && !(await E()).ocupado, 40000); };
  diz(await comeca(), T + ': a partida abre depois de repartir as cartas'); let e = await E(); diz(e.js.length === mesa && e.mao.length >= 3, T + ': mao', e.mao.length + ' cartas');
  const env = await pg.evaluate(() => QF.X.S.env), mau = env && [(env[0] + 1) % 8, 8 + (env[1] - 8 + 1) % 8, 16 + (env[2] - 16 + 1) % 11]; const lim = Date.now() + (fim === 'natural' ? 1500 : 900) * 1000; let parado = Date.now(), ult = '', travou = null, acusou = false, minhas = 0;
  const avisos = { chegou: 0 }; let ocioso = 0;
  while (Date.now() < lim) {
    e = await E(); if (e.fase === 'fim') break; const k = e.fs + '/' + e.ne; if (k !== ult) { ult = k; parado = Date.now(); } if (Date.now() - parado > 75000) { travou = e; await foto('travou'); break; }
    /* de vez em quando abre o bloco durante a vez dos outros, como gente faz: tem de avisar quando a vez chega */
    if (e.quem !== e.eu && !e.ocupado && Math.random() < .04 && await pg.locator('#folha[hidden]').count()) { await pg.tap('#b-bloco', { timeout: 1500 }).catch(() => {}); ocioso++; }
    if (await pg.locator('#folha:not([hidden]) .chegou').count()) { if (!avisos.chegou) { await dorme(300); await foto('chegou'); const m = await mede(pg); diz(!m.length, T + ': folha com o aviso da vez cabe na tela', m); } avisos.chegou++; await pg.tap('#folha .chegou', { timeout: 2000 }).catch(x => falhas.push('chegou ' + x.message.slice(0, 200))); await dorme(300); }
    const quer = !acusou && minhas >= 2 ? (fim === 'certo' ? env : fim === 'errado' ? mau : null) : null, r = await joga(pg, { acusa: quer, duplo: true });
    if (r) { const n = r.split(' ')[0]; feitos[n] = (feitos[n] || 0) + 1; if (r.startsWith('FALHA')) falhas.push(r); if (n === 'fim') minhas++; if (n === 'acusar') { acusou = true; await dorme(2500); await foto('acusou'); } } await fechaCena(pg); await dorme(120);
  }
  console.log('   ', T, seg(), JSON.stringify(feitos), 'bloco aberto', ocioso, 'x, aviso da vez', avisos.chegou, 'x, palpites', (await E()).hist);
  diz(!travou, T + ': a partida nunca fica parada', travou && { fase: travou.fase, quem: travou.quem, eu: travou.eu, ocupado: travou.ocupado }); e = await E(); diz(e.fase === 'fim', T + ': chega ao fim', e.fase); const foi = e.js[e.venc] || 'ninguem';
  diz(fim === 'certo' ? e.venc === e.eu : e.venc !== e.eu, `${T}: fim esperado (${fim})`, 'venceu: ' + foi); diz(!falhas.length, T + ': nenhum toque falhou', falhas.slice(0, 4)); diz(!globalThis.__folhas.length, T + ': palpites nunca cobriram a minha vez', globalThis.__folhas);
  diz(await ate(async () => await pg.locator('#denovo').count() && !(await pg.evaluate(() => QF.ocupado)), 30000), T + ': resultado com jogar de novo'); await dorme(700); await foto('fim'); const m = await mede(pg); diz(!m.length, T + ': resultado cabe na tela', m);
  await pg.tap('#denovo').catch(x => falhas.push(x.message)); diz(await ate(async () => (await E())?.lobby?.length === mesa), T + ': jogar de novo volta para a espera com a mesa toda', (await E())?.lobby);
  diz(await comeca(), T + ': segunda partida abre'); const n = await pg.evaluate(() => QF.X.S.env); e = await E(); diz(e.fase !== 'fim' && e.hist === 0 && e.js.length === mesa && e.js.every(x => !/[-!]$/.test(x)), T + ': segunda partida limpa', `envelope ${env} e depois ${n}`); await foto('segunda');
  const er = [...new Set(c.erros)]; diz(!er.length, T + ': sem erro na pagina', er.slice(0, 6)); await pg.close();
};
for (const c of casos) await roda(c).catch(x => diz(false, `mesa de ${c.mesa}: o teste quebrou`, x.message.slice(0, 600)));
diz.fim(); await b.close(); srv.fecha(); process.exit();
