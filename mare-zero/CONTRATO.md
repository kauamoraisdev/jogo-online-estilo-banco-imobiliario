# MARÉ ZERO: contrato comum (diretor = agente principal)

FPS tático em primeira pessoa para celular, original e fictício. **Terminal Bruma**, porto de manutenção no litoral brasileiro, **amanhecer depois da chuva**: concreto úmido, aço galvanizado, sinalização em português, luz baixa entre guindastes, reflexos discretos. Paleta: azul-petróleo, grafite, branco e amarelo de segurança. Prioridade do dono: **realismo com controle preciso no celular; luz e sombra têm a mesma prioridade que animação.** Só funciona na **horizontal** (já feito em tela.js). Roda em iPhone (Safari 15+) e Android (Chrome) pelo mesmo link, instalável, sem loja.
Base técnica: three.js r180 + WebGL2 + módulos ES (não há Unity aqui; o documento manda reaproveitar a base que funciona). Onde a especificação fala de URP/C#/Jogo/Assets, vale o equivalente nesta pasta.
Especificação completa: `/home/user/_material/marezero_kit/MareZeroV2/UltraPrompt_MareZero_V2.txt`. Leia **só as seções indicadas na sua tarefa** (`grep -n "^3A\|^3B" ...`). Catálogo: `Producao/Catalogo.json`; revisão visual: `Producao/RevisaoVisual.json`.
Honestidade: nunca afirme teste, aparelho, medição ou serviço que não aconteceu. Classifique: planejado, implementado sem teste, simulado, testado localmente, validado em aparelho.
Proibido: marcas reais, nomes/coleções/sons/personagens de outros jogos. Texto de tela em português natural.

## Regras
1. **Cada arquivo tem um só dono** (tabela). Não edite arquivo dos outros: mande `SendMessage` para o dono (se ele não estiver ativo, para "main") dizendo o que precisa (arquivo, linha, troca exata). Correção de 1 linha que está quebrando você: pode pedir ao dono e seguir com um contorno no seu arquivo.
2. A pasta é compartilhada e os outros montam o jogo com o que você salva: **só salve `src/*.js` que compila** e que roda mesmo se os seus arquivos de `dados/` ainda não existirem (tenha um substituto simples).
3. Monte na sua saída própria e use a sua porta: `node ferramentas/monta.mjs $SCR/jogo.js` e `(setsid node testes/srv.mjs PORTA $SCR/jogo.js >/dev/null 2>&1 &)`; nos testes `PORTA=PORTA node testes/...`. Pare só o servidor que você ligou. **Não** faça `git commit`, `push` nem monte em `setor/jogo.js`: quem integra é o agente principal.
4. Máquina: 4 núcleos, sem placa de vídeo, dividida entre todos. **Todo** teste com navegador vai com `ferramentas/vez.sh nav ...` e todo Blender/Cycles com `ferramentas/vez.sh blender ...` (fila). Navegador aqui desenha por software: o fps daqui não é o do celular; para desempenho conte chamadas de desenho, triângulos, MB de textura e ms de JavaScript. Testes de ~1 minuto; o que passar de 2 minutos roda em segundo plano. Blender: `python3 script.py` com `import bpy` (5.3.1), Cycles CPU, com denoise.
5. Material bruto fica em `/home/user/_material` (fora do repositório). Só entra em `setor/dados/` o arquivo final leve. Licença: só CC0, MIT, CC BY e parecidas; **anote cada coisa usada** em `creditos/<seu-nome>.md` (nome, autor, link, licença). Dá para clonar mais do GitHub com `git clone --depth 1 --filter=blob:none --no-checkout` + `git checkout HEAD -- caminho` (`-c gc.auto=0`). Listas prontas: `/home/user/_material/*.lst`.
6. Peso total do jogo: até ~45 MB. Cotas: mapa 16, soldados 7, armas básicas 7, skins baixadas só quando equipadas (≤ 1,5 cada), efeitos 2,5, céu 2, sons 6. Tudo abre em iPhone (memória do Safari é curta: textura sempre KTX2, no máximo 2048; quase tudo 1024 ou menos).
7. Meta de quadro no perfil Alto (iPhone 12 / Android médio bom, 60 fps): até ~160 chamadas de desenho e ~350 mil triângulos visíveis, sombra em tempo real só do que se mexe + perto. Nada de alocar objetos por quadro sem necessidade (coletor de lixo trava o jogo).
8. **Olhe as imagens que você produz** (Read no PNG) e compare com foto/jogo de verdade. Não entregue "ok"; refaça até ficar realmente bom. Relate com honestidade o que não ficou.
9. Imagem de teste: `SAIDA=$SCR/ PORTA=.. ferramentas/vez.sh nav node testes/abre.mjs`. `?solo` entra direto na partida, `?q=economico|equilibrado|alto|competitivo|maximo`, `?blocos` = mapa de blocos. `window.MZ` dá acesso a tudo (J, E, Partida, Mundo...).
10. Mensagem final: curta, em português: o que fez, arquivos, números (MB, triângulos), o que falta.

## Donos (rodadas, no máximo 3 agentes ao mesmo tempo)
| Agente | Porta | Arquivos |
|---|---|---|
| mz-mapa | 8210 | `blender/mapa*.py`, `dados/mapa/*`, `src/mapa.js` |
| mz-controles | 8220 | `src/entrada.js`, `src/jogador.js`, `src/camera.js`, `src/giro.js`, `testes/controles*.mjs` |
| mz-combate | 8230 | `src/combate.js`, `src/atores.js`, `src/config.js`, `testes/combate*.mjs`, `testes/recarga.mjs` |
| mz-hud | 8240 | `src/hud.js`, `src/hud-editor.js`, `src/hud-perfis.js`, `hud.css` |
| mz-menus | 8250 | `src/menu.js`, `src/telas/*`, `src/arsenal.js`, `src/catalogo.js`, `ui.css`, `index.html` |
| mz-bots | 8260 | `src/bots.js`, `src/mundo.js` (navegação), `src/treino.js`, `src/eco.js` |
| mz-arte-armas | 8270 | `src/arma1p.js`, `blender/armas*.py`, `dados/armas/*`, `src/skins.js` |
| mz-arte-corpo | 8280 | `src/corpo.js`, `src/queda.js`, `blender/soldados*.py`, `dados/soldados/*` |
| mz-arte-luz | 8290 | `src/render.js`, `src/pos.js`, `src/luz.js`, `dados/ceu/*`, `blender/ceu*.py` |
| mz-efeitos | 8300 | `src/efeitos.js`, `src/marcas.js`, `dados/efeitos/*` |
| mz-som | 8310 | `src/som.js`, `src/ambiente.js`, `src/musica.js`, `dados/som/*` |
| mz-desempenho | 8320 | `src/desempenho.js`, `sw.js`, `app.webmanifest`, `icone.png`, `Relatorios/*` |
| mz-qa | 8330 | `testes/qa*.mjs`, `Relatorios/qa*.md` (só lê o resto) |
| diretor | 8200 | `src/main.js`, `src/base.js`, `src/tela.js`, `src/carrega.js`, `src/util.js`, `src/partida.js`, `src/rede.js`, `src/mqtt.js`, `ferramentas/*`, `testes/ajuda.mjs`, `CONTRATO.md`, `PROGRESSO.md`, `jogo.js` |

## Como o jogo funciona
`main.js` por quadro: entrada → jogador → bots → combate (granadas) → partida → rede → câmera → `Corpo.passo` → `Arma1p.passo` → `Efeitos.passo` → `Som.passo` → `Ambiente.passo` → `passoHud` → `Render.passo` → `Render.desenha`. **Relógio fixo**: `simula()` anda `PASSO`=1/120 s por vez (jogador e arma); bots e granadas a cada 2 passos; o desenho usa `a.vis` (posição interpolada), nunca `a.pos`. Olhar é por quadro (`olhar(dt)`). Regra de jogo NUNCA depende de fps, animação, som ou skin. Tempo do jogo: `J.t` (para na pausa). Sorteio de regra: `sorteio(a)`; `Math.random` só em efeito visual. Cada módulo visual/sonoro exporta um objeto com `async inicia()` e `passo(dt)`.
Coordenadas: metros, Y para cima, frente do ator = -Z girado por `yaw`. `a.pos` = pés.

**Ator** (`atores.js`): `id nome time(-1|0|1) tipo('eu'|'bot'|'remoto') pos vel yaw pitch recP recY(coice) agachado ag(0..1 suave) chao mirando ads(0..1) corre vida vivo arma kit mun{arma:{pente,reserva}} estado('pronta'|'sacando'|'recarregando') t0 t1(início/fim do estado) seca rajada tTiro tDano tMorte tNasce granadas`. `J.eu` = eu. Mira real = `yaw+recY`, `pitch+recP`.
**Armas** (`config.js` ARMAS): carabina, ak, smg, escopeta (cartucho por cartucho), sniper (luneta), pistola, faca, granada. A duração das animações tem que bater com `recarga/recargaSeca/saca/miraT/cad`.
**Eventos** (`E.on(nome, d => {})`):
`tiro {a,arma,de,dirs,hits:[{p,n,mat,alvo,parte,dist,dir,saida}]}` (n null = foi para o céu; mat: concreto metal madeira terra vidro areia agua tijolo tecido carne) · `facada {a,alvo,hit}` · `granada {g}` · `quica {g,forca,mat}` · `explosao {p,por,n,mat}` · `acertei {alvo,parte,dano,matou,p}` (eu acertei) · `dano {a,por,dano,arma,parte,dir}` · `morte {a,por,arma,parte,dir,ass}` · `renasce {a}` · `recarga {a,arma,id,dur,conf,fases,seca,umPorUm}` · `recarga-conf {a,arma,id}` (munição entrou) · `cartucho {a,arma,id,dur,conf}` · `recarga-fim {a,arma,id,seca,corta,valeu}` · `inspeciona {a,arma,id,dur}` · `inspeciona-fim {a,id,corta}` · `troca {a,arma,ja}` · `seco {a}` (clique sem bala) · `vazio {a}` (última bala) · `passo {a,pe,mat,forca}` · `pulo {a}` · `pouso {a,forca,mat}` · `ator` / `ator-sai {a}` · `partida {fase:'contagem'|'jogando'|'fim'|'parada'}` · `conta n` · `placar` · `clique` (botão de menu) · `tela` · `opcoes` · `nivel Q` (qualidade mudou) · `som` (áudio liberado) · `pausa` · `sala` · `rede`.
**Mundo**: `raio(o,d,max)→{p,n,dist,mat}|null`, `visivel(a,b)`, `solEm(p)→0|1`, `piso(p)`, `sol` (direção até o sol), `cel` (pisos andáveis), `caixa`, `dados` (mapa.json).
**Corpo.boca(a,v)** e **Arma1p.boca(v)** = ponta do cano no mundo. Contrato igual para **Arma1p.janela(v)** e **Corpo.janela(a,v)** = janela de ejeção (anim-maos e anim-soldados criam).
**Luz.em(p, alvo)** (realismo-luz cria): luz ambiente naquele ponto, para soldados e arma na mão; `Luz.aplica(material)` liga o material a isso.
**carrega.js**: `gltf(url)`, `textura(url,{srgb,repete})`. Compressão: `node ferramentas/comprime.mjs` (leia o cabeçalho).
Áreas de acerto = `partes(a)` em atores.js (cápsulas fixas por estado). O desenho do soldado tem que coincidir com elas.
**mapa.json**: `{spawns:[[[x,y,z,yaw]...],[...]], sol:[x,y,z], menu:[x,y,z,yaw,pitch], reverb:[{min:[x,y,z],max:[x,y,z],tipo:'galpao'|'corredor'|'sala'|'rua'}], sons:[{p:[x,y,z],tipo:'zumbido'|'goteira'|'vento'|...}]}`. `colisao.glb`: malhas simples com nome começando pelo material.

## Modos de partida (partida.js, intervencao.js: diretor)
`Partida.comeca({modo, nivel, total, meta?, min?}, humanos)` · `Partida.reinicia()` · `Partida.encerra()`. Modos: `treino` (sem fim e sem relógio, `total` = 1 + bots), `equipes`, `todos`, `intervencao` (5v5). Duelo contra bot = `equipes` com `total: 2, meta: 10`.
`Partida.fase`: `parada | contagem | compra | jogando | intervalo | fim`. Só em `jogando` há dano. Em `compra` ninguém anda nem atira, mas olha, troca e inspeciona. Em `intervalo` anda e olha.
**Intervenção** = `Partida.int` (null nos outros modos): `rodada`, `atq` (time que ataca), `lado(a)` 0 ataque / 1 defesa, `fase` (`compra | acao | transmissao | intervalo | fim`), `resta(J.t)` segundos, `placar[time]`, `obj {k:'A'|'B', t0, t1}` transmissão ativa, `acao {id, tipo:'ativa'|'interrompe', obj, t0, t1}` barra de progresso (progresso = (J.t-t0)/(t1-t0)), `opcao(a)` o que o botão interagir faria agora (ou null: esconda o botão), `dec {time, lado, motivo}` + `MOTIVOS[motivo]` texto, `par` (par extra 1 a 3), `historico`, `vence` (time ou -1 = empate técnico).
**Compra**: `Partida.compra(item)` e `Partida.compra(item, true)` (devolver) retornam null ou o texto do motivo. `Partida.int.pode(J.eu, item)` diz se o botão fica ativo. Itens: chaves de `ARMAS` com `custo` e `ECON.itens` (colete, capacete, frag, fumaca, luz). Carteira em `J.eu.grana`, `J.eu.compras`, `J.eu.kit` (posição 0 pode ser null), `J.eu.colete`, `J.eu.capacete`, `J.eu.granadas {frag,fumaca,luz}`. No convidado a resposta chega pela rede: atualize no evento `compra`, nunca antes.
**Interagir**: segurar põe `C.interage`/`a.quer = true` (bots: `a.quer`). `Partida.ocupado(a)`: ativando ou interrompendo, sem andar nem atirar.
Eventos: `rodada {fase, n, time?, lado?, motivo?, trocou?, extra?, vence?}` · `objetivo {id, tipo, obj, passo: 'comeca'|'para'|'ativou'}` · `compra {a, i?, v?, devolveu?}`.
O dinheiro dos outros nunca chega ao celular do convidado: não tente mostrar o do adversário.
Testes: `testes/rodada.mjs` (regras no Node, 1 s) e `testes/intervencao.mjs` (no jogo e em sala).

## Combate (atores.js, combate.js, config.js: mz-combate)
Eventos novos: `ferrolho {a,arma,id,bomba,ini,abre,ejeta,fecha,fim}` (segundos a partir do evento; a cápsula sai em `ejeta`) · `ferrolho-fim {a,arma,id,corta}` · `granada-pino {a,id,tipo,pino,solta,volta,pavio}` · `granada-solta {a,id,tipo,dur}` · `granada-fim {a,id,tipo,corta}` · `fumaca {f,por}` · `fumaca-fim {f}` · `estouro {p,por,n,mat}` (clarão no mundo) · `clarao {a,forca,dur,p}` (quem foi cegado). `explosao` é só da explosiva.
Ator: `estado` também pode ser `'granada'`; campos `ferrolho {id,t0,tIni,tFecha,t1}`, `gran {id,tipo,tPino,tSolta,tFim,fora}`, `granadas {frag,fumaca,luz}`, `colete` 0–100, `capacete`, `silencio`, `calor`, `solto`, `aereo`.
combate.js: `enxerga(a,b)` (parede e fumaça; use sempre este, nunca só `Mundo.visivel`), `bloqueia(a,b)`, `cegueira(a)` 0–1, `limpaCombate()`, `fumacas[] {id,p,r,t0,t1,por,bolas:[{x,y,z,r}]}` com `cresce(f)` e `densidade(f)`: o desenho segue EXATAMENTE essas bolas, em todos os perfis.
atores.js: `protege`, `danoFinal`, `temGranada(a,tipo)`, `pedeGranada`, `munDe`, `capsulas`. Correndo, a cabeça avança 13 cm: a animação acompanha.
config.js: `GRANADAS`, `MATERIAL`, `FILA`; por arma `ciclo`, `colete`, `fura`, `corpo`, `coice` (tranco só visual).
Colisão do mapa: sólidos fechados, porque a grossura conta quando a bala atravessa.

## Treino e Eco do Duelo (mz-bots)
Contratos completos no topo de `src/treino.js` e `src/eco.js`. Treino: `Treino.lista`, `Treino.exercicio(id, {nivel, lugar, arma})` (abre o treino se preciso), `reinicia()`, `arma(k)`, `resumo()`, `marca(id,nivel)`, `frase(id,valor)`; para redesenhar basta ouvir `treino {tipo:'placar'}`. Eco: `Eco.ultimo`, `Eco.lista`, `Eco.livre`, `Eco.desenha(canvas, eco, t?)`, `Eco.toca(canvas, eco, o)` → `{para()}`, `Eco.podeRepetir(eco)`, `Eco.repete(eco)`; mostre `eco.dica` pronta. Marca de bala: pule os acertos com `h.placa` (a placa se mexe).

## HUD (mz-hud)
`src/hud.js` (mostraHud, tabela, aviso, anuncia, passoHud), `src/hud-compra.js`, `src/hud-icones.js` (desenhos próprios `ico(nome)`; `toca(el, f)`: use em todo botão que abre ou fecha janela, para o toque não vazar), `src/hud-editor.js`: `abreEditor(voltar)` funciona no menu e na pausa, esconde o #menu e chama `voltar()` ao fechar; `fechaEditor()` para o botão voltar do Android. Mudou `J.op.*`: `salvaOp()`.

## Efeitos (src/efeitos.js, src/marcas.js: diretor)
Só visual: nada muda regra. `Efeitos.nasce(p, ficha)` cria uma partícula, `Efeitos.impacto(h, força)` faz pó, caco e marca, `Efeitos.n` = quantas na tela, `Efeitos.limpa()`. `Marcas.poe(p, n, tipo, tamanho)`. Tudo em 3 chamadas de desenho (partículas, marcas, estojos) e **uma** luz de ponto fixa (nunca crie nem apague luz durante o jogo: recompila tudo).
Fumaça de granada: desenho e regra usam a mesma conta (`espessura(a, b)` em combate.js, em metros; `bloqueia` = 1,4 m ou mais). Mesma quantidade de camadas em todos os perfis. `testes/efeitos.mjs` mede o contraste que sobra atrás dela (limite 6%).
Texturas: `python3 ferramentas/efeitos_tex.py PASTA` e depois `ferramentas/comprime.mjs` (comandos no fim do arquivo).

## Tela inicial (src/telas/capa.js, camMenu em src/camera.js)
Soldado de `Corpo.vitrine` no Pátio de verdade, com a luz da sonda e a arma escolhida; some nas outras telas. `CAPA` (camera.js) diz onde e com que enquadramento. Menu desenha a 30 quadros por segundo, menos no arsenal (`J.palco`) e quando `J.medindo`.

## Publicar
`node ferramentas/monta.mjs` monta `jogo.js` e escreve a lista em `sw.js`. Se só `dados/` mudou, rode `node ferramentas/lista-sw.mjs`. Conferir: `node ferramentas/lista-sw.mjs --confere`.

## Rede: quem decide o quê
- O dono da sala decide vida, placar, dinheiro e rodada. O convidado só obedece ao dono (`Rede.trata` recusa o resto). Com a ligação direta aberta, o correio público só serve para entrar e sair.
- Tudo que chega de outro celular passa por `src/juiz.js` antes de valer: `tiroVale` (vivo, time, arma do kit, dano, cadência, distância, parede), `anda` (velocidade), `granadaBoa`, `estadoBom`, `tiroBom`. Há folga para a demora da internet: na dúvida, vale. As recusas ficam contadas em `Rede.recusas`.
- Mensagem nova para o dono = conferir no juiz primeiro. Mudou dano, cadência, `cab` ou `fura` em `config.js`? O juiz lê de lá, não precisa mexer.
- Troca de dono: só quando o dono some (6 s ou mais sem falar). Celular que volta de outro app ganha prazo antes de concluir que os outros sumiram (`tGap`).
- Dinheiro dos outros é segredo: cada um recebe só o seu (`bo`). O cofre (`cf`) com o de todos vai só para os 2 primeiros da fila de substitutos, fora dos atores, e é aberto em `assume()`. Quem cai fica em `Rede.saidos` e recupera time, abates e dinheiro ao voltar (pelo id da aba ou pelo nome).
- Limite conhecido: o dono da sala pode trapacear, porque não há servidor. Serve para jogar entre amigos, não para ranqueada.
- Teste de tiro em sala: use `ataca(donoPg, pg, id)` de `testes/ajuda.mjs`. Chamar `Rede.acerto` de longe, sem ver o alvo, é recusado.
