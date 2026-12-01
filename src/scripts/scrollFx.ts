// Controlador único de efectos ligados al scroll.
// Un solo listener pasivo + un requestAnimationFrame por cuadro para todo el sitio (header,
// barra de progreso, transición del hero, parallax, carrusel horizontal). Cada efecto se
// registra en dos fases: primero TODAS las lecturas (getBoundingClientRect, alturas) y después
// TODAS las escrituras (transform/opacity/variables CSS). Así no se intercalan lecturas y
// escrituras en el mismo cuadro, que es lo que provoca recálculos de layout forzados.

export type Frame = { y: number; vh: number; vw: number };
type Task = (f: Frame) => (() => void) | void;

const tasks = new Set<Task>();
let queued = false;
let bound = false;
let vh = 0;
let vw = 0;

const measure = () => { vh = window.innerHeight; vw = document.documentElement.clientWidth; };

const run = () => {
  queued = false;
  const f: Frame = { y: window.scrollY, vh, vw };
  const writes: Array<() => void> = [];
  tasks.forEach((t) => { const w = t(f); if (w) writes.push(w); });
  writes.forEach((w) => w());
};

export const requestFrame = () => {
  if (!queued) { queued = true; requestAnimationFrame(run); }
};

/** Registra un efecto. Devuelve la función para quitarlo. */
export function onScroll(task: Task): () => void {
  tasks.add(task);
  if (!bound) {
    bound = true;
    measure();
    window.addEventListener('scroll', requestFrame, { passive: true });
    window.addEventListener('resize', () => { measure(); requestFrame(); });
    // Las fuentes y las imágenes pueden cambiar alturas después de la primera medición.
    window.addEventListener('load', requestFrame);
  }
  requestFrame();
  return () => { tasks.delete(task); };
}

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
/** Pantallas chicas o táctiles: efectos más suaves y sin secciones fijas largas. */
export const isCompact = () => window.matchMedia('(max-width: 980px), (pointer: coarse)').matches;
