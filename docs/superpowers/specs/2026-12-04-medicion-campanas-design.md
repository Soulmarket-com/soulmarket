# Medición de campañas (Meta + Google): cookies, píxeles, Analytics y Search Console

Estado: **diseño pendiente de aprobación** (2026-12-04).

## Por qué

Vamos a lanzar campañas en Meta Ads y Google Ads y hay que saber qué anuncio trae cada lead.
Los UTM ya llegan a Odoo (Origen/Medio/Campaña del lead, ver `public/api/lead.php`). Falta
medir en las propias plataformas: conversiones para que optimicen las pujas, y audiencias.
Eso obliga a pedir consentimiento de cookies (RGPD + LSSI, guía de cookies de la AEPD).
Ya que se monta el banner, se dan de alta también Analytics (GA4) y Search Console.

## Objetivos

- Banner de consentimiento propio, con la marca, que cumpla la AEPD y el Consent Mode v2 de Google.
- Píxel de Meta y etiqueta de Google (GA4 + Google Ads) cargados **solo tras consentimiento**.
- Cada lead enviado por el formulario cuenta como conversión en Meta (`Lead`), Google Ads (conversión) y GA4 (`generate_lead`).
- GA4 y Search Console dados de alta con `soulmarketgijon@gmail.com`; Google Ads vinculado a GA4.
- Política de cookies (ES/EN) y §8 de privacidad actualizados.

## No objetivos (por ahora)

- Google Tag Manager (enfoque descartado, ver Enfoques).
- API de Conversiones de Meta / conversiones mejoradas de Google (envío desde servidor). Añadir si las campañas escalan y faltan conversiones por bloqueadores.
- Medir clics en teléfono/WhatsApp como conversión. Añadir si se ve que muchos leads llegan por ahí.
- Bing Webmaster Tools (importable desde Search Console en un clic más adelante).

## Anti-objetivos

- Que se cargue cualquier script de terceros o se ponga cookie no técnica antes de que la persona acepte.
- Un banner que empuje a aceptar (Rechazar escondido o menos visible que Aceptar) → sanción AEPD.
- Medir tráfico de desarrollo o de las previews: contamina datos y audiencias.
- Que el banner empeore notablemente el LCP/CLS (la web vive de rendimiento y SEO).

## Estado de partida (revisado 2026-12-04)

### Web
- Sin ninguna etiqueta de medición ni banner de cookies.
- `privacidad.astro` / `en/privacy.astro` §8 dicen que no hay cookies de seguimiento.
- `ContactSection.astro` ya llama a `fbq?.('track', 'Lead')` tras un envío correcto (hoy no hace nada).
- `Base.astro` ya guarda los UTM en `sessionStorage` (técnico, no requiere consentimiento: no sale de la web salvo con el lead que la persona envía).
- DNS de soulmarket.es en **Strato** (`rzone.de`), no en HestiaCP (corregido 2026-12-04) → verificaciones sin tocar DNS: archivo HTML (Search Console) y etiqueta meta (Meta).

### Meta
- Porfolio empresarial **soulmarket.es** (ID 1877571283616551): 3 páginas, 4 personas, Instagram vinculado. **Sin cuenta publicitaria, sin conjunto de datos/píxel, sin dominio verificado.** Sin problemas de cuenta.
- Porfolio **SoulMarket** (ID 622768230831962): vacío y duplicado. Se ignora.
- Cuenta publicitaria **personal** de José Miguel: **restringida** desde 16-dic-2025 y fuera del porfolio → no se usa.

### Google (`soulmarketgijon@gmail.com`)
- Sin cuenta de Analytics, Search Console, Google Ads ni Tag Manager. La cuenta personal de José Miguel tampoco tiene nada de soulmarket.es.

## Enfoques

1. **Banner propio + `gtag.js` y píxel de Meta directos en el código** — **elegido.** Ligero, diseño de marca, todo versionado. Coste: añadir una etiqueta nueva exige tocar código y desplegar.
2. Banner propio + Google Tag Manager. Etiquetas sin desplegar, pero otra herramienta que mantener, más peso y más fácil de romper. Solo compensa con alguien de marketing añadiendo etiquetas a menudo.
3. CMP externa (Cookiebot/CookieYes). Escaneo y registro automáticos, pero script externo más, poco control visual y límites/marca en el plan gratuito.

Se eligió la 1 (2026-12-04) por velocidad y peso; pasar a la 2 más tarde es barato.

## Diseño

### Cuentas (las crea/acepta José Miguel; Claude guía y configura lo que no sea alta, pago ni aceptar condiciones)
1. **Meta:** cuenta publicitaria dentro del porfolio soulmarket.es (moneda EUR, zona Europe/Madrid, facturación). Conjunto de datos (píxel) «soulmarket.es» en el mismo porfolio, asignado a la cuenta publicitaria. Verificar el dominio `soulmarket.es` en el porfolio (etiqueta meta `facebook-domain-verification` en `Base.astro`).
2. **Google Ads:** cuenta nueva con `soulmarketgijon@gmail.com` (modo experto, sin crear campaña al darse de alta), EUR, Europe/Madrid. Acción de conversión «Lead formulario» (categoría *Enviar formulario de clientes potenciales*, valor fijo opcional) → da `AW-XXXXXXXXX` + etiqueta de conversión.
3. **GA4:** cuenta «Soulmarket», propiedad «soulmarket.es» (Europe/Madrid, EUR), flujo web → `G-XXXXXXXXXX`. Retención de datos a 14 meses. `generate_lead` marcado como evento clave. Vincular con Google Ads.
4. **Search Console:** propiedad de prefijo de URL `https://soulmarket.es/` verificada con el archivo `public/googlea551ff2039df2e24.html` (tras el deploy); enviar `sitemap-index.xml`. La propiedad de dominio (TXT en Strato) queda opcional. Dar acceso a la cuenta personal de José Miguel si la quiere.

Los IDs resultantes (píxel, `G-`, `AW-` + etiqueta) son públicos (salen en el HTML): van en el código, no en secrets.

### Consentimiento
- **Componente `src/components/CookieBanner.astro`**, incluido en `Base.astro` (también en landings).
- Primera capa: texto breve + **Aceptar**, **Rechazar** (mismo tamaño y estilo) y **Configurar**. Configurar abre dos interruptores: *Analítica* (GA4) y *Publicidad* (Google Ads + Meta), desactivados por defecto. Enlace a la política de cookies.
- No bloquea la navegación (barra inferior, no modal), no se muestra si ya hay decisión. Sin CLS: posición fija.
- Decisión en `localStorage` `sm-consent` = `{ analytics: bool, ads: bool, v: 1, ts }`. Se vuelve a preguntar si `v` cambia o pasan 12 meses.
- Enlace **«Configurar cookies»** en el pie (normal y de landing) para reabrir y cambiar la decisión en cualquier momento. Retirar el consentimiento borra las cookies `_ga*`, `_gcl*`, `_fbp` del dominio.
- Textos por `t()` en `ui.ts` (ES + EN); contraste AA según las convenciones de diseño.

### Carga de etiquetas (Consent Mode v2 «básico»)
- Nada de Google ni Meta se descarga hasta que hay consentimiento. Elegido el modo **básico** (no el avanzado con pings sin cookies) porque la AEPD no da por buenos esos pings sin consentimiento.
- Al haber consentimiento (al aceptar o al cargar una página con consentimiento guardado):
  - `gtag('consent', 'default', {...denied})` y luego `gtag('consent', 'update', {analytics_storage, ad_storage, ad_user_data, ad_personalization})` según las categorías, carga `gtag.js` y `config` de `G-` (si analítica) y `AW-` (si publicidad).
  - Si publicidad: carga el píxel de Meta (`fbq('init', ID)`, `PageView`).
- **Solo en producción:** se cargan únicamente si `location.hostname === 'soulmarket.es'` (fuera quedan `astro dev`, `preview` y la preview de GitHub Pages). El banner sí se muestra en cualquier host para poder probarlo.
- IDs en un único módulo `src/lib/tracking.ts` junto con las funciones `loadTags(consent)` y `trackLead()`.

### Conversión del lead
- En `ContactSection.astro`, tras respuesta OK de `lead.php`, `trackLead()` sustituye a la llamada suelta a `fbq`: `fbq('track','Lead')`, `gtag('event','conversion',{send_to:'AW-…/…'})`, `gtag('event','generate_lead')`. Cada uno solo si su etiqueta está cargada. Vale para `/contacto`, `/en/contact` y las landings (todas usan `ContactSection`).

### Textos legales
- Nueva página **`/cookies`** y **`/en/cookies`** (rutas en `routes`, enlace en el pie junto a privacidad): qué son, tabla de cookies (nombre, proveedor, finalidad, duración: `_ga`, `_ga_*`, `_gcl_au`, `_fbp`, más `sm-consent`/`sm-utm` como almacenamiento técnico), cómo cambiar la decisión (enlace que reabre el banner) y transferencias internacionales (Google y Meta, EE. UU., Marco de Privacidad de Datos UE-EE. UU.).
- `privacidad` §8 → resumen + enlace a `/cookies` (ES y EN).

### Documentación
- `SEO.md`: entradas con fecha para Search Console + sitemap y para GA4.
- `CLAUDE.md`: sección corta «Medición y campañas» con IDs, dónde se gestiona cada cosa y la regla «nada de terceros sin consentimiento».

## Orden de trabajo
1. Cuentas Meta y Google (bloquea el resto: hacen falta los IDs). Search Console no depende de nada y puede ir primero.
2. Código: banner + `tracking.ts` + conversión + páginas legales, probado en local (banner) y con Tag Assistant / Meta Pixel Helper en producción.
3. Deploy, comprobación en producción (Tag Assistant, «Probar eventos» de Meta, Tiempo real de GA4) con un lead de prueba que luego se borra de Odoo.

## Decisiones del constructor (Claude), revisables
- Modo básico de Consent Mode, no avanzado (ver arriba).
- Dos categorías (analítica / publicidad), no más.
- Caducidad del consentimiento: 12 meses.
- Retención GA4: 14 meses.
- `localStorage` para la decisión en vez de cookie (no hay servidor que la necesite leer).
