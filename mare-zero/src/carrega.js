/* Carregadores compartilhados (GLB com meshopt e KTX2, texturas KTX2, HDR). Todos usam daqui para nao duplicar trabalhadores. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { J } from './base.js';
import { tenta } from './baixa.js';
let g, k; const guardado = new Map();
const kt = () => k || (k = new KTX2Loader().setTranscoderPath('lib/basis/').setWorkerLimit(2).detectSupport(J.render));
/* depois que a textura sobe para a placa de video, a copia da memoria comum vai embora (~73 MB). Quem marcar needsUpdate de novo numa textura ja usada precisa recarregar o arquivo. */
const larga = t => { t.onUpdate = null; t.mipmaps = t.mipmaps.map(m => ({ width: m.width, height: m.height, data: null })); }, leve = t => { if (t?.isCompressedTexture) t.onUpdate = larga; return t; };
const levesDe = r => { r.scene.traverse(o => { for (const m of [].concat(o.material || [])) for (const k in m) if (m[k]?.isTexture) leve(m[k]); }); return r; };
const umGltf = ((u, prog) => { if (!g) g = new GLTFLoader().setKTX2Loader(kt()).setMeshoptDecoder(MeshoptDecoder); return g.loadAsync(u, prog).then(levesDe); }),
  /* o decodificador que falhou ao baixar fica quebrado para sempre: depois de duas falhas comeca com um novo */
  nova = f => tenta(async i => { const a = k; try { return await f(); } catch (e) { if (i && k === a) k = g = null; throw e; } });
export const gltf = (u, prog) => nova(() => umGltf(u, prog));
export const textura = (u, { srgb = false, repete = false, aniso = 1 } = {}) => { if (!guardado.has(u)) guardado.set(u, nova(() => u.endsWith('.ktx2') ? kt().loadAsync(u) : new THREE.TextureLoader().loadAsync(u)).catch(e => { guardado.delete(u); throw e; }).then(t => { t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; if (repete) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; t.needsUpdate = true; return leve(t); })); return guardado.get(u); };
export const soltaTrabalhadores = () => { k?.dispose(); k = null; g = null; };
