/* Quebrou, pagou — motor de regras. Puro: sem DOM, sem timer; S e sempre JSON. */
(function () {
  'use strict';

  // ---------------------------------------------------------------- tabuleiro
  var ALUGUEL = {
    a60: [2, 10, 30, 90, 160, 250], b60: [4, 20, 60, 180, 320, 450],
    100: [6, 30, 90, 270, 400, 550], 120: [8, 40, 100, 300, 450, 600],
    140: [10, 50, 150, 450, 625, 750], 160: [12, 60, 180, 500, 700, 900],
    180: [14, 70, 200, 550, 750, 950], 200: [16, 80, 220, 600, 800, 1000],
    220: [18, 90, 250, 700, 875, 1050], 240: [20, 100, 300, 750, 925, 1100],
    260: [22, 110, 330, 800, 975, 1150], 280: [24, 120, 360, 850, 1025, 1200],
    300: [26, 130, 390, 900, 1100, 1275], 320: [28, 150, 450, 1000, 1200, 1400],
    350: [35, 175, 500, 1100, 1300, 1500], 400: [50, 200, 600, 1400, 1700, 2000]
  };
  var CUSTO = [50, 50, 100, 100, 150, 150, 200, 200];
  function L(id, n, uf, g, p, tab) { return { id: id, n: n, uf: uf, t: 'lugar', g: g, p: p, al: ALUGUEL[tab || p].slice(), casa: CUSTO[g], hip: p / 2 }; }
  function A(n, uf) { return { id: 'aviao', n: n, uf: uf, t: 'aero', g: null, p: 200, al: [25, 50, 100, 200], casa: 0, hip: 100 }; }
  function K(id, n, uf) { return { id: id, n: n, uf: uf, t: 'comp', g: null, p: 150, al: [4, 10], casa: 0, hip: 75 }; }
  function E(id, n, t) { return { id: id, n: n, uf: '', t: t, g: null, p: 0, al: [], casa: 0, hip: 0 }; }
  var CASAS = [
    E('saida', 'Saída', 'saida'),
    L('veropeso', 'Ver-o-Peso', 'PA', 0, 60, 'a60'),
    E('prenda', 'Prenda', 'prenda'),
    L('amazonas', 'Teatro Amazonas', 'AM', 0, 60, 'b60'),
    E('imposto', 'Imposto de Renda', 'imposto'),
    A('Aeroporto de Salvador', 'BA'),
    L('lencois', 'Lençóis Maranhenses', 'MA', 1, 100),
    E('sorte', 'Sorte', 'sorte'),
    L('jeri', 'Jericoacoara', 'CE', 1, 100),
    L('jangada', 'Porto de Galinhas', 'PE', 1, 120),
    E('castigo', 'Prisão', 'prisao'),
    L('pelourinho', 'Pelourinho', 'BA', 2, 140),
    K('itaipu', 'Usina de Itaipu', 'PR'),
    L('lacerda', 'Elevador Lacerda', 'BA', 2, 140),
    L('noronha', 'Fernando de Noronha', 'PE', 2, 160),
    A('Aeroporto de Brasília', 'DF'),
    L('congresso', 'Congresso Nacional', 'DF', 3, 180),
    E('prenda', 'Prenda', 'prenda'),
    L('catedral', 'Catedral de Brasília', 'DF', 3, 180),
    L('pantanal', 'Pantanal', 'MT', 3, 200),
    E('ferias', 'Férias', 'ferias'),
    L('cataratas', 'Cataratas do Iguaçu', 'PR', 4, 220),
    E('sorte', 'Sorte', 'sorte'),
    L('botanico', 'Jardim Botânico de Curitiba', 'PR', 4, 220),
    L('gramado', 'Gramado', 'RS', 4, 240),
    A('Aeroporto de Guarulhos', 'SP'),
    L('pampulha', 'Igreja da Pampulha', 'MG', 5, 260),
    L('ponte', 'Ponte Estaiada', 'SP', 5, 260),
    K('porto', 'Porto de Santos', 'SP'),
    L('masp', 'MASP', 'SP', 5, 280),
    E('policia', 'Vá para a prisão', 'vaprisao'),
    L('arcos', 'Arcos da Lapa', 'RJ', 6, 300),
    L('maracana', 'Maracanã', 'RJ', 6, 300),
    E('prenda', 'Prenda', 'prenda'),
    L('copacabana', 'Copacabana', 'RJ', 6, 320),
    A('Aeroporto do Galeão', 'RJ'),
    E('sorte', 'Sorte', 'sorte'),
    L('pao', 'Pão de Açúcar', 'RJ', 7, 350),
    E('taxa', 'IPVA', 'imposto'),
    L('cristo', 'Cristo Redentor', 'RJ', 7, 400)
  ];
  var GRUPOS = [[], [], [], [], [], [], [], []], AEROS = [], COMPS = [], VENDAVEIS = [];
  CASAS.forEach(function (c, i) {
    c.i = i;
    if (c.t === 'lugar') GRUPOS[c.g].push(i);
    if (c.t === 'aero') AEROS.push(i);
    if (c.t === 'comp') COMPS.push(i);
    if (c.p) VENDAVEIS.push(i);
  });
  var SALARIO = 200, FIANCA = 50, PRISAO = 10, PRENDA_GANHA = 100, PRENDA_PERDE = 50;
  var VALE_OFERTA = 90000; // ms ate uma oferta sem resposta caducar

  // ------------------------------------------------------------------- cartas
  // v: dinheiro (+/-); ir: casa; aero: proximo aeroporto; volta: casas; preso; passe; todos: +recebe/-paga cada um; obra: [casa, hotel]
  var SORTE = [
    { txt: 'Sua restituição do Imposto de Renda caiu no primeiro lote. Milagre! Receba R$ 200.', v: 200 },
    { txt: 'Você achou dinheiro no bolso daquela calça velha. Receba R$ 100.', v: 100 },
    { txt: 'Seu brigadeiro fez sucesso e a vizinhança comprou tudo. Receba R$ 50.', v: 50 },
    { txt: 'Você ganhou o concurso de quadrilha da festa junina. Receba R$ 150.', v: 150 },
    { txt: 'Seu vídeo dançando com a vassoura viralizou. Receba R$ 100.', v: 100 },
    { txt: 'O celular caiu na privada. O arroz não resolveu. Pague R$ 100.', v: -100 },
    { txt: 'O boleto venceu ontem e você jurava que era amanhã. Pague R$ 50.', v: -50 },
    { txt: 'Você disse "deixa que eu pago" e a mesa inteira ouviu. Pague R$ 150.', v: -150 },
    { txt: 'O Cristo está de braços abertos te esperando. Vá até o Cristo Redentor.', ir: 39 },
    { txt: 'Promoção relâmpago de passagem! Vá até Fernando de Noronha.', ir: 14 },
    { txt: 'Pegou carona no trio elétrico e só desceu na Saída. Vá até lá e receba R$ 200.', ir: 0 },
    { txt: 'Seu voo mudou de portão pela quinta vez. Corra até o próximo aeroporto.', aero: true },
    { txt: 'Esqueceu o portão aberto e o cachorro fugiu. Volte 3 casas.', volta: 3 },
    { txt: 'Furou a fila do pão de queijo. Isso não se faz! Vá direto para a prisão, sem passar pela Saída.', preso: true },
    { txt: 'Sua tia conhece todo mundo e deu um jeitinho. Guarde este passe: ele te tira da prisão de graça.', passe: true },
    { txt: 'Você decorou o hino inteiro, até a segunda parte. Guarde este passe: ele te tira da prisão de graça.', passe: true },
    { txt: 'Parabéns pra você! É seu aniversário e cada jogador te dá R$ 30.', todos: 30 },
    { txt: 'Você perdeu a aposta do bolão. Pague R$ 20 a cada jogador.', todos: -20 },
    { txt: 'Choveu forte e apareceu goteira em tudo. Pague R$ 25 por casa e R$ 100 por hotel.', obra: [25, 100] }
  ];
  var PRENDAS = [
    'Imite um pinguim atravessando a sala.',
    'Cante o refrão de uma música como se fosse ópera.',
    'Narre os próximos 15 segundos desta partida como locutor de futebol.',
    'Fale um trava-língua três vezes sem errar: "O rato roeu a roupa do rei de Roma".',
    'Faça a sua melhor cara de quem perdeu o ônibus e segure por 10 segundos.',
    'Imite um bicho sem fazer som até alguém adivinhar. Vale 30 segundos.',
    'Dance forró com uma almofada por 15 segundos.',
    'Fale o alfabeto de trás para frente, pelo menos de J até A.',
    'Conte uma piada. Se alguém rir, cumpriu.',
    'Fique 20 segundos sem rir enquanto todos fazem careta para você.',
    'Diga cinco estados do Brasil em 10 segundos.',
    'Desfile pela sala como se estivesse na passarela.',
    'Faça um elogio sincero para cada pessoa da roda.',
    'Imite a voz de um personagem de desenho até alguém adivinhar. Vale 30 segundos.',
    'Equilibre um chinelo na palma da mão por 10 segundos.',
    'Fale sem usar a letra "A" por uma frase inteira de pelo menos cinco palavras.',
    'Venda um objeto qualquer da sala como se fosse a oferta do século.',
    'Faça o som de uma escola de samba inteira só com a boca e as mãos.',
    'Fique parado como estátua por 20 segundos.',
    'Invente uma rima com o nome da pessoa à sua direita.',
    'Mostre como você dançaria se fosse um robô com pouca bateria.',
    'Diga sete frutas em 10 segundos sem repetir.',
    'Imite alguém da roda até os outros descobrirem quem é. Com carinho!',
    'Conte de 1 a 20 trocando os múltiplos de 3 por uma palma.',
    'Apresente a previsão do tempo da sala onde vocês estão.',
    'Faça uma cara diferente para alegria, susto, sono e fome, uma atrás da outra.',
    'Assobie ou cantarole uma música até alguém adivinhar. Vale 30 segundos.',
    'Escreva seu nome no ar com o cotovelo, bem grande.',
    'Fale por 15 segundos com sotaque de outra região, com respeito e bom humor.',
    'Fique num pé só por 20 segundos.',
    'Conte seu maior mico (o que der para contar).',
    'Faça a pose do Cristo Redentor e segure por 20 segundos com cara séria.',
    'Diga três coisas que você levaria para uma ilha deserta e explique por quê.',
    'Faça um discurso de agradecimento como se tivesse acabado de ganhar um prêmio.',
    'Imite uma galinha botando um ovo de ouro.',
    'Fale "três pratos de trigo para três tigres tristes" bem rápido, duas vezes.',
    'Descreva um filme sem dizer o nome até alguém adivinhar. Vale 40 segundos.',
    'Invente um grito de torcida para o seu personagem e puxe a galera.',
    'Ande em câmera lenta até a porta e volte.',
    'Feche os olhos e diga a cor da roupa de duas pessoas da roda.',
    'Jogue pedra, papel e tesoura com a pessoa à sua esquerda. Melhor de três: ganhou, cumpriu.'
  ];

  // --------------------------------------------------------------- utilidades
  function sorteia(n) { return Math.floor(Math.random() * n); }
  function embaralha(n) {
    var a = [], i, k, t;
    for (i = 0; i < n; i++) a.push(i);
    for (i = n - 1; i > 0; i--) { k = sorteia(i + 1); t = a[i]; a[i] = a[k]; a[k] = t; }
    return a;
  }
  function copia(o) { return JSON.parse(JSON.stringify(o)); }
  function indice(v, n) { return typeof v === 'number' && v >= 0 && v < n && Math.floor(v) === v; }
  function vivo(S, j) { return indice(j, S.js.length) && !S.js[j].fora; }
  function vivos(S) { var r = []; S.js.forEach(function (p, i) { if (!p.fora) r.push(i); }); return r; }
  function corInteira(S, g, j) { return GRUPOS[g].every(function (c) { return S.dono[c] === j; }); }
  function corTemCasa(S, c) { return CASAS[c].t === 'lugar' && GRUPOS[CASAS[c].g].some(function (k) { return S.casas[k] > 0; }); }
  function quantos(S, lista, j) { return lista.filter(function (c) { return S.dono[c] === j; }).length; }
  function resgate(c) { return Math.ceil(CASAS[c].hip * 1.1 - 1e-9); }
  function devedor(S) { return S.divida ? S.divida.j : null; }

  function aluguel(S, c) {
    var C = CASAS[c], d = S.dono[c];
    if (!C || !C.p || d === null || S.hip[c]) return 0;
    if (C.t === 'aero') return C.al[quantos(S, AEROS, d) - 1];
    if (C.t === 'comp') return C.al[quantos(S, COMPS, d) - 1] * (S.dados ? S.dados[0] + S.dados[1] : 7);
    if (S.casas[c]) return C.al[S.casas[c]];
    return C.al[0] * (corInteira(S, C.g, d) ? 2 : 1);
  }
  function patrimonio(S, j) {
    return VENDAVEIS.reduce(function (s, c) {
      return S.dono[c] !== j ? s : s + (S.hip[c] ? CASAS[c].p - CASAS[c].hip : CASAS[c].p) + S.casas[c] * CASAS[c].casa;
    }, S.js[j].din);
  }
  // quanto ainda da para levantar vendendo casas e hipotecando tudo
  function levanta(S, j) {
    return VENDAVEIS.reduce(function (s, c) {
      return S.dono[c] !== j ? s : s + S.casas[c] * CASAS[c].casa / 2 + (S.hip[c] ? 0 : CASAS[c].hip);
    }, 0);
  }

  // cada nega* devolve a frase do erro, ou null se pode
  function negaPosse(S, j, c) {
    if (!indice(c, 40) || !CASAS[c].p) return 'Esse lugar não existe';
    return S.dono[c] === j ? null : 'Esse lugar não é seu';
  }
  function negaConstruir(S, j, c) {
    var e = negaPosse(S, j, c); if (e) return e;
    var C = CASAS[c];
    if (C.t !== 'lugar') return 'Aqui não se constrói';
    if (devedor(S) === j) return 'Pague a dívida primeiro';
    if (!corInteira(S, C.g, j)) return 'Falta fechar a cor';
    if (GRUPOS[C.g].some(function (k) { return S.hip[k]; })) return 'Tem lugar hipotecado nessa cor';
    if (S.casas[c] >= 5) return 'Já tem hotel';
    if (GRUPOS[C.g].some(function (k) { return S.casas[k] < S.casas[c]; })) return 'Construa por igual na cor';
    return S.js[j].din >= C.casa ? null : 'Falta dinheiro';
  }
  function negaVender(S, j, c) {
    var e = negaPosse(S, j, c); if (e) return e;
    if (!S.casas[c]) return 'Não tem casa para vender';
    return GRUPOS[CASAS[c].g].some(function (k) { return S.casas[k] > S.casas[c]; }) ? 'Venda por igual na cor' : null;
  }
  function negaHipotecar(S, j, c) {
    var e = negaPosse(S, j, c); if (e) return e;
    if (S.hip[c]) return 'Já está hipotecado';
    return corTemCasa(S, c) ? 'Venda as casas da cor primeiro' : null;
  }
  function negaResgatar(S, j, c) {
    var e = negaPosse(S, j, c); if (e) return e;
    if (!S.hip[c]) return 'Não está hipotecado';
    if (devedor(S) === j) return 'Pague a dívida primeiro';
    return S.js[j].din >= resgate(c) ? null : 'Falta dinheiro';
  }
  function negaOferta(S, o) {
    if (!vivo(S, o.de) || !vivo(S, o.para) || o.de === o.para) return 'Jogador inválido';
    function lado(lista, j) {
      for (var i = 0; i < lista.length; i++) {
        if (lista.indexOf(lista[i]) !== i) return 'Lugar repetido';
        if (!indice(lista[i], 40) || !CASAS[lista[i]].p) return 'Esse lugar não existe';
        if (S.dono[lista[i]] !== j) return 'Esse lugar mudou de dono';
        if (corTemCasa(S, lista[i])) return 'Venda as casas da cor primeiro';
      }
      return null;
    }
    var e = lado(o.dou, o.de) || lado(o.quero, o.para); if (e) return e;
    if (!o.dou.length && !o.quero.length) return 'Escolha um lugar';
    if ((!o.dou.length && o.din <= 0) || (!o.quero.length && o.din >= 0)) return 'Os dois lados precisam dar algo';
    if (o.din > 0 && S.js[o.de].din < o.din) return 'Falta dinheiro';
    if (o.din < 0 && S.js[o.para].din < -o.din) return 'O outro não tem esse dinheiro';
    // quem esta devendo so negocia para receber dinheiro (nao da para esvaziar os bens antes de falir)
    if ((devedor(S) === o.de && o.din >= 0) || (devedor(S) === o.para && o.din <= 0)) return 'Quem deve só pode trocar por dinheiro';
    return null;
  }

  // ---------------------------------------------------------- partida nova
  function novo(jogadores, opcoes, agora) {
    if (!Array.isArray(jogadores) || jogadores.length < 2 || jogadores.length > 8) throw new Error('São de 2 a 8 jogadores');
    var o = opcoes || {}, din = Math.floor(Number(o.dinheiro)), min = Number(o.minutos), i;
    if (!(din > 0 && din <= 1000000)) din = 1500;
    if (!(min > 0 && min < 100000)) min = 0;
    var S = {
      n: 0,
      js: jogadores.map(function (p, k) {
        p = p || {};
        return {
          id: p.id === undefined ? k : p.id, nome: String(p.nome || 'Jogador ' + (k + 1)).slice(0, 24),
          b: indice(p.b, 8) ? p.b : k, bot: !!p.bot, din: din, pos: 0, preso: 0, passe: 0, fora: false, propos: -99
        };
      }),
      dono: [], casas: [], hip: [], vez: sorteia(jogadores.length), duplas: 0, dados: null, fase: 'rolar',
      carta: null, juiz: null, divida: null, oferta: null,
      fimEm: min ? relogio(agora) + Math.round(min * 60000) : null, vencedor: null, ranking: null,
      // alem do contrato:
      turno: 0, prendas: o.prendas !== false, fila: [], depois: null, quebras: [],
      baralho: { sorte: embaralha(SORTE.length), prenda: embaralha(PRENDAS.length) }
    };
    for (i = 0; i < 40; i++) { S.dono.push(null); S.casas.push(0); S.hip.push(false); }
    return S;
  }
  function relogio(agora) { return typeof agora === 'number' && isFinite(agora) ? agora : Date.now(); }

  // --------------------------------------------------- andamento (X = {S, ev, agora})
  function passa(X, de, para, v, m) {
    if (v <= 0) return;
    if (de !== null) X.S.js[de].din -= v;
    if (para !== null) X.S.js[para].din += v;
    X.ev.push({ t: 'grana', de: de, para: para, v: v, m: m });
  }
  function avisa(X, txt) { X.ev.push({ t: 'aviso', txt: txt }); }
  function cobra(X, j, v, para, m) { if (v > 0) X.S.fila.push({ j: j, v: v, para: para, m: m }); }

  // paga a fila de cobrancas; para em 'dever' se alguem nao tem; no fim, continua a jogada
  function segue(X) {
    var S = X.S, d;
    S.divida = null;
    if (S.fase === 'fim') return;
    while (S.fila.length) {
      d = S.fila.shift();
      if (!vivo(S, d.j) || (d.para !== null && !vivo(S, d.para))) continue;
      if (S.js[d.j].din < d.v) { S.divida = d; S.fase = 'dever'; return; }
      passa(X, d.j, d.para, d.v, d.m);
    }
    if (S.depois === 'anda' && vivo(S, S.vez)) {
      S.depois = null;
      solta(X, S.vez);
      return anda(X, S.vez, S.dados[0] + S.dados[1]);
    }
    S.depois = null;
    if (vivo(S, S.vez) && S.duplas > 0 && !S.js[S.vez].preso) {
      S.fase = 'rolar';
      return avisa(X, 'Dados iguais! ' + S.js[S.vez].nome + ' joga de novo');
    }
    trocaVez(X);
  }
  function trocaVez(X) {
    var S = X.S, k = S.vez;
    if (S.fimEm !== null && X.agora >= S.fimEm) return acaba(X);
    do { k = (k + 1) % S.js.length; } while (S.js[k].fora);
    S.vez = k; S.duplas = 0; S.fase = 'rolar'; S.turno++;
    if (S.oferta && X.agora >= S.oferta.ate) { S.oferta = null; avisa(X, 'A oferta ficou sem resposta e caiu'); }
    X.ev.push({ t: 'vez', j: k });
  }
  function acaba(X) {
    var S = X.S, v = vivos(S);
    v.sort(function (a, b) { return patrimonio(S, b) - patrimonio(S, a) || S.js[b].din - S.js[a].din || a - b; });
    S.ranking = v.concat(S.quebras.slice().reverse()).map(function (j) { return { j: j, v: S.js[j].fora ? 0 : patrimonio(S, j) }; });
    S.vencedor = v[0]; S.fase = 'fim';
    S.carta = S.juiz = S.divida = S.oferta = S.depois = null; S.fila = []; S.duplas = 0;
    X.ev.push({ t: 'vitoria', j: v[0] });
  }
  function solta(X, j) { X.S.js[j].preso = 0; X.ev.push({ t: 'solto', j: j }); }
  function prende(X, j) {
    var p = X.S.js[j];
    if (p.pos !== PRISAO) X.ev.push({ t: 'anda', j: j, de: p.pos, para: PRISAO, volta: false, pulo: true });
    p.pos = PRISAO; p.preso = 1; X.S.duplas = 0;
    X.ev.push({ t: 'preso', j: j });
    segue(X);
  }
  // n > 0 anda para a frente (recebe na Saida), n < 0 volta; pulo = vai direto
  function anda(X, j, n, pulo) {
    var p = X.S.js[j], de = p.pos;
    p.pos = (de + n + 40) % 40;
    X.ev.push({ t: 'anda', j: j, de: de, para: p.pos, volta: n < 0, pulo: !!pulo });
    if (n > 0 && de + n >= 40) passa(X, null, j, SALARIO, 'passou pela Saída');
    cai(X, j);
  }
  function escolheJuiz(S) {
    var n = S.js.length, k, i;
    if (S.js[S.vez].bot) return S.vez;
    for (i = 1; i < n; i++) { k = (S.vez + i) % n; if (!S.js[k].fora && !S.js[k].bot) return k; }
    return S.vez;
  }
  function tira(S, k) { // tira a de cima; passe livre sai do baralho, o resto vai para baixo
    var b = S.baralho[k], i = b.shift();
    if (!(k === 'sorte' && SORTE[i].passe)) b.push(i);
    return i;
  }
  function devolvePasses(S, quantas) {
    SORTE.forEach(function (c, i) {
      if (c.passe && quantas > 0 && S.baralho.sorte.indexOf(i) < 0) { S.baralho.sorte.push(i); quantas--; }
    });
  }
  function cai(X, j) {
    var S = X.S, p = S.js[j], c = p.pos, C = CASAS[c], d = S.dono[c], i, v;
    if (C.p) {
      if (d === null) {
        if (p.din + levanta(S, j) >= C.p) { S.fase = 'comprar'; return; }
        avisa(X, 'Sem dinheiro para comprar ' + C.n);
      } else if (d !== j) {
        if (S.hip[c]) avisa(X, C.n + ' está hipotecado: não paga aluguel');
        else cobra(X, j, aluguel(S, c), d, 'aluguel');
      }
    } else if (C.t === 'imposto') {
      cobra(X, j, C.id === 'taxa' ? 100 : 200, null, C.id === 'taxa' ? 'IPVA' : 'Imposto de Renda');
    } else if (C.t === 'vaprisao') {
      return prende(X, j);
    } else if (C.t === 'sorte' || (C.t === 'prenda' && S.prendas)) {
      i = tira(S, C.t);
      S.carta = { k: C.t, i: i, txt: C.t === 'sorte' ? SORTE[i].txt : PRENDAS[i] };
      S.fase = C.t === 'sorte' ? 'carta' : 'prenda';
      if (C.t === 'prenda') S.juiz = escolheJuiz(S);
      X.ev.push({ t: 'carta', j: j, k: C.t, txt: S.carta.txt });
      return;
    } else if (C.t === 'prenda') {
      v = [100, 50, 50, 20, -20, -50][sorteia(6)];
      if (v > 0) passa(X, null, j, v, 'prenda'); else cobra(X, j, -v, null, 'prenda');
    }
    segue(X);
  }
  function aplicaCarta(X, j) {
    var S = X.S, c = SORTE[S.carta.i], p = S.js[j], n = S.js.length, i, k, v;
    S.carta = null;
    if (c.preso) return prende(X, j);
    if (c.ir !== undefined) return anda(X, j, (c.ir - p.pos + 40) % 40 || 40, true);
    if (c.aero) { k = 1; while (CASAS[(p.pos + k) % 40].t !== 'aero') k++; return anda(X, j, k, true); }
    if (c.volta) return anda(X, j, -c.volta);
    if (c.passe) p.passe++;
    else if (c.v > 0) passa(X, null, j, c.v, 'carta da Sorte');
    else if (c.v < 0) cobra(X, j, -c.v, null, 'carta da Sorte');
    else if (c.todos) {
      for (i = 1; i < n; i++) {
        k = (j + i) % n;
        if (S.js[k].fora) continue;
        if (c.todos > 0) cobra(X, k, c.todos, j, 'carta da Sorte'); else cobra(X, j, -c.todos, k, 'carta da Sorte');
      }
    } else if (c.obra) {
      v = 0;
      VENDAVEIS.forEach(function (q) { if (S.dono[q] === j) v += S.casas[q] === 5 ? c.obra[1] : S.casas[q] * c.obra[0]; });
      if (v) cobra(X, j, v, null, 'conserto das casas'); else avisa(X, 'Sem casas, sem goteira: nada a pagar');
    }
    segue(X);
  }
  function fechou(X, j, antes) { // avisa as cores que j completou agora
    GRUPOS.forEach(function (lista, g) { if (!antes[g] && corInteira(X.S, g, j)) X.ev.push({ t: 'grupo', j: j, g: g }); });
  }
  function coresDe(S, j) { return GRUPOS.map(function (l, g) { return corInteira(S, g, j); }); }
  function quebra(X, j, para) {
    var S = X.S, p = S.js[j], antes = para === null ? null : coresDe(S, para);
    X.ev.push({ t: 'falencia', j: j, para: para });
    VENDAVEIS.forEach(function (c) {
      if (S.dono[c] !== j) return;
      p.din += S.casas[c] * CASAS[c].casa / 2;
      S.casas[c] = 0; S.dono[c] = para;
      if (para === null) S.hip[c] = false;
    });
    if (para === null) { p.din = 0; devolvePasses(S, p.passe); }
    else { passa(X, j, para, p.din, 'falência'); S.js[para].passe += p.passe; fechou(X, para, antes); }
    p.passe = 0; p.preso = 0; p.fora = true;
    S.quebras.push(j);
    if (vivos(S).length === 1) acaba(X);
  }

  // -------------------------------------------------------------------- acoes
  function age(S0, j, acao, agora) {
    if (!acao || typeof acao !== 'object' || typeof acao.t !== 'string') return { erro: 'Jogada inválida' };
    if (!indice(j, S0.js.length)) return { erro: 'Jogador inválido' };
    if (S0.fase === 'fim') return { erro: 'O jogo acabou' };
    if (S0.js[j].fora && acao.t !== 'bot') return { erro: 'Você já saiu do jogo' };
    var X = { S: copia(S0), ev: [], agora: relogio(agora) };
    var erro = faz(X, j, acao), o = X.S.oferta;
    if (erro) return { erro: erro };
    if (o && negaOferta(X.S, o)) { X.S.oferta = null; avisa(X, 'A oferta caiu: algo mudou no jogo'); }
    X.S.n++;
    return { S: X.S, ev: X.ev };
  }
  function mexeOferta(X, c) { // hipoteca mudou: a oferta ja nao e a mesma
    var o = X.S.oferta;
    if (o && (o.dou.indexOf(c) >= 0 || o.quero.indexOf(c) >= 0)) { X.S.oferta = null; avisa(X, 'A oferta caiu: algo mudou no jogo'); }
  }
  function faz(X, j, a) {
    var S = X.S, p = S.js[j], c = a.c, C = indice(c, 40) ? CASAS[c] : null, e, o, antes, antes2, d1, d2, v;
    var NAO = 'Agora não é a sua vez', naVez = S.vez === j;
    switch (a.t) {
      case 'rolar':
        if (!naVez || S.fase !== 'rolar') return NAO;
        d1 = 1 + sorteia(6); d2 = 1 + sorteia(6);
        S.dados = [d1, d2];
        X.ev.push({ t: 'dados', j: j, a: d1, b: d2 });
        if (p.preso) {
          S.duplas = 0;
          if (d1 === d2) solta(X, j);
          else if (p.preso < 3) { p.preso++; segue(X); return; }
          else { S.depois = 'anda'; cobra(X, j, FIANCA, null, 'fiança'); segue(X); return; }
        } else if (d1 === d2) {
          if (++S.duplas === 3) { avisa(X, 'Três vezes dados iguais: prisão!'); prende(X, j); return; }
        } else S.duplas = 0;
        anda(X, j, d1 + d2);
        return;
      case 'comprar':
        if (!naVez || S.fase !== 'comprar') return NAO;
        c = p.pos; C = CASAS[c];
        if (p.din < C.p) return 'Falta dinheiro';
        antes = coresDe(S, j);
        passa(X, j, null, C.p, 'compra');
        S.dono[c] = j;
        X.ev.push({ t: 'compra', j: j, c: c });
        fechou(X, j, antes);
        segue(X);
        return;
      case 'passar':
        if (!naVez || S.fase !== 'comprar') return NAO;
        segue(X);
        return;
      case 'ok':
        if (!naVez || S.fase !== 'carta') return NAO;
        aplicaCarta(X, j);
        return;
      case 'julgar':
        if (S.fase !== 'prenda' || S.juiz !== j) return 'Você não é o juiz';
        if (typeof a.ok !== 'boolean') return 'Jogada inválida';
        S.carta = null; S.juiz = null;
        X.ev.push({ t: 'julga', j: S.vez, ok: a.ok });
        if (a.ok) passa(X, null, S.vez, PRENDA_GANHA, 'prenda'); else cobra(X, S.vez, PRENDA_PERDE, null, 'prenda');
        segue(X);
        return;
      case 'fianca':
        if (!naVez || S.fase !== 'rolar' || !p.preso) return NAO;
        if (p.din < FIANCA) return 'Falta dinheiro';
        passa(X, j, null, FIANCA, 'fiança');
        solta(X, j);
        return;
      case 'passe':
        if (!naVez || S.fase !== 'rolar' || !p.preso) return NAO;
        if (!p.passe) return 'Você não tem passe';
        p.passe--; devolvePasses(S, 1);
        solta(X, j);
        return;
      case 'pagar':
        if (S.fase !== 'dever' || devedor(S) !== j) return 'Você não está devendo';
        if (p.din < S.divida.v) return 'Falta dinheiro';
        passa(X, j, S.divida.para, S.divida.v, S.divida.m);
        segue(X);
        return;
      case 'falir':
        if (S.fase !== 'dever' || devedor(S) !== j) return 'Você não está devendo';
        v = S.divida.para; S.divida = null;
        quebra(X, j, v);
        segue(X);
        return;
      case 'construir':
        e = negaConstruir(S, j, c); if (e) return e;
        passa(X, j, null, C.casa, 'construção');
        X.ev.push({ t: 'constroi', j: j, c: c, n: ++S.casas[c] });
        return;
      case 'venderCasa':
        e = negaVender(S, j, c); if (e) return e;
        X.ev.push({ t: 'demole', j: j, c: c, n: --S.casas[c] });
        passa(X, null, j, C.casa / 2, 'venda de casa');
        return;
      case 'hipotecar':
        e = negaHipotecar(S, j, c); if (e) return e;
        S.hip[c] = true;
        X.ev.push({ t: 'hipoteca', j: j, c: c });
        passa(X, null, j, C.hip, 'hipoteca');
        mexeOferta(X, c);
        return;
      case 'resgatar':
        e = negaResgatar(S, j, c); if (e) return e;
        passa(X, j, null, resgate(c), 'resgate da hipoteca');
        S.hip[c] = false;
        X.ev.push({ t: 'resgata', j: j, c: c });
        mexeOferta(X, c);
        return;
      case 'propor':
        if (S.oferta && X.agora < S.oferta.ate) return 'Já tem uma oferta na mesa';
        if (!Array.isArray(a.dou) || !Array.isArray(a.quero) || a.dou.length > 28 || a.quero.length > 28) return 'Oferta inválida';
        v = a.din === undefined ? 0 : a.din;
        if (typeof v !== 'number' || !isFinite(v) || Math.floor(v) !== v || Math.abs(v) > 1e9) return 'Valor inválido';
        o = { de: j, para: a.para, dou: a.dou.slice(), quero: a.quero.slice(), din: v || 0, ate: X.agora + VALE_OFERTA };
        e = negaOferta(S, o); if (e) return e;
        S.oferta = o; p.propos = S.turno;
        X.ev.push({ t: 'oferta', de: j, para: o.para });
        return;
      case 'aceitar':
        o = S.oferta;
        if (!o || o.para !== j) return 'Não tem oferta para você';
        e = negaOferta(S, o); if (e) return e;
        antes = coresDe(S, o.de); antes2 = coresDe(S, o.para);
        S.oferta = null;
        o.dou.forEach(function (k) { S.dono[k] = o.para; });
        o.quero.forEach(function (k) { S.dono[k] = o.de; });
        X.ev.push({ t: 'troca', de: o.de, para: o.para });
        if (o.din > 0) passa(X, o.de, o.para, o.din, 'troca'); else passa(X, o.para, o.de, -o.din, 'troca');
        fechou(X, o.de, antes); fechou(X, o.para, antes2);
        return;
      case 'recusar':
        o = S.oferta;
        if (!o || o.para !== j) return 'Não tem oferta para você';
        S.oferta = null;
        X.ev.push({ t: 'recusa', de: o.de, para: o.para });
        return;
      case 'cancelar':
        if (!S.oferta || S.oferta.de !== j) return 'Você não fez oferta';
        S.oferta = null;
        avisa(X, p.nome + ' retirou a oferta');
        return;
      case 'bot':
        if (!vivo(S, a.j) || typeof a.liga !== 'boolean') return 'Jogador inválido';
        if (S.js[a.j].bot === a.liga) return 'Já está assim';
        S.js[a.j].bot = a.liga;
        if (S.fase === 'prenda') S.juiz = escolheJuiz(S);
        avisa(X, S.js[a.j].nome + (a.liga ? ' agora joga no automático' : ' voltou ao jogo'));
        return;
    }
    return 'Jogada inválida';
  }

  function pode(S, j) {
    var r = [], p, o = S.oferta;
    if (S.fase === 'fim' || !vivo(S, j)) return r;
    p = S.js[j];
    if (S.vez === j) {
      if (S.fase === 'rolar') {
        r.push({ t: 'rolar' });
        if (p.preso && p.din >= FIANCA) r.push({ t: 'fianca' });
        if (p.preso && p.passe) r.push({ t: 'passe' });
      } else if (S.fase === 'comprar') {
        if (p.din >= CASAS[p.pos].p) r.push({ t: 'comprar' });
        r.push({ t: 'passar' });
      } else if (S.fase === 'carta') r.push({ t: 'ok' });
    }
    if (S.fase === 'prenda' && S.juiz === j) r.push({ t: 'julgar', ok: true }, { t: 'julgar', ok: false });
    if (S.fase === 'dever' && devedor(S) === j) {
      if (p.din >= S.divida.v) r.push({ t: 'pagar' });
      r.push({ t: 'falir' });
    }
    if (o && o.para === j) { if (!negaOferta(S, o)) r.push({ t: 'aceitar' }); r.push({ t: 'recusar' }); }
    if (o && o.de === j) r.push({ t: 'cancelar' });
    VENDAVEIS.forEach(function (c) {
      if (S.dono[c] !== j) return;
      if (!negaConstruir(S, j, c)) r.push({ t: 'construir', c: c });
      if (!negaVender(S, j, c)) r.push({ t: 'venderCasa', c: c });
      if (!negaHipotecar(S, j, c)) r.push({ t: 'hipotecar', c: c });
      if (!negaResgatar(S, j, c)) r.push({ t: 'resgatar', c: c });
    });
    if (!o && S.dono.some(function (d) { return d !== null; })) r.push({ t: 'propor' });
    return r;
  }

  // ------------------------------------------------------------------ maquina
  // quanto a carteira de lugares vale para j, contando cor fechada e quase fechada
  function valor(dono, hip, j) {
    var t = 0;
    function soma(lista, cheio, passo) {
      var q = lista.filter(function (c) { return dono[c] === j; });
      var f = q.length === lista.length ? cheio : 1 + passo * (q.length - 1);
      q.forEach(function (c) { t += CASAS[c].p * f - (hip[c] ? resgate(c) : 0); });
    }
    GRUPOS.forEach(function (l) { soma(l, 2.2, 0.2); });
    soma(AEROS, 1.9, 0.25); soma(COMPS, 1.4, 0);
    return t;
  }
  function ganhos(S, o) { // [ganho de quem oferece, ganho de quem recebe]
    var d = S.dono.slice();
    o.dou.forEach(function (c) { d[c] = o.para; });
    o.quero.forEach(function (c) { d[c] = o.de; });
    return [valor(d, S.hip, o.de) - valor(S.dono, S.hip, o.de) - o.din, valor(d, S.hip, o.para) - valor(S.dono, S.hip, o.para) + o.din];
  }
  function botAceita(S, o) {
    var g = ganhos(S, o);
    if (o.din < 0 && S.js[o.para].din + o.din < 60) return false;
    return g[1] >= 15 && g[1] >= g[0] * 0.35;
  }
  function botPropoe(S, j) {
    var eu = S.js[j], n = vivos(S).length, melhor = null, nota = 0;
    if (S.oferta || S.turno - eu.propos < 3 * n) return null;
    GRUPOS.concat([AEROS]).forEach(function (lista) {
      var falta = lista.filter(function (c) { return S.dono[c] !== j; }), d = S.dono[falta[0]];
      if (!falta.length || falta.length === lista.length || d === null || corTemCasa(S, falta[0])) return;
      if (!falta.every(function (c) { return S.dono[c] === d; })) return;
      // com gente, insiste bem menos
      if (!S.js[d].bot && S.turno - eu.propos < 8 * n) return;
      var moedas = [[]];
      VENDAVEIS.forEach(function (c) { if (S.dono[c] === j && lista.indexOf(c) < 0 && !corTemCasa(S, c)) moedas.push([c]); });
      moedas.forEach(function (dou) {
        var o = { de: j, para: d, dou: dou, quero: falta, din: 0 }, g = ganhos(S, o);
        // dinheiro que deixa o outro com pelo menos 15 de ganho e 40% do meu
        var din = Math.ceil(Math.max(15 - g[1], (0.4 * g[0] - g[1]) / 1.4) / 10) * 10;
        if (din < 0) din = Math.max(din, -(S.js[d].din - 100)) >= 0 ? 0 : Math.max(din, -(S.js[d].din - 100));
        if (din > 0 && eu.din - din < 100) return;
        o.din = din || 0; g = ganhos(S, o);
        if (g[0] > nota && g[0] >= 30 && !negaOferta(S, o)) { nota = g[0]; melhor = o; }
      });
    });
    return melhor && { t: 'propor', para: melhor.para, dou: melhor.dou, quero: melhor.quero, din: melhor.din };
  }
  function reserva(S, j) { // caixa que a maquina gosta de guardar
    var m = 0;
    VENDAVEIS.forEach(function (c) { if (S.dono[c] !== null && S.dono[c] !== j) m = Math.max(m, aluguel(S, c)); });
    return Math.round(Math.min(450, 80 + m * 0.35));
  }
  function botLevanta(S, j) { // proxima venda/hipoteca para sair da divida; null = acabou tudo
    var hip = VENDAVEIS.filter(function (c) { return !negaHipotecar(S, j, c); });
    function peso(c) {
      var C = CASAS[c];
      return C.p + (C.t === 'lugar' && corInteira(S, C.g, j) ? 1000 : C.t === 'aero' ? 100 * quantos(S, AEROS, j) : 0);
    }
    hip.sort(function (a, b) { return peso(a) - peso(b); });
    var ven = VENDAVEIS.filter(function (c) { return !negaVender(S, j, c); });
    ven.sort(function (a, b) { return CASAS[a].p - CASAS[b].p; });
    if (hip.length && (peso(hip[0]) < 1000 || !ven.length)) return { t: 'hipotecar', c: hip[0] };
    return ven.length ? { t: 'venderCasa', c: ven[0] } : null;
  }
  function botConstroi(S, j, sobra) {
    var l = VENDAVEIS.filter(function (c) { return !negaConstruir(S, j, c) && CASAS[c].casa <= sobra; });
    function ganho(c) { return (CASAS[c].al[S.casas[c] + 1] - CASAS[c].al[S.casas[c]]) / CASAS[c].casa; }
    l.sort(function (a, b) { return ganho(b) - ganho(a) || b - a; });
    return l.length ? { t: 'construir', c: l[0] } : null;
  }
  function botResgata(S, j, sobra) {
    var l = VENDAVEIS.filter(function (c) { return !negaResgatar(S, j, c) && resgate(c) <= sobra; });
    function peso(c) { return CASAS[c].p + (CASAS[c].t === 'lugar' && corInteira(S, CASAS[c].g, j) ? 1000 : 0); }
    l.sort(function (a, b) { return peso(b) - peso(a); });
    return l.length ? { t: 'resgatar', c: l[0] } : null;
  }
  function botCompra(S, j) {
    var p = S.js[j], C = CASAS[p.pos], sobra = p.din - C.p, util;
    if (sobra < 0) return false;
    util = C.t === 'lugar' && GRUPOS[C.g].some(function (c) { // completa a minha cor ou atrapalha a de alguem
      var d = S.dono[c];
      return d !== null && GRUPOS[C.g].every(function (k) { return k === p.pos || S.dono[k] === d; });
    });
    return sobra >= (util ? 10 : Math.min(150, reserva(S, j) * 0.7));
  }
  function bot(S) {
    var o = S.oferta, j, p, sobra, a, livres;
    function r(k, acao) { return { j: k, acao: acao }; }
    if (S.fase === 'fim') return null;
    if (o && S.js[o.para].bot) return r(o.para, { t: !negaOferta(S, o) && botAceita(S, o) ? 'aceitar' : 'recusar' });
    if (S.fase === 'dever') {
      j = devedor(S); p = S.js[j];
      if (!p.bot) return null;
      if (p.din >= S.divida.v) return r(j, { t: 'pagar' });
      if (p.din + levanta(S, j) < S.divida.v) return r(j, { t: 'falir' });
      return r(j, botLevanta(S, j) || { t: 'falir' });
    }
    if (S.fase === 'prenda') return S.js[S.juiz].bot ? r(S.juiz, { t: 'julgar', ok: Math.random() < 0.65 }) : null;
    j = S.vez; p = S.js[j];
    if (!p.bot) return null;
    if (S.fase === 'carta') return r(j, { t: 'ok' });
    if (S.fase === 'comprar') return r(j, { t: botCompra(S, j) ? 'comprar' : 'passar' });
    // rolar: primeiro arruma a casa (cada passo gasta dinheiro, entao acaba)
    sobra = p.din - reserva(S, j);
    a = botPropoe(S, j) || botConstroi(S, j, sobra) || botResgata(S, j, sobra - 100);
    if (a) return r(j, a);
    if (p.preso) {
      livres = VENDAVEIS.filter(function (c) { return S.dono[c] === null; }).length;
      if (livres > 6) { // cedo no jogo vale sair logo; tarde, descansar na prisao
        if (p.passe) return r(j, { t: 'passe' });
        if (p.din > 300) return r(j, { t: 'fianca' });
      } else if (p.passe && p.preso === 3) return r(j, { t: 'passe' });
    }
    return r(j, { t: 'rolar' });
  }

  var Motor = {
    CASAS: CASAS, GRUPOS: GRUPOS, SORTE: SORTE, PRENDAS: PRENDAS,
    novo: novo, age: age, pode: pode, bot: bot,
    aluguel: aluguel, patrimonio: patrimonio, resgate: resgate
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = Motor;
  if (typeof window !== 'undefined') window.Motor = Motor;
})();
