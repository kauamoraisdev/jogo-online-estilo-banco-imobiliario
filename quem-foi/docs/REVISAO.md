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
| M1 | Envelope tem exatamente 1 pessoa, 1 objeto e 1 cômodo | não | sorteio |
| M2 | As 24 cartas restantes são todas repartidas, sem repetir e sem sumir | não | sorteio |
| M3 | Repartição desigual com 5 e 7 pessoas: diferença máxima de 1 carta, e quem recebe a mais não é sempre o mesmo lugar | não | sorteio |
| M4 | De 3 a 8 participantes; máquinas completam; com menos de 3 não começa | não | regras, sala |
| M5 | Cada um escolhe um personagem, sem dois iguais | não | sala |
| M6 | Os 8 personagens e os 8 objetos ficam no tabuleiro mesmo sem dono, e peça sem dono não bloqueia o caminho de ninguém | não | regras |
| M7 | Ordem da mesa sorteada, sem padrão, e visível para todos | não | sorteio, telas |

### Movimento
| # | Item | Situação | Teste |
|---|---|---|---|
| V1 | Dois dados, soma de 2 a 12, com a distribuição certa | não | sorteio |
| V2 | Anda só em linha reta ou quina, nunca na diagonal, sem repetir casa na mesma jogada | não | regras |
| V3 | Não passa por cima nem para em casa ocupada | não | regras |
| V4 | Entra e sai só pela porta, pelo lado certo; entrar no cômodo encerra o movimento mesmo sobrando passos | não | regras |
| V5 | Dentro do cômodo cabem todos (8 ao mesmo tempo) | não | planta |
| V6 | Não sai e volta para o mesmo cômodo na mesma jogada só para repetir palpite | não | regras |
| V7 | Porta ou corredor fechado por outra peça: quem está preso pode usar passagem, ficar ou passar, e a partida segue | não | regras |
| V8 | Passagem secreta no lugar dos dados, de mão dupla, e dá direito a palpite | não | regras |
| V9 | Peça parada na porta não bloqueia para sempre (também peça de quem foi eliminado ou caiu) | não | regras |

### Palpite
| # | Item | Situação | Teste |
|---|---|---|---|
| P1 | Só dentro de um cômodo, e o cômodo do palpite é sempre o da própria peça | não | regras |
| P2 | Um palpite por vez | não | regras |
| P3 | Pessoa e objeto citados vão para o cômodo | não | regras |
| P4 | Quem foi puxado por palpite pode palpitar ali na vez seguinte sem rolar (ou rolar e sair) | não | regras |
| P5 | Quem ficou no cômodo sem ser puxado não repete palpite sem sair | não | regras |
| P6 | Responde na ordem da mesa, começando por quem joga depois; para no primeiro que tem carta | não | regras |
| P7 | Quem tem mais de uma escolhe qual mostra; não pode mentir nem mostrar carta fora do palpite | não | regras |
| P8 | Mostra uma só, e só para quem perguntou; os outros veem quem mostrou, não o quê | não | segredo |
| P9 | Palpite usando carta da própria mão é aceito (blefe) | não | regras |
| P10 | Palpite igual ao envelope é aceito sem entregar que acertou | não | regras, segredo |
| P11 | Ninguém tem nada para mostrar: todos ficam sabendo, e a vez continua (acusar ou encerrar) | não | regras |
| P12 | Quem demora para responder não trava a mesa: depois do tempo, o jogo mostra por ele uma carta que ele tem de verdade | não | sala |

### Acusação e fim
| # | Item | Situação | Teste |
|---|---|---|---|
| A1 | Acusação só na própria vez, uma por pessoa na partida, com confirmação | não | regras, telas |
| A2 | Certa: abre o envelope para todos e a partida acaba | não | regras |
| A3 | Errada: só quem acusou vê o envelope; os outros sabem apenas que errou | não | segredo |
| A4 | Eliminado não joga mais, mas continua mostrando cartas e assistindo | não | regras, sala |
| A5 | Peça do eliminado não fica travando porta nem corredor | não | regras |
| A6 | Sobrou só um, ou todos errados: o jogo termina com mensagem clara e o envelope aberto | não | regras |
| A7 | Jogar de novo com a mesma sala, com novo sorteio | não | sala |

### Bloco de anotações
| # | Item | Situação | Teste |
|---|---|---|---|
| B1 | Folha com as 27 cartas e uma coluna por participante | não | telas |
| B2 | Cartas da própria mão e cartas vistas já entram marcadas | não | regras, segredo |
| B3 | Marcas à mão (tem, não tem, talvez), que não somem ao cair e voltar | não | sala |
| B4 | O bloco é particular: nada dele aparece nos outros celulares | não | segredo |
| B5 | Histórico dos palpites: quem perguntou, o quê, quem não tinha, quem mostrou | não | telas |

### Sala e rede
| # | Item | Situação | Teste |
|---|---|---|---|
| S1 | Criar sala e entrar digitando o código, até 8 celulares | não | sala |
| S2 | O nono celular recebe aviso de sala cheia | não | sala |
| S3 | Remover alguém da sala | não | sala |
| S4 | Cair e voltar com a mesma peça, as mesmas cartas e o mesmo bloco | não | sala |
| S5 | Quem caiu não trava a mesa: máquina assume ou a vez passa | não | sala |
| S6 | Desistir: as cartas continuam valendo (alguém responde por quem saiu) | não | sala |
| S7 | O dono sai e outro assume, com a partida no mesmo ponto | não | sala |
| S8 | Dois toques rápidos não fazem a ação duas vezes | não | sala |
| S9 | Rede lenta: nada se perde, nada se repete | não | sala |
| S10 | Jogar sozinho com máquinas, sem rede | não | sala |

### Máquinas
| # | Item | Situação | Teste |
|---|---|---|---|
| K1 | Não usam nenhuma informação que não viram | não | maquinas |
| K2 | Só acusam quando as contas fecham | não | maquinas |
| K3 | Partida só de máquinas sempre termina, de 3 a 8 na mesa | não | maquinas |
| K4 | Nenhum lugar da mesa nem personagem ganha muito mais que os outros | não | maquinas |

### Telas
| # | Item | Situação | Teste |
|---|---|---|---|
| T1 | Nenhum texto cortado, nada fora da tela, nada por cima de nada em 320x568, 360x640, 375x667, 390x844, 412x915, 430x932 e 768x1024 | não | telas |
| T2 | Nenhum botão com menos de 44 px | não | telas |
| T3 | Dá para ver sempre de quem é a vez e o que se pode fazer | não | telas |
| T4 | Como se joga, explicado em português correto e igual às regras do motor | não | leitura |

## 2. Peças
| Peça | Situação |
|---|---|
| Planta (`mapa.js`, tabuleiro, salas, capa) | ainda não chegou |
| Pessoas e objetos | ainda não chegou |
| Animação | ainda não chegou |
| Som | ainda não chegou |
| Motor e máquinas | ainda não chegou |
| Telas | ainda não chegou |

## 3. Achados
Nenhum ainda.
