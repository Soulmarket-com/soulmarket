# Soulmarket — soulmarket.es

Web profesional de agencia de dos personas: José Miguel Díaz (desarrollo/técnica/sistemas + marketing digital, de forma provisional hasta incorporar a alguien de marketing) y Sergio Guild (audiovisual). Marcela Talero salió del equipo (2026-12-01): no debe aparecer en la web ni en el contenido. Servicios, por prioridad: diseño/desarrollo web (estrella), alojamiento/mantenimiento/seguridad, IA y automatización, branding/diseño gráfico, video/fotografía y marketing digital. Portfolio + blog SEO + servicios con precios. Objetivo: captar clientes cuanto antes — priorizar velocidad, no over-engineer.

## Stack

- **Astro 7** (SSG) + **Tailwind CSS 4** (config vía `@theme` en `src/styles/global.css`, sin tailwind.config)
- Contenido de blog y portfolio: **Strapi CMS** (headless), no Content Collections/MDX — ver sección "Contenido (blog + portfolio)" más abajo
- i18n: ES por defecto en raíz (`/`), inglés en `/en/`. Strings en `src/i18n/ui.ts`, helpers y rutas en `src/i18n/utils.ts`
- Deploy: GitHub Actions → VPS OVH vía SSH/rsync
- Gestor de paquetes: **pnpm**

## Comandos

- Dev server: `astro dev --background` (gestionar con `astro dev stop|status|logs`) — ver AGENTS.md
- Build: `pnpm build` · Preview: `pnpm preview`

## Contenido (blog + portfolio)

- **Decisión (2026-07-15):** se pasó de Content Collections/MDX a **Strapi CMS** porque quien publica en el blog es la persona de marketing (no técnica) — necesita un panel de edición, no escribir Markdown y hacer commit/push.
- Backend: instancia de Strapi 5 en el VPS OVH, compartida con el blog de otro proyecto (nutroteca) pero con content-types propios de soulmarket. Detalle completo de la infraestructura en `ovhCloud/CLAUDE.md` (sección "Strapi compartido").
- API pública: `https://blog.soulmarket.es/api/soulmarket-articles` y `.../soulmarket-projects`. Panel admin: `https://blog.soulmarket.es/admin`.
- Content-types:
  - `soulmarket-article` (blog): title, slug, excerpt, content, coverImage, author, category, seoTitle, seoDescription
  - `soulmarket-project` (portfolio): title, slug, client, category, summary, description, coverImage, gallery, externalUrl, featured, order
  - Categorías (enum): `diseno-web`, `diseno-grafico`, `video-fotografia`, `marketing-digital` (+ `general` solo en articles)
  - Sin i18n todavía (solo ES) — `/en/blog` y `/en/portfolio` muestran hoy el mismo contenido en español bajo el chrome en inglés. Diseño ya aprobado para arreglarlo (Strapi i18n nativo, traducción manual de José Miguel, ocultar lo no traducido) en `docs/superpowers/specs/2026-08-11-strapi-i18n-blog-portfolio-design.md` — **pendiente de implementar**.
  - **Tarea pendiente relacionada:** esconder el selector de idioma ES/EN (`Header.astro`, `Footer.astro`) al menos en las páginas de blog/portfolio mientras el punto anterior siga sin implementarse, para no confundir a quien navegue en inglés — decidido pero todavía sin aplicar.
- Auth: token de solo lectura (`soulmarket-build`) para consumir la API en build time (GitHub Actions corre en runner de GitHub, no en el VPS, así que la API tiene que ser accesible por HTTPS — no vale con `127.0.0.1`). Guardado como secret del repo `STRAPI_API_TOKEN` (`gh secret set`) y en `.env` local (gitignored) para `pnpm dev`/`pnpm build` en local.
- Contenido de prueba ya cargado (12 proyectos + 1 artículo, en español, migrado desde el MDX antiguo) para poder probar la integración antes de escribir contenido real.
- **Integración Astro↔Strapi conectada (2026-07-15):**
  - `src/lib/strapi.ts` — cliente de lectura (`getBlogPosts`, `getBlogPostBySlug`, `getPortfolioItems`, `getPortfolioItemBySlug`). Adapta la respuesta de Strapi a una forma compatible con el antiguo `CollectionEntry` (`{ id, data, content }`) para no tener que tocar los componentes de UI. Mapea las categorías de Strapi (`diseno-web`, etc.) a los ids que ya usaba la UI (`web`, `design`, `photo-video`, `marketing`).
  - `src/pages/blog/`, `src/pages/portfolio/` (+ espejos `en/`) y `src/pages/index.astro` (+ `en/`) usan `getBlogPosts`/`getPortfolioItems` en vez de `getCollection`.
  - El campo `content`/`description` de Strapi es markdown en texto plano (no MDX compilado) — se renderiza a HTML en build time con `marked` (`<Fragment set:html={marked.parse(...)} />` en los `[slug].astro`).
  - Fallback de imagen: los proyectos de portfolio sin `coverImage` en Strapi usan `/portfolio/mock-01.svg` (los content-types no tienen campo `tags`, así que las chips de tags quedan vacías por ahora).
  - `STRAPI_URL` y `STRAPI_API_TOKEN` inyectados en el workflow (`deploy.yml`, step "Build site") desde secrets del repo.
  - `src/content/blog/`, `src/content/portfolio/` (MDX) y `src/content.config.ts` siguen en el repo sin usarse (nadie las importa) — se pueden borrar cuando se confirme que no hace falta consultarlas como referencia.
- **Deploy automático al publicar en Strapi (2026-07-15):**
  - Webhook en Strapi (tabla `strapi_webhooks`, id 1, "Deploy soulmarket.es") dispara en `entry.publish` / `entry.unpublish` → POST a `https://soulmarket.es/api/strapi-deploy-hook.php`.
  - `public/api/strapi-deploy-hook.php` (mismo patrón que `lead.php`: config fuera del webroot) valida un secreto compartido (header `X-Webhook-Secret`) y llama a la API de GitHub (`.../actions/workflows/deploy.yml/dispatches`) para relanzar el `workflow_dispatch` ya existente en `deploy.yml` — no hizo falta tocar el YAML.
  - Config privada: `/home/nutrousercp/web/soulmarket.es/private/strapi-deploy-hook.config.php` (fuera del repo) con `webhook_secret` y `github_token` (fine-grained PAT, permiso "Actions: Read and write" solo sobre este repo).
  - **Caveat:** el webhook de Strapi no filtra por content-type — si en el futuro se añaden content-types al blog de Nitro (nutroteca) en esta misma instancia compartida, publicar ahí también disparará un rebuild de soulmarket (inofensivo pero innecesario).
  - Probado de extremo a extremo el 2026-07-15: webhook → PHP → GitHub API → nuevo run `workflow_dispatch` → deploy con éxito.
  - **Debounce (2026-09-22):** publicar en lote desde el Content Manager de Strapi (varias entradas seleccionadas → "Publish") emite un evento `entry.publish` por entrada. El 2026-09-07, publicar un lote de borradores acumulados (generados por las rutinas automáticas de contenido) disparó 182 `workflow_dispatch` en ~2 minutos — inofensivo porque `deploy.yml` cancela runs en curso (`cancel-in-progress: true`), pero ruido innecesario. `strapi-deploy-hook.php` ahora usa un lock con TTL de 30s (fichero `deploy-hook.lock` en el directorio privado) antes de llamar a la API de GitHub: solo el primer evento de una ráfaga dispara el deploy, el resto responde `{"ok": true, "debounced": true}` sin tocar GitHub.
- **Generador automático de borradores (2026-07-15):**
  - Rutina programada (Claude cloud agent, `trig_01Qug2Fm9t3HNHbmjuJ7akYt` — gestionable en https://claude.ai/code/routines) corre `0 6,14 * * *` UTC (08:00 y 16:00 Europe/Madrid en verano) — de momento 2x/día para nutrir el blog, bajar la frecuencia ahí cuando haya suficiente contenido.
  - Cada ejecución: clona el repo (solo lectura, para leer `CLAUDE.md`/`SEO.md`/el artículo de referencia como guía de voz), consulta los artículos existentes en Strapi para no repetir tema, investiga con WebSearch si hace falta un dato real (nunca inventa cifras/casos/testimonios), escribe un artículo y lo sube a Strapi **sin publicar** (sin `publishedAt` → queda en borrador).
  - Token dedicado `content-bot` en Strapi (tipo `custom`, permisos `find`/`findOne`/`create` **solo** sobre `soulmarket-article` — no puede publicar, tocar portfolio, ni nada de admin). Token embebido en el prompt de la rutina, no en el repo.
  - Revisión humana obligatoria: José Miguel revisa/edita en `https://blog.soulmarket.es/admin` y publica cuando esté conforme — eso ya dispara el deploy automático de arriba.
  - **Tarea recurrente del equipo:** revisar los borradores nuevos en Content Manager y publicar solo los aprobados. Para bajar la cadencia (p. ej. a 1x/semana) una vez el blog tenga contenido suficiente, actualizar el `cron_expression` de la rutina — no requiere tocar código.
  - Entorno de la rutina configurado con **Network access: Custom** (allowlist) para poder llegar a `blog.soulmarket.es` — por defecto el entorno "Trusted" no incluye dominios propios, solo registries/GitHub. Se configura en claude.ai/code/routines → editar rutina → icono de entorno → engranaje.
  - **Incidente 2026-07-15 (fix incompleto) + 2026-07-16 (fix real):** en la primera ejecución real, el bot incluyó `publishedAt` en el POST de creación pese a la instrucción explícita de omitirlo — Strapi lo publicó igualmente. Primer fix: middleware del Document Service en `src/index.ts` (`register()`) que borra `data.publishedAt` en `create`/`update`. Se verificó ese fix llamando a `strapi.documents().create()` **directamente por consola** — parecía funcionar. Pero la ejecución programada del 2026-07-16 a las 06:08 UTC **volvió a publicar sin revisión**, pese al middleware ya desplegado.
    - **Causa real:** la API REST (el camino real que usa el bot, no la consola) manda un parámetro `status: "published"` **fuera** de `data`, independiente de `data.publishedAt` — Strapi usa ese `status` para decidir si publica, y el middleware original no lo tocaba. La verificación por consola nunca pasó por ese código y por eso no lo detectó.
    - **Fix definitivo:** el middleware ahora también fuerza `params.status` a `'draft'` cuando llega como `'published'`, además de seguir borrando `data.publishedAt`. Verificado esta vez con una petición `curl` real a `/api/soulmarket-articles` (el mismo camino que usa el bot) forzando ambos campos — queda en borrador.
    - **Lección de la lección:** verificar un fix de seguridad por el mismo camino interno que se quiere probar (consola, script) no es lo mismo que probarlo por el camino real de ataque (API REST pública). Cualquier verificación futura de este tipo debe hacerse con `curl` contra el endpoint público, no contra la consola de Strapi.
    - Artículo publicado por error despublicado y sitio redesplegado sin él, ambas veces, en minutos tras detectarlo.
- **Content-types de Nutroteca en el Strapi compartido (2026-07-27):** `nutroteca-article` (blog) y `alimento` (fichas nutricionales) — mismo Strapi que soulmarket, mismo servidor. Detalle de campos y componentes (`nutricion.macronutrientes`, `.perfil-glucidico`, `.perfil-lipidico`, `.aminoacidos`, `.vitaminas`, `.minerales`) en la skill `.claude/skills/strapi-content-type.md`, que documenta el procedimiento genérico para añadir cualquier content-type nuevo a esta instancia.
- **Generadores automáticos para Nutroteca (2026-07-27):**
  - **Blog** (`trig_01JXs7DLhWCgT6oYS77PRrnQ`): `0 7,19 * * *` UTC (09:00 y 21:00 Europe/Madrid en verano). Escribe un artículo nuevo en `nutroteca-article` por ejecución.
  - **Alimentos** (`trig_01F7Y7AFHL7qPCjDQmoPexFa`): `54 */6 * * *` UTC (cada 6 horas; el minuto lo fijó el propio sistema de rutinas al crearla, no `:00`). Genera una ficha nutricional nueva en `alimento` por ejecución.
  - Ambas gestionables en https://claude.ai/code/routines. Mismo patrón que el bot de soulmarket: consultan lo ya existente en Strapi (publicado + borrador) para no repetir tema/alimento, y suben el contenido **sin publicar**.
  - **Restricción de fuentes explícita en el prompt de ambas** (a diferencia del bot de soulmarket, que solo pedía no inventar cifras): solo organismos oficiales y fuentes con rigor científico (OMS, EFSA, Ministerio de Sanidad, BEDCA, USDA FoodData Central, papers con revisión por pares) — nunca redes sociales no contrastadas ni fuentes de credibilidad dudosa. El bot de alimentos deja en `null` cualquier dato numérico sin fuente fiable en vez de estimarlo.
  - Tokens dedicados `content-bot-nutroteca-article` y `content-bot-alimento` (tipo `custom`, cada uno con `find`/`findOne`/`create` **solo** sobre su propio content-type — verificado con curl real que un token no puede tocar el content-type del otro). Embebidos en el prompt de su rutina, no en el repo.
  - **Aplicada la lección del incidente del bot de soulmarket desde el primer despliegue:** `nutroteca-article` y `alimento` se añadieron a `DRAFT_ONLY_CONTENT_TYPES` en `src/index.ts` (servidor) *antes* de crear las rutinas, no después de un incidente. **2026-11-24:** `alimento` se retiró de la lista por decisión del equipo: la rutina de fichas de alimentos publica directamente (`POST ...?status=published`) y comprueba nombre y slug antes de crear para no duplicar.
  - Revisión humana obligatoria igual que el blog de soulmarket: revisar borradores en `https://blog.soulmarket.es/admin` y publicar solo los aprobados.
  - **Campo `fuentes` (richtext) añadido a `alimento` (2026-07-27):** lista en markdown, agrupada por bloque (composición nutricional / beneficios-contraindicaciones / datos etnobotánicos), de las fuentes oficiales usadas para esa ficha — visible en el Content Manager para que quien revise pueda verificar rápido.
  - **Incidente 2026-07-27 (entradas de prueba en producción):** en su primera ejecución de prueba, el bot de alimentos creó correctamente una ficha completa de "Lenteja" pero a continuación, en la misma sesión, generó 17 entradas basura más (`Lenteja Test`...`Test9`, `Lenteja FieldTest <campo>`) probando campos sueltos, y acabó creando una segunda ficha completa duplicada. Todo quedó en Draft (sin impacto público), pero ensució el Content Manager — limpiado a mano. Causa: el prompt no prohibía explícitamente crear entradas adicionales para "verificar" algo. Fix: el prompt ahora obliga a una única llamada de creación por ejecución — ante un error, corregir el mismo fichero JSON local y reintentar el mismo POST (leyendo el cuerpo de error real de Strapi), nunca crear una entrada nueva para probar.
  - **Desglose de azúcares en `nutricion.perfil-glucidico` (2026-07-28):** añadidos `fructosa`, `glucosa`, `sacarosa`, `lactosa`, `maltosa` (decimal) junto a los campos ya existentes (`indiceGlucemico`, `cargaGlucemica`, `azucares` total, `almidon`, `fibraSoluble`, `fibraInsoluble`), siguiendo el modelo de USDA FoodData Central (nutrient numbers 269/209/210/211/212/213/214). Aplicado editando el JSON del componente directamente en el servidor (no es repo git, ver runbook en `.claude/skills/strapi-content-type.md`) y rebuild+restart del Strapi compartido. `indiceGlucemico`/`cargaGlucemica` siguen sin equivalente en USDA (confirmado, no existen en su modelo de nutrientes) — se rellenan solo si aparece una fuente específica de índice glucémico.
  - **Ampliación de 5 components + 1 nuevo, alineados con USDA FoodData Central (2026-07-29), aplicada y desplegada:** tras un censo real de frecuencia de nutrientes (fork que descargó y parseó ~20 alimentos completos del JSON de Foundation Foods desde Drive, complementado con muestreo previo vía API), se añadió:
    - `minerales`: + `cobre` (312), `manganeso` (315) — presentes en el 100% de los alimentos.
    - `vitaminas`: + `vitaminaB5`/ácido pantoténico (410, 75%), `biotina` (416), `colina` (421).
    - `perfil-lipidico`: + `grasasTrans` (605, 40%).
    - `perfil-glucidico`: + `galactosa` (287, 80%) — mismo nivel que fructosa/glucosa/sacarosa/lactosa/maltosa, se nos había pasado en la primera ronda.
    - `aminoacidos`: ampliado de 9 (esenciales) a los 18 aminoácidos estándar que USDA reporta siempre juntos — + `alanina` (513), `arginina` (511), `acidoAspartico` (514), `cistina` (507), `acidoGlutamico` (515), `glicina` (516), `prolina` (517), `serina` (518), `tirosina` (509). Hidroxiprolina (solo en colágeno/gelatina, 1/20 alimentos) descartada por nicho.
    - Component nuevo `nutricion.carotenoides` (`betaCaroteno` 321, `alfaCaroteno` 322, `licopeno` 337, `criptoxantinaBeta` 334, `luteinaZeaxantina` 338) — hallazgo no previsto del censo: aparecen en 55-60% de los alimentos, al nivel de vitamina K o fibra, y no encajaban en ningún component existente. Registrado como campo `carotenoides` en `alimento/content-types/alimento/schema.json`.
    - Descartado deliberadamente (confirmado como detalle de laboratorio sin valor para un lector de blog): desglose de tocoferoles/tocotrienoles de vitamina E, y ácidos grasos individuales por cadena (SFA 4:0…24:0, etc.).
    - Mismo procedimiento que `perfil-glucidico` (edición directa en el servidor, no es repo git — ver `.claude/skills/strapi-content-type.md`) + rebuild/restart del Strapi compartido. Verificado por API (`?populate=*` sobre la ficha de Manzana) que los 15 campos nuevos existen como `null` y que `carotenoides` es aceptado como parámetro de populate.
    - Prompt de la rutina de alimentos (`trig_01F7Y7AFHL7qPCjDQmoPexFa`) actualizado en el mismo movimiento: plantilla JSON con los campos nuevos + sección que mapea cada uno a su nutrient number de USDA, y aviso explícito de NO añadir por libre más desgloses de laboratorio que los que están en la plantilla.
  - **Dataset completo de USDA subido a Google Drive (2026-07-29):** carpeta "food data central" (propietario `josemi.fotografo@gmail.com`) con los JSON oficiales completos — `FoodData_Central_foundation_food_json_2026-04-30.json` (~6.7 MB) y `FoodData_Central_sr_legacy_food_json_2018-04.json` (~210 MB, deliberadamente no se descarga entero en la rutina por tamaño) — para no depender de la API pública de USDA (bloqueada por Akamai en descargas masivas desde este entorno, y `DEMO_KEY` compartida globalmente y agotada casi al instante).
  - **Prompt de la rutina de alimentos actualizado (2026-07-29, `trig_01F7Y7AFHL7qPCjDQmoPexFa`):** el bloque `perfilGlucidico` quedaba casi siempre en `null` porque la plantilla JSON del prompt ni siquiera incluía los 5 campos nuevos del desglose de azúcares (se añadieron al esquema el día antes) y no había ninguna fuente estructurada fiable a mano para ese dato tan específico. Fix: el prompt ahora prioriza consultar los datasets de Drive (Foundation Foods completo; SR Legacy solo por búsqueda de texto acotada, nunca descarga completa) antes que WebSearch para *todos* los bloques de composición, con una sección dedicada que mapea explícitamente cada nutriente de USDA (`Total Sugars` 269, `Sucrose` 210, `Glucose` 211, `Fructose` 212, `Lactose` 213, `Maltose` 214, `Starch` 209) a su campo de Strapi, y la plantilla JSON ya incluye los 5 campos nuevos. La rutina tiene el conector de Google Drive ya adjunto (`mcp_connections`) desde su creación.
  - **Token `content-bot-alimento` ampliado con permiso `update` (2026-07-29)** — antes solo `find`/`findOne`/`create`. El prompt deja explícito que `update` es únicamente una red de seguridad para el flujo de recuperación de errores del propio POST de creación (comprobar con GET si una entrada quedó a medias tras un fallo, y corregirla con PUT en vez de crear un duplicado — enviando siempre el component completo, ya que Strapi lo reemplaza entero), nunca para tocar fichas de ejecuciones anteriores ni ya revisadas/publicadas por el equipo.
- **Content-type `protocolo-clinico` (2026-07-27):** protocolos de asistencia en consulta por patología (ej. hígado graso/NAFLD-MASLD) — **uso interno**, consumido desde el dashboard administrativo, sin permisos públicos (a diferencia de `alimento`/`nutroteca-article`). Diseñado tras una investigación previa (deep-research) sobre cómo estructuran protocolos clínicos reales: sigue el framework Nutrition Care Process/ADIME (Assessment→Diagnosis→Intervention→Monitoring) de la Academy of Nutrition and Dietetics, gradúa cada recomendación dietética con nivel de evidencia + fuerza (estilo GRADE/EASL-EASD-EASO), y captura estratificación por gravedad y objetivos cuantificados en vez de prosa vaga. Componentes en `src/components/protocolo/` (`estratificacion-severidad`, `objetivo-nutricional`, `recomendacion-dietetica`, `alimento-controlar`, `interaccion-farmaco` con tipo farmacocinético/farmacodinámico y severidad leve/moderada/grave, `parametro-monitorizacion`).
  - Campo `revisadoPor` queda siempre vacío hasta que un profesional del equipo valida el protocolo — el bot tiene prohibido rellenarlo.
  - Añadido a `DRAFT_ONLY_CONTENT_TYPES` desde el primer despliegue, igual que `nutroteca-article`/`alimento`.
  - Token `content-bot-protocolo-clinico` (custom, `find`/`findOne`/`create` solo sobre este content-type, verificado aislado del resto).
  - **Rutina** (`trig_01877WAUucoAP6weVrUo98eF`): `0 8 * * *` UTC (10:00 Europe/Madrid en verano), 1x/día — más lenta que las otras dos porque cada protocolo exige leer guías clínicas completas, no una tabla de datos. Empieza por "Hígado graso no alcohólico (NAFLD/MASLD)" y rota por una lista de patologías comunes de consulta (diabetes tipo 2, dislipemia, síndrome metabólico, obesidad, HTA, SII, hipotiroidismo, SOP, ERC inicial, anemia ferropénica, celiaquía, hiperuricemia, osteoporosis, ERGE, EII).
  - **Restricción de fuentes más estricta que en blog/alimentos**: solo guías de sociedades médicas reconocidas (EASL-EASD-EASO, AASLD, ESPEN, SEEN/SEEDO/redGDPS), revisiones/metaanálisis en PubMed/PMC, OMS, Ministerio de Sanidad. Además, a diferencia del bot de alimentos, si no puede leer el texto completo de una fuente con WebFetch (solo tiene snippets), debe **abortar sin crear nada** en vez de aproximar una cifra clínica — un fragmento de búsqueda nunca es suficiente para un dato accionable en consulta.
  - Requiere dominios adicionales en la whitelist de red de la rutina: `easl.eu`, `aasld.org`, `journal-of-hepatology.eu`, `academic.oup.com`, `espen.org` (además de `pubmed.ncbi.nlm.nih.gov`, `ncbi.nlm.nih.gov`, `who.int`, `sanidad.gob.es` ya usados por las otras rutinas).
- **Content-type `soulmarket-social-post` (2026-07-30):** borradores de contenido para Facebook/Instagram de Soulmarket — **uso interno**, sin permisos públicos, mismo patrón que `protocolo-clinico`. Diseño completo en `docs/superpowers/specs/2026-07-30-social-content-generator-design.md` y plan de implementación en `docs/superpowers/plans/2026-07-30-social-content-generator.md`.
  - Campos: `titulo`, `red` (`facebook`/`instagram`/`ambas`), `pilar` (`servicios`/`entre-bambalinas`/`educativo`/`repurposing-blog`), `copy`, `hashtags`, `briefImagen` (para Sergio/José Miguel, Canva o foto real), `promptImagenIA` (prompt ya redactado para IA generativa, coherente con la paleta de marca), `fechaPropuesta`, `fuenteReferencia` (solo si el pilar es repurposing-blog), `publicadoEnMeta` (boolean, lo marca el equipo a mano).
  - Añadido a `DRAFT_ONLY_CONTENT_TYPES` desde el primer despliegue, igual que el resto.
  - Token `content-bot-social` (custom): `find`/`findOne`/`create` sobre `soulmarket-social-post` + `find`/`findOne` de solo lectura sobre `soulmarket-article` (para la fuente del pilar repurposing) — verificado aislado del resto con curl real.
  - Rutina (`trig_01XngPMopvsZiGEZUKcso2rb`): `30 7 * * 1,3,5` UTC (09:30 Europe/Madrid en verano, lunes/miércoles/viernes). Rota entre los 4 pilares evitando repetir el de la ejecución anterior; para repurposing-blog consulta los artículos ya publicados de `soulmarket-article` y evita reutilizar los mismos. Voz de marca leída directamente de `BRAND.md`/`brand-guide.md` (el repo va clonado como fuente de la rutina, sin duplicar contenido en el prompt).
  - **Analizada y descartada la skill `.claude/skills/competitive-ads-extractor`** para esta rutina: necesita navegar el Ad Library de Meta (SPA pesada en JS), y la rutina en la nube solo tiene Bash/WebSearch/WebFetch, sin navegador. Queda como posible tarea manual periódica aparte.
  - Primera ejecución supervisada (2026-07-30) verificada por API real: entrada única en borrador, pilar `repurposing-blog` reutilizando el artículo `cuanto-cuesta-una-pagina-web`, todos los campos rellenos y coherentes con la marca.
  - **2026-12-02: rutina parada y sustituida (en diseño).** Los borradores se acumulaban sin imagen ni publicación. Nuevo diseño aprobado y **en pausa**: servicio propio en el VPS que genera post + imagen de marca, aprobación desde el móvil en Discord (`#instagram`) y publicación por la API de Instagram — `docs/superpowers/specs/2026-12-02-instagram-autopublish-design.md`.

## Redes sociales y perfiles (2026-12-02)

Enlazados desde el pie y en `sameAs` vía `socialLinks` (`src/i18n/utils.ts`).

- **Instagram** `@soulmarket.es`: profesional, vinculada a la página de Facebook; nombre «Soulmarket · Diseño web», categoría «Diseñador web», bio y enlace a la web, botón de WhatsApp. Sin publicaciones todavía. Se edita desde la web o desde Meta Business Suite (la app móvil no está instalada).
- **Facebook** `facebook.com/soulmarket.es` (página «SoulMarket»; la marca se escribe «Soulmarket», pendiente de unificar). Horario L–J 9–17, V 9–14.
- **LinkedIn** `linkedin.com/company/soulmarket-es` (id 147054412): logo, portada, descripción, especialidades y ubicación «Gijón, Asturias» sin dirección postal.
- **Perfil de empresa de Google** (cuenta `soulmarketgijon@gmail.com`): negocio de área de servicio con la **dirección oculta** (8 municipios de Asturias), categorías, descripción, horario y servicios con precio ya puestos. Verificación por vídeo enviada el 2026-12-02 (Google tarda hasta 5 días).
- **Nunca publicar una dirección postal**: la única es el domicilio de José Miguel. Solo «Gijón, Asturias» hasta tener oficina (pedido espacio a Gijón Impulsa).

**Pendiente:**
- Google: subir logo y portada (`google-logo-soulmarket.jpg` / `google-portada-soulmarket.jpg`, la misma `public/og/soulmarket.jpg`); tras verificarse, pedir reseñas, subir fotos reales y añadir la URL del perfil a `socialLinks`.
- LinkedIn: José Miguel y Sergio, añadir Soulmarket como experiencia en sus perfiles.
- Facebook: revisar/borrar el post de julio etiquetado «Contenido generado con IA».
- Instagram: publicados el 2026-12-02 «Hola. Somos Soulmarket» y «Tu web, cuidada cada día (19 €/mes)». El post del **caso Tolén espera el permiso de Tolén** (imagen y texto en `~/Downloads/instagram-soulmarket/`). Fijar los tres en el perfil (solo se puede desde la app de Instagram). Publicado también el carrusel «¿Cuánto cuesta una web en 2026?». Programados en Instagram (13:00): 07 «Tu web la leen las IAs» (vie 4 dic), 05 «3 señales de mantenimiento» (mar 8 dic), 09 «Diseño web desde 800 €» (jue 10 dic), 06 «Un logo no es una marca» (lun 14 dic), 08 «WhatsApp Business» (jue 17 dic). Imágenes y textos en `~/Downloads/instagram-soulmarket/`. Los programados se ven y editan en https://www.instagram.com/scheduled_content/ (Meta Business Suite no los muestra).

## Medición y campañas (2026-12-04)

- **Regla:** nada de terceros sin consentimiento. Banner propio (`CookieBanner.astro`, `src/lib/consent.ts`); las etiquetas solo se cargan en `soulmarket.es` y tras aceptar (`src/lib/tracking.ts`). El lead del formulario dispara `generate_lead` (GA4), `Lead` (Meta) y la conversión de Ads. Comprobación: `node scripts/consent-check.mjs` con el dev server activo.
- **GA4** `G-Y2K3356CGQ`: cuenta «Soulmarket» de `soulmarketgijon@gmail.com`, retención 14 meses.
- **Meta**: píxel/conjunto de datos «soulmarket.es» `1117977971055465` y dominio `soulmarket.es` (verificación por metaetiqueta en `Base.astro`) en el porfolio empresarial soulmarket.es (1877571283616551). Sin API de conversiones.
- **Google Ads** `817-363-4976` (`soulmarketgijon@gmail.com`): alta a medias, falta el método de pago (pendiente de la cuenta bancaria de empresa). Después: conversión «Lead formulario» → rellenar `ADS_ID`/`ADS_LEAD_LABEL` en `tracking.ts` y vincular Ads con GA4.
- **Meta**: falta cuenta publicitaria + método de pago (mismo motivo).
- Responsable del tratamiento en privacidad: José Miguel como autónomo (cambiar si se crea sociedad).
- Plan: `docs/superpowers/plans/2026-12-04-medicion-campanas.md`.

## Estructura

- `src/components/sections/` — secciones de página (Hero, Story, Services, …); reciben `lang` como prop
- `src/components/ui/` — piezas reutilizables (AnimatedButton, TypeWriter)
- `src/pages/` — ES en raíz, EN espejado en `src/pages/en/`
- `src/pages/styleguide.astro` — página interna de referencia visual
- `public/api/lead.php` — formulario de contacto → Odoo CRM con el usuario `integracion@soulmarket.es` (API key persistente, config en `private/odoo.config.php` del servidor) + email de aviso con el lead completo, también si Odoo falla (`[SIN CRM]`). Detalle y cómo regenerar la clave en `ovhCloud/CLAUDE.md` (sección Odoo)
- `src/pages/mantenimiento-web-gijon.astro` — landing de captación (anuncios/búsquedas) de los planes de alojamiento y mantenimiento: solo ES, sin menú (`<Base landing>`), formulario embebido (`<ContactSection embedded>`), ilustración `ui/HostingHeroArt.astro`. Precios y textos fuente en `docs/Nuevas ideas/planes_de_alojamiento_y_mantenimiento_web.md` (no versionado: contiene notas internas y el repo es público)

## Convenciones de diseño

- Tokens en `src/styles/global.css` bajo `@theme`: paleta Resonance (`--color-primary-1..4`, gradiente `--gradient-primary`) conviviendo con tokens de marca originales (`accent`, `ink`, `paper`, …)
- Animaciones de entrada: clases `reveal` + `fadeInUp`/`fadeInRight` con `--reveal-delay`
- Toda cadena visible pasa por `t('clave')` de `useTranslations(lang)` — nunca texto hardcodeado, y siempre añadir la clave en ES y EN en `ui.ts`
- Enlaces internos vía `routes[lang]`, nunca rutas a mano
- Contraste AA: el coral vivo (`--color-accent`) solo para gráficos y tipografía grande; el texto pequeño acentuado usa `--color-accent-dark` (la utilidad `.text-accent` ya está oscurecida en global.css) y los botones coral llevan texto en tinta, nunca blanco

## SEO

- Todo cambio de SEO técnico (meta, hreflang, schema, robots, rendimiento) se documenta en `SEO.md` con fecha — es el registro vivo del proyecto
- Verificación móvil: `node scripts/mobile-check.mjs` con el dev server activo

## Skills del proyecto (`.claude/skills/`)

- `frontend-design` / `ui-ux-pro-max` — para construir o elevar UI
- `web-design-guidelines` — auditoría de accesibilidad y UX
- `seo-optimizer` — meta tags, schema, Core Web Vitals, keywords
- `brand-guide` — tono de voz, paleta, tipografía y reglas de marca para cualquier creatividad (copy, posts, anuncios). Manual completo en `BRAND.md`
- `strapi-content-type` — runbook para crear/modificar content-types y componentes en el Strapi compartido (soulmarket + nutroteca). Detalle de infraestructura en `ovhCloud/CLAUDE.md`

## Proyecto de marketing (`~/Proyectos/soulmarket-marketing`)

Repo aparte con el asistente de marketing de la agencia (sus reglas en su `CLAUDE.md`, método paso a paso en `GUIA.md`). Soulmarket es su cliente nº 1. **Antes de crear contenido o tomar decisiones de marketing para la web, consultarlo** junto con `brand-guide`/`BRAND.md` de este repo.

- **Ficha y plan de Soulmarket:** `clientes/soulmarket/` — `perfil.md` (negocio, oferta, audiencia, canales, objetivos; su sección *Aprendizajes* manda), `hitos.md`, y en `entregas/` el plan de marketing y piezas ya hechas: `fundamentos`, `cliente-ideal`, `packs`, `plan-30-dias`, `palabras-clave`, landings, artículos de blog, borradores de redes por semana, imágenes e impresos. Formato `YYYY-MM-DD-<tipo>.md`.
- `clientes/soulmarket/BRAND.md` es un enlace simbólico a `BRAND.md` de este repo: la fuente de verdad sigue aquí, no editarlo allí.
- **Skills especializadas** (`.claude/skills/`, leer su `SKILL.md` + `references/` cuando toque): `estrategia` (plan, cliente ideal, posicionamiento, packs/precios, calendario), `contenido-redes` (posts, carruseles, Reels, bios, ficha de Google, LinkedIn), `copywriting-blog` (artículos SEO/GEO, textos de la web, landings, revisión de copy), `anuncios` (Meta/Google Ads), `email`, `analitica-growth` (GA4, KPIs, experimentos), `seo-tecnico` (auditoría técnica y local, navegación agéntica), `informe-cliente`, `alta-cliente`.
- Mismas reglas que aquí: no inventar cifras/casos/testimonios (`[DATO PENDIENTE: …]`), todo es borrador que revisa y publica una persona.
