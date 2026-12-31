// Revisión rápida (la ejecuta Claude en el navegador): desbordes, letra, toques, enlaces, archivos y fluidez.
(async () => {
  const espera = (ms) => new Promise((r) => setTimeout(r, ms)), raiz = document.documentElement; raiz.style.scrollBehavior = 'auto';
  const vis = [...document.querySelectorAll('h1,h2,h3,p,a,dt,dd,summary,button,figcaption')].filter((e) => e.offsetWidth && getComputedStyle(e).visibility !== 'hidden' && !e.matches('.saltar'));
  const ancho = raiz.clientWidth, nombre = (e) => e.textContent.trim().slice(0, 30), res = { ancho, alto: innerHeight, desborde: raiz.scrollWidth - ancho };
  res.salen = vis.filter((e) => { const r = e.getBoundingClientRect(); return r.right > ancho + 1 || r.left < -1; }).map(nombre);
  res.cortados = vis.filter((e) => e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).display !== 'inline').map(nombre);
  res.letraMinima = Math.min(...vis.map((e) => parseFloat(getComputedStyle(e).fontSize)));
  res.toquesChicos = vis.filter((e) => e.matches('a,button,summary') && e.getBoundingClientRect().height < 40).map((e) => nombre(e) + ' ' + Math.round(e.getBoundingClientRect().height));
  res.enlacesRotos = [...document.querySelectorAll('a[href^="#"]')].filter((a) => !document.querySelector(a.getAttribute('href'))).length;
  res.letras = ['Young Serif', 'Figtree'].map((f) => document.fonts.check(`20px "${f}"`));
  // bajar toda la página a velocidad normal, midiendo cada cuadro
  const total = raiz.scrollHeight - innerHeight, t = []; let ant = performance.now();
  for (let i = 0; i <= 600; i++) { scrollTo(0, (total * i) / 600); await new Promise(requestAnimationFrame); const h = performance.now(); if (i > 2) t.push(h - ant); ant = h; }
  t.sort((a, b) => a - b); res.cuadroMedioMs = +(t.reduce((a, b) => a + b) / t.length).toFixed(1); res.cuadro99Ms = +t[Math.floor(t.length * 0.99)].toFixed(1); res.lentos = t.filter((x) => x > 34).length;
  await espera(1200); res.sinMostrar = document.querySelectorAll('.sube:not(.ya)').length;
  res.imagenesRotas = [...document.images].filter((i) => i.complete && !i.naturalWidth).map((i) => i.src.split('/').pop());
  res.pesoMB = +(performance.getEntriesByType('resource').reduce((a, r) => a + (r.encodedBodySize || 0), 0) / 1048576).toFixed(1);
  scrollTo(0, 0); return res;
})();
