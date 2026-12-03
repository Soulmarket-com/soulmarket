# Manual de marca — Soulmarket

> Documento vivo. Última actualización: 2026-12-03. Si algo aquí deja de ser cierto (cambia el tono, se añade un servicio, se rediseña la paleta), actualízalo — es la referencia que usamos nosotros y cualquier IA (Claude Design, Claude Code) para generar contenido on-brand.

## 1. Quiénes somos

Soulmarket es un estudio digital de Gijón (Asturias) que lleva **José Miguel Díaz** (desarrollo, sistemas y marketing digital).

Foto y vídeo: los hace **Sergio Guild** (dirección audiovisual). *Nota interna:* es colaborador externo. Factura a Soulmarket y Soulmarket factura al cliente. **Hacia fuera no se dice que es externo**: el audiovisual se presenta como un servicio de Soulmarket más.

Servicios: diseño y desarrollo web (el buque insignia), alojamiento, mantenimiento y seguridad web, marketing digital, IA y automatización, branding y diseño gráfico, y foto/vídeo (con colaborador). Prioridad de comunicación (2026-12-03): **web (diseño, desarrollo, alojamiento, mantenimiento y seguridad) y marketing digital** van siempre por delante del resto. Foto/vídeo queda en segundo plano.

Público objetivo: **autónomos y pequeñas empresas** que necesitan presencia digital y no tienen presupuesto ni paciencia para una agencia grande y lenta. Público principal: **el pequeño comercio o negocio local que abre o está en su primer año, sin web**. Sus dudas son el precio y los plazos.

### Misión
> Ayudar a marcas y negocios a construir una presencia digital sólida, con webs rápidas y un diseño que representa lo que de verdad hacen.

### Visión
> Cuidar cada detalle, desde la velocidad de carga hasta el último píxel, para que tu marca destaque frente a la competencia.

### La frase que resume todo
> "Cada proyecto empieza con una conversación honesta sobre lo que tu negocio necesita, no con una plantilla genérica." — José Miguel, fundador

## 2. Personalidad y tono de voz

**Cercano y directo, sin postureo.** Se habla como se hablaría con un amigo que necesita ayuda con su negocio: sin jerga innecesaria, sin venderse como agencia "premium", con precios claros. Es la misma filosofía que rige el código del proyecto (*"priorizar velocidad, no over-engineer"*) aplicada a cómo hablamos.

Frases reales del sitio que capturan el tono (úsalas como referencia de registro, no las repitas literalmente en cada pieza):

- "Hola. Somos Soulmarket."
- "Sin intermediarios: hablas siempre con quien hace el trabajo."
- "De momento, sin futbolín." *(autoironía sobre los clichés de agencia/startup)*
- "Soluciones digitales completas... Sin humo: esto es lo que hacemos y lo que cuesta."
- "Nada de plantillas genéricas."

### Do's
- Frases cortas, directas, sin relleno.
- Honestidad sobre precios y plazos — nunca "contacta para presupuesto" cuando se puede dar un rango real.
- Primera persona del plural cercana ("hacemos", "cuidamos"), a veces primera del singular cuando habla José Miguel directamente (testimoniales, citas).
- Humor discreto y autoconsciente, nunca forzado ("de momento, sin futbolín").
- Concretar: número de proyectos, tiempos de respuesta, qué incluye cada servicio.

### Don'ts
- Nada de jerga de marketing vacía ("sinergias", "disruptivo", "revolucionario", "solución 360°").
- Nada de superlativos sin respaldo ("los mejores", "líderes del sector") — si no hay un dato real detrás, no se dice.
- Nada de urgencia falsa ni tácticas de venta agresivas ("¡última oportunidad!", countdown timers).
- No sonar corporativo ni distante — si una frase podría estar en la web de un banco, está mal.
- No esconder el precio ni el proceso detrás de un formulario de contacto si se puede ser transparente.

## 3. Diferenciador

**Estudio pequeño, trato directo.** No hay account managers ni departamentos — hablas con quien hace el trabajo, desde el primer día hasta la entrega **y después**. Es la razón por la que existe el precio ajustado (sin la estructura de una agencia grande) y la razón por la que el proceso es rápido (sin capas de aprobación internas). Una web comercial está lista en **3–5 días desde la reunión de conceptualización y la entrega del material gráfico**: hay que escribirlo siempre así, nunca «en 3 días» a secas.

Mensaje secundario: **la web, y alguien que la cuida y la hace trabajar cada mes**. La misma persona la diseña, la mantiene y hace el marketing, con un único criterio y una sola persona de contacto, en vez de coordinar varios proveedores. Ojo: el trato directo por sí solo también lo ofrece un freelance. Lo que nos diferencia de él es esa continuidad (web + mantenimiento + marketing) y la preparación para la IA, así que van siempre juntos.

**Valor añadido a destacar siempre que se hable de webs: navegación agéntica** (decidido 2026-12-02, hay demanda real). Todas las webs incluyen de serie **SEO, GEO y navegación agéntica**: preparadas para que las encuentren en Google y en los buscadores con IA, y para que los agentes de IA (ChatGPT, Gemini…) puedan pedir presupuesto, reservar o pedir cita en nombre de los clientes. Usar esa fórmula, nunca «SEO básico». Prueba real que se puede citar: soulmarket.es y la web de Tolén (llms.txt, datos estructurados, contenido legible por agentes).

## 4. Identidad visual

### Paleta — "editorial cálida"

Base: crema de papel + tinta cálida, con el coral como **único acento vivo**. No es una paleta multicolor — el coral se reserva para llamar la atención (CTAs, acentos, gráficos), nunca para decorar sin motivo.

| Token | Hex | Uso |
|---|---|---|
| `--color-accent` | `#e8542f` | Acento vivo — CTAs, iconos, detalles. El único color "que grita". |
| `--color-accent-light` | `#f08a6c` | Hover/estados sobre el acento |
| `--color-accent-dark` | `#c43d1d` | Texto pequeño acentuado (el coral puro falla contraste AA en texto chico) |
| `--color-ink` | `#1a1714` | Texto principal, fondo modo oscuro |
| `--color-paper` | `#faf6ef` | Fondo principal (no blanco puro — cálido, "papel") |
| `--color-muted` | `#6e6659` | Texto secundario |
| `--color-surface` | `#f2ebde` | Fondos de tarjetas/bloques |
| `--color-border` | `#e6dccb` | Bordes sutiles |

Gradiente de marca (coral→ámbar), para fondos grandes o efectos, nunca para texto:
`#b13a10 → #d6491f → #e8542f → #e89a3c`

**Regla de contraste**: el coral vivo (`--color-accent`) solo en gráficos y tipografía grande. Texto pequeño con color de marca usa `--color-accent-dark`. Los botones coral llevan texto en tinta (`--color-ink`), nunca blanco.

### Tipografía

- **Display / titulares**: Fraunces Variable (serif editorial, con eje óptico — pesos entre 460 y 850 según contexto). Los titulares gigantes van en mayúsculas o con itálica marcada para dar carácter editorial.
- **Texto / UI**: Instrument Sans Variable (sans neutra, legible, sin personalidad excesiva — deja que el Fraunces sea la voz visual).
- Los titulares grandes (`.giant-heading`) combinan ambas: la palabra clave en Fraunces itálica (peso 460) dentro de un titular en Instrument Sans peso 850. Ese contraste display-serif-itálica + sans-bold-mayúscula es la firma visual de la marca.

### Logo / wordmark

No hay isotipo tradicional. La marca se expresa como:

1. **Wordmark**: "Soulmarket" en Fraunces, semibold, tracking ajustado (`tracking-tight`) — nunca en otra tipografía.
2. **Icono**: un corazón dibujado a mano (doodle), usado como favicon y como elemento decorativo de fondo en el Hero. Relleno sólido en naranja de marca (`#e8542f`) para el favicon/usos pequeños; como doodle de contorno (stroke, no relleno) y color gris claro (`--color-gray-light-4`) cuando aparece grande y decorativo detrás del titular, para no competir con el texto.

### Tono visual general

Editorial, cálido, hecho a mano — no corporativo ni "tech frío". Fondos crema en vez de blanco puro. Animaciones de entrada suaves (`fadeInUp`, revelado progresivo). Sellos giratorios circulares como detalle recurrente (referencia a sellos/timbres editoriales). Nada de ilustraciones genéricas de stock ni iconografía de startup (cohetes, bombillas, engranajes).

## 5. Aplicación en creatividades (redes, anuncios, presentaciones)

Al generar cualquier pieza (post, anuncio, propuesta, etc.):

1. **Fondo**: papel cálido (`#faf6ef`) o tinta (`#1a1714`), nunca blanco/negro puros.
2. **Un solo acento vivo**: el coral, usado con moderación — para el CTA o el dato clave, no para decorar todo.
3. **Titular en Fraunces**, cuerpo de texto en Instrument Sans.
4. **Mensaje**: directo, sin superlativos, con un dato concreto si es posible (precio, plazo, resultado).
5. **Nunca inventar**: cifras, testimonios o casos de clientes que no existan — si no hay un dato real, se omite o se marca explícitamente como ejemplo (el propio sitio hace esto: "Cifras de ejemplo — sustitúyelas por tus datos reales antes de publicar").
6. El corazón-doodle puede usarse como firma visual discreta (marca de agua, detalle de esquina), no como protagonista salvo en el favicon.

## 6. Referencias vivas

- Código fuente de la paleta/tipografía: `src/styles/global.css`
- Copy real (fuente de verdad del tono): `src/i18n/ui.ts`
- El propio sitio en producción: **https://soulmarket.es** — es el mejor ejemplo de marca aplicada; si hay dudas de estilo, mirar ahí antes que este documento.
- SEO y convenciones técnicas: `SEO.md`, `CLAUDE.md`
