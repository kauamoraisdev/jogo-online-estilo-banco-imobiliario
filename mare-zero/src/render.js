/* Imagem: motor, sol, sombra em tempo real, perfis de qualidade e a entrada unica do desenho (Render.desenha). Dono: mz-arte-luz.
   Perfis em J.qual; Q = o que o perfil atual liga (outros modulos leem). Ceu, neblina e tom: luz.js. Serrilhado, brilho e nitidez: pos.js (campo pos de cada perfil; null = desenho direto na tela). */
import * as THREE from 'three';
import { E, J, V, lim, toque, salvaOp } from './base.js';
import { T } from './tela.js';
import { Mundo } from './mundo.js';
import { Mapa } from './mapa.js';
import { Luz } from './luz.js';
import { Pos } from './pos.js';
/* esc = escala 3D inicial, piso = menor escala que o controle adaptativo pode usar, fps = meta */
export const NIV = {
  economico: { esc: .72, piso: .65, fps: 30, sombra: 512, distS: 12, aniso: 2, part: .45, reflexo: false, pos: null },
  equilibrado: { esc: .85, piso: .75, fps: 60, sombra: 1024, distS: 20, aniso: 4, part: .7, reflexo: true, pos: { aa: 'fxaa', passos: 4, forca: .75 } },
  alto: { esc: 1, piso: .85, fps: 60, sombra: 2048, distS: 30, aniso: 8, part: 1, reflexo: true, pos: { aa: 'fxaa', passos: 7, bloom: .4, nitidez: .2 } },
  competitivo: { esc: .8, piso: .7, fps: 120, sombra: 1024, distS: 20, aniso: 4, part: .5, reflexo: false, pos: null },
  maximo: { esc: 1.2, piso: .9, fps: 60, sombra: 2048, distS: 40, aniso: 8, part: 1.2, reflexo: true, pos: { aa: 'fxaa', passos: 7, bloom: .4, nitidez: .2 } } };
export const NOMES = { economico: 'Econômico', equilibrado: 'Equilibrado', alto: 'Alto', competitivo: 'Competitivo', maximo: 'Qualidade máxima' };
export const Q = { ...NIV.alto };
let r, sol, hemi; const MEIA = 26, tm = new THREE.Vector2(), eX = V(), eY = V(), pe = V(); // MEIA = metade do lado do quadrado de sombra em volta da camera (igual em todos os perfis: ninguem ve sombra que o outro nao ve)
export const Render = {
  Pos,
  async inicia() {
    const cv = document.getElementById('tela'); r = J.render = new THREE.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance', stencil: false }); r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.AgXToneMapping; r.toneMappingExposure = 1.15; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.info.autoReset = false;
    J.cena = new THREE.Scene(); J.camera = new THREE.PerspectiveCamera(55, 2, .05, 300); J.camera.rotation.order = 'YXZ'; J.cena.add(J.camera); this.nivel(); this.tamanho(); E.on('tela', () => this.tamanho()); E.on('qualidade', () => this.nivel());
    /* o celular jogou a imagem fora (voltou de outro app ou faltou memoria): abre de novo, e a sala e o dinheiro continuam. Se acontecer 2 vezes em 5 minutos, abre em Economico */
    const denovo = () => { if (this.indo) return; this.indo = true; try { if (J.fase === 'jogo' && !J.online) sessionStorage.setItem('mz-perdi', '1'); const l = (sessionStorage.getItem('mz-caiu') || '').split(',').filter(x => Date.now() - x < 3e5); l.push(Date.now()); sessionStorage.setItem('mz-caiu', l.join()); if (l.length > 1) { J.op.qualidade = 'economico'; salvaOp(); } } catch {} location.reload(); };
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); this.perdeu = true; const v = document.createElement('div'); v.id = 'voltando'; v.setAttribute('role', 'status'); v.textContent = 'Recuperando a imagem...'; document.body.append(v); let n = 0; setInterval(() => { if (document.hidden) n = 0; else if (++n > 3) denovo(); }, 1000); }); cv.addEventListener('webglcontextrestored', denovo);
  },
  nivel() { let n = J.q.get('q') || J.op.qualidade; if (n === 'auto') n = ['astc', 'etc', 's3tc', 'pvrtc'].some(x => r.extensions.has('WEBGL_compressed_texture_' + x)) ? J.op.perfilMedido || 'equilibrado' : 'economico'; /* sem textura comprimida a memoria vai a quase 4 vezes: fica no leve */ if (!NIV[n]) n = 'equilibrado'; J.qual = n; Object.assign(Q, NIV[n]); if (sol) { sol.castShadow = !!Q.sombra; if (Q.sombra) { sol.shadow.mapSize.set(Q.sombra, Q.sombra); sol.shadow.map?.dispose(); sol.shadow.map = null; } } this.tamanho(); E.emit('nivel', Q); },
  esc: 1, // escala dinamica (otimizacao mexe)
  tamanho() { if (!r || !J.camera) return; const dpr = Math.min(devicePixelRatio || 1, 3), alvo = Math.min(dpr, 1080 / T.h) * Q.esc * this.esc; r.setPixelRatio(alvo); r.setSize(T.w, T.h, false); J.camera.aspect = T.w / T.h; J.camera.updateProjectionMatrix(); r.getDrawingBufferSize(tm); Pos.poe(Q.pos, tm.x, tm.y); },
  async ambiente() { const s = J.cena, ds = Mundo.sol.clone().normalize().toArray(); Luz.prepara(ds); s.fog = new THREE.Fog('#b9c5cb', Luz.perto, Luz.longe); await Luz.ceu(s, ds); Luz.passo(); hemi = new THREE.HemisphereLight('#c4dcf2', '#6d6558', 1.5); sol = new THREE.DirectionalLight('#ffdfb4', 3.7); Mapa.uniforms.uCeu.value.setRGB(.54, .68, .79); sol.castShadow = !!Q.sombra; sol.shadow.mapSize.set(Q.sombra || 512, Q.sombra || 512); const c = sol.shadow.camera; c.left = c.bottom = -MEIA; c.right = c.top = MEIA; c.near = 1; c.far = 110; sol.shadow.bias = -.0004; sol.shadow.normalBias = .03; s.add(hemi, sol, sol.target); },
  /* o quadrado da sombra anda de ponto em ponto do proprio mapa de sombra: a borda nao treme quando se corre */
  passo() { if (!sol) return; const p = J.camera.position, S = Mundo.sol, t = MEIA * 2 / sol.shadow.mapSize.x; eX.set(S.z, 0, -S.x).normalize(); eY.crossVectors(S, eX); pe.set(p.x, 0, p.z); const a = Math.round(pe.dot(eX) / t) * t, b = Math.round(pe.dot(eY) / t) * t, c = Math.round(pe.dot(S)); sol.target.position.set(0, 0, 0).addScaledVector(eX, a).addScaledVector(eY, b).addScaledVector(S, c); sol.position.copy(sol.target.position).addScaledVector(S, 60); },
  desenha() { if (this.perdeu) return; r.info.reset(); Pos.desenha(r, J.cena, J.camera); },
};
