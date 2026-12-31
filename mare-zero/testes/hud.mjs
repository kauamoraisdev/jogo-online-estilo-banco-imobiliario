/* Editor com dedo de verdade: arrastar, desfazer, refazer, aplicar, recarregar, cancelar, rascunho guardado. Perfis, codigo e custo: hud-perfis.mjs. Tamanhos e textos: hud-medidas.mjs. Compra, objetivo e testar: hud-jogo.mjs. */
import { nav, abre } from './ajuda.mjs'; import { TELAS, tela, limpa, CONFERE } from './hud-ajuda.mjs'; import { dedos, placar } from './controles-dedos.mjs';
const URL = '?q=economico' + (process.env.MAPA ? '' : '&blocos'); // MAPA=1 abre o mapa de verdade (bem mais lento por software)
const b = await nav(), R = placar(), t0 = Date.now();
const pos = (pg, id) => pg.evaluate(id => { const c = MZ.J.mod.Hud.caixas.get(id); return [c.cx, c.cy, c.w]; }, id), salvo = pg => pg.evaluate(() => localStorage.getItem('mz-hud')), itens = s => JSON.stringify(JSON.parse(s).perfis.map(p => [p.itens, p.zonas, p.canhoto, p.esc, p.nome]));
const eb = (pg, t) => pg.locator('#edh .eb:visible', { hasText: t }).first().tap(), abreEd = pg => pg.evaluate(() => { window.voltas ??= 0; MZ.J.mod.Editor.abre(() => voltas++); });
async function arrasta(D, pg, id, dx, dy) { const [x, y] = await pos(pg, id); await D.desce(1, x / D.w, y / D.h); for (let i = 1; i <= 6; i++) await D.move(1, (x + dx * i / 6) / D.w, (y + dy * i / 6) / D.h); await D.sobe(1); await pg.waitForTimeout(60); }
const recarrega = async (pg, n) => { await pg.reload(); await pg.waitForSelector('html[data-pronto]', { timeout: 60000 }); await tela(pg, n); };
const perto = (a, b, f = 1.2) => Math.hypot(a[0] - b[0], a[1] - b[1]) < f;
async function editar(n) {
  const [w, h] = TELAS[n], { cx, pg, erros } = await abre(b, { w, h, url: URL, op: { nome: 'Você' } }); await tela(pg, n); const D = await dedos(cx, pg); await pg.evaluate(() => MZ.J.mod.Perfis.Perfis.guarda());
  const s0 = await salvo(pg); await abreEd(pg); const m0 = await pos(pg, 'mira'), g0 = await pos(pg, 'granada'); await arrasta(D, pg, 'mira', -70, -90); const m1 = await pos(pg, 'mira');
  R.ok(n + ': arrastou com o dedo e o salvo nao mudou', Math.hypot(m1[0] - m0[0] + 70, m1[1] - m0[1] + 90) < 14 && await salvo(pg) === s0, m0.map(Math.round) + ' -> ' + m1.map(Math.round));
  await arrasta(D, pg, 'granada', -30, -40); const g1 = await pos(pg, 'granada'); await pg.locator('#edh [aria-label=Desfazer]').tap(); const gu = await pos(pg, 'granada'); await pg.locator('#edh [aria-label=Desfazer]').tap(); const mu = await pos(pg, 'mira'); await pg.locator('#edh [aria-label=Refazer]').tap(); await pg.locator('#edh [aria-label=Refazer]').tap();
  R.ok(n + ': desfazer e refazer', !perto(g1, g0, 8) && perto(gu, g0) && perto(mu, m0) && perto(await pos(pg, 'granada'), g1) && perto(await pos(pg, 'mira'), m1));
  /* tamanho e opacidade pela regua */
  const rg = await pg.locator('.item-ed .rg').first().boundingBox(), v = h > w; await pg.touchscreen.tap(rg.x + rg.width * (v ? .5 : .8), rg.y + rg.height * (v ? .8 : .5)); const t = await pg.evaluate(() => MZ.J.mod.Editor.estado.r.perfis[0].itens.granada.t); R.ok(n + ': regua de tamanho', t > 1.3, t);
  await pg.evaluate(() => { const s = MZ.J.mod.Editor.estado; s.sel = 'atira'; MZ.J.mod.Editor.refaz(); }); await eb(pg, 'Visível'); R.ok(n + ': nao esconde o ultimo tiro', await pg.evaluate(() => MZ.J.mod.Editor.estado.r.perfis[0].itens.atira.v && /atirar/.test(document.querySelector('.ed-m').textContent)));
  await arrasta(D, pg, 'pula', 900, 900); const f = await pg.evaluate(CONFERE).then(() => pg.evaluate(() => fora([document.querySelector('#hud [data-i=pula]')]))); R.ok(n + ': nao sai da area segura', !f.length, f); await pg.locator('#edh [aria-label=Desfazer]').tap();
  await eb(pg, 'Aplicar'); await pg.waitForTimeout(80); if (await pg.locator('.ed-d').count()) await eb(pg, 'Separar para mim').then(() => eb(pg, 'Aplicar')); const s1 = await salvo(pg), fec = await pg.evaluate(() => [MZ.J.mod.Editor.aberto(), voltas, JSON.parse(localStorage['mz-hud']).perfis.map(p => p.rev).join()]); R.ok(n + ': aplicou, fechou e subiu so a revisao dele', !fec[0] && fec[1] === 1 && fec[2] === '1,0,0' && itens(s1) !== itens(s0), fec);
  const p1 = await pg.evaluate(() => { const o = {}; for (const [k, c] of MZ.J.mod.Hud.caixas) o[k] = [c.cx, c.cy, c.w]; return o; }); await recarrega(pg, n); const p2 = await pg.evaluate(() => { const o = {}; MZ.J.mod.Hud.arruma(); for (const [k, c] of MZ.J.mod.Hud.caixas) o[k] = [c.cx, c.cy, c.w]; return o; }); R.ok(n + ': recarregou e ficou igual', JSON.stringify(p1) === JSON.stringify(p2) && await salvo(pg) === s1);
  /* cancelar */
  const D2 = await dedos(cx, pg); await abreEd(pg); await arrasta(D2, pg, 'mira', 60, 60); await eb(pg, 'Cancelar'); await eb(pg, 'Descartar'); R.ok(n + ': cancelar volta ao ultimo salvo', await salvo(pg) === s1 && perto(await pos(pg, 'mira'), p1.mira) && await pg.evaluate(() => !MZ.J.mod.Editor.aberto() && !localStorage['mz-hud-rascunho']));
  /* fechou no meio: o rascunho volta */
  await abreEd(pg); await arrasta(D2, pg, 'mira', 40, 50); const mr = await pos(pg, 'mira'); await recarrega(pg, n); const s2 = await salvo(pg); await abreEd(pg); await eb(pg, 'Continuar'); R.ok(n + ': fechou no meio e o rascunho voltou, sem mexer no salvo', s2 === s1 && perto(await pos(pg, 'mira'), mr) && !perto(mr, p1.mira, 8)); await pg.evaluate(() => MZ.J.mod.Editor.fecha()); await eb(pg, 'Descartar');
  R.ok(n + ': sem erros', !limpa(erros).length, limpa(erros).join(' | '));
}
const g = (f, n) => f.catch(e => { R.ok(n, false, e.message.slice(0, 600)); }); await Promise.all([g(editar('844x390'), 'deitado'), g(editar('em pe 390x844'), 'em pe')]);
R.fim(); console.log(((Date.now() - t0) / 1000).toFixed(0) + ' s'); await b.close();
