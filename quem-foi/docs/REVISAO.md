# Quem Foi? · revisão (supervisor)

Situação de cada item: **coberto** (testado e passou) · **falhou** (com o que falta) · **não** (ainda não existe ou não foi testado).
Nada aqui é marcado como coberto só por ter lido o código.

## 1. O que um jogo de dedução de tabuleiro precisa ter
Contas de base: 27 cartas = 8 pessoas + 8 objetos + 11 cômodos. 3 vão para o envelope, 24 são repartidas.

| Gente na mesa | Cartas de cada um |
|---|---|
| 3 | 8, 8, 8 |
| 4 | 6, 6, 6, 6 |
| 5 | 5, 5, 5, 5, 4 |
| 6 | 4 cada |
| 7 | 4, 4, 4, 3, 3, 3, 3 |
| 8 | 3 cada |

### Montagem
| # | Item | Situação | Teste |
|---|---|---|---|
| M1 | Envelope tem exatamente 1 pessoa, 1 objeto e 1 cômodo | coberto | sorteio, regras |
| M2 | As 24 cartas restantes são todas repartidas, sem repetir e sem sumir | coberto | regras, sorteio |
| M3 | Repartição desigual com 5 e 7 pessoas: diferença máxima de 1 carta, e quem recebe a mais não é sempre o mesmo lugar | coberto | sorteio |
| M4 | De 3 a 8 participantes; máquinas completam; com menos de 3 não começa | coberto | regras (3 a 8), sala (sozinho não começa) |
| M5 | Cada um escolhe um personagem, sem dois iguais | coberto | sala |
| M6 | Os 8 personagens e os 8 objetos ficam no tabuleiro mesmo sem dono, e peça sem dono não bloqueia o caminho de ninguém | coberto | regras, sorteio. Personagem sem dono começa dentro de um cômodo, por decisão do diretor |
| M7 | Ordem da mesa sorteada, sem padrão, e visível para todos | coberto | sorteio |

### Movimento
| # | Item | Situação | Teste |
|---|---|---|---|
| V1 | Dois dados, soma de 2 a 12, com a distribuição certa | coberto | sorteio |
| V2 | Anda só em linha reta ou quina, nunca na diagonal, sem repetir casa na mesma jogada | coberto | regras |
| V3 | Não passa por cima nem para em casa ocupada | coberto | regras |
| V4 | Entra e sai só pela porta, pelo lado certo; entrar no cômodo encerra o movimento mesmo sobrando passos | coberto | regras, mapa |
| V5 | Dentro do cômodo cabem todos (8 ao mesmo tempo) | coberto | mapa (vagas de cada cômodo) |
| V6 | Não sai e volta para o mesmo cômodo na mesma jogada só para repetir palpite | coberto | regras |
| V7 | Porta ou corredor fechado por outra peça: quem está preso pode usar passagem, ficar ou passar, e a partida segue | coberto | regras (preso no cômodo: a vez passa) |
| V8 | Passagem secreta no lugar dos dados, de mão dupla, e dá direito a palpite | coberto | regras |
| V9 | Peça parada na porta não bloqueia para sempre (também peça de quem foi eliminado ou caiu) | coberto | regras (peça de quem errou sai da porta; 3.000 partidas ao acaso terminam) |

### Palpite
| # | Item | Situação | Teste |
|---|---|---|---|
| P1 | Só dentro de um cômodo, e o cômodo do palpite é sempre o da própria peça | coberto | regras |
| P2 | Um palpite por vez | coberto | regras |
| P3 | Pessoa e objeto citados vão para o cômodo | coberto | regras |
| P4 | Quem foi puxado por palpite pode palpitar ali na vez seguinte sem rolar (ou rolar e sair) | coberto | regras |
| P5 | Quem ficou no cômodo sem ser puxado não repete palpite sem sair | coberto | regras |
| P6 | Responde na ordem da mesa, começando por quem joga depois; para no primeiro que tem carta | coberto | regras |
| P7 | Quem tem mais de uma escolhe qual mostra; não pode mentir nem mostrar carta fora do palpite | coberto | regras |
| P8 | Mostra uma só, e só para quem perguntou; os outros veem quem mostrou, não o quê | coberto | segredo, regras |
| P9 | Palpite usando carta da própria mão é aceito (blefe) | coberto | regras |
| P10 | Palpite igual ao envelope é aceito sem entregar que acertou | coberto | regras, segredo |
| P11 | Ninguém tem nada para mostrar: todos ficam sabendo, e a vez continua (acusar ou encerrar) | coberto | regras |
| P12 | Quem demora para responder não trava a mesa: depois do tempo, o jogo mostra por ele uma carta que ele tem de verdade | coberto | dormiu (motor), sono (tela) |

### Acusação e fim
| # | Item | Situação | Teste |
|---|---|---|---|
| A1 | Acusação só na própria vez, uma por pessoa na partida, com confirmação | coberto | sala, partida, telas |
| A2 | Certa: abre o envelope para todos e a partida acaba | coberto | regras, sala |
| A3 | Errada: só quem acusou vê o envelope; os outros sabem apenas que errou | coberto | regras, sala |
| A4 | Eliminado não joga mais, mas continua mostrando cartas e assistindo | coberto | regras |
| A5 | Peça do eliminado não fica travando porta nem corredor | coberto | regras |
| A6 | Sobrou só um, ou todos errados: o jogo termina com mensagem clara e o envelope aberto | coberto | regras, cenas |
| A7 | Jogar de novo com a mesma sala, com novo sorteio | coberto | sala, partida, sorteio |

### Bloco de anotações
| # | Item | Situação | Teste |
|---|---|---|---|
| B1 | Folha com as 27 cartas e uma coluna por participante | coberto | telas |
| B2 | Cartas da própria mão e cartas vistas já entram marcadas | coberto | segredo, telas |
| B3 | Marcas à mão (tem, não tem, talvez), que não somem ao cair e voltar | coberto | sala |
| B4 | O bloco é particular: nada dele aparece nos outros celulares | coberto | segredo |
| B5 | Histórico dos palpites: quem perguntou, o quê, quem não tinha, quem mostrou | coberto | telas |

### Sala e rede
| # | Item | Situação | Teste |
|---|---|---|---|
| S1 | Criar sala e entrar digitando o código, até 8 celulares | coberto | sala |
| S2 | O nono celular recebe aviso de sala cheia | coberto | sala |
| S3 | Remover alguém da sala | coberto | sala |
| S4 | Cair e voltar com a mesma peça, as mesmas cartas e o mesmo bloco | coberto | sala |
| S5 | Quem caiu não trava a mesa: máquina assume ou a vez passa | coberto | sala |
| S6 | Desistir: as cartas continuam valendo (alguém responde por quem saiu) | coberto | dormiu, sala |
| S7 | O dono sai e outro assume, com a partida no mesmo ponto | coberto | sala (cair: 20 s; sair pelo menu: 1,6 s) |
| S8 | Dois toques rápidos não fazem a ação duas vezes | coberto | sala, regras |
| S9 | Rede lenta: nada se perde, nada se repete | não | sala lenta: a rodada de antes quebrou por prazo curto do próprio teste; repetindo |
| S10 | Jogar sozinho com máquinas, sem rede | coberto | partida (mesas de 3 e 5) |

### Máquinas
| # | Item | Situação | Teste |
|---|---|---|---|
| K1 | Não usam nenhuma informação que não viram | coberto | maquinas |
| K2 | Só acusam quando as contas fecham | coberto | maquinas |
| K3 | Partida só de máquinas sempre termina, de 3 a 8 na mesa | coberto | maquinas |
| K4 | Nenhum lugar da mesa nem personagem ganha muito mais que os outros | coberto | maquinas |

### Telas
| # | Item | Situação | Teste |
|---|---|---|---|
| T1 | Nenhum texto cortado, nada fora da tela, nada por cima de nada em 320x568, 360x640, 375x667, 390x844, 412x915, 430x932 e 768x1024 | coberto | telas (7 tamanhos). Repetir com a arte final |
| T2 | Nenhum botão com menos de 44 px | coberto | telas |
| T3 | Dá para ver sempre de quem é a vez e o que se pode fazer | coberto | telas, sala |
| T4 | Como se joga, explicado em português correto e igual às regras do motor | coberto | leitura |

## 2. Peças
| Peça | Situação |
|---|---|
| Planta (`mapa.js`, tabuleiro, cômodos, capa) | conferida: 92 de 93 no mapa, 14 de 14 nas imagens. A conta que falha é "de qualquer porta, 3 cômodos em 8 passos", medida porta a porta; por cômodo todos cumprem. Não peço mudança |
| Pessoas e objetos | em andamento. Definitivos: retratos de Dona Celeste, Chef Genaro, Capitão Nestor, Seu Osório e Lola Luar, e o andar do Chef Genaro. O resto ainda é provisório |
| Animação | 62 de 62 no teste dela, rodado por mim; cenas vistas em 320, 390 e 768 com a arte nova. Falta ver com as pessoas definitivas andando |
| Som | 49 de 49, medido no arquivo. Ninguém ouviu: a música da partida precisa do ouvido do dono |
| Motor e máquinas | conferidos |
| Telas | conferidas nos 7 tamanhos antes da arte final; repetir no fim |

## 3. Achados
### Abertos
| # | O que é | Como repetir |
|---|---|---|
| 1 | Quem volta no meio de uma vez automática, já na hora do palpite, toca numa carta e a máquina palpita por cima. 6 de 6 | `node testes/sono.mjs`, item 3 |
| 2 | No andar do Chef Genaro, de frente, a ponta do pé encosta na beirada de baixo em 2 quadros (1 e 5). Leve | `node testes/pecas.mjs pessoas` |

### Resolvidos e conferidos
| O que era | Conferido em |
|---|---|
| Toque duplo em Rolar abria os palpites por cima da própria vez | 8 medidas, sala de 8 e partidas |
| Quem dormia com o jogo aberto segurava a mesa 412 s por vez (agora 38 s no meio, 142 s no máximo) | `dormiu.mjs` |
| "Ficar aqui" cobria botões de cômodo | sala de 8 com 320x568 |
| Mesa com 6 a 8 pessoas não cabia em 320; Acusar saía da tela | telas |
| Tabela de sons desalinhada, emenda da música do menu, dois sons atrasados | `pecas.mjs som` |

## 4. O que não deu para testar aqui
- Celular de verdade, iPhone e Safari: tudo foi medido num navegador de computador imitando o tamanho e o toque.
- Os servidores públicos de mensagens: a sala foi testada com um servidor local.
- Ouvir o som: só medi os arquivos.
- Segredo contra programador: o código da sala abre as cartas de quem souber mexer na conexão. Protege de curioso, não de quem ataca.
