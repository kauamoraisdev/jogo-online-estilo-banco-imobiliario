/* Luz do lugar para tudo que se mexe, ceu, neblina e tom da imagem. Dono: mz-arte-luz.
   Luz.em(p, alvo): alvo = {sol:0..1, cor:THREE.Color} ; Luz.aplica(material): devolve o material (soldados e armas usam Sonda, de skins.js).
   Luz.prepara(sol): troca, UMA vez e antes de qualquer material compilar, dois trechos que o three cola em todos os shaders:
     . tom: AgX com ajuste de contraste, cor e meio-tom (OLHAR). Vale igual em todos os perfis, sem passe extra; toneMappingExposure continua mandando no brilho.
     . neblina: mesma conta (smoothstep(fogNear, fogFar, vFogDepth)) e mesmos nomes de antes, mas a cor esquenta na direcao do sol e o fundo do porto guarda um resto da cor dele (teto). corNevoa(direcao no mundo) = cor da neblina ali; o ceu termina exatamente nela.
   Ceu: malha unica, 1 chamada, desenhada depois do que e opaco. Figura das nuvens feita por ferramentas/ceu.py; degrade, clarao e disco do sol sao conta, sempre na direcao de Mundo.sol.
   Luz.nevoa(exposicao): cor da neblina na tela para aquela exposicao (a neblina entra DEPOIS do tom, como no three). */
import * as THREE from 'three';
import { J } from './base.js';
import { Mundo } from './mundo.js';
import { Mapa } from './mapa.js';
import { textura } from './carrega.js';
const f = v => v.toFixed(5), v3 = a => `vec3(${a.map(f).join(', ')})`;
/* contraste (expoente e ganho: a sombra continua com informacao, o claro abre), cor a mais (some no que ja e bem colorido: o amarelo de seguranca nao grita), cor da sombra, cor do claro */
const OLHAR = { p: 1.12, g: 1.15, s: .24, vib: 1.3, frio: [.965, 1, 1.04], quente: [1.02, 1, .97] };
/* neblina em luz da cena: fria (longe do sol) e quente (na direcao dele) */
const NEVOA = { fria: [.261, .441, .646], quente: [1.016, .825, .484], exp: 4, perto: 30, longe: 140, teto: .9 };
/* o mesmo tom do shader, para uma cor so */
const mm = (m, c) => [0, 1, 2].map(i => m[i] * c[0] + m[i + 3] * c[1] + m[i + 6] * c[2]), R2020 = [.6274, .0691, .0164, .3293, .9195, .088, .0433, .0113, .8956], S709 = [1.6605, -.1246, -.0182, -.5876, 1.1329, -.1006, -.0728, -.0083, 1.1187], DENTRO = [.856627153315983, .137318972929847, .11189821299995, .0951212405381588, .761241990602591, .0767994186031903, .0482516061458583, .101439036467562, .811302368396859], FORA = [1.1271005818144368, -.1413297634984383, -.14132976349843826, -.11060664309660323, 1.157823702216272, -.11060664309660294, -.016493938717834573, -.016493938717834257, 1.2519364065950405];
const lum = c => .2126 * c[0] + .7152 * c[1] + .0722 * c[2], sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export function tomDe(c, exp = 1.15) {
  let x = mm(DENTRO, mm(R2020, c.map(v => v * exp))).map(v => { v = Math.min(1, Math.max(0, (Math.log2(Math.max(v, 1e-10)) + 12.47393) / 16.499999)); const a = v * v, b = a * a; return Math.max(0, 15.5 * b * a - 40.14 * b * v + 31.96 * b - 6.868 * a * v + .4298 * a + .1191 * v - .00232); });
  const t = sm(.15, .75, lum(x)); x = x.map((v, i) => OLHAR.g * Math.pow(v * (OLHAR.frio[i] + (OLHAR.quente[i] - OLHAR.frio[i]) * t), OLHAR.p)); const l = lum(x), sat = 1 + OLHAR.s * Math.max(0, 1 - OLHAR.vib * (Math.max(...x) - Math.min(...x))); x = mm(S709, mm(FORA, x.map(v => l + (v - l) * sat)).map(v => Math.pow(Math.max(0, v), 2.2))); return x.map(v => { v = Math.min(1, Math.max(0, v)); return v < .0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - .055; });
}
const CEUV = /* glsl */`
#include <fog_pars_vertex>
varying vec3 vD;
void main() { vD = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; vec4 mvPosition = vec4(0., 0., -1., 1.);
  #include <fog_vertex>
}`;
const CEUF = sol => /* glsl */`
#include <common>
#include <fog_pars_fragment>
varying vec3 vD; uniform sampler2D tNuvens; uniform float uDisco, uTem;
const vec3 S = ${v3(sol)}; const vec2 SH = ${`vec2(${sol[0] / Math.hypot(sol[0], sol[2])}, ${sol[2] / Math.hypot(sol[0], sol[2])})`};
void main() {
  vec3 d = normalize(vD), e = vec3(d.x, max(d.y, 0.), d.z); float h = e.y, cs = dot(d, S), s = min(cs - 1., 0.), q = cs * .5 + .5, az = dot(d.xz, SH) / max(length(d.xz), 1e-4) * .5 + .5;
  vec3 c = mix(mix(vec3(.062, .170, .295), vec3(.15, .265, .40), q * q), mix(vec3(.44, .58, .69), vec3(.92, .64, .41), az * az * az), exp(-h * 4.2)) + vec3(1.2, .83, .46) * .26 * exp(s * 7.) + vec3(1.25, .89, .51) * .66 * exp(s * 70.);
  vec2 p = e.xz / (abs(e.x) + h + abs(e.z)); vec3 n = texture2D(tNuvens, vec2(p.x + p.y, p.x - p.y) * .5 + .5).rgb; c *= mix(vec3(1.), exp2(n * 4.1 - 1.66), uTem);
  c += uDisco * (vec3(3.2, 2.3, 1.35) * exp(s * 900.) + vec3(40., 31., 20.) * smoothstep(${f(Math.cos(.62 * Math.PI / 180))}, ${f(Math.cos(.44 * Math.PI / 180))}, cs)); gl_FragColor = vec4(c, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.rgb = mix(corNevoa(d), gl_FragColor.rgb, 1. - exp(-pow(h / .055, 1.3)));
#ifdef TONE_MAPPING
  gl_FragColor.rgb += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5) / 255.; // grao de menos de 1 nivel: o degrade nao faz faixa
#endif
}`;
let feito = false, expA = 0;
export const Luz = {
  malha: null, async inicia() {}, em(p, alvo = { sol: 1, cor: new THREE.Color(1, 1, 1) }) { alvo.sol = Mundo.pronto ? Mundo.solEm(p) : 1; return alvo; }, aplica(m) { return m; },
  perto: NEVOA.perto, longe: NEVOA.longe,
  prepara(sol) {
    if (feito) return; feito = true; const C = THREE.ShaderChunk, a = tomDe(NEVOA.fria), b = tomDe(NEVOA.quente), O = OLHAR;
    const T = C.tonemapping_pars_fragment.replace('vec3 AgXToneMapping(', /* glsl */`vec3 olharMZ(vec3 c) { const vec3 W = vec3(.2126, .7152, .0722); c = max(c, 0.); c = pow(c * mix(${v3(O.frio)}, ${v3(O.quente)}, smoothstep(.15, .75, dot(c, W))), vec3(${f(O.p)})) * ${f(O.g)}; float k = max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b)); return mix(vec3(dot(c, W)), c, 1. + ${f(O.s)} * max(0., 1. - ${f(O.vib)} * k)); }\nvec3 AgXToneMapping(`).replace('color = AgXOutsetMatrix * color;', 'color = AgXOutsetMatrix * olharMZ(color);');
    if (T.split('olharMZ').length !== 3) console.warn('tom: o three mudou, fica o AgX puro'); else C.tonemapping_pars_fragment = T;
    C.fog_pars_vertex = '#ifdef USE_FOG\n varying float vFogDepth; varying vec3 vFogVis;\n#endif\n'; C.fog_vertex = '#ifdef USE_FOG\n vFogDepth = -mvPosition.z; vFogVis = mvPosition.xyz;\n#endif\n';
    C.fog_pars_fragment = /* glsl */`
#ifdef USE_FOG
 uniform vec3 fogColor; uniform float fogNear, fogFar; varying float vFogDepth; varying vec3 vFogVis;
 vec3 corNevoa(vec3 d) { float q = dot(d, ${v3(sol)}) * .5 + .5; vec3 k = ${v3(b.map((v, i) => v / a[i]))};
 #ifndef TONE_MAPPING
  k = k * k;
 #endif
  return fogColor * mix(vec3(1.), k, pow(q, ${f(NEVOA.exp)})); }
#endif
`;
    C.fog_fragment = '#ifdef USE_FOG\n { float nevMZ = smoothstep(fogNear, fogFar, vFogDepth) * mix(' + f(NEVOA.teto) + ', 1., smoothstep(fogFar, fogFar * 3., vFogDepth)); if (nevMZ > 0.) gl_FragColor.rgb = mix(gl_FragColor.rgb, corNevoa(normalize(vFogVis * mat3(viewMatrix))), nevMZ); }\n#endif\n';
  },
  nevoa(exp, cor) { return cor.setRGB(...tomDe(NEVOA.fria, exp), THREE.SRGBColorSpace); },
  async ceu(cena, sol) {
    const px = new THREE.DataTexture(new Uint8Array([103, 103, 103, 255]), 1, 1); px.needsUpdate = true; let t = px, tem = 1; try { t = await textura('dados/ceu/nuvens.ktx2'); } catch (e) { tem = 0; console.warn('sem a figura do ceu'); }
    const m = new THREE.ShaderMaterial({ name: 'ceu', vertexShader: CEUV, fragmentShader: CEUF(sol), side: THREE.BackSide, depthWrite: false, fog: true, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), tNuvens: { value: t }, uTem: { value: tem }, uDisco: Mapa.domo?.material.uniforms.uDisco || { value: 1 } } }); // uDisco e o mesmo que Mapa.assaCubos apaga: o sol nao entra no reflexo parado
    const o = this.malha = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), m); o.name = 'ceu'; o.userData.ceu = true; o.frustumCulled = false; o.renderOrder = 5; o.matrixAutoUpdate = false; cena.add(o); Mapa.ceu(false); cena.background = null;
  },
  /* o ajuste de brilho muda a exposicao: a neblina acompanha */
  passo() { const r = J.render, e = r?.toneMappingExposure; if (e !== expA && J.cena?.fog) { expA = e; this.nevoa(e, J.cena.fog.color); } }
};
