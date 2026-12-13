// Utilidades compartidas por elegir_cartas.html y mesas.html.
// Cada invitado se identifica por su nombre normalizado (sin acentos, minúsculas), no por su posición
// en nombres.csv, para que agregar o reordenar filas no mueva las elecciones guardadas.
// ALIAS (nombre anterior -> actual) mantiene las elecciones cuando se corrige un nombre.
const Comun = (() => {
  const norm = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim().replace(/\s+/g, " ");
  function aliasMap(raw) {
    const m = {};
    Object.entries(raw || {}).forEach(([a, b]) => { if (!a.startsWith("_")) m[norm(a)] = norm(b); });
    return m;
  }
  function makeResolver(raw) {
    const m = aliasMap(raw);
    return k => { let n = 0; while (m[k] && n++ < 20) k = m[k]; return k; };
  }
  // people: [{key, gi, si, name, grupo}] con claves únicas (un nombre repetido recibe "#2", "#3"...)
  function buildPeople(guests) {
    const people = [], seen = {};
    guests.forEach((g, gi) => g.personas.forEach((name, si) => {
      let key = norm(name); seen[key] = (seen[key] || 0) + 1; if (seen[key] > 1) key += "#" + seen[key];
      people.push({ key, gi, si, name, grupo: g.grupo });
    }));
    return people;
  }
  // Lee un objeto {clave: valor} guardado en localStorage. Si aún no existe la versión por nombre (v2),
  // lo migra desde la versión antigua por posición ("fila-columna" de la lista v1).
  function loadStore(newKey, oldKey, v1Guests, resolve, valid) {
    let obj = null;
    const raw = localStorage.getItem(newKey);
    if (raw) obj = JSON.parse(raw);
    else {
      obj = {};
      const old = JSON.parse(localStorage.getItem(oldKey) || "null");
      if (old && v1Guests) Object.entries(old).forEach(([idx, v]) => {
        const [gi, si] = idx.split("-").map(Number), name = v1Guests[gi] && v1Guests[gi].personas[si];
        if (!name) return;
        const k = resolve(norm(name));
        if (!(k in obj)) obj[k] = v;
      });
      localStorage.setItem(newKey, JSON.stringify(obj));
    }
    const out = {};
    Object.entries(obj).forEach(([k, v]) => { const r = resolve(k); if (valid(r) && !(r in out)) out[r] = v; });
    return out;
  }
  // Busca a una persona por nombre (y grupo, si se da) tolerando acentos y nombres anteriores.
  function finder(people, resolve) {
    return (name, grupo) => {
      const k = resolve(norm(name));
      const cands = people.filter(p => p.key === k || p.key.split("#")[0] === k);
      return cands.find(p => !grupo || norm(p.grupo) === norm(grupo)) || cands[0] || null;
    };
  }
  return { norm, makeResolver, buildPeople, loadStore, finder };
})();
