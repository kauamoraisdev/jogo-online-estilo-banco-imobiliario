/* Ajuda dos testes do supervisor: navegador, celular simulado e medidas de tela. */
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url'; import { spawn } from 'child_process';
const rq = createRequire('/opt/node22/lib/node_modules/x.js');
export const { chromium } = rq('playwright');
export const AQUI = path.dirname(fileURLToPath(import.meta.url)), JOGO = path.join(AQUI, '..');
export const FORA = '/tmp/claude-0/s/402155607738/scratchpad/quemfoi/supervisor';
export const TELAS = [[320, 568], [360, 640], [375, 667], [390, 844], [412, 915], [430, 932], [768, 1024]];
export const dorme = t => new Promise(r => setTimeout(r, t));

/* sobe o servidor do jogo nesta porta e devolve como encerrar so ele */
export async function servidor(porta = 8450) {
  const f = spawn('node', [path.join(AQUI, 'srv.mjs'), porta], { stdio: ['ignore', 'pipe', 'pipe'] }); process.on('exit', () => f.kill()); let sai = ''; f.stdout.on('data', d => sai += d); f.stderr.on('data', d => sai += d);
  for (let i = 0; i < 100 && !/no ar/.test(sai); i++) await dorme(100); await dorme(200); if (f.exitCode != null) throw Error('porta ocupada ou servidor caiu: ' + sai.slice(0, 200));
  if (!/no ar/.test(sai) || /sem correio/.test(sai)) { f.kill(); throw Error('servidor nao subiu: ' + sai); }
  return { url: `http://localhost:${porta}/quem-foi/`, raiz: `http://localhost:${porta}/`, ws: `ws://localhost:${porta + 1}`, fecha: () => f.kill() };
}
export const nav = () => chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] });

/* celular simulado: contexto separado (memoria propria), toque, erros guardados */
export async function celular(b, srv, { w = 390, h = 844, dpr = 2, reduz = false, antes, url } = {}) {
  const cx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, hasTouch: true, isMobile: true, reducedMotion: reduz ? 'reduce' : 'no-preference', locale: 'pt-BR' });
  const pg = await cx.newPage(), erros = []; pg.on('pageerror', e => erros.push('ERRO ' + e.message + ' ' + String(e.stack || '').split('\n').slice(1, 3).map(x => x.trim().replace(/http:\/\/localhost:\d+\/quem-foi\//g, '')).join(' < '))); pg.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/favicon|WebSocket connection/.test(m.text())) erros.push(m.type() + ' ' + m.text().slice(0, 200)); });
  pg.on('response', r => { if (r.status() >= 400 && !/favicon/.test(r.url())) erros.push(r.status() + ' ' + r.url()); });
  await pg.route(u => !/^(localhost|127\.0\.0\.1)$/.test(new URL(u).hostname), r => { erros.push('pediu internet: ' + r.request().url().slice(0, 120)); return r.abort(); });
  await pg.addInitScript(ws => { window.QP_SERVIDORES = [ws]; }, srv.ws); if (antes) await pg.addInitScript(antes);
  await pg.goto(url || srv.url); return { cx, pg, erros };
}

/* mede a tela inteira: texto cortado, botao pequeno, coisa fora da tela, botao coberto, texto sobre texto. Roda dentro da pagina. */
export const mede = (pg, fora = '') => pg.evaluate(fora => {
  const W = innerWidth, H = innerHeight, r = [], diz = (t, e, x = '') => r.push(t + ' | ' + nome(e) + (x ? ' | ' + x : ''));
  const nome = e => (e.id ? '#' + e.id : e.tagName.toLowerCase() + (typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\s+/).join('.') : '')) + ' "' + (e.getAttribute('aria-label') || e.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40) + '"';
  const fol = document.querySelector('#folha:not([hidden])'); const ve = e => { if (fora && e.closest(fora)) return false; if (fol && !fol.contains(e)) return false; for (let x = e; x && x !== document.documentElement; x = x.parentElement) { const s = getComputedStyle(x); if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity < .05) return false; } const b = e.getBoundingClientRect(); return b.width > 1 && b.height > 1; };
  const rola = (e, eixo) => { for (let x = e.parentElement; x; x = x.parentElement) { const s = getComputedStyle(x); if (/auto|scroll/.test(eixo === 'y' ? s.overflowY : s.overflowX) && (eixo === 'y' ? x.scrollHeight > x.clientHeight + 1 : x.scrollWidth > x.clientWidth + 1)) return x; } return null; };
  const corta = (e, b, eu) => { let L = 0, T = 0, R = W, B = H; for (let x = eu ? e : e.parentElement; x; x = x.parentElement) { const s = getComputedStyle(x); if (s.overflowX !== 'visible' || s.overflowY !== 'visible') { const q = x.getBoundingClientRect(); L = Math.max(L, q.left); R = Math.min(R, q.right); T = Math.max(T, q.top); B = Math.min(B, q.bottom); } } return [b.left < L - 1, b.top < T - 1, b.right > R + 1, b.bottom > B + 1]; };
  if (document.documentElement.scrollWidth > W + 1) r.push('pagina mais larga que a tela: ' + document.documentElement.scrollWidth + ' > ' + W);
  const tocaveis = [...document.querySelectorAll('button,a[href],input,select,textarea,[role=button],[role=tab],[role=checkbox],[tabindex="0"]')].filter(ve);
  for (const e of tocaveis) { const b = e.getBoundingClientRect(); if (b.width < 43.5 || b.height < 43.5) diz('botao pequeno', e, Math.round(b.width) + 'x' + Math.round(b.height));
    if (b.left < W && b.right > 0 && (b.left < -1 || b.right > W + 1) && !rola(e, 'x')) diz('botao passa da beirada', e, Math.round(b.left) + '..' + Math.round(b.right));
    const cx = b.left + b.width / 2, cy = b.top + b.height / 2, dentro = cx > 0 && cy > 0 && cx < W && cy < H; if (!dentro) { if (!rola(e, 'y') && !rola(e, 'x')) diz('botao fora da tela', e, Math.round(b.left) + ',' + Math.round(b.top)); continue; }
    if (e.disabled) continue; const em = document.elementFromPoint(cx, cy), c = corta(e, b); const gruda = em?.closest('.cab') && rola(e, 'y'); if (em && !gruda && !em.closest('.qa-cena') && !e.contains(em) && !em.contains(e) && !(rola(e, 'y') && (c[1] || c[3])) && !(rola(e, 'x') && (c[0] || c[2]))) { const jan = em.closest('[role=dialog],dialog,.folha,#folha'); if (!(jan && !jan.contains(e))) diz('botao coberto', e, 'por ' + nome(em)); } }
  const textos = []; const an = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); while (an.nextNode()) { const n = an.currentNode, e = n.parentElement; if (!n.data.trim() || /SCRIPT|STYLE|NOSCRIPT/.test(e.tagName) || !ve(e)) continue;
    const g = document.createRange(); g.selectNodeContents(n); const bs = [...g.getClientRects()].filter(b => b.width > 1 && b.height > 1); if (!bs.length) continue; const u = { left: Math.min(...bs.map(b => b.left)), right: Math.max(...bs.map(b => b.right)), top: Math.min(...bs.map(b => b.top)), bottom: Math.max(...bs.map(b => b.bottom)) };
    const c = corta(e, u, true), ry = rola(e, 'y'), rx = rola(e, 'x'); if ((c[0] || c[2]) && !rx) diz('texto cortado de lado', e, Math.round(u.left) + '..' + Math.round(u.right)); if ((c[1] || c[3]) && !ry) diz('texto cortado em cima ou embaixo', e, Math.round(u.top) + '..' + Math.round(u.bottom));
    for (let x = e, i = 0; x && i < 3; x = x.parentElement, i++) { const s = getComputedStyle(x); if (s.textOverflow === 'ellipsis' && x.scrollWidth > x.clientWidth + 1) { diz('texto com reticencias', x); break; } }
    const f = parseFloat(getComputedStyle(e).fontSize); if (f < 10) diz('letra pequena', e, f + 'px');
    for (const b of bs) if (b.bottom > 0 && b.top < H && b.right > 0 && b.left < W && !(c[1] || c[3] || c[0] || c[2])) textos.push([e, b]); }
  const visto = new Set; for (let i = 0; i < textos.length; i++) for (let j = i + 1; j < textos.length; j++) { const [a, p] = textos[i], [b, q] = textos[j]; if (a === b || a.contains(b) || b.contains(a)) continue; const x = Math.min(p.right, q.right) - Math.max(p.left, q.left), y = Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top); if (x > 3 && y > Math.min(p.height, q.height) * .35) {
    /* so conta se os dois estao a mostra de verdade nesse ponto */
    const mx = Math.max(p.left, q.left) + x / 2, my = Math.max(p.top, q.top) + y / 2, pilha = document.elementsFromPoint(mx, my), ia = pilha.findIndex(k => a.contains(k) || k === a), ib = pilha.findIndex(k => b.contains(k) || k === b), cima = Math.min(ia, ib), baixo = Math.max(ia, ib); if (ia < 0 || ib < 0) continue;
    if (pilha.slice(cima, baixo).some(k => { const s = getComputedStyle(k); return (s.backgroundImage !== 'none' || /rgb\(|rgba\([^)]*, *(0?\.[5-9]\d*|1)\)/.test(s.backgroundColor)) && !k.contains(pilha[baixo]); })) continue;
    const k = nome(a) + nome(b); if (!visto.has(k)) { visto.add(k); diz('texto sobre texto', a, nome(b)); } } }
  return [...new Set(r)];
}, fora);

/* placar simples dos testes */
export const conta = () => { const r = { ok: 0, ruim: 0, linhas: [] }; return Object.assign((c, n, x = '') => { c ? r.ok++ : r.ruim++; const l = (c ? 'ok   ' : 'RUIM ') + n + (x !== '' ? '  ' + (typeof x === 'string' ? x : JSON.stringify(x)) : ''); r.linhas.push(l); console.log(l); return !!c; }, { fim: () => { console.log(r.ruim ? `RUIM ${r.ruim} de ${r.ok + r.ruim}` : `TUDO CERTO (${r.ok})`); process.exitCode = r.ruim ? 1 : 0; return r.ruim; } }); };
export const existe = f => fs.existsSync(path.join(JOGO, f));
