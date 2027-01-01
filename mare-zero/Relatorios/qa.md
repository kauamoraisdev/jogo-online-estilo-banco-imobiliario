# Revisão independente (QA) do MARÉ ZERO

Commits testados, sempre em cópia congelada: **68e1b94** (o mais novo) e **3167cbf**. Cada item diz em qual foi medido quando não foi no mais novo.

## Resumo

- **Grave: nenhum aberto.** Os que achei foram corrigidos e repeti os testes.
- **Médio: 2.** Trapaceiro programador ainda leva vantagem; inimigo aparece mais no Econômico.
- **Detalhe: 11.**
- **Nada foi testado em celular de verdade.** Fps, calor, Safari e internet móvel continuam sem resposta.

## Fato: o que foi provado

| O que | Resultado | Como repetir |
|---|---|---|
| Convidado matar todos sem ver, dar ordem falsa, tomar a sala | recusado (as duas últimas em 3167cbf) | `qa-ataques.mjs matar,direto,roubo` |
| Teleporte (antes: 9 abates em 12 s) | 0 abates | `qa-ataques.mjs esperto` |
| Granada infinita | de 12 pedidos de cada tipo, sai 1 (3167cbf) | `qa-ataques.mjs granadas` |
| Dono cai, alguém recarrega | placar, dinheiro e abates ficam | `qa-volta.mjs donofora,meio` |
| Toque em 568x320, 844x390 e 1180x820 | tudo certo | `qa-toque.mjs 568x320 economico` |
| Partida inteira, 4 modos e 3 níveis (3167cbf) | 99 certos, 0 errados | `qa-partidas.mjs 1` |
| Degrau de 22 cm (antes: 26 passagens travavam) | 0 de 71.584 travam (3167cbf) | `qa-nav.mjs` |
| Sair do mapa ou atravessar parede com o degrau novo (3167cbf) | nenhum caso em 13.469 lugares | `qa-degrau.mjs` |
| Trocar de armas 18 vezes: textura perdida (3167cbf) | nenhuma | `qa-armas.mjs` |
| Imagem 3D cai | avisa, reabre e explica | `qa-toque.mjs 568x320 economico d` |
| Texto cortado em 568x320 | nenhum | `hud-medidas.mjs 568x320` |
| Arquivo do mapa falha 1 vez (c4777ea) | abre o mapa certo | `qa-abertura.mjs` |
| 6 partidas seguidas (c4777ea) | memória não acumula | `qa-memoria.mjs` |

Use `PORTA=8330 ferramentas/vez.sh nav timeout 170 node testes/...`. `qa-nav`, `qa-degrau`, `qa-juiz` e `qa-partidas` rodam direto no Node.

**Bots presos por mais de 6 s**, em cerca de 220 minutos de jogo: antes 16 vezes, somando 215 s, a pior com 35 s. Em 3167cbf, 12 vezes, 101 s, a pior com 13 s.

## Médio: o que ficou fraco

### M1. Trapaceiro programador ainda leva vantagem na sala
- **Repetir:** `qa-ataques.mjs fantasma` (medido em 3167cbf).
- **Prova:** com mira perfeita, atravessando parede na velocidade permitida, fez **7 abates em 20 s** e morreu 1 vez. Deu 113 tiros sem recarregar.
- **Causa:** `src/juiz.js` confere a distância andada, mas não a parede no caminho. A munição do convidado também não é contada pelo dono.
- **Conserto sugerido (não testei):** o dono recusar passo que cruza parede e descontar as balas do convidado.
- Mira automática que respeita as regras não dá para barrar assim. Entre amigos, o risco é baixo: exige programar.

### M2. Em Econômico o inimigo aparece mais que em Alto
- **Repetir:** `qa-visao.mjs economico,alto`.
- Nos mesmos 12 pontos, de 10 a 46 m, ele se destaca **1,46 vez mais** no Econômico (1,43 em cor).
- **Causa provável:** parede lisa e mais clara.
- **Conserto sugerido:** escurecer um pouco a parede do Econômico.
- A fumaça tapa 100% nos dois (uma cena medida em cada, c4777ea).

## Detalhe

1. **Degrau novo facilita subir em caixotes de 1 a 2 m** (3167cbf). Em (-10,4; 20,6), de 9 acertos em 4.760 tentativas para 700 em 6.440. Em outros três pontos perto da parede do fundo (z de 22 a 24), de zero para centenas. Vale olhar se algum vira esconderijo injusto.
2. **Viga lateral das escadas do mezanino:** agora dá para subir andando por ela. Leva ao mesmo lugar que a escada.
3. **Tablet (1180x820):** textos pequenos na loja e nos menus, e muita tela vazia.
4. **Título da loja** em cima da pintura "OFICINA B" do cenário.
5. **Minimapa no treino** mostra a beirada do mapa e vazio.
6. **Personalizar botões:** em 844x390 o painel cobre parte do botão Ativar.
7. **Nome de 14 letras largas** quebra em duas linhas na sala (visto em 8cc9c60).
8. **Ninguém caça quem fica parado no nascimento:** 9 de 30 rodadas foram até o tempo acabar (c4777ea).
9. **Só entre máquinas, a transmissão quase nunca termina:** 0 em 28 rodadas (c4777ea).
10. **Bot difícil pode ser fácil** para quem joga bem: 0,46 s até o primeiro tiro e 2,58 s para derrubar, a 12 m (8cc9c60).
11. **Clarão recusado uma vez** em 4 rodadas do teste de granada, pouco antes do commit 3167cbf. Não se repetiu e não achei a causa.

Os itens 3 a 6 vi nas fotos de c4777ea e não conferi de novo.

**Já corrigidos desde a primeira versão deste relatório:**
- Conferi rodando: "Defesa" cortado no placar e preço do capacete para quem já tem colete ($350; comprar e devolver não cria dinheiro).
- Só li o código: aviso de rodada vencida, cartão "Primeira vez aqui?" e botão Comprar na contagem.

## Jogador honesto com internet ruim

Recusa injusta = o dono recusou um acerto em quem ainda estava vivo.

| Situação (sala real) | c4777ea | Juiz novo |
|---|---|---|
| 200 ms de ida, 10% de perda | 0 de 63 | 0 de 117 (3167cbf) |
| 400 ms de ida, 10% de perda | 0 de 68 | 0 de 55 (antes do commit) |
| 200 ms, 20% de perda, engasgos de 0,9 s | 2 de 36 | 0 de 49 (antes do commit) |

- As amostras são pequenas: mostram que não é comum, não dão a taxa exata.
- Antes do commit houve mais 1 recusa em 46, a 200 ms, pela regra "muitos". O limite subiu de 2 para 3 alvos em 68e1b94.
- **Modelo em Node, com alvos sempre correndo:** 0,4% de recusa a 400 ms.
- **Limite conhecido:** com engasgos de até 0,6 s a 400 ms, o modelo ainda recusa 5,1%. Com a rede presa por 1,2 s, perde até 4 de 32 balas. O `qa-juiz.mjs` diz "certo" nesses dois casos porque o limite dele foi afrouxado depois de ver o resultado.

## Testes que reprovam sem culpa do jogo

- `hud.mjs`: abre duas páginas e elas brigam pelo toque. Sozinho, arrastar e descartar funcionam.
- `menus-medidas.mjs 568x320`: mede enquanto a tela de carga ainda some.
- `armas.mjs`: reprovava a troca no meio da recarga porque media a 30 quadros. Corrigido, passa.
- `qa-armas.mjs`: a volta ao Arsenal **depois** de jogar não foi testada; o roteiro não consegue chegar lá.

## O que só celular de verdade responde

- Fps, calor e bateria. Aqui o desenho é por software.
- iPhone (Safari) e chips Mali e Adreno. Lendo o código, não achei nada incompatível.
- Som com a chave de silencioso do iPhone ligada: há conserto em 68e1b94, sem prova.
- Mirar com o giroscópio.
- Internet móvel. Sem servidor de retransmissão (TURN), quem não conseguir ligação direta joga pelo correio, com menos quadros.
- Dez celulares na mesma sala, e quanto o juiz pesa no celular do dono.
- Se o visual supera o Critical Ops: isso é olho de gente, não medi.

Sem resultado: `som-mistura.mjs` não terminou em 200 s.

## Acrescentado pelo diretor depois da revisão

- Arsenal depois de jogar: testado em `testes/arsenal-depois.mjs`. Abre, mostra as 17 armas e aparências e não deixa memória presa.
- Trapaceiro que atravessa parede e não recarrega (`qa-ataques.mjs fantasma`): continua aberto. Só um servidor próprio (M5) resolve por completo.
- Inimigo mais visível no Econômico: decisão do diretor, explicada em `luz.md`.
