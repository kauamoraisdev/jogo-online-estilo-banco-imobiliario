/* Um celular que joga sozinho tocando nos botoes de verdade. Tudo passa pela tela, nada direto no motor. */
import { dorme } from './ajuda.mjs';
const sorte = n => Math.floor(Math.random() * n);
export const digita = async (pg, id, t) => { await pg.tap('#' + id); await pg.keyboard.press('ControlOrMeta+A'); await pg.keyboard.press('Backspace'); await pg.keyboard.type(t, { delay: 15 }); };
export const cria = async (pg, nome) => { await digita(pg, 'nome', nome); await pg.tap('#criar'); await pg.waitForSelector('#cod'); return (await pg.textContent('#cod')).trim(); };
export const entra = async (pg, nome, cod) => { await digita(pg, 'nome', nome); await digita(pg, 'codigo', cod.toLowerCase()); await pg.tap('#entrar'); };
export const estado = pg => pg.evaluate(() => { const X = QF.X, V = QF.V; return X && { dono: QF.dono, adm: X.adm, e: X.e, lobby: X.lobby?.js.map(p => p.nome + (p.bot ? '*' : '')), fase: V?.fase, fs: V?.fs, ne: V?.ne, vez: V?.vez, quem: V?.quem, eu: V?.eu, mao: V?.mao, pos: V && JSON.stringify(V.pos), js: V?.js.map(p => p.nome + (p.bot ? '*' : '') + (p.fora ? '-' : '') + (p.elim ? '!' : '')), aus: X.aus, ocupado: QF.ocupado, hist: V?.hist.length, venc: V?.venc }; });
/* faz uma jogada se for a vez deste celular; devolve o que fez. acusa: 'certo' usa o envelope do dono (so para acabar logo), 'errado' erra de proposito */
export async function joga(pg, { acusa, duplo } = {}) {
  const v = await pg.evaluate(() => { const V = QF.V; return V && !QF.ocupado && V.quem === V.eu && V.eu >= 0 ? V.fase : null; }).catch(() => null); if (!v) return null;
  const toca = async s => { const l = pg.locator(s), n = await l.count(); if (!n) return false; const e = l.nth(sorte(n)); await e.scrollIntoViewIfNeeded({ timeout: 2000 }).catch(() => {}); await e.tap({ timeout: 2500 }); return true; };
  try {
    if (acusa && ['vez', 'palpite', 'depois'].includes(v)) { if (await pg.locator('#folha:not([hidden]) header .red').count()) { await pg.tap('#folha header .red'); await dorme(350); } await pg.tap('#acao #acusar'); await pg.waitForSelector('#dar'); await dorme(350); for (const k of acusa) await pg.tap(`.grade [data-k="${k}"]`); await pg.tap('#dar'); await pg.waitForSelector('#sim'); await dorme(350); await pg.tap('#sim'); return 'acusar'; }
    if (v === 'vez') { const b = await pg.locator('#acao #palpitar').count() ? '#acao #palpitar' : '#acao #rolar'; if (duplo && b.endsWith('rolar')) { const q = await pg.locator(b).boundingBox(); await pg.touchscreen.tap(q.x + 20, q.y + 20); await pg.touchscreen.tap(q.x + 20, q.y + 20); return 'rolar 2x'; } await toca(b); if (b.endsWith('palpitar')) await daPalpite(pg, toca); return b; }
    if (v === 'anda') { if (!await toca('#acao .corre [data-sala]')) { const q = await pg.evaluate(() => { const r = document.querySelector('.qa-tab')?.getBoundingClientRect(), I = Mapa.img, p = document.querySelector('#palco').getBoundingClientRect(), l = (QF.alcance?.casas || []).map(([c, l]) => [r.left + (I.x0 + c * I.dx) * r.width / I.w, r.top + (I.y0 + l * I.dy) * r.height / I.h]).filter(([x, y]) => x > p.left + 60 && x < p.right - 60 && y > p.top + 60 && y < p.bottom - 20); return l[l.length - 1]; }); if (q) { const fs = await pg.evaluate(() => QF.X.S.fs); await pg.touchscreen.tap(...q); await dorme(900); if (await pg.evaluate(() => QF.X.S.fs) === fs) await toca('#acao #ficar'); return 'casa'; } await toca('#acao #ficar'); } return 'anda'; }
    if (v === 'palpite') { if (!await pg.locator('#dar').count()) await toca('#acao #palpitar'); await daPalpite(pg, toca); return 'palpite'; }
    if (v === 'responde') { if (!await pg.locator('.pega').count()) await toca('#acao #responder'); await dorme(350); await toca('.pega'); return 'mostra'; }
    if (v === 'depois') { await toca('#acao #encerrar'); return 'fim'; }
  } catch (e) { return 'FALHA ' + v + ' ' + e.message.split('\n').slice(0, 3).join(' ').slice(0, 220); }
}
const daPalpite = async (pg, toca) => { await pg.waitForSelector('#dar', { timeout: 2500 }); await dorme(350); for (const [a, z] of [[0, 8], [8, 16]]) { const k = a + sorte(z - a); const e = pg.locator(`.grade [data-k="${k}"]`); await e.scrollIntoViewIfNeeded(); await e.tap({ timeout: 2500 }); } await pg.tap('#dar', { timeout: 2500 }); };
/* fecha cartoes de cena que esperam toque (a carta mostrada) */
export const fechaCena = pg => pg.evaluate(() => { const V = QF.V; return QF.ocupado && document.querySelector('.cn-fecha, [data-fecha]')?.click(); }).catch(() => {});
