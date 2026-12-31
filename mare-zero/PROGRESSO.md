# MARÉ ZERO: progresso

Estados: planejado · implementado sem teste · simulado · testado localmente · validado em aparelho.

**Base técnica:** three.js 0.180, WebGL2, esbuild 0.25, three-mesh-bvh 0.9.1. Unity não disponível no ambiente (site bloqueado e sem licença); a base existente foi reaproveitada como a especificação manda. Consequência: abre por link em iPhone e Android; não gera APK/IPA.

## M1: versão local
| Recurso | Dono | Estado |
|---|---|---|
| Relógio fixo de 120 passos/s, igual em 30/60/120 fps | diretor | testado localmente (`testes/recarga.mjs`) |
| Recarga com confirmação única e cancelamento | diretor | testado localmente (0,50 / 1,62 / 1,64 / após o fim) |
| 12 armas em dados | diretor | implementado sem teste de equilíbrio |
| Só na horizontal, com aviso para virar | diretor | testado localmente |
| Sala por código até 8, troca de dono | diretor | testado localmente com 3 clientes |
| Regras do 5v5 Intervenção (compra, ativar, interromper, troca de lado, pares extras) | diretor | testado localmente: regras (`testes/rodada.mjs`), no jogo com bots e em sala com 2 clientes no Terminal Bruma (`testes/intervencao.mjs`) |
| Terminal Bruma, versão 1 (cores simples, colisão, rotas, objetivos) | mz-mapa | testado localmente; caminho até A 42,6 m ataque x 27 m defesa, até B 34,2 x 28,8 m (medido pelo mz-mapa); arte e luz assada em andamento |
| Toque com vários dedos, câmera, sensibilidades, pulo e tiro com memória | mz-controles | testado localmente (`testes/controles.mjs`, `testes/controles-regras.mjs`) |
| Giroscópio | mz-controles | simulado (sensor virtual); falta iPhone e Android reais |
| Teclado, mouse e controle Bluetooth | mz-controles | implementado sem teste |
| Colete, fumaça e clarão como regra (bots, mira e radar respeitam) | mz-combate, diretor | testado localmente (`testes/colete.mjs`, `testes/fumaca.mjs`); fumaça ainda sem desenho e sem som |
| HUD editável e perfis | mz-hud | em andamento |
| Treino, bots | mz-bots | planejado |
| Telas e configurações | mz-menus | versão provisória |

## Agora
Em andamento: mz-mapa (arte e luz), mz-combate (equilíbrio), mz-hud.

## Próximo passo
Abrir mz-bots e mz-menus conforme sobrar vaga; depois M1B.
