// La caja cerrada de Semillitas: las personas, sus niveles y lo que solo leen los integrantes.
// La usan la aplicación, integrantes.html y el revisor de GitHub. Todo lo privado va cifrado con AES-256-GCM.
// Cada persona tiene su par de llaves; las privadas van cerradas con su código, que crea la aplicación al azar (100 bits):
// aunque se tenga este archivo, no se pueden adivinar. Con la llave de firma se prueba quién pide cada cambio.
const te = new TextEncoder(), td = new TextDecoder(), LETRAS = '0123456789ABCDEFGHJKMNPQRSTVWXYZ', S = crypto.subtle, azar = (n) => crypto.getRandomValues(new Uint8Array(n));
export const b64 = (bytes) => { let s = ''; for (let i = 0; i < bytes.length; i += 32768) s += String.fromCharCode(...bytes.subarray(i, i + 32768)); return btoa(s); };
export const de64 = (t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0));
export const huella = async (t) => b64(new Uint8Array(await S.digest('SHA-256', te.encode(t))));

/* ---------- Códigos ---------- */
const LARGO = 20, conGuiones = (c) => c.match(/.{5}/g).join('-');
export const nuevoCodigo = () => conGuiones([...azar(LARGO)].map((x) => LETRAS[x & 31]).join(''));
/** Perdona minúsculas, espacios y las confusiones de siempre (O por 0, I o L por 1). null si no tiene forma de código. */
export const limpiaCodigo = (t) => { const c = t.toUpperCase().replace(/O/g, '0').replace(/[IL]/g, '1').replace(/[^0-9A-Z]/g, ''); return c.length === LARGO && !c.includes('U') ? conGuiones(c) : null; };

/* ---------- Cifrar ---------- */
const sello = te.encode('semillitas-2'), une = (...l) => { const r = new Uint8Array(l.reduce((s, x) => s + x.length, 0)); let i = 0; for (const x of l) { r.set(x, i); i += x.length; } return r; }, aes = (k, uso) => S.importKey('raw', k, 'AES-GCM', false, [uso]);
export const cifra = async (k, datos) => { const iv = azar(12); return une(iv, new Uint8Array(await S.encrypt({ name: 'AES-GCM', iv, additionalData: sello }, await aes(k, 'encrypt'), datos))); };
export const descifra = async (k, b) => new Uint8Array(await S.decrypt({ name: 'AES-GCM', iv: b.subarray(0, 12), additionalData: sello }, await aes(k, 'decrypt'), b.subarray(12)));
const cifraJson = async (k, x) => b64(await cifra(k, te.encode(JSON.stringify(x)))), abreJson = async (k, t) => JSON.parse(td.decode(await descifra(k, de64(t))));
const deriva = async (codigo, sal) => { const b = new Uint8Array(await S.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: de64(sal), iterations: 200000 }, await S.importKey('raw', te.encode(codigo), 'PBKDF2', false, ['deriveBits']), 384)); return { id: b64(b.subarray(0, 16)), llave: b.slice(16) }; };
// Cerrar algo para una sola persona, con su llave pública
const DH = { name: 'ECDH', namedCurve: 'P-256' }, DSA = { name: 'ECDSA', namedCurve: 'P-256' }, FIRMA = { name: 'ECDSA', hash: 'SHA-256' };
const comun = async (priv, pub, mia) => new Uint8Array(await S.digest('SHA-256', une(new Uint8Array(await S.deriveBits({ name: 'ECDH', public: pub }, priv, 256)), mia)));
const para = async (publica, datos) => { const e = await S.generateKey(DH, true, ['deriveBits']), mia = new Uint8Array(await S.exportKey('raw', e.publicKey)); return b64(une(mia, await cifra(await comun(e.privateKey, await S.importKey('spki', de64(publica), DH, false, []), mia), datos))); };
const deMi = async (priv, t) => { const b = de64(t), mia = b.slice(0, 65); return descifra(await comun(priv, await S.importKey('raw', mia, DH, false, []), mia), b.subarray(65)); };

export const firma = async (llave, texto) => b64(new Uint8Array(await S.sign(FIRMA, llave, te.encode(texto))));
export const verifica = async (publica, texto, f) => { try { return await S.verify(FIRMA, await S.importKey('spki', de64(publica), DSA, false, ['verify']), de64(f), te.encode(texto)); } catch { return false; } };

/* ---------- La caja ----------
   Cerrada: { v, sal, personas: [{ id, nivel, permisos, cifra, firma, priv, llave, buzon? }], nombres, datos }
   Abierta: { sal, llave, personas, nombres: { id: nombre }, datos: { comunicados, internos }, buzon, yo, firma, crudo } */
const persona = async (codigo, sal, nivel, permisos) => {
  const { id, llave } = await deriva(codigo, sal), [c, f] = await Promise.all([S.generateKey(DH, true, ['deriveBits']), S.generateKey(DSA, true, ['sign', 'verify'])]), saca = async (k, x) => b64(new Uint8Array(await S.exportKey(k, x)));
  return { id, nivel, permisos, cifra: await saca('spki', c.publicKey), firma: await saca('spki', f.publicKey), priv: await cifraJson(llave, [await saca('pkcs8', c.privateKey), await saca('pkcs8', f.privateKey)]) };
};
export const nuevaCaja = async (nombre, codigo) => { const sal = b64(azar(16)), p = await persona(codigo, sal, 4, []); return { sal, llave: b64(azar(32)), personas: [p], nombres: { [p.id]: nombre }, datos: { comunicados: [], internos: [] }, buzon: '', yo: p.id, crudo: {} }; };
/** null si el código no es de nadie. */
export const abre = async (caja, codigo) => {
  const { id, llave } = await deriva(codigo, caja.sal), p = caja.personas.find((x) => x.id === id); if (!p) return null;
  const [c, f] = (await abreJson(llave, p.priv)).map(de64), priv = await S.importKey('pkcs8', c, DH, false, ['deriveBits']), K = await deMi(priv, p.llave);
  return { sal: caja.sal, llave: b64(K), personas: caja.personas, nombres: await abreJson(K, caja.nombres), datos: await abreJson(K, caja.datos), buzon: p.buzon ? td.decode(await deMi(priv, p.buzon)) : '', yo: id, firma: await S.importKey('pkcs8', f, DSA, false, ['sign']), crudo: { nombres: caja.nombres, datos: caja.datos } };
};
export const cierra = async (a) => {
  const K = de64(a.llave), personas = await Promise.all(a.personas.map(async (p) => ({ ...p, llave: p.llave ?? (await para(p.cifra, K)), ...(p.nivel > 1 && a.buzon && !p.buzon ? { buzon: await para(p.cifra, te.encode(a.buzon)) } : {}) })));
  return { v: 2, sal: a.sal, personas, nombres: a.crudo.nombres ?? (await cifraJson(K, a.nombres)), datos: a.crudo.datos ?? (await cifraJson(K, a.datos)) };
};
export const conDatos = (a, datos) => ({ ...a, datos, crudo: { ...a.crudo, datos: undefined } });
/** Al quitar a alguien cambia la llave de toda la caja: su código deja de abrir lo que se publique desde ahora. */
export const sin = (a, id) => { const nombres = { ...a.nombres }; delete nombres[id]; return { ...a, llave: b64(azar(32)), personas: a.personas.filter((p) => p.id !== id).map(({ llave, ...p }) => p), nombres, crudo: {} }; };
export const con = async (a, codigo, nombre, nivel, permisos, viejo) => { const base = viejo ? sin(a, viejo) : a, p = await persona(codigo, a.sal, nivel, nivel === 1 ? [] : permisos); return { ...base, personas: [...base.personas, p], nombres: { ...base.nombres, [p.id]: nombre }, crudo: { ...base.crudo, nombres: undefined } }; };
/** Cambia nombre, nivel o permisos sin cambiar su código. */
export const cambia = (a, id, nombre, nivel, permisos) => ({ ...a, personas: a.personas.map((p) => { if (p.id !== id) return p; const { buzon, ...q } = p; return { ...q, nivel, permisos: nivel === 1 ? [] : permisos, ...(nivel > 1 && buzon ? { buzon } : {}) }; }), nombres: { ...a.nombres, [id]: nombre }, crudo: { ...a.crudo, nombres: undefined } });
/** El permiso con que el equipo manda sus pedidos. Al renovarlo se reparte de nuevo a todos. */
export const conBuzon = (a, buzon) => ({ ...a, buzon, personas: a.personas.map(({ buzon: viejo, ...p }) => p) });
export const llaveDeArchivo = () => b64(azar(32));
