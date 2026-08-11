# Animación de rotación de palabra en el titular del hero — diseño

Fecha: 2026-08-11
Estado: aprobado, pendiente de implementación

## Objetivo

Primera de varias tareas de cambios en la home. El titular gigante del hero en español pasa de "Diseño *web* con alma" a rotar la primera palabra entre varias palabras de servicio, con una animación sutil, suave y profesional, sin provocar saltos de layout al cambiar de palabra. La segunda palabra ("web") cambia a un texto fijo ("digital").

## Contexto

- `src/components/sections/Hero.astro`: el titular se compone de `{t('hero.giant.1')}<em>{t('hero.giant.italic')}</em>` en una línea y `{t('hero.giant.2')}` en la siguiente.
- ES actual: `hero.giant.1` = "Diseño", `hero.giant.italic` = "web", `hero.giant.2` = "con alma".
- EN actual: `hero.giant.1` = "Web", `hero.giant.italic` = "design", `hero.giant.2` = "with soul" — orden gramatical invertido respecto al español. **Fuera de alcance de esta tarea**: EN no se toca; queda como está hasta una tarea aparte (si se aplica ahí, la palabra que rota pasaría a la posición del `italic`, no del primer bloque, por ese cambio de orden).
- Ya existe `src/components/ui/TypeWriter.astro` en el proyecto (rotación de palabras por efecto de máquina de escribir, letra a letra, con JS). No se reutiliza aquí: ese efecto no es apto para un titular editorial gigante (es más "juguetón" que elegante) y, más importante, no resuelve el salto de ancho por sí solo (el texto crece/decrece letra a letra). Esta tarea pide explícitamente "sutil y profesional" y evitar saltos de texto, así que se diseña un mecanismo distinto.

## Palabras del ciclo (solo ES)

Orden fijo, en bucle: **Integraciones → Diseño → Marketing → Desarrollo → Marca → Producción** → vuelve a Integraciones.

## Mecánica de la animación

CSS puro, sin JavaScript adicional — la opción más ligera posible y la que resuelve el salto de layout de forma nativa:

- Las 6 palabras se apilan en la misma celda de un contenedor `display: inline-grid` (todas con `grid-area: 1 / 1`). El grid dimensiona el contenedor automáticamente al ancho de la palabra más larga ("Integraciones"); al cambiar la palabra visible, el espacio reservado no cambia — cero saltos de layout, sin medir anchos por JS.
- Cada palabra tiene su propio ciclo de opacidad + un desplazamiento vertical sutil (6-8px), con fundido de entrada/salida y easing `ease-in-out` (sin rebote). Un `animation-delay` negativo escalonado por palabra hace que solo una esté visible en cada momento.
- Con 6 palabras y ~2s de permanencia visible cada una, el ciclo completo dura ~12s — lento y elegante, no parpadeante.
- Accesibilidad: las palabras animadas quedan `aria-hidden="true"`; un `<span class="sr-only">` lee la lista completa una vez, separada por comas (mismo patrón que ya usa `TypeWriter.astro`). Con `prefers-reduced-motion: reduce`, la animación se desactiva y se muestra "Diseño" fijo (también igual que `TypeWriter.astro`).

## Cambios

- **`src/i18n/ui.ts`** (bloque `es` únicamente):
  - Nueva clave `hero.giant.rotate`: `'Integraciones|Diseño|Marketing|Desarrollo|Marca|Producción'` (palabras separadas por `|`; se parsean con `.split('|')` en Hero.astro — evita cambiar el esquema de `ui.ts`, que hoy solo admite valores string planos).
  - `hero.giant.italic` cambia de `'web'` a `'digital'` (minúscula, seguía el mismo registro tipográfico que "web" frente a la palabra en mayúscula que rota).
  - Bloque `en` sin cambios.
- **`src/components/sections/Hero.astro`**:
  - Cuando `lang === 'es'`: el primer bloque del titular renderiza las 6 palabras del array apiladas con la técnica de grid descrita arriba, en vez del texto estático `{t('hero.giant.1')}`.
  - Cuando `lang === 'en'`: sin cambios, sigue usando `{t('hero.giant.1')}` tal cual.
  - Estilos de la animación (`@keyframes`, `.hero-rotator`, `.hero-rotator-word`) en el `<style>` con scope del propio componente, junto con la regla `@media (prefers-reduced-motion: reduce)`.

## Fuera de alcance

- Versión en inglés del hero (tarea aparte, ver nota en Contexto).
- Cualquier otro cambio de texto/diseño de la home (tareas siguientes, todavía por definir).

## Verificación

- Visual: cargar `/` en local (`astro dev`), confirmar que el ancho del titular no cambia al pasar de "Integraciones" a "Marca" (la palabra más corta del ciclo) — sin salto de la palabra "digital" ni de la línea "con alma".
- `prefers-reduced-motion: reduce` (emulado en DevTools): el titular muestra "Diseño" fijo, sin animación.
- Lector de pantalla / inspección del DOM: las palabras rotativas están `aria-hidden`, y existe un nodo `sr-only` con las 6 palabras.
- `node scripts/mobile-check.mjs` con el dev server activo, para confirmar que no se rompe en viewport móvil.
