/* Numeros do jogo. Metros, segundos, graus onde indicado. */
export const FIS = { raio: .33, alt: 1.8, altAg: 1.28, olho: 1.66, olhoAg: 1.14, corre: 5.3, anda: 3.1, mira: 2.7, agacha: 2.3, acel: 48, acelAr: 9, atrito: 11, pulo: 4.9, grav: 14.5 };
/* cad = tiros por minuto; esp = espalhamento base em graus; rec = [subida, lado] em graus por tiro; padrao = desvio lateral ao longo da rajada (-1..1); queda = [comeca, termina, minimo] do dano por distancia */
export const ARMAS = {
  carabina: { nome: 'MR-4', tipo: 'fuzil', auto: true, dano: 31, cab: 3.6, perna: .75, cad: 740, pente: 30, reserva: 120, recarga: 2.35, recargaSeca: 2.9, saca: .65, miraT: .2, miraFov: 50, esp: 1.5, espMira: .12, espMov: 2.6, rec: [.62, .26], padrao: [0, .1, .25, .5, .8, 1, .6, 0, -.6, -1, -1, -.4, .3, .8], volta: 7, queda: [22, 60, .72], vel: .96, chumbos: 1 },
  ak: { nome: 'KV-74', tipo: 'fuzil', auto: true, dano: 37, cab: 3.8, perna: .75, cad: 600, pente: 30, reserva: 90, recarga: 2.5, recargaSeca: 3.1, saca: .7, miraT: .23, miraFov: 52, esp: 1.8, espMira: .16, espMov: 3.1, rec: [.86, .36], padrao: [0, -.1, -.3, -.6, -.9, -.6, 0, .6, 1, 1, .5, -.3, -.8], volta: 6.2, queda: [25, 70, .76], vel: .94, chumbos: 1 },
  smg: { nome: 'V-9', tipo: 'smg', auto: true, dano: 24, cab: 3, perna: .8, cad: 880, pente: 32, reserva: 128, recarga: 2.05, recargaSeca: 2.5, saca: .5, miraT: .16, miraFov: 56, esp: 1.7, espMira: .3, espMov: 1.7, rec: [.44, .3], padrao: [0, .3, .6, .3, -.2, -.6, -.9, -.3, .4, .9], volta: 8, queda: [12, 38, .55], vel: 1.03, chumbos: 1 },
  escopeta: { nome: 'BR-12', tipo: 'escopeta', auto: false, dano: 15, cab: 1.7, perna: .85, cad: 72, pente: 7, reserva: 28, recarga: .62, umPorUm: true, saca: .7, miraT: .2, miraFov: 60, esp: 3.4, espMira: 2.7, espMov: 1, rec: [3.2, .6], padrao: [0], volta: 5, queda: [8, 26, .25], vel: .95, chumbos: 9 },
  sniper: { nome: 'LR-338', tipo: 'sniper', auto: false, dano: 98, cab: 3, perna: .82, cad: 46, pente: 5, reserva: 25, recarga: 3.1, recargaSeca: 3.6, saca: .95, miraT: .3, miraFov: 16, luneta: true, esp: 6, espMira: .02, espMov: 5, rec: [3.6, .5], padrao: [0], volta: 4, queda: [80, 200, .9], vel: .87, chumbos: 1 },
  pistola: { nome: 'P-45', tipo: 'pistola', auto: false, dano: 33, cab: 3.4, perna: .75, cad: 400, pente: 12, reserva: 48, recarga: 1.65, recargaSeca: 2, saca: .4, miraT: .14, miraFov: 58, esp: 1.2, espMira: .25, espMov: 1.6, rec: [1.15, .3], padrao: [0], volta: 9, queda: [14, 40, .6], vel: 1.06, chumbos: 1 },
  faca: { nome: 'Faca', tipo: 'faca', dano: 55, costas: 150, cad: 105, alcance: 2.1, saca: .35, vel: 1.12, pente: 0, reserva: 0 },
  granada: { nome: 'Granada', tipo: 'granada', dano: 125, raio: 6.5, pavio: 2.6, forca: 15, saca: .45, vel: 1.05, pente: 1, reserva: 0 }
};
export const PRIMARIAS = ['carabina', 'ak', 'smg', 'escopeta', 'sniper'];
export const TIMES = [{ nome: 'Vanguarda', cor: '#5fa8ff' }, { nome: 'Corvos', cor: '#ff8a4c' }];
export const MODOS = { equipes: { nome: 'Confronto em equipes', times: 2, meta: 40, min: 8 }, todos: { nome: 'Todos contra todos', times: 0, meta: 20, min: 8 } };
export const RENASCE = 3.5, REGENERA = { espera: 6, porSeg: 14 };
