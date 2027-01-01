# Luz, céu e acabamento de imagem

Medido aqui com desenho por software (`testes/luz.mjs`), não em celular. Quadros por segundo em aparelho: **não medido**.

## Custo por perfil
| Perfil | Passes extras | Chamadas no Pátio (antes → depois) | Memória dos alvos a 844×390 | Estimado em 2337×1080 |
|---|---|---|---|---|
| Econômico | 0 | 49 → 49 | 0 | 0 |
| Competitivo | 0 | 49 (antes não medido) | 0 | 0 |
| Equilibrado | 1 | 50 (antes não medido) | 1,9 MB | ~15 MB |
| Alto | 6 | 49 → 55 | 2,7 MB | ~21 MB |
| Qualidade máxima | 6 | 55 (antes não medido) | 3,9 MB | ~30 MB |

## Dá para ver o inimigo? (diferença de claridade / diferença total contra o fundo, antes → depois)
| Perfil | Sol 10 m | Sol 25 m | Sol 45 m | Sombra 10 m | Sombra 25 m | Sombra 45 m |
|---|---|---|---|---|---|---|
| Econômico | 19,6/24,6 → 21,8/29,7 | 19,6/23,5 → 21,8/28,3 | 20,6/23,2 → 23,4/27,6 | 18,9/25,8 → 20,7/29,7 | 24,4/29,4 → 26,7/33,9 | 11,8/17,7 → 12,5/20,0 |
| Equilibrado | 16,0/20,4 → 16,6/24,0 | 18,3/22,2 → 18,9/25,7 | 20,7/23,3 → 21,6/25,9 | 15,8/22,7 → 16,4/25,9 | 20,6/25,1 → 20,9/27,3 | 9,8/14,1 → 9,6/15,4 |
| Alto | 16,1/20,4 → 17,1/24,5 | 17,9/21,8 → 19,0/25,8 | 21,4/24,1 → 21,7/26,8 | 16,0/22,7 → 16,8/26,4 | 20,0/24,6 → 21,1/27,9 | 10,9/17,1 → 10,9/20,0 |
| Competitivo | 19,3/24,1 → 21,5/29,4 | 18,5/22,5 → 20,7/27,6 | 20,6/23,4 → 23,4/28,1 | 19,4/26,0 → 21,2/30,1 | 24,4/29,1 → 26,8/33,4 | 12,7/17,7 → 13,6/20,2 |
| Qualidade máxima | 16,2/20,5 → 17,1/24,5 | 18,1/21,9 → 19,1/26,0 | 22,0/24,4 → 22,4/26,9 | 16,1/22,8 → 17,1/26,6 | 19,8/24,5 → 20,4/27,5 | 10,5/15,7 → 11,0/18,4 |

Econômico × Alto na mesma vista: no Econômico o inimigo se destaca mais nas 6 situações pela claridade, e em 5 das 6 pela diferença total (empate na sombra a 45 m). Quem tem celular simples não fica em desvantagem para enxergar. Em 12 pontos sorteados (`testes/qa-visao.mjs`) a diferença é maior: 1,4 vez. Ficou assim de propósito: o perfil Competitivo, disponível em qualquer aparelho, enxerga igual ao Econômico.

## O que ficou fraco
- Serrilhado no Alto melhorou pouco (erro 7,45 → 7,05 e 9,76 → 8,57 contra referência de 16 amostras). MSAA 4x seria melhor, mas gasta 100 MB ou mais.
- Canto sob a escada da Oficina: pontos quase pretos subiram (1,5% → 2,4% no Alto; 1,9% → 3,5% no Econômico). Continua legível nas fotos.
- Poça no Econômico só tem o clarão do sol, sem reflexo.

Seis câmeras de revisão repetíveis: `testes/luz.mjs`. Granulado, aberração de cor, desfoque de movimento e tremor forte ficam desligados.
