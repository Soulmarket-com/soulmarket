# Medición de campañas (cookies + píxeles + GA4 + Search Console) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Banner de consentimiento propio que carga GA4, Google Ads y el píxel de Meta solo tras aceptar, con el lead del formulario como conversión, más las cuentas y Search Console dadas de alta.

**Architecture:** Lógica de consentimiento pura en `src/lib/consent.ts` (testeada con `node --test`), carga de etiquetas y conversión en `src/lib/tracking.ts`, UI en `src/components/CookieBanner.astro` incluido desde `Base.astro`. Nada de terceros se descarga sin consentimiento (Consent Mode v2 básico) y solo en el host `soulmarket.es`. Verificación de extremo a extremo con un script de puppeteer que mapea `soulmarket.es` al dev server.

**Tech Stack:** Astro 7, Tailwind 4, TypeScript, `node --test` (Node 26, TS nativo), `puppeteer-core` (ya instalado).

**Spec:** `docs/superpowers/specs/2026-12-04-medicion-campanas-design.md`

## Global Constraints

- Ningún script ni cookie de Google/Meta antes de consentimiento; tras **Rechazar**, nunca.
- Etiquetas solo si `location.hostname === 'soulmarket.es'`; el banner se muestra en cualquier host.
- **Aceptar** y **Rechazar** con el mismo tamaño y estilo en la primera capa; el banner es barra inferior fija, no modal.
- Dos categorías: `analytics` (GA4) y `ads` (Google Ads + Meta), desactivadas por defecto en «Configurar».
- Decisión en `localStorage['sm-consent']` = `{ analytics: boolean, ads: boolean, v: 1, ts: number }`; se vuelve a preguntar si `v !== 1` o han pasado 12 meses (365 días).
- Toda cadena visible por `t()` con clave en ES y EN en `src/i18n/ui.ts`; enlaces internos por `routes[lang]`.
- Contraste AA: botón coral con texto en tinta, nunca blanco; texto pequeño acentuado con `--color-accent-dark`.
- IDs de plataformas (públicos) como constantes en `src/lib/tracking.ts`; nunca en secrets ni `.env`.
- Altas de cuentas, facturación y aceptar condiciones las hace José Miguel; Claude no introduce datos de pago ni acepta términos.

## Review Focus

- Visitante que rechaza y luego navega a otra página: ninguna petición a `googletagmanager.com`, `google-analytics.com`, `connect.facebook.net`, `facebook.com/tr` en ninguna página (Task 3 e2e).
- Visitante que acepta, luego abre «Configurar cookies» y retira publicidad: no se vuelve a cargar el píxel en la siguiente página y se borran `_fbp`/`_gcl_*` (Task 3 e2e).
- `localStorage` con JSON corrupto o de otra versión: se trata como sin decisión y se muestra el banner, sin romper la página (Task 1 test).
- Lead enviado con todo rechazado: el formulario funciona igual y `trackLead()` no lanza (Task 3 e2e).
- Página de landing (`<Base landing>`): el banner y el enlace «Configurar cookies» aparecen también ahí (Task 2 e2e).

---

### Task 0: Cuentas y Search Console (manual asistido, sin código)

Bloquea Task 5 (necesita los IDs). Tasks 1–4 pueden avanzar en paralelo.

**Files:** ninguno del repo (los IDs se escriben en Task 5).

**Interfaces:**
- Produces: `META_PIXEL_ID`, `GA4_ID` (`G-…`), `ADS_ID` (`AW-…`), `ADS_LEAD_LABEL` (etiqueta de la conversión), anotados para Task 5.

- [ ] **Step 1: Search Console (Claude).** Con `soulmarketgijon@gmail.com` → Añadir propiedad de **dominio** `soulmarket.es` → copiar el TXT `google-site-verification=…` → crearlo en HestiaCP por SSH (`ssh ovh`, `v-add-dns-record <usuario> soulmarket.es @ TXT '"google-site-verification=…"'`, mirar antes con `v-list-dns-records` qué usuario es dueño de la zona) → Verificar. Enviar `https://soulmarket.es/sitemap-index.xml`.
  Hecho cuando: Search Console muestra la propiedad verificada y el sitemap «Correcto» o «Pendiente».
- [ ] **Step 2: GA4 (José Miguel acepta condiciones; Claude configura).** Cuenta «Soulmarket», propiedad «soulmarket.es» (Europe/Madrid, EUR), flujo web `https://soulmarket.es` → anotar `G-…`. Retención de datos de eventos: 14 meses.
- [ ] **Step 3: Google Ads (José Miguel: alta y facturación).** Cuenta nueva con `soulmarketgijon@gmail.com`, modo experto, sin campaña, EUR, Europe/Madrid. Luego Claude: Objetivos → Conversiones → nueva acción web manual «Lead formulario», categoría *Enviar formulario de clientes potenciales*, recuento «Una» → anotar `AW-…` y la etiqueta. Vincular Google Ads ↔ GA4 desde Administrar de GA4.
- [ ] **Step 4: Meta (José Miguel: cuenta publicitaria y facturación).** En el porfolio soulmarket.es (1877571283616551): cuenta publicitaria EUR / Europe/Madrid. Claude: Orígenes de datos → Conjuntos de datos y píxeles → crear «soulmarket.es», asignarlo a la cuenta publicitaria → anotar el ID. Seguridad de la marca → Dominios → añadir `soulmarket.es`, verificación por TXT (`facebook-domain-verification=…`) con `v-add-dns-record` igual que en Step 1.
  Hecho cuando: el dominio sale «Verificado» en el porfolio.

### Task 1: Lógica de consentimiento

**Files:**
- Create: `src/lib/consent.ts`
- Test: `src/lib/consent.test.ts`

**Interfaces:**
- Produces:
  - `type Consent = { analytics: boolean; ads: boolean; v: 1; ts: number }`
  - `const CONSENT_KEY = 'sm-consent'`
  - `parseConsent(raw: string | null, now: number): Consent | null` — `null` si falta, JSON inválido, forma incorrecta, `v !== 1` o `now - ts > 365 días`.
  - `makeConsent(analytics: boolean, ads: boolean, now: number): Consent`
  - `readConsent(): Consent | null` / `saveConsent(c: Consent): void` — envoltorios de `localStorage` (try/catch: `localStorage` puede lanzar en modo privado → `null` / no-op).

- [ ] **Step 1: Write the failing tests** en `src/lib/consent.test.ts` con `node:test` + `node:assert/strict`:
  - `parseConsent(null, now)` → `null`
  - `parseConsent('{oops', now)` → `null`
  - `parseConsent(JSON.stringify({analytics:true, ads:'yes', v:1, ts:now}), now)` → `null`
  - `parseConsent(JSON.stringify({...makeConsent(true,false,now), v:2}), now)` → `null`
  - `parseConsent(JSON.stringify(makeConsent(true,false,now)), now + 364*DAY)` → `{analytics:true, ads:false, v:1, ts:now}`
  - `parseConsent(JSON.stringify(makeConsent(true,true,now)), now + 366*DAY)` → `null`
- [ ] **Step 2: Run** `node --test src/lib/consent.test.ts` → FAIL (módulo no existe).
- [ ] **Step 3: Implement** `src/lib/consent.ts` según Interfaces (sin dependencias; imports con extensión `.ts` si hiciera falta).
- [ ] **Step 4: Run** `node --test src/lib/consent.test.ts` → todos PASS.
- [ ] **Step 5: Commit** `feat(cookies): lógica de consentimiento con caducidad y versión`.

### Task 2: Banner de cookies y enlaces

**Files:**
- Create: `src/components/CookieBanner.astro`
- Create: `scripts/consent-check.mjs`
- Modify: `src/layouts/Base.astro` (incluir `<CookieBanner lang={resolvedLang} />` antes de `</body>`; botón «Configurar cookies» en el pie de landing)
- Modify: `src/components/Footer.astro:78-80` (botón «Configurar cookies» junto a Privacidad)
- Modify: `src/i18n/ui.ts` (claves ES + EN)

**Interfaces:**
- Consumes: `readConsent`, `saveConsent`, `makeConsent` (Task 1).
- Produces:
  - Evento `window` `'sm:consent'` con `detail: Consent` cada vez que se guarda una decisión (Task 3 lo escucha).
  - Cualquier elemento con `data-cookie-settings` abre el banner en modo «Configurar» con los valores actuales.
  - Claves `ui.ts`: `cookies.text`, `cookies.accept`, `cookies.reject`, `cookies.settings`, `cookies.save`, `cookies.analytics`, `cookies.analytics.desc`, `cookies.ads`, `cookies.ads.desc`, `cookies.policy`, `footer.cookies` (texto «Configurar cookies» / «Cookie settings»).

- [ ] **Step 1: Write the e2e check** `scripts/consent-check.mjs` (puppeteer-core, `executablePath` de `process.env.CHROME_PATH` o `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`, base `http://localhost:4321`). Comprobaciones para esta task:
  - En `/`, `/contacto` y `/mantenimiento-web-gijon` con `localStorage` vacío: el banner (`#cookie-banner`) es visible y los botones Aceptar y Rechazar tienen el mismo `offsetWidth`/`offsetHeight` (±2 px) y las mismas clases.
  - Clic en Rechazar → banner oculto; `localStorage['sm-consent']` parsea a `analytics:false, ads:false`; tras recargar sigue oculto.
  - Clic en `[data-cookie-settings]` del pie (incluida la landing) → banner visible con los interruptores reflejando la decisión guardada.
  - `localStorage['sm-consent'] = '{oops'` + recarga → banner visible, sin errores en consola (`page.on('pageerror')`).
  - Sale con código ≠ 0 y mensaje claro si alguna falla.
- [ ] **Step 2: Run** (`astro dev --background` activo) `node scripts/consent-check.mjs` → FAIL (no hay banner).
- [ ] **Step 3: Implement** `CookieBanner.astro`: barra fija inferior (`fixed bottom-0`, `z-[60]`, sin bloquear la página), primera capa con texto + enlace a `routes[lang].cookies` (ruta creada en Task 4; hasta entonces `routes[lang].privacy`) + Aceptar/Rechazar/Configurar; segunda capa con dos checkbox-interruptor accesibles (`<label>` + `role="switch"` no hace falta: `<input type="checkbox">` nativo) y «Guardar». Aceptar = `makeConsent(true,true)`, Rechazar = `(false,false)`, Guardar = valores de los checkbox. Tras guardar: `saveConsent`, ocultar, `dispatchEvent(new CustomEvent('sm:consent',{detail}))`. Mostrar al cargar si `readConsent() === null`. Foco al primer botón al abrir desde `data-cookie-settings`; `Escape` no cierra sin decidir en la primera visita.
- [ ] **Step 4: Implement** los botones `data-cookie-settings` en `Footer.astro` y en el pie de landing de `Base.astro` (`<button type="button">`, mismo estilo que el enlace de Privacidad) y las claves de `ui.ts` (ES y EN).
- [ ] **Step 5: Run** `node scripts/consent-check.mjs` → PASS; `node scripts/mobile-check.mjs` sin overflow nuevo (ajustar su `executablePath`/`OUT` vía las mismas variables si falla en macOS); `pnpm build` OK.
- [ ] **Step 6: Commit** `feat(cookies): banner de consentimiento y enlace para cambiar la decisión`.

### Task 3: Carga de etiquetas y conversión del lead

**Files:**
- Create: `src/lib/tracking.ts`
- Modify: `src/components/CookieBanner.astro` (script: llamar a `applyConsent` al cargar con decisión guardada y en cada `sm:consent`)
- Modify: `src/components/sections/ContactSection.astro:351-353` (sustituir la llamada a `fbq` por `trackLead()`)
- Modify: `scripts/consent-check.mjs` (casos de red)

**Interfaces:**
- Consumes: `Consent`, `readConsent` (Task 1); evento `sm:consent` (Task 2).
- Produces:
  - Constantes `META_PIXEL_ID`, `GA4_ID`, `ADS_ID`, `ADS_LEAD_LABEL` (string; vacías hasta Task 5 → esa etiqueta no se carga).
  - `isTrackingHost(hostname: string): boolean` — `hostname === 'soulmarket.es'`.
  - `applyConsent(c: Consent): void` — si `!isTrackingHost(location.hostname)` no hace nada. Google: si `c.analytics || c.ads` y `gtag.js` no cargado: define `dataLayer`/`gtag`, `gtag('consent','default', todo 'denied')`, `gtag('consent','update', {analytics_storage: c.analytics?'granted':'denied', ad_storage/ad_user_data/ad_personalization: c.ads?'granted':'denied'})`, inyecta `https://www.googletagmanager.com/gtag/js?id=<GA4_ID o ADS_ID>`, `gtag('js', new Date())`, `config` de `GA4_ID` si `c.analytics`, de `ADS_ID` si `c.ads`. Si ya estaba cargado: solo `consent update`. Meta: si `c.ads`, snippet estándar del píxel + `fbq('init', META_PIXEL_ID)` + `fbq('track','PageView')` una sola vez. Si alguna categoría pasa de concedida a retirada: `clearTrackingCookies()`.
  - `clearTrackingCookies(): void` — expira `_ga`, `_ga_*`, `_gid`, `_gcl_*`, `_fbp`, `_fbc` en `soulmarket.es` y `.soulmarket.es`, `path=/`.
  - `trackLead(): void` — `window.fbq?.('track','Lead')`; si `window.gtag`: `gtag('event','generate_lead')` y, si `ADS_ID && ADS_LEAD_LABEL`, `gtag('event','conversion',{send_to: \`${ADS_ID}/${ADS_LEAD_LABEL}\`})`. Nunca lanza.

- [ ] **Step 1: Write the failing tests** en `src/lib/tracking.test.ts` (`node:test`): `isTrackingHost('soulmarket.es') === true`; `false` para `'localhost'`, `'www.soulmarket.es'`, `'jasedm.github.io'`, `'soulmarket.es.evil.com'`.
- [ ] **Step 2: Extend** `scripts/consent-check.mjs`: lanzar Chrome con `--host-resolver-rules=MAP soulmarket.es 127.0.0.1:4321`, visitar `http://soulmarket.es/`, interceptar peticiones (`page.setRequestInterception(true)`) a `googletagmanager.com`, `google-analytics.com`, `googleadservices.com`, `doubleclick.net`, `connect.facebook.net`, `facebook.com/tr`: registrarlas y **abortarlas**. Con IDs vacíos no se carga nada, así que la parte «aceptar» solo se activa tras Task 5; hasta entonces el check verifica que sin consentimiento y tras rechazar hay **0** peticiones en `/`, `/contacto`, `/mantenimiento-web-gijon` (navegando entre ellas), y que `trackLead` no lanza con todo rechazado (enviar el formulario interceptando `/api/lead.php` → responder `{ok:true}` 200; comprobar mensaje de éxito y ningún `pageerror`).
  Casos «aceptar» (activos cuando `GA4_ID` y `META_PIXEL_ID` no estén vacíos, leídos del fuente de `tracking.ts`): Aceptar → hay petición a `googletagmanager.com/gtag/js` y a `connect.facebook.net`; Configurar → retirar publicidad → siguiente página sin petición a `connect.facebook.net` y sin cookie `_fbp`.
- [ ] **Step 3: Run** `node --test src/lib/tracking.test.ts` y `node scripts/consent-check.mjs` → FAIL.
- [ ] **Step 4: Implement** `src/lib/tracking.ts`, el enganche en `CookieBanner.astro` y `trackLead()` en `ContactSection.astro` (import en su `<script>`).
- [ ] **Step 5: Run** ambos → PASS; `pnpm build` OK.
- [ ] **Step 6: Commit** `feat(tracking): GA4, Google Ads y píxel de Meta solo con consentimiento + conversión del lead`.

### Task 4: Política de cookies y privacidad

**Files:**
- Create: `src/pages/cookies.astro`, `src/pages/en/cookies.astro` (misma estructura que `privacidad.astro`)
- Modify: `src/i18n/utils.ts` (`routes.es.cookies = withBase('/cookies')`, `routes.en.cookies = withBase('/en/cookies')`)
- Modify: `src/pages/privacidad.astro` §8 y `src/pages/en/privacy.astro` §8 (resumen + enlace a `r.cookies`; fecha de actualización)
- Modify: `src/components/Footer.astro`, pie de landing en `Base.astro` (enlace «Cookies» junto a Privacidad), `CookieBanner.astro` (enlace a `routes[lang].cookies`), `src/i18n/ui.ts` (`footer.cookiesPolicy`)

- [ ] **Step 1: Write** el contenido (texto de página legal; como privacidad, va en la propia página, no en `ui.ts`): qué son las cookies; tabla con nombre / proveedor / finalidad / duración: `sm-consent` (Soulmarket, guarda tu decisión, 12 meses, técnica), `sm-utm` (Soulmarket, origen de campaña para atribuir el contacto, sesión, técnica), `_ga` y `_ga_*` (Google, analítica, 2 años), `_gcl_au` (Google, publicidad, 90 días), `_fbp` (Meta, publicidad, 90 días); cómo cambiar la decisión (botón `data-cookie-settings`) y desde el navegador; transferencias a EE. UU. (Google y Meta, Marco de Privacidad de Datos UE-EE. UU.). Fecha de actualización.
- [ ] **Step 2: Verify** `pnpm build` OK; `/cookies` y `/en/cookies` en el sitemap y con hreflang mutuo (comprobar `<link rel="alternate">` en el HTML generado de `dist/cookies/index.html`); el botón de la página abre el banner.
- [ ] **Step 3: Commit** `feat(legal): política de cookies y privacidad actualizada`.

### Task 5: IDs reales, documentación, deploy y verificación en producción

**Files:**
- Modify: `src/lib/tracking.ts` (IDs de Task 0)
- Modify: `SEO.md` (Search Console + sitemap, GA4: marcar ⬜→✅ con fecha), `CLAUDE.md` (sección «Medición y campañas»: IDs, dónde se gestiona cada cosa, regla «nada de terceros sin consentimiento»)

- [ ] **Step 1:** Rellenar las 4 constantes y ejecutar `node scripts/consent-check.mjs` → PASS incluidos los casos «aceptar».
- [ ] **Step 2:** Documentación (`SEO.md`, `CLAUDE.md`). Commit `feat(tracking): IDs de GA4, Google Ads y Meta + documentación`.
- [ ] **Step 3:** Push a `main` (con confirmación del usuario) → esperar el workflow de deploy en verde (`gh run watch`).
- [ ] **Step 4: Verificar en producción** con lead de prueba (nombre «Prueba tracking», email de prueba propio): Aceptar → GA4 Tiempo real muestra la visita y `generate_lead`; Meta Administrador de eventos → «Probar eventos» recibe `PageView` y `Lead`; Google Ads → la acción «Lead formulario» pasa a «Registrando conversiones» (puede tardar horas: anotarlo y revisar al día siguiente). Rechazar en otra ventana privada → DevTools Red sin peticiones a Google/Meta.
- [ ] **Step 5:** Borrar el lead de prueba en Odoo (pedir confirmación antes) y marcar GA4 `generate_lead` como evento clave (aparece tras recibirlo).
