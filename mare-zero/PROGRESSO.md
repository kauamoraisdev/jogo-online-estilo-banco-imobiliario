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
| Sala por código até 10, troca de dono, escolher time, dono remove jogador | diretor | testado localmente com 3 clientes (`testes/sala.mjs`, `testes/sala-gerir.mjs`); 8 a 10 clientes ainda não |
| Regras do 5v5 Intervenção (compra, ativar, interromper, troca de lado, pares extras) | diretor | testado localmente: regras (`testes/rodada.mjs`), no jogo com bots e em sala com 2 clientes no Terminal Bruma (`testes/intervencao.mjs`) |
| Terminal Bruma, arte e luz assada finais | mz-mapa | testado localmente (`testes/bots-nav.mjs` 10 de 10, fotos em Alto e Econômico): 15,5 MB, 196 mil triângulos; até A 42,6 m ataque x 26,9 m defesa, até B 36,0 x 29,2 m (medido pelo mz-mapa); fps em aparelho não medido |
| Toque com vários dedos, câmera, sensibilidades, pulo e tiro com memória | mz-controles | testado localmente (`testes/controles.mjs`, `testes/controles-regras.mjs`) |
| Giroscópio | mz-controles | simulado (sensor virtual); falta iPhone e Android reais |
| Teclado, mouse e controle Bluetooth | mz-controles | implementado sem teste |
| Colete, fumaça e clarão como regra (bots, mira e radar respeitam) | mz-combate, diretor | testado localmente (`testes/colete.mjs`, `testes/fumaca.mjs`); fumaça ainda sem desenho e sem som |
| HUD de jogo, compra, objetivo, assistir companheiro, resumo do treino | mz-hud | testado localmente em 6 telas (`testes/hud-*.mjs`) |
| Editor de HUD: mover, tamanho, opacidade, desfazer, testar, modelos de 2 a 5 dedos e canhoto, 3 perfis, código; fechar e abrir mantém | mz-hud | testado localmente (`testes/hud.mjs`, `testes/hud-perfis.mjs`); conforto na mão só em aparelho |
| Bots: visão, som, cobertura, granadas, compra e objetivo | mz-bots | testado localmente, bot x bot (`testes/bots-*.mjs`): ninguém preso, ataque vence 54% no médio, 53% no difícil e 65% no fácil |
| Treino: 4 exercícios, placar, melhor marca, reiniciar | mz-bots | testado localmente (`testes/treino.mjs`) |
| Eco do Duelo (replay dos últimos 6 s e dica) | mz-bots | testado localmente |
| Menus: início, jogar, treino, amigos e sala, ajustes, arsenal, pausa, fim, Eco do Duelo | mz-menus | testado localmente em 42 telas e 6 tamanhos (`testes/menus*.mjs`); teclado, compartilhar, instalar e voltar do Android só em aparelho |

## Agora
Em andamento: mz-arte-armas, mz-arte-corpo, mz-som.

## Próximo passo
Com os menus prontos fecha o M1: revisão por mz-qa e mz-desempenho e pedido de autorização para colocar no link. Depois mz-arte-corpo, mz-efeitos, mz-som, mz-arte-luz.

## A decidir depois de testar no celular
- Serra-4 contra colete cheio passa da meta de 0,40 s de longe (0,42 s a 45 m; 0,50 s a 70 m).
- Atirar logo ao nascer acaba com a proteção de quem nasceu.
- Nível fácil favorece o ataque (65%); quatro ajustes tentados não mudaram acima do acaso.
- Montar a navegação leva 0,5 a 1,2 s aqui: guardar pronta no arquivo do mapa (mz-desempenho).
- Picos de `passoBots` (99% até 3 a 7 ms) sem causa provada: medir em celular.
- Mapa: céu provisório e cinza (mz-arte-luz troca), sombra em blocos na sala sob o mezanino, estande de treino vazio, defesa chega em A 2,5 a 3 s antes do ataque (acompanhar em partida real).
- Aba Som dos ajustes fica escondida até `Som.toca` existir (mz-som).
- Telas de menu no tablet têm muito espaço vazio embaixo; início ganha um soldado em 3D quando o mz-arte-corpo entregar.
- Brilho: `menu.js` multiplica `toneMappingExposure`; o mz-arte-luz tem que manter esse fator.
