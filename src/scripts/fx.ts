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
  }, { rootMargin: '0px 0px 6% 0px', threshold: 0 }); // arranca apenas asoma: entra junto con su escena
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

// ── Escenas: la sección que llega es la protagonista ──
// Cada sección de la home (y el pie) es una escena. Ligado al avance del scroll, en las dos
// direcciones:
//  • la que LLEGA sube como una hoja redondeada por encima de la anterior: entra inclinada hacia
//    atrás en 3D, más abajo y al 74 %, y se endereza y crece hasta ocupar todo;
//  • la que SE VA queda atrás: baja más lento que el scroll, se inclina, se achica a 76 % y se
//    apaga casi del todo mientras la nueva la tapa.
// Las posiciones se miden una vez (offsetTop, que no cambia con los transform) y se vuelven a
// medir solo si cambia el alto de la página: en cada cuadro no se lee el layout.
// Celular: misma idea con menos amplitud. «Reducir movimiento»: nada.
import { requestFrame } from './scrollFx';
const scenes = [...document.querySelectorAll<HTMLElement>('main > :not(.hero), body > footer')];
if (!still && scenes.length > 1 && document.querySelector('main > .hero')) {
  document.documentElement.classList.add('has-scenes');
  scenes.forEach((el, i) => { el.classList.add('scene'); el.style.zIndex = String(i + 2); });
  let tops: number[] = [], hs: number[] = [];
  const docTop = (el: HTMLElement) => { let y = 0, n: HTMLElement | null = el; while (n) { y += n.offsetTop; n = n.offsetParent as HTMLElement | null; } return y; };
  const measure = () => { tops = scenes.map(docTop); hs = scenes.map((el) => el.offsetHeight); };
  measure();
  new ResizeObserver(() => { measure(); requestFrame(); }).observe(document.body);
  const ease3 = (x: number) => 1 - Math.pow(1 - x, 3);
  const smooth = (x: number) => x * x * (3 - 2 * x);
  onScroll(({ y, vh }) => {
    const small = isCompact();
    const s0 = small ? .84 : .74;           // escala con la que llega
    const tilt0 = small ? 10 : 18;          // inclinación 3D con la que llega (grados)
    const rise = small ? 50 : 120;          // cuánto más abajo arranca (px)
    const out = small ? .14 : .24;          // cuánto se achica al irse
    const tiltOut = small ? 4 : 8;          // inclinación al irse
    const lag = small ? .35 : .65;          // cuánto se queda atrás al irse
    const vals = scenes.map((el, i) => {
      const top = tops[i] - y;
      if (top > vh * 1.05 || top + hs[i] < -vh * .5) return null;
      // Llega: de abajo de la pantalla hasta el 15 % superior.
      const a = ease3(Math.min(1, Math.max(0, (vh - top) / (vh * .85))));
      let scale = s0 + (1 - s0) * a, ty = (1 - a) * rise, rx = (1 - a) * tilt0, op = 1;
      // Se va: mientras la siguiente sube desde abajo hasta arriba de todo.
      const nTop = i + 1 < scenes.length ? tops[i + 1] - y : Infinity;
      const b = smooth(Math.min(1, Math.max(0, (vh - nTop) / vh)));
      if (b > 0) { ty += b * Math.min(hs[i], vh) * lag; scale *= 1 - b * out; rx -= b * tiltOut; op = 1 - b * .85; }
      return [el, scale, ty, rx, op, a < .999] as const;
    });
    return () => vals.forEach((v) => {
      if (!v) return;
      const [el, sc, ty, rx, op, entering] = v;
      const rest = sc > .9995 && Math.abs(ty) < .5 && Math.abs(rx) < .05;
      el.style.transform = rest ? '' : `perspective(1400px) translate3d(0, ${ty.toFixed(1)}px, 0) rotateX(${rx.toFixed(2)}deg) scale(${sc.toFixed(4)})`;
      el.style.opacity = op > .999 ? '' : op.toFixed(3);
      el.classList.toggle('is-entering', entering);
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
