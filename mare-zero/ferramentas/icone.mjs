/* Gera icone.png (512) e icone-180.png (iPhone) a partir de ferramentas/icone.svg. Uso: node ferramentas/icone.mjs [pasta de provas]
   Com a pasta, grava tambem uma folha com o icone em 180, 120, 60 e 40 px, redondo (mascara do Android) e com canto do iPhone. */
import fs from 'fs';import path from 'path';import {fileURLToPath} from 'url';import {createRequire} from 'module';const {chromium}=createRequire('/')('playwright');
const R=path.join(path.dirname(fileURLToPath(import.meta.url)),'..'),svg=fs.readFileSync(R+'/ferramentas/icone.svg','utf8'),u='data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64'),b=await chromium.launch(),pg=await b.newPage();
const tira=async(w,h,html,arq)=>{await pg.setViewportSize({width:w,height:h});await pg.setContent('<style>*{margin:0}body{background:#8a9096;display:flex;flex-wrap:wrap;gap:14px;align-items:center}img{display:block}</style>'+html);await pg.waitForFunction(()=>[...document.images].every(i=>i.complete));await pg.screenshot({path:arq})};
for(const [n,t] of [['icone.png',512],['icone-180.png',180]])await tira(t,t,`<img src="${u}" width="${t}" height="${t}">`,R+'/'+n);
if(process.argv[2])await tira(620,420,[180,120,60,40].map(t=>`<img src="${u}" width="${t}" style="border-radius:50%"><img src="${u}" width="${t}" style="border-radius:22%">`).join(''),process.argv[2]+'/icone-prova.png');
await b.close();
