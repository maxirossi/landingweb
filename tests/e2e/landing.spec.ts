import { test, expect, type Page } from '@playwright/test';

const ROUTES = ['/', '/servicios/', '/servicios/desarrollo-de-software-a-medida/', '/servicios/plataformas-web-y-saas/', '/servicios/integracion-de-inteligencia-artificial/', '/nosotros/'];
const ANCHORS = ['portfolio', 'eymate', 'mateturnos', 'mateturnos-web', 'mateturnos-app', 'quericorosario', 'octomatelabs', 'servicios', 'caso', 'proceso', 'contacto'];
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
    test.skip(isMobile(page), 'en celular el hero no lleva formulario');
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
    await expect(page.locator('.hero-ct .hero-ct__wa')).toHaveAttribute('href', /^https:\/\/wa\.me\/5493417443288/);
    if (isMobile(page)) {
      // Celular: sin tarjeta, para no tapar el video; el botón lleva al formulario de contacto.
      await expect(page.locator('.hero-ct')).toBeHidden();
      await expect(page.locator('.hero__cta')).toBeVisible();
      await expect(page.locator('.hero__cta')).toHaveAttribute('href', '#contact-form');
      await expect(page.locator('#contact-form')).toBeVisible();
    } else {
      await expect(page.locator('.hero__cta')).toBeHidden();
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
  await expect(page.locator('.proof__inside')).toHaveCount(0);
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
  await expect(page.locator('#servicios .xp__item')).toHaveCount(5);
  await expect(page.locator('#servicios a[href="https://desarrolloappsrosario.com/"]')).toHaveAttribute('rel', /noopener/);
});

test('cinta, títulos en dos tonos y volver arriba', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.caps__list').first().locator('li')).toHaveCount(10);
  await expect(page.locator('.caps__list[aria-hidden="true"]')).toHaveCount(1);
  await expect(page.locator('#svc-title .dim')).toHaveText('de tu negocio.');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.locator('.ft-top').scrollIntoViewIfNeeded();
  await page.locator('.ft-top').click();
  await expect.poll(() => page.evaluate(() => scrollY)).toBeLessThan(5);
});

test('servicios como paneles expansibles: uno abierto por vez, con clic y con teclado', async ({ page }) => {
  await page.goto('/');
  const items = page.locator('#servicios .xp__item');
  const btns = page.locator('#servicios .xp__toggle');
  await expect(items).toHaveCount(5);
  await expect(page.locator('#servicios .xp__item.is-open')).toHaveCount(1);
  await expect(btns.nth(0)).toHaveAttribute('aria-expanded', 'true');
  await btns.nth(3).scrollIntoViewIfNeeded();
  await btns.nth(3).click();
  await expect(btns.nth(3)).toHaveAttribute('aria-expanded', 'true');
  await expect(btns.nth(0)).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('#servicios .xp__item.is-open')).toHaveCount(1);
  await expect(items.nth(3).locator('.xp__cta')).toHaveAttribute('href', '/servicios/integracion-de-inteligencia-artificial/');
  await btns.nth(3).press('ArrowRight');
  await expect(btns.nth(4)).toBeFocused();
  await expect(btns.nth(4)).toHaveAttribute('aria-expanded', 'true');
  await btns.nth(4).press('Home');
  await expect(btns.nth(0)).toHaveAttribute('aria-expanded', 'true');
  // los enlaces de las cerradas no se recorren con el teclado
  await expect(items.nth(2).locator('.xp__cta')).toHaveAttribute('tabindex', '-1');
  const hrefs = await page.locator('#servicios .xp__cta').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
  expect(hrefs).toEqual(['/servicios/desarrollo-de-software-a-medida/', '/servicios/plataformas-web-y-saas/', 'https://desarrolloappsrosario.com/', '/servicios/integracion-de-inteligencia-artificial/', '/#caso']);
  // en PC la abierta ocupa más de la mitad del ancho
  if (!isMobile(page)) {
    await expect.poll(() => items.nth(0).evaluate((e) => e.getBoundingClientRect().width / e.parentElement!.getBoundingClientRect().width)).toBeGreaterThan(.5);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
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

test('pared de productos: tocar una captura avisa antes de salir del sitio', async ({ page, context }) => {
  // Nada sale a los sitios reales durante la prueba.
  await context.route((u) => u.hostname !== 'localhost', (r) => r.fulfill({ status: 200, contentType: 'text/html', body: 'ok' }));
  await page.goto('/#portfolio');
  const dlg = page.locator('[data-leave]');
  const shot = page.locator('.proof__shot[data-p="eymate"]').first();
  const href = await shot.evaluate((a: HTMLAnchorElement) => a.href);
  const tap = () => shot.evaluate((a: HTMLElement) => a.click());
  await expect(dlg).toBeHidden();
  await tap();
  await expect(dlg).toBeVisible();
  await expect(dlg).toContainText('eyMate');
  await expect(page.locator('[data-leave-go]')).toHaveAttribute('href', href);
  expect(context.pages()).toHaveLength(1);
  await page.locator('[data-leave-stay]').click();
  await expect(dlg).toBeHidden();
  await tap();
  await page.keyboard.press('Escape');
  await expect(dlg).toBeHidden();
  await tap();
  await page.mouse.click(5, 5);
  await expect(dlg).toBeHidden();
  await tap();
  const [popup] = await Promise.all([context.waitForEvent('page'), page.locator('[data-leave-go]').click()]);
  expect(popup.url()).toContain(new URL(href).hostname);
  await expect(dlg).toBeHidden();
});

test('celular: textos completos, campos de 16 px y enlaces fáciles de tocar', async ({ page }) => {
  test.skip(!isMobile(page), 'solo celular');
  await page.goto('/');
  const cut = await page.locator('.xp__desc').evaluateAll((ps) => ps.filter((p) => p.scrollHeight > p.clientHeight + 2).length);
  expect(cut).toBe(0);
  const sizes = await page.locator('#contact-form :is(input, select, textarea), .widget-input').evaluateAll((els) => els.map((e) => parseFloat(getComputedStyle(e).fontSize)));
  expect(Math.min(...sizes)).toBeGreaterThanOrEqual(16);
  const low = await page.locator('.ft-col ul a').evaluateAll((as) => as.filter((a) => a.getBoundingClientRect().height < 44).length);
  expect(low).toBe(0);
  for (const id of ['widget-name', 'widget-email', 'widget-message']) await expect(page.locator(`label[for="${id}"]`)).toHaveCount(1);
});

test.describe('EN traduce todas las páginas', () => {
  for (const path of ROUTES) {
    test(path, async ({ page }) => {
      // Todos los textos y etiquetas, también los ocultos.
      const snap = () => page.evaluate(() => {
        const out: string[] = [];
        const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        while (w.nextNode()) {
          const n = w.currentNode as Text;
          if (n.parentElement!.closest('script, style, noscript, [data-rotate]')) continue;
          const t = n.data.trim().replace(/\s+/g, ' ');
          if (t.length > 2) out.push(t);
        }
        document.querySelectorAll('[aria-label], [title]').forEach((e) => ['aria-label', 'title'].forEach((a) => { const v = e.getAttribute(a); if (v) out.push(v); }));
        return out;
      });
      const setLang = (l: string) => page.evaluate((x) => (document.querySelector(`[data-lang-switch="${x}"]`) as HTMLElement).click(), l);
      await page.goto(path);
      const es = await snap();
      const title = await page.title();
      await setLang('en');
      await expect(page.locator('html')).toHaveAttribute('lang', 'en');
      const en = new Set(await snap());
      expect(await page.title()).not.toBe(title);
      // Iguales en los dos idiomas: marcas, dominios y datos.
      const same = /^(MateLabs|eyMate|MateTurnos|QuericoRosario|OctoMateLabs|MatePay|MateHelp|MatePresupuestos|MatesBot|Persianas Rosario|Apps Rosario|Email|English|Rosario, Argentina|© \d+ MateLabs\.|(WhatsApp )?\+54.*|[\w.]+\.(com|site))$/;
      // Se completan por código al usarlos.
      const dynamic = ['Mensaje enviado correctamente!'];
      expect([...new Set(es)].filter((t) => en.has(t) && !same.test(t) && !dynamic.includes(t))).toEqual([]);
      await setLang('es');
      expect(await snap()).toEqual(es);
      expect(await page.title()).toBe(title);
    });
  }
});

test('sin flechas ↗, sin pastillas en el hero y sin el menta viejo', async ({ page }) => {
  await page.goto('/');
  expect(await page.locator('body').innerText()).not.toContain('↗');
  await expect(page.locator('.hero__pills')).toHaveCount(0);
  const html = await page.content();
  expect(html.toLowerCase()).not.toContain('#79e4d6');
});

test('paneles: en PC se abren al pasar el mouse', async ({ page }) => {
  test.skip(isMobile(page), 'solo con mouse');
  await page.goto('/');
  await page.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; document.querySelector('.xp')!.scrollIntoView({ block: 'center' }); });
  const it = page.locator('#servicios .xp__item').nth(2);
  const bx = (await it.boundingBox())!;
  await page.mouse.move(bx.x + bx.width / 2 - 8, bx.y + bx.height / 2);
  await page.mouse.move(bx.x + bx.width / 2, bx.y + bx.height / 2);
  await expect(it).toHaveClass(/is-open/);
  await expect(page.locator('#servicios .xp__item.is-open')).toHaveCount(1);
});
