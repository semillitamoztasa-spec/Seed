// El que hace cumplir los niveles. Corre dentro de GitHub, donde nadie del equipo lo puede tocar: mira quién firma cada cambio y si le toca.
import { MOLDES, revisa } from './moldes.mjs'; import { aFichas, aPagina, subidas, foto } from './fichas.js'; import { puede, revisaPersonas } from './permisos.js'; import { verifica, huella, de64 } from './caja.js'; import { junta } from './nube.js';
const no = (t) => { throw Object.assign(new Error(t), { dicho: true }); }, letras = (b) => new TextDecoder('latin1').decode(b);
const PRIVADO = /^privado\/[0-9a-f]{20}\.bin$/, SUBIDA = /^subidas\/[0-9a-f]{20}\.(webp|png|pdf)$/, TOPE = 4e6;
const archivo = async (partes, firmados, path) => { const t = partes.get(path) ?? no('Falta un archivo. Prueba otra vez.'); if (!Object.hasOwn(firmados, path) || firmados[path] !== (await huella(t))) no('Un archivo no es el que se firmó.'); let b; try { b = de64(t); } catch { no('Un archivo llegó roto. Prueba otra vez.'); } if (b.length > TOPE) no('Un archivo pesa demasiado.'); const c = letras(b.subarray(0, 12)); if (/webp$/.test(path) ? !/^RIFF[^]{4}WEBP/.test(c) : /png$/.test(path) ? !c.startsWith('\x89PNG') : /pdf$/.test(path) && !c.startsWith('%PDF-')) no('Un archivo no es lo que dice ser.'); return { path, contents: t }; };

/** Decide si el pedido vale para lo publicado ahora (`u`). Devuelve el cambio, listo para publicar. */
export const decide = async (u, partes, numero) => {
  let t, f, p; try { ({ t, f } = JSON.parse(new TextDecoder().decode(de64(partes.get('pedido'))))); p = JSON.parse(t); } catch { no('El pedido llegó incompleto.'); } if (!p || typeof p !== 'object') no('El pedido llegó incompleto.');
  if (!u.caja) no('El espacio del equipo no está activado.'); const caja = JSON.parse(u.caja), yo = caja.personas.find((x) => x.id === p.quien) ?? no('Ya no tienes acceso.');
  if (!(await verifica(yo.firma, t, f))) no('La firma no es válida.'); if (p.numero !== numero) no('Este pedido ya se usó.');
  const firmados = p.archivos && typeof p.archivos === 'object' ? p.archivos : {}, arma = (l) => Promise.all(l.map((x) => archivo(partes, firmados, x)));
  if (p.parte === 'caja') {
    if (p.antes !== (await huella(u.caja))) no('Otra persona cambió esta parte hace un momento.'); let n; try { n = JSON.parse(p.valor); } catch { no('El pedido llegó roto.'); }
    if (!n || n.v !== caja.v || n.sal !== caja.sal || typeof n.nombres !== 'string' || typeof n.datos !== 'string' || n.nombres.length > 2e5 || n.datos.length > 2e6) no('El pedido no es válido.'); revisaPersonas(yo, caja.personas, n.personas);
    if (n.nombres !== caja.nombres && !puede(yo, 'personas')) no('No tienes permiso para cambiar a las personas.'); if (n.datos !== caja.datos && !puede(yo, 'privado') && !puede(yo, 'personas')) no('No tienes permiso para los comunicados internos.');
    const altas = Object.keys(firmados), bajas = Array.isArray(p.bajas) ? [...new Set(p.bajas)] : []; if ((altas.length || bajas.length) && !puede(yo, 'privado')) no('No tienes permiso para los documentos internos.');
    if (altas.some((x) => !PRIVADO.test(x) || u.privados.includes(x)) || bajas.some((x) => !u.privados.includes(x))) no('Un archivo no va ahí.');
    return { titulo: 'Espacio de integrantes', cambio: { caja: JSON.stringify({ v: n.v, sal: n.sal, personas: n.personas, nombres: n.nombres, datos: n.datos }), altas: await arma(altas), bajas } };
  }
  const k = p.parte, M = Object.hasOwn(MOLDES, k) && !MOLDES[k].privado ? MOLDES[k] : no('Esa parte no existe.'); if (!puede(yo, k)) no(`No tienes permiso para cambiar «${M.titulo}».`);
  if (p.antes !== (await huella(JSON.stringify(u.pagina[k])))) no('Otra persona cambió esta parte hace un momento.');
  const C = aFichas(u.pagina); let lista; try { lista = aFichas({ ...u.pagina, [k]: p.valor })[k]; } catch { no('El pedido no es válido.'); }
  const medida = (x) => Number.isInteger(x) && x > 0 && x <= 4000, pedida = (ref) => (k === 'galeria' ? lista.map((x) => x.foto) : lista.flatMap((x) => x.fotos ?? [])).find((x) => x.archivo === ref);
  const limpia = revisa(k, lista, (ref, _, tipo) => { if (tipo === 'pdf') { const ya = C.documentos.find((d) => d.archivo?.id === ref); return ya ? ya.archivo : /\.pdf$/.test(ref) && SUBIDA.test(ref) && partes.has(ref) ? { id: ref, nombre: '' } : null; } const ya = foto(C, ref); if (ya) return ya; const x = pedida(ref); return /\.(webp|png)$/.test(ref) && SUBIDA.test(ref) && partes.has(ref) && medida(x?.w) && medida(x?.h) ? x : null; });
  const pagina = aPagina({ ...C, [k]: limpia }, u.pagina), hay = subidas(u.pagina), van = subidas(pagina); return { titulo: `Cambio en ${M.titulo}`, cambio: { pagina, altas: await arma([...van].filter((x) => !hay.has(x))), bajas: [...hay].filter((x) => !van.has(x)) } };
};
/** Atiende un pedido. Si alguien publica justo a la vez, vuelve a mirar con lo nuevo. */
export const atiende = async (n, comentarios, numero) => { const partes = junta(comentarios); for (let v = 1; ; v++) { const u = await n.lee(), { titulo, cambio } = await decide(u, partes, numero); try { return (await n.publica(u, cambio, titulo)).oid; } catch (er) { if (v > 4 || (await n.lee()).oid === u.oid) throw er; } } };
