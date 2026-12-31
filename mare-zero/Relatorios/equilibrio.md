# Equilíbrio das armas

Gerado por `node testes/combate-equilibrio.mjs 400 --grava` com as regras do jogo (`src/config.js`, `src/atores.js`, `src/combate.js`). **Estado: simulado.** O atirador é um modelo de erro humano com valores escolhidos por mim, não medidos em pessoas; falta conferir em partida real no celular.

## Conta exata: tiros no peito e tempo do primeiro ao último tiro
Sem colete, todos os tiros acertando o tronco (na escopeta, dano médio de 40 tiros reais mirados no meio do peito). Formato: tiros · segundos.

| Arma | 2 m | 5 m | 10 m | 15 m | 20 m | 30 m | 45 m | 70 m |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Serra-4 | 4 · 0,25 | 4 · 0,25 | 4 · 0,25 | 4 · 0,25 | 4 · 0,25 | 4 · 0,25 | 5 · 0,33 | 5 · 0,33 |
| Vetor-6 | 4 · 0,30 | 4 · 0,30 | 4 · 0,30 | 4 · 0,30 | 4 · 0,30 | 4 · 0,30 | 4 · 0,30 | 4 · 0,30 |
| Farol-8 | 4 · 0,30 | 4 · 0,30 | 4 · 0,30 | 4 · 0,30 | 4 · 0,30 | 4 · 0,30 | 4 · 0,30 | 4 · 0,30 |
| SMG Giro | 4 · 0,20 | 4 · 0,20 | 4 · 0,20 | 5 · 0,27 | 5 · 0,27 | 8 · 0,48 | 8 · 0,48 | 8 · 0,48 |
| SMG Riacho | 4 · 0,26 | 4 · 0,26 | 4 · 0,26 | 4 · 0,26 | 4 · 0,26 | 5 · 0,34 | 7 · 0,51 | 7 · 0,51 |
| Escopeta Duna | 1 · 0,00 | 1 · 0,00 | 2 · 0,83 | 5 · 3,33 | 6 · 4,17 | 10 · 7,50 | 25 · 20,00 | 25 · 20,00 |
| Precisão Arco | 1 · 0,00 | 1 · 0,00 | 1 · 0,00 | 1 · 0,00 | 1 · 0,00 | 1 · 0,00 | 1 · 0,00 | 1 · 0,00 |
| Precisão Vigia | 2 · 0,33 | 2 · 0,33 | 2 · 0,33 | 2 · 0,33 | 2 · 0,33 | 2 · 0,33 | 2 · 0,33 | 2 · 0,33 |
| Apoio Mastro | 4 · 0,26 | 4 · 0,26 | 4 · 0,26 | 4 · 0,26 | 4 · 0,26 | 4 · 0,26 | 4 · 0,26 | 4 · 0,26 |
| Cais-9 | 3 · 0,30 | 3 · 0,30 | 4 · 0,45 | 4 · 0,45 | 4 · 0,45 | 5 · 0,60 | 6 · 0,75 | 6 · 0,75 |
| Lume-12 | 2 · 0,34 | 2 · 0,34 | 2 · 0,34 | 2 · 0,34 | 3 · 0,69 | 3 · 0,69 | 3 · 0,69 | 3 · 0,69 |
| Orla-5 | 3 · 0,27 | 3 · 0,27 | 3 · 0,27 | 3 · 0,27 | 4 · 0,41 | 4 · 0,41 | 5 · 0,55 | 5 · 0,55 |

### Com colete cheio
O colete deixa passar só uma parte do dano (campo `colete` da arma) e gasta metade do dano recebido.

| Arma | 2 m | 5 m | 10 m | 15 m | 20 m | 30 m | 45 m | 70 m |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Serra-4 | 5 · 0,33 | 5 · 0,33 | 5 · 0,33 | 5 · 0,33 | 5 · 0,33 | 5 · 0,33 | 6 · 0,42 | 7 · 0,50 |
| Vetor-6 | 4 · 0,30 | 4 · 0,30 | 4 · 0,30 | 4 · 0,30 | 4 · 0,30 | 4 · 0,30 | 4 · 0,30 | 5 · 0,40 |
| Farol-8 | 4 · 0,30 | 4 · 0,30 | 4 · 0,30 | 4 · 0,30 | 4 · 0,30 | 4 · 0,30 | 5 · 0,40 | 5 · 0,40 |
| SMG Giro | 7 · 0,41 | 7 · 0,41 | 7 · 0,41 | 8 · 0,48 | 9 · 0,55 | 13 · 0,82 | 13 · 0,82 | 13 · 0,82 |
| SMG Riacho | 6 · 0,43 | 6 · 0,43 | 6 · 0,43 | 6 · 0,43 | 6 · 0,43 | 8 · 0,60 | 10 · 0,77 | 10 · 0,77 |
| Escopeta Duna | 1 · 0,00 | 1 · 0,00 | 3 · 1,67 | 6 · 4,17 | 8 · 5,83 | 13 · 10,00 | 34 · 27,50 | 34 · 27,50 |
| Precisão Arco | 1 · 0,00 | 1 · 0,00 | 1 · 0,00 | 1 · 0,00 | 1 · 0,00 | 1 · 0,00 | 1 · 0,00 | 1 · 0,00 |
| Precisão Vigia | 2 · 0,33 | 2 · 0,33 | 2 · 0,33 | 2 · 0,33 | 2 · 0,33 | 2 · 0,33 | 2 · 0,33 | 2 · 0,33 |
| Apoio Mastro | 4 · 0,26 | 4 · 0,26 | 4 · 0,26 | 4 · 0,26 | 4 · 0,26 | 4 · 0,26 | 4 · 0,26 | 5 · 0,35 |
| Cais-9 | 6 · 0,75 | 6 · 0,75 | 6 · 0,75 | 6 · 0,75 | 7 · 0,90 | 10 · 1,35 | 10 · 1,35 | 10 · 1,35 |
| Lume-12 | 3 · 0,69 | 3 · 0,69 | 3 · 0,69 | 3 · 0,69 | 3 · 0,69 | 4 · 1,03 | 4 · 1,03 | 4 · 1,03 |
| Orla-5 | 5 · 0,55 | 5 · 0,55 | 5 · 0,55 | 5 · 0,55 | 6 · 0,68 | 7 · 0,82 | 9 · 1,09 | 9 · 1,09 |

## Com erro humano
Mediana, em segundos, do momento em que o alvo aparece até cair (inclui levar a mira até ele, mirar, compensar recuo e recarregar; não inclui o tempo de reação). Alvo andando de lado, 400 duelos por casa. Em **negrito**, quem está a até 8% do melhor naquela distância. "—" = metade dos duelos passou de 9 s.

| Arma | Preço | 2 m | 5 m | 10 m | 15 m | 20 m | 30 m | 45 m | 70 m |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Serra-4 | 2900 | 0,40 | 0,52 | 0,58 | 0,63 | 0,70 | 0,83 | 1,26 | 1,83 |
| Vetor-6 | 2700 | 0,46 | 0,56 | 0,64 | 0,71 | 0,78 | 0,85 | 1,18 | 1,81 |
| Farol-8 | 3100 | 0,47 | 0,59 | 0,67 | 0,74 | 0,78 | 0,92 | 1,16 | 1,38 |
| SMG Giro | 1500 | 0,37 | **0,44** | **0,55** | 0,67 | 0,77 | 1,43 | 1,81 | 2,47 |
| SMG Riacho | 1700 | 0,41 | 0,52 | 0,61 | 0,67 | 0,72 | 1,12 | 1,76 | 2,31 |
| Escopeta Duna | 1400 | **0,14** | 1,03 | 1,07 | 2,73 | — | — | — | — |
| Precisão Arco | 4500 | 0,53 | 0,53 | **0,53** | **0,53** | **0,57** | **0,66** | **0,75** | **0,88** |
| Precisão Vigia | 3800 | 0,67 | 0,67 | 0,76 | 0,82 | 0,87 | 0,97 | 1,13 | 1,28 |
| Apoio Mastro | 4200 | 0,44 | 0,54 | 0,63 | 0,69 | 0,75 | 0,89 | 1,16 | 1,56 |
| Apoio Mastro (agachado) | 4200 | 0,43 | 0,54 | 0,63 | 0,68 | 0,76 | 0,90 | 1,14 | 1,43 |
| Cais-9 | 0 | 0,49 | 0,61 | 0,88 | 0,95 | 1,03 | 1,78 | 2,37 | 3,00 |
| Lume-12 | 700 | 0,50 | 0,59 | 0,68 | 0,75 | 1,20 | 1,32 | 1,61 | 1,98 |
| Orla-5 | 500 | 0,49 | 0,59 | 0,67 | 0,74 | 1,03 | 1,41 | 2,03 | 2,52 |

### Chance de derrubar primeiro contra o Serra-4
Os dois começam a mirar no mesmo instante. 50% = empate.

| Contra o Serra-4 | 2 m | 5 m | 10 m | 15 m | 20 m | 30 m | 45 m | 70 m |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Vetor-6 | 34% | 36% | 38% | 40% | 39% | 47% | 54% | 54% |
| Farol-8 | 33% | 31% | 35% | 37% | 38% | 42% | 56% | 65% |
| SMG Giro | 64% | 72% | 58% | 45% | 40% | 15% | 26% | 31% |
| SMG Riacho | 50% | 55% | 49% | 46% | 47% | 33% | 27% | 34% |
| Escopeta Duna | 78% | 49% | 1% | 0% | 0% | 0% | 0% | 0% |
| Precisão Arco | 16% | 39% | 54% | 61% | 67% | 61% | 65% | 69% |
| Precisão Vigia | 6% | 13% | 19% | 24% | 26% | 37% | 56% | 70% |
| Apoio Mastro | 41% | 30% | 38% | 42% | 42% | 45% | 55% | 59% |
| Apoio Mastro (agachado) | 45% | 31% | 40% | 44% | 42% | 45% | 56% | 65% |
| Cais-9 | 25% | 30% | 12% | 15% | 17% | 5% | 9% | 18% |
| Lume-12 | 23% | 30% | 34% | 34% | 10% | 17% | 33% | 42% |
| Orla-5 | 26% | 32% | 35% | 37% | 17% | 13% | 16% | 30% |

### Tiros que acertam
| Arma | Acerto a 10 m | Acerto a 30 m |
|---|---:|---:|
| Serra-4 | 85% | 66% |
| Vetor-6 | 84% | 65% |
| Farol-8 | 85% | 70% |
| SMG Giro | 82% | 65% |
| SMG Riacho | 84% | 68% |
| Escopeta Duna | 100% | 91% |
| Precisão Arco | 93% | 82% |
| Precisão Vigia | 93% | 87% |
| Apoio Mastro | 82% | 64% |
| Apoio Mastro (agachado) | 87% | 69% |
| Cais-9 | 94% | 83% |
| Lume-12 | 94% | 86% |
| Orla-5 | 94% | 86% |

## Como ler
- **Fuzis**: 0,25 a 0,40 s no peito sem colete em qualquer distância. Com colete cheio o Serra-4 passa disso de longe (ver a segunda tabela); o Vetor-6 e o Farol-8 compensam aí.
- **Giro** é a melhor automática de perto e perde força depois de 11 m; **Riacho** empata com o fuzil até uns 20 m e custa bem menos.
- **Duna** elimina com um tiro bem perto; a 5 m, metade das vezes já precisa do segundo, e depois de 10 m quase não serve.
- **Arco** elimina com um tiro no tronco, mas demora a mirar (0,46 s) e errar custa 1,3 s. **Vigia** ganha de longe e perde de perto.
- **Mastro** tem 80 balas e recuo pela metade agachado e parado; perde de perto e demora a sacar.
- **Pistolas**: Cais-9 (grátis) e Orla-5 derrubam em 3 tiros de perto; Lume-12 em 2, com recuo forte.
- O modelo não mede cobertura, barulho, posição nem trabalho em equipe.

## Modelo do atirador
`{"erro0":7,"assenta":0.11,"mao":0.3,"atraso":0.055,"oscila":0.2,"segura":0.7,"decide":0.06,"demora":0.07,"toque":0.155,"lento":0.4,"rajada":[[12,99],[22,7],[35,5],[999,3]],"mira":5,"alvo":2.4}`
erro0 = erro inicial da mira em graus (1 desvio); assenta = segundos para corrigir; mao = tremor do dedo em graus; atraso = quanto a mira anda atrás do alvo em segundos (pesa mais de perto); oscila = rapidez com que o erro muda; segura = parte do recuo compensada; decide = tempo entre ver que está certo e apertar; demora = variação da reação; toque = intervalo entre toques nas armas de um tiro; lento = quanto o zoom atrasa a correção; rajada = [até tal distância, tiros por rajada]; mira = distância a partir da qual usa a mira; alvo = velocidade lateral do alvo (m/s).
