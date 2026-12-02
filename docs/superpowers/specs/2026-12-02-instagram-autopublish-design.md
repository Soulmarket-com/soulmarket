# Publicaciones de Instagram autónomas con aprobación en Discord — diseño

Fecha: 2026-12-02
Estado: **aprobado (2026-12-02), en pausa** — se retoma después de mejorar la identidad en Facebook/Instagram/LinkedIn. Primer paso al retomar: alta en Meta + plan de implementación (superpowers:writing-plans)
Sustituye a: `2026-07-30-social-content-generator-design.md` (borradores de texto en Strapi)

## Intención

Que Soulmarket publique en Instagram de forma constante sin que nadie tenga que diseñar, redactar ni publicar a mano. La única tarea humana es **revisar desde el móvil cada post ya terminado** (imagen + texto) en cuanto se genera, y **aprobarlo, retocar el texto o descartarlo**.

### Por qué

La rutina de julio genera solo texto + un brief/prompt de imagen en Strapi. Los borradores se acumulan: nadie hace las imágenes ni publica, y la rutina está parada. Marcela (que iba a revisar) ya no está; revisa José Miguel. Strapi no sirve para revisar un post de Instagram (no se ve como quedará, y aprobar no publica nada).

### Éxito

- Llega a Discord un post terminado ~3 veces por semana; aprobarlo lleva segundos desde el móvil y aparece en Instagram sin más pasos.
- Las imágenes son inequívocamente de la marca Soulmarket (paleta, tipografía, tono de `BRAND.md`).

### Anti-objetivos (fracaso aunque funcione)

- Que algo se publique en Instagram sin la aprobación explícita de José Miguel.
- Imágenes genéricas "de IA" que no parezcan de la marca, o texto inventado (cifras, casos, testimonios).
- Que mantenerlo cueste más tiempo que publicar a mano.

## Alcance

**Dentro:** generación (texto + imagen), revisión en Discord (Publicar / Editar texto / Descartar), publicación en el feed de Instagram de `soulmarket.es` (imagen única).

**Fuera (por ahora):** carruseles, reels, historias, Facebook, programar a una hora concreta (se publica al aprobar), fondos/fotos generados por IA (fase 2), métricas.

## Contexto existente que se reutiliza

- Cuenta de Instagram `soulmarket.es`: **profesional, vinculada a la página de Facebook "SoulMarket"** (verificado 2026-12-02) → se usa el camino *Facebook Login* de la API (permisos `instagram_basic`, `instagram_content_publish`, `pages_read_engagement`, `pages_show_list`).
- Discord: el servidor del equipo ya recibe los avisos de leads (`#lead`).
- VPS OVH (`ssh ovh`, usuario `nutrouser`, Docker sin sudo, HestiaCP con nginx como proxy — ver `ovhCloud/CLAUDE.md` y `ovhCloud/docs/nuevo-dominio-hestiacp.md`).
- Voz y marca: `BRAND.md` y `.claude/skills/brand-guide.md`. Pilares y reglas de contenido de la rutina anterior (`servicios`, `entre-bambalinas`, `educativo`, `repurposing-blog`; nunca inventar cifras/casos/testimonios; rotar pilar y no repetir tema).
- Artículos publicados del blog en Strapi (`/api/soulmarket-articles`, token de lectura `soulmarket-build`) como fuente del pilar `repurposing-blog`.

## Enfoques considerados

| Enfoque | Coste | Pros | Contras |
|---|---|---|---|
| **A. Servicio propio + aprobación en Discord** (elegido) | ~1–5 €/mes (API de IA) | Revisión en el móvil al generarse, editar texto en una ventana, sin suscripción, plantillas 100% de marca | App de Meta + ~3–4 días de desarrollo |
| B. Metricool (API + aprobación) | ~43–53 €/mes (plan Advanced) | Sin código de publicación | Aprobación móvil no confirmada; las imágenes hay que generarlas igual |
| C. Plantillas de Canva (Autofill API) + A o B | Canva Pro/Teams (Enterprise según algunas fuentes) | Sergio diseña plantillas sin código | Otro proveedor/OAuth, API asíncrona, requisitos de plan dudosos |

José Miguel eligió **A** (2026-12-02).

## Diseño

### Fuentes de contenido por pilar (decidido 2026-12-02)

Nada se inventa: cada pilar tiene una fuente real.

| Pilar | Fuente |
|---|---|
| `servicios` | Servicios y precios de la web (`src/i18n/ui.ts` / página `/servicios` y landing de mantenimiento), copiados como datos al repo del servicio y actualizados cuando cambien |
| `educativo` | Conocimiento general de web, SEO, marca e IA; **sin cifras ni estadísticas** |
| `repurposing-blog` | Artículos publicados en Strapi (`soulmarket-article`), sin reutilizar uno ya usado |
| `entre-bambalinas` | **Lo que cuente el equipo**: una vez por semana el bot pregunta en `#instagram` (botón *Contar proyecto* → modal de texto, puede responder cualquier miembro del equipo) en qué proyecto se está trabajando. La respuesta se guarda y alimenta el siguiente post de este pilar. Si nadie responde esa semana, el pilar se salta |

### Componentes

Un único servicio **Node.js en Docker** en el VPS OVH (`social-bot`), con:

1. **Generador** (cron interno, lun/mié/vie ~09:00 Europe/Madrid):
   1. **Si hay un post pendiente de revisar, no genera nada** (evita la acumulación que mató la rutina de julio).
   2. Elige pilar (rotación, sin repetir el anterior; `entre-bambalinas` solo si hay respuesta del equipo sin usar) y tema (sin repetir los de las últimas ~8 semanas, según el historial guardado).
   3. Redacta con la **API de Claude** (modelo Sonnet actual): `copy` (≤ 2.200 caracteres, hook en la primera línea), `hashtags` (5–10), y los **textos de la plantilla** (titular corto, subtítulo/cuerpo según plantilla). Prompt de sistema construido a partir de `BRAND.md` + reglas de contenido (copiados en el repo del servicio, no clonados en cada ejecución).
   4. Elige plantilla y la renderiza a **JPEG 1080×1350** (4:5; la API de Instagram solo acepta JPEG por `image_url`) con Chromium headless (Puppeteer) desde HTML/CSS propios.
   5. Guarda el post (estado `pendiente`) y lo envía a Discord.
2. **Plantillas de marca** (HTML/CSS con tokens de `src/styles/global.css` y las fuentes autoalojadas de la web). Fase 1: **2 plantillas** — *frase/titular destacado* y *consejo con lista corta*. Fase 2: servicio con precio, foto con texto.
3. **Bot de Discord** por **Interactions Endpoint** (HTTP, sin conexión permanente al gateway), canal nuevo `#instagram`:
   - Mensaje con la imagen, el copy y los hashtags, y botones **Publicar**, **Editar texto**, **Descartar**.
   - *Descartar* marca el post como descartado y **genera otro al momento** (otro tema/imagen), para no perder el hueco.
   - Pregunta semanal (p. ej. lunes) con botón *Contar proyecto* para el pilar `entre-bambalinas` (ver arriba).
   - *Editar texto* abre un **modal** con el copy (campo largo) y los hashtags; al guardar, se actualiza el mensaje y sigue pendiente. (Editar el texto **de la imagen** no está en la fase 1: si no gusta, se descarta.)
   - Verificación de firma Ed25519 de Discord en cada petición.
   - *Publicar / Editar / Descartar* solo los acepta el usuario de Discord de José Miguel (ID en config); *Contar proyecto* lo acepta cualquier miembro del canal.
4. **Publicador de Instagram**: al pulsar *Publicar*, crea el contenedor (`POST /{ig-user-id}/media` con `image_url` pública + `caption`), espera a `FINISHED` y publica (`/media_publish`). Actualiza el mensaje de Discord con el enlace al post o con el error.
5. **Almacenamiento**: SQLite en un volumen Docker (posts: id, pilar, tema, textos, ruta JPEG, estado `pendiente|publicado|descartado|error`, fechas, id de Instagram). Los JPEG en el mismo volumen, servidos por el propio servicio en `/media/<id>.jpg` (Instagram necesita una URL pública en el momento de publicar).

### Dominio y despliegue

- Subdominio `social.soulmarket.es` en HestiaCP con SSL, proxy nginx → `127.0.0.1:<puerto>` (requiere `sudo` → lo ejecuta José Miguel, runbook en `ovhCloud/docs/nuevo-dominio-hestiacp.md`). Expone solo `/discord/interactions` y `/media/*`.
- Código en repo propio `Soulmarket-com/social-bot` (privado), imagen construida en el VPS con `docker compose build` (mismo patrón que Strapi). Despliegue automático: fuera de la fase 1.
- Secretos en `.env` del VPS, nunca en el repo: `ANTHROPIC_API_KEY`, `DISCORD_APP_ID`, `DISCORD_PUBLIC_KEY`, `DISCORD_BOT_TOKEN`, `DISCORD_CHANNEL_ID`, `DISCORD_REVIEWER_ID`, `IG_USER_ID`, `META_PAGE_TOKEN`, `STRAPI_API_TOKEN`.

### Alta en Meta (tarea de José Miguel, guiada)

App de Meta tipo *Business* propiedad de José Miguel, con el producto *Instagram* (Facebook Login). Se usa en **modo desarrollo** con José Miguel como administrador: para publicar en una cuenta propia no hace falta revisión de la app. Se obtiene un **token de página de larga duración** (no caduca mientras no cambie la contraseña ni se revoquen permisos). Riesgo: Meta puede pedir verificación del negocio/cuenta y retrasar el inicio — por eso es lo primero del plan, en paralelo.

## Reglas de seguridad

- **Nunca se publica sin pulsar *Publicar*.** No hay publicación automática ni por tiempo.
- Idempotencia: un post solo se publica una vez (estado en SQLite + botón desactivado tras pulsarlo; un segundo clic responde "ya publicado").
- Si falla la generación o la publicación, aviso en el mismo canal de Discord con el error; nunca reintentos que puedan duplicar publicaciones.
- Contenido: las mismas reglas que el bot del blog — nada de cifras, casos ni testimonios inventados.
- Las imágenes se marcan como generadas con IA **solo si** contienen imagen generada por IA (fase 2); las plantillas tipográficas no lo necesitan.

## Coste estimado

- Claude API: ~1–3 céntimos por post → < 1 €/mes a 3 posts/semana.
- Meta, Discord, VPS, subdominio: 0 € (ya existentes).
- Fase 2 con fondos IA: ~0,04 €/imagen.

## Verificación

1. Generación manual (comando en el contenedor) → llega a `#instagram` con imagen y botones.
2. Editar texto desde el móvil → el mensaje se actualiza.
3. Publicar → aparece en Instagram con el copy correcto; un segundo clic no duplica. **No hay cuenta de pruebas: la prueba de publicación es el primer post real que José Miguel apruebe** (decidido 2026-12-02); no se publica nada de prueba para borrarlo luego.
4. Descartar → no publica, el mensaje lo refleja y llega un post nuevo.
4b. Con un post pendiente, el cron no genera otro.
4c. Responder a *Contar proyecto* → el siguiente post `entre-bambalinas` usa ese proyecto.
5. Petición a `/discord/interactions` sin firma válida → 401.
6. Una semana con el cron activo antes de darlo por bueno.

## Qué queda al criterio de quien lo construya

Estructura interna del servicio, framework HTTP, librerías (Puppeteer, cliente de Discord, cliente SQLite), diseño visual exacto de las 2 plantillas dentro de la marca (validar con José Miguel con capturas antes de cerrar), redacción del prompt.

## Al terminar

- Retirar la rutina antigua de borradores sociales (`trig_01XngPMopvsZiGEZUKcso2rb`) y su token `content-bot-social`; decidir qué hacer con el content-type `soulmarket-social-post` (vacío de uso).
- Documentar en `CLAUDE.md` (soulmarket) y `ovhCloud/CLAUDE.md`.
