# Landing de alojamiento, seguridad y mantenimiento web — diseño

**Fecha:** 2026-12-01 · **Estado:** pendiente de aprobación
**Fuente de contenido:** `docs/Nuevas ideas/planes_de_alojamiento_y_mantenimiento_web.md` (todo excepto "Notas internas").

## Intención

Captar clientes de alojamiento/mantenimiento en Gijón que llegan desde **anuncios (Google/Meta) y búsquedas** ("mantenimiento web Gijón"). Una sola acción posible: pedir el plan vía formulario. Sin menú ni distracciones.

- **Éxito:** leads entrando por el formulario con origen identificable (`source` = ruta de la landing, ya lo manda `lead.php` → EspoCRM).
- **No-objetivos:** versión en inglés (oferta local; se añade si hay demanda), contratación/pago online, comparador interactivo.
- **Anti-objetivos:** prometer soporte humano 24/7 (solo la monitorización es 24/7); enlaces de salida que saquen al visitante de la página.

## Enfoques considerados

- **A. Página nueva con modo "landing" en `Base` (elegido).** Reutiliza SEO, estilos, analítica y el formulario existente. Mínimo código.
- B. Layout independiente: duplica head/SEO/fuentes; solo compensa con muchas landings distintas.
- C. Sección en `/servicios`: arrastra menú y resto de servicios; contrario al objetivo.

## Diseño

**Ruta:** `src/pages/mantenimiento-web-gijon.astro` → `/mantenimiento-web-gijon`. Indexable (también capta búsquedas). Solo ES.

**`Base.astro`:** nueva prop `landing?: boolean`. Con `true`:
- Cabecera: solo logo (sin menú, sin selector de idioma, sin CTA de nav). El logo no enlaza fuera (o enlaza a la propia landing).
- Pie: mínimo — © Soulmarket, email, enlace a privacidad (obligatorio por RGPD).

**Secciones (en orden):**
1. **Hero** — titular con la promesa ("Tu web rápida, segura y actualizada. Sin preocuparte de nada."), subtítulo con UE/RGPD + "estamos en Gijón, hablas con una persona", CTA "Ver planes" (ancla) y precio ancla "desde 19 €/mes".
2. **Planes** — 4 tarjetas (Web Estática 19 €, Esencial 35 €, Profesional 55 € destacado "Más elegido", E-commerce 129 €), cada una con para quién es, 5–6 puntos clave y botón "Quiero este plan" → baja al formulario con el plan ya escrito en el mensaje. Debajo, tabla comparativa completa (scroll horizontal en móvil). "IVA no incluido" visible.
3. **Correo profesional** — 3 opciones (Zoho desde 3 €, Google Workspace desde 9 €, Microsoft 365 desde 9 € por buzón/mes) + alta 50 € con SPF/DKIM/DMARC.
4. **Dominios y extras** — dominio 15 €/año a nombre del cliente, hora extra 50 €.
5. **FAQ** — las 5 preguntas del documento con `<details>` nativo.
6. **Formulario** — `ContactSection` reutilizada.

**`ContactSection.astro`:** nueva prop opcional para usarla embebida (titular como `h2` en vez de `h1`, padding menor, id `contacto` para el ancla). Los botones "Quiero este plan" rellenan el textarea con "Me interesa el Plan X" mediante unas líneas de JS (sin librerías). Endpoint y validación sin cambios.

**`/servicios` (ES y EN):** el precio del bloque "Alojamiento, mantenimiento y seguridad" pasa de "Presupuesto a medida" a "Desde 19 €/mes" / "From €19/month".

**SEO:** title/description con "mantenimiento web Gijón"; registrar la nueva página en `SEO.md` con fecha.

## Decisiones mías (revisables)

- Datos de planes definidos en la propia página (como ya hace `servicios.astro` con los bullets), no en `ui.ts`, porque la página es solo ES. Si se traduce, se mueven a `ui.ts`.
- Sin schema `Offer`/`Product` de momento; se añade si se quieren precios en resultados de Google.
- Paleta, tipografía, `reveal`/`fadeInUp` y reglas de contraste del sistema existente; coral solo en tipografía grande, botones coral con texto en tinta.

## Para quien implemente

Maquetación concreta de tarjetas y tabla, textos finales de hero (respetando `BRAND.md`), y verificación móvil con `node scripts/mobile-check.mjs`.
