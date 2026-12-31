/* Terminal Bruma: materiais, luz assada, chao molhado e reflexos. mundo.js chama Mapa.monta(cena do visual.glb, mapa.json) logo depois de carregar. Dono: mz-mapa.
   Arquivos (feitos por blender/mapa*.py) em dados/mapa: visual.glb, chao_c/n + parede_c/n (ladrilhos em camadas), detalhe, decalques_c, props_c/n, grade_c, luz_0/1 e mascara_0/1.

   LUZ — leia antes de mexer em render.js / luz.js:
   . O mapa NAO usa HemisphereLight/AmbientLight. Cor = albedo x (assado x uLuz + sol x N.L x VISIBILIDADE ASSADA x sombra em tempo real).
     "assado" = irradiancia/pi de ceu, luminarias e rebatidas (inclusive a rebatida do sol), SEM o sol direto.  luz_N.ktx2: RGB = raiz(assado/2), A = visibilidade do sol (0..1).
   . O sol e a primeira DirectionalLight da cena (cor x intensidade; o assado foi feito com '#fff0d6' x 3.4 e direcao dados.sol). A sombra dela so escurece a parte do sol, entao nao ha sombra dupla.
   . As malhas do mapa ficam com castShadow = false (a sombra delas ja esta assada). So soldados, armas e objetos soltos devem ter castShadow = true.
   . PointLight (clarao de tiro, explosao) funciona no mapa: ate as que existirem na cena (sem sombra). Neblina e tom de cor sao os da cena/renderer.
   . Exposicao: o conjunto foi acertado com AgX, toneMappingExposure 1.15 e uLuz 1.8 (sombra legivel em tela pequena, nada estourado). Se mudar a exposicao, compense em Mapa.uniforms.uLuz.value.
   . Ceu usado no assado: Poly Haven kloppenheim_06_puresky, girado para o sol cair em dados.sol. Irradiancia horizontal do ceu 1.35, do sol 3.4 (de frente).
   . Soldados e arma: dados/mapa/sondas.json (grade 2 m x 3 alturas, 6 direcoes RGB + sol; o proprio arquivo explica a conta).
   Mapa.uniforms (compartilhados por todos os materiais do mapa): uLuz (ganho da luz assada), uMolhado (0 seco .. 1 normal), uReflexo (0..1), uTempo (s), uCeu (cor do ceu para vidro/mar/agua).
   Mapa.cubos = [{nome, min, max, textura}] reflexos parados por zona (leia com a direcao do mundo direta, SEM inverter x: vem de WebGLCubeRenderTarget), prontos depois de Mapa.assaCubos() (1 vez, no fim do carregamento; mz-arte-luz pode chamar de novo se trocar o ceu). */
import * as THREE from 'three';
import { textura } from './carrega.js';
import { E, J } from './base.js';
const D = 'dados/mapa/', U = { uLuz: { value: 1.8 }, uMolhado: { value: 1 }, uReflexo: { value: 0 }, uTempo: { value: 0 }, uCeu: { value: new THREE.Color(.62, .74, .86) }, uSol: { value: new THREE.Vector3(.41, .4, -.8) } };
const VERT = /* glsl */`
#include <common>
#include <fog_pars_vertex>
#include <shadowmap_pars_vertex>
varying vec3 vP; varying vec3 vN; varying vec4 vCor; varying vec2 vUv0;
#ifdef LM
attribute vec2 uv1; varying vec2 vUv2;
#endif
#ifdef VL
attribute vec4 color_1; varying vec4 vLuz;
#endif
#ifdef LADRILHO
attribute vec4 _dados; varying vec4 vDados;
#endif
#ifdef BALANCA
uniform float uTempo;
#endif
void main() {
  vec4 worldPosition = modelMatrix * vec4(position, 1.); vec3 nm = normalize(mat3(modelMatrix) * normal);
#ifdef BALANCA
  if (abs(_dados.x * 255. - 8.) < .5) worldPosition.xyz += nm * .012 * sin(uTempo * 2.3 + worldPosition.x * 5. + worldPosition.z * 4.) * smoothstep(.05, .6, worldPosition.y);
#endif
  vP = worldPosition.xyz; vN = nm; vCor = vec4(pow(color.rgb, vec3(2.2)), color.a);
#ifdef ATLAS
  vUv0 = uv;
#else
  vUv0 = uv * 64.;
#endif
#ifdef LM
  vUv2 = uv1;
#endif
#ifdef VL
  vLuz = color_1;
#endif
#ifdef LADRILHO
  vDados = _dados;
#endif
  vec4 mvPosition = viewMatrix * worldPosition; gl_Position = projectionMatrix * mvPosition; vec3 transformedNormal = normalize(mat3(viewMatrix) * nm);
  #include <shadowmap_vertex>
  #include <fog_vertex>
}`;
const PARS = /* glsl */`
#include <common>
#include <packing>
#include <fog_pars_fragment>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
precision highp sampler2DArray;
varying vec3 vP; varying vec3 vN; varying vec4 vCor; varying vec2 vUv0;
uniform float uLuz, uMolhado, uReflexo, uTempo; uniform vec3 uCeu, uSol;
#ifdef CUBO
uniform samplerCube tCubo; uniform vec3 uC0, uC1, uCP; uniform float uCL;
#endif
#ifdef LM
varying vec2 vUv2; uniform sampler2D tLuz, tMasc;
#endif
#ifdef VL
varying vec4 vLuz;
#endif
#ifdef LADRILHO
varying vec4 vDados; uniform sampler2DArray tCor, tNor; uniform sampler2D tDet;
#endif
float lumi(vec3 c) { return dot(c, vec3(.25, .65, .1)); }
vec3 relevo(vec3 N, vec2 uv, vec3 t) { // normal do mapa sem tangente gravada (derivadas da tela)
  vec3 a = dFdx(vP), b = dFdy(vP); vec2 c = dFdx(uv), d = dFdy(uv); vec3 p = cross(b, N), q = cross(N, a), T = p * c.x + q * d.x, B = p * c.y + q * d.y; float k = max(dot(T, T), dot(B, B)); return k < 1e-20 ? N : normalize((T * t.x + B * t.y) * inversesqrt(k) + N * t.z); }
vec3 desN(vec4 s, float f) { vec2 n = (s.xy * 2. - 1.) * f; return vec3(n, sqrt(max(.05, 1. - dot(n, n)))); }
float sombra() {
#if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
  DirectionalLightShadow s = directionalLightShadows[0]; return receiveShadow ? getShadow(directionalShadowMap[0], s.shadowMapSize, s.shadowIntensity, s.shadowBias, s.shadowRadius, vDirectionalShadowCoord[0]) : 1.;
#else
  return 1.;
#endif
}
vec3 reflexo(vec3 R, float rug, float f0oc) {
#ifdef CUBO
  vec3 inv = 1. / (R + vec3(equal(R, vec3(0.))) * 1e-5), a = (uC1 - vP) * inv, b = (uC0 - vP) * inv, m = max(a, b); float d = max(.05, min(min(m.x, m.y), m.z)); vec3 q = vP + R * d - uCP; return textureLod(tCubo, q, min(6.5, .7 + rug * 6.)).rgb * uReflexo;
#else
  return vec3(0.);
#endif
}
/* luz completa de um ponto. luz = assado (ja em linear), sv = visibilidade do sol */
vec3 ilumina(vec3 alb, float met, float rug, vec3 N, vec3 Ng, vec3 luz, float sv, float brilhoExtra) {
  vec3 V = normalize(cameraPosition - vP); float nv = clamp(dot(N, V), .02, 1.); vec3 F0 = mix(vec3(.04), alb, met), dif = alb * (1. - met);
  // relevo aparece tambem na sombra: o ceu vem de cima e do lado do sol
  vec3 ceuD = normalize(vec3(uSol.x, 1.1, uSol.z)); luz *= max(.25, 1. + (dot(N, ceuD) - dot(Ng, ceuD)) * .85) * uLuz; vec3 cor = dif * luz;
#if NUM_DIR_LIGHTS > 0
  vec3 L = uSol; float nl = dot(N, L), ngl = dot(Ng, L); if (sv > .003 && ngl > 0. && nl > 0.) { vec3 E = directionalLights[0].color * sv * sombra() * nl * smoothstep(0., .08, ngl); vec3 H = normalize(L + V); float nh = max(dot(N, H), 0.), lh = max(dot(L, H), .05), a = max(rug * rug, .012), a2 = a * a, d = nh * nh * (a2 - 1.) + 1.; vec3 F = F0 + (1. - F0) * pow(1. - lh, 5.); cor += E * RECIPROCAL_PI * (dif + F * min(60., a2 / (d * d * 4. * max(.1, lh * lh) * (rug + .5)))); }
#endif
#if NUM_POINT_LIGHTS > 0
  for (int i = 0; i < NUM_POINT_LIGHTS; i++) { vec3 l = (vec4(pointLights[i].position, 1.) * viewMatrix).xyz + cameraPosition - vP; float d2 = dot(l, l), al = pointLights[i].distance; if (al > 0. && d2 > al * al) continue; l *= inversesqrt(d2); float at = getDistanceAttenuation(sqrt(d2), al, pointLights[i].decay); cor += pointLights[i].color * at * max(0., dot(N, l)) * RECIPROCAL_PI * (dif + F0 * .5); }
#endif
#ifdef CUBO
  vec3 R = reflect(-V, N); R.y = mix(R.y, abs(R.y), step(.9, Ng.y)); vec4 rr = rug * vec4(-1., -.0275, -.572, .022) + vec4(1., .0425, 1.04, -.04); vec2 ab = vec2(-1.04, 1.04) * (min(rr.x * rr.x, exp2(-9.28 * nv)) * rr.x + rr.y) + rr.zw; vec3 Fr = F0 * ab.x + ab.y; float oc = clamp(lumi(luz) / uCL * 1.6 + brilhoExtra, .06, 1.); cor += reflexo(R, rug, 0.) * Fr * oc;
#else
  cor += F0 * luz * met * .9 + luz * pow(1. - nv, 5.) * (1. - rug) * .6;
#endif
  return cor; }
`;
const FIM = /* glsl */`
  gl_FragColor.rgb = lumi(gl_FragColor.rgb) < 1e4 ? clamp(gl_FragColor.rgb, 0., 50.) : vec3(0.); // nunca deixa NaN entrar no reflexo
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
`;
/* pisos: camadas 0 cimento do patio, 1 piso queimado da oficina, 2 chapa xadrez */
const CHAO = PARS + /* glsl */`
void main() {
  int k = int(vDados.x * 255. + .5); float tam = k == 0 ? 3. : k == 1 ? 4. : 1.; vec2 uv = vUv0 / tam; vec3 q = vec3(uv, float(k)), N = normalize(vN), Ng = N; vec4 c = texture(tCor, q), lm = texture2D(tLuz, vUv2); vec3 m = texture2D(tMasc, vUv2).rgb; vec4 d1 = texture2D(tDet, vP.xz / 13.7), d2 = texture2D(tDet, vP.zx / 5.1 + .37); vec3 alb = c.rgb; float rug = c.a, met = vDados.y;
#ifndef SIMPLES
  vec4 n = texture(tNor, q); float alt = n.b; vec3 tn = desN(n, k == 2 ? 1. : 1.15);
#else
  float alt = .5 + (c.g - .2) * .8;
#endif
  if (k == 0) { // segunda amostra girada quebra a repeticao
    vec4 e = texture(tCor, vec3(mat2(.829, .559, -.559, .829) * uv * .61 + .27, 0.)); float w = smoothstep(.35, .65, d1.r); alb = mix(alb, e.rgb * 1.02, w); rug = mix(rug, e.a, w);
    vec2 g = (vP.xz + vec2(1.1, .6)) / 4.25, f = abs(fract(g) - .5), fw = fwidth(g); vec2 r = smoothstep(vec2(.5) - vec2(.0022) - fw, vec2(.5) - vec2(.0012), f); float jt = max(r.x, r.y) * clamp(.006 / max(fw.x, fw.y), .25, 1.); vec2 id = floor(g); float tj = fract(sin(dot(id, vec2(12.99, 78.23))) * 437.5); alb *= .88 + .24 * tj; alb *= 1. - .72 * jt; alt -= jt * .5; }
  if (k == 1) { vec2 g = vP.xz / vec2(5., 4.75) + vec2(0., .2), f = abs(fract(g) - .5), fw = fwidth(g); vec2 r = smoothstep(vec2(.499) - fw, vec2(.4995), f); alb *= 1. - .5 * max(r.x, r.y) * clamp(.004 / max(fw.x, fw.y), .2, 1.); alb = mix(alb, alb * vec3(1.35, 1.3, 1.2), smoothstep(.55, .9, d1.r) * .5); }
  if (k == 2) { float fe = smoothstep(.70, .86, d2.g * .6 + d1.r * .45); alb = mix(alb, vec3(.17, .085, .045), fe * .6); met *= 1. - fe; rug = mix(rug, .85, fe); }
  alb *= vCor.rgb; if (k == 2) alb = alb * 2.8 + .045; alb *= mix(.52, 1.08, smoothstep(.1, .9, d1.r)) * mix(.84, 1.08, d2.r) * (k == 0 ? .74 : 1.); alb *= 1. - .30 * smoothstep(.60, .85, d2.r * .5 + d1.g * .5); alb *= 1. - m.g * .45;
  // agua: umidade geral + poca nas partes baixas (altura do proprio cimento desenha a margem)
  float um = m.r * uMolhado, po = um + (.5 - alt) * .30 + (d2.r - .5) * .22, poca = smoothstep(.70, .80, po), mol = smoothstep(.06, .66, um + (.5 - alt) * .25); alb *= mix(1., .42, mol); alb = mix(alb, alb * vec3(.80, .82, .80), poca); rug = mix(rug, k == 2 ? rug * .7 : max(.30, rug * .52), mol); rug = mix(rug, .035, poca); met *= 1. - poca;
#ifndef SIMPLES
  tn = normalize(mix(tn, vec3(0., 0., 1.), max(poca, mol * .45))); N = relevo(N, uv, tn); N = normalize(N + poca * .0016 * vec3(sin(vP.x * 5. + uTempo * 1.7) + sin(vP.z * 7. - uTempo * 2.1), 0., cos(vP.z * 4. + uTempo * 1.5) + sin(vP.x * 8. + uTempo * 2.3)));
#endif
  vec3 luz = lm.rgb * lm.rgb * 2.; gl_FragColor = vec4(ilumina(alb, met, rug, N, Ng, luz, lm.a, poca * .35), 1.);` + FIM + '}';
/* paredes, conteineres e ferragens: 0 concreto 1 reboco 2 telha 3 conteiner 4 chapa 5 madeira 6 persiana 7 areia 8 lona */
const PAREDE = PARS + /* glsl */`
const float TAM[9] = float[9](3., 2.5, 2., 3., 2.5, 1.2, 2.7, 2., .62);
void main() {
  int k = int(vDados.x * 255. + .5); vec2 uv = vUv0 / TAM[k]; vec3 q = vec3(uv, float(k)), N = normalize(vN), Ng = N; vec4 c = texture(tCor, q); vec2 pd = abs(Ng.y) > .7 ? vP.xz : vec2(vP.x * abs(Ng.z) + vP.z * abs(Ng.x), vP.y); vec4 d1 = texture2D(tDet, pd / vec2(9.3, 9.3)), d2 = texture2D(tDet, pd / 2.7 + .31); float desg = vCor.a;
  bool pint = k == 1 || k == 2 || k == 3 || k == 4 || k == 6, metal = k == 2 || k == 3 || k == 4 || k == 6;
#ifndef SIMPLES
  vec4 n = texture(tNor, q); float msc = n.b; vec3 tn = desN(n, k == 0 ? 1.25 : k == 3 ? 1.35 : k == 8 ? .75 : 1.);
#else
  vec3 tn = vec3(0., 0., 1.); float msc = pint ? 1. - smoothstep(.1, .3, abs(c.r - c.b)) : 1.;
#endif
  vec3 alb = c.rgb * (pint ? mix(vec3(1.), vCor.rgb, msc) : vCor.rgb); alb += .035 * (1. - smoothstep(.0, .14, lumi(alb))); float rug = clamp(c.a * vDados.z * 2., .08, 1.), met = vDados.y;
  alb *= mix(.80, 1.10, d1.r); // manchas largas
  alb *= mix(1., .55, smoothstep(.0, .55, 1. - tn.z) * float(metal)); // fundo da ondulacao mais sujo
  if (metal) { // lascas e ferrugem: quinas (desg) e pontos espalhados
    float lim = d2.g * .72 + d1.g * .28 + desg * .34 + (vP.y < .5 ? (.5 - vP.y) * .16 : 0.), fe = smoothstep(.86, .93, lim), bo = smoothstep(.80, .86, lim) - fe; vec3 fer = mix(vec3(.24, .105, .046), vec3(.105, .050, .028), d2.r); alb = mix(alb, fer, fe * (met > .5 ? .7 : 1.)); alb = mix(alb, alb * 1.4 + .05, bo * .5); rug = mix(rug, .9, fe); met *= 1. - fe;
    alb *= 1. - .22 * smoothstep(.45, .95, d1.b) * (1. - abs(Ng.y)); }
  else if (k == 0 || k == 1) { alb = mix(alb, vec3(.42, .40, .36), smoothstep(.78, .9, desg * .55 + d2.g * .45) * .7); alb *= 1. - .30 * smoothstep(.35, .95, d1.b) * (1. - abs(Ng.y)); }
  else if (k == 5) { alb = mix(alb, vec3(lumi(alb)) * vec3(1.20, 1., .74), .78) * mix(.8, 1.25, d2.r); }
#ifdef LM
  vec4 lm = texture2D(tLuz, vUv2); vec3 m = texture2D(tMasc, vUv2).rgb; alb *= 1. - m.g * .42; float um = m.r * uMolhado; vec3 luz = lm.rgb * lm.rgb * 2.; float sv = lm.a;
#else
  float um = smoothstep(.2, .55, vLuz.g) * .30 * uMolhado * max(0., .35 + Ng.y); vec3 luz = vLuz.rgb * vLuz.rgb * 2.; float sv = vLuz.a;
#endif
  alb *= mix(vec3(1.), vec3(.60, .57, .52), smoothstep(.55, .0, vP.y) * .55 * (.4 + d2.r)); // barro respingado no pe
  float mol = um * (metal ? .5 : 1.) * (.6 + .8 * d1.r); alb *= 1. - .42 * clamp(mol, 0., 1.); rug = mix(rug, rug * .55, clamp(mol * 1.3, 0., 1.));
#ifndef SIMPLES
  N = relevo(N, uv, tn);
#endif
  if (!gl_FrontFacing) { N = -N; Ng = -Ng; }
  gl_FragColor = vec4(ilumina(alb, met, rug, N, Ng, luz, sv, 0.), 1.);
  if (vDados.w > .5) gl_FragColor.rgb += alb * uCeu * .30 * uLuz; // telha translucida deixa passar o ceu
` + FIM + '}';
const PROPS = PARS + /* glsl */`
uniform sampler2D tCorP, tNorP;
void main() { vec4 c = texture2D(tCorP, vUv0); vec3 N = normalize(vN), Ng = N, alb = c.rgb * vCor.rgb; float met = 0.;
#ifndef SIMPLES
  vec4 n = texture2D(tNorP, vUv0); met = n.b; N = relevo(N, vUv0, desN(n, 1.));
#endif
  float sat = max(alb.r, max(alb.g, alb.b)) - min(alb.r, min(alb.g, alb.b)); alb.b = min(alb.b, alb.g * 2.0 + .035); alb = mix(alb, vec3(lumi(alb)) * vec3(1.05, 1., .93) + .012, .18 + .85 * sat); alb = max(alb, vec3(.024)); alb *= mix(vec3(1.), vec3(.6, .57, .52), smoothstep(.45, 0., vP.y) * .5); if (!gl_FrontFacing) { N = -N; Ng = -Ng; } gl_FragColor = vec4(ilumina(alb, met, max(.12, c.a), N, Ng, vLuz.rgb * vLuz.rgb * 2., vLuz.a, 0.), 1.);` + FIM + '}';
const DECAL = PARS + /* glsl */`
uniform sampler2D tCorP;
void main() { vec4 c = texture2D(tCorP, vUv0); float a = c.a * vCor.a; vec4 lm = texture2D(tLuz, vUv2); vec3 m = texture2D(tMasc, vUv2).rgb, N = normalize(vN); float um = m.r * uMolhado, po = N.y > .9 ? smoothstep(.62, .82, um) : 0.; a *= 1. - po * .72; if (a < .01) discard; vec3 alb = c.rgb * vCor.rgb * (1. - .4 * smoothstep(.1, .6, um)) * (1. - m.g * .3); gl_FragColor = vec4(ilumina(alb, 0., mix(.75, .4, um), N, N, lm.rgb * lm.rgb * 2., lm.a, 0.), a);` + FIM + '}';
const GRADE = PARS + /* glsl */`
uniform sampler2D tCorP;
void main() { vec4 c = texture2D(tCorP, vUv0 / .24); if (c.a < .03) discard; vec3 N = normalize(vN); if (!gl_FrontFacing) N = -N; vec3 luz = vLuz.rgb * vLuz.rgb * 2.; vec3 cor = c.rgb * vCor.rgb * .75 * (luz * uLuz * 1.5);
#if NUM_DIR_LIGHTS > 0
  cor += c.rgb * vCor.rgb * directionalLights[0].color * RECIPROCAL_PI * (.25 + .5 * max(0., dot(N, uSol))) * vLuz.a;
#endif
  gl_FragColor = vec4(cor, c.a * mix(.95, .60, smoothstep(6., 26., length(cameraPosition - vP))));` + FIM + '}';
const VIDRO = PARS + /* glsl */`
void main() { vec3 V = normalize(cameraPosition - vP), N = normalize(vN); if (!gl_FrontFacing) discard; float f = .05 + .95 * pow(1. - clamp(dot(N, V), 0., 1.), 5.); vec3 R = reflect(-V, N), luz = vLuz.rgb * vLuz.rgb * 2.; float s = .5 + .5 * sin(vP.x * 3.1 + vP.y * 7.3) * sin(vP.y * 2.7 - vP.z * 4.1 + vP.x); vec3 r = uCeu * mix(.25, .8, smoothstep(-.2, .5, R.y));
#ifdef CUBO
  r = reflexo(R, .08, 0.);
#endif
  float suj = .16 + .16 * s; vec3 cor = r * f + vec3(.30, .31, .28) * (luz * uLuz + vLuz.a * .25) * suj * 1.6; gl_FragColor = vec4(cor * vCor.rgb, clamp(f + suj * 1.3, 0., 1.));` + FIM + '}';
const LUZ = PARS + /* glsl */`
void main() { gl_FragColor = vec4(vCor.rgb * 3.2, 1.);` + FIM + '}';
const FUNDO = PARS + /* glsl */`
uniform sampler2D tDet;
void main() { vec3 N = normalize(vN); float dis = length(cameraPosition - vP); vec2 q = vec2(vP.x * abs(N.z) + vP.z * abs(N.x), vP.y); vec4 d = texture2D(tDet, q / vec2(17., 21.)); vec3 tc = vCor.rgb * mix(1., (.62 + .5 * d.r) * (1. - .35 * smoothstep(.4, .95, d.b)) * (.86 + .14 * smoothstep(-.4, .4, sin(q.x * 12.6) * (1. - smoothstep(30., 90., dis)))), step(abs(N.y), .5) * (1. - smoothstep(90., 200., dis))); vec3 cor = tc * uCeu * mix(.30, .62, N.y * .5 + .5) * uLuz;
#if NUM_DIR_LIGHTS > 0
  cor += tc * directionalLights[0].color * RECIPROCAL_PI * max(0., dot(N, uSol));
#endif
  gl_FragColor = vec4(cor, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
#ifdef USE_FOG
  vec3 f0 = gl_FragColor.rgb;
  #include <fog_fragment>
  gl_FragColor.rgb = mix(f0, gl_FragColor.rgb * vec3(.84, .87, .90), .86 - .18 * smoothstep(5., 60., vP.y)); // silhueta sempre um pouco mais escura que o ceu
#endif
}`;
const AGUA = PARS + /* glsl */`
void main() { vec3 V = normalize(cameraPosition - vP); float d = length(cameraPosition - vP), k = 1. / (1. + d * .02); vec2 p = vP.xz, t = vec2(uTempo * .6, -uTempo * .45); vec3 N = normalize(vec3((sin(p.x * .9 + p.y * .4 + t.x) + sin(p.x * 2.3 - p.y * 1.7 + t.y * 2.) * .5 + sin(p.y * 4.1 + p.x * 3.3 + t.x * 3.) * .35 * k) * .055, 1., (cos(p.y * 1.1 - p.x * .3 + t.y) + sin(p.y * 2.9 + p.x * 1.1 + t.x * 2.2) * .5 + cos(p.x * 4.7 - p.y * 3.7 + t.y * 3.) * .35 * k) * .055)); vec3 R = reflect(-V, N); R.y = abs(R.y); float f = .02 + .98 * pow(1. - max(dot(N, V), 0.), 5.); vec3 cor = mix(vec3(.018, .040, .042), uCeu * mix(.95, .55, smoothstep(0., .6, R.y)), min(f, .75));
#if NUM_DIR_LIGHTS > 0
  cor += directionalLights[0].color * pow(max(dot(R, uSol), 0.), 220.) * 1.6;
#endif
  gl_FragColor = vec4(cor, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
#ifdef USE_FOG
  vec3 f0 = gl_FragColor.rgb;
  #include <fog_fragment>
  gl_FragColor.rgb = mix(f0, gl_FragColor.rgb, .85);
#endif
}`;
/* ceu de reserva (amanhecer depois da chuva): so aparece enquanto a cena tiver fundo de cor lisa. Quem fizer o ceu definitivo chama Mapa.ceu(false) ou poe textura em cena.background. */
const CEUV = /* glsl */`varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }`;
const CEUF = /* glsl */`
#include <common>
varying vec3 vD; uniform vec3 uSol; uniform sampler2D tDet; uniform float uTempo, uDisco;
void main() { vec3 d = normalize(vD); float h = max(d.y, 0.), s = max(dot(d, uSol), 0.), az = max(dot(normalize(d.xz + 1e-5), normalize(uSol.xz)), 0.); vec3 c = mix(vec3(.78, .80, .80), vec3(.30, .46, .68), smoothstep(.0, .55, pow(h, .7))); c = mix(c, vec3(1.25, .98, .72), exp(-h * 7.) * (.25 + .6 * az * az)); vec2 q = d.xz / (h + .16); float n = texture2D(tDet, q * .11 + uTempo * .0004).r * .62 + texture2D(tDet, q * .31 - uTempo * .0003).r * .28 + texture2D(tDet, q.yx * .83).r * .10, nu = smoothstep(.40, .74, n) * smoothstep(.01, .16, h); vec3 cn = mix(vec3(.50, .54, .60), vec3(1.05, .98, .92), smoothstep(.80, .42, n) * .7 + .3 * s); c = mix(c, cn, nu * .82); c += vec3(1.5, 1.05, .62) * (pow(s, 28.) * .35 + pow(s, 260.) * mix(.5, 1.6, uDisco)) + vec3(22., 17., 11.) * uDisco * (smoothstep(.99990, .99997, s) + .10 * pow(s, 2200.)) * (1. - nu * .7); gl_FragColor = vec4(c, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const FAM = { chao: [CHAO, { LM: 1, LADRILHO: 1 }], parede: [PAREDE, { LM: 1, LADRILHO: 1 }], metal: [PAREDE, { VL: 1, LADRILHO: 1, BALANCA: 1 }], props: [PROPS, { VL: 1, ATLAS: 1 }], dec: [DECAL, { LM: 1, ATLAS: 1 }], grade: [GRADE, { VL: 1 }], vidro: [VIDRO, { VL: 1 }], luz: [LUZ, {}], fundo: [FUNDO, {}], agua: [AGUA, {}] };
const ZONA = { galeria: 0, oficina: 1, patio: 2, treino: 3, oeste: 4, leste: 5, sul: 6 };
const px = document.createElement('canvas'); px.width = px.height = 1; const CINZA = new THREE.CubeTexture([px, px, px, px, px, px]); CINZA.needsUpdate = true; // cubo vazio enquanto o reflexo da zona nao foi tirado (assim cada material compila uma vez so)
export const Mapa = {
  uniforms: U, cubos: [], mats: [], malhas: [],
  async monta(vis, dados) {
    const o = (n, srgb, rep = true, aniso = 4) => textura(D + n + '.ktx2', { srgb, repete: rep, aniso }), vazio = n => { console.warn('mapa sem', n); const t = new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1); t.needsUpdate = true; return t; };
    const nomes = [['chao_c', true, true, 8], ['chao_n', false, true, 8], ['parede_c', true, true, 4], ['parede_n', false, true, 4], ['detalhe', false], ['decalques_c', true, false, 8], ['props_c', true, false], ['props_n', false, false], ['grade_c', true, true, 8], ['luz_0', false, false, 1], ['luz_1', false, false, 1], ['mascara_0', false, false, 1], ['mascara_1', false, false, 1]], T = {};
    await Promise.all(nomes.map(async ([n, ...a]) => { try { T[n] = await o(n, ...a); } catch (e) { T[n] = vazio(n); } })); this.tex = T; if (dados.sol) U.uSol.value.fromArray(dados.sol).normalize();
    const cen = [[[-14, 0, -4.4], [20, 3.5, .9], [3, 1.7, -2.6]], [[-9.9, 0, 1.1], [19.9, 8, 19.9], [5, 2.2, 7.4]], [[-33, 0, -24], [33, 14, 24], [1.5, 2.0, -15.5]], [[-19.8, 0, 26.1], [16.9, 4.6, 33.9], [-6, 1.7, 30]], [[-33, 0, -24], [-10, 12, 24], [-18.6, 1.7, 1.0]], [[20, 0, -24], [33, 12, 24], [23.4, 1.7, 6.4]], [[-23, 0, 20.1], [26, 10, 24], [1.8, 1.7, 21.6]]]; this.cubos = cen.map(([a, b, c], i) => ({ nome: ['galeria', 'oficina', 'patio', 'treino', 'oeste', 'leste', 'sul'][i], min: new THREE.Vector3(...a), max: new THREE.Vector3(...b), centro: new THREE.Vector3(...c), textura: null, lum: { value: .3 }, u: { value: CINZA } }));
    const mats = new Map(), fazer = (fam, reg, lm) => { const ch = fam + '.' + reg + '.' + lm; if (mats.has(ch)) return mats.get(ch); const [frag, def] = FAM[fam], z = this.cubos[ZONA[reg] ?? 2], pis = fam === 'chao', u = { ...THREE.UniformsUtils.clone(THREE.UniformsLib.lights), ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), ...U, tCubo: z.u, uC0: { value: z.min }, uC1: { value: z.max }, uCP: { value: z.centro }, uCL: z.lum, tCor: { value: pis ? T.chao_c : T.parede_c }, tNor: { value: pis ? T.chao_n : T.parede_n }, tDet: { value: T.detalhe }, tLuz: { value: T['luz_' + lm] }, tMasc: { value: T['mascara_' + lm] }, tCorP: { value: fam === 'dec' ? T.decalques_c : fam === 'grade' ? T.grade_c : T.props_c }, tNorP: { value: T.props_n } };
      const transp = fam === 'dec' || fam === 'grade' || fam === 'vidro', m = new THREE.ShaderMaterial({ name: ch, vertexShader: VERT, fragmentShader: frag, uniforms: u, defines: { ...def }, lights: true, fog: true, vertexColors: true, transparent: transp, depthWrite: !transp, side: fam === 'props' ? THREE.DoubleSide : THREE.FrontSide, ...(fam === 'dec' ? { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 } : {}) }); m.familia = fam; mats.set(ch, m); this.mats.push(m); return m; };
    vis.traverse(a => { if (!a.isMesh) return; const [fam, reg, lm] = a.name.split('-'); a.material = fazer(FAM[a.material.name] ? a.material.name : fam, reg, +lm || 0); a.castShadow = false; a.receiveShadow = !(fam === 'fundo' || fam === 'agua' || fam === 'luz'); a.matrixAutoUpdate = false; a.updateMatrix(); a.renderOrder = { chao: 0, parede: -1, metal: -1, props: -1, fundo: 2, agua: 3, dec: 4, grade: 6, vidro: 5 }[fam] || 0; this.malhas.push(a); });
    const ceu = this.domo = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), new THREE.ShaderMaterial({ name: 'ceu-reserva', vertexShader: CEUV, fragmentShader: CEUF, uniforms: { uSol: U.uSol, uTempo: U.uTempo, uDisco: { value: 1 }, tDet: { value: T.detalhe } }, side: THREE.BackSide, depthWrite: false })); ceu.frustumCulled = false; ceu.renderOrder = 1; vis.add(ceu);
    this.vis = vis; this.nivel(); E.on('nivel', () => this.nivel());
  },
  /* economico: sem relevo nem reflexo; competitivo: sem reflexo em cubo */
  nivel() { const s = J.qual === 'economico', c = !s && J.qual !== 'competitivo'; if (c && !this.cubos[0]?.textura) this.fez = false; U.uReflexo.value = c && this.cubos[0]?.textura ? 1 : 0; for (const m of this.mats) { const cubo = c && !['dec', 'grade', 'luz', 'fundo', 'agua'].includes(m.familia); if (!!m.defines.SIMPLES !== s || !!m.defines.CUBO !== cubo) { if (s) m.defines.SIMPLES = 1; else delete m.defines.SIMPLES; if (cubo) m.defines.CUBO = 1; else delete m.defines.CUBO; m.needsUpdate = true; } } },
  ceu(liga) { if (this.domo) this.domo.visible = liga; },
  /* reflexo parado de cada zona: 1 foto em cubo por zona, tirada uma vez */
  assaCubos(r = J.render, cena = J.cena) {
    if (!this.vis || J.qual === 'economico' || J.qual === 'competitivo') return; const esconde = []; cena.traverse(o => { if ((o.isMesh || o.isPoints || o.isSprite) && o.visible) { let p = o; while (p && p !== this.vis) p = p.parent; if (!p && !o.userData.ceu) { esconde.push(o); o.visible = false; } } });
    const tm = r.toneMapping, sh = r.shadowMap.enabled; U.uReflexo.value = 0; const disco = this.domo.material.uniforms.uDisco; disco.value = 0; for (const z of this.cubos) z.u.value = CINZA; // sem o disco do sol: o brilho dele ja vem da luz direta
    for (const z of this.cubos) { const rt = z.rt ||= new THREE.WebGLCubeRenderTarget(128, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), cam = new THREE.CubeCamera(.1, 300, rt); cam.position.copy(z.centro); cam.update(r, cena); const b = new Uint16Array(4), f = THREE.DataUtils.fromHalfFloat; let s = 0; for (let i = 0; i < 6; i++) { r.readRenderTargetPixels(rt, 64, 40, 1, 1, b, i); s += Math.min(2, f(b[1])); } z.lum.value = Math.max(.02, s / 6); }
    for (const z of this.cubos) { z.textura = z.u.value = z.rt.texture; } r.toneMapping = tm; r.shadowMap.enabled = sh; U.uReflexo.value = 1; disco.value = 1; for (const o of esconde) o.visible = true; this.nivel();
  },
  passo(dt) { if (this.domo) { const f = J.cena?.background; if (f && !f.isColor) this.domo.visible = false; }
    U.uTempo.value = (U.uTempo.value + dt) % 3600; if (!this.fez && this.vis?.parent?.parent && J.cena && !Mapa.adia) { this.fez = true; this.assaCubos(); } }
};
