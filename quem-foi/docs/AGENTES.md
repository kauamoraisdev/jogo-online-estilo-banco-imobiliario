# Como cada agente trabalha
- Pasta do jogo: `/home/user/jogo-online-estilo-banco-imobiliario/quem-foi`. Leia `docs/CONTRATO.md` inteiro antes. Mexa só nos seus arquivos. Precisa mudar o contrato ou o arquivo de outro? Mande mensagem ao diretor (`main`) e siga com o resto.
- Não faça commit, push nem publicação. O repositório é público: nada de senha, e-mail, nome de gente real ou foto.
- Só material livre: feito por nós, CC0, MIT ou CC BY com crédito em `docs/CREDITOS.md` (uma linha por item). Nada de nome, arte ou personagem de outro jogo.
- Máquina de 4 núcleos dividida por todos. Blender (`python3` com `import bpy`, versão 5.3) sempre pela fila: `/home/user/jogo-online-estilo-banco-imobiliario/mare-zero/ferramentas/vez.sh blender python3 ...` (um por vez; divida em trabalhos de até 8 minutos para os outros terem vez). Navegador: `vez.sh nav node ...` (três ao mesmo tempo). Comando de primeiro plano tem limite de 2 minutos: o que demora vai para segundo plano.
- Servidor de teste: `node testes/srv.mjs PORTA` (abre também o correio na porta seguinte). Portas: planta 8410, pessoas 8420, animacao 8430, som 8440, supervisor 8450 a 8470, diretor 8400. Encerre só o que você abriu, pelo número do processo.
- Arquivos de trabalho (prévias, .blend, WAV) ficam em `/tmp/claude-0/s/402155607738/scratchpad/quemfoi/<seu nome>/`, fora do repositório.
- Olhe o resultado com os próprios olhos (ferramenta Read em PNG) antes de dizer que está bom. Refaça o que ficou feio.
- Mande mensagem curta ao diretor (`main`) em português simples quando terminar uma peça que os outros usam. No fim, entregue: o que ficou pronto, o que foi testado e como, o que ficou fraco. Nunca diga que testou o que não testou.
