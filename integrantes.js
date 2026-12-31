// Espacio para integrantes: baja la caja cifrada y la abre aquí mismo, con el código de cada persona. El código nunca sale de este aparato.
import { abre, limpiaCodigo, descifra, de64 } from './caja.js';
const q = (s, d = document) => d.querySelector(s), e = (tag, clase, ...dentro) => { const n = document.createElement(tag); if (clase) n.className = clase; n.append(...dentro.flat().filter((x) => x != null)); return n; };
const larga = (f) => { const [a, m, d] = f.split('-').map(Number); return new Date(a, m - 1, d).toLocaleDateString('es-PE', { day: 'numeric', month: 'long', year: 'numeric' }); }, hoy = new Date().toLocaleDateString('en-CA'), CLAVE = 'semillitas-codigo', minuto = Math.floor(Date.now() / 60000);
const recuerdo = { lee: () => { try { return localStorage.getItem(CLAVE); } catch { return null; } }, pon: (c) => { try { if (c) localStorage.setItem(CLAVE, c); else localStorage.removeItem(CLAVE); } catch {} } };
const puerta = q('main'), f = q('form'), mal = q('.mal'), boton = q('button', f);
const trae = async (ruta) => { let r; try { r = await fetch(ruta, { cache: 'no-cache' }); } catch { throw new Error('No hay internet. Prueba otra vez.'); } if (r.status === 404) return null; if (!r.ok) throw new Error('La página no respondió bien. Prueba en un minuto.'); return r; };

const baja = (a) => {
  const b = e('button', 'baja', 'Descargar PDF'); b.type = 'button'; b.setAttribute('aria-label', `Descargar ${a.nombre}`);
  b.addEventListener('click', async () => { b.disabled = true; b.textContent = 'Abriendo…'; let dice = 'Descargar PDF'; try { const r = await trae(a.id); if (!r) throw new Error(); const u = URL.createObjectURL(new Blob([await descifra(de64(a.llave), new Uint8Array(await r.arrayBuffer()))], { type: 'application/pdf' })), l = e('a'); l.href = u; l.download = a.nombre; l.click(); setTimeout(() => URL.revokeObjectURL(u), 60000); } catch { dice = 'No se pudo. Probar otra vez'; } b.disabled = false; b.textContent = dice; }); return b;
};
const agenda = () => new Promise((listo) => { const s = document.createElement('script'); s.src = `contenido.js?${minuto}`; s.onload = () => listo((window.CONTENIDO?.agenda || []).filter((x) => x.fecha >= hoy).sort((a, b) => a.fecha.localeCompare(b.fecha))); s.onerror = () => listo([]); document.head.append(s); });
const muestra = async ({ datos: d }) => {
  const viene = await agenda(), titulo = e('h1', '', 'Comunicados'), partes = [e('section', 'avisos', titulo, d.comunicados.length ? d.comunicados.map((c) => e('article', 'aviso', e('p', 'cuando', larga(c.fecha)), e('div', '', e('h2', '', c.titulo), e('p', 'texto', c.texto), c.archivo ? baja(c.archivo) : null))) : e('p', '', 'Por ahora no hay comunicados.'))];
  if (viene.length) partes.push(e('section', 'viene', e('h2', '', 'Lo que viene'), e('ul', '', viene.map((x) => e('li', '', e('p', 'cuando', larga(x.fecha)), e('div', '', e('h3', '', x.titulo), x.texto ? e('p', '', x.texto) : null))))));
  if (d.internos.length) partes.push(e('section', 'papeles', e('h2', '', 'Documentos'), e('ul', '', d.internos.map((x) => e('li', '', e('span', '', x.nombre), baja(x.archivo))))));
  const n = e('main', 'dentro', partes); puerta.replaceWith(n); q('.salir').hidden = false; titulo.tabIndex = -1; titulo.focus({ preventScroll: true }); scrollTo(0, 0);
};
const entra = async (texto, guardar) => {
  const c = limpiaCodigo(texto); if (!c) throw new Error('El código tiene 20 letras y números. Revisa que esté completo.');
  const r = await trae(`privado/caja.json?${minuto}`); if (!r) throw new Error('Este espacio todavía no está activado.');
  const d = await abre(await r.json(), c); if (!d) { recuerdo.pon(null); throw new Error('Ese código no abre. Si es nuevo, espera dos minutos; si no, pide otro al equipo.'); }
  recuerdo.pon(guardar ? c : null); await muestra(d);
};
f.addEventListener('submit', async (ev) => { ev.preventDefault(); mal.textContent = ''; boton.disabled = true; try { await entra(f.codigo.value, f.recuerda.checked); } catch (er) { mal.textContent = er.message; f.codigo.focus(); } boton.disabled = false; });
q('.salir').addEventListener('click', () => { recuerdo.pon(null); location.reload(); });
// El enlace que manda la aplicación trae el código después de «#»: esa parte no viaja por internet. Se quita de la barra apenas se lee.
const llega = location.hash.slice(1), antes = recuerdo.lee(); if (llega) history.replaceState(null, '', location.pathname);
if (llega) { f.codigo.value = llega; f.recuerda.checked = !!antes; } else if (antes) { f.codigo.value = antes; f.recuerda.checked = true; f.requestSubmit(); }
