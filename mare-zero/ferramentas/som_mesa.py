"""Mesa de mistura: o volume de cada som a volume 1 e colado no ouvido, em dB RMS (maior janela de 100 ms, 0 dB = fundo de escala). Um lugar so para mexer no equilibrio.
Referencia: tiro do Serra-4 no patio, corpo + cauda = -14. Silenciada 14 abaixo. Recarga 16 abaixo do tiro da mesma arma. Meu passo correndo -34 (19 abaixo): base do passo x .22 em som-acoes.js. Passo do inimigo correndo a 10 m passa do meu."""
import fnmatch
TIRO = {'cais9': -15, 'lume12': -13, 'giro': -15.5, 'serra4': -13.6, 'vetor6': -12.7, 'farol8': -13.2, 'arco': -10.3, 'vigia': -11.3, 'mastro': -12, 'duna': -10.6}
def _tabela():
    M = {}
    for k, t in TIRO.items(): M[k + '-corpo'] = t - 1.5; M[k + '-longe'] = t - 2; M[k + '-mec'] = -28
    for k in ('orla5', 'riacho'): M[k + '-corpo'] = -33.5; M[k + '-longe'] = -33; M[k + '-mec'] = -32.3
    for k in (*TIRO, 'orla5', 'riacho'):
        t = TIRO.get(k, -15.5)  # silenciada: a recarga e a de uma arma do mesmo tamanho, nao 16 abaixo do proprio tiro (sumiria)
        for n, d in (('sai', 23.5), ('fora', 23.3), ('boca', 23.5), ('entra', 17.6), ('tapa', 20), ('puxa', 21), ('bate', 16.6)): M[f'{k}-{n}'] = t - d - (k == 'giro')
    M |= {'arco-levanta': -32, 'arco-atras': -30, 'arco-frente': -31, 'arco-abaixa': -30.5, 'duna-cartucho': -28.5, 'duna-tras': -27.5, 'duna-frente': -26.5, 'mastro-tampa': -29, 'mastro-fita': -33}
    # cauda forte de proposito: e ela que da o tamanho do lugar (o dono ouviu e gostou assim)
    for c, v in (('pist', (-18.5, -17.5, -16, -16, -15.5)), ('fuz', (-15.5, -15, -14.5, -14.5, -14)), ('pes', (-13, -12.5, -12, -12, -11.5))):
        for l, d in zip(('patio', 'oficina', 'galeria', 'sala', 'conteiner'), v): M[f'cauda-{c}-{l}'] = d
    M |= {'passo-concreto': -22, 'passo-metal': -20.5, 'passo-madeira': -21.5, 'passo-terra': -24, 'passo-agua': -21, 'passo-vidro': -20.5, 'roupa': -43, 'equip': -43, 'pulo': -32, 'pouso': -25, 'agacha': -42, 'levanta': -42}
    M |= {'seco': -30, 'saca': -37, 'guarda': -39, 'mira': -43, 'manuseia': -40, 'estojo-concreto': -39, 'estojo-metal': -37, 'estojo-madeira': -39, 'estojo-terra': -44, 'estojo-agua': -40, 'estojo-plastico': -37, 'faca-ar': -32, 'faca-parede': -26, 'faca-carne': -25, 'faca-saca': -38}
    M |= {'dano': -20, 'colete': -21, 'atingido': -25, 'gemido': -27, 'morte': -26, 'queda-corpo': -23, 'arma-cai': -28, 'bala-perto': -25, 'zuni': -28, 'impacto-concreto': -26, 'impacto-metal': -25, 'impacto-madeira': -26, 'impacto-terra': -28, 'impacto-vidro': -25, 'impacto-agua': -27, 'impacto-tecido': -31}
    M |= {'gran-pega': -39, 'gran-pino': -31, 'gran-alavanca': -31, 'gran-joga': -33, 'quica-concreto': -24, 'quica-metal': -22, 'quica-madeira': -25, 'quica-terra': -28, 'quica-agua': -27, 'explosao': -9.5, 'explosao-longe': -13, 'detritos': -30, 'fumaca-abre': -25, 'fumaca-laco': -31, 'clarao': -11, 'zumbido': -37}
    M |= {'bipe': -24, 'bipe-fim': -22, 'tx-tecla': -29, 'tx-liga': -24, 'tx-corta': -23, 'tx-fim': -21, 'rodada-comeca': -27, 'rodada-compra': -31, 'rodada-ganha': -27, 'rodada-perde': -27, 'conta': -31, 'compra': -31, 'devolve': -33, 'negado': -31, 'acerto': -34, 'cabeca': -31, 'abate': -28, 'coracao': -30, 'radio': -34}
    M |= {'ui-toque': -34, 'ui-volta': -35, 'ui-confirma': -31, 'ui-erro': -31, 'ui-ajuste': -42, 'tema': -24, 'vitoria': -23, 'derrota': -24}
    M |= {'amb-mar': -42, 'amb-vento': -45, 'amb-oficina': -43, 'amb-galeria': -44, 'p-gerador': -37, 'p-lampada': -45, 'p-ventilador': -40, 'goteira': -38, 'range': -41, 'cabo': -41, 'gaivota': -44, 'navio': -44}
    return M
MESA = _tabela()
