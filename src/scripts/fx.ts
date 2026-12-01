// Efectos globales del sitio: aparición progresiva (IntersectionObserver) y parallax.
//
// Aparición: [data-reveal="up|left|right|scale|blur"] (vacío = up). Un contenedor con
// [data-reveal-stagger] escalona a sus hijos con data-reveal (90 ms entre uno y otro).
// Se reproduce una sola vez. Con «reducir movimiento» todo queda visible desde el inicio.
//
// Parallax: [data-parallax="0.08"] = velocidad relativa (positivo: más lento que el scroll).
// Solo se calculan los elementos visibles; en pantallas chicas o táctiles el movimiento se
// reduce al 40 %. Usa la propiedad `translate`, que se suma al transform propio del elemento.
import { onScroll, reducedMotion, isCompact } from './scrollFx';

const still = reducedMotion();

// ── Aparición progresiva ──
document.querySelectorAll<HTMLElement>('[data-reveal-stagger]').forEach((parent) => {
  [...parent.querySelectorAll<HTMLElement>('[data-reveal]')].forEach((el, i) => el.style.setProperty('--rd', String(i)));
});
const reveals = document.querySelectorAll<HTMLElement>('[data-reveal]');
if (still || !('IntersectionObserver' in window)) {
  reveals.forEach((el) => el.classList.add('is-visible'));
} else {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add('is-visible');
      io.unobserve(e.target);
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: .08 });
  reveals.forEach((el) => io.observe(el));
  // Al terminar la aparición se suelta el retraso escalonado (para que los hover respondan al instante).
  reveals.forEach((el) => {
    const done = (e: TransitionEvent) => {
      if (e.target !== el || !el.classList.contains('is-visible')) return;
      el.classList.add('is-done');
      el.removeEventListener('transitionend', done);
    };
    el.addEventListener('transitionend', done);
  });
}

// ── Crecer con el scroll ──
// [data-grow="0.86"] = escala inicial. El bloque crece hasta 100 % a medida que sube por la
// pantalla (ligado al scroll, no a un temporizador) y se aclara desde 45 % de opacidad.
// En celular la amplitud es menor. Se mide el contenedor (que no se escala).
const growers = [...document.querySelectorAll<HTMLElement>('[data-grow]')];
if (!still && growers.length) {
  const visible = new Set<HTMLElement>();
  // Se observa el contenedor (no cambia de tamaño) y se traduce al bloque que crece.
  const byParent = new Map(growers.map((el) => [el.parentElement ?? el, el]));
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { const el = byParent.get(e.target as HTMLElement)!; if (e.isIntersecting) visible.add(el); else visible.delete(el); });
  }, { rootMargin: '10% 0px' });
  byParent.forEach((_, parent) => io.observe(parent));
  onScroll(({ vh }) => {
    if (!visible.size) return;
    const small = isCompact();
    const reads = [...visible].map((el) => {
      const top = (el.parentElement ?? el).getBoundingClientRect().top;
      const p = Math.min(1, Math.max(0, (vh - top) / (vh * .75)));
      const s0 = parseFloat(el.dataset.grow || '.9');
      const from = small ? 1 - (1 - s0) * .6 : s0;
      return [el, p, from] as const;
    });
    return () => reads.forEach(([el, p, from]) => {
      const e = 1 - Math.pow(1 - p, 2); // frena al final
      el.style.transform = p >= 1 ? '' : `scale(${(from + (1 - from) * e).toFixed(4)})`;
      el.style.opacity = p >= 1 ? '' : String(+(.45 + .55 * Math.min(1, e * 1.4)).toFixed(3));
    });
  });
}

// ── Parallax ──
const layers = [...document.querySelectorAll<HTMLElement>('[data-parallax]')];
if (!still && layers.length) {
  const visible = new Set<HTMLElement>();
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { const el = e.target as HTMLElement; if (e.isIntersecting) visible.add(el); else visible.delete(el); });
  }, { rootMargin: '20% 0px' });
  layers.forEach((el) => io.observe(el));
  onScroll(({ vh }) => {
    if (!visible.size) return;
    const k = isCompact() ? .4 : 1;
    // Se mide el contenedor (que no se mueve) para no leer la posición ya desplazada.
    const reads = [...visible].map((el) => {
      const r = (el.parentElement ?? el).getBoundingClientRect();
      const speed = parseFloat(el.dataset.parallax || '0') * k;
      return [el, ((r.top + r.height / 2) - vh / 2) * -speed] as const;
    });
    return () => reads.forEach(([el, off]) => { el.style.translate = `0 ${off.toFixed(1)}px`; });
  });
}
