// Etiquetas de Google (GA4 + Google Ads) y píxel de Meta, cargadas SOLO tras
// consentimiento (Consent Mode v2 «básico»: sin consentimiento no se descarga nada)
// y solo en producción. Los IDs son públicos (salen en el HTML): no son secretos.
import type { Consent } from './consent';

export const GA4_ID = 'G-Y2K3356CGQ';
export const ADS_ID = '';
export const ADS_LEAD_LABEL = '';
export const META_PIXEL_ID = '1117977971055465';

type Fn = (...args: unknown[]) => void;
type W = Window & { dataLayer?: unknown[]; gtag?: Fn; fbq?: Fn & Record<string, unknown>; _fbq?: unknown };
const w = () => window as W;

export function isTrackingHost(hostname: string): boolean {
  return hostname === 'soulmarket.es';
}

const addScript = (src: string) => {
  const s = document.createElement('script');
  s.async = true;
  s.src = src;
  document.head.appendChild(s);
};

let current: Consent | null = null;

export function applyConsent(c: Consent): void {
  if (!isTrackingHost(location.hostname)) return;
  const win = w();
  const granted = (on: boolean) => (on ? 'granted' : 'denied');
  const update = {
    analytics_storage: granted(c.analytics),
    ad_storage: granted(c.ads),
    ad_user_data: granted(c.ads),
    ad_personalization: granted(c.ads),
  };

  const googleId = GA4_ID || ADS_ID;
  if (win.gtag) {
    win.gtag('consent', 'update', update);
  } else if (googleId && (c.analytics || c.ads)) {
    win.dataLayer = win.dataLayer || [];
    // gtag necesita el objeto `arguments`, no un array
    win.gtag = function gtag() { win.dataLayer!.push(arguments); };
    win.gtag('consent', 'default', { analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
    win.gtag('consent', 'update', update);
    win.gtag('js', new Date());
    addScript(`https://www.googletagmanager.com/gtag/js?id=${googleId}`);
  }
  if (win.gtag && GA4_ID && c.analytics && !current?.analytics) win.gtag('config', GA4_ID);
  if (win.gtag && ADS_ID && c.ads && !current?.ads) win.gtag('config', ADS_ID);

  if (META_PIXEL_ID && c.ads && !win.fbq) {
    // Snippet oficial del píxel de Meta, sin el <noscript> (sin JS no hay consentimiento)
    const fbq: any = function (...args: unknown[]) {
      fbq.callMethod ? fbq.callMethod(...args) : fbq.queue.push(args);
    };
    fbq.push = fbq; fbq.loaded = true; fbq.version = '2.0'; fbq.queue = [];
    win.fbq = win._fbq = fbq;
    addScript('https://connect.facebook.net/en_US/fbevents.js');
    fbq('init', META_PIXEL_ID);
    fbq('track', 'PageView');
  } else if (win.fbq) {
    win.fbq('consent', c.ads ? 'grant' : 'revoke');
  }

  if ((current?.analytics && !c.analytics) || (current?.ads && !c.ads)) clearTrackingCookies();
  current = c;
}

export function clearTrackingCookies(): void {
  const names = document.cookie.split(';').map((p) => p.split('=')[0].trim());
  for (const name of names) {
    if (!/^(_ga|_gid|_gcl_|_fbp$|_fbc$)/.test(name)) continue;
    for (const domain of ['', '; domain=soulmarket.es', '; domain=.soulmarket.es']) {
      document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${domain}`;
    }
  }
}

// Conversión del formulario de contacto. Cada plataforma solo si su etiqueta está cargada.
export function trackLead(): void {
  try {
    const win = w();
    win.fbq?.('track', 'Lead');
    if (win.gtag) {
      win.gtag('event', 'generate_lead');
      if (ADS_ID && ADS_LEAD_LABEL) win.gtag('event', 'conversion', { send_to: `${ADS_ID}/${ADS_LEAD_LABEL}` });
    }
  } catch {}
}
