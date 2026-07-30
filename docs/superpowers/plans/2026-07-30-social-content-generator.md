# Generador de borradores de contenido FB/IG — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Crear un content-type interno `soulmarket-social-post` en el Strapi compartido y una rutina programada (3x/semana) que genere borradores de contenido para Facebook/Instagram de Soulmarket, siguiendo exactamente el patrón ya probado de `alimento`/`nutroteca-article`/`protocolo-clinico`.

**Architecture:** Content-type sin permisos públicos en el Strapi compartido (`/opt/strapi-blog/app`, no es repo git, se edita in situ vía SSH). Middleware `DRAFT_ONLY_CONTENT_TYPES` ya existente en `src/index.ts` fuerza borrador en `create`/`update`. Una rutina cloud (`claude.ai/code/routines`) clona el repo `soulmarket` (para leer `BRAND.md`), consulta el content-type vía REST para evitar repetir tema, y crea una única entrada por ejecución.

**Tech Stack:** Strapi 5.35.0 (TypeScript), Docker Compose, PostgreSQL, Claude Code cloud routines (RemoteTrigger), curl/bash para las llamadas REST del bot.

## Global Constraints

- El código de Strapi vive en `/opt/strapi-blog/app` en el servidor OVH (alias SSH `ovh`) — **no es un repo git**, se edita localmente y se sube por rsync+sudo (ver `.claude/skills/strapi-content-type.md`).
- Cualquier rebuild/restart del contenedor `strapi-blog-strapi-1` afecta **a la vez** a soulmarket.es (blog+portfolio) y a nutroteca.com/blog — avisar antes de ese paso.
- `soulmarket-social-post` debe entrar en `DRAFT_ONLY_CONTENT_TYPES` en el **mismo despliegue** en que se crea, nunca después.
- El token del bot (`content-bot-social`) debe tener **solo** `find`/`findOne`/`create` sobre `soulmarket-social-post`, más `find`/`findOne` de solo lectura sobre `soulmarket-article` — verificar con curl real que no puede tocar ningún otro content-type.
- Nunca usar `docker-compose.prod.yml` para el rebuild (imagen desactualizada en `ghcr.io/jasedm/blognu:latest`) — siempre `docker-compose.yml` (build local).
- La rutina nunca debe hacer más de una llamada POST de creación por ejecución (lección de incidentes previos, ver `CLAUDE.md`).
- `git commit` en este repo: añadir solo los ficheros relevantes de cada tarea (`git commit <path> -m ...`), nunca `git add -A` — hay cambios de otras tareas ya en stage que no deben mezclarse.

---

### Task 1: Crear y validar los ficheros locales del content-type

**Files:**
- Create: `/private/tmp/claude-501/-Users-josemi-Proyectos-soulmarket/17e92d51-c653-47c1-9f94-7fd4ceace4b5/scratchpad/social-post-deploy/src/api/soulmarket-social-post/content-types/soulmarket-social-post/schema.json`
- Create: `/private/tmp/claude-501/-Users-josemi-Proyectos-soulmarket/17e92d51-c653-47c1-9f94-7fd4ceace4b5/scratchpad/social-post-deploy/src/api/soulmarket-social-post/controllers/soulmarket-social-post.ts`
- Create: `/private/tmp/claude-501/-Users-josemi-Proyectos-soulmarket/17e92d51-c653-47c1-9f94-7fd4ceace4b5/scratchpad/social-post-deploy/src/api/soulmarket-social-post/routes/soulmarket-social-post.ts`
- Create: `/private/tmp/claude-501/-Users-josemi-Proyectos-soulmarket/17e92d51-c653-47c1-9f94-7fd4ceace4b5/scratchpad/social-post-deploy/src/api/soulmarket-social-post/services/soulmarket-social-post.ts`
- Create: `/private/tmp/claude-501/-Users-josemi-Proyectos-soulmarket/17e92d51-c653-47c1-9f94-7fd4ceace4b5/scratchpad/social-post-deploy/src/index.ts` (copia local editada del `index.ts` real del servidor)

**Interfaces:**
- Produces: content-type UID `api::soulmarket-social-post.soulmarket-social-post`, con atributos `titulo` (string), `red` (enum: `facebook`|`instagram`|`ambas`), `pilar` (enum: `servicios`|`entre-bambalinas`|`educativo`|`repurposing-blog`), `copy` (text), `hashtags` (text), `briefImagen` (text), `promptImagenIA` (text), `fechaPropuesta` (date), `fuenteReferencia` (string), `publicadoEnMeta` (boolean, default `false`). Estos nombres de campo los consume el prompt de la rutina en la Task 5 — deben coincidir exactamente.

- [ ] **Step 1: Crear el directorio de trabajo local**

```bash
mkdir -p /private/tmp/claude-501/-Users-josemi-Proyectos-soulmarket/17e92d51-c653-47c1-9f94-7fd4ceace4b5/scratchpad/social-post-deploy/src/api/soulmarket-social-post/content-types/soulmarket-social-post
mkdir -p /private/tmp/claude-501/-Users-josemi-Proyectos-soulmarket/17e92d51-c653-47c1-9f94-7fd4ceace4b5/scratchpad/social-post-deploy/src/api/soulmarket-social-post/controllers
mkdir -p /private/tmp/claude-501/-Users-josemi-Proyectos-soulmarket/17e92d51-c653-47c1-9f94-7fd4ceace4b5/scratchpad/social-post-deploy/src/api/soulmarket-social-post/routes
mkdir -p /private/tmp/claude-501/-Users-josemi-Proyectos-soulmarket/17e92d51-c653-47c1-9f94-7fd4ceace4b5/scratchpad/social-post-deploy/src/api/soulmarket-social-post/services
```

- [ ] **Step 2: Escribir `schema.json`**

```json
{
  "kind": "collectionType",
  "collectionName": "soulmarket_social_posts",
  "info": {
    "singularName": "soulmarket-social-post",
    "pluralName": "soulmarket-social-posts",
    "displayName": "Social Post (Soulmarket)",
    "description": "Borradores de contenido para Facebook/Instagram de Soulmarket, generados para revisión humana"
  },
  "options": {
    "draftAndPublish": true
  },
  "pluginOptions": {},
  "attributes": {
    "titulo": {
      "type": "string",
      "required": true
    },
    "red": {
      "type": "enumeration",
      "enum": ["facebook", "instagram", "ambas"],
      "default": "ambas"
    },
    "pilar": {
      "type": "enumeration",
      "enum": ["servicios", "entre-bambalinas", "educativo", "repurposing-blog"],
      "required": true
    },
    "copy": {
      "type": "text",
      "required": true
    },
    "hashtags": {
      "type": "text"
    },
    "briefImagen": {
      "type": "text"
    },
    "promptImagenIA": {
      "type": "text"
    },
    "fechaPropuesta": {
      "type": "date"
    },
    "fuenteReferencia": {
      "type": "string"
    },
    "publicadoEnMeta": {
      "type": "boolean",
      "default": false
    }
  }
}
```

Guárdalo en `.../content-types/soulmarket-social-post/schema.json`.

- [ ] **Step 3: Escribir controller/routes/services (patrón factory, igual que `alimento`)**

`controllers/soulmarket-social-post.ts`:
```ts
import { factories } from '@strapi/strapi';

export default factories.createCoreController('api::soulmarket-social-post.soulmarket-social-post');
```

`routes/soulmarket-social-post.ts`:
```ts
import { factories } from '@strapi/strapi';

export default factories.createCoreRouter('api::soulmarket-social-post.soulmarket-social-post');
```

`services/soulmarket-social-post.ts`:
```ts
import { factories } from '@strapi/strapi';

export default factories.createCoreService('api::soulmarket-social-post.soulmarket-social-post');
```

- [ ] **Step 4: Traer el `index.ts` real del servidor y añadir el nuevo content-type a `DRAFT_ONLY_CONTENT_TYPES`**

```bash
ssh ovh "cat /opt/strapi-blog/app/src/index.ts" > /private/tmp/claude-501/-Users-josemi-Proyectos-soulmarket/17e92d51-c653-47c1-9f94-7fd4ceace4b5/scratchpad/social-post-deploy/src/index.ts
```

Edita ese fichero local: dentro de `DRAFT_ONLY_CONTENT_TYPES` (el `Set` que ya contiene `'api::soulmarket-article.soulmarket-article'`, `'api::soulmarket-project.soulmarket-project'`, `'api::nutroteca-article.nutroteca-article'`, `'api::alimento.alimento'`, `'api::protocolo-clinico.protocolo-clinico'`), añade una línea nueva:

```ts
  'api::soulmarket-social-post.soulmarket-social-post',
```

(justo después de `'api::protocolo-clinico.protocolo-clinico',`, antes del `]);` de cierre). El resto del fichero (el middleware `register()`) no cambia.

- [ ] **Step 5: Validar todos los JSON/TS antes de subir nada**

```bash
python3 -m json.tool /private/tmp/claude-501/-Users-josemi-Proyectos-soulmarket/17e92d51-c653-47c1-9f94-7fd4ceace4b5/scratchpad/social-post-deploy/src/api/soulmarket-social-post/content-types/soulmarket-social-post/schema.json > /dev/null && echo JSON_OK
grep -c "soulmarket-social-post" /private/tmp/claude-501/-Users-josemi-Proyectos-soulmarket/17e92d51-c653-47c1-9f94-7fd4ceace4b5/scratchpad/social-post-deploy/src/index.ts
```

Expected: `JSON_OK` y el grep devuelve al menos `1` (la línea añadida al Set). Si el grep da `0`, el Step 4 no se aplicó — repítelo antes de continuar.

---

### Task 2: Desplegar los ficheros en el servidor y verificar ownership

**Files:**
- Remote: `/opt/strapi-blog/app/src/api/soulmarket-social-post/` (nuevo)
- Remote: `/opt/strapi-blog/app/src/index.ts` (modificado)

**Interfaces:**
- Consumes: los ficheros locales validados en Task 1.
- Produces: los mismos ficheros, en su sitio real en el servidor, con ownership `root:root` — Task 3 (rebuild) depende de que esto esté correcto.

- [ ] **Step 1: Subir a un directorio temporal en el home de `nutrouser`**

```bash
ssh ovh "mkdir -p ~/social-post-deploy"
rsync -avz /private/tmp/claude-501/-Users-josemi-Proyectos-soulmarket/17e92d51-c653-47c1-9f94-7fd4ceace4b5/scratchpad/social-post-deploy/src/ ovh:~/social-post-deploy/src/
```

Expected: rsync termina sin error, transferencia de 5 ficheros (schema.json, 3 factory files, index.ts).

- [ ] **Step 2: Comprobar que `sudo` interactivo funciona antes de la cadena completa**

Pide al usuario que ejecute esto él mismo (necesita su contraseña):

```bash
ssh -t ovh 'sudo -v && echo SUDO_OK'
```

No continúes al Step 3 hasta ver `SUDO_OK` confirmado por el usuario.

- [ ] **Step 3: Copiar a su sitio real con sudo y fijar ownership**

Pide al usuario que ejecute esto él mismo (mismo motivo: `sudo` necesita TTY real):

```bash
ssh -t ovh 'sudo mkdir -p /opt/strapi-blog/app/src/api/soulmarket-social-post && \
  sudo cp -r ~/social-post-deploy/src/api/soulmarket-social-post/* /opt/strapi-blog/app/src/api/soulmarket-social-post/ && \
  sudo cp ~/social-post-deploy/src/index.ts /opt/strapi-blog/app/src/index.ts && \
  sudo chown -R root:root /opt/strapi-blog/app/src/api/soulmarket-social-post /opt/strapi-blog/app/src/index.ts && \
  rm -rf ~/social-post-deploy && \
  echo FILES_OK'
```

- [ ] **Step 4: Verificar de verdad (no asumir éxito por ausencia de error)**

```bash
ssh ovh "ls -la /opt/strapi-blog/app/src/api/soulmarket-social-post/content-types/soulmarket-social-post/ && stat -c '%U:%G' /opt/strapi-blog/app/src/api/soulmarket-social-post /opt/strapi-blog/app/src/index.ts && grep -c soulmarket-social-post /opt/strapi-blog/app/src/index.ts"
```

Expected: se lista `schema.json`, ambos `stat` devuelven `root:root`, y el `grep -c` devuelve `1` o más.

---

### Task 3: Rebuild + restart del Strapi compartido y verificación del endpoint

**Files:** ninguno nuevo — solo se reconstruye el contenedor con los ficheros ya desplegados en Task 2.

**Interfaces:**
- Consumes: el estado del servidor tras Task 2.
- Produces: contenedor `strapi-blog-strapi-1` corriendo con el content-type nuevo activo — Task 4 depende de que el endpoint responda.

- [ ] **Step 1: Avisar antes de reconstruir**

Este paso corta unos segundos el servicio compartido (soulmarket.es + nutroteca.com a la vez). Confirma con el usuario antes de ejecutar (o pídele que lo ejecute él con `!` si el permiso de Bash para esto está restringido en la sesión).

- [ ] **Step 2: Build + up**

```bash
ssh ovh 'cd /opt/strapi-blog && docker compose -f docker-compose.yml build strapi && docker compose -f docker-compose.yml up -d strapi && sleep 5 && docker compose -f docker-compose.yml logs --tail=60 strapi'
```

Expected: build sin errores de TypeScript, contenedor recreado, logs finales sin excepciones de arranque.

- [ ] **Step 3: Verificación independiente (no fiarse del log)**

```bash
ssh ovh "docker ps --filter 'name=strapi-blog-strapi-1' --format '{{.Names}}: {{.Status}}'"
ssh ovh "curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8090/api/soulmarket-social-posts"
```

Expected: el contenedor lleva "Up" segundos/minutos (no días), y el curl devuelve `403` o `200` — **nunca `404`**. Un `404` significa que el build no recogió el content-type nuevo; repite el Step 2 y revisa el log completo del build, no solo el tail.

- [ ] **Step 4: Confirmar que NO tiene permisos públicos (por defecto, sin tocar nada)**

```bash
ssh ovh "curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8090/api/soulmarket-social-posts"
```

Expected: `403` (Forbidden) — confirma que el rol Public no tiene permiso sobre este content-type, sin que haga falta ninguna acción extra en el admin. Si devuelve `200` con datos, alguien ha dado permiso público sin querer — revisar Settings → Roles → Public en el admin y quitarlo.

---

### Task 4: Crear el token `content-bot-social` y verificar su alcance

**Files:** ninguno — esto se hace en el Admin UI de Strapi (`https://blog.soulmarket.es/admin`), no hay fichero que editar.

**Interfaces:**
- Produces: un token Bearer (`content-bot-social`) que Task 5 necesita embeber en el prompt de la rutina.

- [ ] **Step 1: Guiar al usuario para crear el token en el Admin UI**

Pide al usuario que vaya a `https://blog.soulmarket.es/admin` → Settings → API Tokens → **Create new API Token**, y rellene:
- **Name**: `content-bot-social`
- **Token duration**: `Unlimited`
- **Token type**: `Custom`
- En la sección de permisos, busca **Soulmarket-social-post** y marca `find`, `findOne`, `create` (NO `update`, NO `delete`, NO `publish`)
- Busca **Soulmarket-article** y marca solo `find`, `findOne` (solo lectura, para la fuente de repurposing)
- Guardar, y pedirle que te pase el token generado (solo se muestra una vez).

- [ ] **Step 2: Verificar que el token puede crear en `soulmarket-social-posts`**

Con el token que te pase el usuario (sustituye `TOKEN_AQUI`):

```bash
curl -s -w "\nHTTP:%{http_code}\n" -X POST "https://blog.soulmarket.es/api/soulmarket-social-posts" \
  -H "Authorization: Bearer TOKEN_AQUI" -H "Content-Type: application/json" \
  -d '{"data":{"titulo":"Verificación de token — borrar","pilar":"educativo","copy":"test"}}'
```

Expected: `HTTP:200` o `HTTP:201`, con `"publishedAt":null` en la respuesta (confirma que el middleware `DRAFT_ONLY` ya está activo para este content-type). Anota el `id`/`documentId` devuelto.

- [ ] **Step 3: Verificar que el token NO puede tocar otro content-type (aislamiento)**

```bash
curl -s -w "\nHTTP:%{http_code}\n" -X POST "https://blog.soulmarket.es/api/alimentos" \
  -H "Authorization: Bearer TOKEN_AQUI" -H "Content-Type: application/json" \
  -d '{"data":{"nombre":"no deberia poder"}}'
```

Expected: `HTTP:403`. Si devuelve `200`/`201`, el token tiene permisos de más — vuelve al Admin UI y revisa que solo estén marcados los permisos del Step 1.

- [ ] **Step 4: Borrar la entrada de prueba del Step 2**

Esto requiere permiso `delete`, que el token NO tiene (correcto) — pide al usuario que borre manualmente la entrada "Verificación de token — borrar" desde el Content Manager del admin, o dile que la deje (es inofensiva, en borrador, nadie la ve) y la limpias en la primera revisión real.

---

### Task 5: Escribir el prompt de la rutina y crearla

**Files:** ninguno local — se crea vía `RemoteTrigger` (API de claude.ai/code/routines), igual que las rutinas existentes.

**Interfaces:**
- Consumes: el token del Step 1 de Task 4, y los nombres de campo exactos de Task 1 (`titulo`, `red`, `pilar`, `copy`, `hashtags`, `briefImagen`, `promptImagenIA`, `fechaPropuesta`, `fuenteReferencia`, `publicadoEnMeta`).
- Produces: una rutina activa (`trig_...`) — Task 6 depende de su `trigger_id`.

- [ ] **Step 1: Cargar la herramienta RemoteTrigger si no está cargada**

```
ToolSearch query="select:RemoteTrigger"
```

- [ ] **Step 2: Construir el prompt completo de la rutina**

Usa exactamente este texto (sustituye `TOKEN_AQUI` por el token real de Task 4):

```text
Eres quien redacta borradores de contenido para Facebook e Instagram de Soulmarket (soulmarket.es), una agencia de tres personas (diseño/desarrollo web, diseño gráfico, foto/vídeo, marketing digital). Estos borradores los revisa Marcela (marketing) antes de publicarlos a mano en Meta — tú NUNCA publicas nada, ni en Strapi ni en Facebook/Instagram.

FUENTE DE VOZ DE MARCA: el repo ya está clonado en tu sandbox. Antes de escribir nada, lee `BRAND.md` y `.claude/skills/brand-guide.md` en la raíz del repo — ahí está el tono de voz, la paleta (acento coral #e8542f, fondo papel #faf6ef, nunca blanco/negro puro), la tipografía (Fraunces en titulares, Instrument Sans en cuerpo) y las reglas de marca (nunca inventar cifras, testimonios o casos de clientes que no existan).

CHULETA DE FORMATO POR RED:
- Instagram: caption hasta ~2200 caracteres pero el gancho debe estar en las primeras 1-2 líneas (se corta ahí); 3-8 hashtags relevantes, no 30; tono visual, primera persona del plural.
- Facebook: posts cortos rinden mejor (por debajo de 80 palabras); hashtags opcionales, como mucho 1-2; funciona bien con una pregunta directa al final.
- Fórmulas de gancho que funcionan en ambas: pregunta directa ("¿Te ha pasado que...?"), contraste antes/después, dato concreto + qué significa para el lector, corrección de un mito común del sector.

PASO 1 — evita repetir tema. Consulta los últimos borradores/publicados (últimas 4 semanas):
curl -s "https://blog.soulmarket.es/api/soulmarket-social-posts?status=draft&pagination[pageSize]=50&sort=createdAt:desc&fields[0]=titulo&fields[1]=pilar&fields[2]=fuenteReferencia&fields[3]=createdAt" -H "Authorization: Bearer TOKEN_AQUI"
curl -s "https://blog.soulmarket.es/api/soulmarket-social-posts?pagination[pageSize]=50&sort=createdAt:desc&fields[0]=titulo&fields[1]=pilar&fields[2]=fuenteReferencia&fields[3]=createdAt" -H "Authorization: Bearer TOKEN_AQUI"

PASO 2 — elige el pilar de esta ejecución rotando entre `servicios`, `entre-bambalinas`, `educativo`, `repurposing-blog`. Mira el `pilar` de la entrada más reciente (Paso 1) y NO elijas el mismo. Si tienes empate, prioriza el pilar que menos veces aparezca en las últimas 4 semanas.

PASO 3 — si el pilar elegido es `repurposing-blog`, consulta los artículos ya publicados del blog de Soulmarket:
curl -s "https://blog.soulmarket.es/api/soulmarket-articles?pagination[pageSize]=50&fields[0]=title&fields[1]=slug" -H "Authorization: Bearer TOKEN_AQUI"
Cruza contra los `fuenteReferencia` ya usados (Paso 1) y elige un artículo que NO se haya reutilizado todavía. Si no hay artículos publicados o todos ya se usaron, elige otro pilar (`educativo` como alternativa por defecto) y dilo en el resumen final.

PASO 4 — redacta el contenido:
- `copy`: el texto del post, en la voz de marca, siguiendo la chuleta de formato de arriba.
- `hashtags`: lista de hashtags relevantes (según red elegida).
- `briefImagen`: 2-4 frases describiendo qué imagen/composición encajaría (para que Sergio o Marcela lo hagan en Canva o con foto real).
- `promptImagenIA`: un prompt ya redactado, listo para copiar-pegar en Claude u otra IA generativa de imágenes, que describa la imagen completa (composición, colores, estilo) usando explícitamente la paleta de marca (acento coral #e8542f, fondo papel #faf6ef o tinta #1a1714, nunca blanco/negro puro, estilo editorial cálido).

PASO 5 — construye el JSON COMPLETO y escríbelo a un fichero ANTES de subir nada (nunca inline en `-d`, el texto en español con comillas/apóstrofes puede romper el comando de shell a medias):

cat > /tmp/social-post.json <<'JSONEOF'
{"data":{"titulo":"...","red":"facebook|instagram|ambas","pilar":"servicios|entre-bambalinas|educativo|repurposing-blog","copy":"...","hashtags":"...","briefImagen":"...","promptImagenIA":"...","fechaPropuesta":"YYYY-MM-DD","fuenteReferencia":"...","publicadoEnMeta":false}}
JSONEOF

(`fuenteReferencia` solo si el pilar es `repurposing-blog` — si no aplica, pon `null`. `fechaPropuesta`: la fecha de hoy en formato YYYY-MM-DD.)

PASO 6 — valida el JSON antes de subir nada:
python3 -m json.tool /tmp/social-post.json > /dev/null && echo JSON_OK || echo JSON_INVALIDO
Si da JSON_INVALIDO, corrige el fichero — no subas un JSON roto.

REGLA CRÍTICA DE DISCIPLINA: SOLO PUEDES HACER UNA LLAMADA POST DE CREACIÓN EN TODA LA EJECUCIÓN. Nunca crees entradas de "prueba" o para verificar un campo suelto. Si tu POST falla, lee el cuerpo COMPLETO del error de Strapi, corrige el MISMO fichero JSON local, y reintenta el MISMO POST — nunca crees una entrada nueva con otro título para "probar" algo. Tu token NO tiene permiso `update`, así que si ya se creó una entrada y solo falló la confirmación, comprueba con un GET filtrando por `titulo` antes de reintentar, para no duplicar.

PASO 7 — sube el fichero ya validado (nunca inline, y recuerda: UNA sola vez):
curl -s -w "\nHTTP_STATUS:%{http_code}\n" -X POST "https://blog.soulmarket.es/api/soulmarket-social-posts" -H "Authorization: Bearer TOKEN_AQUI" -H "Content-Type: application/json" --data @/tmp/social-post.json

COMPRUEBA el HTTP_STATUS real: si no es 200 o 201, la tarea NO está completada. No des la tarea por terminada sin haber visto un 200/201 real y `publishedAt: null` en la respuesta.

IMPORTANTE: NO incluyas el campo `publishedAt`. Tu token solo tiene permiso de crear y leer (`soulmarket-social-post`) y leer (`soulmarket-article`) — no puede publicar ni actualizar, y el servidor además fuerza borrador en cualquier intento.

Al terminar, resume en tu respuesta: pilar elegido y por qué, título del post, red, si usaste repurposing-blog y de qué artículo, qué campos quedaron vacíos y por qué, el HTTP_STATUS real que recibiste, y confirmación de que la respuesta trae `publishedAt: null` y de que solo hiciste UNA llamada de creación.
```

- [ ] **Step 3: Crear la rutina**

Genera un UUID v4 en minúsculas para `events[].data.uuid`:

```bash
python3 -c "import uuid; print(str(uuid.uuid4()))"
```

Llama a `RemoteTrigger` con:

```json
{
  "action": "create",
  "body": {
    "name": "Soulmarket redes sociales — generador de borradores",
    "cron_expression": "30 7 * * 1,3,5",
    "enabled": true,
    "job_config": {
      "ccr": {
        "environment_id": "env_01EkEjUJemxPF2faSqFWX3GG",
        "session_context": {
          "model": "claude-sonnet-5",
          "sources": [
            {"git_repository": {"url": "https://github.com/Soulmarket-com/soulmarket"}}
          ],
          "allowed_tools": ["Bash", "WebSearch", "WebFetch"]
        },
        "events": [
          {"data": {
            "uuid": "<uuid generado>",
            "session_id": "",
            "type": "user",
            "parent_tool_use_id": null,
            "message": {"content": "<el prompt completo del Step 2>", "role": "user"}
          }}
        ]
      }
    }
  }
}
```

`30 7 * * 1,3,5` = 09:30 Europe/Madrid en verano (lunes, miércoles, viernes) — confirma con el usuario que la hora le encaja antes de crear.

Expected: respuesta `HTTP 200` con un `trigger_id` (`trig_...`). Guárdalo — Task 6 lo necesita.

- [ ] **Step 4: Confirmar al usuario**

Enséñale el `trigger_id` y el enlace `https://claude.ai/code/routines/<trigger_id>`.

---

### Task 6: Primera ejecución supervisada y verificación final

**Files:** ninguno.

**Interfaces:**
- Consumes: `trigger_id` de Task 5.
- Produces: confirmación de que el pipeline completo funciona de extremo a extremo antes de dejarlo desatendido.

- [ ] **Step 1: Ejecutar la rutina ahora mismo**

```
RemoteTrigger action="run" trigger_id="<trigger_id de Task 5>"
```

- [ ] **Step 2: Esperar y leer el resumen que devuelve la ejecución**

Comprueba que el resumen final (ver PASO final del prompt) incluye: pilar elegido, `HTTP_STATUS` 200/201, y confirmación explícita de una sola llamada de creación.

- [ ] **Step 3: Verificar de forma independiente contra la API real (no fiarte solo del resumen)**

Con el token de Task 4:

```bash
curl -s "https://blog.soulmarket.es/api/soulmarket-social-posts?status=draft&sort=createdAt:desc&pagination[pageSize]=5" -H "Authorization: Bearer TOKEN_AQUI"
```

Expected: la entrada más reciente tiene `publishedAt: null`, todos los campos de copy/hashtags/briefImagen/promptImagenIA rellenos (no vacíos), y es la única entrada nueva desde el Step 1 (compara `createdAt` — no debe haber duplicados con `titulo` parecido creados en el mismo minuto).

- [ ] **Step 4: Si todo está correcto, confirmar al usuario que la rutina queda activa**

Recuérdale dónde revisar y aprobar los borradores: Content Manager de `https://blog.soulmarket.es/admin` → Soulmarket Social Post. Si algo falló (duplicados, campos vacíos, `publishedAt` no nulo), NO dejes la rutina desatendida — vuelve a Task 5 Step 2 y corrige el prompt antes de reintentar.

- [ ] **Step 5: Commit del plan ejecutado**

Si en el camino se ha tocado algún fichero del repo (no debería, todo el trabajo de este plan es contra el servidor y la API de rutinas), commitéalo por separado. Si no se ha tocado nada del repo, no hay nada que commitear en esta tarea.
