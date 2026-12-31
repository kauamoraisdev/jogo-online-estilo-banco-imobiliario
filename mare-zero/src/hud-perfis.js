/* PERFIS DA HUD: tabela de controles, conta de posicao, modelos prontos, 3 perfis salvos, codigo de texto. Sem desenho: quem desenha e hud.js, quem edita e hud-editor.js. Dono: mz-hud.

   ===== FORMATO SALVO (localStorage 'mz-hud', versao 1) ===== pronto para sincronizar com a conta
   { v: 1, ativo: 0..2, perfis: [perfil, perfil, perfil] }
   perfil = { id, nome, rev, alt, base, canhoto, esc, area, itens: { <id>: item }, zonas: { mover, olhar } }
     id    texto fixo de 8 letras, nasce com o perfil e nunca muda (chave para sincronizar). rev = sobe 1 a cada "Aplicar" que mudou este perfil. alt = instante (ms) da ultima mudanca.
     base  modelo de onde saiu ('2' '3' '4' '5' 'canhoto'). canhoto = desenha espelhado (as posicoes sao SEMPRE escritas como destro). esc = tamanho geral (.8 a 1.3).
     area  [largura, altura] uteis em pontos onde foi editado (se for outra tela, os botoes que encostarem sao afastados sozinhos).
     item  = { a, x, y, t, o, v, k, g, z }
       a = ancora: canto mais proximo. 1a letra e|c|d (esquerda, centro, direita), 2a letra a|b (alto, baixo).
       x, y = distancia da ancora ate o CENTRO do controle, dividida pelo lado util L = min(altura util, largura util / 2). Assim o desenho do conjunto e igual em qualquer proporcao de tela e tudo que cabe num celular cabe num tablet, e vice-versa.
       t = tamanho (1 = normal) · o = opacidade · v = visivel · k = travado · g = arrastar gira a visao (0 padrao do botao, 1 sim, 2 nao) · z = ordem (maior fica na frente).
     zonas = {x, y, w, h} em fracao da tela inteira, como em entrada.js.
   Sincronizar no futuro: comparar por id; rev maior ganha; mesmo rev com alt diferente = os dois aparelhos mudaram: guardar os dois (o mais novo no lugar, o outro como copia) e avisar. Nunca enviar opcoes graficas junto.
   CODIGO DE TEXTO: 'MZ1.' + base64url. Bits: ver escreve/le. So leva o que difere do modelo base; tem soma de conferencia. A ordem de ORDEM nunca muda: controle novo entra no fim. */
import { E, J, lim, pega, guarda } from './base.js';
import { T } from './tela.js';
import { Entrada, ACOES } from './entrada.js';
export const VERSAO = 1, DU = 390, TOQUE = 44;
/* w, h = tamanho em "du" (1 du = 1 ponto num celular de 390 de altura). b = data-b do botao. r = redondo. t = recebe toque. min = lado que nao pode ficar menor que 44 pontos. so = funcao que diz se existe neste jogo */
export const ITENS = {
  atira: { nome: 'Atirar', b: 'atira', w: 78, h: 78, r: 1, t: 1, ess: 1 }, atira2: { nome: 'Atirar (segundo)', b: 'atira2', w: 60, h: 60, r: 1, t: 1, ess: 1 }, mira: { nome: 'Mirar', b: 'mira', w: 58, h: 58, r: 1, t: 1, ess: 1 },
  pula: { nome: 'Pular', b: 'pula', w: 52, h: 52, r: 1, t: 1, ess: 1 }, agacha: { nome: 'Agachar', b: 'agacha', w: 48, h: 48, r: 1, t: 1, ess: 1 }, silencio: { nome: 'Andar em silêncio', b: 'silencio', w: 44, h: 44, r: 1, t: 1 },
  recarrega: { nome: 'Recarregar', b: 'recarrega', w: 48, h: 48, r: 1, t: 1, ess: 1 }, granada: { nome: 'Granada', b: 'granada', w: 50, h: 50, r: 1, t: 1, ess: 1 }, granadas: { nome: 'Tipo de granada', w: 82, h: 28, t: 1 },
  interage: { nome: 'Ativar e interromper', b: 'interage', w: 64, h: 64, r: 1, t: 1, ess: 1 }, inspeciona: { nome: 'Inspecionar arma', b: 'inspeciona', w: 40, h: 40, r: 1, t: 1 }, troca: { nome: 'Próxima arma', b: 'troca', w: 46, h: 46, r: 1, t: 1 },
  armas: { nome: 'Armas', w: 242, h: 38, t: 1, ess: 1, min: 78 }, voz: { nome: 'Falar', b: 'voz', w: 44, h: 44, r: 1, t: 1, so: () => !!J.temVoz }, marca: { nome: 'Marcar para o time', b: 'marca', w: 44, h: 44, r: 1, t: 1, so: () => !!J.temMarca },
  placar: { nome: 'Placar', b: 'placar', w: 36, h: 36, r: 1, t: 1 }, pausa: { nome: 'Pausar e sair', b: 'pausa', w: 36, h: 36, r: 1, t: 1, ess: 1 }, alavanca: { nome: 'Alavanca (descanso)', w: 116, h: 116, r: 1 },
  radar: { nome: 'Radar', w: 104, h: 104, r: 1 }, vida: { nome: 'Vida e colete', w: 124, h: 30 }, municao: { nome: 'Munição', w: 112, h: 34 }, topo: { nome: 'Placar e relógio', w: 206, h: 66 }, mortes: { nome: 'Abates e resumo do treino', w: 236, h: 92 }, compra: { nome: 'Abrir a compra', w: 150, h: 44, t: 1 },
  reinicia: { nome: 'Reiniciar treino', w: 36, h: 36, r: 1, t: 1 }
};
export const ORDEM = Object.keys(ITENS), existe = id => !ITENS[id].so || ITENS[id].so();
/* ===== modelos: [ancora, x, y, tamanho, visivel] em du ===== */
const N = 1, F = 0, BASE = {
  atira: ['db', 112, 108, 1, N], atira2: ['eb', 46, 238, 1, F], mira: ['db', 40, 158, 1, N], pula: ['db', 36, 84, 1, N], agacha: ['db', 79, 33, 1, N], silencio: ['eb', 214, 36, 1, N], recarrega: ['db', 152, 35, 1, N], granada: ['db', 194, 92, 1, N], granadas: ['db', 194, 147, 1, N],
  interage: ['db', 270, 150, 1, N], inspeciona: ['db', 226, 34, 1, F], troca: ['eb', 214, 104, 1, F], armas: ['cb', 0, 33, 1, N], voz: ['eb', 114, 212, 1, N], marca: ['db', 36, 224, 1, N], placar: ['da', 98, 32, 1, N], pausa: ['da', 32, 32, 1, N], alavanca: ['eb', 112, 116, 1, N],
  radar: ['ea', 64, 64, 1, N], vida: ['cb', -68, 72, 1, N], municao: ['cb', 73, 72, 1, N], topo: ['ca', 0, 40, 1, N], mortes: ['da', 128, 112, 1, N], compra: ['cb', 0, 130, 1, N], reinicia: ['ea', 262, 31, 1, N]
};
const MOD = {
  2: {}, canhoto: {},
  3: { atira2: ['ea', 56, 62, 1.1, N], radar: ['ea', 160, 58, .92, N], atira: ['db', 112, 108, .86, N] },
  4: { atira2: ['ea', 56, 62, 1.1, N], radar: ['ea', 160, 58, .92, N], atira: ['db', 104, 100, .86, N], mira: ['da', 54, 62, 1.05, N], pula: ['da', 44, 134, 1.05, N], pausa: ['da', 134, 32, 1, N], placar: ['da', 200, 32, 1, N], mortes: ['da', 214, 123, 1, N], marca: ['db', 38, 178, 1, N], agacha: ['db', 38, 84, 1.05, N], recarrega: ['db', 94, 33, 1, N], granada: ['db', 170, 62, 1, N], granadas: ['db', 194, 128, 1, N], interage: ['db', 272, 176, 1, N] },
  5: { atira2: ['ea', 44, 94, 1.1, N], agacha: ['ea', 106, 36, 1.05, N], radar: ['ea', 194, 58, .92, N], atira: ['db', 104, 100, .86, N], mira: ['da', 44, 94, 1.08, N], pula: ['da', 106, 36, 1.05, N], pausa: ['ca', 146, 32, 1, N], placar: ['ca', 212, 32, 1, N], mortes: ['da', 214, 123, 1, N], marca: ['db', 38, 182, 1, N], recarrega: ['db', 40, 84, 1, N], granada: ['db', 102, 33, 1, N], granadas: ['db', 180, 33, 1, N], interage: ['db', 200, 128, 1, N], silencio: ['eb', 214, 36, 1, N] }
};
export const MODELOS = [['2', '2 dedos', 'Só os polegares. O mais simples.'], ['3', '3 dedos', 'O indicador esquerdo atira.'], ['4', '4 dedos', 'Os dois indicadores atiram, miram e pulam.'], ['5', '5 dedos', 'Agachar e pular também no alto.'], ['canhoto', 'Canhoto', 'Tudo espelhado: anda na direita, atira na esquerda.']];
const NOMEB = Object.fromEntries(MODELOS.map(m => [m[0], m[1]])), IDB = MODELOS.map(m => m[0]), ANC = ['ea', 'ca', 'da', 'eb', 'cb', 'db'], ZONAS = { mover: { x: 0, y: 0, w: .5, h: 1 }, olhar: { x: .5, y: 0, w: .5, h: 1 } };
export { ZONAS as BASEZ };
/* numeros guardados ja arredondados do mesmo jeito que o codigo de texto: exportar e importar da exatamente o mesmo perfil */
const Q = { x: v => Math.round((lim(v, -.3, 1.747) + .3) * 1000) / 1000 - .3, t: v => .5 + Math.round((lim(v, .5, 2.075) - .5) / .025) * .025, o: v => Math.round(lim(v, .15, 1) * 20) / 20, e: v => Math.round(lim(v, .8, 1.3) * 50) / 50, z: v => Math.round(lim(v, 0, 1) * 100) / 100 };
for (const k in Q) { const f = Q[k]; Q[k] = v => +f(v).toFixed(4); }
const novoId = () => Array.from({ length: 8 }, () => 'abcdefghjkmnpqrstuvwxyz23456789'[Math.floor(Math.random() * 31)]).join('');
export const limpaNomeP = s => String(s ?? '').replace(/[<>&"'`\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\ufeff]/g, '').replace(/\s+/g, ' ').trim().slice(0, 14);
export const copia = o => JSON.parse(JSON.stringify(o));
export function itensDe(b) { const o = {}; for (const id of ORDEM) { const [a, x, y, t, v] = (MOD[b] || {})[id] || BASE[id]; o[id] = { a, x: Q.x(x / DU), y: Q.x(y / DU), t: Q.t(t), o: 1, v: !!v, k: false, g: 0, z: 0 }; } return o; }
export const doModelo = (b, nome) => ({ id: novoId(), nome: limpaNomeP(nome || NOMEB[b]), rev: 0, alt: 0, base: b, canhoto: b === 'canhoto', esc: 1, area: null, itens: itensDe(b), zonas: copia(ZONAS) });
/* ===== conferencia: aceita qualquer coisa e devolve {p, erro}. So copia campo conhecido e numero dentro do limite; nada do que veio de fora passa direto ===== */
const ehN = v => typeof v === 'number' && Number.isFinite(v), obj = v => !!v && typeof v === 'object' && !Array.isArray(v);
function zona(z, p) { if (!obj(z) || ![z.x, z.y, z.w, z.h].every(ehN)) return null; const w = Q.z(lim(z.w, .15, 1)), h = Q.z(lim(z.h, .3, 1)); return { x: Q.z(lim(z.x, 0, 1 - w)), y: Q.z(lim(z.y, 0, 1 - h)), w, h }; }
export function valida(o) {
  if (!obj(o) || !obj(o.itens)) return { p: null, erro: 'formato' }; const b = IDB.includes(o.base) ? o.base : '2', p = doModelo(b, limpaNomeP(o.nome) || NOMEB[b]); let ruins = 0, n = 0;
  for (const id of ORDEM) { if (!Object.prototype.hasOwnProperty.call(o.itens, id)) continue; const i = o.itens[id], q = p.itens[id]; n++; if (!obj(i) || !ANC.includes(i.a) || !ehN(i.x) || !ehN(i.y)) { ruins++; continue; } q.a = i.a; q.x = Q.x(i.x); q.y = Q.x(i.y); if (ehN(i.t)) q.t = Q.t(i.t); if (ehN(i.o)) q.o = Q.o(i.o); q.v = i.v !== false; q.k = i.k === true; q.g = [0, 1, 2].includes(i.g) ? i.g : 0; q.z = ehN(i.z) ? Math.round(lim(i.z, 0, 7)) : 0; }
  if (!n || ruins > 3) return { p: null, erro: 'itens' }; p.canhoto = o.canhoto === true; if (ehN(o.esc)) p.esc = Q.e(o.esc); if (ehN(o.rev)) p.rev = Math.max(0, Math.floor(o.rev)); if (ehN(o.alt)) p.alt = o.alt; if (typeof o.id === 'string' && /^[a-z0-9]{8}$/.test(o.id)) p.id = o.id;
  if (Array.isArray(o.area) && ehN(o.area[0]) && ehN(o.area[1]) && o.area[0] > 100 && o.area[1] > 100) p.area = [Math.round(o.area[0]), Math.round(o.area[1])]; if (obj(o.zonas)) { const m = zona(o.zonas.mover), l = zona(o.zonas.olhar); if (m && l) p.zonas = { mover: m, olhar: l }; } garante(p); return { p, erro: ruins ? 'parcial' : null };
}
/* sempre da para atirar e para sair */
export function garante(p) { const i = p.itens; if (!i.atira.v && !i.atira2.v) i.atira.v = true; i.pausa.v = true; i.pausa.o = Math.max(.4, i.pausa.o); for (const k of ['atira', 'atira2']) if (i[k].v && !(i[k === 'atira' ? 'atira2' : 'atira'].v)) i[k].o = Math.max(.35, i[k].o); return p; }
/* ===== conta de posicao ===== */
export const A = { x: 0, y: 0, w: 0, h: 0, L: 0 };
let sonda = null;
/* area util em pontos da tela do JOGO (ja deitada): tira entalhe, ilha e barra inferior. So le o layout quando a tela muda */
export function medeArea() { if (!sonda) { sonda = document.createElement('div'); sonda.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none;width:0;height:0;padding:var(--st,0px) var(--sr,0px) var(--sb,0px) var(--sl,0px)'; T.app.append(sonda); } const s = getComputedStyle(sonda), v = n => parseFloat(s['padding' + n]) || 0; A.x = v('Left'); A.y = v('Top'); A.w = T.w - A.x - v('Right'); A.h = T.h - A.y - v('Bottom'); A.L = Math.min(A.h, A.w / 2); return A; }
/* quanto vale 1 du. Em tela grande os botoes param de crescer (a mao e a mesma) */
export const du = (esc = 1) => Math.min(A.L, 520) / DU * esc;
/* mw, mh = area de toque (nunca menor que 44 pontos) */
export function caixa(id, i, p) {
  const d = ITENS[id], k = Math.max(du(p.esc) * i.t, d.min ? TOQUE / d.min : 0), w = d.w * k, h = d.h * k, mw = d.t ? Math.max(w, TOQUE) : w, mh = d.t ? Math.max(h, TOQUE) : h, L = A.L; let cx = i.a[0] === 'e' ? A.x + i.x * L : i.a[0] === 'd' ? A.x + A.w - i.x * L : A.x + A.w / 2 + i.x * L; const cy = i.a[1] === 'a' ? A.y + i.y * L : A.y + A.h - i.y * L; if (p.canhoto) cx = 2 * A.x + A.w - cx;
  return prende({ id, cx, cy, w, h, mw, mh, k, r: !!d.r, t: !!d.t, z: i.z });
}
export function prende(b) { b.cx = b.mw > A.w ? A.x + A.w / 2 : lim(b.cx, A.x + b.mw / 2, A.x + A.w - b.mw / 2); b.cy = lim(b.cy, A.y + b.mh / 2, A.y + A.h - b.mh / 2); return b; }
/* centro em pontos -> ancora do canto mais proximo + distancia normalizada */
export function solta(id, i, p, cx, cy) { if (p.canhoto) cx = 2 * A.x + A.w - cx; const m = A.x + A.w / 2, L = A.L, meio = Math.abs(cx - m) < A.w * .09, alto = cy < A.y + A.h / 2; i.a = (meio ? 'c' : cx < m ? 'e' : 'd') + (alto ? 'a' : 'b'); i.x = Q.x((meio ? cx - m : cx < m ? cx - A.x : A.x + A.w - cx) / L); i.y = Q.x((alto ? cy - A.y : A.y + A.h - cy) / L); return i; }
/* quanto a area de toque de um entra na do outro: null ou [empurrao x, y] para tirar o segundo de cima do primeiro */
export function bate(a, b, folga = 0) {
  let dx = b.cx - a.cx, dy = b.cy - a.cy; if (a.r && b.r) { const s = (a.mw + b.mw) / 2 + folga, d = Math.hypot(dx, dy); if (d >= s) return null; if (d < .01) { dx = 0; dy = -1; } const q = (s - d) / (d || 1); return [dx * q, dy * q]; }
  if (a.r !== b.r) { const c = a.r ? a : b, q = a.r ? b : a, s = c.mw / 2 + folga, px = lim(c.cx, q.cx - q.mw / 2, q.cx + q.mw / 2), py = lim(c.cy, q.cy - q.mh / 2, q.cy + q.mh / 2), vx = c.cx - px, vy = c.cy - py, d = Math.hypot(vx, vy); if (d >= s) return null; const sg = a.r ? -1 : 1; if (d > .01) { const e = (s - d) / d * sg; return [vx * e, vy * e]; } }
  const ox = (a.mw + b.mw) / 2 + folga - Math.abs(dx), oy = (a.mh + b.mh) / 2 + folga - Math.abs(dy); if (ox <= 0 || oy <= 0) return null; return ox < oy ? [ox * (dx < 0 ? -1 : 1), 0] : [0, oy * (dy < 0 ? -1 : 1)];
}
/* afasta o que encostou (perfil de outra tela). Mexe so nas caixas, nunca no perfil salvo */
export function separa(l) { const t = l.filter(b => b.t); for (let n = 0; n < 160; n++) { let m = false; for (let i = 0; i < t.length; i++) for (let j = i + 1; j < t.length; j++) { const e = bate(t[i], t[j], .5); if (!e) continue; m = true; const a = t[i], b = t[j], x = e[0] * .5, y = e[1] * .5; a.cx -= x; a.cy -= y; b.cx += x; b.cy += y; prende(a); prende(b); const r = bate(a, b, .5); if (r && n > 20) { b.cx += r[1] * .6; b.cy -= r[0] * .6; prende(b); } } if (!m) return true; } return false; }
export const choques = l => { const t = l.filter(b => b.t), o = []; for (let i = 0; i < t.length; i++) for (let j = i + 1; j < t.length; j++) if (bate(t[i], t[j], -1.5)) o.push([t[i].id, t[j].id]); return o; };
/* caixas de um perfil nesta tela. todos = inclui os escondidos (editor) */
export function monta(p, todos) { const l = []; for (const id of ORDEM) if (existe(id) && (todos || p.itens[id].v)) l.push(caixa(id, p.itens[id], p)); if (!p.area || Math.abs(p.area[0] - A.w) > 3 || Math.abs(p.area[1] - A.h) > 3) separa(todos ? l.filter(b => p.itens[b.id].v) : l); return l; }
/* ===== codigo de texto ===== */
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const soma = b => { let a = 1, c = 0; for (const x of b) { a = (a + x) % 251; c = (c + a) % 251; } return a << 8 | c; };
export function exporta(p) {
  const bits = [], w = (v, n) => { for (let i = n - 1; i >= 0; i--) bits.push(v >> i & 1); }, base = itensDe(p.base); w(VERSAO, 4); w(IDB.indexOf(p.base), 3); w(+p.canhoto, 1); w(Math.round((p.esc - .8) * 50), 5); w(ORDEM.length, 6); const nm = new TextEncoder().encode(p.nome); w(nm.length, 6); for (const c of nm) w(c, 8);
  const zi = JSON.stringify(p.zonas) !== JSON.stringify(ZONAS); w(+zi, 1); if (zi) for (const z of [p.zonas.mover, p.zonas.olhar]) for (const k of ['x', 'y', 'w', 'h']) w(Math.round(z[k] * 100), 7);
  for (const id of ORDEM) { const i = p.itens[id], b = base[id], m = ['a', 'x', 'y', 't', 'o', 'v', 'k', 'g', 'z'].some(k => i[k] !== b[k]); w(+m, 1); if (!m) continue; w(ANC.indexOf(i.a), 3); w(Math.round((i.x + .3) * 1000), 11); w(Math.round((i.y + .3) * 1000), 11); w(Math.round((i.t - .5) / .025), 6); w(Math.round(i.o * 20), 5); w(+i.v, 1); w(+i.k, 1); w(i.g, 2); w(i.z, 3); }
  while (bits.length % 8) bits.push(0); const by = []; for (let i = 0; i < bits.length; i += 8) { let v = 0; for (let j = 0; j < 8; j++) v = v << 1 | bits[i + j]; by.push(v); } const s = soma(by); by.push(s >> 8, s & 255); let t = ''; for (let i = 0; i < by.length; i += 3) { const n = by[i] << 16 | (by[i + 1] || 0) << 8 | (by[i + 2] || 0), f = by.length - i; t += B64[n >> 18] + B64[n >> 12 & 63] + (f > 1 ? B64[n >> 6 & 63] : '') + (f > 2 ? B64[n & 63] : ''); } return 'MZ1.' + t;
}
export const ERROS = { nao: 'Este código não é de um perfil do Maré Zero.', nova: 'Este código é de uma versão mais nova do jogo. Atualize e tente de novo.', ruim: 'O código está incompleto ou foi alterado. Copie de novo.' };
/* devolve {p} ou {erro: texto}. Nunca lanca excecao */
export function importa(txt) {
  try {
    const s = String(txt ?? '').slice(0, 2000).replace(/\s+/g, ''), m = /^MZ(\d{1,2})\.([A-Za-z0-9_-]+)$/i.exec(s); if (!m) return { erro: ERROS.nao }; if (+m[1] > VERSAO) return { erro: ERROS.nova }; if (m[2].length < 8 || m[2].length > 700) return { erro: ERROS.ruim };
    const by = []; for (let i = 0; i < m[2].length; i += 4) { const q = [0, 1, 2, 3].map(j => i + j < m[2].length ? B64.indexOf(m[2][i + j]) : -1), n = (q[0] << 18) | (Math.max(0, q[1]) << 12) | (Math.max(0, q[2]) << 6) | Math.max(0, q[3]); if (q[1] < 0) return { erro: ERROS.ruim }; by.push(n >> 16 & 255); if (q[2] >= 0) by.push(n >> 8 & 255); if (q[3] >= 0) by.push(n & 255); }
    const c = by.splice(-2); if (by.length < 4 || (c[0] << 8 | c[1]) !== soma(by)) return { erro: ERROS.ruim }; let pos = 0; const max = by.length * 8, r = n => { if (pos + n > max) throw 0; let v = 0; while (n--) { v = v << 1 | by[pos >> 3] >> 7 - (pos & 7) & 1; pos++; } return v; };
    if (r(4) !== VERSAO) return { erro: ERROS.nova }; const base = IDB[r(3)]; if (!base) return { erro: ERROS.ruim }; const o = { base, canhoto: !!r(1), esc: .8 + r(5) / 50 }, n = r(6), nl = r(6), nb = []; if (nl > 48 || n > 63) return { erro: ERROS.ruim }; for (let i = 0; i < nl; i++) nb.push(r(8)); o.nome = new TextDecoder().decode(Uint8Array.from(nb)); o.itens = itensDe(base);
    if (r(1)) { const z = () => ({ x: r(7) / 100, y: r(7) / 100, w: r(7) / 100, h: r(7) / 100 }); o.zonas = { mover: z(), olhar: z() }; }
    for (let i = 0; i < n; i++) if (r(1)) { const q = { a: ANC[r(3)], x: r(11) / 1000 - .3, y: r(11) / 1000 - .3, t: .5 + r(6) * .025, o: r(5) / 20, v: !!r(1), k: !!r(1), g: r(2), z: r(3) }; if (ORDEM[i]) o.itens[ORDEM[i]] = q; } // controle que este jogo nao conhece e lido e ignorado
    const v = valida(o); return v.p && !v.erro ? { p: v.p } : { erro: ERROS.ruim };
  } catch { return { erro: ERROS.ruim }; }
}
/* ===== os 3 perfis ===== */
const novos = () => ({ v: VERSAO, ativo: J.op.canhoto ? 2 : 0, perfis: [doModelo('2'), doModelo('4'), doModelo('canhoto')] });
export const Perfis = {
  d: null, aviso: null, // aviso = texto para mostrar uma vez (perfil recuperado)
  carrega() {
    let cru = null; try { cru = localStorage.getItem('mz-hud'); } catch {} const o = pega('hud', null); this.aviso = null; if (cru === null) { this.d = novos(); return this; }
    const n = novos(), ruins = []; if (!obj(o) || !Array.isArray(o.perfis) || (ehN(o.v) && o.v > VERSAO)) { this.d = n; this.aviso = 'Os controles salvos estavam com defeito. Voltei para o padrão.'; try { localStorage.setItem('mz-hud-ruim', cru.slice(0, 40000)); } catch {} this.guarda(); return this; }
    this.d = { v: VERSAO, ativo: [0, 1, 2].includes(o.ativo) ? o.ativo : 0, perfis: n.perfis.map((p, i) => { const r = valida(o.perfis[i]); if (!r.p) { ruins.push(i + 1); return p; } return r.p; }) }; this.d.perfis.forEach((p, i, l) => { if (l.findIndex(q => q.id === p.id) < i) p.id = novoId(); }); // dois com o mesmo id confundiriam a revisao
    if (ruins.length) { this.aviso = ruins.length > 1 ? 'Os perfis ' + ruins.join(' e ') + ' estavam com defeito e voltaram ao padrão.' : 'O perfil ' + ruins[0] + ' estava com defeito e voltou ao padrão.'; try { localStorage.setItem('mz-hud-ruim', cru.slice(0, 40000)); } catch {} this.guarda(); } return this;
  },
  guarda() { guarda('hud', this.d); },
  get atual() { return this.d.perfis[this.d.ativo]; },
  /* confirma um rascunho inteiro (os 3 perfis e qual esta em uso): so sobe a revisao do que mudou */
  aplica(r) { const tira = p => { const { rev, alt, ...x } = p; return JSON.stringify(x); }; r.perfis.forEach((p, i) => { garante(p); const v = this.d.perfis.find(q => q.id === p.id); if (!v || tira(v) !== tira(p)) { p.rev = (v?.rev || p.rev || 0) + 1; p.alt = Date.now(); } }); this.d = copia(r); this.guarda(); this.liga(); },
  usa(i) { if (this.d.perfis[i]) { this.d.ativo = i; this.guarda(); this.liga(); } },
  /* perfil em uso -> opcoes e zonas de toque */
  liga(p = this.atual, salva = true) { Entrada.zonaMover = { ...p.zonas.mover }; Entrada.zonaOlhar = { ...p.zonas.olhar }; if (J.op.canhoto !== p.canhoto) { J.op.canhoto = p.canhoto; if (salva) { guarda('op', J.op); E.emit('opcoes', J.op); } } E.emit('hud', p); }
};
Perfis.carrega();
(J.mod ??= {}).Perfis = { Perfis, exporta, importa, valida, monta, choques, doModelo, itensDe, medeArea, caixa, bate, A, ITENS, ORDEM, MODELOS }; // para os testes
