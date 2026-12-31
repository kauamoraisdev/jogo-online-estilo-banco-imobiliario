/* Liga os celulares: MQTT 3.1.1 sobre WebSocket em servidores publicos gratuitos.
   Conecta em todos ao mesmo tempo e descarta repetidos, entao a queda de um nao derruba a partida.
   So passam por aqui apelidos e o estado do jogo; quem souber o codigo da sala consegue ler. */
(() => {
  const SERVIDORES = window.QP_SERVIDORES || ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt'];
  const te = new TextEncoder(), td = new TextDecoder();
  const txt = s => { const b = te.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
  const pacote = (tipo, corpo) => { const t = []; let n = corpo.length; do { let d = n % 128; n = Math.floor(n / 128); t.push(n ? d | 128 : d); } while (n); const p = new Uint8Array(1 + t.length + corpo.length); p[0] = tipo; p.set(t, 1); p.set(corpo, 1 + t.length); return p; };

  class Linha {
    constructor(url, dono) { this.url = url; this.dono = dono; this.pronta = false; this.espera = 1000; this.fim = false; this.abre(); }
    abre() {
      if (this.fim) return;
      let ws; try { ws = new WebSocket(this.url, 'mqtt'); } catch { return this.depois(); }
      this.ws = ws; ws.binaryType = 'arraybuffer'; this.buf = new Uint8Array(0); this.vivo = Date.now();
      const limite = setTimeout(() => { if (!this.pronta) ws.close(); }, 8000);
      ws.onopen = () => ws.send(pacote(0x10, [...txt('MQTT'), 4, 2, 0, 30, ...txt('qp' + Math.random().toString(36).slice(2, 14))]));
      ws.onmessage = e => { if (this.ws === ws) { this.vivo = Date.now(); this.le(new Uint8Array(e.data)); } };
      ws.onclose = () => { clearTimeout(limite); if (this.ws === ws) { this.pronta = false; this.dono.mudou(); this.depois(); } };
    }
    depois() { clearTimeout(this.t); if (!this.fim) { this.t = setTimeout(() => this.abre(), this.espera); this.espera = Math.min(this.espera * 1.7, 12000); } }
    le(d) {
      const b = new Uint8Array(this.buf.length + d.length); b.set(this.buf); b.set(d, this.buf.length); this.buf = b;
      for (;;) {
        const v = this.buf; if (v.length < 2) return;
        let n = 0, m = 1, i = 1, c; do { if (i >= v.length) return; c = v[i++]; n += (c & 127) * m; m *= 128; } while (c & 128);
        if (v.length < i + n) return;
        const tipo = v[0] >> 4, corpo = v.subarray(i, i + n); this.buf = v.slice(i + n);
        if (tipo === 2) { if (corpo[1]) { this.ws.close(); return; } this.espera = 1000; this.ws.send(pacote(0x82, [0, 1, ...txt(this.dono.topico), 0])); }
        else if (tipo === 9) { this.pronta = true; this.dono.mudou(); }
        else if (tipo === 3) { const l = corpo[0] << 8 | corpo[1], q = (v[0] >> 1) & 3; let o; try { o = JSON.parse(td.decode(corpo.subarray(2 + l + (q ? 2 : 0)))); } catch { continue; } if (o && typeof o === 'object') this.dono.recebe(o, td.decode(corpo.subarray(2, 2 + l))); }
      }
    }
    manda(topico, texto, guarda) { if (this.pronta && this.ws.readyState === 1) this.ws.send(pacote(guarda ? 0x31 : 0x30, [...txt(topico), ...te.encode(texto)])); }
    bate() { if (this.pronta) { if (Date.now() - this.vivo > 50000) this.ws.close(); else if (this.ws.readyState === 1) this.ws.send(new Uint8Array([0xC0, 0])); } }
    acorda() { if (!this.pronta && !this.fim && (!this.ws || this.ws.readyState > 1)) { this.espera = 1000; clearTimeout(this.t); this.abre(); } }
    fecha() { this.fim = true; clearTimeout(this.t); try { this.ws.close(); } catch {} }
  }

  window.Rede = {
    linhas: [], ligado: false,
    /* papel: 'dono' escuta acoes, 'jogador' escuta o estado */
    entra(cod, papel, aoReceber, aoMudar) {
      this.sai(); this.base = (window.QP_BASE || 'quebroupagou/2/') + cod; this.topico = this.base + (papel === 'dono' ? '/+' : '/s'); this.recebe = aoReceber; this.aoMudar = aoMudar;
      this.linhas = SERVIDORES.map(u => new Linha(u, this)); this.t = setInterval(() => this.linhas.forEach(l => l.bate()), 20000);
    },
    mudou() { const l = this.linhas.some(x => x.pronta); const novo = l !== this.ligado; this.ligado = l; this.aoMudar?.(l, novo); },
    estado(o) { const t = JSON.stringify(o); this.linhas.forEach(l => l.manda(this.base + '/s', t, true)); },
    acao(o) { const t = JSON.stringify(o); this.linhas.forEach(l => l.manda(this.base + '/a', t, false)); },
    apaga() { this.linhas.forEach(l => l.manda(this.base + '/s', '', true)); },
    sai() { clearInterval(this.t); this.linhas.forEach(l => l.fecha()); this.linhas = []; this.ligado = false; }
  };
  const volta = () => { if (!document.hidden) window.Rede.linhas.forEach(l => l.acorda()); };
  document.addEventListener('visibilitychange', volta); addEventListener('online', volta); addEventListener('pageshow', volta);
})();
