/* Numeros do jogo. Metros, segundos, graus onde indicado. Skins NUNCA mexem aqui (ver catalogo.js). */
export const PASSO = 1 / 120; // relogio fixo da simulacao: o resultado nao depende do fps
export const FIS = { raio: .33, alt: 1.8, altAg: 1.28, olho: 1.66, olhoAg: 1.14, corre: 5.3, anda: 3.1, silencio: 2.2, mira: 2.7, agacha: 2.3, acel: 36, acelAr: 9, atrito: 11, pulo: 4.9, grav: 14.5 };
/* cad = tiros/min. vel = velocidade ao carregar. custo = moeda da rodada. queda = [comeca, termina, minimo] do dano por distancia.
   PRECISAO (graus, tres coisas separadas):
     esp = do quadril parado; espMira = mirando com a rajada quente (o 1o tiro mirando parado e exato: 0); espRaj = extra da rajada; espMov = correndo; aquece = calor por tiro (0..1). Na escopeta esp/espMira = raio do desenho do chumbo.
     rec = [subida, lado] do recuo real por tiro; padrao = desvio lateral da rajada (sempre o mesmo, da para aprender); volta = rapidez com que a mira volta (1/s).
     coice = forca do tranco SO VISUAL na arma e na camera (nao muda para onde a bala vai).
     apoiado = multiplica recuo e espalhamento agachado e parado.
   COLETE: colete = parte do dano que passa pelo colete. fura = forca para atravessar madeira, vidro e tecido; corpo = dano que sobra depois de atravessar alguem.
   RECARGA: rec1 = parcial, rec2 = vazia, conf = instante em que a municao entra (uma unica vez), fases = marcas para animacao e som {inclina, tira, troca, encaixa}.
   CICLO (ferrolho e bomba), segundos depois do tiro: ini = a mao comeca, abre, ejeta = capsula sai, fecha, fim. Cabe dentro da cadencia. */
const F = (conf, i, t, r) => ({ inclina: i, tira: t, troca: r, encaixa: conf });
export const ARMAS = {
  cais9: { nome: 'Cais-9', tipo: 'pistola', classe: 'pistola', auto: false, dano: 34, cab: 3.1, perna: .75, cad: 400, pente: 15, reserva: 45, rec1: 1.6, rec2: 1.95, conf: 1.18, fases: F(1.18, .16, .45, .95), saca: .4, miraT: .14, miraFov: 58, esp: 1.1, espMira: .3, espRaj: .9, espMov: 1.5, aquece: .34, rec: [1.05, .28], padrao: [0], volta: 9, coice: .7, queda: [9, 32, .54], colete: .56, fura: .5, vel: 1.06, chumbos: 1, custo: 0 },
  lume12: { nome: 'Lume-12', tipo: 'pistola', classe: 'pistola', auto: false, dano: 51, cab: 2.9, perna: .78, cad: 175, pente: 7, reserva: 35, rec1: 1.9, rec2: 2.3, conf: 1.42, fases: F(1.42, .18, .55, 1.12), saca: .48, miraT: .17, miraFov: 58, esp: 1.6, espMira: .5, espRaj: 1.7, espMov: 2.4, aquece: .7, rec: [2.6, .5], padrao: [0], volta: 7, coice: 1.2, queda: [13, 45, .66], colete: .74, fura: .8, vel: 1.03, chumbos: 1, custo: 700 },
  orla5: { nome: 'Orla-5', tipo: 'pistola', classe: 'pistola', auto: false, sup: true, dano: 34, cab: 3.1, perna: .75, cad: 440, pente: 18, reserva: 54, rec1: 1.65, rec2: 2, conf: 1.22, fases: F(1.22, .16, .46, .98), saca: .42, miraT: .14, miraFov: 58, esp: .95, espMira: .24, espRaj: .7, espMov: 1.3, aquece: .28, rec: [.8, .22], padrao: [0], volta: 9.5, coice: .55, queda: [15, 42, .58], colete: .6, fura: .5, vel: 1.06, chumbos: 1, custo: 500 },
  giro: { nome: 'SMG Giro', tipo: 'smg', classe: 'smg', auto: true, dano: 25, cab: 3, perna: .8, cad: 880, pente: 32, reserva: 128, rec1: 2, rec2: 2.4, conf: 1.5, fases: F(1.5, .2, .58, 1.22), saca: .5, miraT: .16, miraFov: 56, esp: 1.3, espMira: .45, espRaj: .7, espMov: 1.1, aquece: .12, rec: [.44, .3], padrao: [0, .3, .6, .3, -.2, -.6, -.9, -.3, .4, .9], volta: 8, coice: .5, queda: [11, 32, .5], colete: .62, fura: .5, vel: 1.03, chumbos: 1, custo: 1500 },
  riacho: { nome: 'SMG Riacho', tipo: 'smg', classe: 'smg', auto: true, sup: true, dano: 27, cab: 3, perna: .8, cad: 700, pente: 25, reserva: 100, rec1: 2.1, rec2: 2.5, conf: 1.6, fases: F(1.6, .2, .6, 1.3), saca: .54, miraT: .17, miraFov: 55, esp: 1.2, espMira: .32, espRaj: .6, espMov: 1.2, aquece: .13, rec: [.42, .2], padrao: [0, -.2, -.4, -.2, .2, .5, .7, .3], volta: 8.5, coice: .5, queda: [16, 42, .58], colete: .66, fura: .55, vel: 1.02, chumbos: 1, custo: 1700 },
  duna: { nome: 'Escopeta Duna', tipo: 'escopeta', classe: 'escopeta', auto: false, bomba: true, dano: 15, cab: 1.7, perna: .85, cad: 72, pente: 7, reserva: 28, umPorUm: true, entra: .45, cartucho: .62, conf: .4, ciclo: { ini: .14, abre: .24, ejeta: .31, fecha: .5, fim: .62 }, saca: .7, miraT: .2, miraFov: 60, esp: 3.1, espMira: 2.3, espRaj: 0, espMov: .6, aquece: 0, rec: [3.2, .6], padrao: [0], volta: 5, coice: 1.5, queda: [7, 22, .25], colete: .76, fura: .3, vel: .95, chumbos: 9, custo: 1400 },
  serra4: { nome: 'Serra-4', tipo: 'fuzil', classe: 'fuzil', auto: true, dano: 29, cab: 3.6, perna: .75, cad: 720, pente: 30, reserva: 120, rec1: 2.1, rec2: 2.55, conf: 1.63, fases: F(1.63, .22, .64, 1.35), saca: .65, miraT: .2, miraFov: 50, esp: 1.6, espMira: .16, espRaj: .55, espMov: 2.6, aquece: .14, rec: [.62, .26], padrao: [0, .1, .25, .5, .8, 1, .6, 0, -.6, -1, -1, -.4, .3, .8], volta: 7, coice: .7, queda: [24, 60, .72], colete: .78, fura: 1, corpo: .5, vel: .96, chumbos: 1, custo: 2900 },
  vetor6: { nome: 'Vetor-6', tipo: 'fuzil', classe: 'fuzil', auto: true, dano: 33, cab: 3.8, perna: .76, cad: 600, pente: 30, reserva: 90, rec1: 2.3, rec2: 2.9, conf: 1.75, fases: F(1.75, .24, .7, 1.45), saca: .7, miraT: .23, miraFov: 52, esp: 1.9, espMira: .2, espRaj: .7, espMov: 3, aquece: .18, rec: [.8, .34], padrao: [0, -.1, -.3, -.6, -.9, -.6, 0, .6, 1, 1, .5, -.3, -.8], volta: 6.2, coice: .9, queda: [28, 75, .78], colete: .82, fura: 1.1, corpo: .5, vel: .94, chumbos: 1, custo: 2700 },
  farol8: { nome: 'Farol-8', tipo: 'fuzil', classe: 'fuzil', auto: true, dano: 32, cab: 3.5, perna: .75, cad: 600, pente: 25, reserva: 100, rec1: 2.35, rec2: 2.85, conf: 1.8, fases: F(1.8, .24, .72, 1.5), saca: .7, miraT: .25, miraFov: 38, esp: 2, espMira: .1, espRaj: .45, espMov: 3.2, aquece: .15, rec: [.56, .2], padrao: [0, .2, .4, .2, -.2, -.5, -.3, .2, .6], volta: 6.8, coice: .65, queda: [34, 85, .8], colete: .8, fura: 1.05, corpo: .5, vel: .93, chumbos: 1, custo: 3100 },
  arco: { nome: 'Precisão Arco', tipo: 'sniper', classe: 'precisao', auto: false, ferrolho: true, dano: 115, cab: 3, perna: .75, cad: 46, pente: 5, reserva: 25, rec1: 2.8, rec2: 3.4, conf: 2.1, fases: F(2.1, .28, .85, 1.7), ciclo: { ini: .2, abre: .34, ejeta: .43, fecha: .66, fim: .8 }, saca: .95, miraT: .46, miraFov: 16, luneta: true, esp: 6, espMira: 0, espRaj: 0, espMov: 5, aquece: 0, rec: [3.6, .5], padrao: [0], volta: 4, coice: 1.6, queda: [90, 200, .9], colete: .92, fura: 1.7, corpo: .65, vel: .87, chumbos: 1, custo: 4500 },
  vigia: { nome: 'Precisão Vigia', tipo: 'sniper', classe: 'precisao', auto: false, dano: 62, cab: 3.2, perna: .78, cad: 180, pente: 10, reserva: 40, rec1: 2.5, rec2: 3, conf: 1.9, fases: F(1.9, .26, .78, 1.55), saca: .8, miraT: .27, miraFov: 22, luneta: true, esp: 4.5, espMira: .1, espRaj: .5, espMov: 4.2, aquece: .55, rec: [1.9, .5], padrao: [0], volta: 5, coice: 1.2, queda: [60, 150, .85], colete: .86, fura: 1.4, corpo: .6, vel: .91, chumbos: 1, custo: 3800 },
  mastro: { nome: 'Apoio Mastro', tipo: 'apoio', classe: 'apoio', auto: true, dano: 32, cab: 3, perna: .78, cad: 680, pente: 80, reserva: 160, rec1: 4.2, rec2: 4.9, conf: 3.3, fases: F(3.3, .4, 1.3, 2.7), saca: 1.05, miraT: .34, miraFov: 54, esp: 3.3, espMira: .3, espRaj: .7, espMov: 4.6, aquece: .1, apoiado: .5, rec: [.6, .4], padrao: [0, .4, .7, .2, -.5, -.8, -.2, .5], volta: 5.5, coice: .8, queda: [32, 80, .8], colete: .82, fura: 1.2, corpo: .5, vel: .84, chumbos: 1, custo: 4200 },
  faca: { nome: 'Faca', tipo: 'faca', classe: 'faca', dano: 55, costas: 150, cad: 105, alcance: 2.1, saca: .35, colete: .85, coice: 0, vel: 1.12, pente: 0, reserva: 0 },
  granada: { nome: 'Granada', tipo: 'granada', classe: 'granada', dano: 125, raio: 6.5, pavio: 2.9, forca: 15, saca: .45, colete: .6, coice: 0, vel: 1.05, pente: 1, reserva: 0, custo: 300 }
};
/* Arremesso (segundos a partir do toque): pino = pino sai (antes disso da para desistir), solta = da soltura ate sair da mao, volta = a arma volta.
   cozinha = o pavio ja corre na mao enquanto segura. Fumaca: abre/dura/some; parada = so abre depois de parar. Luz: alcance do clarao e tempo cego no maximo. */
export const GRANADAS = {
  frag: { nome: 'Granada', pino: .28, solta: .12, volta: .42, pavio: 2.9, cozinha: true, forca: 15 },
  fumaca: { nome: 'Fumaça', pino: .28, solta: .12, volta: .42, pavio: 1.5, parada: true, forca: 14, abre: 1.3, dura: 14, some: 3.5, raio: 3.7 },
  luz: { nome: 'Clarão', pino: .24, solta: .12, volta: .4, pavio: 1.5, forca: 16, perto: 6, alcance: 28, cega: 3.2 }
};
export const PADRAO_GRANADAS = { frag: 1, fumaca: 1, luz: 1 };
/* Um toque nunca some: se a arma esta ocupada, o pedido espera este tempo (segundos). */
export const FILA = { tiro: .3, recarrega: 1.5, granada: 1.2 };
/* Material: fura = [custo fixo, custo por metro] para a bala atravessar (sem fura = para ali); quica = quanto a granada devolve; raspa = quanto da velocidade de lado sobra. */
export const MATERIAL = {
  concreto: { quica: .42, raspa: .8 }, metal: { quica: .5, raspa: .86 }, tijolo: { quica: .4, raspa: .76 }, madeira: { fura: [.1, 4], quica: .36, raspa: .74 }, vidro: { fura: [.06, 1], quica: .45, raspa: .88 },
  tecido: { fura: [.05, .8], quica: .12, raspa: .5 }, terra: { quica: .2, raspa: .55 }, areia: { quica: .08, raspa: .35 }, agua: { quica: .05, raspa: .3 }
};
export const INSPECAO = 1.8; // duracao da inspecao (so visual, cancelavel)
export const CLASSES = [['fuzil', 'Fuzis'], ['smg', 'SMGs'], ['escopeta', 'Escopeta'], ['precisao', 'Precisão'], ['apoio', 'Apoio'], ['pistola', 'Pistolas'], ['faca', 'Facas']];
export const PRIMARIAS = ['serra4', 'vetor6', 'farol8', 'giro', 'riacho', 'duna', 'arco', 'vigia', 'mastro'], SECUNDARIAS = ['cais9', 'lume12', 'orla5'];
export const TIMES = [{ nome: 'Guarda', cor: '#6fb1ff' }, { nome: 'Ressaca', cor: '#ff9258' }];
export const MODOS = {
  treino: { nome: 'Treino', times: 2, meta: 0, min: 0 },
  equipes: { nome: 'Mata-mata em equipe', times: 2, meta: 40, min: 8 },
  todos: { nome: 'Todos contra todos', times: 0, meta: 20, min: 8 },
  intervencao: { nome: 'Intervenção', times: 2, meta: 7, compra: 12, acao: 95, ativa: 3, transmite: 35, interrompe: 5, intervalo: 6, troca: 6, extras: 3 }
};
export const RENASCE = 3.5, REGENERA = { espera: 6, porSeg: 14 };
