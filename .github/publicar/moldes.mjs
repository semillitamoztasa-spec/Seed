// Qué se puede cambiar y con qué forma. Lo usan el panel (para dibujar los formularios)
// y el servidor (para rechazar cualquier cosa que no encaje).
export const MOLDES = {
  noticias: { titulo: 'Noticias', uno: 'noticia', ayuda: 'Salen en la página, en «Noticias y comunicados». La más nueva va primero.', nombre: 'titulo', campos: { fecha: { t: 'fecha', n: 'Fecha', oblig: true }, titulo: { t: 'texto', n: 'Título', max: 140, oblig: true }, texto: { t: 'largo', n: 'Texto', max: 4000, oblig: true } } },
  agenda: { titulo: 'Agenda', uno: 'actividad', ayuda: 'Salen marcadas en el calendario de la página.', nombre: 'titulo', campos: { fecha: { t: 'fecha', n: 'Fecha', oblig: true }, titulo: { t: 'texto', n: 'Actividad', max: 140, oblig: true }, texto: { t: 'largo', n: 'Hora, lugar y detalles', max: 1000 } } },
  proyectos: { titulo: 'Proyectos', uno: 'proyecto', ayuda: 'Los proyectos de la página, en este orden.', nombre: 'titulo', campos: { titulo: { t: 'texto', n: 'Nombre', max: 100, oblig: true }, cuando: { t: 'texto', n: 'Fecha o lugar', max: 80, oblig: true }, texto: { t: 'largo', n: 'De qué trata', max: 600, oblig: true }, mas: { t: 'largo', n: 'Un poco más', max: 600 }, fotos: { t: 'fotos', n: 'Fotos', max: 8 } } },
  galeria: { titulo: 'Galería', uno: 'foto', ayuda: 'Las fotos de la página. La agrupación sirve para los filtros.', nombre: 'texto', campos: { foto: { t: 'foto', n: 'Foto', oblig: true }, texto: { t: 'texto', n: 'Qué se ve', max: 120, oblig: true }, proyecto: { t: 'texto', n: 'Proyecto al que pertenece', max: 60, oblig: true } } },
  junta: { titulo: 'Junta directiva', uno: 'persona', ayuda: 'Los cargos principales.', nombre: 'nombre', campos: { nombre: { t: 'texto', n: 'Nombre completo', max: 100, oblig: true }, cargo: { t: 'texto', n: 'Cargo', max: 80, oblig: true } } },
  areas: { titulo: 'Áreas', uno: 'área', ayuda: 'Si un puesto está libre, escribe «En proceso».', nombre: 'area', campos: { area: { t: 'texto', n: 'Área', max: 100, oblig: true }, direccion: { t: 'texto', n: 'Dirección', max: 100, oblig: true }, sub: { t: 'lista', n: 'Subdirecciones, una por línea', max: 12 }, secretaria: { t: 'texto', n: 'Secretaría', max: 100, oblig: true } } },
  documentos: { titulo: 'Documentos públicos', uno: 'documento', ayuda: 'Cualquiera puede abrirlos desde la página. Los internos van en otra sección.', nombre: 'nombre', campos: { nombre: { t: 'texto', n: 'Nombre', max: 120, oblig: true }, archivo: { t: 'pdf', n: 'Archivo PDF' } } },
  comunicados: { privado: true, titulo: 'Comunicados internos', uno: 'comunicado', ayuda: 'Solo los leen los integrantes, cuando entran.', nombre: 'titulo', campos: { fecha: { t: 'fecha', n: 'Fecha', oblig: true }, titulo: { t: 'texto', n: 'Título', max: 140, oblig: true }, texto: { t: 'largo', n: 'Texto', max: 6000, oblig: true }, archivo: { t: 'pdf', n: 'PDF adjunto' } } },
  internos: { privado: true, titulo: 'Documentos internos', uno: 'documento', ayuda: 'Solo los abren los integrantes, cuando entran.', nombre: 'nombre', campos: { nombre: { t: 'texto', n: 'Nombre', max: 120, oblig: true }, archivo: { t: 'pdf', n: 'Archivo PDF', oblig: true } } },
};
export const ROLES = { direccion: 'Equipo directivo', integrante: 'Integrante' };

const mal = (t) => { throw Object.assign(new Error(t), { estado: 400 }); };
// Limpia lo que llega: solo deja los campos del molde, con su tipo y su medida. `archivo(ref, privado, tipo)` dice si existe.
export const revisa = (clave, lista, archivo) => {
  const M = Object.hasOwn(MOLDES, clave) ? MOLDES[clave] : mal('Esa sección no existe.'); if (!Array.isArray(lista) || lista.length > 300) mal('La lista no es válida.');
  return lista.map((x) => {
    if (!x || typeof x !== 'object') mal('Hay una ficha mal formada.'); const o = {};
    for (const [k, c] of Object.entries(M.campos)) {
      let v = Object.hasOwn(x, k) ? x[k] : null;
      const cadena = (s, max) => { if (typeof s !== 'string') mal(`Revisa «${c.n}».`); s = s.replace(/[\u0000-\u0008\u000b-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, '').trim(); if (s.length > max) mal(`«${c.n}» es demasiado largo. Caben ${max} letras.`); return s; };
      const foto = (f) => { if (!f || typeof f !== 'object') mal('Falta elegir la foto.'); const r = archivo(String(f.archivo || ''), !!M.privado, 'foto') || mal('Esa foto ya no está. Súbela de nuevo.'); return { archivo: r.archivo, w: r.w, h: r.h, ...(c.t === 'fotos' ? { alt: cadena(f.alt ?? '', 200) || mal('Escribe qué se ve en cada foto. Lo leen las personas ciegas.') } : {}) }; };
      if (c.t === 'texto' || c.t === 'largo') { v = cadena(v ?? '', c.max); if (c.t === 'texto') v = v.replace(/\s+/g, ' '); }
      else if (c.t === 'fecha') { v = cadena(v ?? '', 10); if (v && (!/^\d{4}-\d{2}-\d{2}$/.test(v) || Number.isNaN(+new Date(v)) || new Date(v).toISOString().slice(0, 10) !== v)) mal('La fecha no es válida.'); }
      else if (c.t === 'lista') { if (!Array.isArray(v ?? [])) mal(`Revisa «${c.n}».`); v = (v ?? []).map((s) => cadena(s, 100)).filter(Boolean); if (v.length > c.max) mal(`Caben ${c.max} en «${c.n}».`); }
      else if (c.t === 'foto') v = foto(v);
      else if (c.t === 'fotos') { if (!Array.isArray(v ?? [])) mal('Revisa las fotos.'); v = (v ?? []).map(foto); if (v.length > c.max) mal(`Caben ${c.max} fotos.`); }
      else if (c.t === 'pdf') { if (v) { const r = archivo(String(v.id || ''), !!M.privado, 'pdf') || mal('Ese archivo ya no está. Súbelo de nuevo.'); v = { id: r.id, nombre: r.nombre }; } }
      if (c.oblig && !v) mal(`Falta «${c.n}».`); if (v !== null && v !== '') o[k] = v; else if (c.t === 'largo' || c.t === 'texto') o[k] = '';
    } return o;
  });
};
