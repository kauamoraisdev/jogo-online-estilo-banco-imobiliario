/* Carregadores compartilhados (GLB com meshopt e KTX2, texturas KTX2, HDR). Todos usam daqui para nao duplicar trabalhadores. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { J } from './base.js';
let g, k; const guardado = new Map();
const kt = () => k || (k = new KTX2Loader().setTranscoderPath('lib/basis/').setWorkerLimit(2).detectSupport(J.render));
export const gltf = (u, prog) => { if (!g) g = new GLTFLoader().setKTX2Loader(kt()).setMeshoptDecoder(MeshoptDecoder); return g.loadAsync(u, prog); };
export const textura = (u, { srgb = false, repete = false, aniso = 1 } = {}) => { if (!guardado.has(u)) guardado.set(u, (u.endsWith('.ktx2') ? kt().loadAsync(u) : new THREE.TextureLoader().loadAsync(u)).then(t => { t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; if (repete) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; t.needsUpdate = true; return t; })); return guardado.get(u); };
export const soltaTrabalhadores = () => { k?.dispose(); k = null; g = null; };
