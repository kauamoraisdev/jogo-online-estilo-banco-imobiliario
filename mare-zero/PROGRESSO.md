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
| HUD editável e perfis | mz-hud | planejado |
| Treino, bots | mz-bots | planejado |
| Telas e configurações | mz-menus | versão provisória |

## Próximo passo
Rodada 1: mz-mapa, mz-controles, mz-combate.
