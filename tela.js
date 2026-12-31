/* Telas e partida: o anfitriao roda o Motor e transmite; todos animam os eventos e desenham o estado. */
(() => {
  const M = Motor, C = M.CASAS, app = document.getElementById('app'), fol = document.getElementById('folha'), rec = document.getElementById('recado');
  const BON = ['Pirata', 'Astronauta', 'Rei', 'Ninja', 'Cozinheiro', 'Vaqueira', 'Mago', 'Robô'], CORJ = ['#e02f2a', '#ff8a1f', '#8a3fe0', '#3a3f55', '#1ea55b', '#ff5fb0', '#2f6bff', '#10c9c0'];
  const CORG = ['#8a4b2a', '#63c7f2', '#e0479e', '#ff8a1f', '#e62e2e', '#ffd21f', '#1ea55b', '#2348c9'], R = v => 'R$\u00a0' + Number(v).toLocaleString('pt-BR'), img = n => `img/${n}.webp`, bon = (b, a = 0) => img('b' + b + a);
  const dorme = t => new Promise(r => setTimeout(r, t)), copia = o => JSON.parse(JSON.stringify(o)), LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ', um = n => Math.floor(Math.random() * n);
  const h = (tag, p = {}, ...f) => { const [t, ...c] = tag.split('.'), e = document.createElement(t); if (c.length) e.className = c.join(' '); for (const k in p) { const v = p[k]; if (v == null || v === false) continue; if (k === 'on') e.onclick = ev => { Som.libera(); Som.toca('clique', .5); v(ev); }; else if (k === 'css') e.style.cssText = v; else if (k in e && k !== 'list') e[k] = v; else e.setAttribute(k, v); } e.append(...f.flat().filter(x => x != null && x !== false)); return e; };
  const IC = { dado: '<rect x="3.5" y="3.5" width="17" height="17" rx="4.5"/><circle cx="8.5" cy="8.5" r="1.3"/><circle cx="15.5" cy="15.5" r="1.3"/><circle cx="12" cy="12" r="1.3"/>', casa: '<path d="M4 11.5 12 4.5l8 7M6.5 10v9.5h11V10M10.5 19.500v-5h3v5"/>', troca: '<path d="M4 8.500h14M14.500 4.500l4 4-4 4M20 15.500H6M9.500 11.500l-4 4 4 4"/>', menu: '<path d="M5 7h14M5 12h14M5 17h14"/>', lupa: '<circle cx="10.500" cy="10.500" r="6"/><path d="m15 15 5 5"/>', ok: '<path d="m5 12.500 4.500 4.500L19 7.500"/>', nao: '<path d="m6.500 6.500 11 11M17.500 6.500l-11 11"/>', gente: '<circle cx="9" cy="8.500" r="3.500"/><path d="M3 19.500c.5-4 3-5.500 6-5.500s5.500 1.500 6 5.500M16 5.500a3.500 3.500 0 0 1 0 6M18 14.500c1.700.8 2.700 2.400 3 5"/>' };
  const ic = n => { const s = document.createElement('span'); s.className = 'ic'; s.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${IC[n]}</svg>`; return s; };
  const cara = (b, c = '') => h('span.cara' + c, { css: `--c:${CORJ[b]};background-image:url(${bon(b)})` });
  const guarda = (k, v) => { try { v === undefined ? localStorage.removeItem('qp-' + k) : localStorage.setItem('qp-' + k, JSON.stringify(v)); } catch {} }, pega = k => { try { return JSON.parse(localStorage.getItem('qp-' + k)); } catch { return null; } };
  const recado = t => { rec.textContent = t; rec.classList.add('on'); clearTimeout(recado.t); recado.t = setTimeout(() => rec.classList.remove('on'), 2600); };

  const eu = pega('eu') || { id: Math.random().toString(36).slice(2, 12), nome: '' }; guarda('eu', eu);
  let sala = null, dono = false, X = null, V = null, fila = Promise.resolve(), naFila = 0, seq = Date.now(), pend = null, TAB = null, zoom = true, ultimo = 0, conectado = false, vistos = {}, dentro = false;
  /* X = {e, n, lobby|S, hist:[[n,ev]...], ok:{id:[seq,erro]}} */
  const meu = S => S ? S.js.findIndex(p => p.id === eu.id) : -1, N = i => V.js[i]?.nome || '?', cor = i => CORJ[V.js[i]?.b ?? 0];
  const nomeLimpo = s => String(s ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 12);

  /* ================= rede ================= */
  const publica = () => { X.t = Date.now(); guarda('sala', { cod: sala, dono, X }); if (sala !== 'SOLO') Rede.estado(X); };
  const muda = (ev = []) => { X.n++; if (ev.length) X.hist = [...(X.hist || []), [X.n, ev]].slice(-4); publica(); aplica(X); };
  const recebeDono = (o, t) => { if (!sala || !X) return; if (t.endsWith('/a')) return recebeAcao(o); if (!Number.isInteger(o.e) || (!o.S && !o.lobby)) return; if (o.e > X.e || (o.e === X.e && String(o.adm) > String(X.adm))) { dono = false; ultimo = Date.now(); pend = null; guarda('sala', { cod: sala }); aplica(o); liga(); recado('Outra pessoa assumiu a partida'); } };
  const recebeAcao = m => {                    // so no anfitriao
    if (!dono || typeof m.id !== 'string' || !Number.isInteger(m.q)) return; vistos[m.id] = Date.now();
    if (m.t === 'oi') return; if ((X.ok[m.id]?.[0] ?? -1) >= m.q) return Rede.estado(X);
    const r = trata(m.id, m.a || {}); X.ok[m.id] = [m.q, r.erro || 0]; if (r.erro && m.id === eu.id) { recado(r.erro); Som.toca('erro'); } if (r.S) X.S = r.S; muda(r.ev);
  };
  const trata = (id, a) => {
    if (X.lobby) {
      const L = X.lobby, j = L.js.find(p => p.id === id), livre = b => Number.isInteger(b) && b >= 0 && b < 8 && !L.js.some(p => p.b === b && p.id !== id), adm = id === X.adm;
      if (a.t === 'entrar') { if (j) { j.nome = nomeLimpo(a.nome) || j.nome; return {}; } if (L.js.length > 7) return { erro: 'A sala está cheia' }; const b = [...Array(8).keys()].filter(livre); L.js.push({ id, nome: nomeLimpo(a.nome) || 'Jogador', b: livre(a.b) ? a.b : b[um(b.length)], bot: false }); return {}; }
      if (a.t === 'boneco' && j) { if (!livre(a.b)) return { erro: 'Esse já tem dono' }; j.b = a.b; return {}; }
      if (a.t === 'sair' && j) { L.js = L.js.filter(p => p !== j); return {}; }
      if (!adm) return { erro: 'Só quem criou a sala pode' };
      if (a.t === 'maquina' && L.js.length < 8) { const b = [...Array(8).keys()].filter(livre), k = b[um(b.length)]; L.js.push({ id: 'm' + Math.random().toString(36).slice(2, 8), nome: BON[k], b: k, bot: true }); return {}; }
      if (a.t === 'tira') { L.js = L.js.filter(p => p.id !== a.id || p.id === X.adm); return {}; }
      if (a.t === 'op') { Object.assign(L.op, a.op); return {}; }
      if (a.t === 'comecar') { if (L.js.length < 2) return { erro: 'Precisa de pelo menos 2' }; const js = copia(L.js); for (let i = js.length - 1; i; i--) { const k = um(i + 1); [js[i], js[k]] = [js[k], js[i]]; } X.S = M.novo(js, L.op, Date.now()); delete X.lobby; return { S: X.S, ev: [{ t: 'vez', j: X.S.vez }] }; }
      return {};
    }
    if (a.t === 'lobby' && id === X.adm) { X.lobby = { js: X.S.js.map(({ id, nome, b, bot }) => ({ id, nome, b, bot })), op: X.op || { dinheiro: 1500, minutos: 0, prendas: true } }; delete X.S; X.hist = []; return {}; }
    const j = X.S.js.findIndex(p => p.id === id); if (a.t === 'entrar') return j < 0 ? { erro: 'A partida já começou' } : {};
    if (j < 0) return { erro: 'Você não está nesta partida' }; if (a.t === 'bot' && id !== X.adm) return { erro: 'Só quem criou a sala pode' };
    let r; try { r = M.age(X.S, j, a, Date.now()); } catch (e) { console.error(e); r = { erro: 'Não deu certo' }; } return r;
  };
  const faz = a => { const m = { id: eu.id, q: ++seq, a }; if (dono) return recebeAcao(m); pend = { m, t: Date.now() }; Rede.acao(m); if (V) painel(); };
  const recebeEstado = o => {
    if (dono || !sala) return; if (!Number.isInteger(o.n) || !Number.isInteger(o.e) || (!o.S && !o.lobby)) return; ultimo = Date.now();
    const k = o.ok?.[eu.id]; if (pend && k && k[0] >= pend.m.q) { if (k[1]) { recado(k[1]); Som.toca('erro'); } pend = null; if (V && !naFila) painel(); }
    if (X && (o.e < X.e || (o.e === X.e && (String(o.adm) < String(X.adm) || (o.adm === X.adm && o.n <= X.n))))) return; aplica(o);
  };
  const liga = () => { if (sala === 'SOLO') { conectado = true; Rede.sai(); return; }
    Rede.entra(sala, dono ? 'dono' : 'jogador', dono ? recebeDono : recebeEstado, (l, novo) => { conectado = l; if (l) { if (dono) publica(); else faz({ t: 'entrar', nome: eu.nome, b: eu.b }); } rede(); });
  };
  setInterval(() => {
    if (!sala) return; if (dono) { if (Date.now() - X.t > 6000) publica(); } else { if (pend && Date.now() - pend.t > 1800) { pend.t = Date.now(); Rede.acao(pend.m); } else if (Date.now() % 9000 < 1000) Rede.acao({ id: eu.id, q: 0, t: 'oi' }); }
    rede();
  }, 1000);
  const rede = () => {
    const e = document.getElementById('rede'), parado = !dono && ultimo && Date.now() - ultimo > 20000; if (!e) return; e.hidden = conectado && !parado; e.replaceChildren(conectado ? 'Quem criou a sala saiu. ' : 'Reconectando...');
    if (conectado && parado && X) e.append(h('button.leve', { on: () => { dono = true; X = copia(X); X.e++; X.adm = eu.id; X.ok = X.ok || {}; X.hist = []; pend = null; liga(); muda(); recado('Agora este celular comanda a partida'); } }, 'Assumir a partida'));
  };
  let trava; const acordado = async () => { try { if (!document.hidden && sala && (!trava || trava.released)) trava = await navigator.wakeLock?.request('screen'); } catch {} };
  document.addEventListener('visibilitychange', () => { acordado(); if (!document.hidden) Som.libera(); });

  const sozinho = () => { cria('SOLO'); for (let i = 0; i < 3; i++) faz({ t: 'maquina' }); };
  const cria = cod => { sala = cod || Array.from({ length: 4 }, () => LETRAS[um(24)]).join(''); dono = true; X = { e: Math.floor(Date.now() / 1000), n: 0, adm: eu.id, ok: {}, hist: [], lobby: { js: [{ id: eu.id, nome: eu.nome, b: um(8), bot: false }], op: { dinheiro: 1500, minutos: 0, prendas: true } } }; V = null; liga(); muda(); acordado(); };
  const junta = c => { dentro = false; sala = c; dono = false; X = V = null; ultimo = 0; pend = null; guarda('sala', { cod: c }); app.replaceChildren(h('div.pag', {}, h('div', {}, h('h1', {}, 'Entrando...'), h('div.cx', {}, h('p', {}, `Procurando a sala ${c}. Se demorar, confira o código e a internet.`), h('button', { on: sai }, 'Voltar'))))); liga(); acordado(); };
  const sai = () => { if (dono && X?.lobby) Rede.apaga(); if (sala && !dono && X?.lobby) Rede.acao({ id: eu.id, q: ++seq, a: { t: 'sair' } }); const r = Rede; setTimeout(() => { if (!sala) r.sai(); }, 300); sala = null; X = V = null; dono = false; guarda('sala'); fecha(); Som.musica(false); location.hash = ''; inicio(); };

  /* ================= inicio e sala ================= */
  const REGRAS = ['Jogue os dados e ande. Passou pela Saída, ganha R$ 200. Dados iguais jogam de novo, mas três vezes seguidas dá prisão.', 'Lugar sem dono: compre. Lugar com dono: pague o aluguel.', 'Fechou todos os lugares da mesma cor? O aluguel dobra e você pode construir casas e hotel.', 'Aeroportos valem mais quanto mais você tem. Companhias cobram pelos dados.', 'Sorte: tudo pode acontecer. Prenda: cumpra o desafio e ganhe dinheiro, outra pessoa julga.', 'Preso? Pague a fiança, use um passe ou tire dados iguais.', 'Sem dinheiro? Venda casas, hipoteque ou troque com alguém. Não deu? Faliu e saiu.', 'Troque lugares e dinheiro com qualquer pessoa, a qualquer hora.', 'Ganha quem sobrar por último.'];
  const inicio = () => {
    const nome = h('input', { id: 'nome', value: eu.nome, placeholder: 'Seu apelido', maxLength: 12, autocomplete: 'off', 'aria-label': 'Seu apelido' }), cod = h('input', { id: 'codigo', placeholder: 'Código', maxLength: 4, autocomplete: 'off', autocapitalize: 'characters', 'aria-label': 'Código da sala', css: 'text-transform:uppercase;text-align:center;letter-spacing:.15em' });
    const ok = () => { eu.nome = nomeLimpo(nome.value); if (!eu.nome) { recado('Escreva seu apelido primeiro'); nome.focus(); return false; } guarda('eu', eu); return true; }, vai = () => { const c = cod.value.trim().toUpperCase(); if (!/^[A-Z]{4}$/.test(c)) return recado('O código tem 4 letras'); if (ok()) junta(c); };
    const c = location.hash.slice(1).toUpperCase(); if (/^[A-Z]{4}$/.test(c)) cod.value = c; cod.onkeydown = e => { if (e.key === 'Enter') vai(); };
    app.replaceChildren(h('div.pag.ini', {}, h('div', {}, h('div.capa', {}, h('img.br', { src: 'tabuleiro.webp', alt: '' }), [[1, '2%', 7], [0, '22%', 0], [2, '53%', 1], [5, '74%', 0]].map(([b, l, a]) => h('img.b', { src: bon(b, a), alt: '', css: 'left:' + l }))), h('h1.logo', {}, h('span', {}, 'Quebrou,'), h('span', {}, 'pagou')),
      h('div.cx', {}, nome, !window.QP_SO_SOLO && h('div.lin', {}, cod, h('button.ok', { id: 'entrar', on: vai }, 'Entrar'))), !window.QP_SO_SOLO && h('button.ok', { id: 'criar', on: () => ok() && cria() }, ic('gente'), 'Criar uma sala'), h('button.ver', { id: 'solo', on: () => ok() && sozinho() }, ic('dado'), 'Jogar contra a máquina'), h('button', { on: regras }, 'Como se joga'), pega('sala')?.cod && h('button', { on: volta }, pega('sala').cod === 'SOLO' ? 'Continuar minha partida' : 'Voltar para a sala ' + pega('sala').cod),
      window.QP_SO_SOLO ? h('div.cx.dica', {}, 'Esta é a prévia para jogar sozinho. A sala online para 8 pessoas entra quando o jogo for para o GitHub.') : !(navigator.standalone || matchMedia('(display-mode: standalone)').matches) && h('div.cx.dica', {}, 'Para instalar no iPhone: abra no Safari, toque em Compartilhar e depois em Adicionar à Tela de Início.'))));
  };
  const volta = () => { const s = pega('sala'); if (!s) return; if (s.dono && s.X) { sala = s.cod; dono = true; X = s.X; V = null; X.hist = []; liga(); muda(); acordado(); } else junta(s.cod); };
  const regras = () => abre(h('h2', {}, 'Como se joga'), h('ul.regras', {}, REGRAS.map(t => h('li', {}, t))), h('button.ok', { on: fecha }, 'Entendi'));
  const tirar = p => { if (p.bot) return faz({ t: 'tira', id: p.id }); const v = vistos[p.id], s = v ? Math.round((Date.now() - v) / 1000) : null; abre(h('h2', {}, `Remover ${p.nome}?`), h('div.lin', {}, cara(p.b, '.gr f'), h('p', {}, s == null ? 'Ainda sem sinal deste celular.' : s > 22 ? `Este celular está sem sinal há ${s < 90 ? s + ' segundos' : Math.round(s / 60) + ' minutos'}.` : 'Este celular está conectado agora.')), h('p.dica', {}, 'A pessoa sai da sala e o boneco fica livre. Ela pode voltar com o código.'), h('div.lin', {}, h('button.mal', { id: 'tirar', on: () => { fecha(); faz({ t: 'tira', id: p.id }); } }, 'Remover'), h('button', { on: fecha }, 'Cancelar'))); };
  const lobby = () => {
    const L = X.lobby, adm = X.adm === eu.id, link = location.href.split('#')[0] + '#' + sala, op = (t, k, ls) => h('div', {}, h('p.dica', {}, t), h('div.seg', {}, ls.map(([v, n]) => h('button', { 'aria-pressed': String(L.op[k] === v), disabled: !adm, on: () => faz({ t: 'op', op: { [k]: v } }) }, n))));
    const y = app.querySelector('.pag')?.scrollTop || 0;
    app.replaceChildren(h('div.pag', {}, h('div', {}, sala !== 'SOLO' && h('div.cx', {}, h('p', { css: 'text-align:center' }, 'Código da sala'), h('div.cod.t', { id: 'cod' }, sala), h('button', { on: async () => { try { if (navigator.share) await navigator.share({ title: 'Quebrou, pagou', text: 'Entra na sala ' + sala, url: link }); else { await navigator.clipboard.writeText(link); recado('Link copiado'); } } catch {} } }, 'Chamar a turma')),
      h('div.cx', {}, h('h2', {}, 'Escolha seu boneco'), h('div.grade', {}, BON.map((n, b) => { const p = L.js.find(q => q.b === b); return h('button' + (p ? p.id === eu.id ? '.meu' : '.dele' : ''), { on: () => p ? p.id === eu.id ? 0 : adm ? tirar(p) : recado('Esse já é de ' + p.nome) : (eu.b = b, guarda('eu', eu), faz({ t: 'boneco', b })) }, p && adm && p.id !== eu.id && h('i.x', { 'aria-label': 'Remover ' + p.nome }, ic('nao')), h('img', { src: bon(b), alt: n }), h('span', {}, p ? p.nome : n), h('span', {}, p ? p.bot ? 'Máquina' : p.id === X.adm ? 'Criou' : 'Na sala' : 'Livre')); })), adm && h('button.leve', { id: 'maquina', disabled: L.js.length > 7, on: () => faz({ t: 'maquina' }) }, 'Pôr uma máquina')),
      h('div.cx', {}, op('Fim da partida', 'minutos', [[0, 'Sobrar um'], [40, '40 min'], [80, '80 min']]), op('Dinheiro inicial', 'dinheiro', [[1000, '1.000'], [1500, '1.500'], [2500, '2.500']]), op('Cartas de prenda', 'prendas', [[true, 'Com prenda'], [false, 'Sem prenda']])),
      adm ? h('button.ok', { id: 'comecar', disabled: L.js.length < 2, on: () => faz({ t: 'comecar' }) }, L.js.length < 2 ? 'Esperando mais gente' : `Começar com ${L.js.length}`) : h('p', { css: 'color:#fff;text-align:center' }, 'Esperando quem criou a sala começar'), h('button', { on: sai }, 'Sair da sala'), h('div', { id: 'rede', hidden: true, css: 'position:static;max-width:none' }))));
    app.querySelector('.pag').scrollTop = y; rede();
  };

  /* ================= tabuleiro ================= */
  let mundo, visor, pes = [], foco = 0;
  const UFS = { PA: 'Pará', AM: 'Amazonas', BA: 'Bahia', MA: 'Maranhão', CE: 'Ceará', PE: 'Pernambuco', PR: 'Paraná', DF: 'Brasília', MT: 'Mato Grosso', RS: 'Rio Grande do Sul', SP: 'São Paulo', MG: 'Minas Gerais', RJ: 'Rio de Janeiro' };
  const CID = { veropeso: 'Belém, Pará', amazonas: 'Manaus, Amazonas', pelourinho: 'Salvador, Bahia', lacerda: 'Salvador, Bahia', botanico: 'Curitiba, Paraná', pampulha: 'Belo Horizonte, Minas Gerais', cataratas: 'Foz do Iguaçu, Paraná', itaipu: 'Foz do Iguaçu, Paraná', jangada: 'Ipojuca, Pernambuco' };
  const CURTO = { 'Jardim Botânico de Curitiba': 'Jardim Botânico', 'Imposto de Renda': 'Imposto' };
  /* nome escrito na frente de cada casa, em ate duas linhas */
  const rot = (q, i) => { const c = C[i], n = (CURTO[c.n] || c.n) + (c.uf ? ', ' + c.uf : ''), ls = ['']; n.split(' ').forEach(p => { const u = ls.length - 1; if (ls[u] && (ls[u] + ' ' + p).length > 13 && u < 2) ls.push(p); else ls[u] += (ls[u] ? ' ' : '') + p; }); const l = TAB.casas[i].l * 1000, f = Math.min(l * .125, l * 1.62 / Math.max(...ls.map(x => x.length))), x = (q[0][0] + q[1][0]) * 500, a = f * 1.06 * ls.length + f * .5, y = q[0][1] * 1000 - a + f * .35; return `<g class="r"><rect x="${x - l * .49}" y="${y}" width="${l * .98}" height="${a}" rx="${f * .4}" fill="${corC(c)}"/>${ls.map((t, k) => `<text x="${x}" y="${y + f * (1.12 + k * 1.06)}" font-size="${f}" fill="${c.g === 1 || c.g === 5 ? '#1d1833' : '#fff'}">${t}</text>`).join('')}</g>`; };
  const montaJogo = () => {
    const pol = (q, c, i) => `<polygon class="${c}" data-c="${i}" points="${q.map(p => p.map(v => (v * 1000).toFixed(1)).join()).join(' ')}"/>`;
    const Q = TAB.casas.map(c => c.q.map(([x, y]) => [x, y * TAB.h]));
    mundo = h('div', { id: 'mundo' }); mundo.innerHTML = `<img class="bg" src="tabuleiro.webp" alt="Tabuleiro com pontos turísticos do Brasil" draggable="false"><svg viewBox="0 0 1000 ${1000 * TAB.h}">${Q.map((q, i) => pol(q, 'd', 'd' + i) + pol(q, 'h', 'h' + i) + rot(q, i) + pol(q, 'k', i)).join('')}</svg><div id="cs"></div><div id="pes"></div>`;
    mundo.querySelectorAll('.k').forEach(p => p.onclick = () => escritura(+p.dataset.c));
    visor = h('div', { id: 'visor' }, mundo, h('div', { id: 'onde' }), h('div', { id: 'rede', hidden: true }), h('button.red.lupa', { 'aria-label': 'Ver o tabuleiro inteiro ou aproximar', on: () => { zoom = !zoom; camera(foco); } }, ic('lupa')));
    app.replaceChildren(h('div.jogo', {}, h('div', { id: 'placar' }), visor, h('section', { id: 'painel' }))); const ro = new ResizeObserver(() => { const lado = matchMedia('(min-aspect-ratio:1/1)').matches; document.body.style.setProperty('--pb', (lado ? 0 : document.getElementById('painel').offsetHeight) + 'px'); camera(foco); }); ['placar', 'painel'].forEach(i => ro.observe(document.getElementById(i))); ro.observe(visor);
    pes = V.js.map(p => { const e = h('div.pe', {}, h('img', { src: bon(p.b), alt: p.nome })); mundo.querySelector('#pes').append(e); return e; });
  };
  const camera = (c, passo) => {
    foco = c; if (!visor?.isConnected) return; const v = visor.getBoundingClientRect(), pa = document.getElementById('painel').getBoundingClientRect(), lado = pa.left > v.left + v.width / 2, w = lado ? pa.left - v.left : v.width, y0 = document.getElementById('placar').getBoundingClientRect().bottom - v.top + 6, y1 = (lado ? v.height : pa.top - v.top) - 6, H = y1 - y0, base = Math.min(w - 8, H / TAB.h), z = zoom ? Math.max((w < 620 ? 3.1 : 1.9) * w / base, 1) : 1, [px, py] = TAB.casas[c].pe, W = base * z, A = W * TAB.h;
    const lim = (v, t, m) => t <= m ? (m - t) / 2 : Math.max(m - t, Math.min(0, v)); mundo.style.width = W + 'px'; mundo.classList.toggle('passo', !!passo); mundo.style.transform = `translate(${lim(w / 2 - px * W, W, w)}px,${y0 + (z === 1 ? (H - A) / 2 : Math.max(H - A - 30, Math.min(56, H * .6 - py * A)))}px)`; const o = document.getElementById('onde'), k = C[c]; if (o) { o.style.setProperty('--c', corC(k)); o.replaceChildren(h('b', {}, k.n), h('span', {}, k.uf ? CID[k.id] || UFS[k.uf] : '')); };
  };
  const poe = () => {                          // bonecos, casas e donos a partir de V
    V.js.forEach((p, i) => { const e = pes[i]; if (!e) return; e.hidden = p.fora; if (p.fora) return; const js = V.js.flatMap((q, k) => q.pos === p.pos && !q.fora ? [k] : []), n = js.length, o = js.indexOf(i), t = TAB.casas[p.pos], col = Math.min(n, 4), lin = Math.ceil(n / 4), l = t.l * (n === 1 ? .56 : n < 3 ? .46 : .36);
      e.style.width = l * 100 + '%'; e.style.left = (t.pe[0] + (n > 1 ? (o % 4 - (col - 1) / 2) * t.l * .24 : 0)) * 100 + '%'; e.style.top = (t.pe[1] - .012 + (lin > 1 ? (o < 4 ? -.012 : .008) : 0)) * 100 + '%'; e.style.zIndex = Math.round(t.pe[1] * 100) + (i === V.vez ? 1 : 0); });
    const cs = []; C.forEach((c, i) => { const d = V.dono[i], a = mundo.querySelector(`[data-c="d${i}"]`), b = mundo.querySelector(`[data-c="h${i}"]`); a.style.display = d == null ? 'none' : ''; if (d != null) { a.style.fill = a.style.stroke = cor(d); const t = TAB.casas[i]; cs.push(h('span.dn', { css: `--c:${cor(d)};background-image:url(${bon(V.js[d].b)});width:${t.l * 44}%;left:${(t.q[0][0] + t.l * .13) * 100}%;top:${(t.q[0][1] * .5 + t.q[3][1] * .5) * 100}%` })); } b.style.display = V.hip[i] ? '' : 'none';
      const n = V.casas[i]; if (n) { const t = TAB.casas[i], q = t.q, y = q[3][1] * .62 + q[0][1] * .38; for (let k = 0; k < (n === 5 ? 1 : n); k++) cs.push(h('img.cs', { src: img(n === 5 ? 'hotel' : 'casa'), alt: '', css: `width:${t.l * (n === 5 ? .56 : .38) * 100}%;left:${(t.pe[0] + (n === 5 ? .3 * t.l : (k - (n - 1) / 2) * t.l * .24)) * 100}%;top:${y * 100}%` })); } });
    mundo.querySelector('#cs').replaceChildren(...cs);
  };
  const placar = () => { const e = document.getElementById('placar'); e.replaceChildren(...V.js.map((p, i) => h('button' + (p.fora ? '.x' : i === V.vez && V.fase !== 'fim' ? '.v' : ''), { css: '--c:' + CORJ[p.b], on: () => bens(i) }, cara(p.b, p.preso ? '.pr' : ''), h('b', {}, p.fora ? 'Faliu' : p.din.toLocaleString('pt-BR')), h('span', {}, p.nome)))); };

  /* ================= eventos ================= */
  const aplica = o => {
    const velho = X && X !== o ? X : null, n0 = aplica.n ?? 0, e0 = aplica.e; X = o; aplica.n = o.n; aplica.e = o.e;
    if (o.lobby) { const na = o.lobby.js.some(p => p.id === eu.id); if (!na && dentro && !dono) { dentro = false; sai(); return recado('Você foi removido da sala'); } dentro = na; V = null; aplica.pronto = 0; fila = Promise.resolve(); naFila = 0; if (velho?.S) fecha(); return lobby(); }
    if (!TAB) { fetch('tabuleiro.json').then(r => r.json()).then(t => { TAB = t; aplica.e = null; aplica(X); }).catch(() => setTimeout(() => aplica(X), 1000)); return; }
    const S = copia(o.S), evs = e0 === o.e || e0 == null && o.n < 4 ? (o.hist || []).filter(([n]) => n > n0 || !V).flatMap(([, ev]) => ev) : [];
    if (!V) { V = copia(o.S); montaJogo(); foco = V.js[V.vez].pos; poe(); placar(); camera(foco); Som.musica(!Som.mudo); }
    naFila++; painel();
    fila = fila.then(async () => { Anim.rapido = naFila > 2; if (naFila < 7) for (const e of evs) { if (!V) return; try { await mostra(e); } catch (x) { console.error(x); } } }).then(() => { naFila--; if (!V || X?.lobby) return; if (!naFila) { V = S; poe(); placar(); painel(); if (dono) maquina(); } });
  };
  const nova = {}; let tMaq;
  const maquina = () => { clearTimeout(tMaq); if (!X?.S || X.S.fase === 'fim') return; const n = X.n; tMaq = setTimeout(() => { if (!dono || !X?.S || X.n !== n) return; let r; try { r = M.bot(X.S, Date.now()); } catch (e) { console.error(e); } if (!r) return; const q = M.age(X.S, r.j, r.acao, Date.now()); if (q.erro) return console.warn('maquina', q.erro, r); X.S = q.S; muda(q.ev); }, window.QP_RAPIDO ? 5 : 650); };
  const chip = i => i == null ? null : document.getElementById('placar')?.children[i];
  const mostra = async e => {
    const J = e.j, p = V.js[J], sou = p?.id === eu.id, c = e.c != null ? C[e.c] : null, curto = t => dorme(window.QP_RAPIDO ? 1 : Anim.rapido ? t / 3 : t);
    if (e.t === 'vez') { V.vez = J; placar(); camera(p.pos); if (sou) { Som.toca('suavez'); navigator.vibrate?.(80); await Anim.faixa({ txt: 'Sua vez!', cor: cor(J), boneco: bon(p.b) }); } else await curto(300); }
    else if (e.t === 'dados') { Som.toca('dado'); await Anim.dados({ a: e.a, b: e.b, el: visor }); }
    else if (e.t === 'anda') {
      const el = pes[J], im = el.firstChild; if (e.pulo) { p.pos = e.para; camera(p.pos); poe(); await curto(650); }
      else { const total = (e.para - p.pos + 40) % 40, d = total > 20 && !e.volta ? -1 : 1, k = d < 0 ? 40 - total : total; for (let i = 0; i < k; i++) { const f = d > 0 ? p.pos : (p.pos + 39) % 40, a = [6, 4, 2, 0][Math.floor(f / 10)]; im.src = bon(p.b, d > 0 ? a : (a + 4) % 8); p.pos = (p.pos + d + 40) % 40; el.classList.remove('pula'); void el.offsetWidth; el.classList.add('pula'); poe(); camera(p.pos, true); Som.toca('passo'); if (!p.pos && d > 0) Som.toca('saida'); await curto(200); } im.src = bon(p.b); }
    }
    else if (e.t === 'grana') { if (!e.v) return; Som.toca(e.de != null && V.js[e.de]?.id === eu.id ? 'paga' : 'moeda'); if (e.m) recado(`${e.de == null ? N(e.para) + ' recebe' : N(e.de) + ' paga'} ${R(e.v)}: ${e.m}`); await Anim.grana({ de: chip(e.de), para: chip(e.para), v: e.v }); if (e.de != null) V.js[e.de].din -= e.v; if (e.para != null) V.js[e.para].din += e.v; placar(); }
    else if (e.t === 'compra') { setTimeout(() => Som.toca('compra'), 1000); await Anim.compra({ img: img(c.id), nome: c.n, uf: c.uf, cor: c.g != null ? CORG[c.g] : '#4b5160', preco: c.p, quem: p.nome, corJogador: cor(J), boneco: bon(p.b) }); V.dono[e.c] = J; poe(); }
    else if (e.t === 'grupo') { Som.toca('grupo'); await Anim.faixa({ txt: p.nome + ' fechou a cor!', cor: CORG[e.g], boneco: bon(p.b) }); }
    else if (e.t === 'constroi') { camera(e.c); setTimeout(() => Som.toca(e.n === 5 ? 'hotel' : 'constroi'), e.n === 5 ? 800 : 200); await Anim.constroi({ img: img(c.id), nome: c.n, n: e.n, quem: p.nome, corJogador: cor(J), imgCasa: img('casa'), imgHotel: img('hotel') }); V.casas[e.c] = e.n; poe(); }
    else if (e.t === 'demole') { Som.toca('demole'); await Anim.demole({ img: img(c.id), nome: c.n, n: e.n }); V.casas[e.c] = e.n; poe(); }
    else if (e.t === 'hipoteca' || e.t === 'resgata') { Som.toca('hipoteca'); await Anim.hipoteca({ img: img(c.id), nome: c.n, volta: e.t === 'resgata' }); V.hip[e.c] = e.t === 'hipoteca'; poe(); }
    else if (e.t === 'carta') { Som.toca(e.k); await Anim.carta({ k: e.k, txt: e.txt, img: img(e.k), some: true }); }
    else if (e.t === 'julga') { Som.toca(e.ok ? 'cumpriu' : 'falhou'); await Anim.faixa({ txt: e.ok ? 'Cumpriu!' : 'Não cumpriu!', cor: e.ok ? '#1ea55b' : '#e02f2a', boneco: bon(p.b) }); }
    else if (e.t === 'preso' || e.t === 'solto') { Som.toca(e.t === 'preso' ? 'prisao' : 'solto'); if (e.t === 'preso') { p.pos = 10; p.preso = 1; poe(); camera(10); } else p.preso = 0; placar(); await Anim.faixa({ txt: p.nome + (e.t === 'preso' ? ' foi preso!' : ' está livre!'), cor: '#3a3f55', boneco: bon(p.b) }); }
    else if (e.t === 'oferta') { Som.toca('oferta'); recado(`${N(e.de)} fez uma proposta para ${N(e.para)}`); await curto(400); }
    else if (e.t === 'troca') { Som.toca('troca'); await Anim.faixa({ txt: `${N(e.de)} e ${N(e.para)} trocaram!`, cor: '#1ea55b', boneco: bon(V.js[e.de].b) }); }
    else if (e.t === 'recusa') { Som.toca('recusa'); recado(`${N(e.para)} não aceitou`); await curto(400); }
    else if (e.t === 'falencia') { Som.toca('falencia'); await Anim.falencia({ nome: p.nome, boneco: bon(p.b) }); p.fora = true; poe(); placar(); }
    else if (e.t === 'vitoria') { Som.toca('vitoria'); await Anim.vitoria({ nome: p.nome, boneco: bon(p.b) }); }
    else if (e.t === 'aviso') { recado(e.txt); await curto(700); }
  };

  /* ================= painel ================= */
  const painel = () => {
    const e = document.getElementById('painel'); if (!e || !V) return; const S = naFila ? V : X.S, eu_ = meu(S), p = S.js[S.vez], sou = eu_ === S.vez, b = (t, a, k = '', x = {}) => h('button' + k, { ...x, on: typeof a === 'function' ? a : () => faz(a) }, { rolar: ic('dado'), comprar: ic('casa'), aceitar: ic('ok') }[a.t], t); let q = h('div.q'), ac = [];
    const pode = !naFila && eu_ >= 0 && !pend ? M.pode(S, eu_) : [], tem = t => pode.some(a => a.t === t), c = C[p.pos], O = S.oferta;
    if (S.fase === 'fim') { const v = S.js[S.vencedor ?? S.ranking?.[0]?.j ?? 0]; q.append(h('h2', {}, `${v?.nome} ganhou!`), h('p', {}, 'Que partida.')); ac = [b('Placar', final), eu.id === X.adm && b('Jogar de novo', { t: 'lobby' }, '.ok')]; }
    else if (naFila || pend) { q = h('div.q.im', {}, cara(p.b, '.gr'), h('div', {}, h('h2', {}, sou ? 'Sua vez' : 'Vez de ' + p.nome), h('p', {}, R(p.din)))); }
    else if (tem('aceitar')) { q.append(h('h2', {}, `Proposta de ${S.js[O.de].nome}`), h('p', {}, 'Veja o que cada um dá.')); ac = [b('Ver proposta', verOferta, '.ok')]; }
    else if (S.fase === 'prenda' || S.fase === 'carta') { const s = typeof S.carta === 'string' ? S.carta : S.carta?.txt || '', k = S.fase === 'prenda' ? 'prenda' : S.carta?.k || 'sorte'; q = h('div.q.im', {}, h('img', { src: img(k), alt: '' }), h('div', {}, h('p.dica', {}, S.fase === 'prenda' ? tem('julgar') && !sou ? `${p.nome} cumpriu?` : `Prenda de ${p.nome}` : p.nome + ' tirou'), h('p', {}, s))); ac = tem('julgar') ? [b('Cumpriu', { t: 'julgar', ok: true }, '.ok'), b('Não cumpriu', { t: 'julgar', ok: false })] : tem('ok') ? [b('Continuar', { t: 'ok' }, '.ok')] : []; if (S.fase === 'prenda' && !ac.length) q.lastChild.append(h('p.dica', {}, `Quem julga: ${S.js[S.juiz]?.nome}`)); }
    else if (S.fase === 'comprar') { q = h('div.q.im', {}, h('img', { src: img(c.id), alt: '' }), h('div', {}, h('h3', {}, c.n), h('p', {}, sou ? `Preço ${R(c.p)}. Você tem ${R(p.din)}.` : `${p.nome} está decidindo`))); if (sou) ac = [b('Comprar', { t: 'comprar' }, '.ok', { disabled: !tem('comprar') }), b('Passar', { t: 'passar' })]; }
    else if (S.fase === 'dever') { const d = S.divida.j ?? S.vez, souD = eu_ === d, pd = S.js[d]; q.append(h('h2', {}, souD ? `Você deve ${R(S.divida.v)}` : `${pd.nome} está devendo`), h('p', {}, souD ? `Tem ${R(pd.din)}. Venda, hipoteque ou troque.` : `Precisa juntar ${R(S.divida.v)}.`)); if (souD) ac = [tem('pagar') ? b('Pagar', { t: 'pagar' }, '.ok') : b('Juntar dinheiro', () => bens(eu_), '.ok'), b('Falir', () => certeza('Falir e sair da partida?', { t: 'falir' }), '.mal')]; }
    else if (sou) { q = h('div.q.im', {}, cara(p.b, '.gr'), h('div')); q.lastChild.append(h('h2', {}, p.preso ? 'Você está preso' : S.duplas ? 'Dados iguais: jogue de novo!' : 'Sua vez'), h('p', {}, p.preso ? 'Tire dados iguais ou pague a fiança.' : `Você está em ${c.n}.`)); ac = [b('Jogar os dados', { t: 'rolar' }, '.ok'), tem('fianca') && b('Fiança R$ 50', { t: 'fianca' }), tem('passe') && b('Usar passe', { t: 'passe' })]; }
    else { q = h('div.q.im', {}, cara(p.b, '.gr'), h('div')); q.lastChild.append(h('h2', {}, 'Vez de ' + p.nome), h('p', {}, eu_ >= 0 && S.js[eu_].fora ? 'Você faliu, mas pode assistir.' : p.preso ? 'Está preso.' : 'Está em ' + c.n + '.')); }
    if (tem('cancelar')) ac.push(b('Cancelar proposta', { t: 'cancelar' }));
    const vivo = eu_ >= 0 && !S.js[eu_].fora && S.fase !== 'fim';
    e.replaceChildren(q, h('div.ac', { id: 'ac' }, ac), h('div.me', {}, h('button.leve', { id: 'bens', disabled: !vivo, on: () => bens(eu_) }, ic('casa'), 'Lugares'), h('button.leve', { id: 'trocar', disabled: !vivo || !!naFila, on: () => troca() }, ic('troca'), 'Trocar'), h('button.leve', { on: mais }, ic('menu'), 'Mais')));
    if (!fol.hidden && fol.vivo && !naFila) fol.vivo();
  };

  /* ================= folhas ================= */
  const abre = (...f) => { const y = fol.hidden ? 0 : fol.firstChild?.scrollTop || 0; fol.vivo = null; const d = h('div', { role: 'dialog' }, ...f); if (!fol.hidden) d.style.animation = 'none'; fol.replaceChildren(d); fol.hidden = false; d.scrollTop = y; };
  const fecha = () => { fol.hidden = true; fol.vivo = null; fol.replaceChildren(); }; fol.onclick = e => { if (e.target === fol) fecha(); };
  const certeza = (t, a) => abre(h('h2', {}, t), h('div.lin', {}, h('button.mal', { on: () => { fecha(); typeof a === 'function' ? a() : faz(a); } }, 'Sim'), h('button', { on: fecha }, 'Não')));
  const corC = c => c.g != null ? CORG[c.g] : '#4b5160';
  const escritura = i => {
    const c = C[i], S = X.S, eu_ = meu(S), d = S.dono[i]; if (!c.p) return recado(c.n);
    const pode = eu_ >= 0 && !naFila ? M.pode(S, eu_).filter(a => a.c === i) : [], tem = t => pode.some(a => a.t === t), n = S.casas[i], gr = c.g != null && d != null && C.every((x, k) => x.g !== c.g || S.dono[k] === d), li = c.t === 'lugar' ? [['Aluguel', R(c.al[0]), gr ? 0 : !n && d != null], ['Com a cor fechada', R(c.al[0] * 2), gr && !n], ...[1, 2, 3, 4].map(k => [k + (k > 1 ? ' casas' : ' casa'), R(c.al[k]), n === k]), ['Hotel', R(c.al[5]), n === 5], ['Construir custa', R(c.casa)]] : c.t === 'aero' ? [25, 50, 100, 200].map((v, k) => [k + 1 + (k ? ' aeroportos' : ' aeroporto'), R(v), d != null && C.filter((x, q) => x.t === 'aero' && S.dono[q] === d).length === k + 1]) : [['Uma companhia', '4 × os dados'], ['As duas', '10 × os dados']];
    const bt = (t, a, k = '') => tem(a) && h('button' + k, { on: () => faz({ t: a, c: i }) }, t);
    abre(h('div.esc', { css: `--c:${corC(c)};--t:${c.g === 1 || c.g === 5 ? '#1d1833' : '#fff'}` }, h('header', {}, d != null && cara(S.js[d].b, '.dono'), h('h2', {}, c.n), h('span', {}, [c.uf, d == null ? 'Sem dono, custa ' + R(c.p) : 'De ' + S.js[d].nome + (S.hip[i] ? ', hipotecado' : '')].filter(Boolean).join(' · '))), h('div.im', {}, h('img', { src: img(c.id), alt: '' })), h('table', {}, h('tbody', {}, li.map(([a, b, on]) => h('tr' + (on ? '.on' : ''), {}, h('td', {}, a), h('td', {}, b)))))),
      bt(`${n === 4 ? 'Construir hotel' : 'Construir casa'} por ${R(c.casa)}`, 'construir', '.ok'), bt(`Vender ${n === 5 ? 'hotel' : 'casa'} por ${R(c.casa / 2)}`, 'venderCasa'), bt(`Hipotecar e receber ${R(c.hip)}`, 'hipotecar'), bt(`Resgatar por ${R(Math.ceil(c.hip * 1.1))}`, 'resgatar'), d != null && d !== eu_ && eu_ >= 0 && !S.js[eu_].fora && !S.js[d].fora && h('button', { on: () => troca(d, i) }, 'Propor troca'), h('button', { on: fecha }, 'Fechar'));
    fol.vivo = () => escritura(i);
  };
  const item = (i, on, f) => { const S = X.S, c = C[i], n = S.casas[i]; return h('button.item' + (on ? '.on' : '') + (S.hip[i] ? '.hip' : ''), { css: '--c:' + corC(c), on: f, 'aria-pressed': on == null ? null : String(on) }, h('img', { src: img(c.id), alt: '' }), h('div', {}, c.n, h('small', {}, S.hip[i] ? 'Hipotecado' : n === 5 ? 'Hotel' : n ? n + (n > 1 ? ' casas' : ' casa') : R(c.p)))); };
  const dele = j => C.map((_, i) => i).filter(i => X.S.dono[i] === j);
  const bens = j => { const S = X.S, l = dele(j), p = S.js[j], sou = j === meu(S), pode = sou && !naFila ? M.pode(S, j) : []; abre(h('div.lin', {}, h('img.f', { src: bon(p.b), alt: '', css: 'width:44px;height:60px;object-fit:contain' }), h('div', {}, h('h2', {}, p.nome), h('p', {}, R(p.din) + (p.passe ? ` · ${p.passe} passe` : '')))), l.length ? l.map(i => item(i, null, () => escritura(i))) : h('p', {}, 'Ainda não tem lugares.'), pode.some(a => a.t === 'construir') && h('p.dica', {}, 'Dá para construir: toque num lugar da cor fechada.'), eu.id === X.adm && !sou && !p.fora && h('button', { on: () => { faz({ t: 'bot', j, liga: !p.bot }); fecha(); } }, p.bot ? 'Devolver para a pessoa' : 'Saiu? Pôr a máquina no lugar'), h('button', { on: fecha }, 'Fechar')); fol.vivo = () => bens(j); };
  let T = null;
  const troca = (para, quero) => {
    const S = X.S, eu_ = meu(S), outros = S.js.map((_, i) => i).filter(i => i !== eu_ && !S.js[i].fora); if (S.oferta) return recado('Já tem uma proposta na mesa'); if (para == null) { return abre(h('h2', {}, 'Trocar com quem?'), outros.map(i => h('button.item', { css: '--c:' + CORJ[S.js[i].b], on: () => troca(i) }, h('img', { src: bon(S.js[i].b), alt: '' }), h('div', {}, S.js[i].nome, h('small', {}, `${R(S.js[i].din)} · ${dele(i).length} lugares`)))), h('button', { on: fecha }, 'Fechar')); }
    T = { para, dou: [], quero: quero != null ? [quero] : [], din: 0 };
    const des = () => { const alt = (k, i) => () => { T[k] = T[k].includes(i) ? T[k].filter(x => x !== i) : [...T[k], i]; des(); }, livre = i => C[i].g == null || C.every((x, q) => x.g !== C[i].g || !X.S.casas[q]), pr = d => () => { T.din = Math.max(-X.S.js[para].din, Math.min(X.S.js[eu_].din, T.din + d)); des(); };
      abre(h('h2', {}, 'Trocar com ' + S.js[para].nome), h('h3', {}, 'Você dá'), !dele(eu_).some(livre) && h('p.dica', {}, 'Nenhum lugar para trocar.'), dele(eu_).filter(livre).map(i => item(i, T.dou.includes(i), alt('dou', i))), h('h3', {}, 'Você quer'), !dele(para).some(livre) && h('p.dica', {}, 'Nenhum lugar para trocar.'), dele(para).filter(livre).map(i => item(i, T.quero.includes(i), alt('quero', i))), h('h3', {}, T.din > 0 ? `Você paga ${R(T.din)}` : T.din < 0 ? `Você recebe ${R(-T.din)}` : 'Sem dinheiro na troca'), h('div.lin', {}, [-100, -10, 10, 100].map(d => h('button.leve', { on: pr(d) }, (d > 0 ? 'Pagar +' : 'Receber +') + Math.abs(d)))), h('button.ok', { id: 'propor', disabled: !T.dou.length && !T.quero.length, on: () => { faz({ t: 'propor', ...T }); fecha(); } }, 'Mandar proposta'), h('button', { on: fecha }, 'Desistir')); }; des();
  };
  const verOferta = () => { const S = X.S, O = S.oferta; if (!O) return fecha(); const lado = (l, d) => [...l.map(i => item(i, null, () => {})), d > 0 && h('p', {}, R(d)), !l.length && d <= 0 && h('p', {}, 'Nada')]; abre(h('h2', {}, `Proposta de ${S.js[O.de].nome}`), h('h3', {}, 'Você recebe'), lado(O.dou, O.din), h('h3', {}, 'Você dá'), lado(O.quero, -O.din), h('div.lin', {}, h('button.ok', { id: 'aceitar', on: () => { faz({ t: 'aceitar' }); fecha(); } }, 'Aceitar'), h('button', { on: () => { faz({ t: 'recusar' }); fecha(); } }, 'Recusar'))); fol.vivo = () => { if (!X.S.oferta) fecha(); }; };
  const mais = () => abre(h('h2', {}, sala === 'SOLO' ? 'Sua partida' : 'Sala ' + sala), h('button', { on: () => { Som.mudo = !Som.mudo; Som.musica(!Som.mudo); mais(); } }, Som.mudo ? 'Ligar o som' : 'Desligar o som'), h('button', { on: regras }, 'Como se joga'), h('button', { on: final }, 'Placar'), h('button.mal', { on: () => certeza(dono && sala !== 'SOLO' ? 'Sair? A partida para até alguém assumir.' : 'Sair da partida?', sai) }, 'Sair'), h('button', { on: fecha }, 'Fechar'));
  const final = () => { const S = X.S, pat = j => S.js[j].din + dele(j).reduce((s, i) => s + (S.hip[i] ? C[i].p - C[i].hip : C[i].p) + (C[i].casa || 0) * S.casas[i], 0); abre(h('h2', {}, 'Placar'), h('p.dica', {}, 'Dinheiro, lugares e casas somados'), h('div.rank', {}, S.js.map((p, j) => [p, p.fora ? -1 : pat(j)]).sort((a, b) => b[1] - a[1]).map(([p, v]) => h('div', {}, h('img', { src: bon(p.b), alt: '' }), h('span', {}, p.nome), h('b', {}, v < 0 ? 'Faliu' : R(v))))), h('button', { on: fecha }, 'Fechar')); };

  addEventListener('hashchange', () => { if (!sala) inicio(); }); window.QP = { get X() { return X; }, get fila() { return naFila; }, faz };
  inicio();
})();
