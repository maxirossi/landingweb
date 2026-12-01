import { test, expect, type Page } from '@playwright/test';

const ROUTES = ['/', '/servicios/', '/servicios/desarrollo-de-software-a-medida/', '/servicios/plataformas-web-y-saas/', '/servicios/integracion-de-inteligencia-artificial/', '/nosotros/'];
const ANCHORS = ['portfolio', 'eymate', 'mateturnos', 'mateturnos-web', 'mateturnos-app', 'quericorosario', 'octomatelabs', 'servicios', 'necesitas', 'caso', 'proceso', 'preguntas', 'contacto'];
const isMobile = (page: Page) => (page.viewportSize()?.width ?? 1440) < 1024;

test.describe('rutas', () => {
  for (const path of ROUTES) {
    test(`${path} carga sin errores, con un solo h1, canonical y JSON-LD válido`, async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
      const res = await page.goto(path);
      expect(res?.status()).toBe(200);
      await expect(page.locator('h1')).toHaveCount(1);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', new RegExp(`https://matelabs.site${path}$`));
      for (const raw of await page.locator('script[type="application/ld+json"]').allTextContents()) expect(() => JSON.parse(raw)).not.toThrow();
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow).toBeLessThanOrEqual(0);
      expect(errors).toEqual([]);
    });
  }
});

test('la home conserva los anchors existentes', async ({ page }) => {
  await page.goto('/');
  for (const id of ANCHORS) await expect(page.locator(`[id="${id}"]`), `#${id}`).toHaveCount(1);
});

test('enlaces externos abren en pestaña nueva con rel noopener y apuntan a los productos', async ({ page }) => {
  await page.goto('/');
  const hrefs = await page.locator('#portfolio a[href^="http"]').evaluateAll((as) => as.map((a) => [a.getAttribute('href'), a.getAttribute('target'), a.getAttribute('rel')]));
  for (const [, target, rel] of hrefs) { expect(target).toBe('_blank'); expect(rel).toContain('noopener'); }
  const set = new Set(hrefs.map(([h]) => h));
  for (const h of ['https://eymate.site/', 'https://mateturnos.site/', 'https://play.google.com/store/apps/details?id=site.mateturnos.app', 'https://quericorosario.com/', 'https://octomatelabs.site/']) expect(set.has(h), h).toBe(true);
  await expect(page.locator('a[href="https://desarrolloappsrosario.com/"]').first()).toBeAttached();
  await expect(page.locator('a[href^="mailto:"]')).toHaveCount(0); // sin email público: contacto por formulario y WhatsApp
  await expect(page.locator('a[href^="https://wa.me/5493417443288"]').first()).toBeAttached();
  await expect(page.locator('a[href*="matelabs.com.ar"]')).toHaveCount(0);
  await expect(page.locator('a[href*="instagram.com"]')).toHaveCount(0);
});

test('selector de idioma ES/EN', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('h1')).toContainText('Ideas que se convierten en');
  if (isMobile(page)) await page.locator('#menu-toggle').click();
  await page.locator('[data-lang-switch="en"]:visible').click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.locator('h1')).toContainText('Ideas that become');
  await expect(page.locator('#contact-topic option').first()).toHaveText('Custom software');
  await page.reload();
  await expect(page.locator('h1')).toContainText('Ideas that become');
  if (isMobile(page)) await page.locator('#menu-toggle').click();
  await page.locator('[data-lang-switch="es"]:visible').click();
  await expect(page.locator('h1')).toContainText('Ideas que se convierten en');
});

test('menú móvil: abre, cierra con Escape y devuelve el foco', async ({ page }) => {
  test.skip(!isMobile(page), 'solo en móvil');
  await page.goto('/');
  const toggle = page.locator('#menu-toggle');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#mobile-menu')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('#mobile-menu')).toBeHidden();
  await expect(toggle).toBeFocused();
  await toggle.click();
  await page.locator('#mobile-menu a[href="/#portfolio"]').click();
  await expect(page.locator('#mobile-menu')).toBeHidden();
});

test('menú de servicios (escritorio): abre, navega y cierra con Escape', async ({ page }) => {
  test.skip(isMobile(page), 'solo en escritorio');
  await page.goto('/');
  const trigger = page.locator('[data-mega="servicios"]');
  await trigger.click();
  await expect(page.locator('#mega-servicios')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#mega-servicios')).toBeHidden();
  await expect(trigger).toBeFocused();
  await trigger.click();
  await page.locator('#mega-servicios a[href="/servicios/plataformas-web-y-saas/"]').click();
  await expect(page).toHaveURL(/\/servicios\/plataformas-web-y-saas\/$/);
});

test('menús del header (escritorio): se despliegan al pasar el mouse en todas las páginas', async ({ page }) => {
  test.skip(isMobile(page), 'hover de escritorio');
  for (const path of ['/', '/servicios/', '/nosotros/']) {
    await page.goto(path);
    const svc = page.locator('#mega-servicios');
    const res = page.locator('#mega-recursos');
    await page.hover('[data-mega="servicios"]');
    await expect(svc).toBeVisible();
    await expect(page.locator('[data-mega="servicios"]')).toHaveAttribute('aria-expanded', 'true');
    // bajar del botón al panel no lo cierra
    await page.locator('#mega-servicios .mega__opt').first().hover();
    await page.waitForTimeout(350);
    await expect(svc).toBeVisible();
    // pasar a Recursos cambia de panel
    await page.hover('[data-mega="recursos"]');
    await expect(res).toBeVisible();
    await expect(svc).toBeHidden();
    // el clic con mouse no cierra el que ya está abierto
    await page.locator('[data-mega="recursos"]').click();
    await expect(res).toBeVisible();
    // salir del header lo cierra
    await page.mouse.move(700, 850);
    await expect(res).toBeHidden();
  }
  // con teclado sigue alternando con Enter
  await page.goto('/');
  await page.mouse.move(700, 850);
  await page.locator('[data-mega="servicios"]').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#mega-servicios')).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(page.locator('#mega-servicios')).toBeHidden();
});

test('caso de cliente: va en la lista de productos, en su grupo, y #caso lo abre', async ({ page }) => {
  await page.goto('/#caso');
  await expect(page.locator('#caso')).toHaveClass(/is-open/);
  await expect(page.locator('#caso .proof__go')).toHaveAttribute('href', 'https://persianasrosario.com/');
  await expect(page.locator('#caso .proof__steps dd')).toHaveCount(3);
  await expect(page.locator('[data-proof-num]')).toHaveAttribute('data-n', '8');
});

test.describe('formulario de contacto (API simulada)', () => {
  test('valida campos y no llama a la API si faltan datos', async ({ page }) => {
    let calls = 0;
    await page.route('**/api/contact', (r) => { calls++; return r.fulfill({ status: 200, body: '{}' }); });
    await page.goto('/#contacto');
    await page.locator('#contact-submit').click();
    await expect(page.locator('#contact-status')).toContainText('Completá tu nombre');
    await expect(page.locator('#contact-name')).toHaveAttribute('aria-invalid', 'true');
    await expect(page.locator('#contact-name')).toBeFocused();
    await page.fill('#contact-name', 'Prueba');
    await page.fill('#contact-email', 'no-es-un-mail');
    await page.fill('#contact-message', 'Hola');
    await page.locator('#contact-submit').click();
    await expect(page.locator('#contact-email')).toHaveAttribute('aria-invalid', 'true');
    expect(calls).toBe(0);
  });

  test('envía nombre, email, tipo de proyecto y mensaje, y muestra éxito solo con 200', async ({ page }) => {
    let body: any = null;
    await page.route('**/api/contact', async (r) => { body = r.request().postDataJSON(); await r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' }); });
    await page.goto('/#contacto');
    await page.fill('#contact-name', 'Prueba E2E');
    await page.fill('#contact-email', 'prueba@example.com');
    await page.selectOption('#contact-topic', 'IA y automatización');
    await page.fill('#contact-message', 'Mensaje de prueba');
    await page.locator('#contact-submit').click();
    await expect(page.locator('#contact-status')).toContainText('Mensaje enviado');
    expect(body).toMatchObject({ name: 'Prueba E2E', email: 'prueba@example.com', topic: 'IA y automatización', message: 'Mensaje de prueba', source: 'formulario' });
    await expect(page.locator('#contact-name')).toHaveValue('');
  });

  test('si la API falla no muestra un falso éxito', async ({ page }) => {
    await page.route('**/api/contact', (r) => r.fulfill({ status: 500, body: '{}' }));
    await page.goto('/#contacto');
    await page.fill('#contact-name', 'Prueba');
    await page.fill('#contact-email', 'prueba@example.com');
    await page.fill('#contact-message', 'Hola');
    await page.locator('#contact-submit').click();
    await expect(page.locator('#contact-status')).toContainText('Algo salió mal');
    await expect(page.locator('#contact-status')).not.toContainText('enviado');
    await expect(page.locator('#contact-submit')).toBeEnabled();
  });
});

test.describe('hero con contacto a la derecha', () => {
  test('el formulario del hero valida y envía con origen «hero»', async ({ page }) => {
    let body: any = null;
    await page.route('**/api/contact', async (r) => { body = r.request().postDataJSON(); await r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' }); });
    await page.goto('/');
    await page.locator('#hero-submit').click();
    await expect(page.locator('#hero-status')).toContainText('Completá tu nombre');
    await expect(page.locator('#hero-name')).toBeFocused();
    expect(body).toBeNull();
    await page.fill('#hero-name', 'Hero E2E');
    await page.fill('#hero-email', 'hero@example.com');
    await page.fill('#hero-message', 'Desde el hero');
    await page.locator('#hero-submit').click();
    await expect(page.locator('#hero-status')).toContainText('Mensaje enviado');
    expect(body).toMatchObject({ name: 'Hero E2E', email: 'hero@example.com', message: 'Desde el hero', source: 'hero' });
    await expect(page.locator('#contact-status')).toBeHidden();
  });

  test('la tarjeta queda a la derecha en escritorio y el WhatsApp es el real', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.hero-ct .btn-wa')).toHaveAttribute('href', /^https:\/\/wa\.me\/5493417443288/);
    if (!isMobile(page)) {
      const h1 = await page.locator('#hero-title').boundingBox();
      const card = await page.locator('.hero-ct').boundingBox();
      expect(card!.x).toBeGreaterThan(h1!.x + h1!.width / 2);
      expect(card!.y + card!.height).toBeLessThanOrEqual((page.viewportSize()?.height ?? 900) + 1);
    }
  });

  test('el fondo del hero son tres videos en bucle, sin capturas al apuntar las pastillas', async ({ page }) => {
    await page.goto('/');
    const vids = page.locator('[data-hero-vid]');
    await expect(vids).toHaveCount(3);
    await expect(page.locator('[data-shot]')).toHaveCount(0);
    const want = isMobile(page) ? /hero-equipo-m\.mp4$/ : /hero-equipo\.mp4$/;
    await expect(vids.first()).toHaveAttribute('src', want);
    await expect(vids.nth(2)).not.toHaveAttribute('src', /.+/);
    await expect.poll(() => vids.first().evaluate((v: HTMLVideoElement) => v.muted && v.currentTime > 0)).toBe(true);
  });
});

test('el enlace para saltar al contenido lleva a main', async ({ page }) => {
  test.skip(isMobile(page), 'teclado de escritorio');
  await page.goto('/');
  await page.keyboard.press('Tab');
  const skip = page.locator('.skip-link');
  await expect(skip).toBeFocused();
  await expect(skip).toHaveAttribute('href', '#main');
  await expect(page.locator('main#main')).toHaveCount(1);
});

test('productos: la lista se abre de a uno, marca la pared y los enlaces del hero abren el suyo', async ({ page }) => {
  await page.goto('/#portfolio');
  const items = page.locator('[data-proof-item]');
  await expect(items).toHaveCount(9); // 8 productos + el sitio de cliente
  await expect(page.locator('[data-proof-num]')).toHaveAttribute('data-n', '8');
  await expect(page.locator('.proof__inside li')).toHaveCount(2);
  await expect(page.locator('#portfolio .proof__li.is-open')).toHaveCount(0);
  await page.locator('#octomatelabs .proof__item').click();
  await expect(page.locator('#octomatelabs .proof__item')).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#octomatelabs .proof__go')).toBeVisible();
  await expect(page.locator('.proof__shot.is-hit[data-p="octomatelabs"]').first()).toBeAttached();
  await page.locator('#eymate .proof__item').click();
  await expect(page.locator('#octomatelabs .proof__item')).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('#portfolio .proof__li.is-open')).toHaveCount(1);
  await page.locator('#eymate .proof__item').click();
  await expect(page.locator('#portfolio .proof__li.is-open')).toHaveCount(0);
  await page.goto('/#mateturnos-app');
  await expect(page.locator('#mateturnos')).toHaveClass(/is-open/);
  await expect(page.locator('#mateturnos .proof__app')).toBeVisible();
});

test('franja de productos y servicios apilados están en la home', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#proof-title')).toBeVisible();
  await expect(page.locator('#servicios .sv')).toHaveCount(4);
  await expect(page.locator('#servicios a[href="https://desarrolloappsrosario.com/"]')).toHaveAttribute('rel', /noopener/);
});

test('cinta, títulos en dos tonos y volver arriba', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.caps__list').first().locator('li')).toHaveCount(10);
  await expect(page.locator('.caps__list[aria-hidden="true"]')).toHaveCount(1);
  await expect(page.locator('#svc-title .dim')).toHaveText('de tu negocio.');
  await expect(page.locator('#servicios .sv__tags')).toHaveCount(0); // cartas visuales: sin etiquetas
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.locator('.ft-top').scrollIntoViewIfNeeded();
  await page.locator('.ft-top').click();
  await expect.poll(() => page.evaluate(() => scrollY)).toBeLessThan(5);
});

test('servicios como mazo táctil: se arrastra, se toca una de atrás y se elige con los puntos', async ({ page }) => {
  await page.goto('/');
  const root = page.locator('#servicios');
  await expect(root).toHaveClass(/is-deck/);
  const cards = root.locator('.sv');
  await expect(cards).toHaveCount(4);
  await expect(root.locator('.sys')).toHaveCount(1); // panel de sistema a medida (ya no el diagrama de API)
  const front = () => root.locator('.sv.is-front').getAttribute('data-card');
  await page.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; document.querySelector('#servicios .deck')!.scrollIntoView({ block: 'center' }); });
  await expect.poll(front).toBe('0');
  // arrastrar la de adelante hacia la izquierda: sale y queda la siguiente
  const bx = (await root.locator('.sv.is-front').boundingBox())!;
  const x = bx.x + bx.width / 2, y = bx.y + bx.height / 2;
  await page.mouse.move(x, y); await page.mouse.down();
  for (let i = 1; i <= 15; i++) await page.mouse.move(x - i * 30, y);
  await page.mouse.up();
  await expect.poll(front).toBe('1');
  await expect(page).toHaveURL(/\/$/); // arrastrar no abre el enlace de la carta
  // un arrastre corto vuelve a su lugar
  // (lento: un movimiento corto pero rápido cuenta como tirón y la hace salir igual)
  await page.mouse.move(x, y); await page.mouse.down();
  for (let i = 1; i <= 6; i++) { await page.mouse.move(x + i * 6, y); await page.waitForTimeout(40); }
  await page.mouse.up();
  await page.waitForTimeout(600);
  await expect.poll(front).toBe('1');
  // tocar el borde de la carta de más atrás la trae al frente
  const back = await page.evaluate(() => { const cs = [...document.querySelectorAll<HTMLElement>('#servicios .sv')]; const z = cs.map((c) => +getComputedStyle(c).zIndex); const i = z.indexOf(Math.min(...z)); const r = cs[i].getBoundingClientRect(); return { i: String(i), x: r.x + r.width / 2, y: r.y + 5 }; });
  await page.waitForTimeout(500);
  await page.mouse.click(back.x, back.y);
  await expect.poll(front).toBe(back.i);
  // puntos y flecha
  await root.locator('[data-deck-go="3"]').click();
  await expect.poll(front).toBe('3');
  await expect(root.locator('[data-deck-go="3"]')).toHaveAttribute('aria-current', 'true');
  await root.locator('[data-deck-next]').click();
  await expect.poll(front).toBe('0');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('pared de productos: cada captura lleva a su sitio y no hay halo que siga al cursor', async ({ page }) => {
  await page.goto('/#portfolio');
  const shots = page.locator('.proof__wall a.proof__shot');
  expect(await shots.count()).toBeGreaterThan(10);
  const hrefs = await shots.evaluateAll((as) => as.map((a) => [a.getAttribute('data-p'), a.getAttribute('href'), a.getAttribute('target')]));
  for (const [id, href, target] of hrefs) { expect(href, id!).toMatch(/^https:\/\//); expect(target).toBe('_blank'); }
  expect(hrefs.find(([id]) => id === 'persianasrosario')?.[1]).toContain('persianas');
  await expect(page.locator('.proof__spot')).toHaveCount(0);
});

test('sin flechas ↗, sin pastillas en el hero y sin el menta viejo', async ({ page }) => {
  await page.goto('/');
  expect(await page.locator('body').innerText()).not.toContain('↗');
  await expect(page.locator('.hero__pills')).toHaveCount(0);
  const html = await page.content();
  expect(html.toLowerCase()).not.toContain('#79e4d6');
});

test.describe('uniformidad y scroll 2.0', () => {
  test('header dinámico: se achica al bajar, vuelve al subir; barra de progreso proporcional', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; });
    const inner = page.locator('#navbar .navbar-inner');
    const h0 = await inner.evaluate((el) => el.getBoundingClientRect().height);
    await page.evaluate(() => scrollTo(0, 600));
    await expect.poll(() => inner.evaluate((el) => el.getBoundingClientRect().height)).toBeLessThan(h0 - 8);
    await expect.poll(() => page.locator('[data-progress]').evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).a)).toBeGreaterThan(0);
    await page.evaluate(() => scrollTo(0, 0));
    await expect.poll(() => inner.evaluate((el) => el.getBoundingClientRect().height)).toBeCloseTo(h0, 0);
  });

  test('vitrina: 9 productos reales con enlace; en PC avanza con el scroll y con las flechas, en celular es táctil', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; });
    const root = page.locator('#vitrina');
    const cards = root.locator('[data-rail-card]');
    await expect(cards).toHaveCount(9);
    for (const href of await cards.locator('a').evaluateAll((as) => as.map((a) => a.getAttribute('href')))) expect(href).toMatch(/^https:\/\//);
    const now = root.locator('[data-rail-now]');
    await expect(now).toHaveText('1');
    if (!isMobile(page)) {
      await expect(root).toHaveClass(/is-pinned/);
      await page.evaluate(() => { const r = document.querySelector<HTMLElement>('[data-rail-runway]')!; const pin = r.firstElementChild as HTMLElement; scrollTo(0, r.getBoundingClientRect().top + scrollY + (r.offsetHeight - pin.offsetHeight) * .6); });
      await expect.poll(async () => Number(await now.textContent())).toBeGreaterThan(3);
      const before = Number(await now.textContent());
      // clic directo: el clic de Playwright desplaza la página para mostrar el botón y movería el recorrido
      await root.locator('[data-rail-next]').evaluate((b: HTMLButtonElement) => b.click());
      await expect.poll(async () => Number(await now.textContent())).toBe(before + 1);
    } else {
      await expect(root).not.toHaveClass(/is-pinned/);
      await root.locator('[data-rail-next]').click();
      await expect(now).toHaveText('2');
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });

  test('apariciones: el contenido aparece al llegar y nunca queda oculto', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; });
    const steps = page.locator('#proceso [data-reveal]');
    expect(await steps.count()).toBeGreaterThan(3);
    await page.locator('#proceso').scrollIntoViewIfNeeded();
    await expect.poll(() => steps.last().evaluate((el) => getComputedStyle(el).opacity)).toBe('1');
  });
});

test.describe('reducir movimiento', () => {
  test.use({ reducedMotion: 'reduce' });
  test('todo visible y estático: sin secciones fijas ni apariciones', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/');
    await expect(page.locator('.hero')).not.toHaveClass(/is-stack/);
    await expect(page.locator('#vitrina')).not.toHaveClass(/is-pinned/);
    const hidden = await page.locator('[data-reveal]').evaluateAll((els) => els.filter((e) => getComputedStyle(e).opacity !== '1').length);
    expect(hidden).toBe(0);
    expect(errors).toEqual([]);
  });
});
