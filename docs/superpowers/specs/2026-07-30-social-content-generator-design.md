# Generador de borradores de contenido para Facebook/Instagram — diseño

Fecha: 2026-07-30
Estado: aprobado, pendiente de implementación

## Objetivo

Automatizar la **generación de borradores** de contenido para Facebook e Instagram de Soulmarket, siguiendo el mismo patrón ya probado con éxito en este proyecto para el blog de Nutroteca/soulmarket: una rutina programada en la nube redacta contenido y lo deja en borrador para revisión humana — **nunca publica nada**, ni en Strapi ni en Meta.

La publicación automática directa a Facebook/Instagram (API de Meta) queda explícitamente **fuera de alcance** de este diseño — es un proyecto aparte a abordar más adelante, una vez el contenido en sí funcione bien.

## Contexto

- Soulmarket: agencia de 3 personas (José Miguel — desarrollo, Marcela Talero — marketing/comunicación, Sergio Guild — audiovisual).
- Ya existen `BRAND.md` y `.claude/skills/brand-guide.md` en este repo con tono de voz, paleta, tipografía y reglas de marca — sirven como la fuente de verdad de "voz" del contenido, igual que ya hacen para cualquier otra pieza creativa del proyecto.
- Precedente directo: los generadores automáticos de `soulmarket-article`, `nutroteca-article`, `alimento` y `protocolo-clinico` en el Strapi compartido (documentados en `CLAUDE.md`), con lecciones ya aprendidas de incidentes reales (ver sección "Reglas de seguridad").
- Se evaluó guardar los borradores en Notion, pero se decidió centralizarlo todo en el Strapi compartido ya existente, en vez de repartir el contenido entre dos sistemas distintos.

## Arquitectura

Nuevo content-type **`soulmarket-social-post`** en el Strapi compartido (mismo servidor/instancia que `alimento`, `soulmarket-article`, etc. — ver `.claude/skills/strapi-content-type.md`), de **uso interno** (sin permisos públicos — no es contenido que se sirva en soulmarket.es, es una cola de revisión, mismo patrón que `protocolo-clinico`).

Una rutina programada (`claude.ai/code/routines`), en cada ejecución:

1. Clona el repo `soulmarket` (solo lectura) y lee `BRAND.md`/`brand-guide.md` como guía de voz — no se duplica ese contenido en el prompt de la rutina.
2. Consulta `soulmarket-social-post` (borrador + publicado, últimas ~4 semanas) para no repetir ángulo/tema, y qué pilar tocó la última vez para rotar.
3. Si el pilar elegido es "repurposing del blog", consulta también `soulmarket-article` (artículos ya publicados del blog de soulmarket) como fuente, y qué artículos ya se han reutilizado (campo `fuenteReferencia`).
4. Redacta el post y crea **una única** entrada nueva en `soulmarket-social-post`, siempre como **borrador** (nunca publicada).
5. Marcela revisa en el Content Manager de Strapi y le da a "Publicar" cuando lo aprueba — eso marca el post como aprobado dentro de Strapi, **no** lo publica en Facebook/Instagram (no hay webhook para eso). Publicar de verdad en Meta sigue siendo manual.

## Modelo de datos — `soulmarket-social-post`

Content-type interno, `draftAndPublish: true`, sin permisos públicos (`find`/`findOne` no expuestos a `public`).

| Campo | Tipo | Notas |
|---|---|---|
| `titulo` | string | Etiqueta interna, ej. "Post 2026-08-04 — tips web" |
| `red` | enumeration | `facebook`, `instagram`, `ambas` |
| `pilar` | enumeration | `servicios`, `entre-bambalinas`, `educativo`, `repurposing-blog` |
| `copy` | text | Texto del post |
| `hashtags` | text | |
| `briefImagen` | text | Descripción breve para Sergio/Marcela (qué mostrar, composición, contexto) — para hacerlo en Canva o con foto real |
| `promptImagenIA` | text | Prompt ya redactado, listo para copiar-pegar en Claude u otra IA generativa de imágenes — coherente con paleta/tipografía de marca (acento coral `#e8542f`, fondo papel `#faf6ef`, nunca blanco/negro puro, ver `BRAND.md` §4) |
| `fechaPropuesta` | date | |
| `fuenteReferencia` | string | Opcional — slug/título del artículo de blog de soulmarket, solo si `pilar = repurposing-blog` |
| `publicadoEnMeta` | boolean, default `false` | Lo marca el equipo a mano cuando ya lo han publicado de verdad en Facebook/Instagram |

`draftAndPublish` nativo de Strapi cubre borrador (generado por IA) → publicado (aprobado por Marcela). `publicadoEnMeta` es un estado aparte y posterior: "ya aprobado" no implica "ya está en redes".

## Generación de contenido — flujo

1. **Elegir pilar**: rota entre los 4 (`servicios`, `entre-bambalinas`, `educativo`, `repurposing-blog`), evitando repetir el mismo pilar de la ejecución inmediatamente anterior.
2. **Evitar repetir tema**: consulta `soulmarket-social-post` (últimas ~4 semanas) antes de elegir el ángulo concreto; si el pilar es repurposing, cruza también contra `fuenteReferencia` ya usadas.
3. **Redactar**: usa `BRAND.md`/`brand-guide.md` como fuente de tono/paleta/reglas de marca, más una chuleta corta (embebida directamente en el prompt de la rutina, no el skill entero) con fórmulas de hooks y límites de plataforma (caracteres, nº de hashtags recomendado) tomados de `marketingskills/skills/social` — solo la parte mecánica y no específica de marca de ese skill de terceros.
4. **Brief e imagen**: generar `briefImagen` (para el equipo) y `promptImagenIA` (para IA generativa), ambos coherentes con la paleta/tipografía de marca.

## Reglas de seguridad (heredadas de incidentes ya documentados en `CLAUDE.md`)

- **Una sola llamada de creación por ejecución** — ante un error, corregir el mismo JSON local y reintentar el mismo POST (leyendo el error real de Strapi), nunca crear una entrada de prueba nueva.
- **Nunca fijar `publishedAt`** en el POST de creación.
- `soulmarket-social-post` se añade a `DRAFT_ONLY_CONTENT_TYPES` en `src/index.ts` (servidor) **antes** de desplegar la rutina, no después de un incidente — el middleware fuerza borrador tanto si llega `data.publishedAt` como si llega `params.status: 'published'`.
- Token dedicado `content-bot-social` (tipo `custom`), con permiso **solo** `find`/`findOne`/`create` sobre `soulmarket-social-post` (y `find`/`findOne` de solo lectura sobre `soulmarket-article` para la fuente de repurposing) — verificado con curl real que no puede tocar ningún otro content-type.
- Verificación del middleware DRAFT_ONLY por `curl` real contra la API pública tras el despliegue (no basta con probarlo por consola — lección ya aprendida con el bot de soulmarket original, ver `CLAUDE.md` incidente 2026-07-15/16).

## Cadencia

3 veces por semana (lunes/miércoles/viernes), por la mañana hora España (mismo rango horario que el resto de rutinas del proyecto).

## Verificación

Primera ejecución supervisada. Confirmar por la API pública (con el token del bot, o vía `curl` directo si el content-type queda sin permisos públicos) que la entrada creada:
- Tiene `publishedAt: null` con `status=draft`.
- Es una única entrada (no duplicados).
- Tiene todos los campos rellenos, incluyendo `promptImagenIA` coherente con la paleta de marca.

Solo tras verificar esto se deja la rutina desatendida con su cadencia normal.

## Fuera de alcance (explícito)

- Publicación automática directa a Facebook/Instagram vía API de Meta (Graph API, `pages_manage_posts`, `instagram_content_publish`) — requiere cuenta de negocio, tokens de larga duración y posible revisión de Meta. Proyecto aparte, futuro.
- Generación de la imagen/diseño real (Canva u otra herramienta) — de momento solo se genera el brief y el prompt para IA generativa, no la imagen en sí.
- Reparto de cadencia distinto por red (Facebook vs Instagram) — de momento un mismo post se adapta a "ambas" o se elige una red por post, sin lógica de reparto diferenciado.
- **Análisis de competencia** (skill `.claude/skills/competitive-ads-extractor`): evaluado y descartado para la rutina automática — requiere navegar el Ad Library de Meta (SPA pesada en JS), algo que necesita un navegador real (Chrome) que la rutina en la nube no tiene (solo Bash/WebSearch/WebFetch); un `WebFetch` normal no ejecuta JS y probablemente solo traería la carcasa vacía de la página. Queda como posible tarea manual periódica (sesión interactiva con navegador, resumen guardado en el repo) fuera de este generador, no como parte de la rutina programada.

## Próximos pasos (implementación)

1. Crear el content-type `soulmarket-social-post` (schema.json) siguiendo `.claude/skills/strapi-content-type.md`.
2. Añadirlo a `DRAFT_ONLY_CONTENT_TYPES` en el mismo despliegue.
3. Crear el token `content-bot-social` con los permisos descritos.
4. Escribir el prompt de la rutina (flujo + reglas de seguridad + chuleta de hooks/límites de plataforma).
5. Crear la rutina programada (cron 3x/semana) con el repo como fuente.
6. Ejecutar una primera vez supervisada y verificar por `curl` real antes de dejarla desatendida.
