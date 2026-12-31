/* Dedos de verdade pelo protocolo do navegador (Input.dispatchTouchEvent). Posicoes em fracao da tela do JOGO (deitada), mesmo com o celular em pe. */
export async function dedos(cx, pg) {
  const c = await cx.newCDPSession(pg), L = new Map(), med = await pg.evaluate(() => ({ W: innerWidth, H: innerHeight, g: document.documentElement.classList.contains('girada') }));
  const w = med.g ? med.H : med.W, h = med.g ? med.W : med.H; let rel = null; // rel: relogio proprio (s) para controlar a velocidade do dedo
  const fis = (x, y) => med.g ? { x: med.W - y, y: x } : { x, y }, pts = () => [...L].map(([id, p]) => ({ id, ...fis(p.x, p.y), radiusX: 8, radiusY: 8, force: 1 }));
  const manda = type => c.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchCancel' || (type === 'touchEnd') ? [] : pts(), ...(rel ? { timestamp: rel } : {}) });
  const D = { c, w, h, girada: med.g,
    relogio(ligado) { rel = ligado ? Date.now() / 1000 : null; }, passa(ms) { if (rel) rel += ms / 1000; },
    desce(id, fx, fy) { L.set(id, { x: fx * w, y: fy * h }); return manda('touchStart'); },
    move(id, fx, fy) { L.set(id, { x: fx * w, y: fy * h }); return manda('touchMove'); },
    sobe(id) { const p = L.get(id); L.delete(id); return c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [{ id, ...fis(p.x, p.y) }], ...(rel ? { timestamp: rel } : {}) }); }, // no protocolo, touchEnd com um ponto solta so aquele dedo
    async tudo() { if (!L.size) return; L.clear(); return manda('touchEnd'); }, cancela() { L.clear(); return manda('touchCancel'); },
    /* centro de um botao em fracao da tela do jogo */
    async botao(b) { const r = await pg.evaluate(b => { const r = document.querySelector(`[data-b="${b}"]`).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, b); return med.g ? [r.y / w, (med.W - r.x) / h] : [r.x / w, r.y / h]; }
  };
  return D;
}
export const placar = () => { let mal = 0; return { ok(t, v, x = '') { if (!v) mal++; console.log(v ? 'OK    ' : 'FALHOU', t, x); return v; }, fim() { console.log(mal ? mal + ' FALHA(S)' : 'TUDO OK'); process.exitCode = mal ? 1 : 0; } }; };
/* tira os bots, para o relogio da partida e deixa meu soldado invencivel num lugar aberto */
export const limpo = pg => pg.evaluate(() => { const { J, Partida } = MZ; for (const [id, a] of [...J.atores]) if (a !== J.eu) J.atores.delete(id); Partida.resta = 9e9; const a = J.eu; a.prote = 1e9; a.pos.set(-22, .02, -6); a.vis.copy(a.pos); a.ant0.copy(a.pos); a.vel.set(0, 0, 0); a.yaw = a.pitch = 0; });
