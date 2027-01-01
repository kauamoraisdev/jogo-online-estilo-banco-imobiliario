# Desempenho, carregamento e memória

Medido em 1/1/2027 por mz-desempenho, no Chromium, numa máquina de 4 núcleos **sem placa de vídeo** e dividida com outros testes. **Nada aqui foi testado em celular.**

- **Vale para celular:** contagens (chamadas, triângulos, programas), bytes baixados e bytes de memória.
- **Serve só para comparar versões:** tempo de JavaScript.
- **Não aparece nas tabelas:** quadros por segundo, porque os daqui não dizem nada sobre um celular.

## Resumo por perfil

| | Econômico | Equilibrado | Alto |
|---|---:|---:|---:|
| Baixado até o menu, 1ª vez | 28,0 MB | 28,0 MB (mesmos arquivos) | 28,0 MB |
| Baixado na 2ª vez, com o jogo guardado | 0 | 0 | 0 |
| Memória da placa de vídeo, tela de 844x390 com 3 pontos por pixel, ASTC | 79,7 MB | 115,5 MB | 145,6 MB |
| Som aberto no menu | 27,3 MB | 27,3 MB | 27,3 MB |
| Objetos de JavaScript, no menu / após 4 rodadas | 11,0 / 14,8 MB | 11,4 / 15,4 MB | 11,4 / 16,2 MB |
| Chamadas de desenho por quadro, mediana / máximo | 87 / 105 | 95 / 99 | 100 / 105 |
| Triângulos por quadro, mediana / máximo (mil) | 284 / 316 | 305 / 316 | 307 / 316 |
| Trocas de programa por quadro, mediana / máximo | 27 / 32 | 29 / 36 | 31 / 36 |
| Programas prontos / nascidos durante a partida | 30 / **0** | 42 / **0** | 45 / **0** |
| JavaScript por quadro sem o desenho, mediana / 95% / 99% | 0,54 / 1,85 / 4,07 ms | 0,59 / 2,39 / 5,53 ms | 0,54 / 1,98 / 4,32 ms |
| Limite de quadros | 30 | 60 | 60 |

Os 28,0 MB já contam a compressão do servidor nos textos (calculada com gzip). O pacote guardado para jogar sem internet tem 89 arquivos e 34,7 MB, com todas as armas. O "0" da 2ª vez foi provado no Econômico; a lista de arquivos é a mesma nos outros.

## O que mudou

| Ponto | Antes | Agora |
|---|---:|---:|
| Cópias de textura esquecidas na memória comum (Alto) | 72,9 MB | 0 |
| Som aberto no menu | 55,9 MB | 27,3 MB |
| Programas que nasciam durante a partida (Alto, com acabamentos) | 4 | 0 |
| Montar o mapa de navegação | 700 a 800 ms | 21 a 33 ms (lido de arquivo) |
| Objetos na cena, do fim da 1ª ao da 4ª rodada (Equilibrado) | 127 para 175 | 123 para 159 |
| Limite de quadros do perfil | nenhum: tela de 120 Hz rodava solta | respeita o perfil e a taxa da tela |

**O custo:** a abertura ganhou um ensaio geral, que desenha tudo uma vez atrás da tela de carga. Aqui, com desenho por software, ele leva de 4 a 7,5 s e a abertura passou de cerca de 6 para 7,5 a 9 s. Em celular o tempo ainda não foi medido.

## Download até o menu (28,0 MB em 61 pedidos)

| Parte | MB |
|---|---:|
| Mapa | 14,96 |
| Soldados | 5,39 |
| Armas e mãos | 2,71 |
| Som | 2,47 |
| Efeitos | 1,12 |
| Céu | 0,46 |
| Código do jogo | 0,40 |
| Leitor de texturas | 0,25 |
| Foto da tela de carga | 0,16 |
| Letras e estilos | cerca de 0,08 |

Por conta, 28 MB levam uns 11 s a 20 Mb/s e uns 45 s a 5 Mb/s. `dados/mapa/sondas.json` (73 KB) é pedido duas vezes. As outras armas e o som delas só baixam quando são usados.

## Memória

Textura por formato, Alto, tela de 844x390 com 1 ponto por pixel, na partida:

| Formato | Textura | Onde |
|---|---:|---|
| ASTC | 97,6 MB | iPhone e Android mais novos |
| ETC2 | 95,5 MB | Android sem ASTC |
| Sem compressão | 376,3 MB | pior caso, raro |

Placa de vídeo com 3 pontos por pixel, no menu e já com tudo da partida carregado:

| Perfil | Texturas | Telas internas | Malhas | Soma |
|---|---:|---:|---:|---:|
| Econômico | 66,0 | 1,0 | 12,7 | 79,7 MB |
| Equilibrado | 89,2 | 13,6 | 12,7 | 115,5 MB |
| Alto | 104,6 | 28,3 | 12,7 | 145,6 MB |

- **Som na partida:** 44 a 49 MB, conforme as armas em uso. É conta: o teste mediu 62,3 a 66,9 MB com o tema do menu ainda aberto, e no jogo ele (18,1 MB) sai 1,6 s depois de a partida começar.
- **Safari:** a Apple não publica o limite. Somando placa, som, objetos e malhas, o Alto fica perto de 220 MB na partida, sem contar o próprio navegador. Só um iPhone mostra se cabe.
- **Sem compressão:** se um aparelho não aceitar nenhum formato, o Automático fica no Econômico (`src/render.js`).

## Partida 5v5 só com robôs

Intervenção, nível médio. Medidos 3.600 quadros no Econômico (2 min de jogo), 2.011 no Equilibrado (35 s) e 1.621 no Alto (28 s). JavaScript por quadro em ms, mediana / 95% / 99% / máximo:

| Parte | Econômico | Equilibrado | Alto |
|---|---|---|---|
| Robôs | 0,17 / 0,86 / 2,20 / 6,9 | 0,22 / 0,85 / 3,28 / 10,3 | 0,15 / 0,62 / 2,69 / 9,6 |
| Soldados | 0,15 / 0,40 / 1,66 / 4,8 | 0,15 / 0,42 / 2,41 / 5,2 | 0,15 / 0,36 / 2,04 / 4,3 |
| Placar e botões | 0,06 / 0,33 / 1,19 / 15,9 | 0,04 / 0,39 / 1,08 / 14,7 | 0,04 / 0,38 / 1,04 / 25,0 |
| Arma na mão | 0,03 / 0,08 / 0,12 / 2,9 | 0,05 / 0,11 / 0,40 / 4,2 | 0,04 / 0,10 / 0,16 / 2,7 |
| Regras da partida | 0 / 0,02 / 0,07 / 12,1 | 0 / 0,02 / 0,04 / 12,7 | 0 / 0,01 / 0,03 / 8,8 |
| Efeitos | 0,01 / 0,05 / 0,10 / 1,7 | 0,01 / 0,04 / 0,10 / 7,1 | 0 / 0,02 / 0,10 / 1,0 |
| Mandar desenhar | 1,00 / 3,80 / 6,09 / 8,0 | 1,19 / 4,68 / 6,70 / 9,6 | 1,28 / 5,27 / 8,38 / 10,4 |

Som, rede, câmera, luz, mapa e tiros ficam em 0,04 ms ou menos em 99% dos quadros.

**Picos**
- **Primeiro quadro da partida** (21 a 35 ms): o placar é montado pela primeira vez, ainda na contagem.
- **Abertura da compra** (11 a 19 ms): acontece uma vez, com o jogo parado.
- **Robôs** (até 10 ms aqui): não parecem ser da regra. Repetindo 5 vezes a mesma partida fora do navegador e ficando com o menor tempo de cada passo, o pior caiu para 0,42 ms. O resto deve ser máquina cheia, coleta de memória e código ainda frio; não separei quanto é de cada um.

**Memória criada por quadro** (amostragem, sem o desenho): 136 KB no Econômico e 179 KB no Alto, a maior parte nos raios de visão e colisão (three-mesh-bvh). As coletas curtas levaram 0,4 a 0,6 ms na mediana e 4,8 ms na pior.

## O que o jogo faz sozinho
- **Primeira abertura, no Automático:** desenha por até 0,45 s uma cena com 6 soldados e escolhe Econômico, Equilibrado ou Alto. Os limites (6,5 e 11,5 ms) são **hipóteses**.
- **Durante a partida:** a nitidez do cenário anda de 5 em 5 pontos, nunca abaixo do piso do perfil. Espera um momento calmo. Se subir e piorar, demora o triplo para tentar de novo.
- **Se não bastar:** usa um limite de quadros menor que combine com a tela e avisa na pausa. Se a partida inteira foi ruim, a próxima começa um perfil abaixo (só no Automático).
- **Vantagem entre perfis:** esse ajuste só mexe em nitidez e limite de quadros, nunca em alcance, fumaça ou inimigos. A comparação lado a lado de Econômico e Alto (Teste E do documento) está em `luz.md`.
- **Endereços de teste:** `?fps` mostra os números, `?mede` obriga a medir o perfil.

## Testes

| Teste | O que prova | Resultado |
|---|---|---|
| `testes/desempenho.mjs` | regulador com celulares de mentira: não oscila, respeita o piso, não troca no tiroteio | 15 de 15 |
| `testes/desempenho-jogo.mjs` | 4 rodadas de 5v5: nenhum programa novo, memória estável, som abre e fecha | 14 de 14 nos três perfis |
| `testes/sw.mjs` | abre e joga sem internet, versão nova entra inteira, jogos vizinhos intactos | 14 de 14 |
| `testes/som.mjs`, `testes/som-partida.mjs` | som igual depois da economia de memória | tudo certo |

No teste de 4 rodadas os objetos de JavaScript ainda crescem 0,5 a 1,5 MB (limite do teste: 2 MB). Não achei a causa, e partidas inteiras em sequência não foram medidas.

A limpeza de armas velhas dos soldados reduz a cena, mas em 4 rodadas a diferença é pequena (no máximo 4 armas por soldado antes, 3 depois) e o teste passa com ou sem ela.

Todos pedem `node testes/srv.mjs 8320` e `PORTA=8320`, menos `desempenho.mjs` e `sw.mjs`.

## Só o celular responde
1. Quadros por segundo, calor e bateria em 20 minutos.
2. Se os limites de 6,5 e 11,5 ms escolhem o perfil certo.
3. Se o Safari aguenta o Alto, e por quanto tempo.
4. Quanto dura a abertura, com o ensaio geral, num aparelho simples.
5. Instalar na tela de início e abrir sem internet no iPhone e no Android.

**Como medir:** abrir com `?fps`, jogar 20 minutos de Intervenção e anotar modelo, sistema, perfil e a linha do topo aos 5 e aos 20 minutos. Repetir em um Android simples, um Android médio e um iPhone.
