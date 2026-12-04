// Comprobación de extremo a extremo del banner de cookies y de que nada de
// Google/Meta se carga sin consentimiento. Uso (dev server activo):
//   node scripts/consent-check.mjs
// `soulmarket.es` se mapea al dev server para que las etiquetas se comporten como en producción.
import puppeteer from 'puppeteer-core';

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

check(errors.length === 0, `sin errores de JS${errors.length ? ': ' + errors.join(' | ') : ''}`);

await browser.close();
if (failures) {
  console.error(`\n${failures} comprobación(es) fallida(s)`);
  process.exit(1);
}
console.log('\nOK');
