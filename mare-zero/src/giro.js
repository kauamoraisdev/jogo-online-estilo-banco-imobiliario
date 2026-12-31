/* Giroscopio: mirar inclinando o celular. Dono: mz-controles.
   J.op.giro = 0 desligado | 1 sempre | 2 so mirando.  J.op.sensGiro = sensibilidade (padrao 1).
   PARA O MENU: basta mudar J.op.giro e chamar salvaOp() dentro do toque do jogador: no iPhone (e no Chrome novo) a pergunta de permissao aparece sozinha.
   Para saber o resultado: const r = await Giro.pede()  -> 'ok' | 'negado' | 'sem-sensor' | 'pedir' ; texto pronto em Giro.texto(r). Mudou depois: evento 'giro' {estado}.
   Conta: usa a VELOCIDADE de giro (nao o angulo), por isso nao tem bussola, nao foge e nao da salto ao ligar. */
import { E, J } from './base.js';
import { T } from './tela.js';
const DM = window.DeviceMotionEvent, precisa = typeof DM?.requestPermission === 'function', RAD = Math.PI / 180;
const FORCA = 2;       // giro da visao para cada grau do celular, com sensibilidade 1 e sem mira
const TREMOR = .035;   // rad/s: abaixo disso e tremor da mao; encolhe na hora, sem media (media daria atraso)
const VELHO = 120;     // ms sem leitura nova = parado
let wx = 0, wy = 0, tU = -1e9, ouvindo = false, espera = null;
export const Giro = {
  y: 0, p: 0,          // radianos a girar neste quadro (jogador.js usa)
  estado: !DM ? 'sem-sensor' : precisa ? 'pedir' : 'ok', ordem: 0,
  texto: r => ({ ok: 'Giroscópio ligado', negado: 'O aparelho não deixou usar o sensor. Libere em Ajustes do navegador, em Movimento e orientação.', 'sem-sensor': 'Este aparelho não tem giroscópio', pedir: 'Toque para liberar o giroscópio' })[r || Giro.estado],
  async pede() {
    if (!DM) return muda('sem-sensor');
    if (precisa) { let r; try { r = await DM.requestPermission(); } catch { return muda('pedir'); } if (r !== 'granted') return muda('negado'); }
    muda('ok'); ouve(true); return await new Promise(ok => { const t0 = performance.now(), v = setInterval(() => { if (tU > t0 - 200) { clearInterval(v); ok(muda('ok')); } else if (performance.now() - t0 > 1500) { clearInterval(v); ok(muda('sem-sensor')); } }, 60); });
  },
  /* por quadro. a = meu ator */
  passo(dt, a) {
    const m = J.op.giro; this.y = this.p = 0; if (!m || !ouvindo || performance.now() - tU > VELHO) return;
    const parte = m === 2 ? Math.min(1, a.ads * 1.6) : 1; if (!parte) return;
    const v = Math.hypot(wx, wy), k = (v < TREMOR ? v / TREMOR : 1) * FORCA * (J.op.sensGiro ?? 1) * parte * dt; this.y = wy * k; this.p = wx * k;
  },
  zera() { wx = wy = 0; }
};
function muda(s) { if (Giro.estado !== s) { Giro.estado = s; E.emit('giro', { estado: s }); } return s; }
/* quanto a tela esta virada em relacao ao aparelho em pe (graus, sentido anti-horario). window.orientation tem o mesmo sentido em iPhone e Android. */
const angulo = () => (window.orientation ?? screen.orientation?.angle ?? 0) + (T.girada ? 90 : 0);
function leitura(e) {
  const r = e.rotationRate; if (!r || r.alpha == null || r.beta == null || r.gamma == null) return;
  const a = r.alpha * RAD, b = r.beta * RAD, c = r.gamma * RAD; confere(e, a, b, c);
  const x = Giro.ordem ? b : a, y = Giro.ordem ? c : b, q = angulo() * RAD, s = Math.sin(q), k = Math.cos(q);
  wx = k * x - s * y; /* em torno do eixo horizontal da tela: olhar para cima e para baixo */ wy = s * x + k * y; /* em torno do eixo vertical da tela: lados */ tU = performance.now(); if (Giro.estado !== 'ok') muda('ok');
}
/* Os navegadores entregam alpha,beta,gamma = eixos X,Y,Z (medido no Chromium 159); o exemplo da especificacao usa Z,X,Y. Para nao errar em nenhum aparelho, a gravidade confere:
   parada no mundo, ela tem que girar ao contrario do celular (dg/dt = -w x g). A ordem que acertar mais fica. */
const G = { g: null, p: [0, 0, 0], q: [0, 0, 0], t: 0, dt: 0, e0: 0, e1: 0, n: 0 };
const soma = (p, x, y, z, g, h) => { p[0] -= (y * g[2] - z * g[1]) * h; p[1] -= (z * g[0] - x * g[2]) * h; p[2] -= (x * g[1] - y * g[0]) * h; };
function confere(e, a, b, c) {
  const i = e.accelerationIncludingGravity, l = e.acceleration; if (G.n >= 12 || i?.x == null) return; const g = [i.x - (l?.x || 0), i.y - (l?.y || 0), i.z - (l?.z || 0)], h = Math.min(.05, Math.max(0, (e.timeStamp - G.t) / 1000)); G.t = e.timeStamp;
  if (!G.g) { G.g = g; return; } soma(G.p, a, b, c, g, h); soma(G.q, b, c, a, g, h); G.dt += h; if (G.dt < .1) return; const { p, q } = G;
  if (Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) > .6) { for (let k = 0; k < 3; k++) { const d = g[k] - G.g[k]; G.e0 += (d - p[k]) ** 2; G.e1 += (d - q[k]) ** 2; } G.n++; if (G.n >= 4) Giro.ordem = G.e1 < G.e0 * .4 ? 1 : 0; }
  G.g = g; p.fill(0); q.fill(0); G.dt = 0;
}
function ouve(v) { if (v === ouvindo || !DM) return; ouvindo = v; v ? addEventListener('devicemotion', leitura) : removeEventListener('devicemotion', leitura); Giro.zera(); G.g = null; }
/* liga e desliga junto com a opcao, para nao gastar bateria a toa */
function acerta() { if (!J.op.giro) return ouve(false); if (Giro.estado === 'ok' || Giro.estado === 'sem-sensor') return ouve(true); if (Giro.estado === 'pedir' && navigator.userActivation?.isActive !== false && !espera) espera = Giro.pede().finally(() => { espera = null; }); }
E.on('opcoes', acerta); E.on('controles-soltos', () => Giro.zera());
if (J.op.giro) { if (!precisa) ouve(true); else { const f = () => { if (Giro.estado !== 'pedir') { document.removeEventListener('touchend', f); return; } acerta(); }; document.addEventListener('touchend', f); } }
(J.mod ??= {}).Giro = Giro; // para os testes
