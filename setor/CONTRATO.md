# Último Setor: contrato entre os agentes

Jogo de tiro em primeira pessoa para celular (iPhone Safari e Android Chrome, pelo mesmo link, instalável, sem loja e sem conta). O dono pediu: **"ultra realista, foco em realidade máxima, melhor que Critical Ops", "sempre focar no máximo em realismo"**, sem erros, bonito, limpo, **só na horizontal**, textos que cabem em todo celular, tudo com som e animação. Todo texto de tela em português do Brasil, simples e direto. Nada de marcas ou nomes de outros jogos, nem marcas reais de armas.

## Regras
1. **Cada arquivo tem um só dono** (tabela). Não edite arquivo dos outros: mande `SendMessage` para o dono dizendo o que precisa (arquivo, linha, troca exata). Correção de 1 linha que está quebrando você: pode pedir ao dono e seguir com um contorno no seu arquivo.
2. A pasta é compartilhada e os outros montam o jogo com o que você salva: **só salve `src/*.js` que compila** e que roda mesmo se os seus arquivos de `dados/` ainda não existirem (tenha um substituto simples).
3. Monte na sua saída própria e use a sua porta: `node ferramentas/monta.mjs $SCR/jogo.js` e `(setsid node testes/srv.mjs PORTA $SCR/jogo.js >/dev/null 2>&1 &)`; nos testes `PORTA=PORTA node testes/...`. Pare só o servidor que você ligou. **Não** faça `git commit`, `push` nem monte em `setor/jogo.js`: quem integra é o agente principal.
4. Máquina: 4 núcleos, sem placa de vídeo, dividida entre todos. **Todo** teste com navegador vai com `ferramentas/vez.sh nav ...` e todo Blender/Cycles com `ferramentas/vez.sh blender ...` (fila). Navegador aqui desenha por software: o fps daqui não é o do celular; para desempenho conte chamadas de desenho, triângulos, MB de textura e ms de JavaScript. Testes de ~1 minuto; o que passar de 2 minutos roda em segundo plano. Blender: `python3 script.py` com `import bpy` (5.3.1), Cycles CPU, com denoise.
5. Material bruto fica em `/home/user/_material` (fora do repositório). Só entra em `setor/dados/` o arquivo final leve. Licença: só CC0, MIT, CC BY e parecidas; **anote cada coisa usada** em `creditos/<seu-nome>.md` (nome, autor, link, licença). Dá para clonar mais do GitHub com `git clone --depth 1 --filter=blob:none --no-checkout` + `git checkout HEAD -- caminho` (`-c gc.auto=0`). Listas prontas: `/home/user/_material/*.lst`.
6. Peso total do jogo: até ~45 MB. Cotas: mapa 16, soldados 7, armas 7, efeitos 2,5, céu 2, sons 6. Tudo abre em iPhone (memória do Safari é curta: textura sempre KTX2, no máximo 2048; quase tudo 1024 ou menos).
7. Meta de quadro na `alta` (iPhone 12 / Android médio bom, 60 fps): até ~160 chamadas de desenho e ~350 mil triângulos visíveis, sombra em tempo real só do que se mexe + perto. Nada de alocar objetos por quadro sem necessidade (coletor de lixo trava o jogo).
8. **Olhe as imagens que você produz** (Read no PNG) e compare com foto/jogo de verdade. Não entregue "ok"; refaça até ficar realmente bom. Relate com honestidade o que não ficou.
9. Imagem de teste: `SAIDA=$SCR/ PORTA=.. ferramentas/vez.sh nav node testes/abre.mjs`. `?solo` entra direto na partida, `?q=baixa|media|alta|ultra`, `?blocos` = mapa de blocos. `window.US` dá acesso a tudo (J, E, Partida, Mundo...).
10. Mensagem final: curta, em português: o que fez, arquivos, números (MB, triângulos), o que falta.

## Donos
| Agente | Porta | Arquivos |
|---|---|---|
| realismo-mapa | 8210 | `blender/mapa*.py`, `dados/mapa/*`, `src/mapa.js` (novo: materiais do mapa, chamado por mundo.js) |
| realismo-luz | 8220 | `src/render.js`, `src/pos.js`, `src/luz.js`, `dados/ceu/*`, `blender/ceu*.py` |
| som-armas | 8230 | `src/som.js`, `dados/som/armas/*` |
| som-ambiente | 8240 | `src/ambiente.js`, `src/musica.js`, `dados/som/amb/*` |
| anim-maos | 8250 | `src/arma1p.js`, `src/camera.js`, `blender/armas*.py`, `dados/armas/*` |
| anim-soldados | 8260 | `src/corpo.js`, `src/queda.js`, `blender/soldados*.py`, `dados/soldados/*` |
| anim-efeitos | 8270 | `src/efeitos.js`, `src/marcas.js`, `dados/efeitos/*`, `src/hud.js`, `src/menu.js`, `ui.css`, `index.html` |
| otimiza-celular | 8280 | `src/desempenho.js`, `src/main.js`, `src/carrega.js`, `src/mundo.js`, `src/tela.js`, `ferramentas/*`, `sw.js`, `app.webmanifest`, `icone.png` |
| caca-erros | 8290 | `src/rede.js`, `src/mqtt.js`, `src/partida.js`, `src/combate.js`, `src/atores.js`, `src/bots.js`, `src/entrada.js`, `src/jogador.js`, `src/config.js`, `src/base.js`, `src/util.js`, `testes/*` |
| supervisor | 8300 | nenhum: revê tudo e devolve aos donos |

## Como o jogo funciona
`main.js` por quadro: entrada → jogador → bots → combate (granadas) → partida → rede → câmera → `Corpo.passo` → `Arma1p.passo` → `Efeitos.passo` → `Som.passo` → `Ambiente.passo` → `passoHud` → `Render.passo` → `Render.desenha`. Tempo do jogo: `J.t` (para na pausa). Cada módulo visual/sonoro exporta um objeto com `async inicia()` e `passo(dt)`.
Coordenadas: metros, Y para cima, frente do ator = -Z girado por `yaw`. `a.pos` = pés.

**Ator** (`atores.js`): `id nome time(-1|0|1) tipo('eu'|'bot'|'remoto') pos vel yaw pitch recP recY(coice) agachado ag(0..1 suave) chao mirando ads(0..1) corre vida vivo arma kit mun{arma:{pente,reserva}} estado('pronta'|'sacando'|'recarregando') t0 t1(início/fim do estado) seca rajada tTiro tDano tMorte tNasce granadas`. `J.eu` = eu. Mira real = `yaw+recY`, `pitch+recP`.
**Armas** (`config.js` ARMAS): carabina, ak, smg, escopeta (cartucho por cartucho), sniper (luneta), pistola, faca, granada. A duração das animações tem que bater com `recarga/recargaSeca/saca/miraT/cad`.
**Eventos** (`E.on(nome, d => {})`):
`tiro {a,arma,de,dirs,hits:[{p,n,mat,alvo,parte,dist,dir,saida}]}` (n null = foi para o céu; mat: concreto metal madeira terra vidro areia agua tijolo tecido carne) · `facada {a,alvo,hit}` · `granada {g}` · `quica {g,forca,mat}` · `explosao {p,por,n,mat}` · `acertei {alvo,parte,dano,matou,p}` (eu acertei) · `dano {a,por,dano,arma,parte,dir}` · `morte {a,por,arma,parte,dir,ass}` · `renasce {a}` · `recarga {a,arma,dur,seca,umPorUm}` · `cartucho {a,arma,dur}` · `recarga-fim {a,arma,seca,corta}` · `troca {a,arma,ja}` · `seco {a}` (clique sem bala) · `vazio {a}` (última bala) · `passo {a,pe,mat,forca}` · `pulo {a}` · `pouso {a,forca,mat}` · `ator` / `ator-sai {a}` · `partida {fase:'contagem'|'jogando'|'fim'|'parada'}` · `conta n` · `placar` · `clique` (botão de menu) · `tela` · `opcoes` · `nivel Q` (qualidade mudou) · `som` (áudio liberado) · `pausa` · `sala` · `rede`.
**Mundo**: `raio(o,d,max)→{p,n,dist,mat}|null`, `visivel(a,b)`, `solEm(p)→0|1`, `piso(p)`, `sol` (direção até o sol), `cel` (pisos andáveis), `caixa`, `dados` (mapa.json).
**Corpo.boca(a,v)** e **Arma1p.boca(v)** = ponta do cano no mundo. Contrato igual para **Arma1p.janela(v)** e **Corpo.janela(a,v)** = janela de ejeção (anim-maos e anim-soldados criam).
**Luz.em(p, alvo)** (realismo-luz cria): luz ambiente naquele ponto, para soldados e arma na mão; `Luz.aplica(material)` liga o material a isso.
**carrega.js**: `gltf(url)`, `textura(url,{srgb,repete})`. Compressão: `node ferramentas/comprime.mjs` (leia o cabeçalho).
Áreas de acerto = `partes(a)` em atores.js (cápsulas fixas por estado). O desenho do soldado tem que coincidir com elas.
**mapa.json**: `{spawns:[[[x,y,z,yaw]...],[...]], sol:[x,y,z], menu:[x,y,z,yaw,pitch], reverb:[{min:[x,y,z],max:[x,y,z],tipo:'galpao'|'corredor'|'sala'|'rua'}], sons:[{p:[x,y,z],tipo:'zumbido'|'goteira'|'vento'|...}]}`. `colisao.glb`: malhas simples com nome começando pelo material.
