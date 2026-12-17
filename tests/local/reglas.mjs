// Intenta saltarse las reglas de la base de datos como lo haría alguien con mala intención, contra la copia LOCAL.
// Uso: sh tools/supabase-local.sh && node tests/local/reglas.mjs
const L = 'http://127.0.0.1:54321';
const PUB = process.env.CLAVE_LOCAL || 'sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH';
const SECRETA = process.env.SECRETA_LOCAL; // clave de la copia local (supabase status), nunca la de la real
if (!SECRETA) { console.log('Falta SECRETA_LOCAL: ejecuta  eval "$(sh tools/supabase-local.sh)"'); process.exit(1); }
let fallos = 0;
const ok = (v, t) => { console.log(v ? 'ok' : 'FALLO', t); if (!v) fallos++; };
async function usuario(n) {
  const email = `${n}-${Date.now()}@prueba.test`, password = 'prueba-local-' + Math.random().toString(36).slice(2);
  await fetch(`${L}/auth/v1/admin/users`, { method: 'POST', headers: { apikey: SECRETA, Authorization: `Bearer ${SECRETA}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password, email_confirm: true }) });
  const r = await (await fetch(`${L}/auth/v1/token?grant_type=password`, { method: 'POST', headers: { apikey: PUB, 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) })).json();
  return { token: r.access_token, id: r.user.id };
}
const api = (u, camino, o = {}) => fetch(`${L}/rest/v1/${camino}`, { ...o, headers: { apikey: PUB, 'Content-Type': 'application/json', Prefer: 'return=representation', ...(u ? { Authorization: `Bearer ${u.token}` } : {}), ...(o.headers || {}) } });

const a = await usuario('ana'), m = await usuario('malo');
const r = await api(a, 'proyectos', { method: 'POST', body: JSON.stringify({ titulo: 'De Ana', descripcion: '', plantilla: 'banco', enlace: 't=banco', coste: 100, autor_nombre: 'Ana' }) });
const [pr] = await r.json(); ok(r.status === 201 && pr?.id, 'Ana publica');

ok((await api(null, 'proyectos', { method: 'POST', body: JSON.stringify({ titulo: 'x', plantilla: 'banco', enlace: 't=banco' }) })).status >= 400, 'sin cuenta no se publica');
ok((await api(m, 'proyectos', { method: 'POST', body: JSON.stringify({ autor: a.id, titulo: 'Suplantado', plantilla: 'banco', enlace: 't=banco', autor_nombre: 'Ana' }) })).status >= 400, 'no se publica en nombre de otro');
await api(m, `proyectos?id=eq.${pr.id}`, { method: 'PATCH', body: JSON.stringify({ titulo: 'Hackeado' }) });
await api(m, `proyectos?id=eq.${pr.id}`, { method: 'DELETE' });
const ahora = await (await api(a, `proyectos?id=eq.${pr.id}&select=titulo,me_gusta,copias,hechos`)).json();
ok(ahora[0]?.titulo === 'De Ana', 'nadie más lo cambia ni lo borra');
await api(a, `proyectos?id=eq.${pr.id}`, { method: 'PATCH', body: JSON.stringify({ me_gusta: 9999, copias: 9999, hechos: 9999 }) });
const cif = (await (await api(a, `proyectos?id=eq.${pr.id}&select=me_gusta,copias,hechos`)).json())[0];
ok(cif.me_gusta < 9999 && cif.copias < 9999 && cif.hechos < 9999, 'ni el autor se inventa me gusta, copias o hechos');
ok((await api(m, 'comentarios', { method: 'POST', body: JSON.stringify({ proyecto: pr.id, texto: 'x', autor: a.id }) })).status >= 400, 'no se comenta en nombre de otro');
ok((await api(m, 'seguidores', { method: 'POST', body: JSON.stringify({ seguidor: a.id, seguido: m.id }) })).status >= 400, 'no se hace que otro te siga');
ok((await api(m, 'perfiles', { method: 'POST', body: JSON.stringify({ id: a.id, nombre: 'Ana falsa' }) })).status >= 400, 'no se cambia el perfil de otro');
{ const d = await (await api(m, 'denuncias?select=*')).json(); ok(!Array.isArray(d) || d.length === 0, 'nadie lee las denuncias'); }
for (let i = 0; i < 3; i++) await api(m, 'denuncias', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ tipo: 'proyecto', objetivo: pr.id, motivo: 'spam' }) });
const visible = await (await api(null, `proyectos?id=eq.${pr.id}&select=id`)).json();
ok(visible.length === 1, 'una sola persona no puede ocultar un proyecto denunciándolo varias veces');
const borrar = await fetch(`${L}/rest/v1/rpc/borrar_mi_cuenta`, { method: 'POST', headers: { apikey: PUB, 'Content-Type': 'application/json' } });
ok(borrar.status >= 400, 'borrar cuenta sin sesión no hace nada');
const foto = await fetch(`${L}/storage/v1/object/fotos/${a.id}/robada.png`, { method: 'POST', headers: { apikey: PUB, Authorization: `Bearer ${m.token}`, 'Content-Type': 'image/png' }, body: new Uint8Array([137, 80, 78, 71]) });
ok(foto.status >= 400, 'no se suben fotos a la carpeta de otro');
ok((await api(null, 'precios_avisos', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ tienda: 'amazon', producto: 'x', precio_app: 1, precio_nuevo: 2 }) })).status >= 400, 'avisos de precio con tiendas inventadas, rechazados');
console.log(fallos ? `${fallos} reglas fallan` : 'todas las reglas aguantan');
process.exitCode = fallos ? 1 : 0;
