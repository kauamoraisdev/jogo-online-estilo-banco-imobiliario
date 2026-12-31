/* Desenhos da HUD (originais, feitos a mao em SVG). ico(nome) = icone 24x24 de linha; arma(k) = silhueta 128x40 cheia. Dono: mz-hud. Devolvem texto SVG fixo: nunca recebem texto de fora. */
const I = {
  atira: '<path class="ch" d="M9.200 15.800V11c0-3.700 1.300-6.700 2.800-8.500 1.500 1.800 2.800 4.800 2.800 8.500v4.800z"/><path class="ch" d="M9.200 17.300h5.600v2.500H9.200zM8.400 21h7.200v1.300H8.400z"/>',
  mira: '<circle cx="12" cy="12" r="6.600"/><path d="M12 2.500v5M12 16.500v5M2.500 12h5M16.500 12h5"/><circle class="ch" cx="12" cy="12" r="1"/>',
  pula: '<path d="M12 14.500V4M7.200 8.800L12 4l4.800 4.800"/><path d="M5.500 19.500c1.800-1.700 4-2.500 6.500-2.500s4.700.8 6.500 2.500"/>',
  agacha: '<circle class="ch" cx="14.200" cy="5.300" r="2.400"/><path d="M12.600 9.800L8.200 13.600l5.300 2.200-.9 5M8.200 13.600l-2 6.900M13 10.500l2.300 3 3.500.4" stroke-width="2.300"/>',
  silencio: '<path class="ch" d="M8 2.800c2.100 0 3 2.200 3 4.500 0 2-.8 3.200-.9 4.900H5.900C5.800 10.500 5 9.300 5 7.300c0-2.300.9-4.500 3-4.500zM6 13.800h4v1.300a2 2 0 0 1-4 0z"/><path class="ch" d="M16 7.300c2.100 0 3 2.200 3 4.500 0 2-.8 3.200-.9 4.900h-4.200c-.1-1.700-.9-2.900-.9-4.900 0-2.300.9-4.500 3-4.500zM14 18.300h4v1.300a2 2 0 0 1-4 0z"/>',
  recarrega: '<path d="M19.300 12a7.300 7.300 0 1 1-2.300-5.300"/><path d="M19.500 3v4.500H15"/><path class="ch" d="M10.600 15.500v-4.200c0-1.300.6-2.600 1.400-3.400.8.8 1.400 2.100 1.400 3.400v4.200z"/>',
  frag: '<path d="M12 9c3.700 0 5.800 2.500 5.800 5.900 0 3.500-2.200 6.300-5.800 6.300s-5.800-2.800-5.800-6.300C6.200 11.500 8.300 9 12 9z"/><path d="M10 9V6h4v3M14 6.500h2.500l2.200 4.700M10 6L8.300 4.300"/><path d="M6.500 13.400h11M6.600 17.200h10.800M12 9v12" stroke-width="1.100"/>',
  fumaca: '<path d="M8.500 11h7v10.200h-7zM10.500 11V8.500h3V11M13.500 9l2.700 1.200v3"/><path d="M8.500 14.200h7" stroke-width="1.100"/><path d="M6.200 6.700A2.300 2.300 0 0 1 8 3.400a3.200 3.200 0 0 1 5.900-.4 2.500 2.500 0 0 1 3.600 2.600"/>',
  luz: '<path d="M8.500 10.800h7v10.400h-7zM10.500 10.800V8.500h3v2.300M13.500 9l2.700 1.200v3"/><path class="ch" d="M11 13.500h2v1.800h-2zM11 17h2v1.800h-2z"/><path d="M12 5.800V2.600M7.600 6.800L5.500 4.500M16.400 6.800l2.100-2.300"/>',
  ativa: '<path d="M12 11.500V21M8.500 21h7"/><circle class="ch" cx="12" cy="9.300" r="1.900"/><path d="M8.300 12.700a5 5 0 0 1 0-6.800M15.700 5.900a5 5 0 0 1 0 6.800M5.500 15.200a8.700 8.700 0 0 1 0-11.800M18.500 3.400a8.700 8.700 0 0 1 0 11.800"/>',
  interrompe: '<path d="M12 12.500V21M8.500 21h7"/><circle class="ch" cx="12" cy="9.300" r="1.900"/><path d="M8.300 12.700a5 5 0 0 1 0-6.800M15.700 5.900a5 5 0 0 1 0 6.800"/><path d="M4 3.500l16 14.500" stroke-width="2.200"/>',
  inspeciona: '<path d="M2.500 12S6 5.800 12 5.800 21.500 12 21.500 12 18 18.200 12 18.200 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="2.800"/>',
  oculta: '<path d="M2.500 12S6 5.800 12 5.800 21.500 12 21.500 12 18 18.200 12 18.200 2.500 12 2.500 12z"/><path d="M4 4.500l16 15"/>',
  troca: '<path d="M4 8.500h14M14.500 5L18 8.500 14.500 12M20 15.500H6M9.500 12L6 15.500 9.500 19"/>',
  voz: '<path d="M9.200 6a2.800 2.800 0 0 1 5.600 0v5.200a2.800 2.800 0 0 1-5.600 0z"/><path d="M5.800 11a6.200 6.200 0 0 0 12.400 0M12 17.200V21M9 21h6"/>',
  marca: '<path d="M12 21.500c-3.700-4.600-6.300-8-6.300-11.500a6.300 6.300 0 0 1 12.600 0c0 3.500-2.600 6.900-6.300 11.500z"/><path d="M12 6.800v3.800M12 13v.2" stroke-width="2.100"/>',
  placar: '<path d="M3.500 5.500h17v13h-17zM12 5.500v13M3.500 10h17M6 14.300h3.500M14.500 14.300H18"/>',
  pausa: '<path d="M8 4.500v15M16 4.500v15" stroke-width="3"/>',
  compra: '<path d="M5 8h14l-1 12.500H6z"/><path d="M8.700 10.500V6.800a3.300 3.300 0 0 1 6.600 0v3.700"/>',
  colete: '<path class="ch" d="M8.200 2.800C8.700 5 10 6.200 12 6.200s3.300-1.200 3.800-3.400L19 5v6.200L17.500 13v8.200h-11V13L5 11.200V5z"/>',
  capacete: '<path class="ch" d="M3.500 15.500v-1.800C3.500 8.500 7 5 12 5s8.500 3.500 8.500 8.700v3.800H15l-1.300-2.900H9.800z"/>',
  cabeca: '<circle cx="12" cy="10.500" r="4.200"/><path d="M12 2.800v3.500M12 14.700V18M4.300 10.500h3.500M16.200 10.500h3.500M7 21.500c.6-2 2.500-3.300 5-3.300s4.400 1.300 5 3.300"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>', ok: '<path d="M4.500 12.500l5 5 10-11" stroke-width="2.200"/>', mais: '<path d="M12 5v14M5 12h14"/>', menos: '<path d="M5 12h14"/>',
  desfaz: '<path d="M8.500 5L4 9.500 8.500 14"/><path d="M4.500 9.500H14a5.500 5.500 0 0 1 0 11h-4"/>', refaz: '<path d="M15.500 5L20 9.500 15.500 14"/><path d="M19.500 9.500H10a5.500 5.500 0 0 0 0 11h4"/>',
  testa: '<path class="ch" d="M8 5l11 7-11 7z"/>', trava: '<path d="M6 11h12v9.500H6z"/><path d="M8.500 11V7.800a3.500 3.500 0 0 1 7 0V11"/>', solta: '<path d="M6 11h12v9.500H6z"/><path d="M8.500 11V7.300a3.500 3.500 0 0 1 6.700-1.500"/>',
  giro: '<path d="M3.500 12c0-2.500 3.800-4.500 8.500-4.500s8.500 2 8.500 4.500-3.800 4.500-8.500 4.500"/><path d="M14.700 13.300L11.500 16.500l3.200 3.200"/>', alinha: '<path d="M12 3v18"/><path d="M5 6.500h14v3.500H5zM7.500 14h9v3.500h-9z"/>',
  ajuste: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.200"/><circle cx="9" cy="17" r="2.200"/>', ant: '<path d="M14.500 5.500L8 12l6.500 6.500"/>', prox: '<path d="M9.500 5.500L16 12l-6.500 6.500"/>',
  alavanca: '<circle cx="12" cy="12" r="8.500"/><circle class="ch" cx="12" cy="12" r="3.300"/>', repete: '<path d="M5 10.500A7 7 0 0 1 17.500 7l2 2M19.500 4.500V9H15M19 13.500A7 7 0 0 1 6.500 17l-2-2M4.500 19.500V15H9"/>'
};
/* silhuetas: cada arma e uma soma de pecas (preenchimento junta tudo) */
const fz = (...p) => p.join('');
const A = {
  serra4: fz('M3 12h15l5 2.200h13v4.600H25l-9 7.200H6l-3-1.500z', 'M35 10.500h36V22H35z', 'M38 8.600h56v2.500H38z', 'M44 4.500h8v4.600h-8z', 'M70 11h27v8.800H70z', 'M91 4.800h3.400V11H91z', 'M96 13.200h20v3H96z', 'M114 12h9.500v5.400H114z', 'M41 21h8.600L45 34h-8.600z', 'M56 21h11l4.300 14-10 3z', 'M49 21h9v1.500l-2 5h-7.500l.6-1.600h5.700l1.300-3.400H49z'),
  vetor6: fz('M2 14l22-2.500h12v7.500L22 21 6 27H2z', 'M35 10h32v11.500H35z', 'M42 7.500h22V11H42z', 'M66 11h26v3.200l-3 6.300H66z', 'M66 8h24v2.300H66z', 'M90 12h28v3H90z', 'M107 6h3v7h-3z', 'M116 11.200h8v4.600h-8z', 'M39 21h8l-4 12.500h-8z', 'M55 21h10.500c.6 6 3 10.500 7.500 14.500l-8.500 4C58.500 34.500 55.500 28.500 55 21z', 'M47 21h9v1.500l-2 5h-7.500l.6-1.600h5.700l1.300-3.400H47z'),
  farol8: fz('M3 11h40v14H21l-2 3H3z', 'M42 11h42v9.500H42z', 'M84 13h30v3.400H84z', 'M112 11.700h9v6h-9z', 'M46 7.800h20v3.600H46z', 'M41 2h29v6.200H41z', 'M38 3.400h4v3.500h-4zM69 1h5v8.200h-5z', 'M25 24h11.500l3 13-10.500 1.500z', 'M55 20h8.500l-4 12.500H51z', 'M62 20h10v1.500l-2 5h-9l.6-1.600h7.300l1.300-3.400H62z', 'M74 20h6.500l-1 7.500h-4z'),
  giro: fz('M20 11h47v11H20z', 'M66 12.700h20v7.600H66z', 'M85 14.200h14v3.600H85z', 'M25 7.500h36v4H25z', 'M54 4.500h3.500v4H54z', 'M21 12h-16v13h3.500V15.500H21z', 'M27 21h8.600L32 33h-8.400z', 'M46 21h8.500v18H46z', 'M35 21h12v1.500l-1.500 5h-10l.5-1.600h8.300l1-3.400H35z', 'M70 20h6v8h-4.500z'),
  riacho: fz('M22 11h38v11H22z', 'M59 10h54v10.600H59z', 'M27 7.500h30v4H27z', 'M30 4h5v4h-5z', 'M23 12.500H6V10H3v16h3v-9l17 1.500z', 'M28 21h8.600L33 33h-8.400z', 'M45 21h9l4 15.500-8.700 2.300z', 'M36 21h10v1.500l-1.500 5h-9l.5-1.600h7.300l1-3.400H36z'),
  duna: fz('M2 16l21-4.500h12v7L22 21.500 7 27.500H2z', 'M34 10.500h32V21H34z', 'M65 10.800h58v3.200H65z', 'M65 15.500h50v3.700H65z', 'M74 14.200h25v7.300H74z', 'M118 8.300h2.600v3H118z', 'M37 20.500h8L40 30h-8.500z', 'M45 20.500h10V22l-1.800 4.500h-9l.5-1.500h7.300l1.200-3H45z'),
  arco: fz('M2 14.500h20l8-2.500h12v8H31l-8 2.500-9 4.500H2z', 'M40 12h34v8.500H40z', 'M73 14h50v2.600H73z', 'M118 12.700h8V18h-8z', 'M73 13h21v6H73z', 'M43 2.600h34v6.200H43z', 'M38 1.500h6v8.400h-6zM75 .8h8V10.400h-8z', 'M50 8h4v5h-4zM66 8h4v5h-4z', 'M41 20h8l-4 11h-8z', 'M57 20h9v6.500h-9z', 'M44 14h-5.500v5.500H36V11h8z', 'M85 19h2l-6 17h-2zM87 19h2l5 17h-2z'),
  vigia: fz('M3 11.500h18l5 2.500h11v5.500H26l-8 6H3z', 'M36 10.500h36V21H36z', 'M71 11h28v8.300H71z', 'M98 13.200h18v2.900H98z', 'M114 11.900h11v5.500h-11z', 'M46 2.600h26v5.800H46z', 'M42 1.600h5v7.800h-5zM71 1h6v9h-6z', 'M51 8h3.500v3H51zM64 8h3.500v3H64z', 'M41 20.500h8.300L45 33h-8.300z', 'M57 20.500h11l1.300 11.500H58.500z', 'M49 20.500h9V22l-2 4.700h-7.500l.6-1.500h5.700l1.300-3.200H49z'),
  mastro: fz('M2 13h19l4 1.500h10V21H22l-7 6H2z', 'M34 9.500h42V22H34z', 'M75 11h22v8.500H75z', 'M96 13.200h20v3.200H96z', 'M113 11.700h11v6h-11z', 'M42 6h20v4H42zM45 3.500h13V6H45z', 'M50 21h24v16H50z', 'M46 12h6v11h-6z', 'M38 21h8l-4 12h-8z', 'M92 19h2.600l-6 18H86zM94 19h2.600l7 18H101z', 'M79 5.500h12v2.300h-9V11h-3z'),
  cais9: fz('M40 9h45v9.500H40z', 'M41 18h36v4.500H58l-2 2H41z', 'M41 22h15l-4.500 16H37z', 'M79 7h3v2.500h-3zM42 7h4v2.500h-4z', 'M56 22h14v1.500L67.500 30H55l.6-1.700h10.700l1.500-4.300H56z', 'M85 11.500h3v4h-3z'),
  lume12: fz('M36 6.500h57v11H36z', 'M36 17h50v6H58l-2 2H36z', 'M38 23h17.500L51 39.500H34z', 'M85 4.300h4v2.800h-4zM38 4h6v3h-6z', 'M93 9h4v5.500h-4z', 'M55 23h17v1.500L69 32H54l.7-1.800h13l1.700-5.200H55z', 'M30 7h7v5h-4z'),
  orla5: fz('M24 9h43v9.300H24z', 'M25 18h34v4.500H42l-2 2H25z', 'M25 22h14.500L35 37.500H21z', 'M66 8.200h40v10H66z', 'M26 7h4v2.500h-4zM61 7h3v2.500h-3z', 'M40 22h13.500v1.500L51 30H39l.6-1.700h10.200l1.500-4.300H40z'),
  faca: fz('M20 17.500h27v7H23c-3 0-4.500-3.500-3-7z', 'M47 14.500h3.500v13H47z', 'M50 16.500h48c6 0 10 2.200 13 5.500-4 1.800-9 2.500-15 2.500H50z'),
  granada: fz('M57 13h16c6 2.500 8 7 8 12 0 7-5 12-16 12S49 32 49 25c0-5 2-9.500 8-12z', 'M59 6h13v6H59z', 'M71 6.500h9l6 13-3.500 1.500L77.500 10H71z'),
  queda: 'M61 4h7v18h10L64.500 37 51 22h10z'
};
const svg = (d, vb, c) => `<svg class="${c}" viewBox="${vb}" aria-hidden="true">${d}</svg>`;
export const ico = n => svg(I[n] || I.x, '0 0 24 24', 'ic'), temIco = n => n in I;
export const arma = k => svg(`<path d="${A[k] || A.granada}"/>`, '0 0 128 40', 'sil');
export const ICONES = Object.keys(I), SILHUETAS = Object.keys(A);
/* toque de verdade com qualquer dedo: o "click" do navegador nao existe para o segundo dedo na tela. ja = vale ao encostar. Rolar a lista cancela sozinho (pointercancel). click com detail 0 = teclado ou leitor de tela */
export function toca(e, f, ja) {
  let p = null; const fim = () => { p = null; e.classList.remove('ap'); };
  e.addEventListener('pointerdown', v => { if (e.disabled) return; p = { id: v.pointerId, x: v.clientX, y: v.clientY }; e.classList.add('ap'); if (ja) f(v); });
  e.addEventListener('pointerup', v => { const q = p; fim(); if (q && q.id === v.pointerId && !ja && Math.hypot(v.clientX - q.x, v.clientY - q.y) < 14) f(v); });
  e.addEventListener('pointercancel', fim); e.addEventListener('pointerleave', fim); e.addEventListener('click', v => { if (v.detail === 0 && !e.disabled) f(v); });
  e.addEventListener('touchend', v => { if (v.cancelable) v.preventDefault(); }); return e; // sem isto o navegador ainda manda um clique para o que aparecer embaixo do dedo quando este botao fecha uma janela
}
/* rolagem com o dedo quando a tela esta girada por CSS (o navegador rolaria no eixo errado) */
export function rola(e) { let y = null; const g = () => document.documentElement.classList.contains('girada'), P = v => innerWidth - v.clientX; e.addEventListener('pointerdown', v => { y = g() ? P(v) : null; }); e.addEventListener('pointermove', v => { if (y === null || v.buttons === 0) return; const n = P(v); e.scrollTop += y - n; y = n; }); return e; }
