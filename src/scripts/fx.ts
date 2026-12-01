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

// ── Escenas apiladas (como los paneles de tiendanube.com) ──
// Cada sección de la home es una escena fija (sticky): cuando termina de entrar queda quieta en
// pantalla (las más altas que la pantalla, recién al llegar a su final) y la SIGUIENTE sube desde
// abajo como una tarjeta angosta (84 %) y redondeada que se ensancha hasta ocupar todo, y la tapa
// por completo. La que queda atrás se achica (86 %), sube un poco, se oscurece y (en PC) se
// desenfoca; la que llega trae su contenido desenfocado y se enfoca al ocupar la pantalla. Cuando una escena queda tapada del todo se oculta (no se pinta).
// Todo ligado al scroll y en las dos direcciones. «Reducir movimiento»: página normal.
// Las posiciones se miden una vez (offsetTop no cambia con sticky ni con transform) y de nuevo
// solo si cambia el alto de la página.
import { requestFrame } from './scrollFx';
const scenes = [...document.querySelectorAll<HTMLElement>('main > :not(.hero)')];
if (!still && scenes.length > 1 && document.querySelector('main > .hero')) {
  document.documentElement.classList.add('has-scenes');
  const shades = scenes.map((el, i) => {
    el.classList.add('scene');
    el.style.zIndex = String(i + 2);
    const sh = document.createElement('div');
    sh.className = 'scene__shade';
    sh.setAttribute('aria-hidden', 'true');
    el.appendChild(sh);
    return sh;
  });
  let tops: number[] = [], hs: number[] = [], vhM = window.innerHeight;
  const docTop = (el: HTMLElement) => { let y = 0, n: HTMLElement | null = el; while (n) { y += n.offsetTop; n = n.offsetParent as HTMLElement | null; } return y; };
  const measure = () => {
    vhM = window.innerHeight;
    hs = scenes.map((el) => el.offsetHeight);
    // Las altas se fijan cuando su final llega al borde de abajo de la pantalla.
    scenes.forEach((el, i) => { el.style.top = `${Math.min(0, vhM - hs[i])}px`; });
    tops = scenes.map(docTop);
  };
  measure();
  new ResizeObserver(() => { measure(); requestFrame(); }).observe(document.body);
  const state = scenes.map(() => ({ tf: '', sh: -1, enter: '', back: false, hidden: false }));
  onScroll(({ y, vh }) => {
    const small = isCompact();
    const shrink = small ? .08 : .14;     // cuánto se achica la de atrás
    const s0 = small ? .9 : .84;          // ancho con el que llega la nueva
    const lift = small ? 20 : 40;         // cuánto sube la de atrás (px)
    const vals = scenes.map((_, i) => {
      // Cuánto entró (0 = asomando abajo, 1 = arriba de todo).
      const e = Math.min(1, Math.max(0, 1 - (tops[i] - y) / vh));
      // Cuánto la tapó la siguiente (0 = nada, 1 = del todo).
      const c = i + 1 < scenes.length ? Math.min(1, Math.max(0, 1 - (tops[i + 1] - y) / vh)) : 0;
      return [e, c] as const;
    });
    return () => vals.forEach(([e, c], i) => {
      const el = scenes[i], st = state[i];
      const enter = e <= 0 ? 'out' : e < 1 ? (e < .5 ? 'soft' : 'in') : 'done';
      if (enter !== st.enter) {
        st.enter = enter;
        el.classList.toggle('is-entering', enter === 'soft' || enter === 'in');
        el.classList.toggle('is-soft', enter === 'soft');
      }
      // Llega angosta y se ensancha (frena al final); al irse se achica y sube.
      const ee = 1 - Math.pow(1 - e, 3);
      const sc = (s0 + (1 - s0) * ee) * (1 - shrink * c);
      const tf = sc > .9995 && c <= 0 ? '' : `translate3d(0, ${(-c * lift).toFixed(1)}px, 0) scale(${sc.toFixed(4)})`;
      if (tf !== st.tf) { st.tf = tf; el.style.transform = tf; el.style.transformOrigin = c > 0 ? '50% 50%' : '50% 0'; }
      const sh = Math.round(c * 100) / 100;
      if (sh !== st.sh) { st.sh = sh; shades[i].style.opacity = String(+(sh * .85).toFixed(2)); }
      const back = !small && c > .2;
      if (back !== st.back) { st.back = back; el.classList.toggle('is-back', back); }
      const hide = c >= 1;
      if (hide !== st.hidden) { st.hidden = hide; el.style.visibility = hide ? 'hidden' : ''; }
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
