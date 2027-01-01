/* Acabamento da imagem por perfil. Dono: mz-arte-luz.
   Economico e Competitivo: NADA daqui roda (o jogo desenha direto na tela, zero passe extra).
   Equilibrado: 1 passe, so serrilhado suavizado (FXAA). Alto e Qualidade maxima: serrilhado, brilho do que e muito claro (5 passes pequenos) e nitidez, tudo somado em 1 passe final.
   Como os materiais nao mudam: o alvo e marcado como "isXRRenderTarget" com cor sRGB guardada em RGBA8. Para o three isso quer dizer "trate como se fosse a tela": tom, exposicao (ajuste de brilho) e neblina ja saem prontos de cada material, com o MESMO programa do desenho direto.
     Por isso trocar de perfil nao recompila nada, a cor e igual em todos os perfis e o alvo gasta 4 bytes por ponto em vez de 8.
   So com opcao (tudo desligado por padrao): J.op.grao (granulado) e J.op.aberra (aberracao cromatica). Desfoque de movimento nao existe no jogo.
   Pos.poe({aa: 0 | 'fxaa' | 2 | 4 (amostras), bloom: 0..1, nitidez: 0..1, passos: alcance da busca do FXAA, forca: 0..1 (quanto o FXAA mexe na borda; menos = soldado longe com mais contraste), suave: 0..1 (borra tambem o ponto solto)}, largura, altura) · Pos.desenha(r, cena, camera) · Pos.conta() = {passes, bytes, alvos}. */
import * as THREE from 'three';
import { J } from './base.js';
const VERT = 'varying vec2 vU; void main() { vU = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }';
/* o que e claro de verdade: quase branco na tela (no AgX so chega la o que tem varias vezes a luz de uma parede branca no sol) */
const CLARO = /* glsl */`
varying vec2 vU; uniform sampler2D tA; uniform vec2 uP;
vec4 um(vec2 u) { vec3 c = texture2D(tA, u).rgb; float m = max(c.r, max(c.g, c.b)), l = dot(c, vec3(.3, .6, .1)), k = smoothstep(.93, 1., m) * smoothstep(.87, .985, l); return vec4(c * k, 1.) / (1. + l); }
void main() { vec4 s = um(vU + uP * vec2(-1., -1.)) + um(vU + uP * vec2(1., -1.)) + um(vU + uP * vec2(-1., 1.)) + um(vU + uP); gl_FragColor = vec4(s.rgb / s.a, 1.); }`;
const DESCE = 'varying vec2 vU; uniform sampler2D tA; uniform vec2 uP; void main() { vec3 c = texture2D(tA, vU).rgb * 4.; c += texture2D(tA, vU + uP * vec2(-1., -1.)).rgb + texture2D(tA, vU + uP * vec2(1., -1.)).rgb + texture2D(tA, vU + uP * vec2(-1., 1.)).rgb + texture2D(tA, vU + uP).rgb; gl_FragColor = vec4(c / 8., 1.); }';
const SOBE = 'varying vec2 vU; uniform sampler2D tA; uniform vec2 uP; void main() { vec3 c = (texture2D(tA, vU + uP * vec2(-1., -1.)).rgb + texture2D(tA, vU + uP * vec2(1., -1.)).rgb + texture2D(tA, vU + uP * vec2(-1., 1.)).rgb + texture2D(tA, vU + uP).rgb) * 2.; c += texture2D(tA, vU + uP * vec2(-2., 0.)).rgb + texture2D(tA, vU + uP * vec2(2., 0.)).rgb + texture2D(tA, vU + uP * vec2(0., -2.)).rgb + texture2D(tA, vU + uP * vec2(0., 2.)).rgb; gl_FragColor = vec4(c / 12., 1.); }';
const FINAL = /* glsl */`
varying vec2 vU; uniform sampler2D tA, tB; uniform vec2 uP; uniform float uBrilho, uNit, uTempo;
float L(vec3 c) { return dot(c, vec3(.299, .587, .114)); }
#define LE(u) texture2D(tA, u).rgb
void main() {
  vec3 c = LE(vU);
#if defined(FXAA) || defined(NITIDEZ)
  vec3 n = LE(vU + vec2(0., uP.y)), s = LE(vU - vec2(0., uP.y)), e = LE(vU + vec2(uP.x, 0.)), w = LE(vU - vec2(uP.x, 0.)); float lc = L(c), ln = L(n), ls = L(s), le = L(e), lw = L(w), mx = max(lc, max(max(ln, ls), max(le, lw))), mn = min(lc, min(min(ln, ls), min(le, lw))), ct = mx - mn;
#endif
#ifdef FXAA
  // serrilhado: acha o sentido da borda, anda por ela ate as pontas e le a cor deslocada menos de meio ponto; o que nao e borda sai sem mudar
  if (ct > max(.045, mx * .125)) {
    float nw = L(LE(vU + uP * vec2(-1., 1.))), ne = L(LE(vU + uP)), sw = L(LE(vU - uP)), se = L(LE(vU + uP * vec2(1., -1.)));
    bool hz = abs(nw + sw - 2. * lw) + abs(ne + se - 2. * le) + 2. * abs(ln + ls - 2. * lc) >= abs(nw + ne - 2. * ln) + abs(sw + se - 2. * ls) + 2. * abs(lw + le - 2. * lc);
    float a = hz ? ls : lw, b = hz ? ln : le, ga = abs(a - lc), gb = abs(b - lc), g = max(ga, gb) * .25, ps = hz ? uP.y : uP.x, lm; if (ga >= gb) { ps = -ps; lm = .5 * (a + lc); } else lm = .5 * (b + lc);
    vec2 o = vU + (hz ? vec2(0., ps * .5) : vec2(ps * .5, 0.)), st = hz ? vec2(uP.x, 0.) : vec2(0., uP.y), p1 = o - st, p2 = o + st; float d1 = L(LE(p1)) - lm, d2 = L(LE(p2)) - lm, k = 1.5; bool f1 = abs(d1) >= g, f2 = abs(d2) >= g;
    for (int i = 0; i < PASSOS; i++) { if (f1 && f2) break; if (!f1) { p1 -= st * k; d1 = L(LE(p1)) - lm; f1 = abs(d1) >= g; } if (!f2) { p2 += st * k; d2 = L(LE(p2)) - lm; f2 = abs(d2) >= g; } k = min(k + .75, 4.); }
    float t1 = hz ? vU.x - p1.x : vU.y - p1.y, t2 = hz ? p2.x - vU.x : p2.y - vU.y, t = min(t1, t2) / (t1 + t2); bool certo = ((t1 < t2 ? d1 : d2) < 0.) != (lc - lm < 0.);
    float sub = clamp(abs((2. * (ln + ls + le + lw) + nw + ne + sw + se) / 12. - lc) / ct, 0., 1.); sub = sub * sub * (3. - 2. * sub); float q = max(certo ? .5 - t : 0., sub * sub * SUAVE) * FORCA; c = LE(vU + (hz ? vec2(0., q * ps) : vec2(q * ps, 0.)));
  }
#endif
#ifdef NITIDEZ
  // nitidez: realca o detalhe fraco, larga a borda forte (sem aureola) e nunca passa do mais claro/escuro em volta
  { float k = uNit * (1. - smoothstep(.12, .5, ct)) * smoothstep(.004, .03, ct); vec3 d = c * 4. - n - s - e - w; c = clamp(c + d * k, min(c, min(min(n, s), min(e, w))), max(c, max(max(n, s), max(e, w)))); }
#endif
#ifdef ABERRA
  { vec2 r = (vU - .5) * dot(vU - .5, vU - .5) * .012; c.r = LE(vU - r).r; c.b = LE(vU + r).b; }
#endif
#ifdef BRILHO
  { vec3 b = texture2D(tB, vU).rgb * uBrilho; c = 1. - (1. - c) * (1. - min(b, .6)); }
#endif
#ifdef GRAO
  c += (fract(sin(dot(gl_FragCoord.xy + fract(uTempo) * 61., vec2(12.9898, 78.233))) * 43758.5453) - .5) * .035 * (1. - L(c) * .6);
#endif
#ifdef BRILHO
  c += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5) / 255.;
#endif
  gl_FragColor = vec4(c, 1.);
}`;
const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); const quad = new THREE.Mesh(tri), cam = new THREE.Camera(); quad.frustumCulled = false;
const mat = (frag, soma) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: frag, depthTest: false, depthWrite: false, toneMapped: false, ...(soma ? { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor } : {}), uniforms: { tA: { value: null }, tB: { value: null }, uP: { value: new THREE.Vector2() }, uBrilho: { value: 0 }, uNit: { value: 0 }, uTempo: { value: 0 } } });
let alvo = null, bl = [], M = null, cfg = null, W = 0, H = 0, passes = 0;
const passe = (r, m, tex, para, px, py) => { m.uniforms.tA.value = tex; m.uniforms.uP.value.set(px, py); quad.material = m; r.setRenderTarget(para); r.render(quad, cam); passes++; };
const chaves = () => [cfg.aa === 'fxaa' || cfg.fxaa ? 'FXAA' : '', cfg.nitidez ? 'NITIDEZ' : '', cfg.bloom ? 'BRILHO' : '', J.op.grao ? 'GRAO' : '', J.op.aberra ? 'ABERRA' : ''].filter(Boolean);
export const Pos = {
  get liga() { return !!cfg; },
  poe(c, w, h) {
    const quer = c && (c.aa || c.bloom || c.nitidez) ? c : null, am = quer && typeof quer.aa === 'number' ? quer.aa : 0; if (!quer) { this.solta(); return; }
    if (!alvo || W !== w || H !== h || alvo.samples !== am || !!quer.bloom !== bl.length > 0) {
      this.solta(); W = w; H = h; alvo = new THREE.WebGLRenderTarget(w, h, { samples: am, depthBuffer: true, stencilBuffer: false, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, internalFormat: 'RGBA8', colorSpace: THREE.SRGBColorSpace, resolveDepthBuffer: false }); alvo.isXRRenderTarget = true;
      if (quer.bloom) for (const d of [4, 8, 16]) bl.push(new THREE.WebGLRenderTarget(Math.max(1, Math.ceil(w / d)), Math.max(1, Math.ceil(h / d)), { depthBuffer: false, stencilBuffer: false, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }));
    }
    cfg = quer; M ||= { claro: mat(CLARO), desce: mat(DESCE), sobe: mat(SOBE, true), fim: new Map() };
  },
  desenha(r, cena, camera) {
    passes = 0; if (!cfg) { r.render(cena, camera); return; }
    r.setRenderTarget(alvo); r.render(cena, camera); const T = alvo.texture, tam = (t, k = 1) => [k / t.width, k / t.height];
    if (cfg.bloom) { passe(r, M.claro, T, bl[0], 1 / W, 1 / H); passe(r, M.desce, bl[0].texture, bl[1], ...tam(bl[0])); passe(r, M.desce, bl[1].texture, bl[2], ...tam(bl[1])); const ac = r.autoClear; r.autoClear = false; passe(r, M.sobe, bl[2].texture, bl[1], ...tam(bl[2], .5)); passe(r, M.sobe, bl[1].texture, bl[0], ...tam(bl[1], .5)); r.autoClear = ac; }
    const k = chaves(), id = [k.join(), cfg.passos || 5, cfg.suave || 0, cfg.forca || 1].join('/'); let m = M.fim.get(id); if (!m) { m = mat(FINAL); for (const x of k) m.defines[x] = 1; m.defines.PASSOS = cfg.passos || 5; m.defines.SUAVE = (cfg.suave || 0).toFixed(2); m.defines.FORCA = (cfg.forca || 1).toFixed(2); M.fim.set(id, m); }
    const u = m.uniforms; u.tB.value = bl[0]?.texture || null; u.uBrilho.value = cfg.bloom || 0; u.uNit.value = cfg.nitidez || 0; u.uTempo.value = J.t; passe(r, m, T, null, 1 / W, 1 / H);
  },
  /* passes extras do ultimo quadro e memoria dos alvos (o que o three pede ao aparelho: cor e profundidade com amostras + cor e profundidade simples) */
  conta() { const px = W * H, am = alvo?.samples || 0; return { passes: cfg ? passes : 0, bytes: alvo ? px * 8 + px * 8 * am + bl.reduce((s, t) => s + t.width * t.height * 4, 0) : 0, alvos: (alvo ? 1 : 0) + bl.length, tam: [W, H], amostras: am }; },
  solta() { alvo?.dispose(); for (const t of bl) t.dispose(); alvo = null; bl = []; cfg = null; W = H = 0; }
};
