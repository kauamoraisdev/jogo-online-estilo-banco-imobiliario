/* Imagem: motor, luz, sombra, ceu, efeitos de lente e niveis de qualidade. Dono: realismo 1.
   Niveis em J.qual. Q = o que cada nivel liga (outros modulos leem). */
import * as THREE from 'three';
import { E, J, V, lim, toque } from './base.js';
import { T } from './tela.js';
import { Mundo } from './mundo.js';
export const NIV = { baixa: { esc: .62, sombra: 0, bloom: false, aniso: 2, part: .4, pos: false }, media: { esc: .8, sombra: 1024, bloom: false, aniso: 4, part: .7, pos: true }, alta: { esc: 1, sombra: 1536, bloom: true, aniso: 8, part: 1, pos: true }, ultra: { esc: 1.25, sombra: 2048, bloom: true, aniso: 8, part: 1.3, pos: true } };
export const Q = { ...NIV.alta };
let r, sol, hemi;
export const Render = {
  async inicia() {
    const cv = document.getElementById('tela'); r = J.render = new THREE.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance', stencil: false }); r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.AgXToneMapping; r.toneMappingExposure = 1.15; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.info.autoReset = false;
    J.cena = new THREE.Scene(); J.camera = new THREE.PerspectiveCamera(55, 2, .05, 300); J.camera.rotation.order = 'YXZ'; J.cena.add(J.camera); this.nivel(); this.tamanho(); E.on('tela', () => this.tamanho()); E.on('qualidade', () => this.nivel());
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); this.perdeu = true; }); cv.addEventListener('webglcontextrestored', () => location.reload());
  },
  nivel() { let n = J.q.get('q') || J.op.qualidade; if (n === 'auto') n = toque ? (navigator.hardwareConcurrency >= 6 ? 'alta' : 'media') : 'alta'; J.qual = n; Object.assign(Q, NIV[n]); if (sol) { sol.castShadow = !!Q.sombra; if (Q.sombra) { sol.shadow.mapSize.set(Q.sombra, Q.sombra); sol.shadow.map?.dispose(); sol.shadow.map = null; } } this.tamanho(); E.emit('nivel', Q); },
  esc: 1, // escala dinamica (otimizacao mexe)
  tamanho() { if (!r || !J.camera) return; const dpr = Math.min(devicePixelRatio || 1, 3), alvo = Math.min(dpr, 1080 / T.h) * Q.esc * this.esc; r.setPixelRatio(alvo); r.setSize(T.w, T.h, false); J.camera.aspect = T.w / T.h; J.camera.updateProjectionMatrix(); },
  async ambiente() { const s = J.cena; s.background = new THREE.Color('#aebfca'); s.fog = new THREE.Fog('#b9c5cb', 30, 140); hemi = new THREE.HemisphereLight('#cfe0ef', '#6d6558', 1.5); sol = new THREE.DirectionalLight('#fff0d6', 3.4); sol.castShadow = !!Q.sombra; sol.shadow.mapSize.set(Q.sombra || 512, Q.sombra || 512); const c = sol.shadow.camera; c.left = c.bottom = -26; c.right = c.top = 26; c.near = 1; c.far = 110; sol.shadow.bias = -.0004; sol.shadow.normalBias = .03; s.add(hemi, sol, sol.target); },
  passo() { if (sol) { const p = J.camera.position; sol.target.position.set(Math.round(p.x / 2) * 2, 0, Math.round(p.z / 2) * 2); sol.position.copy(sol.target.position).addScaledVector(Mundo.sol, 60); } },
  desenha() { if (this.perdeu) return; r.info.reset(); r.render(J.cena, J.camera); }
};
