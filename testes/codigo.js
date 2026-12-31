// digita de verdade, tecla por tecla e por toque, no nome e no codigo
const {chromium,devices}=require('playwright');(async()=>{const b=await chromium.launch();const c=await b.newContext({...devices['iPhone 13'],defaultBrowserType:undefined});const p=await c.newPage();await p.goto(process.argv[2]||'http://localhost:8130/');
await p.tap('#nome');await p.keyboard.type('Bia');await p.tap('#codigo');await p.keyboard.type('abcd');const n=await p.inputValue('#nome'),v=await p.inputValue('#codigo');await p.keyboard.press('Enter');await p.waitForTimeout(300);const t=await p.textContent('#app');
const ok=n==='Bia'&&v==='abcd'&&t.includes('ABCD');console.log(n,v,t.slice(0,60),ok?'OK':'FALHOU');await b.close();process.exit(ok?0:1)})()
