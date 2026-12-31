/* 14 letras de verdade: nao corta emoji no meio, tira controle, direcao de texto, invisiveis e pilhas de acento */
export const limpaNome = s => [...String(s || '').normalize('NFC').replace(/[<>&"'`\u0000-\u001f\u007f-\u009f\u00ad\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufe00-\ufe0f\ufeff\ufffc\ufffd]/g, '').replace(/(\p{M})\p{M}+/gu, '$1').replace(/\s+/g, ' ').trim()].slice(0, 14).join('').trim();
export const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
export const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const relogio = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
