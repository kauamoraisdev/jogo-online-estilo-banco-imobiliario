/* MQTT 3.1.1 minimo sobre WebSocket, em varios servidores gratuitos ao mesmo tempo (repetidos sao descartados). So para achar os amigos e como reserva. */
const SERV = window.US_SERVIDORES || ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt'];
const te = new TextEncoder(), td = new TextDecoder(), txt = s => { const b = te.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
const pac = (tipo, c) => { const t = []; let n = c.length; do { const d = n % 128; n = Math.floor(n / 128); t.push(n ? d | 128 : d); } while (n); const p = new Uint8Array(1 + t.length + c.length); p[0] = tipo; p.set(t, 1); p.set(c, 1 + t.length); return p; };
class Linha {
  constructor(u, d) { this.u = u; this.d = d; this.pronta = false; this.esp = 900; this.fim = false; this.abre(); }
  abre() { if (this.fim) return; let ws; try { ws = new WebSocket(this.u, 'mqtt'); } catch { return this.depois(); } this.ws = ws; ws.binaryType = 'arraybuffer'; this.buf = new Uint8Array(0); this.vivo = Date.now(); const lim = setTimeout(() => { if (!this.pronta) ws.close(); }, 8000); ws.onopen = () => ws.send(pac(0x10, [...txt('MQTT'), 4, 2, 0, 30, ...txt('us' + Math.random().toString(36).slice(2, 14))])); ws.onmessage = e => { if (this.ws === ws) { this.vivo = Date.now(); this.le(new Uint8Array(e.data)); } }; ws.onclose = () => { clearTimeout(lim); if (this.ws === ws) { this.pronta = false; this.d.mudou(); this.depois(); } }; }
  depois() { clearTimeout(this.t); if (!this.fim) { this.t = setTimeout(() => this.abre(), this.esp); this.esp = Math.min(this.esp * 1.7, 12000); } }
  le(x) { const b = new Uint8Array(this.buf.length + x.length); b.set(this.buf); b.set(x, this.buf.length); this.buf = b; for (;;) { const v = this.buf; if (v.length < 2) return; let n = 0, m = 1, i = 1, c; do { if (i >= v.length) return; c = v[i++]; n += (c & 127) * m; m *= 128; } while (c & 128); if (v.length < i + n) return; const tipo = v[0] >> 4, q = v.subarray(i, i + n); this.buf = v.slice(i + n); if (tipo === 2) { if (q[1]) { this.ws.close(); return; } this.esp = 900; this.assina([...this.d.topicos]); this.pronta = true; this.d.mudou(); } else if (tipo === 3) { const l = q[0] << 8 | q[1], k = (v[0] >> 1) & 3; let o; try { o = JSON.parse(td.decode(q.subarray(2 + l + (k ? 2 : 0)))); } catch { continue; } if (o && typeof o === 'object') this.d.chegou(td.decode(q.subarray(2, 2 + l)), o); } } }
  assina(ts) { if (ts.length && this.ws?.readyState === 1) this.ws.send(pac(0x82, [0, 1, ...ts.flatMap(t => [...txt(t), 0])])); }
  manda(t, s, g) { if (this.pronta && this.ws.readyState === 1 && this.ws.bufferedAmount < 2e5) this.ws.send(pac(g ? 0x31 : 0x30, [...txt(t), ...te.encode(s)])); }
  bate() { if (this.pronta) { if (Date.now() - this.vivo > 50000) this.ws.close(); else if (this.ws.readyState === 1) this.ws.send(new Uint8Array([0xC0, 0])); } }
  acorda() { if (!this.pronta && !this.fim && (!this.ws || this.ws.readyState > 1)) { this.esp = 900; clearTimeout(this.t); this.abre(); } }
  fecha() { this.fim = true; clearTimeout(this.t); try { this.ws.close(); } catch {} }
}
export class Correio {
  constructor(base, eu, aoReceber, aoMudar) { this.base = base; this.eu = eu; this.r = aoReceber; this.m = aoMudar; this.topicos = new Set(); this.vistos = new Set(); this.n = 0; this.linhas = SERV.map(u => new Linha(u, this)); this.t = setInterval(() => this.linhas.forEach(l => l.bate()), 20000); this.v = () => { if (!document.hidden) this.linhas.forEach(l => l.acorda()); }; document.addEventListener('visibilitychange', this.v); addEventListener('online', this.v); }
  get ligado() { return this.linhas.some(l => l.pronta); }
  mudou() { this.m?.(this.ligado); }
  escuta(t) { t = this.base + t; if (!this.topicos.has(t)) { this.topicos.add(t); this.linhas.forEach(l => l.pronta && l.assina([t])); } }
  manda(t, o, guarda) { const s = JSON.stringify({ de: this.eu, n: ++this.n + '.' + (Date.now() % 1e7), o }); this.linhas.forEach(l => l.manda(this.base + t, s, guarda)); }
  apaga(t) { this.linhas.forEach(l => l.manda(this.base + t, '', true)); }
  chegou(t, m) { if (!m.de || m.de === this.eu) return; const k = m.de + m.n; if (this.vistos.has(k)) return; this.vistos.add(k); if (this.vistos.size > 900) { let i = 0; for (const x of this.vistos) { if (i++ > 400) break; this.vistos.delete(x); } } this.r(t.slice(this.base.length), m.o, m.de); }
  fecha() { clearInterval(this.t); document.removeEventListener('visibilitychange', this.v); removeEventListener('online', this.v); this.linhas.forEach(l => l.fecha()); this.linhas = []; }
}
