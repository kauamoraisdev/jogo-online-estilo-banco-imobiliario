# Créditos — soldados e animação de corpo

## Corpos, roupas, rostos e movimentos capturados
- **Microsoft Rocketbox Avatar Library** — Microsoft Corporation (criada por Rocketbox Studios GmbH) — **MIT** — https://github.com/microsoft/Microsoft-Rocketbox
  - Licença conferida em `LICENSE.md` do pacote; o texto completo está no fim deste arquivo.
  - Modelos usados como matéria-prima (malha, desenho base e relevo):
    - Guarda — `m1` Âncora: Police_Male_02 · `m2` Baliza: Military_Male_04 · `m3` Quilha: Military_Female_02
    - Ressaca — `b1` Fagulha: Military_Male_03 com a cabeça de Delivery_Male_01 · `b2` Restinga: Military_Male_01 com a cabeça de Military_Male_06 · `b3` Duneira: Military_Female_01 com a cabeça e o boné de Security_Female_01
  - Animações lidas (só números por fase da passada, em `dados/soldados/anim.json`): `m_idle_breathe_01`, `m_crouch_idle`, `m_walk_neutral`, `m_run_neutral_01`, `m_run_fast_01`.
  - O que mudou: esqueleto reduzido de 80 para 37 ossos, malhas juntadas e simplificadas em 3 níveis, folha de textura única por soldado, oclusão assada, todas as roupas retingidas. **Bandeiras, brasões, patentes, nomes e letreiros que havia nas texturas originais foram apagados** pela retintura.

## Feito aqui
- Lenço, mochila e rolo dos soldados da Ressaca (`blender/soldados_pecas.py`), camuflagens, faixas, sujeira e trama (contas em `blender/soldados.py` e `blender/soldados_tex.py`).
- Toda a animação por camadas (`src/corpo.js`) e a física da queda (`src/queda.js`).

Os seis operadores são personagens fictícios. Nenhum modelo, textura ou nome veio de outro jogo.

## Texto da licença do Microsoft Rocketbox

> MIT License
>
> Copyright (c) 2020 Microsoft
>
> Permission is hereby granted, free of charge, to any person obtaining a copy
> of this software and associated documentation files (the "Software"), to deal
> in the Software without restriction, including without limitation the rights
> to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
> copies of the Software, and to permit persons to whom the Software is
> furnished to do so, subject to the following conditions:
>
> The above copyright notice and this permission notice shall be included in all
> copies or substantial portions of the Software.
>
> THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
> IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
> FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
> AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
> LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
> OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
> SOFTWARE.
