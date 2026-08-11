# Traducción al inglés del blog y portfolio (Strapi) — diseño

Fecha: 2026-08-11
Estado: aprobado, pendiente de implementación

## Objetivo

Que `/en/blog` y `/en/portfolio` (y sus páginas de detalle) muestren contenido realmente traducido al inglés, en vez del contenido en español que muestran hoy bajo el chrome en inglés.

## Contexto

- El resto del sitio (páginas estáticas Astro: home, servicios, sobre-mí, contacto) ya tiene i18n completo vía `src/i18n/ui.ts` + rutas `/en/`.
- El blog (`soulmarket-article`) y el portfolio (`soulmarket-project`) viven en Strapi CMS y **no tienen i18n configurado** — un único idioma (español) por entrada.
- `src/pages/en/blog/` y `src/pages/en/portfolio/` llaman hoy a las mismas funciones de lectura (`getBlogPosts`, `getPortfolioItems`) que la versión española — listan el mismo contenido, solo con textos de interfaz (`t('...')`) en inglés.
- El selector de idioma vive en `Header.astro` y `Footer.astro`. Usa `translatePath()` (`src/i18n/utils.ts`) para resolver la URL equivalente en el otro idioma; para páginas de detalle de blog/portfolio ya devuelve `null` hoy (slugs sin correspondencia conocida) y cae a la home del otro idioma — ese comportamiento no es un bug a corregir en este diseño, es el punto de partida.
- Decisión explícita de esta sesión: **traducción manual por Marcela** en el propio Strapi (no automática por IA), y **ocultar** del listado en inglés cualquier entrada sin traducción EN publicada.

## Arquitectura

Se activa el plugin **i18n** de Strapi (core, ya incluido en Strapi 5 — solo falta habilitarlo por content-type) sobre `soulmarket-article` y `soulmarket-project`: se añade `pluginOptions.i18n.localized: true` a cada `schema.json`, editando directamente en el servidor + rebuild/restart del Strapi compartido — mismo procedimiento ya documentado en `.claude/skills/strapi-content-type.md` (no es un repo git). El locale `en` se añade en Settings → Internationalization del panel de Strapi (además del `es` por defecto).

Dentro de cada content-type, solo los campos de texto se marcan como localizables; el resto queda compartido entre idiomas para no duplicar datos no lingüísticos:

| Content-type | Localizables (por idioma) | Compartidos (mismo valor en ambos) |
|---|---|---|
| `soulmarket-article` | `title`, `slug`, `excerpt`, `content`, `seoTitle`, `seoDescription` | `coverImage`, `author`, `category`, `publishedAt` |
| `soulmarket-project` | `title`, `slug`, `summary`, `description` | `client`, `category`, `coverImage`, `gallery`, `externalUrl`, `featured`, `order` |

Marcela traduce desde el mismo Content Manager que ya usa: cada entrada ES tiene un selector de locale con "+ Add locale" para crear su pareja EN, vinculada al mismo documento. Publica la versión EN cuando esté lista, igual que ya hace con la ES — sin herramienta nueva.

`slug` es un campo normal localizable (no un identificador compartido), así que cada idioma tiene su propia URL real en inglés (no una traducción forzada del slug español).

## Cambios en Astro

`src/lib/strapi.ts`: `getBlogPosts`, `getBlogPostBySlug`, `getPortfolioItems`, `getPortfolioItemBySlug` reciben un parámetro `locale` (`'es' | 'en'`, default `'es'` para no tocar las llamadas existentes) y lo añaden como query param nativo de la REST API de Strapi (`?locale=en`).

`src/pages/en/blog/index.astro`, `en/blog/[slug].astro`, `en/portfolio/index.astro`, `en/portfolio/[slug].astro`: pasan `locale: 'en'` en vez de usar el default. Las rutas en español no cambian.

**Fallback "ocultar sin traducir" es gratis**: al filtrar por `locale=en` en la query a Strapi, las entradas sin versión EN publicada simplemente no aparecen en la respuesta — no hace falta lógica de filtrado adicional en Astro ni en los componentes de listado.

## Contenido existente

Las 12 entradas de portfolio + 1 artículo ya cargados en Strapi (español, contenido de prueba migrado del antiguo MDX) se quedan solo en `es`. `/en/blog` y `/en/portfolio` arrancan vacíos hasta que Marcela traduzca lo que quiera publicar en inglés — comportamiento esperado, no un bug.

## Fuera de alcance (explícito)

- **Sin traducción automática por IA** en esta fase — es trabajo manual de Marcela.
- **El bot generador de contenido no cambia** — sigue creando solo entradas `es`, sin generar EN.
- **El selector de idioma en páginas de detalle de blog/portfolio no se corrige en esta fase** — sigue cayendo a la home del otro idioma cuando no hay correspondencia (comportamiento actual de `translatePath`). Mejora de fase 2 si hace falta: usar la relación `localizations` que expone la API de Strapi con i18n activo para resolver el slug equivalente en el otro idioma.

## Verificación

1. Tras activar i18n y traducir una entrada de prueba (artículo o proyecto) a EN: `curl` a la API pública con `?locale=en` debe devolver solo esa entrada; `?locale=es` no debe cambiar respecto a hoy (las 12+1 existentes, sin duplicados ni pérdidas).
2. Build local (`pnpm build`) con esa entrada traducida: confirmar que `/en/blog/<slug-en>` (o `/en/portfolio/<slug-en>`) genera una página con contenido inglés real, con una URL propia distinta del slug español.
3. Confirmar que `/en/blog` y `/en/portfolio` sin ninguna entrada traducida renderizan una lista vacía sin errores (antes de que Marcela traduzca nada).
