// Decisión de cookies del visitante (banner). Se guarda en localStorage: no hay
// servidor que necesite leerla. Cambiar `v` obliga a volver a preguntar a todos.
export type Consent = { analytics: boolean; ads: boolean; v: 1; ts: number };

export const CONSENT_KEY = 'sm-consent';
const MAX_AGE = 365 * 86_400_000; // se vuelve a preguntar a los 12 meses

export function makeConsent(analytics: boolean, ads: boolean, now = Date.now()): Consent {
  return { analytics, ads, v: 1, ts: now };
}

export function parseConsent(raw: string | null, now = Date.now()): Consent | null {
  try {
    const c = JSON.parse(raw ?? 'null');
    if (typeof c?.analytics !== 'boolean' || typeof c.ads !== 'boolean' || c.v !== 1) return null;
    if (typeof c.ts !== 'number' || now - c.ts > MAX_AGE) return null;
    return makeConsent(c.analytics, c.ads, c.ts);
  } catch {
    return null;
  }
}

// localStorage puede lanzar (modo privado, cookies bloqueadas): sin decisión / no-op
export function readConsent(): Consent | null {
  try { return parseConsent(localStorage.getItem(CONSENT_KEY)); } catch { return null; }
}

export function saveConsent(c: Consent): void {
  try { localStorage.setItem(CONSENT_KEY, JSON.stringify(c)); } catch {}
}
