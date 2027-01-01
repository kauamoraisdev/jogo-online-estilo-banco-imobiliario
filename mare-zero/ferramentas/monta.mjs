// Junta src/ em jogo.js. Uso: node ferramentas/monta.mjs [saida]  (dev: sem minificar com DEV=1)
import {build} from 'esbuild';import path from 'path';import {fileURLToPath} from 'url';
import {createHash} from 'crypto';import fs from 'fs';const R=path.join(path.dirname(fileURLToPath(import.meta.url)),'..');
/* versao das regras e do mapa: celular com versao diferente nao entra na mesma sala */function ver(){const h=createHash('sha1');for(const d of ['src','src/telas','dados/mapa'])for(const f of fs.readdirSync(R+'/'+d).sort())if(/\.(js|json|bin)$|colisao\.glb$/.test(f))h.update(f).update(fs.readFileSync(R+'/'+d+'/'+f));return h.digest('hex').slice(0,8)}
await build({entryPoints:[R+'/src/main.js'],bundle:true,format:'esm',target:['safari15','chrome100'],minify:!process.env.DEV,sourcemap:process.env.DEV?'inline':false,outfile:process.argv[2]||R+'/jogo.js',loader:{'.glsl':'text','.json':'json'},logLevel:'warning',define:{VERSAO:JSON.stringify(ver())}});
if(!process.argv[2]){const {execFileSync}=await import('child_process');console.log(execFileSync('node',[R+'/ferramentas/lista-sw.mjs'],{encoding:'utf8'}).trim())}console.log('ok');
