// Comprobación de extremo a extremo del banner de cookies y de que nada de
// Google/Meta se carga sin consentimiento. Uso (dev server activo):
//   node scripts/consent-check.mjs
// `soulmarket.es` se mapea al dev server para que las etiquetas se comporten como en producción.
import puppeteer from 'puppeteer-core';
import { readFileSync } from 'node:fs';

const DEV = 'http://localhost:4321';
const CHROME = process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

let failures = 0;
const check = (ok, msg) => {
  console.log(`${ok ? '✓' : '✗'} ${msg}`);
  if (!ok) failures++;
};

const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new' });
const page = await browser.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));

const go = (path, base = DEV) => page.goto(base + path, { waitUntil: 'networkidle0', timeout: 30000 });
const clearConsent = () => page.evaluate(() => localStorage.removeItem('sm-consent'));
const bannerVisible = () =>
  page.evaluate(() => {
    const b = document.getElementById('cookie-banner');
    return !!b && !b.hidden && b.getBoundingClientRect().height > 0;
  });
const stored = () => page.evaluate(() => JSON.parse(localStorage.getItem('sm-consent') ?? 'null'));

// --- Banner ---
for (const path of ['/', '/contacto', '/mantenimiento-web-gijon']) {
  await go(path);
  await clearConsent();
  await go(path);
  check(await bannerVisible(), `${path}: banner visible sin decisión`);
  const same = await page.evaluate(() => {
    const a = document.querySelector('[data-consent="accept"]');
    const r = document.querySelector('[data-consent="reject"]');
    if (!a || !r) return false;
    return Math.abs(a.offsetWidth - r.offsetWidth) <= 2 && Math.abs(a.offsetHeight - r.offsetHeight) <= 2 && a.className === r.className;
  });
  check(same, `${path}: Aceptar y Rechazar iguales`);
}

await page.click('[data-consent="reject"]');
check(!(await bannerVisible()), 'Rechazar oculta el banner');
const s = await stored();
check(s?.analytics === false && s?.ads === false, 'Rechazar guarda analytics:false, ads:false');
await go('/mantenimiento-web-gijon');
check(!(await bannerVisible()), 'tras recargar sigue oculto');

await page.click('[data-cookie-settings]');
check(await bannerVisible(), 'landing: «Configurar cookies» reabre el banner');
const toggles = await page.evaluate(() => [
  document.querySelector('[name="consent-analytics"]')?.checked,
  document.querySelector('[name="consent-ads"]')?.checked,
]);
check(toggles[0] === false && toggles[1] === false, 'los interruptores reflejan la decisión guardada');

await go('/');
await page.click('footer [data-cookie-settings]');
check(await bannerVisible(), 'pie normal: «Configurar cookies» reabre el banner');

await page.evaluate(() => localStorage.setItem('sm-consent', '{oops'));
await go('/');
check(await bannerVisible(), 'JSON corrupto → banner visible');


// --- Red: nada de Google/Meta sin consentimiento ---
// Las peticiones a https://soulmarket.es se sirven desde el dev server (proxy en el
// propio test: Vite rechaza Host desconocidos) y las de terceros se registran y abortan.
const PROD = 'https://soulmarket.es';
const TRACKERS = /googletagmanager\.com|google-analytics\.com|googleadservices\.com|doubleclick\.net|connect\.facebook\.net|facebook\.com\/tr/;
const hits = [];
await page.setRequestInterception(true);
page.on('request', async (req) => {
  const url = req.url();
  if (TRACKERS.test(url)) { hits.push(url); return req.abort(); }
  if (url.startsWith(PROD + '/api/lead.php')) {
    return req.respond({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
  }
  if (url.startsWith(PROD)) {
    try {
      const res = await fetch(DEV + url.slice(PROD.length), { method: req.method(), headers: { accept: req.headers().accept ?? '*/*' } });
      return req.respond({ status: res.status, headers: { 'content-type': res.headers.get('content-type') ?? '' }, body: Buffer.from(await res.arrayBuffer()) });
    } catch { return req.abort(); }
  }
  req.continue();
});

await go('/', PROD);
await clearConsent();
hits.length = 0;
await go('/', PROD);
check(hits.length === 0, `sin decisión: 0 peticiones a terceros${hits.length ? ' → ' + hits.join(', ') : ''}`);
await page.click('[data-consent="reject"]');
for (const path of ['/contacto', '/mantenimiento-web-gijon']) await go(path, PROD);
check(hits.length === 0, `tras Rechazar y navegar: 0 peticiones a terceros${hits.length ? ' → ' + hits.join(', ') : ''}`);

// Lead con todo rechazado: el formulario sigue funcionando y trackLead no rompe
await go('/contacto', PROD);
await page.type('#name', 'Prueba e2e');
await page.type('#phone', '600000000');
await page.type('#email', 'e2e@example.com');
await page.type('#message', 'Mensaje de prueba');
await page.click('[name="privacy"]');
await page.click('#contact-form [type="submit"]');
await page.waitForSelector('.form-feedback.is-ok', { timeout: 5000 }).then(() => true, () => false)
  .then((ok) => check(ok, 'lead con todo rechazado: mensaje de éxito'));
check(hits.length === 0, 'lead con todo rechazado: 0 peticiones a terceros');

// Con IDs reales (Task 5): Aceptar carga Google y Meta; retirar publicidad la quita
const src = readFileSync(new URL('../src/lib/tracking.ts', import.meta.url), 'utf8');
const hasIds = /GA4_ID = 'G-/.test(src) && /META_PIXEL_ID = '\d+/.test(src);
if (hasIds) {
  await clearConsent();
  await go('/', PROD);
  hits.length = 0;
  await page.click('[data-consent="accept"]');
  await new Promise((r) => setTimeout(r, 1500));
  check(hits.some((u) => u.includes('googletagmanager.com/gtag/js')), 'Aceptar: carga gtag.js');
  check(hits.some((u) => u.includes('connect.facebook.net')), 'Aceptar: carga el píxel de Meta');
  await page.setCookie({ name: '_fbp', value: 'fb.1.test', domain: 'soulmarket.es', path: '/' });
  await page.click('footer [data-cookie-settings]');
  await page.click('[name="consent-ads"]');
  await page.click('[data-consent="save"]');
  hits.length = 0;
  await go('/contacto', PROD);
  check(!hits.some((u) => u.includes('connect.facebook.net')), 'retirar publicidad: no vuelve a cargar el píxel');
  const cookies = await page.cookies(PROD);
  check(!cookies.some((c) => c.name === '_fbp'), 'retirar publicidad: borra _fbp');
} else {
  console.log('· casos «Aceptar» omitidos: faltan los IDs en src/lib/tracking.ts (Task 5)');
}

check(errors.length === 0, `sin errores de JS${errors.length ? ': ' + errors.join(' | ') : ''}`);

await browser.close();
if (failures) {
  console.error(`\n${failures} comprobación(es) fallida(s)`);
  process.exit(1);
}
console.log('\nOK');
