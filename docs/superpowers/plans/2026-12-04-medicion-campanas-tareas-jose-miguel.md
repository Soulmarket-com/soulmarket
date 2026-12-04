# Medición de campañas — tareas de José Miguel

Lo que tienes que hacer tú (altas de cuentas, facturación y aceptar condiciones). Todo lo demás
lo hace Claude. Cuando termines cada bloque, pásale el dato que se indica.

Plan completo: `docs/superpowers/plans/2026-12-04-medicion-campanas.md`

## 1. Google Analytics (GA4)

Con la sesión de **soulmarketgijon@gmail.com**:

- [ ] Entrar en https://analytics.google.com → **Empezar a medir**.
- [ ] Nombre de la cuenta: `Soulmarket`. Propiedad: `soulmarket.es`, zona horaria **España**, moneda **EUR**.
- [ ] **Aceptar las condiciones del servicio** (incluidas las de protección de datos del RGPD).
- [ ] Avisar a Claude → él crea el flujo web, ajusta la retención y te pasa el `G-…`.

## 2. Google Ads

Con la sesión de **soulmarketgijon@gmail.com**:

- [ ] Entrar en https://ads.google.com → **Nueva cuenta de Google Ads**.
- [ ] Elegir **cambiar al modo experto** y **crear una cuenta sin campaña** (no crear campaña aún).
- [ ] País España, zona horaria **Madrid**, moneda **EUR** (la moneda no se puede cambiar después).
- [ ] **Datos de facturación** y método de pago.
- [ ] Aceptar las condiciones.
- [ ] Pasar a Claude el **ID de cliente** (`xxx-xxx-xxxx`) → él crea la conversión «Lead formulario» y vincula Ads con Analytics.

## 3. Meta (Facebook / Instagram)

En el porfolio empresarial **soulmarket.es** (no en «SoulMarket», que está vacío, ni en tu cuenta personal, que está restringida):

- [ ] https://business.facebook.com/latest/settings/ad_accounts?business_id=1877571283616551 → **Añadir → Crear una cuenta publicitaria**.
- [ ] Nombre `Soulmarket`, zona horaria **Europe/Madrid**, moneda **EUR**. Asignarte a ti (y a Sergio si quieres) con control total.
- [ ] **Método de pago** de la cuenta publicitaria.
- [ ] Avisar a Claude → él crea el píxel/conjunto de datos y verifica el dominio (con una etiqueta en la web, sin tocar DNS).

## 4. Al final

- [ ] Dar el OK para el **push a `main`** (deploy) cuando Claude lo pida.
- [ ] Dar el OK para **borrar en Odoo el lead de prueba** «Prueba tracking».
- [ ] (Opcional) Instalar la extensión **Meta Pixel Helper** y **Tag Assistant** en Chrome para comprobar las etiquetas tú mismo.

## Para después (no bloquea)

- (Opcional) El DNS del dominio está en **Strato**, no en el servidor. Si algún día quieres Search Console como «propiedad de dominio» (cubre www y http), hay que añadir un registro TXT en el panel de Strato.

- Si se pidió tu acceso personal a Search Console, aceptar la invitación que llegará a tu correo.
- Antes de lanzar anuncios: la política de privacidad tiene un `TODO` con razón social y NIF (sin dirección postal: solo «Gijón, Asturias»). Pásaselo a Claude para completarlo.
