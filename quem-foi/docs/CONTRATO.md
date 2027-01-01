# Quem Foi? · combinado entre as partes

Jogo de tabuleiro de dedução para celular **em pé**, 3 a 8 participantes (cada um no seu celular, e máquinas completam a mesa). As funções são as do jogo de tabuleiro Detetive que todo mundo conhece; nomes, personagens, desenhos, planta e textos são **nossos, originais**. Nunca usar nome, arte ou personagem de Detetive/Clue/Cluedo.

História: o Comendador Aurélio foi encontrado morto no casarão. Quem foi, com que objeto e em que cômodo?

## Exigências do dono do jogo
- Bonito de verdade, limpo, nada com cara "de pobre", nada poluído. Arte em 3D feita no Blender.
- Som e animação em tudo, todo mundo vê em tempo real o que os outros fazem.
- Texto cabe em todo celular (320x568 até 430x932, e tablet). Sem erro de português. Botão nunca menor que 44 px.
- Nada de sorteio com padrão visível.
- Sem sangue e sem corpo na tela: é jogo de família.

## Cartas (número fixo, usado em todo lugar)
Carta = inteiro 0 a 26. Pessoa `0..7`, objeto `8..15` (objeto k = carta 8+k), cômodo `16..26` (cômodo k = carta 16+k).

| k | Pessoa | Cor | Objeto | Cômodo |
|---|---|---|---|---|
| 0 | Dona Celeste, viúva elegante, 60 anos | azul `#2f6fde` | Atiçador de lareira | Cozinha |
| 1 | Doutor Ramiro, médico, 50 anos, jaleco e maleta | verde `#2aa35a` | Estatueta de bronze | Sala de Jantar |
| 2 | Chef Genaro, cozinheiro grandalhão de bigode | laranja `#ee7d1c` | Frigideira de ferro | Adega |
| 3 | Madame Ivone, cartomante de turbante | roxo `#8a4bd6` | Taco de sinuca | Estufa |
| 4 | Capitão Nestor, marinheiro aposentado, barba branca | turquesa `#17b5b8` | Tesoura de jardim | Biblioteca |
| 5 | Tina Faísca, piloto de corrida, macacão | vermelho `#d7322f` | Vidro de veneno | Escritório |
| 6 | Seu Osório, jardineiro de chapéu de palha | amarelo `#f2c21b` | Pistola antiga | Sala de Música |
| 7 | Lola Luar, cantora de rádio, adulta, vestido longo elegante | rosa `#f0609e` | Abridor de cartas | Salão de Jogos |
| 8 | | | | Sala de Estar |
| 9 | | | | Suíte |
| 10 | | | | Garagem |

## Cores da interface
tinta `#10202a` · noite `#16303a` · papel `#eef1e8` · alarme `#e2402c` · âmbar `#f2b53c` · texto claro `#f4f6f0`. Cena: noite de chuva do lado de fora, luz quente de abajur dentro.

## Regras em resumo
Envelope com 1 pessoa, 1 objeto e 1 cômodo; o resto das cartas é repartido. Na vez: rola 2 dados e anda em linha reta ou quina pelos corredores (sem diagonal, sem passar por casa ocupada), ou usa passagem secreta. Entrou num cômodo: dá um palpite (pessoa + objeto + o cômodo onde está); a pessoa e o objeto citados vão para lá. Na ordem da mesa, o primeiro que tiver uma das três cartas mostra uma, em segredo, só para quem perguntou. Acusação: uma chance; certa ganha, errada sai da disputa mas continua mostrando cartas.

## Arquivos e donos (cada um só mexe nos seus)
| Arquivo | Dono |
|---|---|
| `index.html`, `tela.js`, `tela.css`, `regras.js`, `maquina.js`, `docs/` | diretor |
| `mapa.js`, `img/tabuleiro.webp`, `img/salas/`, `img/capa.webp`, `blender/planta*.py` | planta |
| `img/pessoas/`, `img/passos/`, `img/objetos/`, `img/verso.webp`, `img/envelope*.webp`, `icone.png`, `blender/pessoas*.py`, `blender/objetos*.py` | pessoas |
| `anim.js`, `anim.css`, `testes/anim*` | animacao |
| `som.js`, `som/`, `ferramentas-som/`, `testes/som*` | som |
| `testes/` (o resto), `docs/REVISAO.md` | supervisor |

Scripts simples de navegador (sem módulos, sem montagem, sem internet): cada arquivo cria um objeto em `window`. Comentários curtos em português sem acento. Ordem de carga: mapa, regras, maquina, som, ../rede.js, anim, tela.

## mapa.js → `window.Mapa` (também exporta com `module.exports` no Node)
```js
Mapa = {
  C: 22, L: 30,             // colunas e linhas (pode ajustar um pouco; retrato)
  grade: ['....', ...],     // L textos de C letras: '#' parede ou fora, '.' corredor onde se pisa, 'a'..'k' chao do comodo 0..10, '+' hall central onde nao se pisa
  salas: [{                 // 11, na ordem da tabela
    nome: 'Cozinha',
    portas: [{ c, l, dir }],   // c,l = casa de CORREDOR encostada na porta; dir = lado para entrar: 'N','S','L','O'
    passagem: null,            // ou o numero do comodo do outro lado (sempre de mao dupla)
    vagas: [[c,l] x 8],        // onde ficam ate 8 pessoas dentro, em casas quebradas (ex. 3.5), sem tampar uma a outra nem movel
    coisas: [[c,l] x 8],       // onde ficam os objetos no chao ou na mesa
    alcapao: [c,l] | null,     // onde aparece a passagem secreta
    foco: [c0,l0,c1,l1] }],    // retangulo que a camera mostra
  inicio: [[c,l] x 8],      // casa de corredor onde cada pessoa comeca
  envelope: [c,l],          // centro do hall, onde fica o envelope
  img: { w, h, x0, y0, dx, dy }   // pixel do CENTRO da casa (c,l) na imagem: x0+c*dx , y0+l*dy
}
```
Corredores de largura 1 ou 2, 1 a 4 portas por cômodo, dois pares de passagens secretas entre cômodos distantes. De qualquer porta deve dar para chegar a pelo menos 3 outros cômodos com até 8 passos. Ninguém começa com vantagem clara (a distância ao cômodo mais perto varia no máximo 2).

Câmera do tabuleiro: ortográfica, olhando de cima e inclinada, **elevação 62°**, sem girar. Por isso `dy = dx * sen 62°`. Luz principal vinda do alto à esquerda. Paredes cortadas baixas, estilo casa de boneca, de modo que o chão de todo cômodo e corredor apareça.

## Imagens de pessoas e objetos
- `img/pessoas/pK.webp` 480x640: retrato da cintura para cima, centro do rosto em 50% da largura e 32% da altura, fundo escuro na cor da pessoa. Serve de carta e de bolinha (recorte do rosto).
- `img/passos/pK.webp` transparente, 1280x800, quadros de 160x200, pés em (80,180), mesma câmera (62°) e mesma luz do tabuleiro. Linha 0 andando para baixo (de frente), linha 1 andando para a direita (a esquerda é espelhada), linha 2 andando para cima (de costas), 8 quadros cada, ciclo fechado. Linha 3: quadros 0-3 parado respirando, 4-5 pensando, 6-7 apontando. Sem sombra no chão (a animação desenha).
- `img/objetos/oK.webp` 480x640: o objeto em destaque, arte de carta. `img/objetos/oK-p.webp` 128x128 transparente, câmera do tabuleiro.
- `img/salas/sK.webp` 480x640: o cômodo visto de dentro, arte de carta (planta).
- `img/verso.webp` 480x640 verso da carta; `img/envelope.webp` 720x520 envelope lacrado com lacre de cera, transparente; `img/envelope-aberto.webp` igual, aberto e vazio.
- `img/capa.webp` 1170x2532: o casarão por fora, noite de chuva, janelas acesas, terço de baixo mais calmo e escuro porque os botões ficam ali (planta). `icone.png` 512x512 sem transparência.
- Peso: tabuleiro até 1,6 MB, capa até 400 KB, passos até 130 KB cada, cartas até 45 KB cada.

## anim.js → `window.Anim`
Toda função devolve Promise que **sempre termina** (mesmo com a aba escondida, com o elemento removido ou com movimento reduzido). `Anim.rapido = true` faz tudo em 0 ms.
```js
P = Anim.palco(elemento, { aoTocar({ c, l, sala }), aoPasso(tipo) })   // o tabuleiro: imagem, pecas, camera com arrastar, pinca e toque duplo, chuva e luz
P.poe({ pessoas: [{ b, c, l } | { b, sala, vaga } ...], objetos: [{ o, sala, vaga }], vez: b, eu: b })   // poe tudo no lugar na hora; b = pessoa 0..7
P.anda(b, [[c,l], ...], { sala, vaga })      // anda casa por casa; se tiver sala, entra pela porta e vai ate a vaga
P.leva(b, sala, vaga) · P.levaObjeto(o, sala, vaga)   // puxado por um palpite
P.passagem(b, sala, vaga)                    // some num alcapao e sai no outro
P.realca({ casas: [[c,l],...], salas: [k,...] } | null)   // onde da para ir
P.foca({ c, l, zoom } | { sala } | null)     // camera; null = casarao inteiro
P.fecha()
Anim.dados(a, b, el) · Anim.vez(nome, b, minha)
Anim.reparte({ mao: [cartas], alvos: [elementos], envelope: el })      // abertura: 3 cartas no envelope, lacre, distribuicao
Anim.palpite({ quem, b, o, s })              // cena curta: comodo, pessoa e objeto
Anim.naoTem(el) · Anim.passaCarta(elDe, elPara)   // carta fechada vai de um para outro: todos veem que mostrou, nao qual
Anim.mostra(carta, nome)                     // so para quem perguntou: a carta vira, grande; fecha no toque
Anim.acusa({ quem, b, o, s }) · Anim.envelope({ b, o, s, certo, quem })   // suspense e abertura do envelope
Anim.fim({ b, nome, ganhou })
```
Imagem da carta: `Anim.arte(carta)` devolve o endereço. Nome da carta: `Regras.nome(carta)`.

## som.js → `window.Som`
`Som.libera()` (no primeiro toque) · `Som.toca(nome, volume=1)` · `Som.musica('menu'|'casa'|'suspense'|false)` com troca suave · `Som.ambiente(true|false)` chuva e casa velha · `Som.mudo = true|false` · `Som.volume({ musica, efeitos })`.
Nomes: clique, abre, fecha, dadosacode, dadosrola, passomadeira, passotapete, passopedra, porta, passagem, carta, cartavira, reparte, lacre, palpite, naotem, mostra, acusa, envelope, certo, errado, vitoria, derrota, suavez, relogio, lapis, trovao, entra, sai, erro. Arquivos MP3 (AAC e Ogg não). Tudo junto até 3 MB. Nome que não existe não dá erro.
