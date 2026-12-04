import { ui, defaultLang, type Lang } from './ui';

export function getLangFromUrl(url: URL): Lang {
  const [, first] = url.pathname.split('/');
  if (first in ui) return first as Lang;
  return defaultLang;
}

export function useTranslations(lang: Lang) {
  return function t(key: keyof (typeof ui)[typeof defaultLang]): string {
    return (ui[lang] as Record<string, string>)[key]
      ?? (ui[defaultLang] as Record<string, string>)[key]
      ?? key;
  };
}

// Antepone la base de despliegue (p. ej. /soulmarket en la preview de GitHub
// Pages) a una ruta absoluta interna. Las URLs externas pasan sin tocar.
export function withBase(path: string): string {
  if (/^https?:\/\//.test(path)) return path;
  const base = import.meta.env.BASE_URL.replace(/\/+$/, '');
  return `${base}${path}`;
}

export const routes = {
  es: {
    home: withBase('/'),
    services: withBase('/servicios'),
    portfolio: withBase('/portfolio'),
    blog: withBase('/blog'),
    about: withBase('/sobre-mi'),
    contact: withBase('/contacto'),
    privacy: withBase('/privacidad'),
    cookies: withBase('/cookies'),
  },
  en: {
    home: withBase('/en/'),
    services: withBase('/en/services'),
    portfolio: withBase('/en/portfolio'),
    blog: withBase('/en/blog'),
    about: withBase('/en/about'),
    contact: withBase('/en/contact'),
    privacy: withBase('/en/privacy'),
    cookies: withBase('/en/cookies'),
  },
} as const;

// Perfiles sociales: pie de página y `sameAs` del schema de organización (Base.astro)
export const socialLinks = [
  { name: 'Instagram', url: 'https://www.instagram.com/soulmarket.es/' },
  { name: 'Facebook', url: 'https://www.facebook.com/soulmarket.es' },
  { name: 'LinkedIn', url: 'https://www.linkedin.com/company/soulmarket-es/' },
] as const;

export type Routes = typeof routes[Lang];

// Devuelve la ruta equivalente en el otro idioma (con base incluida), o null
// si no hay correspondencia conocida (detalles de blog/portfolio, cuyos slugs
// difieren por idioma). Lo usan el hreflang de Base y el selector de idioma.
export function translatePath(path: string, to: Lang): string | null {
  const norm = (p: string) => (p.length > 1 ? p.replace(/\/+$/, '') : p);
  const target = norm(path);
  for (const lang of Object.keys(routes) as Lang[]) {
    for (const [key, value] of Object.entries(routes[lang])) {
      if (norm(value) === target) return routes[to][key as keyof Routes];
    }
  }
  return null;
}
