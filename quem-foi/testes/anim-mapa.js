/* planta inventada, so para os testes da animacao enquanto a de verdade nao chega (mesmo formato de mapa.js) */
(function () {
  const C = 22, L = 30, g = [];
  for (let l = 0; l < L; l++) { g.push([]); for (let c = 0; c < C; c++) g[l].push(c < 1 || l < 1 || c > C - 2 || l > L - 2 ? '#' : '.'); }
  const R = [['Cozinha', 1, 1, 6, 7], ['Sala de Jantar', 8, 1, 13, 6], ['Adega', 15, 1, 20, 6], ['Estufa', 1, 9, 5, 14], ['Biblioteca', 16, 8, 20, 14], ['Escritório', 1, 16, 5, 20], ['Sala de Música', 16, 16, 20, 21], ['Salão de Jogos', 1, 22, 6, 28], ['Sala de Estar', 8, 20, 13, 26], ['Suíte', 15, 23, 20, 28], ['Garagem', 7, 11, 9, 17]];
  R[10] = ['Garagem', 7, 11, 9, 17];
  R.forEach((r, k) => { for (let l = r[2]; l <= r[4]; l++) for (let c = r[1]; c <= r[3]; c++) g[l][c] = l === r[2] || l === r[4] || c === r[1] || c === r[3] ? '#' : String.fromCharCode(97 + k); });
  for (let l = 11; l <= 16; l++) for (let c = 11; c <= 14; c++) g[l][c] = '+';
  const porta = [[[7, 4, 'O'], [3, 8, 'N']], [[10, 7, 'N'], [14, 3, 'O']], [[14, 4, 'L'], [17, 7, 'N']], [[6, 11, 'O']], [[15, 11, 'L'], [18, 15, 'N']], [[6, 18, 'O'], [3, 21, 'N']], [[15, 18, 'L']], [[7, 25, 'O']], [[10, 19, 'S'], [14, 23, 'O']], [[14, 25, 'L'], [18, 22, 'S']], [[10, 14, 'O'], [8, 10, 'S']]];
  const pass = { 0: 9, 9: 0, 2: 7, 7: 2 };
  const salas = R.map((r, k) => {
    const [n, c0, l0, c1, l1] = r, a = c0 + 1, b = c1 - 1, t = l0 + 1, f = l1 - 1, v = [], o = [];
    for (let i = 0; i < 8; i++) { v.push([a + (b - a) * ((i % 4) / 3), t + (f - t) * (i < 4 ? 0.55 : 0.95)]); o.push([a + (b - a) * ((i % 4) / 3), t + (f - t) * (i < 4 ? 0.15 : 0.3)]); }
    return { nome: n, portas: porta[k].map(p => ({ c: p[0], l: p[1], dir: p[2] })), passagem: k in pass ? pass[k] : null, vagas: v, coisas: o, alcapao: k in pass ? [b - 0.3, t + 0.6] : null, foco: [c0, l0, c1, l1] };
  });
  const dx = 72, dy = 72 * Math.sin(62 * Math.PI / 180);
  window.Mapa = { C, L, grade: g.map(x => x.join('')), salas, inicio: [[7, 1], [14, 1], [1, 8], [20, 7], [1, 15], [20, 22], [7, 28], [14, 28]], envelope: [12.5, 13.5], img: { w: 1704, h: 2070, x0: 96, y0: 110, dx, dy }, provisoria: true };
})();
