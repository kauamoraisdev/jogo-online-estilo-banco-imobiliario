# Aparências: testes B e C do documento

Medido em 01/01/2027 com `node testes/aparencias.mjs` (perfil Alto), em navegador de computador sem placa de vídeo. Serve para comparar "com" e "sem"; **não diz quantos quadros por segundo um celular faz**.

## Teste B: 10 soldados com arma comum x 10 com aparência

O documento pede dez aparências distintas. Só existem **quatro** (Cais-9 e Serra-4 em Maré de Vidro, facas Prisma e Pódio), então os nove soldados à vista repetem essas quatro.

| | Sem aparência | Com aparência | Diferença |
|---|---:|---:|---:|
| Chamadas de desenho | 112 | 112 | 0% |
| Triângulos | 419.592 | 424.680 | +1,2% |
| Programas da placa de vídeo | 45 | 45 | 0 |
| Texturas | 59 | 59 | 0 |
| Malhas | 112 | 112 | 0 |
| JavaScript por quadro (mediana) | 0,2 ms | 0,2 ms | 0% |

Tempo de placa de vídeo em celular: **não medido**.

## Teste C: 50 trocas com a arma na mão, com o aplicativo indo para o fundo no meio

| | Antes | Depois |
|---|---:|---:|
| Memória do JavaScript | 86,4 MB | 86,4 MB |
| Malhas | 113 | 113 |
| Texturas | 58 | 58 |
| Programas | 45 | 45 |
| Objetos na cena | 144 | 144 |
| Ouvintes de eventos | 205 | 205 |

Nenhum botão ficou preso e nenhum som contínuo duplicou. As 5 partidas seguidas do Teste C foram cobertas só em parte: 4 rodadas seguidas em `testes/desempenho-jogo.mjs`.

**Defeito achado por este teste e corrigido:** trocar de aparência várias vezes apagava uma textura que outra arma ainda ia usar, e cada troca deixava memória presa na placa de vídeo. Agora cada modelo conta quantos usam (`solta` em `src/skins.js`), e a fila que adianta texturas ignora as que já saíram (`src/desempenho.js`).

## Na sala

Cada um vê a aparência da arma do outro, inclusive trocada no meio da partida. Nome de aparência inventado é ignorado. Aparência não muda dano, cadência nem mira.
