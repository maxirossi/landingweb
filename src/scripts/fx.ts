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
      // Cuánto de lo que se ve de esta escena tapó la siguiente (0 = nada, 1 = del todo). Se mide
      // sobre la parte visible: una sección más baja que la pantalla no se apaga mientras se lee.
      let c = 0;
      if (i + 1 < scenes.length) {
        const vtop = Math.max(tops[i] - y, Math.min(0, vh - hs[i]));
        const visTop = Math.max(0, vtop), visBot = Math.min(vh, vtop + hs[i]);
        const nTop = tops[i + 1] - y;
        c = visBot > visTop ? Math.min(1, Math.max(0, (visBot - nTop) / (visBot - visTop))) : (nTop <= 0 ? 1 : 0);
      }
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

// ═══════════════ Animaciones extra ═══════════════
// Todas usan solo transform/opacity, se apagan con «reducir movimiento» y las que dependen del
// mouse solo corren en equipos con puntero fino (PC).
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

// 1) Títulos palabra por palabra: [data-reveal="words"]. Se parte el texto en palabras que suben
//    desde abajo de una máscara, escalonadas. Si se cambia el idioma, el texto queda normal.
if (!still) {
  document.querySelectorAll<HTMLElement>('[data-reveal="words"]').forEach((title) => {
    let wi = 0;
    const targets = title.querySelectorAll<HTMLElement>('[data-i18n]');
    (targets.length ? [...targets] : [title]).forEach((node) => {
      const words = (node.textContent || '').trim().split(/\s+/);
      node.textContent = '';
      words.forEach((w, k) => {
        const outer = document.createElement('span'); outer.className = 'w';
        const inner = document.createElement('span'); inner.textContent = w; inner.style.setProperty('--wi', String(wi++));
        outer.appendChild(inner); node.appendChild(outer);
        if (k < words.length - 1) node.appendChild(document.createTextNode(' '));
      });
    });
  });
}

// 2) Línea de tiempo de «Cómo trabajamos»: la línea se llena con el scroll y cada paso se
//    enciende cuando la línea lo alcanza.
const steps = document.querySelector<HTMLElement>('.steps');
if (steps && !still) {
  const items = [...steps.querySelectorAll<HTMLElement>('.step')];
  steps.classList.add('has-fill'); // solo con animación: sin ella los pasos quedan encendidos
  let last = -1;
  onScroll(({ vh }) => {
    const r = steps.getBoundingClientRect();
    const p = Math.min(1, Math.max(0, (vh * .85 - r.top) / (vh * .55)));
    const q = Math.round(p * 100) / 100;
    if (q === last) return;
    return () => {
      last = q;
      steps.style.setProperty('--fill', String(q));
      items.forEach((it, i) => it.classList.toggle('is-on', q >= (i + .35) / items.length));
    };
  });
}

// 3) Tarjetas 3D: se inclinan siguiendo el mouse, con un brillo que acompaña.
if (finePointer && !still) {
  document.querySelectorAll<HTMLElement>('[data-tilt]').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      card.style.transform = `perspective(800px) rotateX(${(-y * 8).toFixed(2)}deg) rotateY(${(x * 10).toFixed(2)}deg) translateY(-4px)`;
      card.style.setProperty('--gx', `${((x + .5) * 100).toFixed(1)}%`);
      card.style.setProperty('--gy', `${((y + .5) * 100).toFixed(1)}%`);
    });
    card.addEventListener('pointerleave', () => { card.style.transform = ''; });
  });
}

// 4) Botones magnéticos: se acercan al cursor (hasta ~8 px) y vuelven al salir.
if (finePointer && !still) {
  document.querySelectorAll<HTMLElement>('.btn-primary, .btn-wa, .proof__btn, .sv__link').forEach((b) => {
    b.addEventListener('pointermove', (e) => {
      const r = b.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      b.style.translate = `${(dx * .18).toFixed(1)}px ${(dy * .3).toFixed(1)}px`;
    });
    b.addEventListener('pointerleave', () => { b.style.translate = ''; });
  });
}

// 5) La cinta reacciona al scroll: acelera y se inclina según la velocidad, y vuelve sola.
const capsTrack = document.querySelector<HTMLElement>('.caps__track');
if (capsTrack && !still) {
  const lists = [...capsTrack.querySelectorAll<HTMLElement>('.caps__list')];
  let lastY = window.scrollY, v = 0, raf = 0;
  const anim = () => capsTrack.getAnimations()[0];
  const tick = () => {
    v *= .9;
    const a = anim(); if (a) a.playbackRate = 1 + Math.min(4, Math.abs(v) * .08);
    const sk = Math.max(-10, Math.min(10, -v * .15));
    lists.forEach((l) => { l.style.transform = Math.abs(sk) < .05 ? '' : `skewX(${sk.toFixed(2)}deg)`; });
    raf = Math.abs(v) > .05 ? requestAnimationFrame(tick) : 0;
  };
  window.addEventListener('scroll', () => {
    const y = window.scrollY; v = v * .6 + (y - lastY) * .4; lastY = y;
    if (!raf) raf = requestAnimationFrame(tick);
  }, { passive: true });
}

// 6) El mazo se «presenta»: la primera vez que aparece, las cartas de atrás se asoman una vez.
const deck = document.querySelector<HTMLElement>('[data-deck] .deck');
if (deck && !still) {
  const io = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    io.disconnect();
    setTimeout(() => { deck.classList.add('is-hinting'); setTimeout(() => deck.classList.remove('is-hinting'), 1600); }, 500);
  }, { threshold: .6 });
  io.observe(deck);
}

// 7) «MateLabs.» gigante del pie: las letras suben escalonadas a medida que llega el pie.
const word = document.querySelector<HTMLElement>('.ft-word');
if (word && !still) {
  const letters: HTMLElement[] = [];
  const wrap = (node: Node) => {
    [...node.childNodes].forEach((ch) => {
      if (ch.nodeType === 3) {
        const frag = document.createDocumentFragment();
        [...(ch.textContent || '')].forEach((c) => { const s = document.createElement('span'); s.className = 'ft-l'; s.textContent = c; letters.push(s); frag.appendChild(s); });
        ch.replaceWith(frag);
      } else wrap(ch);
    });
  };
  wrap(word);
  let last = -1;
  onScroll(({ vh }) => {
    const r = word.getBoundingClientRect();
    const p = Math.min(1, Math.max(0, (vh - r.top) / (r.height + vh * .25)));
    const q = Math.round(p * 200) / 200;
    if (q === last) return;
    return () => {
      last = q;
      const n = letters.length;
      letters.forEach((l, i) => {
        const k = Math.min(1, Math.max(0, q * 1.6 - (i / n) * .6));
        const e = 1 - Math.pow(1 - k, 3);
        l.style.transform = e >= 1 ? '' : `translate3d(0, ${((1 - e) * 70).toFixed(1)}%, 0) rotate(${((1 - e) * (i % 2 ? 8 : -8)).toFixed(1)}deg)`;
        l.style.opacity = e >= 1 ? '' : String(+(.15 + .85 * e).toFixed(2));
      });
    };
  });
}
