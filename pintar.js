/* Pone en la página lo que hay en contenido.js, y maneja calendario, galería, perfil y formulario */
{
  const C = window.CONTENIDO, q = (s, e = document) => e.querySelector(s), todos = (s, e = document) => [...e.querySelectorAll(s)];
  const e = (tag, clase, ...dentro) => { const n = document.createElement(tag); if (clase) n.className = clase; n.append(...dentro.filter((x) => x != null)); return n; };
  const foto = ([archivo, w, h, alt], carga = 'lazy') => { const i = e('img'); i.src = archivo.startsWith('subidas/') ? archivo : `media/real/${archivo}.webp`; i.width = w; i.height = h; i.alt = alt; i.loading = carga; i.decoding = 'async'; return i; };
  const dia = (f) => { const [a, m, d] = f.split('-').map(Number); return new Date(a, m - 1, d); }, larga = (f) => dia(f).toLocaleDateString('es-PE', { day: 'numeric', month: 'long', year: 'numeric' });

  /* Proyectos */
  const riel = q('.riel');
  C.proyectos.forEach((p, i) => {
    const t = e('div', 'proyecto-texto', e('p', 'cuando', p.cuando), e('h3', '', p.titulo), e('p', '', p.texto), p.mas ? e('p', '', p.mas) : null);
    const f = e('div', 'fotos'); p.fotos.forEach((x, j) => { const g = e('figure', `f${j + 1}`, foto(x)); g.style.setProperty('--w', x[1]); g.style.setProperty('--h', x[2]); f.append(g); });
    const a = e('article', `proyecto p${i + 1}`, t, f); a.dataset.fotos = p.fotos.length; riel.append(a);
  });

  /* Equipo */
  C.junta.forEach(([n, c]) => q('.junta').append(e('li', '', e('b', '', n), e('span', '', c))));
  const gente = (t, l) => e('div', '', e('dt', '', t), ...l.map((n) => e('dd', n === 'En proceso' ? 'libre' : '', n)));
  C.areas.forEach((a) => q('.areas').append(e('article', 'area', e('h3', '', a.area), e('dl', '', gente('Dirección', [a.direccion]), gente(a.sub.length > 1 ? 'Subdirecciones' : 'Subdirección', a.sub), gente('Secretaría', [a.secretaria])))));

  /* Calendario */
  const hoy = new Date(); hoy.setHours(0, 0, 0, 0); const orden = [...C.agenda].sort((a, b) => dia(a.fecha) - dia(b.fecha)), prox = orden.find((x) => dia(x.fecha) >= hoy) || orden.at(-1);
  let mes = prox ? dia(prox.fecha) : new Date(hoy); mes.setDate(1); const rejilla = q('.dias'), rotulo = q('.mes'), ficha = q('.ficha');
  const cuenta = (x) => ficha.replaceChildren(...(x ? C.agenda.filter((k) => k.fecha === x.fecha).flatMap((k) => [e('p', 'cuando', larga(k.fecha) + (dia(k.fecha) < hoy ? ', ya realizada' : '')), e('h3', '', k.titulo), e('p', '', k.texto || '')]) : [e('p', '', 'No hay actividades anotadas en este mes.')]));
  const pintaMes = () => {
    const a = mes.getFullYear(), m = mes.getMonth(), t = mes.toLocaleDateString('es-PE', { month: 'long' }); rotulo.textContent = `${t[0].toUpperCase()}${t.slice(1)} ${a}`; rejilla.replaceChildren();
    for (let i = (new Date(a, m, 1).getDay() + 6) % 7; i > 0; i--) rejilla.append(e('span'));
    const suyas = []; for (let d = 1, n = new Date(a, m + 1, 0).getDate(); d <= n; d++) {
      const f = `${a}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`, x = C.agenda.find((k) => k.fecha === f), c = e(x ? 'button' : 'span', +new Date(a, m, d) === +hoy ? 'hoy' : '', String(d));
      if (x) { c.type = 'button'; c.setAttribute('aria-label', `${larga(f)}: ${x.titulo}`); c.addEventListener('click', () => cuenta(x)); suyas.push(x); } rejilla.append(c);
    } cuenta(suyas[0]);
  };
  todos('.pasa-mes').forEach((b) => b.addEventListener('click', () => { mes.setMonth(mes.getMonth() + +b.dataset.pasa); pintaMes(); })); pintaMes();

  /* Noticias */
  const nn = q('.noticias'); if (!C.noticias.length) { q('#t-noticias').remove(); nn.remove(); } else nn.replaceChildren(...C.noticias.map((n) => e('article', '', e('p', 'cuando', larga(n.fecha)), e('h3', '', n.titulo), e('p', '', n.texto))));

  /* Galería */
  const muro = q('.muro'), visor = q('.visor'), vf = q('.visor figure'); let vistas = [], cual = 0;
  const abre = (i) => { cual = (i + vistas.length) % vistas.length; const x = vistas[cual]; vf.replaceChildren(foto(x, 'eager'), e('figcaption', '', x[3])); if (!visor.open) visor.showModal(); };
  const cuelga = (de) => { vistas = C.galeria.filter((x) => !de || x[4] === de); muro.replaceChildren(...vistas.map((x, i) => { const b = e('button', '', foto(x), e('span', '', x[3])); b.type = 'button'; b.addEventListener('click', () => abre(i)); return b; })); };
  ['', ...new Set(C.galeria.map((x) => x[4]))].forEach((g, i) => { const b = e('button', '', g || 'Todas'); b.type = 'button'; b.setAttribute('aria-pressed', !i); b.addEventListener('click', () => { todos('.filtros button').forEach((o) => o.setAttribute('aria-pressed', o === b)); cuelga(g); if (!matchMedia('(prefers-reduced-motion: reduce)').matches) [...muro.children].forEach((n, k) => n.animate([{ opacity: 0, transform: 'translateY(40px)' }, { opacity: 1, transform: 'none' }], { duration: 900, delay: k * 45, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' })); }); q('.filtros').append(b); }); cuelga('');
  todos('[data-foto]').forEach((b) => b.addEventListener('click', () => abre(cual + +b.dataset.foto))); q('.cierra').addEventListener('click', () => visor.close());
  visor.addEventListener('click', (ev) => { if (ev.target === visor) visor.close(); }); visor.addEventListener('keydown', (ev) => { if (ev.key === 'ArrowRight') abre(cual + 1); if (ev.key === 'ArrowLeft') abre(cual - 1); });

  /* Documentos */
  const subidos = C.documentos.filter((d) => d.archivo); if (!subidos.length) q('#documentos').remove(); // sin documentos no hay sección
  subidos.forEach((d) => { const a = e('a', '', 'Abrir documento'); a.href = d.archivo; q('.biblioteca').append(e('div', '', e('dt', '', d.nombre), e('dd', '', a))); });

  /* Perfil: se toca una palabra y se lee qué significa */
  const dice = q('.perfil-dice'), palabras = todos('.perfil button'); const elige = (b) => { palabras.forEach((o) => o.setAttribute('aria-pressed', o === b)); dice.textContent = b.dataset.dice; dice.getAnimations().forEach((a) => a.cancel()); if (!matchMedia('(prefers-reduced-motion: reduce)').matches) dice.animate([{ opacity: 0, transform: 'translateY(26px)' }, { opacity: 1, transform: 'none' }], { duration: 700, easing: 'cubic-bezier(.16,1,.3,1)' }); };
  palabras.forEach((b) => { b.addEventListener('click', () => elige(b)); b.addEventListener('pointerenter', (ev) => { if (ev.pointerType === 'mouse') elige(b); }); }); elige(palabras[0]);

  /* Formulario: arma el correo en el programa de quien escribe. La página no guarda nada. */
  const f = q('.formulario'), aviso = q('.enviado'); C.areas.forEach((a) => q('#area').append(e('option', '', a.area)));
  const [ins, con] = todos('.solo-inscripcion', f), pasa = () => { const c = q('#f-con').checked; ins.hidden = ins.disabled = c; con.hidden = con.disabled = !c; q('.pregunta').textContent = c ? 'Tu mensaje' : 'Por qué quieres unirte'; }; todos('.elige input').forEach((r) => r.addEventListener('change', pasa)); pasa();
  const NOMBRES = { nombre: 'Nombre', edad: 'Edad', lugar: 'Dónde vive', celular: 'Celular', area: 'Área que le interesa', motivo: 'Motivo', responder: 'Responder a' };
  const texto = () => { const d = new FormData(f); return `${d.get('mensaje').trim()}\n\n${Object.entries(NOMBRES).filter(([k]) => d.get(k)).map(([k, t]) => `${t}: ${d.get(k).trim()}`).join('\n')}`; };
  const asunto = () => { const d = new FormData(f); return `${d.get('motivo') || 'Inscripción'} - ${d.get('nombre').trim()}`; }, dicho = q('.enviado span'), boton = q('button.boton', f), tactil = matchMedia('(pointer: coarse)').matches;
  if (tactil) q('.escribe').href = `mailto:${C.correo}`; // en el celular, el programa de correo sí está
  if (C.entrar || C.integrantes) { const a = e('a', '', 'Entrada para integrantes'); a.href = C.entrar ? 'entrar' : 'integrantes.html'; q('footer').lastElementChild.before(a); }
  if (C.entrar) { // con el servidor encendido el mensaje llega directo al panel del equipo
    q('.como-sale').textContent = 'Tu mensaje llega directo al equipo.'; q('.quien-ve').textContent = 'Tus datos solo los ve el equipo directivo.'; boton.firstElementChild.textContent = 'Enviar'; q('.copia-mensaje').hidden = true;
  }
  f.addEventListener('submit', async (ev) => {
    ev.preventDefault(); aviso.hidden = true;
    if (C.entrar) {
      boton.disabled = true; let r; try { r = await fetch('api/mensajes', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(Object.fromEntries(new FormData(f))) }).then(async (x) => ({ ok: x.ok, ...(await x.json()) })); } catch { r = { error: 'No hay conexión. Prueba otra vez.' }; }
      dicho.textContent = r.ok ? '¡Listo! Tu mensaje ya llegó al equipo de Semillitas.' : r.error; if (r.ok) { f.reset(); pasa(); } boton.disabled = false;
    } else if (tactil) location.href = `mailto:${C.correo}?subject=${encodeURIComponent(asunto())}&body=${encodeURIComponent(texto())}`;
    else open(`https://mail.google.com/mail/?view=cm&fs=1&to=${C.correo}&su=${encodeURIComponent(asunto())}&body=${encodeURIComponent(texto())}`, '_blank', 'noopener');
    aviso.hidden = false;
  });
  const copia = (b, t) => b.addEventListener('click', async () => { const antes = b.textContent; try { await navigator.clipboard.writeText(t()); b.textContent = 'Copiado'; } catch { b.textContent = 'No se pudo copiar'; } setTimeout(() => { b.textContent = antes; }, 2200); });
  copia(q('.copia-mensaje'), texto); copia(q('.copia-correo'), () => C.correo);
}
