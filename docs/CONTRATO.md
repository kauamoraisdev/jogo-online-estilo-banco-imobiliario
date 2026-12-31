# Jogo online estilo Banco Imobiliario (tudo em portugues do Brasil, nome proprio: "Quebrou, pagou")
Site estatico, sem build, scripts classicos (sem import), celular em pe primeiro (390x780), tambem iPhone/Safari 16+. 2 a 8 jogadores, cada um no seu celular.
Um celular (o anfitriao) roda `Motor.age` e transmite `{n, S, ev}`; todos animam `ev` na ordem e depois desenham `S`.
Arquivos em /home/user/banco/v2/. Cada pessoa mexe SO no proprio arquivo:
- motor.js  -> window.Motor (tambem module.exports se houver module): regras puras, sem DOM, sem timer, S sempre JSON.
- som.js    -> window.Som
- anim.js + anim.css -> window.Anim
- index.html, rede.js, tela.js -> integracao (ja tem dono)

## Motor
Motor.CASAS[40] = {i, id, n(nome), uf, t, g(grupo 0-7), p(preco), al:[terreno,1,2,3,4 casas,hotel], casa(custo de construir), hip(hipoteca)}
t: 'lugar' | 'aero' | 'comp' | 'sorte' | 'prenda' | 'imposto' | 'saida' | 'prisao' | 'ferias' | 'vaprisao'
Ordem fixa dos id (0..39): saida veropeso prenda amazonas imposto aviao lencois sorte jeri jangada castigo pelourinho itaipu lacerda noronha aviao congresso prenda catedral pantanal ferias cataratas sorte botanico gramado aviao pampulha ponte porto masp policia arcos maracana prenda copacabana aviao sorte pao taxa cristo
Nomes: Ver-o-Peso PA, Teatro Amazonas AM, Lencois Maranhenses MA, Jericoacoara CE, Porto de Galinhas PE, Pelourinho BA, Elevador Lacerda BA, Fernando de Noronha PE, Congresso Nacional DF, Catedral de Brasilia DF, Pantanal MT, Cataratas do Iguacu PR, Jardim Botanico de Curitiba PR, Gramado RS, Igreja da Pampulha MG, Ponte Estaiada SP, MASP SP, Arcos da Lapa RJ, Maracana RJ, Copacabana RJ, Pao de Acucar RJ, Cristo Redentor RJ. Aeroportos (5,15,25,35): Salvador BA, Brasilia DF, Guarulhos SP, Galeao RJ. Companhias: Usina de Itaipu PR, Porto de Santos SP. imposto = Imposto de Renda, taxa = IPVA. (usar os acentos certos)
Motor.novo(jogadores, opcoes, agora) -> S. jogadores = [{id, nome, b(0-7 boneco), bot}]; opcoes = {dinheiro, minutos(0 = ate sobrar um), prendas:true|false}
Motor.age(S, j, acao, agora) -> {S, ev} (nao altera o S recebido) ou {erro:'frase curta'} se nao pode.
Motor.pode(S, j) -> lista das acoes possiveis de j agora (para desenhar botoes). Motor.bot(S, agora) -> {j, acao} da proxima jogada de uma maquina, ou null se depende de gente.
S = {n, js:[{id,nome,b,bot,din,pos,preso(0 = solto, 1..3 = tentativa),passe(cartas de sair da prisao),fora}], dono[40](indice ou null), casas[40](0-4, 5 = hotel), hip[40], vez, duplas, dados, fase, carta, juiz, divida:{v,para}, oferta, fimEm, vencedor, ranking}
fase: 'rolar' | 'comprar' | 'carta' (mostra a carta, falta OK) | 'prenda' (juiz decide) | 'dever' | 'fim'
acoes: {t:'rolar'} {t:'comprar'} {t:'passar'} {t:'ok'} {t:'julgar',ok:bool} {t:'fianca'} {t:'passe'} {t:'pagar'} {t:'falir'} {t:'construir',c} {t:'venderCasa',c} {t:'hipotecar',c} {t:'resgatar',c} {t:'propor',para,dou:[c],quero:[c],din} (din > 0: eu pago; < 0: recebo) {t:'aceitar'} {t:'recusar'} {t:'cancelar'} {t:'bot',j,liga} (anfitriao troca jogador ausente por maquina)
construir/vender/hipotecar/resgatar/propor podem ser feitos por qualquer jogador vivo a qualquer hora, nao so na vez. A vez passa sozinha quando nao ha mais nada a decidir. Dados iguais jogam de novo.
eventos ev (j e para = indice; para/de null = banco):
{t:'vez',j} {t:'dados',j,a,b} {t:'anda',j,de,para,volta:bool,pulo:bool} {t:'grana',de,para,v,m(motivo)} {t:'compra',j,c} {t:'grupo',j,g} (fechou a cor) {t:'constroi',j,c,n} {t:'demole',j,c,n} {t:'hipoteca',j,c} {t:'resgata',j,c} {t:'carta',j,k:'sorte'|'prenda',txt} {t:'julga',j,ok} {t:'preso',j} {t:'solto',j} {t:'oferta',de,para} {t:'troca',de,para} {t:'recusa',de,para} {t:'falencia',j,para} {t:'vitoria',j} {t:'aviso',txt}

## Som (WebAudio puro, sem arquivos)
Som.libera() (chamar em toque; retoma o AudioContext, inclusive depois de o iPhone voltar do bloqueio), Som.toca(nome, forca=1), Som.mudo (get/set, guarda em localStorage 'qp-mudo'), Som.musica(liga) (fundo leve em loop, baixo volume, original).
nomes: dado, passo, moeda, paga, compra, grupo, constroi, hotel, demole, hipoteca, sorte, prenda, cumpriu, falhou, prisao, solto, oferta, troca, recusa, falencia, vitoria, suavez, saida, clique, erro

## Anim (DOM/CSS/canvas, sem biblioteca)
Todas recebem um objeto e devolvem Promise que resolve ao terminar; nunca travam (se a aba estiver escondida ou faltar elemento, resolvem na hora). `Anim.rapido` (bool) encurta tudo. Respeitam prefers-reduced-motion (versao curta, sem movimento). Camada propria fixa sobre a pagina com pointer-events:none.
Anim.dados({a,b,el}) dados 3D em CSS rolando e parando no valor certo, ~1,1 s
Anim.compra({img,nome,uf,cor,preco,quem,corJogador,boneco}) escritura do lugar entra girando, carimbo "VENDIDO", confete, ~2 s
Anim.constroi({img,nome,n,quem,corJogador,imgCasa,imgHotel}) casinhas caindo e quicando na frente do monumento; n=5 vira hotel com mais festa, ~1,6 s
Anim.demole({img,nome,n})  Anim.hipoteca({img,nome,volta})
Anim.grana({de,para,v}) de/para = Element ou null (banco = centro da tela): notas e moedas voando em arco, com o valor, ~0,9 s
Anim.carta({k,txt,img}) carta vira e mostra o texto, ~1,2 s, some sozinha se {some:true}
Anim.faixa({txt,cor,boneco}) faixa grande e rapida (sua vez, fechou a cor, preso, solto), ~1,1 s
Anim.falencia({nome,boneco})  Anim.vitoria({nome,boneco}) fogos, ~4 s   Anim.confete({forca})
Visual: brinquedo 3D brilhante; tinta escura #1d1833, amarelo #ffd23c, mar #0f8f86, branco; fontes "Lilita One" e "Nunito" (ja carregadas pela pagina, sempre com reserva). Sem emoji.
