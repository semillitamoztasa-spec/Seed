{
  const q = (s, e = document) => e.querySelector(s), todos = (s, e = document) => [...e.querySelectorAll(s)], raiz = document.documentElement;
  const calma = matchMedia('(prefers-reduced-motion: reduce)').matches, raton = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const red = navigator.connection || {}, ahorro = !!red.saveData || /2g/.test(red.effectiveType || '');
  const entre = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), suave = (a, b, x) => { const k = entre((x - a) / (b - a)); return k * k * (3 - 2 * k); };

  /* ---------- Textos que brotan: se parten en palabras o letras ---------- */
  const parte = (el, porLetra) => {
    if (!el.closest('a')) { el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim()); if (el.matches('p, span')) el.setAttribute('role', 'text'); }
    let i = 0; const recorre = (nodo) => [...nodo.childNodes].forEach((n) => {
      if (n.nodeType === 1) { if (n.tagName !== 'SMALL' && n.tagName !== 'BR') recorre(n); return; } if (n.nodeType !== 3) return;
      const f = document.createDocumentFragment();
      for (const t of n.textContent.split(/(\s+)/)) {
        if (!t) continue; if (/^\s+$/.test(t)) { f.append(' '); continue; }
        const c = document.createElement('span'); c.setAttribute('aria-hidden', 'true');
        if (porLetra) { c.className = 'corte'; for (const x of t) { const l = document.createElement('span'); l.className = 'l'; l.style.setProperty('--i', i++); l.textContent = x; c.append(l); } }
        else { c.className = 'p'; const s = document.createElement('span'); s.style.setProperty('--i', i++); s.textContent = t; c.append(s); }
        f.append(c);
      } n.replaceWith(f);
    }); recorre(el);
  };
  todos('.frase').forEach((f) => f.classList.add('palabras')); todos('.palabras').forEach((e) => parte(e)); todos('.letras').forEach((e) => parte(e, true));

  /* ---------- Menú ---------- */
  const cab = q('.cabecera'), menu = q('#menu'), abre = q('.abre-menu');
  const ponMenu = (si) => { menu.classList.toggle('abierto', si); raiz.classList.toggle('menu-abierto', si); abre.setAttribute('aria-expanded', si); abre.textContent = si ? 'Cerrar' : 'Menú'; };
  abre.addEventListener('click', () => ponMenu(!menu.classList.contains('abierto')));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) ponMenu(false); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.classList.contains('abierto')) { ponMenu(false); abre.focus(); } });

  /* ---------- Rueda del ratón con inercia ---------- */
  if (raton && !calma) {
    let meta = scrollY, va = false; const alto = () => raiz.scrollHeight - innerHeight;
    const paso = () => { const d = meta - scrollY; if (Math.abs(d) < 1) { va = false; return; } const antes = scrollY; scrollTo({ top: scrollY + (Math.abs(d) < 8 ? Math.sign(d) : d * 0.13), behavior: 'instant' }); if (scrollY === antes) { va = false; return; } requestAnimationFrame(paso); };
    addEventListener('wheel', (e) => { if (e.ctrlKey || e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return; e.preventDefault(); if (!va) meta = scrollY; meta = entre(meta + e.deltaY * (e.deltaMode === 1 ? 30 : e.deltaMode === 2 ? innerHeight : 1), 0, alto()); if (!va) { va = true; requestAnimationFrame(paso); } }, { passive: false });
    for (const t of ['keydown', 'pointerdown', 'hashchange']) addEventListener(t, () => { va = false; meta = scrollY; });
  }

  /* ---------- La película: planos vivos y vuelos de cámara entre ellos ---------- */
  const PLANOS = ['campo', 'semilla', 'agua', 'brote', 'flor', 'final'], cine = q('.cine'), pant = q('.pantalla'), caja = q('#tomas'), titulo = q('.titulo'), frases = todos('.frase');
  const fre = q('#frente'), cf = fre.getContext('2d'), HZ = 0.462; let modo = '', clips = {}, masc = {}, W = 0, H = 0, estado = 0, meta = 0, vuela = null, arriba = null, inicio = 0, largo = 1, turno = 0;
  const clip = (n, lazo) => {
    if (clips[n]) return clips[n]; const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.loop = lazo; v.preload = 'auto'; if (lazo) v.poster = `media/${modo}/${n}.webp`; v.src = `media/${modo}/${n}.mp4`; v.dataset.n = n; v.addEventListener('error', () => { v.falla = true; if (cola === n) { cola = null; precarga(); } }); caja.append(v); return (clips[n] = v);
  };
  const muestra = (v, seco) => { if (arriba === v) return; const viejo = arriba; arriba = v; const z = ++turno; v.style.zIndex = z; v.classList.toggle('ya', !!seco); v.classList.add('ve'); setTimeout(() => { if (viejo && arriba !== viejo) { viejo.classList.remove('ve'); viejo.pause(); } }, seco ? 90 : 500); };
  const toca = (v, desde = 0) => { try { v.currentTime = desde; } catch {} return v.play().catch(() => {}); };
  const listo = (v) => v.readyState >= 3;
  const dice = (n) => frases.forEach((f) => f.classList.toggle('viva', +f.dataset.n === n));
  const posa = (n, seco) => { vuela = null; estado = n; const v = clip(PLANOS[n], true); toca(v); const ya = () => { if (estado === n && !vuela) muestra(v, seco); }; if (listo(v)) ya(); else { ya(); v.addEventListener('playing', ya, { once: true }); } decide(); precarga(); };
  const decide = () => {
    pant.classList.toggle('andando', meta > 0);
    if (vuela) { vuela.playbackRate = Math.abs(meta - estado) > 1 || meta <= estado ? 2.4 : 1; return; }
    if (meta === estado) { dice(estado); return; }
    if (meta === estado + 1) {
      const n = `${PLANOS[estado]}-${PLANOS[meta]}`, v = clip(n, false);
      if (listo(v)) { vuela = v; v.playbackRate = 1; const va = meta; dice(-1); toca(v).then(() => muestra(v)); v.ontimeupdate = () => { if (vuela === v && meta === va && v.duration - v.currentTime < 1.05) dice(va); }; v.onended = () => { if (vuela === v) posa(va, true); }; return; }
    }
    dice(-1); posa(meta);
  };
  let cola = null; const precarga = () => { // de uno en uno, empezando por lo que viene
    if (ahorro) return; const orden = []; for (let i = estado; i < 6; i++) { if (i < 5) orden.push([`${PLANOS[i]}-${PLANOS[i + 1]}`, false]); if (i < 5) orden.push([PLANOS[i + 1], true]); }
    const s = orden.find(([n]) => !clips[n] || (clips[n].readyState < 3 && !clips[n].falla)); if (!s || cola === s[0]) return; cola = s[0]; const v = clip(...s), sig = () => { if (cola === s[0]) { cola = null; precarga(); } }; v.addEventListener('canplaythrough', sig, { once: true }); setTimeout(sig, 6000);
  };
  const mascaras = () => { const m = (masc = { campo: [], 'campo-semilla': [] }); for (const [n, c] of [['campo', 120], ['campo-semilla', 58]]) for (let i = 0; i < c; i++) { const im = new Image(); im.src = `media/m${modo}/${n}/${String(i).padStart(3, '0')}.webp`; m[n][i] = im; } };
  const foto0 = q('#primera');
  const delante = () => { // flores y cerros por delante del título
    const n = arriba ? arriba.dataset.n : 'campo', ms = masc[n], en = estado === 0 && meta <= 1 && ms; cf.globalCompositeOperation = 'source-over'; cf.clearRect(0, 0, fre.width, fre.height);
    const fuera = !en || (n === 'campo-semilla' && arriba.currentTime > 1.85); titulo.style.visibility = fuera ? 'hidden' : ''; if (fuera) return;
    const src = arriba && arriba.readyState > 1 ? arriba : foto0, m = ms[entre(Math.floor((arriba ? arriba.currentTime : 0) * 30 + 0.02), 0, ms.length - 1)] || ms[0], sw = src.videoWidth || src.naturalWidth, sh = src.videoHeight || src.naturalHeight, hay = m.complete && m.naturalWidth;
    titulo.style.opacity = n === 'campo-semilla' && !hay ? Math.max(0, 1 - arriba.currentTime / 0.45).toFixed(2) : ''; if (!sw || !hay) return; // sin recorte, el nombre se va antes de que las flores suban
    const e = Math.max(fre.width / sw, fre.height / sh), x = (fre.width - sw * e) / 2, y = (fre.height - sh * e) / 2; cf.drawImage(m, x, y, sw * e, sh * e); cf.globalCompositeOperation = 'source-in'; cf.drawImage(src, x, y, sw * e, sh * e);
  };

  /* Polen en el aire, que se aparta del ratón */
  const pol = q('#polen'), cp = pol.getContext('2d'), bola = document.createElement('canvas'); bola.width = bola.height = 64; { const c = bola.getContext('2d'), g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff6c8'); g.addColorStop(0.35, '#ffe98ad0'); g.addColorStop(1, '#ffdf6000'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); }
  const motas = Array.from({ length: 58 }, () => ({ x: Math.random(), y: Math.random(), z: Math.random() ** 2, f: Math.random() * 6.3, vx: 0, vy: 0 })); let rx = -1, ry = -1, brillo = 0;
  addEventListener('pointermove', (e) => { rx = e.clientX; ry = e.clientY; }, { passive: true });
  const polen = (t, dt) => {
    const quiere = [1, 0, 0, 0.45, 1, 1][vuela ? meta : estado] || 0; brillo += (quiere - brillo) * Math.min(1, dt * 1.6); cp.clearRect(0, 0, pol.width, pol.height); if (brillo < 0.02) return; const k = pol.width / W;
    for (const m of motas) {
      const s = 3 + m.z * 15, X = m.x * W, Y = m.y * H, dx = X - rx, dy = Y - ry, d = Math.hypot(dx, dy); if (rx >= 0 && d < 150) { m.vx += (dx / d) * (150 - d) * 0.5 * dt; m.vy += (dy / d) * (150 - d) * 0.5 * dt; } m.vx *= 1 - 1.6 * dt; m.vy *= 1 - 1.6 * dt;
      m.x += ((18 + m.z * 46 + Math.sin(t * 0.7 + m.f) * 16 + m.vx) * dt) / W; m.y += ((Math.sin(t * 0.9 + m.f * 2) * 13 - 6 - m.z * 7 + m.vy) * dt) / H; if (m.x > 1.03) { m.x = -0.03; m.y = Math.random(); } if (m.y < -0.04) m.y = 1.03; if (m.y > 1.05) m.y = -0.03;
      cp.globalAlpha = brillo * (0.35 + 0.65 * Math.abs(Math.sin(t * 0.5 + m.f))) * (0.9 - m.z * 0.5); cp.drawImage(bola, (X - s / 2) * k, (Y - s / 2) * k, s * k, s * k);
    }
  };

  /* ---------- Medidas ---------- */
  const nos = q('.nosotros'), fondos = todos('.fondo'), caps = todos('.capitulo'), proy = q('.proyectos'), riel = q('.riel'), tarj = todos('.proyecto'), dones = todos('.don'), verde = q('.ayudar-cabeza'), tonos = todos('[data-tono]'), barra = q('.barra'), sinBarra = [q('#proyectos'), q('#sumate'), q('#contacto')]; let lado = 0;
  const medir = () => {
    W = pant.clientWidth; H = pant.clientHeight; const nuevo = W / H < 0.85 ? 'v' : 'a';
    if (nuevo !== modo) { modo = nuevo; caja.replaceChildren(); clips = {}; arriba = vuela = null; cola = null; mascaras(); if (!calma && !ahorro) posa(estado); }
    const d = Math.min(devicePixelRatio || 1, 1920 / W, 2), k = Math.max(0.6, d); fre.width = Math.round(W * k); fre.height = Math.round(H * k); pol.width = Math.round(W * Math.min(k, 1.5)); pol.height = Math.round(H * Math.min(k, 1.5));
    const [iw, ih] = modo === 'a' ? [1600, 900] : [720, 1280], e = Math.max(W / iw, H / ih); titulo.style.setProperty('--horizonte', `${((H - ih * e) / 2 + ih * e * HZ).toFixed(1)}px`);
    inicio = cine.offsetTop; largo = cine.offsetHeight - H;
    lado = innerWidth > 900 && !calma ? Math.max(0, riel.scrollWidth - innerWidth) : 0; proy.style.height = lado ? `${lado * 1.05 + innerHeight}px` : '';
  };

  /* ---------- Todo lo que depende de bajar ---------- */
  let suaveY = scrollY, antes = scrollY, px = 0; const pon = (el, n, v) => { if (el['_' + n] !== v) { el['_' + n] = v; el.style.setProperty(n, v); } };
  const bajar = (dt) => {
    const y = scrollY, alto = innerHeight; suaveY += (y - suaveY) * Math.min(1, dt * 9); const dif = suaveY - y; // un pelo de retraso: se siente fluido
    if (!calma) {
      const n = entre(Math.floor(((y - inicio) / largo) * 5.999 + 0.12), 0, 5); if (n !== meta) { meta = n; if (!ahorro) decide(); else { estado = n; dice(n); pant.classList.toggle('andando', n > 0); } }
      // capítulos
      const a = nos.offsetTop - suaveY, T = entre(-a / (nos.offsetHeight - alto)); if (a < alto && a > -nos.offsetHeight) {
        const abre2 = suave(0.27, 0.45, T), abre3 = suave(0.62, 0.8, T); pon(fondos[1], '--r', `${(abre2 * 130).toFixed(2)}%`); pon(fondos[2], '--r', `${(abre3 * 130).toFixed(2)}%`);
        pon(fondos[0], '--z', (1.14 - 0.14 * suave(-0.25, 0.12, -a / nos.offsetHeight) + abre2 * 0.35).toFixed(4)); pon(fondos[1], '--z', (1.35 - 0.35 * abre2 + abre3 * 0.35).toFixed(4)); pon(fondos[2], '--z', (1.35 - 0.35 * abre3).toFixed(4));
        const c = a > alto * 0.45 ? -1 : T < 0.31 ? 0 : T < 0.4 ? -1 : T < 0.66 ? 1 : T < 0.75 ? -1 : 2; caps.forEach((e, i) => { e.classList.toggle('viva', i === c); e.firstElementChild.classList.toggle('viva', i === c); });
      }
      // proyectos, de lado
      if (lado) { const p = entre((suaveY - proy.offsetTop) / (proy.offsetHeight - alto)); riel.style.transform = `translate3d(${(-p * lado).toFixed(1)}px,0,0)`; }
      for (const t of tarj) { const r = t.getBoundingClientRect(); if (r.right > 0 && r.left < innerWidth && r.top < alto && r.bottom > 0) pon(t, '--d', `${(lado ? ((r.left + r.width / 2) / innerWidth - 0.5) * 9 : ((r.top + r.height / 2) / alto - 0.5) * 9).toFixed(2)}%`); }
      { const r = verde.getBoundingClientRect(); if (r.top < alto && r.bottom > 0) pon(verde, '--d', `${(-(r.top + dif * -1) * 0.09).toFixed(1)}px`); }
      // agua, tierra y sol: cada una se abre y la anterior se aleja
      dones.forEach((d, i) => { const r = d.parentElement.getBoundingClientRect(), t = r.top + verde.offsetHeight + i * d.offsetHeight + (y - suaveY), k = entre(1 - t / alto), s = i < dones.length - 1 ? entre((d.offsetHeight - (t + d.offsetHeight * 1)) / alto) : 0; if (k <= 0) return; const m = d.firstElementChild, ab = suave(0.05, 0.96, k);
        pon(m, '--v', `${((1 - ab) * 14).toFixed(2)}%`); pon(m, '--h', `${((1 - ab) * 17).toFixed(2)}%`); pon(m, '--q', `${((1 - ab) * 60).toFixed(1)}px`); pon(m, '--z', (1.28 - 0.28 * ab).toFixed(4)); pon(m, '--e', (1 - 0.1 * s).toFixed(4)); pon(m, '--b', (1 - 0.55 * s).toFixed(3)); });
      // el título de portada acompaña al ratón
      if (raton && meta === 0) { px += ((rx < 0 ? 0 : rx / W - 0.5) - px) * Math.min(1, dt * 3); titulo.style.transform = `translate3d(${(-px * 26).toFixed(1)}px,0,0)`; }
    }
    let tono = 'oscuro'; for (const s of tonos) { const r = s.getBoundingClientRect(); if (r.top <= 40 && r.bottom > 40) tono = s.dataset.tono; }
    cab.classList.toggle('clara', tono === 'claro'); cab.classList.toggle('con-marca', y > alto * 0.9);
    if (Math.abs(y - antes) > 6) { cab.classList.toggle('fuera', y > antes && y > alto * 0.3 && !menu.classList.contains('abierto')); antes = y; }
    barra.classList.toggle('visible', y > alto * 0.7 && !sinBarra.some((s) => { const r = s.getBoundingClientRect(); return r.top < alto * 0.7 && r.bottom > alto * 0.5; }));
  };

  let ult = performance.now(); const bucle = (t) => { const dt = Math.min(0.05, (t - ult) / 1000); ult = t; bajar(dt); if (scrollY < inicio + largo + H && !calma) { delante(); polen(t / 1000, dt); } requestAnimationFrame(bucle); };
  medir(); addEventListener('resize', medir); addEventListener('load', medir); document.fonts?.ready.then(medir); requestAnimationFrame(bucle);
  // el nombre brota de detrás de los cerros en cuanto está la máscara
  const brota = () => { pant.classList.add('lista'); q('h1').classList.add('viva'); }; { const m = masc.campo?.[0]; if (calma || !m || m.complete) setTimeout(brota, 250); else { m.onload = m.onerror = () => setTimeout(brota, 250); setTimeout(brota, 2500); } }

  /* ---------- Fuera de la vista, los videos descansan ---------- */
  const ojo = new IntersectionObserver((es) => es.forEach(({ target: v, isIntersecting: si }) => { if (si && !calma && !ahorro) { if (!v.src) v.src = (modo === 'v' && v.dataset.v) || v.dataset.src; v.play().catch(() => {}); } else if (v.src) v.pause(); }), { rootMargin: '30% 0px' });
  todos('video.lazo').forEach((v) => ojo.observe(v));
  new IntersectionObserver(([e]) => { if (arriba && !calma) e.isIntersecting ? arriba.play().catch(() => {}) : arriba.pause(); }).observe(cine);

  const ver = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('ya', 'viva'); ver.unobserve(e.target); } }), { rootMargin: '0px 0px -14% 0px' });
  todos('.renglones').forEach((r) => [...r.children].forEach((c, i) => c.style.setProperty('--i', i)));
  todos('.pedir-cabeza p, .hoja, .ayudar-cabeza p, .don-texto h3 em, .don-texto p, .general, .perfil-cabeza p, .perfil-lista, .junta li, .area, .calendario, .ficha, .filtros, .formulario, .contacto dl > div').forEach((e) => e.classList.add('sube'));
  todos('.al-ver, .sube, .renglones, .areas').forEach((e) => ver.observe(e));
}
