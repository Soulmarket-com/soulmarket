# SEO técnico — soulmarket.es

Registro vivo de las acciones de SEO técnico del proyecto. Cada entrada lleva
fecha; al hacer cambios de SEO, documentarlos aquí.

---

## Estado por área

### Indexación y rastreo

| Acción | Estado | Dónde |
|---|---|---|
| `robots.txt` con sitemap declarado y `/styleguide` excluido | ✅ 2026-07-07 | `public/robots.txt` |
| Sitemap XML automático con alternates de idioma (es-ES / en-US) | ✅ | `@astrojs/sitemap` en `astro.config.mjs` (filtra `/styleguide`) |
| `noindex` en 404 y styleguide | ✅ | prop `noindex` de `Base.astro` |
| `noindex, nofollow` automático en la **preview de GitHub Pages** (evita contenido duplicado frente a producción) | ✅ 2026-07-07 | `Base.astro` — se activa cuando el build lleva `ASTRO_BASE` |
| Canonical siempre apuntando a producción (`https://soulmarket.es`), retirando la base de la preview | ✅ 2026-07-07 | `Base.astro` |
| Alta en Google Search Console + envío de sitemap | ✅ 2026-12-04: propiedad de prefijo `https://soulmarket.es/` verificada por archivo HTML (cuenta soulmarketgijon) y `sitemap-index.xml` enviado | `public/google*.html` |
| GA4 (`G-Y2K3356CGQ`) + píxel de Meta (`1117977971055465`), solo con consentimiento de cookies; verificación de dominio de Meta por metaetiqueta | ✅ 2026-12-04 (Google Ads pendiente de método de pago) | `src/lib/tracking.ts`, `Base.astro` |
| **Fix (2026-08-11):** `siteUrl` en `Base.astro` apuntaba a `soulmarket.com` (dominio de aparcamiento sin relación con el proyecto, redirige a `/lander`) en vez de `soulmarket.es` (el dominio real, con toda la infraestructura — deploy, DNS, correo). Esto rompía el canonical, `og:url`, la URL absoluta de `og:image`/`twitter:image`, y `url`/`email` del JSON-LD `ProfessionalService`. Corregido a `https://soulmarket.es`. Mismo bug arrastrado en los `mailto:hola@soulmarket.com` de `Header.astro`, `Footer.astro` y las dos páginas de privacidad — corregidos a `hola@soulmarket.es` (que es el que ya funcionaba en el formulario de contacto y en HestiaCP). No detectado antes porque la alta en Search Console seguía pendiente. | ✅ 2026-08-11 | `Base.astro`, `Header.astro`, `Footer.astro`, `privacidad.astro`, `en/privacy.astro` |
| Imagen OG por defecto sustituida: `public/og-default.png` (genérico) → `public/og/soulmarket.webp` (1200×630, logo + marca). Se subieron también `@2x`/`@3x` (2400×1260, 3600×1890) pero no se usan — `og:image`/`twitter:image` no soportan `srcset`, los crawlers piden una única URL, así que sirve el 1x (tamaño recomendado por la spec de Open Graph). Quedan en `public/og/` sin referenciar por si hacen falta para otro uso. | ✅ 2026-08-11 | `Base.astro`, `public/og/` |

### Internacionalización (ES/EN)

| Acción | Estado | Dónde |
|---|---|---|
| **Fix hreflang**: antes anunciaba rutas EN inexistentes (`/en/servicios` en vez de `/en/services`). Ahora usa el mapa real de rutas | ✅ 2026-07-07 | `translatePath()` en `src/i18n/utils.ts` + `Base.astro` |
| Alternates omitidos donde no hay traducción equivalente (detalles de blog/portfolio: slugs distintos por idioma) — mejor omitir que mentir | ✅ 2026-07-07 | `Base.astro` |
| `x-default` → versión ES (idioma principal del mercado) | ✅ | `Base.astro` |
| Selector de idioma lleva a la **página equivalente**, no a la home | ✅ 2026-07-07 | `Header.astro` |
| `lang` correcto en `<html>` y `og:locale` por idioma | ✅ | `Base.astro` |

### Datos estructurados (Schema.org)

| Acción | Estado | Dónde |
|---|---|---|
| `ProfessionalService` global (nombre, email, fundador, equipo, servicios, idiomas) | ✅ | `Base.astro` |
| `BlogPosting` en artículos (headline, fechas publicación/actualización, idioma, imagen, keywords, autor/publisher organización) | ✅ 2026-07-07 | `layouts/BlogPost.astro` |
| `BreadcrumbList` en detalle de portfolio/blog | ⬜ valorar | — |
| `LocalBusiness` con dirección | ⬜ pendiente de datos fiscales/dirección | — |

### Meta y social

| Acción | Estado | Dónde |
|---|---|---|
| Title único por página (`… | Soulmarket`), description por página | ✅ | prop de cada página → `Base.astro` |
| Open Graph + Twitter Card completos (title, description, image, url, site_name, locale, type article en posts) | ✅ | `Base.astro` |
| **Imagen OG por defecto** 1200×630 con la identidad (70 KB) | ✅ 2026-07-07 | `public/og-default.png` — fuente regenerable en `src/scripts/og-default-source.html` (Chrome headless: `google-chrome --headless=new --window-size=1200,630 --screenshot=og-default.png <html>`) |
| OG image específica por artículo/proyecto cuando tiene `image` en frontmatter | ✅ | `Base.astro` resuelve a URL absoluta de producción |

### Rendimiento / Core Web Vitals

| Acción | Estado | Dónde |
|---|---|---|
| SSG puro (Astro, 0 JS de framework; solo scripts pequeños de interacción) | ✅ | arquitectura |
| Imágenes con `width/height` (evita CLS) y `loading="lazy"` bajo el fold | ✅ | componentes |
| **Fuentes autoalojadas** (@fontsource-variable, adiós Google Fonts: menos latencia y sin terceros/RGPD) | ✅ 2026-07-07 | `global.css` (imports) |
| Animaciones respetan `prefers-reduced-motion` (incluido scroll suave) | ✅ 2026-07-07 | `global.css` |
| Sin overflow horizontal en móvil (verificado a 390px en las 8 rutas) | ✅ 2026-07-07 | `scripts/mobile-check.mjs` |
| **Lighthouse (móvil, build de producción, 2026-07-07)**: home **Perf 95 · A11y 100 · BP 100 · SEO 100** — TBT 0 ms, CLS 0, LCP 2,4 s (throttling móvil). `/contacto` y `/servicios` A11y 100 | ✅ 2026-07-07 | `npx lighthouse` sobre `astro preview` |
| Contraste AA: texto pequeño con acento pasa de coral #e8542f (3.4:1) a coral oscuro #c43d1d (4.83:1); botones coral con texto tinta (4.88:1, antes blanco 3.66:1); footer legal a white/60 | ✅ 2026-07-07 | `global.css` (`.text-accent`, `.section-caption`, `.btn-mod`) |
| Foco/teclado: trampa de foco en el menú overlay (foco al abrir, Tab circular, Esc restaura al botón), `overscroll-behavior: contain` | ✅ 2026-07-07 | `Header.astro` + `global.css` |
| Jerarquía de encabezados sin saltos (footer h3→h2); marquee de contacto con enlace-overlay `sr-only` (nombre accesible limpio) | ✅ 2026-07-07 | `Footer.astro`, `CtaBanner.astro` |
| Caché de 1 año (`immutable`) para `/_astro/*` (ficheros con hash). nginx ya cacheaba css/js, pero las fuentes woff2 llegaban sin `Cache-Control` (Lighthouse: 175 KiB). Regla en Apache, detrás del proxy nginx | ✅ 2026-12-04 | `public/_astro/.htaccess` |
| **PageSpeed (soulmarket.es, 2026-12-17)**: ordenador 100 en todo y navegación agéntica 3/3; móvil Rendimiento **99**, resto 100, navegación agéntica 3/3. Aviso: «Solicitudes que bloquean el renderizado» (`Base.css`, 11 KiB, ~80 ms). **Probado y revertido el mismo día:** CSS en el HTML (`build.inlineStylesheets: 'always'`) dio 98 en producción y, en local (Lighthouse, 5 mediciones por versión), mediana 100 en las dos versiones con FCP peor en línea (812 frente a 756 ms): el HTML pasa de 14 a 25 KiB y el CSS deja de cachearse entre páginas. Rendimiento en móvil oscila entre 98 y 100 según la medición: la landing lo cita como «98–100» | ↩️ 2026-12-17 | `astro.config.mjs` (sin `inlineStylesheets`) |

### Contenido

| Acción | Estado |
|---|---|
| Artículo pilar de precios ("¿Cuánto cuesta una página web en España en 2026?") ES+EN | ✅ (pre-existente) |
| URLs limpias y descriptivas (`/servicios`, `/portfolio/<slug>`, sin parámetros) | ✅ |
| Jerarquía de encabezados única (un `h1` por página) | ✅ |
| Calendario editorial: 3-4 artículos más orientados a keywords transaccionales/locales | ⬜ pendiente (tarea #10) |
| Sustituir portfolio mock por casos reales con métricas (E-E-A-T) | ⬜ pendiente (tarea #4) |
| Textos alternativos descriptivos al meter imágenes reales | ⬜ recordatorio |
| **2026-12-01** Landing `/mantenimiento-web-gijon` (keyword objetivo "mantenimiento web Gijón"): indexable, solo ES, sin hreflang (no tiene equivalente EN), sin menú (destino de anuncios). Precios de planes en HTML; schema `Offer` pendiente si se quieren precios en resultados | ✅ 2026-12-01 |

### Auditoría SEO + navegación agéntica (2026-12-02)

| Acción | Estado | Dónde |
|---|---|---|
| **Fix:** `robots.txt` declaraba el sitemap en `soulmarket.com` (dominio ajeno). Ahora `soulmarket.es`; `/api/` fuera del rastreo; comentario explícito de que los bots de IA (GPTBot, OAI-SearchBot, ClaudeBot, Claude-SearchBot, PerplexityBot…) son bienvenidos | ✅ | `public/robots.txt` |
| **Fix:** `BlogPosting` tenía author/publisher con `url` `soulmarket.com`. Ahora referencian la organización por `@id` (`https://soulmarket.es/#org`); autor `Person` si el campo `author` de Strapi trae un nombre de persona; `mainEntityOfPage`; `keywords` solo si hay tags | ✅ | `layouts/BlogPost.astro` |
| **Fix:** `seoTitle`/`seoDescription` de Strapi se descargaban pero no se usaban. Ahora van a `<title>`/description/OG (el `<h1>` sigue siendo el título) | ✅ | `pages/blog/[slug].astro` (+ `en/`) |
| `dateModified` desde `updatedAt` de Strapi, solo si se editó >1 día después de publicar | ✅ | `lib/strapi.ts` |
| **Fix hreflang:** los alternates iban sin barra final (`/servicios`) frente a canonical y sitemap con barra → cada alternate era un 301. Unificado con barra | ✅ | `Base.astro` |
| **Contenido duplicado:** `/en/blog/<slug>` y `/en/portfolio/<slug>` (texto español bajo chrome inglés) → `noindex, follow` y fuera del sitemap hasta implementar Strapi i18n | ✅ | `en/blog/[slug].astro`, `en/portfolio/[slug].astro`, `astro.config.mjs` |
| Default `site` de `astro.config.mjs` → `soulmarket.es` (antes solo lo salvaba `ASTRO_SITE` del workflow; un build local generaba sitemap con `.com`) | ✅ | `astro.config.mjs` |
| Schema global en `@graph`: `ProfessionalService` con `@id`, `logo`, `image`, `areaServed` (Gijón/Asturias/España), servicios de IA y vídeo; + nodo `WebSite` | ✅ | `Base.astro` |
| Landing: schema `Service` con `Offer` por plan (precio mensual sin IVA) + `FAQPage`, derivados de los mismos arrays que pinta la página | ✅ | `mantenimiento-web-gijon.astro` |
| OG por defecto en **JPG** (`/og/soulmarket.jpg`; WhatsApp/LinkedIn no siempre pintan WebP) + `og:image:width/height/alt` | ✅ | `Base.astro`, `public/og/` |
| `robots` meta `max-image-preview:large, max-snippet:-1` en páginas indexables (previews grandes en Discover y fragmentos completos para buscadores con IA) | ✅ | `Base.astro` |
| **`/llms.txt`** (llmstxt.org): resumen de la agencia + páginas clave + todos los artículos y proyectos, generado en build desde Strapi; enlazado con `<link rel="alternate" type="text/plain">` | ✅ | `src/pages/llms.txt.ts` |
| `<link rel="sitemap">` en el head | ✅ | `Base.astro` |
| Alta en Search Console / Bing Webmaster Tools (Bing alimenta a ChatGPT Search y Copilot) | ✅ Search Console (2026-12-04); Bing pendiente | — |
| `sameAs` en el schema de organización (Instagram, Facebook, LinkedIn) + enlaces `rel="me"` en el pie, desde una única lista `socialLinks` | ✅ 2026-12-02 | `src/i18n/utils.ts`, `Base.astro`, `Footer.astro` |
| **WebMCP declarativo** en el formulario de contacto (`toolname="request_quote"`, `tooldescription` y `toolparamdescription` en cada campo con `name`; sin `toolautosubmit`, la persona confirma el envío). El honeypot pierde el `name` y se lee por id, para que los agentes no lo vean como parámetro. Objetivo: navegación agéntica 5/5 en PageSpeed (antes 3/3). WebMCP es borrador W3C en prueba de origen en Chrome (M149–M156) | ✅ 2026-12-04, pendiente de medir tras el deploy | `ContactSection.astro` |
| Google Business Profile (y añadirlo a `socialLinks`) | ⬜ pendiente | — |
| Dirección/teléfono (`LocalBusiness` + NAP) | ⬜ pendiente de datos | — |

---

## Herramientas del proyecto

- **`scripts/mobile-check.mjs`** — `node scripts/mobile-check.mjs` (con dev server activo): mide overflow horizontal por página a 390×844 y captura pantallas móviles.
- **Regenerar OG**: editar `src/scripts/og-default-source.html` y capturar con Chrome headless (comando arriba).
- **Verificar hreflang tras el build**: `grep -o 'hreflang="[^"]*" href="[^"]*"' dist/servicios/index.html`.

## Notas

- La preview de GitHub Pages (`soulmarket-com.github.io/soulmarket/`) **no debe indexarse nunca**: lo garantiza el meta robots automático por `ASTRO_BASE`. No añadir la URL de la preview a ningún sitio público.
- El plan de keywords serio (volúmenes, competencia, mapa keyword→página) queda para cuando el dominio esté en producción y haya Search Console con datos reales.
