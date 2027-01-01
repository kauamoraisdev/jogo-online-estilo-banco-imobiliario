// Junta src/ em jogo.js. Uso: node ferramentas/monta.mjs [saida]  (dev: sem minificar com DEV=1)
import {build} from 'esbuild';import path from 'path';import {fileURLToPath} from 'url';
const R=path.join(path.dirname(fileURLToPath(import.meta.url)),'..');
await build({entryPoints:[R+'/src/main.js'],bundle:true,format:'esm',target:['safari15','chrome100'],minify:!process.env.DEV,sourcemap:process.env.DEV?'inline':false,outfile:process.argv[2]||R+'/jogo.js',loader:{'.glsl':'text','.json':'json'},logLevel:'warning'});
if(!process.argv[2]){const {execFileSync}=await import('child_process');console.log(execFileSync('node',[R+'/ferramentas/lista-sw.mjs'],{encoding:'utf8'}).trim())}console.log('ok');
