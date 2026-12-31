/* HUD em 6 telas x 5 modelos: texto cortado, botao fora da area segura, botao em cima de botao ou de informacao, 44 pontos de dedo. Tambem a loja, o placar e todas as janelas do editor em cada tela. */
import { nav, abre } from './ajuda.mjs'; import { TELAS, tela, limpa, CONFERE } from './hud-ajuda.mjs'; import { placar } from './controles-dedos.mjs';
const b = await nav(), R = placar(), t0 = Date.now(), sel = (process.env.TELA || '').split(',').filter(Boolean);
const mete = l => l.length ? l.slice(0, 6).join(' | ') : '';
async function grupo(nomes) {
  const { pg, erros } = await abre(b, { w: 640, h: 360, url: '?q=economico', op: { nome: 'Você' } }); await pg.evaluate(CONFERE);
  await pg.evaluate(() => { window.pv = MZ.J.mod; MZ.Partida.comeca({ modo: 'intervencao', nivel: 'facil' }, [{ id: 'eu', nome: 'Você', eu: true }]); }); await pg.waitForFunction(() => MZ.Partida.fase !== 'contagem', null, { timeout: 60000 }); await pg.evaluate(() => { const { J, Partida: P } = MZ; P.int.tFim = J.t + 9e5; J.eu.grana = 4300; for (const a of J.atores.values()) if (a.tipo === 'bot') a.tipo = 'boneco'; });
  for (const n of nomes) {
    await tela(pg, n);
    /* loja: as 6 abas */
    const l = await pg.evaluate(() => { const C = MZ.J.mod.Compra, o = { txt: [], dedo: [], armas: 0, fora: [] }; if (!C.aberta) C.abre(); C.passo(MZ.Partida.int, MZ.J.eu); const ab = [...document.querySelectorAll('#compra .abas button')], z = document.querySelector('#compra .lista'); for (const x of ab) { x.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 77 })); x.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 77 })); o.armas += [...z.children].filter(e => !e.hidden).length; o.txt.push(...textos('#compra')); o.dedo.push(...dedo([...document.querySelectorAll('#compra button')])); } o.fora = fora([...document.querySelectorAll('#compra .cb button,#compra .abas,#compra .esqd,#compra .eq')]); o.vaza = z.scrollHeight - z.clientHeight; C.fecha(); return o; });
    R.ok(n + ': loja com as 12 armas, sem corte e no dedo', l.armas === 12 && !l.txt.length && !l.dedo.length && !l.fora.length, mete([...l.txt, ...l.dedo, ...l.fora]));
    /* 5 modelos com tudo aceso */
    const m = await pg.evaluate(() => {
      const { Hud, Perfis: P } = MZ.J.mod, mal = [], h = document.querySelector('#hud'); Hud.edita = true;
      for (const [k] of P.MODELOS) for (const x of ['', 'contraste']) { const p = P.doModelo(k); MZ.J.op.contraste = !!x; Hud.perfil = p; Hud.arruma(); Hud.amostra(); for (const id of P.ORDEM) Hud.EL[id].style.display = p.itens[id].v ? '' : 'none'; const ids = P.ORDEM.filter(id => p.itens[id].v && Hud.caixas.has(id)), bt = ids.filter(id => P.ITENS[id].t), e = id => Hud.EL[id];
        mal.push(...textos('#hud').map(s => k + ' ' + s), ...fora(ids.map(e)).map(s => k + ' fora da area ' + s), ...dedo(bt.filter(i => i !== 'armas' && i !== 'granadas').map(e)).map(s => k + ' dedo ' + s), ...dedo([...e('armas').querySelectorAll('button')]).map(s => k + ' dedo ' + s));
        /* quem so informa conta pelo que aparece (com os textos que saem da caixa); dois botoes contam pela area do dedo */
        const so = c => ({ ...c, mw: c.w, mh: c.h }), cheio = x => { let r = x.getBoundingClientRect(); r = { left: r.left, top: r.top, right: r.right, bottom: r.bottom }; if (x.dataset.i === 'municao' || x.dataset.i === 'vida') for (const f of x.querySelectorAll('b,small,span')) { const q = f.getBoundingClientRect(); if (!q.width) continue; r.left = Math.min(r.left, q.left); r.top = Math.min(r.top, q.top); r.right = Math.max(r.right, q.right); r.bottom = Math.max(r.bottom, q.bottom); } r.width = r.right - r.left; r.height = r.bottom - r.top; return r; };
        const cx = ids.map(id => { const r = cheio(e(id)), t = P.ITENS[id].t, g = Math.max(r.width, t ? 44 : 0), a = Math.max(r.height, t ? 44 : 0); return { id, r: !!P.ITENS[id].r, cx: r.left + r.width / 2, cy: r.top + r.height / 2, w: r.width, h: r.height, mw: g, mh: a, t }; }); for (let i = 0; i < cx.length; i++) for (let j = i + 1; j < cx.length; j++) if (cx[i].t && cx[j].t ? P.bate(cx[i], cx[j], -1.5) : P.bate(so(cx[i]), so(cx[j]), -1.5)) mal.push(k + ' ' + cx[i].id + ' sobre ' + cx[j].id); }
      MZ.J.op.contraste = false; Hud.edita = false; Hud.perfil = null; for (const id of P.ORDEM) Hud.EL[id].style.display = ''; Hud.esquece(); Hud.arruma(); return mal; });
    R.ok(n + ': 5 modelos sem corte, na area e sem sobrepor', !m.length, mete(m));
    /* placar de 5 contra 5 e avisos longos */
    const pl = await pg.evaluate(async () => { const { C, J, E } = MZ; C.placar = true; for (let i = 0; i < 12; i++) MZ.Partida.int.historico.push(['transmitida', 'interrompida', 'eliminados', 'tempo'][i % 4] && { ...(MZ.Partida.int.historico[0] || {}), v: i % 2, m: 'transmitida' }); J.mod.passoHud(.016); const o = [...textos('#placar'), ...fora([document.querySelector('#placar')])]; MZ.Partida.int.historico.length = 0; C.placar = false; J.mod.passoHud(.016); return o; });
    R.ok(n + ': placar sem corte', !pl.length, mete(pl));
    /* editor: painel, cada controle escolhido, 4 janelas e uma pergunta */
    const ed = await pg.evaluate(() => { const E = MZ.J.mod.Editor, mal = [], bs = s => [...document.querySelectorAll(s)], toc = e => { for (const t of ['pointerdown', 'pointerup']) e.dispatchEvent(new PointerEvent(t, { bubbles: true, pointerId: 78 })); }, ve = (q, d = '') => mal.push(...textos('#edh ' + d).map(s => q + ' ' + s), ...dedo(bs('#edh ' + d + ' button')).map(s => q + ' dedo ' + s), ...fora(bs('#edh .ed-p,#edh .cxd,#edh .fb,#edh .cartao')).map(s => q + ' fora ' + s));
      const fecha = () => { for (let i = 0; i < 4 && E.aberto(); i++) { E.fecha(); const d = bs('.ed-d .eb').find(e => /Descartar/.test(e.textContent)); if (d) toc(d); } }; E.abre(); ve('painel'); toc(bs('.ed-p .geral .eb')[0]); for (const k of [0, 1, 2, 3]) { toc(bs('.ed-f .abas button')[k]); ve('janela ' + k, '.ed-f'); } toc(bs('.ed-f .abas button')[0]); toc(bs('.cartao .l .eb')[1]); ve('pergunta', '.ed-d'); toc(bs('.ed-d .eb').pop()); toc(bs('.fb .st')[0]);
      const P = MZ.J.mod.Perfis, s = E.estado; for (const id of P.ORDEM) if (MZ.J.mod.Hud.caixas.has(id)) { s.sel = id; E.refaz(); ve('escolhido ' + id); } E.modo('zonas'); ve('zonas'); E.modo('itens'); fecha(); if (E.aberto()) mal.push('editor nao fechou'); return mal; });
    R.ok(n + ': editor inteiro sem corte e no dedo', !ed.length, mete(ed));
  }
  R.ok('sem erros na pagina', !limpa(erros).length, mete(limpa(erros)));
}
const l = sel.length ? Object.keys(TELAS).filter(k => sel.some(s => k.includes(s))) : Object.keys(TELAS); await Promise.all([l.filter((_, i) => i % 2 === 0), l.filter((_, i) => i % 2)].filter(x => x.length).map(x => grupo(x).catch(e => R.ok('grupo ' + x, false, e.message.slice(0, 500)))));
R.fim(); console.log(((Date.now() - t0) / 1000).toFixed(0) + ' s'); await b.close();
