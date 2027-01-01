/* Marcas que ficam na superficie: bala, queimado de explosao, respingo. Dono: mz-efeitos (diretor).
   Marcas.poe(p, n, tipo, tam, giro) · Marcas.limpa(). Um so desenho para todas; a mais velha da lugar a nova. So visual, igual para todos os perfis (muda so a quantidade). */
import * as THREE from 'three';
import { E, J, V, rnd, um } from './base.js';
import { Q } from './render.js';
import { Mundo } from './mundo.js';
import { Sonda, leve } from './skins.js';
import { textura } from './carrega.js';
const MAX = 128, TIPO = { concreto: [0, 4], metal: [4, 2], madeira: [6, 2], tijolo: [8, 2], vidro: [10, 2], terra: [12, 1], areia: [12, 1], tecido: [13, 1], queimado: [14, 1], sangue: [15, 1] };
export const VIDA = 45;
const VERT = /* glsl */`
attribute vec4 iP, iN, iL; attribute vec4 iE; uniform float uT; varying vec2 vU; varying vec3 vN, vA, vP; varying float vF, vS; flat varying vec2 vG;
#include <common>
#include <fog_pars_vertex>
void main() {
  vec3 n = iN.xyz, u = abs(n.y) > .85 ? vec3(0., 0., 1.) : vec3(0., 1., 0.), x = normalize(cross(u, n)), y = cross(n, x); float c = cos(iN.w), s = sin(iN.w); vec3 X = x * c + y * s, Y = y * c - x * s;
  vec3 w = iP.xyz + (X * position.x + Y * position.y) * iP.w * .5 + n * .004; vP = w; vN = n; vA = iL.rgb; vS = iL.a; vF = smoothstep(0., .02, uT - iE.y + .021) * smoothstep(0., 3., iE.y + iE.z - uT); vG = vec2(c, s);
  vec2 q = vec2(mod(iE.x, 4.), floor(iE.x / 4. + .01)); vU = (q + vec2(position.x, -position.y) * .49 + .5) / 4.; if (vF <= 0.) w = vec3(0.);
  vec4 mvPosition = viewMatrix * vec4(w, 1.); gl_Position = projectionMatrix * mvPosition;
#include <fog_vertex>
}`, FRAG = /* glsl */`
#include <common>
#include <fog_pars_fragment>
#include <lights_pars_begin>
uniform sampler2D tCor, tNor; uniform vec3 uSol; varying vec2 vU; varying vec3 vN, vA, vP; varying float vF, vS; flat varying vec2 vG;
void main() {
  vec4 t = texture2D(tCor, vU); float a = t.a * vF; if (a < .01) discard; vec3 N = normalize(vN);
#ifndef LEVE
  vec2 r = texture2D(tNor, vU).rg * 2. - 1.; vec3 u = abs(N.y) > .85 ? vec3(0., 0., 1.) : vec3(0., 1., 0.), x = normalize(cross(u, N)), y = cross(N, x), X = x * vG.x + y * vG.y, Y = y * vG.x - x * vG.y, M = normalize(N + (X * r.x + Y * r.y) * 1.25);
#else
  vec3 M = N;
#endif
  vec3 cd = normalize(vec3(uSol.x, 1.1, uSol.z)); vec3 cor = t.rgb * vA * 1.8 * max(.25, 1. + (dot(M, cd) - dot(N, cd)) * .85);
#if NUM_DIR_LIGHTS > 0
  cor += t.rgb * directionalLights[0].color * RECIPROCAL_PI * vS * max(0., dot(M, uSol)) * step(0., dot(N, uSol));
#endif
  gl_FragColor = vec4(cor, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;
let g, m, prox = 0, raios = 0; const A = {}, luz = Sonda.novo(), q1 = V(), q2 = V(), tx = V(), ty = V(), nn = V(), pp = V();
/* a marca cabe na superficie? Confere 4 pontas; sem apoio, encolhe ate so o furo */
function apoio(p, n, tam) {
  if (raios > 16) return tam; tx.set(0, 1, 0); if (Math.abs(n.y) > .85) tx.set(0, 0, 1); ty.crossVectors(tx, n).normalize(); tx.crossVectors(n, ty); nn.copy(n).negate();
  for (let k = 0; k < 3; k++) { const r = tam * .36; let ok = true; for (let i = 0; i < 4 && ok; i++) { q1.copy(p).addScaledVector(n, .06).addScaledVector(i < 2 ? tx : ty, i & 1 ? r : -r); raios++; const h = Mundo.raio(q1, nn, .1); ok = !!h && h.n.dot(n) > .9; } if (ok) return tam; tam *= .62; } return tam;
}
export const Marcas = {
  n: 0,
  async inicia() {
    const [cor, nor] = await Promise.all([textura('dados/efeitos/marcas.ktx2', { srgb: true, aniso: 4 }), textura('dados/efeitos/marcas_n.ktx2')]);
    g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); for (const k of ['iP', 'iN', 'iL', 'iE']) { A[k] = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, A[k]); } for (let i = 0; i < MAX; i++) A.iE.array[i * 4 + 1] = -1e4; g.instanceCount = 1;
    m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, lights: true, fog: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, defines: leve() ? { LEVE: 1 } : {}, uniforms: { ...THREE.UniformsUtils.merge([THREE.UniformsLib.lights, THREE.UniformsLib.fog]), tCor: { value: cor }, tNor: { value: nor }, uT: { value: 0 }, uSol: { value: Mundo.sol } } });
    const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 2; J.cena.add(o); E.on('nivel', () => { const l = leve(); if (l !== 'LEVE' in m.defines) { if (l) m.defines.LEVE = 1; else delete m.defines.LEVE; m.needsUpdate = true; } });
  },
  poe(p, n, tipo, tam, giro = tipo === 'madeira' && Math.abs(n.y) < .8 ? rnd(-.08, .08) : rnd(6.283)) {
    if (!m) return; const c = TIPO[tipo]; if (!c) return; tam = apoio(p, n, tam); const lim = Math.round(MAX * Math.min(1, .35 + Q.part * .65)), i = prox++ % lim, k = i * 4; Sonda.em(pp.copy(p).addScaledVector(n, .15), luz); let r = 0, gg = 0, b = 0; const w = [n.x, n.y, n.z];
    for (let e = 0; e < 3; e++) { const q = w[e] * w[e], o = (e * 2 + (w[e] > 0 ? 0 : 1)) * 3; r += q * luz.amb[o]; gg += q * luz.amb[o + 1]; b += q * luz.amb[o + 2]; }
    A.iP.array.set([p.x, p.y, p.z, tam], k); A.iN.array.set([n.x, n.y, n.z, giro], k); A.iL.array.set([r, gg, b, luz.sol], k); A.iE.array.set([c[0] + um(c[1]), J.t, VIDA, 0], k); for (const x in A) { A[x].addUpdateRange(k, 4); A[x].needsUpdate = true; } this.n = Math.min(lim, Math.max(this.n, i + 1)); g.instanceCount = this.n;
  },
  limpa() { if (!m) return; for (let i = 0; i < MAX; i++) A.iE.array[i * 4 + 1] = -1e4; A.iE.clearUpdateRanges(); A.iE.needsUpdate = true; this.n = prox = 0; g.instanceCount = 1; },
  passo() { raios = 0; if (m) m.uniforms.uT.value = J.t; }
};
E.on('nivel', () => Marcas.limpa());
