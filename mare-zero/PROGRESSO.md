# MARÉ ZERO: progresso

Estados: planejado · implementado sem teste · simulado · testado localmente · validado em aparelho.

**Base técnica:** three.js 0.180, WebGL2, esbuild 0.25, three-mesh-bvh 0.9.1. Unity não disponível no ambiente (site bloqueado e sem licença); a base existente foi reaproveitada como a especificação manda. Consequência: abre por link em iPhone e Android; não gera APK/IPA.

## M1: versão local
| Recurso | Dono | Estado |
|---|---|---|
| Relógio fixo de 120 passos/s, igual em 30/60/120 fps | diretor | testado localmente (`testes/recarga.mjs`) |
| Recarga com confirmação única e cancelamento | diretor | testado localmente (0,50 / 1,62 / 1,64 / após o fim) |
| 12 armas equilibradas | mz-combate | simulado com atirador de erro escolhido, não medido em pessoas (`Relatorios/equilibrio.md`) |
| Mesmo resultado em 30, 60, 90 e 120 fps (partida com 8 atores e 200 sequências ao acaso) | mz-combate | testado localmente (`testes/combate.mjs`) |
| Só na horizontal, com aviso para virar | diretor | testado localmente |
| Sala por código até 10, troca de dono, escolher time, dono remove jogador | diretor | testado localmente com 10 clientes em rede local (`testes/sala-cheia.mjs`), sem desenho 3D; internet de verdade e celulares reais ainda não |
| Sala protegida: o dono confere tiro, movimento e granada que chegam dos outros (`src/juiz.js`) | diretor | testado localmente (`testes/qa-ataques.mjs`). Continua sendo uma sala entre amigos: quem é dono da sala manda no jogo e isso não se resolve sem servidor |
| Quem cai e volta recupera time, abates e dinheiro; dono que cai não zera o dinheiro de ninguém | diretor | testado localmente (`testes/qa-volta.mjs`) |
| Celular que perde a imagem 3D abre de novo e volta para a sala | diretor | testado localmente (`testes/volta-imagem.mjs`); falta iPhone real |
| Amigos veem a aparência da arma um do outro | diretor | testado localmente (`testes/aparencias.mjs`) |
| Encontro pela internet (servidores públicos gratuitos, os mesmos do quiz) | diretor | implementado sem teste daqui: as portas são bloqueadas neste ambiente |
| Regras do 5v5 Intervenção (compra, ativar, interromper, troca de lado, pares extras) | diretor | testado localmente: regras (`testes/rodada.mjs`), no jogo com bots e em sala com 2 clientes no Terminal Bruma (`testes/intervencao.mjs`) |
| Terminal Bruma, arte e luz assada finais | mz-mapa | testado localmente (`testes/bots-nav.mjs` 10 de 10, fotos em Alto e Econômico): 15,5 MB, 196 mil triângulos; até A 42,6 m ataque x 26,9 m defesa, até B 36,0 x 29,2 m (medido pelo mz-mapa); fps em aparelho não medido |
| Toque com vários dedos, câmera, sensibilidades, pulo e tiro com memória | mz-controles | testado localmente (`testes/controles.mjs`, `testes/controles-regras.mjs`) |
| Giroscópio | mz-controles | simulado (sensor virtual); falta iPhone e Android reais |
| Teclado, mouse e controle Bluetooth | mz-controles | implementado sem teste |
| Colete, fumaça e clarão como regra (bots, mira e radar respeitam) | mz-combate, diretor | testado localmente (`testes/colete.mjs`, `testes/fumaca.mjs`) |
| HUD de jogo, compra, objetivo, assistir companheiro, resumo do treino | mz-hud | testado localmente em 6 telas (`testes/hud-*.mjs`) |
| Editor de HUD: mover, tamanho, opacidade, desfazer, testar, modelos de 2 a 5 dedos e canhoto, 3 perfis, código; fechar e abrir mantém | mz-hud | testado localmente (`testes/hud.mjs`, `testes/hud-perfis.mjs`); conforto na mão só em aparelho |
| Bots: visão, som, cobertura, granadas, compra e objetivo | mz-bots | testado localmente, bot x bot (`testes/bots-*.mjs`): ninguém preso, ataque vence 54% no médio, 53% no difícil e 65% no fácil |
| Treino: 4 exercícios, placar, melhor marca, reiniciar | mz-bots | testado localmente (`testes/treino.mjs`) |
| Eco do Duelo (replay dos últimos 6 s e dica) | mz-bots | testado localmente |
| Menus: início, jogar, treino, amigos e sala, ajustes, arsenal, pausa, fim, Eco do Duelo | mz-menus | testado localmente em 42 telas e 6 tamanhos (`testes/menus*.mjs`); teclado, compartilhar, instalar e voltar do Android só em aparelho |

## M1B: realismo
| Recurso | Dono | Estado |
|---|---|---|
| 12 armas em 3D, faca Prisma, canivete Pódio, Cais-9 e Serra-4 em Maré de Vidro, inspeção, recargas | mz-arte-armas | testado localmente por fotos de cada recarga; dedos entram 5 a 15 mm em algumas alavancas |
| 6 operadores, animação de corpo inteiro, arma em terceira pessoa | mz-arte-corpo | testado localmente por fotos |
| Clarão, fumaça, explosão, marcas por material, vidro que quebra | mz-efeitos | testado localmente por fotos |
| 238 sons em 25 pacotes, tiros por sala, passos por piso, som do lugar | mz-som | medido em arquivo (volume e sincronia, média 3,8 ms); não ouvido em alto-falante de celular |
| Céu, sol, sombras e acabamento de imagem | mz-arte-luz | testado localmente (`testes/luz.mjs`): seis câmeras, Econômico x Alto e contraste do inimigo em `Relatorios/luz.md` |
| Soldado e arma escolhida na tela inicial | diretor | testado localmente em 6 tamanhos |
| Estande de treino mobiliado com placas de 10, 20 e 30 m | diretor | testado localmente (`testes/treino.mjs`); bala atravessa a mobília copiada, só no visual |
| Tela de abertura com foto do jogo e dicas | diretor | testado localmente em 4 tamanhos |

## Abrir e instalar
| Recurso | Dono | Estado |
|---|---|---|
| Ícone, tela cheia e abrir sem internet depois da primeira vez | mz-desempenho | testado localmente (`testes/sw.mjs`); instalar no iPhone e no Android só em aparelho |
| Internet ruim: tenta 4 vezes, avisa e oferece "Tentar de novo" | diretor | testado localmente (`testes/internet-ruim.mjs`) |
| Até o menu 28,0 MB; tudo guardado 34,7 MB; na segunda vez, zero | mz-desempenho | medido (`Relatorios/desempenho.md`) |
| Perfil escolhido sozinho na primeira vez e resolução que se ajusta | mz-desempenho | testado localmente (`testes/desempenho.mjs`); os limites são hipótese até medir em celular |
| Caminhos dos bots prontos em arquivo (797 ms para 16 ms) | diretor | testado localmente (`ferramentas/nav.mjs --confere`) |

## Agora
Publicado no link com autorização do dono (versão 70d0ac49ed). O link foi aberto daqui em celular simulado: carregou e começou uma partida 5 contra 5 sem erros. M1, M1B e M2 (partida completa contra máquinas e na sala com amigos) testados localmente, em celular simulado. Nada validado em aparelho real.

## Próximo passo
Jogar nos celulares dos amigos e corrigir o que aparecer. Depois: M3 contas, M4 amigos e voz, M5 servidor online, M6 ranqueada. Esses quatro dependem de um servidor e de contas que ainda não existem.

## A decidir depois de testar no celular
- Serra-4 contra colete cheio passa da meta de 0,40 s de longe (0,42 s a 45 m; 0,50 s a 70 m).
- Atirar logo ao nascer acaba com a proteção de quem nasceu.
- Nível fácil favorece o ataque (65%); quatro ajustes tentados não mudaram acima do acaso.
- Picos de `passoBots` (99% até 3 a 7 ms) sem causa provada: medir em celular.
- Mapa: defesa chega em A 2,5 a 3 s antes do ataque (acompanhar em partida real).
- Brilho: `menu.js` multiplica `toneMappingExposure`; o mz-arte-luz tem que manter esse fator.
- Inimigo agachado a 2 m fica só 2,5 dB acima do som do lugar: ouvir em celular antes de mexer.
