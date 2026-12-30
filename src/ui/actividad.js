// Abre, cuenta y cierra la sesión de estudio según lo que hay en pantalla. Abierta vive en localStorage (no dispara la sincronización);
// al cerrarse se escribe en el almacén «sesiones» como «act-<id>».
const MINIMO_MS = 5000;       // pasar por una pantalla no es estudiar
const HUERFANA_MS = 300000;   // shortcut: una pestaña congelada más que esto se da por interrumpida; si revive, reescribe el mismo registro
let actividad = null, declarada = null, toque = 0, enVista = true, enFoco = true;

const conLs = (fn) => { try { return fn(); } catch (e) { return null; } };   // sin localStorage no se recuperan las que quedan abiertas
const claveAbierta = (id) => `exani-act:${A.base}:${id}`;
const guardaAbierta = () => !A.pausada && conLs(() => { localStorage.setItem(claveAbierta(actividad.id), JSON.stringify(actividad)); sessionStorage.setItem('exani-act', actividad.id); });

const clavesLs = () => conLs(() => Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i))) || [];
function olvidaAbiertas() {
  actividad = null;
  for (const k of clavesLs()) if (k.startsWith(claveAbierta(''))) localStorage.removeItem(k);
}

function latidoSesion() {
  if (!actividad) return;
  const now = Date.now();
  latido(actividad, now, enVista && enFoco && now - toque < INACTIVO_MS);
  delete actividad.cerrando;
  guardaAbierta();
}
function huboInteraccion() {
  if (enFoco && Date.now() - toque < 5000) return;   // el desplazamiento dispara muchos avisos seguidos
  latidoSesion(); toque = Date.now();
  enFoco = true;   // quien toca la página la está usando, haya llegado o no el aviso de foco
}
function escribeSesion(s, estado) {
  conLs(() => localStorage.removeItem(claveAbierta(s.id)));
  if (s.activoMs >= MINIMO_MS) A.store.put('sesiones', 'act-' + s.id, cierraSesion(s, estado));
}
function cierraActividad(estado) {
  latidoSesion();
  const s = actividad; actividad = null;
  if (s) escribeSesion(s, estado);
}

// Cada pantalla de estudio dice qué es justo antes de dibujarse; dibujar cualquier otra cierra la sesión.
function estudiando(datos) { declarada = datos; }
function siguePantalla() {
  const d = declarada; declarada = null;
  if (actividad && (!d || d.clave !== actividad.clave)) cierraActividad(actividad.tipo === 'leccion' ? 'terminada' : 'abandonada');
  if (!d) return;
  if (d.fin) return cierraActividad('terminada');
  if (actividad) return latidoSesion();
  const now = Date.now(); toque = now;
  actividad = { ...abreSesion({ ...d, id: now.toString(36) + Math.random().toString(36).slice(2, 8) }, now), clave: d.clave };
  guardaAbierta();
}
// Área, tema y subtema de un grupo de preguntas o tarjetas: null si hay mezcla.
function loComun(lista) {
  const uno = (k) => { const s = new Set(lista.map((x) => x[k])); return s.size === 1 ? [...s][0] || null : null; };
  return { area: uno('area'), tema: uno('tema'), sub: uno('leccion') };
}

// Al abrir: sigue la de esta pestaña si solo se recargó; cierra las que nadie más puede estar usando.
function recuperaAbiertas() {
  const pre = claveAbierta(''), now = Date.now(), mia = conLs(() => sessionStorage.getItem('exani-act'));
  for (const k of clavesLs()) {
    const s = k.startsWith(pre) && conLs(() => JSON.parse(localStorage.getItem(k)));
    if (!s) continue;
    if (s.id === mia && now - s.visto < INACTIVO_MS) { actividad = s; actividad.visto = toque = now; }
    else if (s.cerrando || now - s.visto > HUERFANA_MS) escribeSesion(s, s.cerrando ? 'abandonada' : 'interrumpida');
  }
}
function vigilaActividad() {
  enVista = document.visibilityState !== 'hidden';
  enFoco = !document.hasFocus || document.hasFocus();
  const cambia = (f) => () => { latidoSesion(); f(); };   // primero se cuenta lo de antes del cambio
  if (document.addEventListener) {
    for (const t of ['pointerdown', 'keydown', 'wheel', 'touchstart', 'scroll']) document.addEventListener(t, huboInteraccion, { capture: true, passive: true });
    document.addEventListener('visibilitychange', cambia(() => { enVista = document.visibilityState !== 'hidden'; }));
  }
  window.addEventListener('blur', cambia(() => { enFoco = false; }));
  window.addEventListener('focus', cambia(() => { enFoco = true; }));
  window.addEventListener('pagehide', () => { if (!actividad) return; latidoSesion(); actividad.cerrando = true; guardaAbierta(); });
  setInterval(latidoSesion, TRAMO_MS);
  recuperaAbiertas();
}
