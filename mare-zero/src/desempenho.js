/* Desempenho no aparelho: aquecimento antes da partida, escolha do perfil na primeira abertura, nitidez 3D que se ajusta sozinha, limite de quadros, numeros (?fps) e jogo guardado no aparelho (sw.js). Dono: mz-desempenho.
   CONTRATO
   . await Desempenho.inicia()   chamar UMA vez no fim da abertura, com todos os modulos prontos e ainda com a tela de carga na frente (main.js). Compila e desenha uma vez tudo que pode aparecer na partida.
   . Desempenho.passo(bruto)     a cada quadro, antes do desenho. Nao cria objetos.
   . Desempenho.teto             limite de quadros por segundo que main.js deve respeitar na partida (ja junta J.op.fpsMax, o alvo do perfil e a taxa da tela).
   . Desempenho.refaz()          apaga a medida do aparelho e mede de novo na proxima abertura. · Desempenho.registro = ultimas mudancas [{t, motivo, de, para, med, p95}].
   Enderecos: ?fps numeros na tela · ?mede obriga a medir o perfil agora · ?semaquecer · ?sw guarda o jogo tambem em localhost.
   Quem ve quem nunca muda aqui: so mexe em nitidez 3D e em limite de quadros. */
import * as THREE from 'three';
import { E, J, V, salvaOp } from './base.js';
import { Render, NIV, Q } from './render.js';
import { Mundo } from './mundo.js';
import { Mapa } from './mapa.js';
import { Luz } from './luz.js';
import { Corpo } from './corpo.js';
import { Arma1p } from './arma1p.js';
import { Efeitos } from './efeitos.js';
import { Partida } from './partida.js';
import { ARMAS, GRANADAS } from './config.js';
import { novoAtor, tiraAtor, nasce, olhoVis } from './atores.js';
import { materialArma, skinDe, FAMILIA } from './skins.js';
import { aviso } from './hud.js';
import { Regula, tetoDe, arrumaHz } from './desempenho-regula.js';
/* ===== jogo guardado no aparelho =====
   Liga sw.js depois que o jogo abriu (para nao disputar a internet com ele) e so no menu. Versao nova: entra ao abrir (script pequeno em index.html) ou aqui, quando a pessoa volta ao jogo parado no menu. Nunca no meio da partida nem dentro de uma sala. Em localhost so com ?sw. */
const SW = navigator.serviceWorker, LOCAL = /^(localhost|127\.|192\.168\.|10\.)/.test(location.hostname); let reg = null, tVe = 0, tSaiu = 0;
const noMenu = () => J.fase === 'menu' && !J.online;
function entraNova() { if (!reg?.waiting || !SW.controller || !noMenu()) return false; SW.addEventListener('controllerchange', () => location.reload(), { once: true }); reg.waiting.postMessage('entra'); return true; }
function guardaJogo(n = 0) {
  if (!SW || (LOCAL && !J.q.has('sw'))) return; if (!noMenu() && n < 60) return void setTimeout(guardaJogo, 3000, n + 1);
  SW.register('sw.js', { updateViaCache: 'none' }).then(r => { reg = r; tVe = performance.now(); navigator.storage?.persist?.().catch(() => {}); }).catch(e => console.info('jogo nao guardado:', e.message));
}
/* ===== aquecimento =====
   Monta uma cena de mentira com tudo que aparece na partida (6 soldados nas 3 distancias, arma e bracos na mao, todas as armas e granadas do chao, sombra, estojos, luneta, corpo sumindo, mapa inteiro) e desenha 3 quadros.
   Assim os programas, as texturas e as malhas ja estao na placa de video antes do primeiro tiro. Os eventos do jogo ficam mudos: nenhum outro modulo percebe. */
const seguro = []; let quente = false, aquecendo = false, medida = null;
const livre = id => skinDe({ skins: { x: id } }, 'x') === id; // acabamento ja liberado no jogo
async function raros() { // programas que so existiriam quando alguem usasse a arma (luneta) ou o acabamento (vidro): materiais de mentira que seguram o programa vivo
  if (seguro.length) return; const p = [...Arma1p.prontos.values()][0]; if (!p) return; for (const [nome, s] of [['vigia', ''], ...Object.keys(FAMILIA).filter(livre).map(id => ['', id])]) { const m = new THREE.Mesh(p.d.geo, await materialArma({ nome, mats: {}, tex: { nor: p.d.tex.nor, masc: p.d.tex.masc } }, s)); m.matrixAutoUpdate = false; m.frustumCulled = false; seguro.push(m); }
}
/* o que a pessoa equipou ja fica carregado no menu, com o acabamento */
const equipadas = () => { if (noMenu()) for (const k of [J.op.arma1, J.op.arma2, 'faca']) if (ARMAS[k]) Arma1p.carrega(k, skinDe(null, k)); };
/* na mao so aparece a arma atual */
const soAtual = () => { for (const o of Arma1p.prontos.values()) o.m.visible = o === Arma1p.atual; if (Arma1p.bracos) Arma1p.bracos.m.visible = true; };
const ponto = new Uint8Array(4), termina = () => { const g = J.render.getContext(); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, ponto); };
export async function aquece(medir) {
  const r = J.render, cena = J.cena, cam = J.camera; if (aquecendo || !r || !cena || J.fase === 'jogo' || J.atores.size || !Mundo.pronto) return; aquecendo = true; const emite = E.emit, fase = J.fase, t0 = performance.now(), antes = { p: cam.position.clone(), q: cam.rotation.clone(), fov: cam.fov, eu: J.eu }, volta = [], poe = [], n0 = r.info.programs?.length || 0;
  const arruma = () => { for (const f of volta.splice(0)) f(); for (const o of poe.splice(0)) { o.userData.solta?.(); o.removeFromParent(); } };
  try {
    await raros(); Mapa.passo(0); // tira os reflexos das zonas agora (era no primeiro quadro)
    E.emit = () => {}; J.fase = 'jogo'; const s = Mundo.dados.spawns[0][0], eu = novoAtor('eu', '', 0, 'eu'); eu.kit = [J.op.arma1, J.op.arma2, 'faca'].filter(k => ARMAS[k]); nasce(eu, s); const f = V(-Math.sin(eu.yaw), 0, -Math.cos(eu.yaw)), d = V(-f.z, 0, f.x), gente = [];
    ['a', 'b', 'c', 'd', 'e', 'f'].forEach((id, i) => { const a = novoAtor(id, '', i < 3 ? 0 : 1, 'bot'); nasce(a, s); a.yaw = eu.yaw + Math.PI; gente.push(a); });
    for (const [k, s] of [...Object.keys(ARMAS), ...Object.keys(GRANADAS)].map(k => [k, '']).concat(Object.keys(FAMILIA).filter(livre).map(id => ['serra4', id]))) { const m = Arma1p.modeloMundo(k, s); m.position.copy(eu.pos).addScaledVector(f, 5).addScaledVector(d, (poe.length % 7 - 3) * .5); m.position.y += .4 + .12 * poe.length % 1.5; cena.add(m); poe.push(m); } for (const m of seguro) { m.matrix.makeTranslation(eu.pos.x + f.x * 3, eu.pos.y + 1, eu.pos.z + f.z * 3); cena.add(m); poe.push(m); }
    cam.fov = 50; cam.updateProjectionMatrix(); olhoVis(eu, cam.position); cam.rotation.set(0, eu.yaw, 0, 'YXZ'); cam.updateMatrixWorld();
    const some = []; cena.traverse(o => { if (!(o.isMesh || o.isPoints)) return; if (o.material?.defines && 'SOME' in o.material.defines) some.push(o.material); if (o === Mapa.domo) return; const v = o.visible, c = o.frustumCulled, n = o.isInstancedMesh ? o.count : -1; volta.push(() => { o.visible = v; o.frustumCulled = c; if (n >= 0) o.count = n; }); o.visible = true; o.frustumCulled = false; if (n === 0) o.count = 1; });
    const gr = Arma1p.g, longe = [3.5, 13, 36], quadro = k => { gente.forEach((a, i) => { a.pos.copy(eu.pos).addScaledVector(f, longe[k] + i * .4).addScaledVector(d, (i - 2.5) * .9); a.vis.copy(a.pos); }); for (let i = 0; i < 4; i++) Corpo.passo(.016); Arma1p.passo(.016); if (gr) for (const c of gr.children) c.visible = true; if (k === 2) gente.forEach((a, i) => { const o = Corpo.cs.get(a)?.obj; if (o && some[i % some.length]) o.material = some[i % some.length]; }); Efeitos.passo(.016); Luz.passo(.016); Render.passo(.016); };
    quadro(0); if (document.documentElement.dataset.pronto) r.compile(cena, cam); /* ja no menu: tudo numa tarefa so, para o jogo nao andar com a cena de mentira */ else await r.compileAsync?.(cena, cam).catch(() => {}); if (J.fase !== 'jogo' || J.eu !== eu) throw new Error('interrompido');
    for (let k = 2; k >= 0; k--) { quadro(k); Render.desenha(); } termina(); const tp = performance.now();
    if (medir) { for (const v of volta.splice(0)) v(); for (const o of poe) o.visible = false; soAtual(); gente.forEach(a => { const o = Corpo.cs.get(a)?.obj; if (o) o.visible = true; }); medida = mede(() => { Corpo.passo(.016); Arma1p.passo(.016); }); }
    Desempenho.aquec = { ms: Math.round(tp - t0), novos: (r.info.programs?.length || 0) - n0, programas: r.info.programs?.length || 0 }; quente = true;
  } catch (e) { console.warn('aquecimento:', e.message); }
  finally {
    arruma(); soAtual(); for (const id of ['a', 'b', 'c', 'd', 'e', 'f', 'eu']) tiraAtor(id); J.eu = antes.eu; J.fase = fase; Corpo.passo(.016); Arma1p.passo(.016); E.emit = emite; cam.position.copy(antes.p); cam.rotation.copy(antes.q); cam.fov = antes.fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); if (fase === 'menu' && quente && document.documentElement.dataset.pronto) Render.desenha(); aquecendo = false;
  }
}
/* ===== perfil da primeira abertura =====
   Desenha a cena de verdade (6 soldados, arma na mao, sombra) no perfil Equilibrado e espera a placa de video terminar cada quadro: mede trabalho real, sem a espera da tela. Fica com o quarto mais rapido (o celular demora a acelerar).
   Os limites abaixo sao HIPOTESES ate medir em celular: deixam folga para bots, som e calor. So escolhe entre Economico, Equilibrado e Alto. */
const LIMITES = { alto: 6.5, equilibrado: 11.5, versao: 1 };
function mede(anda) { const l = [], t0 = performance.now(); while (l.length < 24 && (l.length < 3 || performance.now() - t0 < 450)) { const t = performance.now(); anda(); Render.desenha(); termina(); l.push(performance.now() - t); } l.sort((a, b) => a - b); return { ms: +l[l.length >> 2].toFixed(1), n: l.length, pior: +l[l.length - 1].toFixed(1) }; }
const aparelho = () => { const g = J.render.getContext(), x = g.getExtension('WEBGL_debug_renderer_info'); return String(x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : g.getParameter(g.RENDERER)).slice(0, 80) + ' ' + Math.round(Math.max(screen.width, screen.height) * (devicePixelRatio || 1)); };
const querMedir = () => J.q.has('mede') || (!navigator.webdriver && !J.q.has('q') && J.op.qualidade === 'auto' && (!J.op.perfilMedido || J.op.medida?.v !== LIMITES.versao || J.op.medida.ap !== aparelho()));
/* taxa da tela: intervalo entre chamadas do navegador com a pagina parada */
const taxa = () => new Promise(f => { const l = []; let a = 0; const q = t => { if (a) l.push(t - a); a = t; if (l.length < 14) requestAnimationFrame(q); else { l.sort((x, y) => x - y); f(l[4]); } }; requestAnimationFrame(q); setTimeout(() => f(0), 900); });
/* ===== ajuste durante a partida ===== */
const R = new Regula(); let tAcao = -99, tZera = 0, calor = 0, fpsAnt = -1, cx = null, txt = '', tTxt = 0, nPr = 0, avisou = false, pend = null; const fila = [], vistos = new WeakSet();
const alvo = () => J.op.fpsMax || Q.fps || 60, poeEsc = () => { const e = R.esc / (Q.esc || 1); if (Math.abs(e - Render.esc) > .004) { Render.esc = e; Render.tamanho(); } }, acao = d => { if (!d.a || d.a === J.eu || d.por === J.eu) tAcao = J.t; };
function perfilNovo() { R.novo(Q.esc, Math.min(Q.piso, Q.esc), alvo()); fpsAnt = J.op.fpsMax; Desempenho.teto = R.teto; poeEsc(); }
/* arma nova na memoria (compra, troca de kit): programa e texturas sobem agora, uma textura por quadro, e nao na hora de empunhar */
function armaNova() { nPr = Arma1p.prontos.size; for (const o of Arma1p.prontos.values()) { if (vistos.has(o)) continue; vistos.add(o); J.render.compile(o.m, J.camera, J.cena); for (const k in o.d.tex) if (o.d.tex[k]) fila.push(o.d.tex[k]); } }
export const Desempenho = {
  fps: 60, teto: 60, regula: R, entraNova, aquece, aquec: null, get medida() { return J.op.medida || medida; }, get registro() { return R.reg; }, get guardado() { return reg; },
  async inicia() {
    const medir = querMedir(); if (!J.q.has('semaquecer')) { await aquece(medir); if (medir && medida) { const p = medida.ms <= LIMITES.alto ? 'alto' : medida.ms <= LIMITES.equilibrado ? 'equilibrado' : 'economico'; J.op.medida = { v: LIMITES.versao, ap: aparelho(), ...medida, perfil: p }; J.op.perfilMedido = p; salvaOp(); if (p !== J.qual && !J.q.has('q')) { Render.nivel(); await aquece(); } } } else await J.render.compileAsync?.(J.cena, J.camera).catch(() => {});
    const ms = await taxa(); if (ms > 0) R.hz = arrumaHz(ms); perfilNovo(); E.on('nivel', () => { perfilNovo(); clearTimeout(pend); if (!J.q.has('semaquecer')) pend = setTimeout(() => { if (noMenu() && !J.palco) aquece(); }, 250); });
    E.on('tiro', acao); E.on('dano', acao); E.on('partida', d => { tZera = 2; if (d.fase === 'contagem' && R.tentaTeto(performance.now() / 1000)) Desempenho.teto = R.teto; if (d.fase === 'contagem' && !quente) J.render.compile(J.cena, J.camera); if (d.fase === 'fim' || d.fase === 'parada') this.fimPartida(); }); E.on('rodada', () => { tZera = 1; });
    document.addEventListener('visibilitychange', () => { tZera = 2; const t = performance.now(); if (document.hidden) { tSaiu = t; return; } if (!reg || (t - tSaiu > 20000 && entraNova())) return; if (t - tVe > 9e5) { tVe = t; reg.update().catch(() => {}); } });
    E.on('opcoes', equipadas); equipadas(); setTimeout(guardaJogo, 4000);
  },
  refaz() { J.op.perfilMedido = null; J.op.medida = null; salvaOp(); },
  passo(dt) {
    this.fps += (1 / Math.max(dt, .001) - this.fps) * .05; if (Arma1p.prontos?.size !== nPr) armaNova(); else if (fila.length) { const t = fila.pop(); if (!t.userData.fora) J.render.initTexture(t); /* a arma pode ter saido da memoria enquanto esperava a vez */ }
    if (J.op.fpsMax !== fpsAnt) perfilNovo();
    if (J.fase === 'jogo' && !J.medindo) { if (tZera > 0) { tZera -= dt; R.zera(); } else { const f = Partida.fase, eu = J.eu, pausa = f === 'compra' || f === 'intervalo' || f === 'contagem' || f === 'fim' || !eu || !eu.vivo, m = R.quadro(dt * 1000, performance.now() / 1000, pausa || J.t - tAcao > 2.5, pausa); if (m) { if (m === 'esc') poeEsc(); else { this.teto = R.teto; poeEsc(); } calor = R.quedas; if (R.externo && !avisou && pausa) { avisou = true; aviso('Limite de ' + Math.round(R.teto) + ' quadros para manter o jogo liso', 3); } } } } else R.zera();
    if (MOSTRA) this.numeros(dt);
  },
  /* queda que dura a partida inteira (calor ou perfil acima do aparelho): no automatico, a proxima partida ja comeca um perfil abaixo. So fora da partida */
  fimPartida() { if (J.op.qualidade !== 'auto' || J.q.has('q') || J.qual === 'economico' || R.janelas < 40) return; const ruim = R.esc <= R.piso + 1e-6 && (R.externo || calor >= 3); calor = R.quedas = R.janelas = 0; if (!ruim) return; J.op.perfilMedido = J.qual === 'alto' || J.qual === 'maximo' ? 'equilibrado' : 'economico'; salvaOp(); setTimeout(() => { if (noMenu()) { Render.nivel(); aviso('O jogo baixou a imagem um nível para continuar liso', 3); } }, 2500); },
  /* ?fps: duas vezes por segundo */
  numeros(dt) {
    am[iAm++ % am.length] = dt * 1000; if ((tTxt -= dt) > 0) return; tTxt = .5; if (!cx) { cx = document.createElement('div'); cx.style.cssText = 'position:absolute;left:50%;top:0;transform:translateX(-50%);z-index:99;font:600 11px/1.25 monospace;color:#fff;background:rgba(0,0,0,.6);padding:2px 8px;pointer-events:none;white-space:pre;text-align:center'; document.getElementById('app').append(cx); }
    const n = Math.min(iAm, am.length); ord.set(am); const s = ord.subarray(0, n).sort(), i = J.render.info, c = J.render.domElement; cx.textContent = `${(1000 / s[n >> 1]).toFixed(0)} fps  pior 5% ${s[Math.min(n - 1, Math.floor(n * .95))].toFixed(1)} ms  limite ${Math.round(this.teto)} de ${R.hz} Hz\n${J.qual} ${c.width}x${c.height} (${Math.round(R.esc * 100)}%)  ${i.render.calls} chamadas  ${(i.render.triangles / 1000).toFixed(0)} mil tri  ${i.programs.length} prog`;
  }
};
const MOSTRA = J.q.has('fps'), am = new Float32Array(120), ord = new Float32Array(120); let iAm = 0;
