# Regras: conferência do "Quebrou, pagou"

**Como foi pesquisado.** A rede desta sessão não abre os sites, então li as fontes pelos trechos que a busca devolve, não os manuais inteiros. O PDF atual da Estrela não foi lido. A fonte brasileira principal é um manual do Banco Imobiliário/Luxo de 2006, republicado por terceiros [1][2]; não confirmei que o texto seja da própria Estrela. As regras mudam entre edições.

"Não diz" = o CONTRATO.md não define. O `motor.js` ainda não existia na hora da conferência.

## 1. Regras

| Regra | Banco Imobiliário | Monopoly clássico | Nosso jogo (contrato) | Bate? |
|---|---|---|---|---|
| Jogadores | 2 a 6 [3] | 2 a 8 em edições clássicas [9] | 2 a 8 | Difere do BI, bate com o Monopoly |
| Tabuleiro | 22 terrenos, 6 companhias, 1 imposto, 1 casa de lucros. Bairro caro e barato fora de ordem de preço [5] | 22 ruas, 4 ferrovias, 2 serviços, 2 impostos; preço sobe ao longo da volta | Mesma disposição do Monopoly, com lugares do Brasil | Difere do BI |
| Dinheiro inicial | 2.458, soma das notas do manual de 2006 [1] | 1.500 [8] | `opcoes.dinheiro`, sem valor padrão | Não diz |
| Passar pela saída | 200 [1] | 200 (não confirmado nos trechos) | Evento `volta`, sem valor | Não diz |
| Dados iguais | Joga de novo; na 3ª dupla seguida, prisão [1] | Igual | Joga de novo; há contador `duplas` | Bate, falta escrever a 3ª dupla |
| Não quis comprar | Fontes divergem: guias recentes citam leilão [4]; não apareceu nos trechos do manual de 2006 | Leilão para todos, inclusive quem recusou [7] | `passar`, sem leilão | Difere do Monopoly e dos guias recentes |
| Cor completa, sem casa | Aluguel em dobro [1] | Aluguel em dobro [11] | Evento `grupo`, sem efeito descrito | Não diz |
| Construir | Só com a cor completa, por igual, no fim da própria jogada [1] | Cor completa, por igual [9] | A qualquer hora, por qualquer jogador vivo; não cita cor completa nem construção por igual | Momento difere do BI; o resto não diz |
| Hotel | Depois de 4 casas [1] | Depois de 4 casas [9] | 5 = hotel | Bate |
| Estoque do banco | Acabou, espera; em disputa, leva a maior oferta [2] | 32 casas; em disputa, leilão [9]. 12 hotéis: não confirmado | Não fala em limite | Não diz |
| Vender construção | Metade do preço [3] | Metade do preço [10] | `venderCasa`, sem valor | Não diz |
| Resgatar hipoteca | Valor + 20% [6] | Valor + 10% [7] | `resgatar`, sem juros | Não diz |
| Companhias | 6, todas cobram dados x taxa: 4 de 200 (x50) e 2 de 150 (x40) [5] | Ferrovias: 25/50/100/200. Serviços: dados x4 ou x10 [9] | 4 aeroportos e 2 companhias, sem fórmula | Estrutura do Monopoly, não do BI |
| Prisão | Dupla solta; carta solta; sem dupla em 3 rodadas, paga 50 [1] | Igual, e pode pagar antes de rolar [8] | `rolar`, `fianca`, `passe`, 3 tentativas | Bate, falta o valor |
| Preso recebe aluguel | Sim [1] | Sim [10] | Não fala | Não diz |
| Cartas | Um tipo só, sorte ou revés | Dois montes | Sorte + **prenda** julgada por outro jogador (dá para desligar) | Difere: é ideia nossa |
| Imposto | Paga o valor impresso; há também casa que dá dinheiro [1]. 200 para cada: só em fonte secundária | Renda 200 fixo [9]; luxo 100 (não confirmado) | Imposto de Renda e IPVA; nenhuma casa que dá dinheiro | Difere do BI |
| Parada livre | Não confirmado | Não acontece nada; prêmio é regra caseira [8] | Férias, sem efeito descrito | Não diz |
| Troca | Permitida, sem empréstimo [3] | Permitida; construção não se troca, só se vende ao banco [10] | Lugares e dinheiro, a qualquer hora | Bate |
| Falência | Credor recebe o dinheiro; propriedades vão a leilão [2] | Credor recebe tudo; se for o banco, leilão [7] | Evento `falencia` com `para`, destino dos bens não descrito | Não diz |
| Fim | Até sobrar um [2] | Até sobrar um; variantes oficiais mais curtas [12] | `minutos` ou até sobrar um | Bate, com tempo opcional |

## 2. Valores clássicos por posição

Escala do Monopoly americano, na ordem do nosso tabuleiro (os nomes são os nossos). Aluguéis e custo de casa: vistos nos trechos de [11][13]. **\*** = preço ou hipoteca que não vi linha a linha: preço de conhecimento geral, hipoteca pela regra de metade do preço.

| Pos. | Lugar | Preço | Terreno | 1 casa | 2 | 3 | 4 | Hotel | Cada casa | Hipoteca |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Ver-o-Peso | 60 | 2 | 10 | 30 | 90 | 160 | 250 | 50 | 30 |
| 3 | Teatro Amazonas | 60 * | 4 | 20 | 60 | 180 | 320 | 450 | 50 | 30 * |
| 6 | Lençóis Maranhenses | 100 | 6 | 30 | 90 | 270 | 400 | 550 | 50 | 50 |
| 8 | Jericoacoara | 100 * | 6 | 30 | 90 | 270 | 400 | 550 | 50 | 50 * |
| 9 | Porto de Galinhas | 120 * | 8 | 40 | 100 | 300 | 450 | 600 | 50 | 60 * |
| 11 | Pelourinho | 140 | 10 | 50 | 150 | 450 | 625 | 750 | 100 | 70 |
| 13 | Elevador Lacerda | 140 * | 10 | 50 | 150 | 450 | 625 | 750 | 100 | 70 * |
| 14 | Fernando de Noronha | 160 * | 12 | 60 | 180 | 500 | 700 | 900 | 100 | 80 * |
| 16 | Congresso Nacional | 180 * | 14 | 70 | 200 | 550 | 750 | 950 | 100 | 90 * |
| 18 | Catedral de Brasília | 180 | 14 | 70 | 200 | 550 | 750 | 950 | 100 | 90 |
| 19 | Pantanal | 200 * | 16 | 80 | 220 | 600 | 800 | 1000 | 100 | 100 * |
| 21 | Cataratas do Iguaçu | 220 | 18 | 90 | 250 | 700 | 875 | 1050 | 150 | 110 |
| 23 | Jardim Botânico | 220 * | 18 | 90 | 250 | 700 | 875 | 1050 | 150 | 110 * |
| 24 | Gramado | 240 * | 20 | 100 | 300 | 750 | 925 | 1100 | 150 | 120 * |
| 26 | Igreja da Pampulha | 260 | 22 | 110 | 330 | 800 | 975 | 1150 | 150 | 130 |
| 27 | Ponte Estaiada | 260 * | 22 | 110 | 330 | 800 | 975 | 1150 | 150 | 130 * |
| 29 | MASP | 280 | 24 | 120 | 360 | 850 | 1025 | 1200 | 150 | 140 |
| 31 | Arcos da Lapa | 300 * | 26 | 130 | 390 | 900 | 1100 | 1275 | 200 | 150 * |
| 32 | Maracanã | 300 | 26 | 130 | 390 | 900 | 1100 | 1275 | 200 | 150 |
| 34 | Copacabana | 320 | 28 | 150 | 450 | 1000 | 1200 | 1400 | 200 | 160 |
| 37 | Pão de Açúcar | 350 | 35 | 175 | 500 | 1100 | 1300 | 1500 | 200 | 175 |
| 39 | Cristo Redentor | 400 | 50 | 200 | 600 | 1400 | 1700 | 2000 | 200 | 200 |
| 5, 15, 25, 35 | Aeroportos | 200 | 25 com um, 50 com dois, 100 com três, 200 com quatro | | | | | | não constrói | 100 |
| 12, 28 | Itaipu, Porto de Santos | 150 | dados x4 com uma, x10 com as duas | | | | | | não constrói | 75 |
| 4 | Imposto de Renda | paga 200 | | | | | | | | |
| 38 | IPVA | paga 100 * | | | | | | | | |

Hotel custa o mesmo que uma casa, além das 4 já construídas.

**No Banco Imobiliário** a escala é quase a mesma, em outra ordem. Uma transcrição de fã de uma edição brasileira [5] traz os mesmos degraus de aluguel na maioria dos títulos, com pequenas diferenças (por exemplo, hotel de 500 onde o Monopoly tem 550). Não confirmei em fonte da Estrela, e não achei a tabela completa da edição com Leblon e Morumbi. Não misture as duas escalas.

## 3. Ajustes recomendados (do mais útil ao menos)

São sugestões minhas, a partir das queixas encontradas. Os números de tempo são chutes de projeto: testar.

O que mais reclamam: partida longa, eliminado assistindo por horas, sorte demais, negociação difícil [14]. O que mais gostam: trocar e negociar [15], e a lembrança de infância [14]. Regra caseira de prêmio na parada livre e jogo sem leilão são apontados como causa de partida longa [15]. São opiniões de jogadores, não estatística.

1. **Fechar no motor as regras que o contrato não diz**: cor completa para construir, construção por igual, aluguel em dobro, 3ª dupla = prisão, venda por metade, fiança 50, saída 200, preso recebe aluguel. Sem isso não é "que nem o Banco Imobiliário".
2. **Leilão rápido quando alguém não compra**: todos dão lance no próprio celular, uns 15 segundos, começando em 10. Põe os 8 para jogar na vez dos outros e faz os lugares saírem logo. Pede fase, ações e eventos novos no contrato.
3. **Tempo como padrão, 60 minutos**, vencendo o maior patrimônio (dinheiro + preço dos lugares + construções, hipotecado vale metade). Deixar "até sobrar um" como opção: é o modo fiel ao original.
4. **Eliminado continua na festa**: vira juiz das prendas e acompanha tudo, sem mexer em dinheiro.
5. **Troca simples e com prazo**: montar em poucos toques, mostrar qual cor cada lado fecha, a oferta vence em uns 30 segundos e não trava a vez.
6. **Falência clara**: o credor fica com dinheiro e lugares; se a dívida for com o banco, os lugares vão a leilão. Construções são vendidas antes.
7. **Partida rápida opcional**: cada um começa com 2 lugares sorteados, pagando o preço, como na variante curta do Monopoly [12]. Com 8 pessoas já saem 16 dos 28 títulos.
8. **Dinheiro inicial 1.500, juros de 10% e nada de prêmio nas Férias**: combina com a escala da seção 2. Se quiser o sabor brasileiro, use juros de 20%, mas não suba o dinheiro para 2.458 sem testar, porque tende a alongar.

## 4. Fontes

Lidas por trechos de busca, exceto [5], cujo código foi aberto.

- [1] Manual Banco Imobiliário e Luxo, 2006 (cópia de terceiros): https://docplayer.com.br/5604059-Manual-de-instrucoes-banco-imobiliario-e-banco-imobiliario-luxo-documento-eletronico-criado-e-revisado-em-01-04-2006.html
- [2] Outras cópias e resumos das regras; a busca não separou qual trecho vem de qual: https://manualzilla.com/doc/6077439/manual-de-instru%C3%A7%C3%B5es-banco-imobili%C3%A1rio-e-banco-imobili%C3%A1ri... e https://www.scribd.com/document/318104567/Como-Jogar-Banco-Imobiliario
- [3] Blog da Estrela: https://blog.estrela.com.br/como-jogar-banco-imobiliario/
- [4] Guias recentes com leilão: https://www.buscape.com.br/jogos-de-tabuleiro-board-games/conteudo/como-jogar-banco-imobiliario e https://monteazulmg.com.br/games/como-jogar-banco-imobiliario-com-regras-atualizadas/
- [5] Projetos de fãs no GitHub. Títulos e companhias: https://github.com/akiras1d/catalogo-bim ; ordem do tabuleiro: https://github.com/marciosn/BANCO-IMOBILIARIO
- [6] Regras no Scribd (juros de 20%): https://pt.scribd.com/doc/56541023/BANCO-IMOBILIARIO
- [7] Monopoly, regras oficiais (Wikibooks e Fandom): https://en.wikibooks.org/wiki/Monopoly/Official_Rules e https://monopoly.fandom.com/wiki/Bankruptcy
- [8] Fandom, regras oficiais, e guia comparativo: https://monopoly.fandom.com/wiki/Official_Rules e https://www.lilachbullock.com/monopoly-rules/
- [9] Manuais Hasbro/Parker: https://www.hasbro.com/common/instruct/Monopoly_Vintage.pdf , https://cdn.1j1ju.com/medias/d3/22/83-monopoly-rulebook.pdf e https://officialgamerules.org/wp-content/uploads/2025/02/00009.pdf
- [10] Prisão, venda e troca: https://officialgamerules.org/game-rules/monopoly/ e https://www.monopolyland.com/little-known-monopoly-rules/
- [11] Tabela de aluguéis e aluguel em dobro: https://www.monopolyland.com/monopoly-rent-rules/
- [12] Partida curta e com tempo: https://monopoly.fandom.com/wiki/Official_Rules e https://www.monopolyland.com/how-to-play-monopoly-faster/
- [13] Aluguéis, preços e hipotecas: https://www.falstad.com/monopoly.html , https://stat-jet-asu.github.io/Datasets/InstructorDescriptions/monopoly.html e https://diceanddeeds.com/monopoly-property-colors-guide/
- [14] Opiniões na Ludopedia: https://ludopedia.com.br/jogo/banco-imobiliario?v=avaliacoes&pagina=9 , https://ludopedia.com.br/jogo/banco-imobiliario-luxo?v=avaliacoes e https://ludopedia.com.br/topico/32462/por-que-eu-odeio-banco-imobiliario-texto
- [15] Opiniões em inglês: https://www.tvtropes.org/pmwiki/pmwiki.php/YMMV/Monopoly , https://therewillbe.games/forum/15-games-catchall/206537-reputation-restoration-monopoly e https://time.com/38418/monopoly-house-rules-capitalism
- Manual oficial atual, para conferir (não lido): https://www.estrela.com.br/central-de-manuais
