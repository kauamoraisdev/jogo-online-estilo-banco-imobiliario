# Revisão independente (QA) do MARÉ ZERO

Commit testado: **c4777ea**, em cópia congelada. Onde digo "árvore de trabalho", é o conserto do juiz que ainda não tinha commit quando medi.

## Resumo

- **Grave aberto: nenhum que eu tenha achado.** Os que achei antes foram corrigidos, e repeti os testes por conta própria: todos passaram.
- **Médio: 4.** O primeiro (teleporte na sala) já tem conserto na árvore de trabalho.
- **Detalhe: 15.**
- Nada aqui foi testado em celular de verdade. Veja "O que não deu para verificar".

## Graves que foram corrigidos (repetidos em c4777ea, passaram)

| O que era | Como repetir |
|---|---|
| Convidado matava todo mundo sem ver; dava ordens falsas aos outros; tomava a sala | `qa-ataques.mjs matar,direto,roubo` |
| Troca de dono ou queda zerava dinheiro, abates e time | `qa-volta.mjs donofora,meio` |
| 1 falha de rede trocava o mapa pelo de blocos, calado | `qa-abertura.mjs mapa,textura,soldado` |

Os testes ficam em `testes/`. Use `PORTA=8330 ferramentas/vez.sh nav timeout 170 node testes/...`.

## Médio

### M1. Um convidado que sabe programar ainda passa pelo juiz (aberto em c4777ea)
- **Repetir:** `qa-ataques.mjs esperto`.
- **Prova, na sala real:** andou 782 m e fez 9 abates em 12 s, sem morrer.
- **Causa:** `src/juiz.js`, `anda()`: 2 m livres por carta e relógio do próprio convidado.
- **Estado:** na árvore de trabalho, o mesmo ataque fez **0 abates**.
- A granada infinita não passa: de 12 pedidos de cada tipo, sai 1.

### M2. Degrau de 22 cm que ninguém sobe saindo parado
- **Repetir:** `node testes/qa-nav.mjs` (anda de verdade por 71.584 ligações do mapa; 26 falham, em 8 lugares).
- **Onde:** nos dois estrados, perto de (20 a 22; -5 a -8) e de (-30 a -32; 0 a 2). Vale para bot e para pessoa.
- Com meio metro de embalo sobe, mas em 4 dos 8 lugares não há espaço para embalo. Pulando, sobe nos 8.
- **Efeito:** bot preso em (-32; -0,7) por 26 a 35 s em mata-mata. Ao todo, 16 episódios de mais de 6 s em 219 minutos de jogo, somando 215 s.
- **Causa:** o comentário em `src/mundo.js:103` diz que o corpo sobe 0,27 m andando; isso só vale com embalo. E `src/bots.js:359` zera o "travou" assim que o bot dá um passinho para o lado.
- **Conserto medido:** tratar degrau acima de 0,19 m como "precisa pular" no caminho dos bots. Cai para 9 episódios e 66 s, e o pior lugar some. Falta refazer o `nav.bin`.
- **Para a pessoa:** pôr uma rampa invisível na colisão desses dois estrados (não testei). Tentei fazer o corpo subir sozinho em `anda()` e **não funcionou**.

### M3. A imagem 3D cai e a partida contra máquinas se perde
- **Repetir:** `qa-toque.mjs 568x320 economico d`.
- A tela fica preta, só com os botões, sem aviso, por até uns 3 s. Depois o jogo reabre no menu e a partida sozinho some.
- Na sala está resolvido: volta à mesma partida com time, abates e dinheiro (`volta-imagem.mjs` passou).
- **Conserto:** escrever "Recuperando a imagem..." na tela preta; guardar modo e placar da partida sozinho, ou avisar que ela foi perdida.

### M4. Em Econômico o inimigo aparece mais que em Alto
- **Repetir:** `qa-visao.mjs economico,alto`.
- Nos mesmos 12 pontos, de 10 a 46 m, o inimigo se destaca **1,43 vez mais** no Econômico (1,38 em cor). Aparece nos mesmos lugares e com tamanho parecido.
- **Causa provável:** parede lisa e mais clara no Econômico.
- **Conserto:** escurecer um pouco a parede do Econômico até ficar perto de 1,1.
- A fumaça tapa 100% nos dois perfis.

## Detalhe

Os itens 6 e 9 vi nas fotos do commit anterior (8cc9c60) e não conferi de novo.

1. **Placar em 568x320:** "Defesa" aparece como "Defes" na Intervenção. É o único texto cortado que achei (`hud-medidas.mjs 568x320`).
2. **"Rodada vencida / Equipe eliminada"** confunde: parece que foi o seu time. Melhor "Time adversário eliminado".
3. **Cartão "Primeira vez aqui?"** continua no menu depois de uma partida inteira, se a pessoa tocou direto em Jogar.
4. **Tablet (1180x820):** textos pequenos na loja e nos menus, e muita tela vazia.
5. **Título da loja** fica em cima da pintura "OFICINA B" do cenário. Falta um fundo atrás do título.
6. **Colete e capacete** custa $1000 mesmo para quem já tem colete cheio.
7. **Minimapa no treino** mostra a beirada do mapa e vazio onde a pessoa está.
8. **Personalizar botões:** em 844x390 o painel cobre parte do botão Ativar.
9. **Nome de 14 letras largas** quebra em duas linhas na sala.
10. **Contagem de 1,6 s da Intervenção:** o botão Comprar já aparece, mas o dinheiro ainda não existe. Chamar a compra ali dá erro no código. Com o dedo não consegui provocar. Esconder o botão até a fase de compra.
11. **Ninguém caça quem fica parado no nascimento:** com 1 pessoa parada, 9 de 30 rodadas foram até o tempo acabar.
12. **Entre máquinas a transmissão quase nunca termina:** 0 em 28 rodadas.
13. **Bot difícil pode ser fácil** para quem joga bem: 0,46 s até o primeiro tiro e 2,58 s para derrubar, a 12 m.
14. **Trocar de arma no meio da recarga:** `armas.mjs` reprova 16 casos por movimento rápido demais. Na Serra-4 vi quadro a quadro: é contínuo, sem salto. As outras armas não conferi.
15. **`src/rede.js`, linha 1,** ainda diz "até 8"; são 10.

## Jogador honesto com internet ruim

Recusa injusta = o dono recusou um acerto em quem ainda estava vivo.

| Situação (sala real) | c4777ea | Árvore de trabalho |
|---|---|---|
| 200 ms de ida, 10% de perda | 0 de 63 | 1 de 46 |
| 400 ms de ida, 10% de perda | 0 de 68 | 0 de 55 |
| 200 ms de ida, 20% de perda, engasgos de 0,9 s | 2 de 36 | 0 de 49 |

- As amostras são pequenas: servem para dizer "não é comum", não para dar uma taxa exata.
- O 1 de 46 veio da regra nova "muitos" (mais de 2 alvos em 0,3 s). Sugiro aceitar 3.
- Em Node, com alvos sempre correndo, c4777ea recusou 7,3% a 400 ms. **A sala real não confirmou esse número**; trate como pior caso. Na árvore de trabalho caiu para 0,1%.
- Dois limites do `qa-juiz.mjs` foram afrouxados depois de ver o resultado (de 1% para 8%, e de zero para 15%), nos casos de engasgo forte. Ele diz "tudo certo", mas ali ainda há recusa: 6,6% e até 4 de 32 balas.
- Em 1 de 4 rodadas do teste de granada, na árvore de trabalho, o clarão não foi aceito. Não se repetiu e não achei a causa.

## O que passou

- **Toque nas 3 telas** (568x320 Econômico, 844x390 Alto, 1180x820 Alto): primeira abertura, nome, treino, partida inteira, troca de lado, jogar de novo, sair, mais de 120 rodadas de toques ao acaso, virar o celular, sair e voltar do app. Nenhum botão preso, nenhum erro. Olhei as fotos.
- **Partidas completas** nos 4 modos e 3 níveis: 98 certos e 1 erro (o bot do M2). Placar, troca de lado e fim corretos; nenhuma rodada sem fim.
- **Memória** em 6 partidas seguidas: de 14,1 para 14,6 MB da 3ª à 6ª. Nada acumula.
- **Sala:** 11º recebe "A sala está cheia"; código errado avisa; travar 9 e 16 s não rouba o comando.
- **Leitura para Safari e Android:** nada incompatível encontrado. Maior shader usa 198 de pelo menos 256 espaços e 7 texturas de 16. Os números do shader são do commit anterior (8cc9c60). Isso é leitura, não teste em aparelho.

## Testes que reprovam sem culpa do jogo

- `hud.mjs`: abre duas páginas ao mesmo tempo e elas brigam pelo toque. Sozinho, arrastar e descartar funcionam.
- `menus-medidas.mjs 568x320`: mede enquanto a tela de carga ainda some (menos de 0,3 s).
- `bots-fps` e `bots-niveis`: sorteio e amostra pequena. Com amostra grande, o nível mais alto vence de 68% a 83%.

## O que não deu para verificar

- Fps, calor e bateria em celular. Aqui o desenho é por software.
- Safari de verdade (iPhone) e chips Mali e Adreno.
- Som com a chave de silencioso do iPhone ligada: o código não trata isso, então pode ficar mudo.
- Mirar com o giroscópio.
- Internet móvel real. Sem servidor de retransmissão (TURN), quem não conseguir ligação direta joga pelo correio, com menos quadros.
- `som-mistura.mjs` não terminou em 200 s: sem resultado.
- O conserto do juiz depois do commit: medi a árvore de trabalho, que ainda podia mudar.
