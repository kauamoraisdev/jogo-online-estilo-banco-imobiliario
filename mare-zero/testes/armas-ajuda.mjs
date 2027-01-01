/* Relogio na mao do teste: cada quadro anda 1/60 s so quando o teste manda. Usado por testes/armas.mjs.  Dono: mz-arte-armas */
import { nav, abre } from './ajuda.mjs'; export { nav };
export async function abreArmas(b, { q = 'economico', w = 844, h = 390 } = {}) {
  const { pg, erros, cx } = await abre(b, { w, h, dpr: 1, url: `?q=${q}&solo&acabamentos`, espera: 150000 }); await pg.waitForFunction(() => window.MZ && MZ.J.eu && MZ.Partida.fase === 'jogando', null, { timeout: 60000 });
  await pg.evaluate(() => {
    const { J, C, Partida } = MZ, v = { ...C }; window.F = { f: null, t: performance.now() + 50, o: {} }; window.requestAnimationFrame = f => { F.f = f; return 1; };
    for (const k of ['atira', 'atirou', 'mira', 'recarrega', 'inspeciona', 'x', 'z', 'troca', 'granada', 'granadaSeg', 'pula', 'agacha']) Object.defineProperty(C, k, { get() { return k in F.o ? F.o[k] : v[k]; }, set(n) { if (['atirou', 'recarrega', 'inspeciona', 'granada', 'pula'].includes(k) && !n) delete F.o[k]; if (k === 'troca' && n === null) delete F.o.troca; v[k] = n; }, configurable: true });
    F.limpa = () => { const e = J.eu; for (const a of J.atores.values()) if (a !== e) { a.vivo = false; a.tMorte = J.t; a.pos.set(0, -50, 0); a.tNasce = J.t + 999; } e.vivo = true; e.vida = 100; e.prote = 0; Partida.fim = J.t + 500; if (F.pos) { e.pos.set(...F.pos); e.ant0.copy(e.pos); e.vel.set(0, 0, 0); } };
    F.anda = (s, des = false, cada) => { const n = Math.max(1, Math.round(s * 60)), p = J.palco; if (!des) J.palco = () => {}; for (let i = 0; i < n; i++) { F.limpa(); F.t += 1000 / 60; const f = F.f; F.f = null; MZ.Desempenho.teto = 0; /* sem o limite de 30 do Economico: cada passo e um quadro */ f(F.t); cada?.(); } J.palco = p; };
    F.arma = async (k, s) => { const e = J.eu; if (s !== undefined) (J.op.skins ??= {})[k] = s; let i = e.kit.indexOf(k); if (i < 0) { i = 0; e.kit[0] = k; } e.mun[k] ??= { pente: 30, reserva: 90 }; F.o.troca = i; F.anda(.1); for (let n = 0; n < 80 && !(MZ.Arma1p.atual?.k === k && MZ.Arma1p.atual?.skin === (s || '')); n++) { await new Promise(r => setTimeout(r, 40)); F.anda(.05); } F.anda(1.2); return MZ.Arma1p.atual?.k + '|' + (MZ.Arma1p.atual?.skin || ''); };
    F.pos = [1.5, 0, -15.5]; J.eu.yaw = .6; J.eu.pitch = 0;
  });
  return { pg, erros, cx, ev: (f, ...a) => pg.evaluate(f, ...a) };
}
