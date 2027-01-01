/* Telas fora do jogo: liga os eventos da partida e da rede a pilha de telas. Dono: mz-menus.
   As telas ficam em src/telas/ (nav = pilha e janelas, pecas = botoes, fluxo = comecar e sair, inicio, jogar, sala, ajustes, pausa, fim) e em src/arsenal.js.
   main.js usa: inicio() mostra a tela inicial · solo() comeca a ultima partida escolhida · entra(codigo) procura uma sala · parado() a simulacao deve parar? */
import { E, J, pega, guarda } from './base.js';
import { Partida } from './partida.js';
import { Rede } from './rede.js';
import { ativa } from './entrada.js';
import { tiraAtor } from './atores.js';
import { mostraHud, editorAberto, fechaEditor } from './hud.js';
import { Nav, ligaVoltar, pergunta } from './telas/nav.js';
import { cfg, comeca, escolheu, equipa, arma1, arma2, Volta, zeraNum } from './telas/fluxo.js';
import './telas/inicio.js';
import './telas/jogar.js';
import { entra as entraSala, abreSala, sairSala } from './telas/sala.js';
import './telas/ajustes.js';
import './telas/pausa.js';
import { sairFim } from './telas/fim.js';
import './arsenal.js';
/* o que ficou salvo pode ser de uma versao antiga: arma que nao existe mais vira a padrao */
J.op.arma1 = arma1(); J.op.arma2 = arma2();
let luzBase = 0; const brilho = () => { if (J.render && luzBase) J.render.toneMappingExposure = luzBase * (J.op.brilho || 1); }; E.on('opcoes', brilho);
export function inicio() { if (!luzBase && J.render) { luzBase = J.render.toneMappingExposure; brilho(); } J.fase = 'menu'; mostraHud(false); Nav.raiz('inicio');
  try { if (sessionStorage.getItem('mz-perdi')) { sessionStorage.removeItem('mz-perdi'); pergunta('O jogo reabriu', 'O celular ficou sem memória de vídeo e fechou a imagem. A partida contra máquinas foi perdida. Se acontecer de novo, a qualidade baixa sozinha.', [['Entendi', null]]); } } catch {} }
export const solo = () => comeca(escolheu ? cfg : { ...cfg, modo: 'equipes' }), entra = entraSala, fecha = () => Nav.fecha();
export const pausa = () => { if (J.fase === 'jogo' && Partida.fase !== 'fim' && !Nav.aberto && !editorAberto()) Nav.raiz('pausa'); };
/* so a partida sozinha para. Provar os botoes pelo editor, vindo do inicio, e um treino de verdade: anda */
export const parado = () => J.fase === 'jogo' && !J.online && Nav.aberto && !Nav.oculto && Partida.fase !== 'fim';
let tFim = 0;
E.on('partida', d => {
  if (d.fase === 'fim' && !pega('visto', false)) guarda('visto', true); // ja jogou uma inteira: nao e mais a primeira vez
  if (d.fase === 'contagem') { clearTimeout(tFim); J.fase = 'jogo'; zeraNum(); if (editorAberto()) Nav.esconde(); else Nav.fecha(); mostraHud(true); }
  else if (d.fase === 'fim') { Nav.fecha(); ativa(false); clearTimeout(tFim); tFim = setTimeout(() => { if (Partida.fase === 'fim' && J.fase === 'jogo') Nav.raiz('fim'); }, 2200); }
  else if (d.fase === 'parada') {
    clearTimeout(tFim); mostraHud(false); J.fase = 'menu'; if (J.online && Rede.papel === 'convidado') for (const id of [...J.atores.keys()]) tiraAtor(id); if (editorAberto()) return Nav.mostra();
    const p = Volta.pilha; Volta.pilha = null; if (J.online && Rede.sala) abreSala(); else if (Partida.modo === 'treino' && p?.length) Nav.raiz(...p); else Nav.raiz('inicio');
  } else if (J.fase === 'menu') Partida.fase = 'parada'; // foto atrasada de uma partida que o dono ja encerrou
});
E.on('pausa', () => { if (J.fase !== 'jogo' || editorAberto()) return; if (!Nav.aberto) pausa(); else if (Nav.id === 'pausa' && performance.now() - Nav.tAbriu > 250) Nav.fecha(); });
/* saiu do aplicativo no meio: a partida sozinha espera; a online continua para os outros */
document.addEventListener('visibilitychange', () => { if (document.hidden && !J.online) pausa(); });
/* botao voltar do Android e tecla Esc: fecha a camada de cima. Devolve false so quando nao ha mais nada para fechar */
export function voltar() {
  if (editorAberto()) { fechaEditor(); return true; } if (Nav.dlg.length) { Nav.dlg[Nav.dlg.length - 1].fecha(); return true; } const C = J.mod?.Compra; if (C?.aberta) { C.fecha(); return true; }
  if (!Nav.aberto) { if (J.fase !== 'jogo') return false; pausa(); return true; } const id = Nav.id; if (id === 'sala') sairSala(); else if (id === 'fim') sairFim(); else if (id === 'pausa') Nav.fecha(); else if (id === 'inicio') return false; else { const v = document.querySelector('#menu .vol'); v ? v.dispatchEvent(new MouseEvent('click', { detail: 0 })) : Nav.volta(); } return true;
}
ligaVoltar(voltar);
(J.mod ??= {}).Menu = { Nav, voltar, equipa, cfg }; // para os testes
