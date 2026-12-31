// Leer y publicar la página en GitHub. `pide(consulta, datos)` es quien habla con GitHub: la aplicación con su permiso, o el revisor con el suyo.
import { b64 } from './caja.js';
const MARCA = 'window.CONTENIDO', CAJA = 'privado/caja.json', te = new TextEncoder();
const LEE = 'query($d:String!,$r:String!,$b:String!,$c:String!,$p:String!){repository(owner:$d,name:$r){id ref(qualifiedName:$b){target{oid ... on Commit{file(path:"contenido.js"){object{... on Blob{text isTruncated}}}}}} caja:object(expression:$c){... on Blob{text isTruncated}} privados:object(expression:$p){... on Tree{entries{name}}}}}';
export const nube = (pide, { dueno, repo, rama }) => {
  const lee = async () => {
    const b = `refs/heads/${rama}`, R = (await pide(LEE, { d: dueno, r: repo, b, c: `${b}:${CAJA}`, p: `${b}:privado` })).repository, r = R?.ref?.target;
    if (!r) throw new Error('No encuentro la página en GitHub.'); const t = r.file?.object?.text, i = t?.indexOf(MARCA) ?? -1; if (i < 0 || r.file.object.isTruncated || R.caja?.isTruncated) throw new Error('No encuentro el contenido de la página en GitHub.');
    let pagina; try { pagina = JSON.parse(t.slice(t.indexOf('=', i) + 1).trim().replace(/;$/, '')); } catch { throw new Error('Alguien cambió el archivo «contenido.js» a mano y quedó con un error. Hay que corregirlo antes de publicar.'); }
    return { repoId: R.id, oid: r.oid, cabeza: t.slice(0, i), pagina, caja: R.caja?.text ?? null, privados: (R.privados?.entries ?? []).map((x) => `privado/${x.name}`).filter((x) => x !== CAJA) };
  };
  // Un solo paso: se publica todo junto o no se publica nada. `oid` es lo último que vimos; si otra persona publicó después, GitHub lo rechaza.
  const sube = async (oid, titulo, additions, deletions) => (await pide('mutation($i:CreateCommitOnBranchInput!){createCommitOnBranch(input:$i){commit{oid}}}', { i: { branch: { repositoryNameWithOwner: `${dueno}/${repo}`, branchName: rama }, message: { headline: titulo }, expectedHeadOid: oid, fileChanges: { additions, deletions } } })).createCommitOnBranch.commit.oid;
  const texto = (path, t) => ({ path, contents: b64(te.encode(t)) });
  /** `ahora` es lo último leído; el cambio trae { pagina } y/o { caja }, y los archivos que entran y salen. Devuelve cómo quedó. */
  const publica = async (ahora, { pagina, caja, altas = [], bajas = [] }, titulo) => {
    const van = [...(pagina ? [texto('contenido.js', `${ahora.cabeza}${MARCA} = ${JSON.stringify(pagina, null, 1)};\n`)] : []), ...(caja ? [texto(CAJA, caja)] : []), ...altas], oid = await sube(ahora.oid, titulo, van, bajas.map((path) => ({ path })));
    return { ...ahora, oid, ...(pagina && { pagina }), ...(caja && { caja }), privados: [...ahora.privados.filter((x) => !bajas.includes(x)), ...altas.map((x) => x.path).filter((x) => x.startsWith('privado/'))] };
  };
  // Comprueba de verdad que el permiso deja publicar: guarda un cambio vacío
  const prueba = async () => { const u = await lee(); await sube(u.oid, 'La aplicación quedó conectada', [], []); };
  return { lee, publica, prueba };
};

/* ---------- El buzón: así publica quien no es el administrador superior ----------
   Se abre un pedido («issue») en GitHub, se le ponen los pedazos del cambio firmado como comentarios y se cierra. Al cerrarse, el revisor lo mira. */
export const TITULO = 'Cambio', PEDAZO = 60000;
export const enPedazos = (nombre, t) => { const n = Math.max(1, Math.ceil(t.length / PEDAZO)); return Array.from({ length: n }, (_, i) => `${nombre} ${i + 1}/${n}\n${t.slice(i * PEDAZO, (i + 1) * PEDAZO)}`); };
export const junta = (comentarios) => {
  const m = new Map(); for (const c of comentarios) { const r = /^(\S{1,80}) (\d{1,4})\/(\d{1,4})\r?\n([A-Za-z0-9+/=]*)\s*$/.exec(c); if (!r) continue; const x = m.get(r[1]) ?? { n: +r[3], l: [] }; x.l[+r[2] - 1] = r[4]; m.set(r[1], x); }
  return new Map([...m].filter(([, x]) => x.l.length === x.n && !Array.from(x.l).includes(undefined)).map(([k, x]) => [k, x.l.join('')]));
};
