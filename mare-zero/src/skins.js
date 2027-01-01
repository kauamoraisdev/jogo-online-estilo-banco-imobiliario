/* Armas: arquivo -> geometria, material e acabamento (colecoes). Dono: mz-arte-armas.
   O QUE EXPORTA
   . modeloMundo(arma, skin) -> THREE.Object3D leve (<= 2,5 mil triangulos, 1 chamada de desenho) para soldados, chao e granada no ar. Cano = -Z, cima = +Y, origem = vao da mao direita.
       .userData.pinos = {boca, janela, mira, md, me} (Vector3 no espaco da arma) · .userData.peca(nome, x, y, z, rx, ry, rz) move uma peca movel ('pente', 'ferrolho', 'bomba'...; sem numeros = volta) · .userData.solta() libera.
       Volta na hora: se o arquivo ainda nao chegou, comeca com uma forma simples e troca sozinho. Pega a luz das sondas do mapa sozinho quando e desenhado.
   . vitrine(arma, skin) -> Promise<Object3D>: modelo inteiro de primeira pessoa para o arsenal do menu (tambem Arma1p.vitrine e Arma1p.vitrineFim). Metros, cano -Z, cima +Y, sem maos.
       Usa a primeira DirectionalLight e as PointLights da cena em que estiver; o ambiente e proprio (luz de estudio), .userData.estudio({amb: 6 x [r,g,b], sol}) muda. .userData.solta() quando sair da tela.
   . pegaArma(arma, skin) -> Promise<{geo, tex, pinos, piv}> · materialArma(dados, skin, primeira) · solta(dados): devolve (conta quantos usam). Uso de arma1p.js.
   . Sonda.em(p, alvo) -> luz do lugar: alvo.amb = Float32Array 18 (6 direcoes +x -x +y -y +z -z x RGB linear, irradiancia/pi), alvo.sol 0..1 (dados/mapa/sondas.json, mistura das 8 vizinhas).
   . skinDe(ator, arma) = id do item equipado que pode mesmo ser usado, ou '' (eu: J.op.skins; outros: a.skins).
   Skin so troca material e desenho: medidas, mira, pinos e tempos sao sempre os da arma basica.
   MATERIAL: cada vertice diz a peca movel (_dados.x), o material (_dados.y, tabela MAT) e o eixo da projecao do micro relevo (_dados.z). tMasc = oclusao, quina, fresta, tinta (alfa) · tNor = relevo x (cor) e y (alfa) · tDet = micro relevos repetidos (camadas comuns a tudo).
   Desenho das colecoes = conta no shader em milimetros da propria arma (nitido em qualquer zoom, sem baixar nada). */
import * as THREE from 'three';
import { E, J } from './base.js';
import { gltf, textura } from './carrega.js';
import { json } from './baixa.js';
import { item, podeUsar } from './catalogo.js';
const D = 'dados/armas/';
export const MAT = ['aco', 'alum', 'poli', 'borr', 'niq', 'lat', 'branco', 'amar', 'lente', 'espA', 'espB', 'cartucho', 'cobre', 'furo', 'tecido', 'lamina'];
export const PECA = ['corpo', 'ferrolho', 'pente', 'gatilho', 'cao', 'alavanca', 'seletor', 'bomba', 'tampa', 'bala', 'pino', 'argola', 'talaA', 'talaB'];
export const NP = PECA.length;
/* ===== luz do lugar ===== */
export const Sonda = {
  d: null,
  async carrega() { try { const s = await json('dados/mapa/sondas.json'), b = atob(s.b64), n = b.length, f = new Float32Array(n); for (let i = 0; i < n; i++) { const v = b.charCodeAt(i) / 255; f[i] = i % 19 === 18 ? v : v * v * s.max; } this.d = { ...s, f }; } catch { this.d = null; } },
  novo: () => ({ amb: new Float32Array(18).fill(.4), sol: 1 }),
  em(p, o) {
    const d = this.d; if (!d) return o; const nx = d.n[0], nz = d.n[2], H = d.alturas, f = d.f, a = o.amb; let gx = (p.x - d.origem[0]) / d.passo[0], gz = (p.z - d.origem[2]) / d.passo[2]; gx = Math.max(0, Math.min(nx - 1.001, gx)); gz = Math.max(0, Math.min(nz - 1.001, gz)); const ix = gx | 0, iz = gz | 0, fx = gx - ix, fz = gz - iz, iy = p.y < H[1] ? 0 : 1, fy = Math.max(0, Math.min(1, (p.y - H[iy]) / (H[iy + 1] - H[iy]))); a.fill(0); let sol = 0;
    for (let k = 0; k < 8; k++) { const x = k & 1, y = k >> 1 & 1, z = k >> 2, w = (x ? fx : 1 - fx) * (y ? fy : 1 - fy) * (z ? fz : 1 - fz); if (w < 1e-4) continue; const q = (((iy + y) * nz + iz + z) * nx + ix + x) * 19; for (let i = 0; i < 18; i++) a[i] += f[q + i] * w; sol += f[q + 18] * w; }
    o.sol = sol; return o;
  }
};
/* ===== acabamentos. [r, g, b, metal,  aspereza, camada do micro relevo, repeticoes por metro, forca do relevo,  desgaste 0..1] cores lineares ===== */
const BASE = {
  aco: [.27, .275, .285, .88, .33, 1, 30, .3, .55], alum: [.155, .165, .18, .62, .46, 1, 22, .55, .6], poli: [.050, .053, .058, 0, .52, 2, 30, .8, .22], borr: [.040, .041, .043, 0, .72, 3, 34, 1, .12], niq: [.5, .5, .49, 1, .27, 5, 24, .16, .25], lat: [.72, .5, .2, 1, .27, 4, 30, .1, .1], branco: [.75, .75, .72, 0, .5, 0, 20, 0, 0], amar: [.9, .5, .03, 0, .5, 0, 20, 0, 0], lente: [.01, .025, .03, .2, .06, 0, 20, 0, 0],
  espA: [.205, .218, .236, .78, .38, 1, 22, .45, .75], espB: [.062, .066, .070, 0, .48, 2, 30, .8, .2], cartucho: [.3, .018, .012, 0, .42, 5, 24, .4, .1], cobre: [.72, .33, .16, 1, .32, 4, 30, .1, .1], furo: [.002, .002, .002, 0, .95, 0, 20, 0, 0], tecido: [.03, .034, .032, 0, .92, 7, 30, 1, 0], lamina: [.36, .37, .385, 1, .27, 4, 26, .16, .2]
};
const AZUL = [.009, .033, .082];
export const FAMILIA = {
  'MZ01-A1': { mats: { espA: [.42, .43, .435, 1, .33, 4, 26, .16, .25], aco: [.2, .21, .225, 1, .32, 4, 26, .14, .3], poli: [...AZUL, 0, .5, 2, 30, .8, .15], borr: [.005, .018, .046, 0, .66, 3, 34, 1, .1] }, def: 'VIDRO', zona: 'cais9' },
  'MZ01-A3': { mats: { espA: [.42, .43, .435, 1, .33, 4, 26, .16, .25], aco: [.2, .21, .225, 1, .32, 4, 26, .14, .3], poli: [...AZUL, 0, .5, 2, 30, .8, .15], espB: [...AZUL, 0, .5, 2, 30, .8, .15], borr: [.005, .018, .046, 0, .66, 3, 34, 1, .1] }, def: 'VIDRO', zona: 'serra4' },
  'MZ01-F': { arma: 'prisma', mats: { lamina: [.46, .47, .475, 1, .3, 4, 24, .18, .1], poli: [...AZUL, 0, .5, 2, 30, .7, .1], borr: [.005, .018, .046, 0, .62, 3, 34, 1, .08], aco: [.4, .41, .42, 1, .28, 4, 26, .12, .2], espB: [.03, .12, .11, 0, .2, 0, 20, 0, 0, 1] }, def: 'VIDRO', zona: 'prisma' },
  'MZ02-F': { arma: 'podio', mats: { lamina: [.36, .365, .385, 1, .33, 4, 26, .18, .5], espA: [.055, .058, .064, .35, .34, 6, 60, .9, 0], aco: [.27, .27, .29, 1, .3, 1, 30, .25, .6] }, def: '', zona: '' }
};
export const PALETA = { vidro: [.05, .42, .36] };
export const skinDe = (a, k) => { const id = (a === J.eu ? J.op.skins?.[k] : a?.skins?.[k]) || ''; return id && FAMILIA[id] && (podeUsar(item(id)) || J.q.has('acabamentos')) ? id : ''; }; // ?acabamentos = ver os que ainda nao foram liberados
/* ===== shader ===== */
const VERT = /* glsl */`
attribute vec4 _dados; uniform mat4 uPeca[${NP}]; uniform vec4 uA[16], uB[16], uC[16];
varying vec3 vP, vN, vO, vR; varying vec2 vU, vT; flat varying vec4 fA, fB, fC;
#ifdef MUNDO
attribute vec4 color; varying vec4 vK;
#endif
#ifdef PRIMEIRA
uniform mat4 uProj;
#endif
void main() {
  int p = int(_dados.x * 255. + .5), m = int(_dados.y * 255. + .5); fA = uA[m]; fB = uB[m]; fC = uC[m]; vU = uv; vec3 ex = vec3(position.x, -position.z, position.y); int e = int(_dados.z * 255. + .5); vT = .64 + (e == 0 ? ex.yz : e == 1 ? ex.xz : ex.yx); vO = position * 1000.; vR = normal;
#ifdef MUNDO
  vK = color;
#endif
  vec4 v = modelViewMatrix * (uPeca[p] * vec4(position, 1.)); vN = normalMatrix * (mat3(uPeca[p]) * normal); vP = v.xyz;
#ifdef PRIMEIRA
  gl_Position = uProj * v; gl_Position.z = gl_Position.z * .045 - gl_Position.w * .955; // profundidade so da arma: sempre na frente das paredes
#else
  gl_Position = projectionMatrix * v;
#endif
}`;
/* luz comum a arma e maos: ambiente por 6 direcoes, sol, luzes de ponto, reflexo, sombra de contato por bolas */
export const LUZ = /* glsl */`
#ifndef F0D
#define F0D .04 /* reflexo de frente do que nao e metal; pano usa menos, senao desbota no sol */
#endif
#if defined(VITRINE)
#define GANHO 1.
#elif defined(LEVE)
#define GANHO 1.55
#else
#define GANHO 1.7
#endif
/* o que esta perto do olho recebe um pouco mais de luz de preenchimento: as pecas da arma se separam mesmo na sombra */
#include <common>
#include <lights_pars_begin>
uniform vec3 uAmb[6]; uniform vec3 uSolV; uniform mat3 uVM;
#ifdef CUBO
uniform samplerCube tCubo, tCubo2; uniform float uMixC; uniform vec2 uCL;
#endif
#if BOLAS > 0
uniform vec4 uBola[BOLAS];
#endif
float lumi(vec3 c) { return dot(c, vec3(.25, .65, .1)); }
vec3 amb6(vec3 w) { vec3 q = w * w, c = q.x * (w.x > 0. ? uAmb[0] : uAmb[1]) + q.y * (w.y > 0. ? uAmb[2] : uAmb[3]) + q.z * (w.z > 0. ? uAmb[4] : uAmb[5]); return mix(vec3(lumi(c)), c, .7); } // um pouco menos cor do chao: o metal nao vira marrom
vec3 relevoV(vec3 P, vec3 N, vec2 uv, vec3 t) { vec3 a = dFdx(P), b = dFdy(P); vec2 c = dFdx(uv), d = dFdy(uv); vec3 p = cross(b, N), q = cross(N, a), T = p * c.x + q * d.x, B = p * c.y + q * d.y; float k = max(dot(T, T), dot(B, B)); return k < 1e-24 ? N : normalize((T * t.x + B * t.y) * inversesqrt(k) + N * t.z); }
vec3 desX(vec2 s, float f) { vec2 n = (s * 2. - 1.) * f; return vec3(n, sqrt(max(.05, 1. - dot(n, n)))); }
/* (oclusao, sombra do sol) das bolas da outra parte: mao sobre a arma, arma sobre a mao */
vec2 contato(vec3 P, vec3 N, vec3 L) { vec2 r = vec2(1.);
#if BOLAS > 0
  for (int i = 0; i < BOLAS; i++) { vec3 d = uBola[i].xyz - P; float R = uBola[i].w, l2 = max(dot(d, d), R * R * .8), l = sqrt(l2), h = clamp(dot(N, d) / l * .7 + .3, 0., 1.); r.x *= 1. - .85 * h * min(1., R * R / l2);
#ifndef LEVE
    float t = dot(d, L); if (t > 0.) { float s = sqrt(max(0., dot(d, d) - t * t)); r.y *= 1. - smoothstep(R * 1.25, R * .55, s) * smoothstep(0., R * .8, t); }
#endif
  }
#endif
  return r; }
float dggx(float nh, float a) { float a2 = a * a, d = nh * nh * (a2 - 1.) + 1.; return a2 / (PI * d * d + 1e-7); }
vec3 reflete(vec3 R, float rug) {
#ifdef CUBO
  vec3 q = R; float l = min(6.3, .2 + rug * 6.6); vec3 c = textureLod(tCubo, q, l).rgb; if (uMixC > .01) c = mix(c, textureLod(tCubo2, q, l).rgb, uMixC); return min(c, vec3(8.));
#else
  vec3 c = amb6(R); float l = .05 + rug * .55, h = smoothstep(-l, l, R.y - .10 + .07 * sin(R.x * 4.3 + R.z * 2.1)), f = 1. - .45 * exp(-R.y * R.y / (l * l * .5 + .01)), g = .5 + .5 * sin(R.x * 6. - R.z * 4.) ; return c * mix(.28, 1.55, h) * f * mix(1., .7 + .6 * g, .8 * (1. - rug)); // sem cubo: ceu claro em cima, chao escuro, faixa escura no horizonte e manchas; quanto mais liso, mais nitido
#endif
}
vec3 ilumina(vec3 P, vec3 N, vec3 Ng, vec3 alb, float met, float rug, float oc, float fresta, float verniz, vec3 nV) {
  vec3 V = normalize(-P); float nv = clamp(dot(N, V), .03, 1.); vec3 F0 = mix(vec3(F0D), alb, met), dif = alb * (1. - met), w = uVM * N;
  vec3 dN = fwidth(N); rug = clamp(sqrt(rug * rug + min(.18, dot(dN, dN) * .5)), .07, 1.); // suaviza brilho que cintila
#if NUM_DIR_LIGHTS > 0
  vec3 L = directionalLights[0].direction, Ls = directionalLights[0].color;
#else
  vec3 L = vec3(0., 1., 0.), Ls = vec3(0.);
#endif
  vec2 ct = contato(P, Ng, L); float ao = oc * ct.x; vec3 am = amb6(w) * GANHO; vec3 cor = dif * am * mix(vec3(ao), vec3(1.), dif * .35 * (1. - ao));
  // reflexo do ambiente
  vec3 R = reflect(-V, N); vec4 rr = rug * vec4(-1., -.0275, -.572, .022) + vec4(1., .0425, 1.04, -.04); vec2 ab = vec2(-1.04, 1.04) * (min(rr.x * rr.x, exp2(-9.28 * nv)) * rr.x + rr.y) + rr.zw; float so = clamp(pow(nv + ao, exp2(-16. * rug - 1.)) - 1. + ao, 0., 1.) * mix(1., fresta, .8) * ct.x; vec3 re = reflete(uVM * R, rug); float kc = 1.;
#ifdef CUBO
  kc = clamp(lumi(am + uAmb[2]) * .5 / uCL.x * 1.5, .25, 2.7); re *= kc;
#endif
  cor += re * (F0 * ab.x + ab.y * mix(F0D / .04, 1., met)) * so;
  // sol: visibilidade em tres distancias (manga, luva, cano), a sombra entra pelo cano primeiro
  float z = clamp(-P.z / .85, 0., 1.), sv = z < .5 ? mix(uSolV.x, uSolV.y, z * 2.) : mix(uSolV.y, uSolV.z, z * 2. - 1.), nl = dot(N, L), a = rug * rug;
  if (sv > .002 && nl > 0.) { vec3 H = normalize(L + V); float nh = max(dot(N, H), 0.), lh = max(dot(L, H), 0.), k = a * .5 + .0001; vec3 F = F0 + (mix(F0D / .04, 1., met) - F0) * pow(1. - lh, 5.); float vis = .25 / ((nl * (1. - k) + k) * (nv * (1. - k) + k)); vec3 E = Ls * sv * nl * ct.y * smoothstep(0., .12, dot(Ng, L)) * smoothstep(.15, .6, oc + .12); cor += E * (dif * RECIPROCAL_PI + F * min(24., dggx(nh, a) * vis));
    if (verniz > 0.) cor += E * verniz * .04 * min(40., dggx(max(dot(nV, H), 0.), .02) * .25); }
#if NUM_POINT_LIGHTS > 0
  for (int i = 0; i < NUM_POINT_LIGHTS; i++) { vec3 l = pointLights[i].position - P; float d2 = max(dot(l, l), .02), al = pointLights[i].distance; if (al > 0. && d2 > al * al) continue; l *= inversesqrt(d2); float at = getDistanceAttenuation(sqrt(d2), al, pointLights[i].decay), n2 = max(0., dot(N, l) * .8 + .2); vec3 H = normalize(l + V); cor += min(pointLights[i].color * at, vec3(30.)) * n2 * ao * (dif * RECIPROCAL_PI + F0 * min(6., dggx(max(dot(N, H), 0.), a) * .25)); }
#endif
  if (verniz > 0.) { float f = .04 + .96 * pow(1. - clamp(dot(nV, V), 0., 1.), 5.); cor = cor * (1. - f * verniz) + reflete(uVM * reflect(-V, nV), .04) * kc * f * verniz * ao; }
  return cor; }
`;
/* desenho das colecoes em milimetros da arma. zona() = distancia com sinal ate a borda da faixa de vidro (negativo dentro) */
const FAIXA = 'float faixa(vec2 p, vec2 c, vec2 h, float r, float inc) { p -= c; p.x += p.y * inc; vec2 q = abs(p) - h + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }';
const ZONAS = {
  '': 'float zona(vec3 o, vec3 n) { return 9.; }',
  cais9: FAIXA + /* glsl */`
float zona(vec3 o, vec3 n) { if (abs(n.x) < .75 || o.y < 14.) return 9.; vec2 p = vec2(-o.z, o.y); float d = faixa(p, vec2(57., 18.4), vec2(47., 2.5), .9, .25); d = min(d, faixa(p, vec2(124., 18.4), vec2(15., 2.5), .9, .25)); return min(d, faixa(p, vec2(34., 29.6), vec2(15., 1.5), .7, .25)); }`,
  serra4: FAIXA + /* glsl */`
float zona(vec3 o, vec3 n) { if (abs(n.x) < .7) return 9.; vec2 p = vec2(-o.z, o.y); float d = faixa(p, vec2(7., 41.75), vec2(43., 3.3), 1.2, -.9); if (o.y < 4.) { d = min(d, faixa(p, vec2(132., -92.), vec2(3.0, 40.), 2.2, .155)); d = min(d, faixa(p, vec2(149., -94.), vec2(3.0, 40.), 2.2, .155)); }
  return min(d, faixa(p, vec2(-266., -2.), vec2(4.4, 27.), 2., 0.)); }`,
  prisma: 'float zona(vec3 o, vec3 n) { return 9.; }' // a placa inteira e de vidro (tabela, coluna y)
};
const frag = zona => LUZ + /* glsl */`
precision highp sampler2DArray;
varying vec3 vP, vN, vO, vR; varying vec2 vU, vT; flat varying vec4 fA, fB, fC;
#ifdef MUNDO
varying vec4 vK;
#else
uniform sampler2D tMasc, tNor; uniform sampler2DArray tDet;
#endif
uniform vec3 uVidro; uniform float uVarre;
#ifdef VIDRO
${zona}
#endif
void main() {
#ifdef LENTE
  // lente da mira: escura e com reflexo vista de lado; com o olho no eixo ela some e fica so o reticulo, que acompanha a direcao do olhar (colimado)
  if (fC.z > .5) { vec3 v0 = normalize(-vP), n0 = normalize(vN); float a0 = dot(v0, n0); if (a0 < 0.) { n0 = -n0; a0 = -a0; }
    if (smoothstep(.93, .985, a0) > fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))))) { vec2 r = (v0 - n0 * a0).xy / a0; float w = fwidth(r.x) + fwidth(r.y), l = length(r), k = max(smoothstep(.0026 + w * .5, .0026, l), smoothstep(.0016 + w * .5, .0010, abs(l - .027)) * step(.35, abs(r.x) / l)); k = max(k, smoothstep(.0014 + w * .5, .0008, abs(r.y)) * step(.034, abs(r.x)) * step(abs(r.x), .056)); k = max(k, smoothstep(.0014 + w * .5, .0008, abs(r.x)) * step(.034, r.y) * step(r.y, .056)); if (k < .25) discard; gl_FragColor = vec4(vec3(5., 1.5, .12) * k, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      return; } }
#endif
  vec3 N = normalize(vN), Ng = N, V = normalize(-vP), alb = fA.rgb; float met = fA.a, rug = fB.x, oc = 1., fr = 1., verniz = 0.;
#ifdef MUNDO
  oc = vK.r; { float g = vK.g * fC.x; alb = mix(alb, met > .5 ? vec3(.38, .385, .39) : alb * 2.2 + .02, g * .6); rug = mix(rug, .34, g * .5); }
#else
  vec4 mk = texture2D(tMasc, vU), nn = texture2D(tNor, vU).raga; nn.b = mk.a; oc = mk.r; fr = mk.b;
  vec3 gr = texture(tDet, vec3(vT * 4.7, 0.)).rgb, g2 = texture(tDet, vec3(vT.yx * 11.3 + .37, 0.)).rgb; // manchas, riscos, dedos
  int cam = int(fB.y + .5); vec3 tn = desX(nn.rg, 1.);
  if (cam > 0) { vec3 d = texture(tDet, vec3(vT * fB.z, float(cam))).rgb, dn = desX(d.rg, fB.w); tn = normalize(vec3(tn.xy + dn.xy, tn.z)); float v = d.b - .5; rug *= 1. + v * .35 * fB.w; alb *= 1. + v * (cam == 4 ? .3 : .5) * fB.w;
    if (cam == 6) { alb *= .35 + 1.5 * d.b; rug *= 1.15 - .3 * d.b; } }
  float ti = smoothstep(.35, .65, nn.b); alb = mix(alb, vec3(.42, .43, .42), ti * .8); met *= 1. - ti; rug = mix(rug, .6, ti); // tinta das gravacoes
  // quina gasta: aparece onde a quina e viva e o risco passa; so nas partes que encostam
  float q = mk.g, gs = smoothstep(.62, .95, q * (.55 + .75 * gr.r) + (gr.g - .5) * .55) * fC.x, rs = smoothstep(.72, .97, g2.g) * fC.x * .22, ga = clamp(gs + rs * (met > .5 ? 1. : .5), 0., 1.);
  vec3 cg = met > .5 ? vec3(.40, .40, .405) : alb * 1.9 + .012; alb = mix(alb, cg, ga); rug = mix(rug, met > .5 ? .3 : rug * .8, ga);
  // oleo e dedo no metal, poeira nas frestas
  rug = clamp(rug + (gr.r - .5) * .16 + (g2.b - .5) * .12 * met, .08, 1.); float po = (1. - fr) * .75; alb = mix(alb, vec3(.05, .046, .04), po * .55); met *= 1. - po * .5; rug = mix(rug, .85, po);
#ifndef LEVE
  N = relevoV(vP, N, vU, tn);
#else
  N = relevoV(vP, N, vU, vec3(tn.xy * .7, tn.z));
#endif
#endif
#ifdef VIDRO
  float sd = fC.y > .5 ? -2. : zona(vO, normalize(vR)), aa = max(fwidth(sd), .001), dentro = smoothstep(aa, -aa, sd), aro = smoothstep(aa, -aa, abs(sd + .1) - .32);
  if (dentro > 0.) {
#ifndef LEVE
    // vidro marinho laminado: 3 laminas abaixo da superficie, cada uma vista deslocada pelo angulo (paralaxe), com cor que engrossa
    vec3 dx = dFdx(vO), dy = dFdy(vO), px = dFdx(vP), py = dFdy(vP), vt = -V - Ng * dot(-V, Ng); vt /= max(.35, dot(V, Ng)) * 1.45; float m0 = dot(px, px), m1 = dot(px, py), m2 = dot(py, py), dt = max(m0 * m2 - m1 * m1, 1e-20); vec2 b = vec2(dot(vt, px), dot(vt, py)), k = vec2(b.x * m2 - b.y * m1, b.y * m0 - b.x * m1) / dt; vec3 pas = (dx * k.x + dy * k.y) * .001; // mm na arma por mm de fundo
    vec3 c = vec3(0.), tr = vec3(1.); for (int i = 1; i < 4; i++) { float f = float(i) * .9; vec3 o = vO + pas * f; float s2 = fC.y > .5 ? -2. : zona(o, normalize(vR)); tr *= mix(vec3(1.), uVidro * 1.55 + .1, .5); float ln = smoothstep(.42, .5, abs(fract((o.z * .8 + o.y + float(i) * 4.3) * .034) - .5)), bd = smoothstep(-.1, -.9, s2), nv = .5 + .5 * sin(o.z * .11 + float(i) * 2.1 + sin(o.y * .5 + o.z * .05) * 1.6), bo = smoothstep(.985, 1., sin(o.z * 1.37 + float(i) * 5.) * sin(o.y * 2.3 + o.z * .4 + float(i))); c += tr * (.035 + .42 * ln + .30 * nv * nv + .7 * bo) * bd * uVidro; /* laminas: faixas largas, nevoa e bolhinhas */ c += tr * uVidro * 2.2 * exp(-pow((o.z + uVarre) * .09, 2.)) * step(-900., uVarre) * (.6 + .4 * ln); }
    alb = mix(alb, mix(c, alb * tr, .32), dentro); met *= 1. - dentro; rug = mix(rug, .55, dentro); N = normalize(mix(N, Ng, dentro * .85)); verniz = dentro;
#else
    float fx = .5 + .5 * sin((vO.z + vO.y * .4) * .35), br = smoothstep(.35, 0., abs(fract(vO.z * .012 + vO.y * .03) - .5)); alb = mix(alb, uVidro * (.35 + .35 * fx) + br * .12, dentro); met *= 1. - .7 * dentro; rug = mix(rug, .2, dentro); // versao leve: faixa pintada
#endif
  }
  alb = mix(alb, vec3(.02, .03, .035), aro * .75);
#endif
  gl_FragColor = vec4(min(ilumina(vP, N, Ng, alb, met, rug, oc, fr, verniz, Ng), vec3(40.)), 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
/* uniforms de luz divididos por tudo que esta na mao (arma + bracos) */
const pret = new THREE.CubeTexture();
export const luzMao = { uAmb: { value: Array.from({ length: 6 }, () => new THREE.Color(.4, .4, .4)) }, uSolV: { value: new THREE.Vector3(1, 1, 1) }, uVM: { value: new THREE.Matrix3() }, tCubo: { value: pret }, tCubo2: { value: pret }, uMixC: { value: 0 }, uCL: { value: new THREE.Vector2(.3, .3) }, uProj: { value: new THREE.Matrix4() } };
export const leve = () => J.qual === 'economico' || J.qual === 'competitivo';
let det = null; export const pegaDet = () => det || (det = textura(D + 'detalhe.ktx2', { repete: true, aniso: 2 }).catch(() => null));
const tabela = m => { const A = [], B = [], C = []; for (const k of MAT) { const v = m[k]; A.push(new THREE.Vector4(v[0], v[1], v[2], v[3])); B.push(new THREE.Vector4(v[4], v[5], v[6], v[7])); C.push(new THREE.Vector4(v[8], v[9] || 0, k === 'lente' ? 1 : 0, 0)); /* y = 1: a peca inteira e de vidro; z = 1: lente */ } return { uA: { value: A }, uB: { value: B }, uC: { value: C } }; };
const todos = new Set();
/* acerta as chaves do material para o perfil atual */
export function perfilMat(m) { const d = m.defines, l = leve(), c = !l && !d.MUNDO && !d.VITRINE && luzMao.tCubo.value !== pret; let mudou = false; const poe = (k, v) => { if ((k in d) !== v) { if (v) d[k] = 1; else delete d[k]; mudou = true; } }; poe('LEVE', l); poe('CUBO', c); const b = d.MUNDO || d.VITRINE ? 0 : l ? 4 : 8; if (d.BOLAS !== b) { d.BOLAS = b; mudou = true; } if (mudou) m.needsUpdate = true; }
export const refazPerfil = () => { for (const m of todos) perfilMat(m); }; E.on('nivel', refazPerfil);
export function novoMat({ vert, frag, uniforms, defines = {}, lado = THREE.FrontSide }) { const m = new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: frag, lights: true, side: lado, defines: { BOLAS: 8, ...defines }, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.lights), ...uniforms } }); todos.add(m); m.addEventListener('dispose', () => todos.delete(m)); perfilMat(m); return m; }
export const bolas = () => ({ value: Array.from({ length: 8 }, () => new THREE.Vector4(0, -9, 0, .01)) });
const LUNETAS = ['farol8', 'arco', 'vigia'];
export async function materialArma(d, skin, primeira = true) {
  const f = FAMILIA[skin], t = await pegaDet(), u = { ...luzMao, ...tabela({ ...BASE, ...d.mats, ...f?.mats }), uPeca: { value: Array.from({ length: NP }, () => new THREE.Matrix4()) }, tMasc: { value: d.tex.masc }, tNor: { value: d.tex.nor }, tDet: { value: t }, uVidro: { value: new THREE.Color(...PALETA.vidro) }, uVarre: { value: -9999 }, uBola: bolas() };
  const def = {}; def[primeira ? 'PRIMEIRA' : 'VITRINE'] = 1; if (f?.def) def[f.def] = 1; if (primeira && LUNETAS.includes(d.nome)) def.LENTE = 1; return novoMat({ vert: VERT, frag: frag(ZONAS[f?.zona || '']), uniforms: u, defines: def });
}
/* ===== arquivos ===== */
const cache = new Map(); export const arqDe = (arma, skin) => FAMILIA[skin]?.arma || arma;
/* geometria do GLB (quantizada, com escala no no) -> metros em Float32 */
const escUv = (g, k) => { const u = g.attributes.uv; if (k && u) { for (let i = 0; i < u.count; i++) u.setXY(i, Math.min(1, u.getX(i) * k), Math.min(1, u.getY(i) * k)); u.needsUpdate = true; } return g; }; // a textura vem com 12 bits uteis
export function geoDe(o) { o.updateWorldMatrix(true, false); const g = o.geometry, p = g.attributes.position, n = p.count, f = new Float32Array(n * 3), v = new THREE.Vector3(); for (let i = 0; i < n; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); f[i * 3] = v.x; f[i * 3 + 1] = v.y; f[i * 3 + 2] = v.z; } g.setAttribute('position', new THREE.BufferAttribute(f, 3)); g.computeBoundingBox(); g.computeBoundingSphere(); return g; }
export const vet = o => Object.fromEntries(Object.entries(o || {}).map(([k, v]) => [k, new THREE.Vector3(v[0], v[2], -v[1])])); // Blender -> three
const extras = (r, o) => Object.assign({}, r.scene.userData, o.parent?.userData, o.userData, o.geometry.userData);
/* o arsenal guarda as 3 ultimas armas vistas, para voltar sem piscar */
const vistas = []; const guardaVista = d => { vistas.push(d); if (vistas.length > 3) solta(vistas.shift()); };
export function pegaArma(arma, skin = '') {
  const n = arqDe(arma, skin); let e = cache.get(n); if (!e) { cache.set(n, e = { uso: 0, p: null }); e.p = gltf(D + n + '.glb').then(r => { let o = null; r.scene.traverse(x => { if (x.isMesh && !o) o = x; }); const x = extras(r, o), m = o.material, d = { nome: n, geo: escUv(geoDe(o), x.uvk), tex: { nor: m.normalMap, masc: m.aoMap }, pinos: vet(x.pinos), piv: vet(x.piv), info: x.info || {}, mats: x.mats || {} }; for (const t of [d.tex.nor, d.tex.masc]) if (t) { t.colorSpace = THREE.NoColorSpace; t.anisotropy = leve() ? 1 : 4; } m.dispose(); d.e = e; return d; }).catch(x => { cache.delete(n); throw x; }); } e.uso++; return e.p;
}
/* cada pegaArma conta um uso; solta(dados) devolve. So sai da memoria quando ninguem mais usa: a arma comum e a com aparencia dividem o mesmo arquivo */
export function solta(d) { const e = d?.e; if (!e || --e.uso > 0) return; if (cache.get(d.nome) === e) cache.delete(d.nome); d.geo.dispose(); for (const t of [d.tex.nor, d.tex.masc]) if (t) { t.userData.fora = true; t.dispose(); } }
/* ===== terceira pessoa ===== */
let mundo = null, geoCaixa = null; const matsM = new Map(), tmpS = Sonda.novo(), tmpV = new THREE.Vector3(), tmpM = new THREE.Matrix4(), tmpE = new THREE.Euler();
export const pegaMundo = () => mundo || (mundo = gltf(D + 'mundo.glb').then(r => { const o = {}; r.scene.traverse(x => { if (x.isMesh) { const u = extras(r, x); o[u.arma || x.name] = { geo: geoDe(x), pinos: vet(u.pinos), piv: vet(u.piv) }; } }); return o; }).catch(() => null));
function matMundo(skin) { if (!matsM.has(skin)) { const f = FAMILIA[skin]; matsM.set(skin, novoMat({ vert: VERT, frag: frag(ZONAS[f?.zona || '']), defines: { MUNDO: 1, ...(f?.def ? { [f.def]: 1 } : {}) }, uniforms: { ...tabela({ ...BASE, ...f?.mats }), uAmb: { value: Array.from({ length: 6 }, () => new THREE.Color(.4, .4, .4)) }, uSolV: { value: new THREE.Vector3(1, 1, 1) }, uVM: { value: new THREE.Matrix3() }, uPeca: { value: Array.from({ length: NP }, () => new THREE.Matrix4()) }, uVidro: { value: new THREE.Color(...PALETA.vidro) }, uVarre: { value: -9999 } } })); } return matsM.get(skin); }
export function modeloMundo(arma, skin = '') {
  const g = new THREE.Group(), u = g.userData, mov = new Map(); u.arma = arma; u.skin = skin; u.piv = {}; u.pinos = { boca: new THREE.Vector3(0, .03, -.6), janela: new THREE.Vector3(.02, .04, -.08), mira: new THREE.Vector3(0, .08, -.02), md: new THREE.Vector3(), me: new THREE.Vector3(0, 0, -.3) };
  if (!geoCaixa) { geoCaixa = new THREE.BoxGeometry(.04, .07, .62); geoCaixa.translate(0, .02, -.2); const n = geoCaixa.attributes.position.count; geoCaixa.setAttribute('_dados', new THREE.BufferAttribute(new Uint8Array(n * 4).map((_, i) => i % 4 === 1 ? 1 : 0), 4, true)); geoCaixa.setAttribute('uv1', geoCaixa.attributes.uv); geoCaixa.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(n * 4).map((_, i) => i % 4 === 1 ? 0 : 255), 4, true)); }
  const m = new THREE.Mesh(geoCaixa, matMundo(skin)); m.castShadow = true; g.add(m);
  m.onBeforeRender = (r, s, cam) => { const U = m.material.uniforms; tmpV.setFromMatrixPosition(m.matrixWorld); Sonda.em(tmpV, tmpS); for (let i = 0; i < 6; i++) U.uAmb.value[i].setRGB(tmpS.amb[i * 3], tmpS.amb[i * 3 + 1], tmpS.amb[i * 3 + 2]); U.uSolV.value.setScalar(tmpS.sol); U.uVM.value.setFromMatrix4(cam.matrixWorld); for (let i = 0; i < NP; i++) { const q = mov.get(i); if (q) U.uPeca.value[i].copy(q); else U.uPeca.value[i].identity(); } m.material.uniformsNeedUpdate = true; };
  u.peca = (n, x, y, z, rx = 0, ry = 0, rz = 0) => { const i = PECA.indexOf(n); if (i < 0) return; if (x === undefined) { mov.delete(i); return; } let q = mov.get(i); if (!q) mov.set(i, q = new THREE.Matrix4()); const p = u.piv[n]; q.makeRotationFromEuler(tmpE.set(rx, ry, rz)); if (p) { tmpM.makeTranslation(-p.x, -p.y, -p.z); q.multiply(tmpM); q.elements[12] += p.x + x; q.elements[13] += p.y + y; q.elements[14] += p.z + z; } else q.setPosition(x, y, z); };
  u.solta = () => { g.removeFromParent(); mov.clear(); };
  u.pronto = pegaMundo().then(o => { const d = o?.[arqDe(arma, skin)] || o?.[arma]; if (d) { m.geometry = d.geo; Object.assign(u.pinos, d.pinos); u.piv = d.piv; } return g; }); return g;
}
/* ===== arsenal do menu ===== */
export async function vitrine(arma, skin) {
  skin ||= ''; const d = await pegaArma(arma, skin), mat = await materialArma(d, skin, false), g = new THREE.Group(), m = new THREE.Mesh(d.geo, mat), u = g.userData, amb = Array.from({ length: 6 }, () => new THREE.Color()); g.add(m); mat.uniforms.uAmb = { value: amb }; mat.uniforms.uSolV = { value: new THREE.Vector3(1, 1, 1) }; mat.uniforms.uVM = { value: new THREE.Matrix3() }; u.mat = mat; u.pinos = d.pinos; u.piv = d.piv; u.arma = arma; u.skin = skin;
  u.estudio = ({ amb: a, sol = 1 } = {}) => { const q = a || [[.5, .55, .6], [.35, .36, .38], [1.1, 1.12, 1.15], [.1, .1, .11], [.55, .55, .56], [.4, .42, .46]]; q.forEach((v, i) => amb[i].setRGB(...v)); mat.uniforms.uSolV.value.setScalar(sol); }; u.estudio();
  m.onBeforeRender = (r, s, cam) => mat.uniforms.uVM.value.setFromMatrix4(cam.matrixWorld); u.solta = () => { u.solta = () => {}; g.removeFromParent(); mat.dispose(); guardaVista(d); }; if (d.piv.bala) mat.uniforms.uPeca.value[PECA.indexOf('bala')].makeScale(0, 0, 0); return g;
}
export const pronto = () => Promise.all([Sonda.carrega(), pegaDet(), pegaMundo()]);
