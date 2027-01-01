/* Baixar arquivo com internet ruim: tenta 4 vezes (espera 0,5 / 1,5 / 4 s). Se nao der, o erro sai com .rede = true e a tela de abertura oferece "Tentar de novo" (main.js). Dono: diretor. */
export const espera = ms => new Promise(f => setTimeout(f, ms));
export async function tenta(f, esp = [500, 1500, 4000]) { for (let i = 0; ; i++) try { return await f(i); } catch (e) { if (i >= esp.length) { const x = e instanceof Error ? e : new Error('arquivo nao chegou'); x.rede = true; throw x; } await espera(esp[i]); } }
export const json = u => tenta(async () => { const r = await fetch(u); if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); });
