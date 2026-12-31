// Quién manda sobre quién. Lo usan la aplicación (para enseñar solo lo que cada uno puede) y el revisor de GitHub (que es quien lo hace cumplir).
export const SUPERIOR = 4, NIVELES = { 4: 'Administrador superior', 3: 'Administrador', 2: 'Encargado', 1: 'Integrante' };
export const PERMISOS = { noticias: 'Noticias', agenda: 'Agenda', proyectos: 'Proyectos', galeria: 'Galería', documentos: 'Documentos públicos', junta: 'Junta directiva', areas: 'Áreas', privado: 'Comunicados y documentos internos', personas: 'Agregar y quitar personas' };
export const puede = (yo, permiso) => !!yo && (yo.nivel === SUPERIOR || yo.permisos.includes(permiso));
/** Solo se manda sobre los de abajo, nunca sobre alguien del mismo nivel. */
export const mandaSobre = (yo, otro) => puede(yo, 'personas') && yo.nivel > otro.nivel;
export const puedeDar = (yo) => Object.keys(PERMISOS).filter((k) => puede(yo, k));

const FIJO = ['id', 'nivel', 'permisos', 'cifra', 'firma', 'priv'], fijo = (p) => JSON.stringify(FIJO.map((k) => p[k])), TEXTO = /^[A-Za-z0-9+/=]{20,1200}$/, no = (t) => { throw Object.assign(new Error(t), { dicho: true }); };
const forma = (p) => {
  if (!p || typeof p !== 'object' || Object.keys(p).some((k) => ![...FIJO, 'llave', 'buzon'].includes(k))) no('Hay una persona mal anotada.');
  if (![1, 2, 3, 4].includes(p.nivel) || !Array.isArray(p.permisos) || p.permisos.some((k) => !Object.hasOwn(PERMISOS, k)) || new Set(p.permisos).size !== p.permisos.length || (p.nivel === 1 && p.permisos.length)) no('Hay un nivel o un permiso que no existe.');
  for (const k of ['id', 'cifra', 'firma', 'priv', 'llave', ...(p.buzon == null ? [] : ['buzon'])]) if (typeof p[k] !== 'string' || !TEXTO.test(p[k])) no('Hay una persona mal anotada.');
};
/** Revisa que `yo` pueda convertir la lista `antes` en `despues`. Si no, dice por qué. */
export const revisaPersonas = (yo, antes, despues) => {
  if (!Array.isArray(despues) || despues.length > 400) no('La lista de personas no es válida.'); if (JSON.stringify(antes) === JSON.stringify(despues)) return;
  if (!puede(yo, 'personas')) no('No tienes permiso para cambiar a las personas.'); despues.forEach(forma);
  const A = new Map(antes.map((p) => [p.id, p])), D = new Map(despues.map((p) => [p.id, p])); if (D.size !== despues.length) no('Hay una persona repetida.');
  for (const p of antes) if (!D.has(p.id) && !mandaSobre(yo, p)) no('No puedes quitar a alguien de tu nivel o de más arriba.');
  for (const p of despues) {
    const era = A.get(p.id); if (era && fijo(era) === fijo(p)) continue; if (era && !mandaSobre(yo, era)) no('No puedes cambiar a alguien de tu nivel o de más arriba.');
    if (p.nivel >= yo.nivel) no('No puedes nombrar a alguien de tu nivel o de más arriba.'); if (p.permisos.some((k) => !puede(yo, k) && !era?.permisos.includes(k))) no('No puedes dar un permiso que no tienes.');
  }
  if (despues.filter((p) => p.nivel === SUPERIOR).length !== 1) no('Tiene que haber un solo administrador superior.');
};
