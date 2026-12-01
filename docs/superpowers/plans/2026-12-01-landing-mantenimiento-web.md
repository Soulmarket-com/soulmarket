# Landing de mantenimiento web — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Landing sin distracciones `/mantenimiento-web-gijon` que venda los planes de alojamiento/mantenimiento y capte leads por el formulario existente.

**Architecture:** Nueva página Astro que usa `Base` con una prop `landing` (cabecera solo logo, pie mínimo) y reutiliza `ContactSection` en modo embebido. Datos de planes definidos en la propia página.

**Tech Stack:** Astro 7 (SSG), Tailwind CSS 4, pnpm.

**Spec:** `docs/superpowers/specs/2026-12-01-landing-mantenimiento-web-design.md`
**Contenido:** `docs/Nuevas ideas/planes_de_alojamiento_y_mantenimiento_web.md` (todo salvo "Notas internas").

## Global Constraints

- Solo ES. Página indexable (sin `noindex`).
- Precios exactos: Web Estática 19 €, Esencial 35 €, Profesional 55 € ("Más elegido"), E-commerce 129 € /mes; correo Zoho desde 3 €, Google Workspace desde 9 €, Microsoft 365 desde 9 € por buzón/mes; alta correo 50 € pago único; dominio 15 €/año; hora extra 50 €. "IVA no incluido" visible.
- "24/7" solo junto a "monitorización automática". Tiempos de respuesta: Estática/Esencial 1 día laborable, Profesional 8 h laborables, E-commerce 4 h laborables.
- Nada de "Notas internas" del documento en la página.
- Sin enlaces de salida salvo privacidad y `mailto:` en el pie.
- Contraste AA: coral (`--color-accent`) solo en tipografía grande/gráficos; texto pequeño acentuado con `.text-accent` (ya oscurecida); botones coral con texto en tinta.
- Animaciones con `reveal fadeInUp` + `--reveal-delay`, como el resto del sitio.
- No hay framework de tests: la verificación es `pnpm build` + `grep` sobre `dist/`.

## Review Focus

- **Móvil 390 px:** la tabla comparativa de 5 columnas no debe provocar overflow horizontal de la página → envolverla en un contenedor `overflow-x-auto`.
- **Botón "Quiero este plan" con el textarea ya escrito:** si el usuario ya escribió algo, no se le borra → solo rellenar si el textarea está vacío o contiene un "Me interesa el Plan…" previo.
- **Ancla `#contacto` bajo cabecera fija:** el formulario no queda tapado → `scroll-margin-top` en la sección.
- **Doble `h1`:** con `ContactSection` embebida la página solo debe tener un `h1`.
- **Otras páginas intactas:** `Base` sin `landing` y `ContactSection` sin la prop nueva generan el mismo HTML que antes.

---

### Task 1: Modo `landing` en `Base` y `embedded` en `ContactSection`

**Files:**
- Modify: `src/layouts/Base.astro` (Props, y el bloque `<Header/>…<Footer/>` del body)
- Modify: `src/components/sections/ContactSection.astro` (Props, `<section>`, `<h1>`)

**Interfaces:**
- Produces: `Base` acepta `landing?: boolean` (default `false`). `ContactSection` acepta `embedded?: boolean` (default `false`); con `true` la `<section>` lleva `id="contacto"`, `style="scroll-margin-top: 5rem"`, padding `py-16 md:py-24` en vez de `pt-28 md:pt-36 pb-16 md:pb-24`, y el titular es `<h2>` en vez de `<h1>` (mismas clases). El `<textarea id="message">` no cambia de id.

- [ ] **Step 1: Snapshot previo** — `pnpm build && cp dist/contacto/index.html /tmp/contacto.before.html && cp dist/index.html /tmp/home.before.html` (en el scratchpad de la sesión).
- [ ] **Step 2: `Base`** — con `landing`, en lugar de `<Header>` renderizar un `<header>` fijo simple con el logo (`soulmarket<span class="text-accent">.</span>`, mismas clases que en `Header.astro`, enlazando a `#main`), y en lugar de `<Footer>` un `<footer class="bg-ink text-white/60">` con una línea: `© {year} Soulmarket · hola@soulmarket.es (mailto) · Política de privacidad (routes.es.privacy)`.
- [ ] **Step 3: `ContactSection`** — añadir `embedded` según Interfaces.
- [ ] **Step 4: Verificar** — `pnpm build && diff /tmp/contacto.before.html dist/contacto/index.html && diff /tmp/home.before.html dist/index.html` → sin diferencias.
- [ ] **Step 5: Commit** — `feat(landing): modo landing en Base y ContactSection embebible`

### Task 2: Página `/mantenimiento-web-gijon`

**Files:**
- Create: `src/pages/mantenimiento-web-gijon.astro`

**Interfaces:**
- Consumes: `Base` con `landing`, `ContactSection` con `embedded` (Task 1); `AnimatedButton` (`src/components/ui/AnimatedButton.astro`).

- [ ] **Step 1: Meta** — `<Base landing lang="es" title="Mantenimiento web en Gijón: alojamiento, seguridad y copias" description="Planes de alojamiento y mantenimiento web en Gijón desde 19 €/mes: servidores en la UE (RGPD), SSL, copias diarias, actualizaciones y soporte con personas reales.">`.
- [ ] **Step 2: Datos** — en el frontmatter, `plans` (4 objetos: `name`, `price`, `forWho`, `bullets[5-6]`, `featured`) y `comparison` (filas de la tabla, copiadas del documento) y `faqs` (5 pares de la sección "Preguntas Frecuentes"). Textos literales del documento.
- [ ] **Step 3: Secciones**, en este orden, un único `<h1>` (en el hero):
  1. Hero: titular "Tu web rápida, segura y actualizada. *Sin preocuparte de nada.*", subtítulo (UE/RGPD + "Estamos en Gijón: hablas con una persona, no con un ticket"), precio ancla "desde 19 €/mes", botón "Ver planes" → `#planes`.
  2. `#planes`: 4 tarjetas (Profesional destacada con etiqueta "Más elegido"), cada una con botón "Quiero este plan" (`<a href="#contacto" data-plan="Plan Profesional">`). Debajo, tabla comparativa dentro de `<div class="overflow-x-auto">` y "Precios sin IVA".
  3. Correo profesional: 3 opciones + párrafo de alta 50 € (SPF/DKIM/DMARC) + "cuentas a nombre del cliente".
  4. Dominios y extras (2 líneas).
  5. FAQ con `<details><summary>`.
  6. `<ContactSection lang="es" embedded />`.
- [ ] **Step 4: Script de plan** — `<script>` que en click sobre `[data-plan]` pone en `#message` `Me interesa el ${plan}. ` solo si el valor está vacío o empieza por "Me interesa el Plan" (ver Review Focus).
- [ ] **Step 5: Verificar build** — `pnpm build` sin errores, y:
  - `grep -c '<h1' dist/mantenimiento-web-gijon/index.html` → `1`
  - `grep -o '19 €\|35 €\|55 €\|129 €' dist/mantenimiento-web-gijon/index.html | sort -u` → los 4 precios
  - `grep -c 'id="site-menu"' dist/mantenimiento-web-gijon/index.html` → `0` (sin menú)
  - `grep -ci 'VPS\|MainWP\|Notas internas' dist/mantenimiento-web-gijon/index.html` → `0`
- [ ] **Step 6: Verificar en navegador** — `astro dev --background`, abrir `/mantenimiento-web-gijon` a 390 px y a escritorio: sin overflow horizontal (`document.scrollingElement.scrollWidth === innerWidth`), "Quiero este plan" baja al formulario sin quedar tapado y rellena el mensaje.
- [ ] **Step 7: Commit** — `feat(landing): página de planes de mantenimiento web en Gijón`

### Task 3: Precio en `/servicios` y registro SEO

**Files:**
- Modify: `src/pages/servicios.astro:41` → `price: 'Desde 19 €/mes'`
- Modify: `src/pages/en/services.astro:41` → `price: 'From €19/month'`
- Modify: `SEO.md` — entrada fechada 2026-12-01: nueva landing `/mantenimiento-web-gijon`, keyword objetivo "mantenimiento web Gijón", indexable, solo ES, sin hreflang (no tiene equivalente EN).

- [ ] **Step 1:** Aplicar los tres cambios.
- [ ] **Step 2: Verificar** — `pnpm build && grep -c 'Desde 19 €/mes' dist/servicios/index.html` → `1`; `grep -c 'mantenimiento-web-gijon' dist/sitemap-0.xml` → `1`.
- [ ] **Step 3: Commit** — `feat(servicios): precio desde 19 €/mes en alojamiento y registro SEO de la landing`
