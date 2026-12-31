// Lo arranca GitHub (publicar.yml) cuando la aplicación cierra un pedido. Contesta en el mismo pedido: { listo } o { error }.
import { readFileSync } from 'node:fs'; import { atiende } from './revisa.js'; import { nube } from './nube.js';
const { issue } = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8')), [dueno, repo] = process.env.GITHUB_REPOSITORY.split('/'), base = `/repos/${dueno}/${repo}`;
const api = async (metodo, ruta, cuerpo) => { const r = await fetch(`${process.env.GITHUB_API_URL}${ruta}`, { method: metodo, headers: { authorization: `Bearer ${process.env.GITHUB_TOKEN}`, accept: 'application/vnd.github+json', 'x-github-api-version': '2022-11-28', 'user-agent': 'semillitas' }, body: cuerpo && JSON.stringify(cuerpo) }); if (!r.ok) throw new Error(`GitHub contestó ${r.status}`); return r.json(); };
const pide = async (query, variables) => { const r = await api('POST', '/graphql', { query, variables }); if (r.errors) throw new Error(r.errors[0].message); return r.data; };
const todos = []; for (let p = 1; p < 20; p++) { const l = await api('GET', `${base}/issues/${issue.number}/comments?per_page=100&page=${p}`); todos.push(...l); if (l.length < 100) break; }
if (todos.some((c) => c.user.login === 'github-actions[bot]')) { console.log('Ya estaba atendido.'); process.exit(0); }
const mios = todos.filter((c) => c.user.login === dueno).map((c) => c.body); let r;
try { if (mios.length) { await atiende(nube(pide, { dueno, repo, rama: process.env.RAMA }), mios, issue.number); r = { listo: true }; } else r = { listo: true, vacio: true }; } catch (er) { console.log(er.message); r = { error: er.dicho || er.estado === 400 ? er.message : 'GitHub no pudo publicar el cambio. Prueba otra vez.' }; }
// Lo que publica este programa no actualiza la página si no se pide. En la prueba vacía, si no se puede, se avisa.
if (r.listo) await api('POST', `${base}/pages/builds`).catch((er) => { console.log(`No se pudo pedir que la página se actualice: ${er.message}`); if (r.vacio) r = { error: 'GitHub contestó, pero no dejó actualizar la página. Avisa a quien hizo la aplicación.' }; });
await api('POST', `${base}/issues/${issue.number}/comments`, { body: JSON.stringify(r) }); console.log(JSON.stringify(r));
