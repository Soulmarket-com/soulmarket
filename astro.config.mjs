// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';

// En producción (VPS) la web vive en la raíz del dominio. Para la preview de
// GitHub Pages (usuario.github.io/repo/) el workflow pages.yml inyecta
// ASTRO_SITE y ASTRO_BASE; los enlaces internos usan withBase() (i18n/utils).
const site = process.env.ASTRO_SITE ?? 'https://soulmarket.es';
const base = process.env.ASTRO_BASE ?? '/';

export default defineConfig({
  site,
  base,
  output: 'static',
  // CSS dentro del HTML: quita la petición que bloquea el renderizado (PageSpeed, ~80 ms en móvil)
  build: { inlineStylesheets: 'always' },
  integrations: [
    mdx(),
    sitemap({
      i18n: {
        defaultLocale: 'es',
        locales: {
          es: 'es-ES',
          en: 'en-US',
        },
      },
      // Fuera: styleguide y los detalles /en/blog|portfolio/<slug> (hoy son el
      // mismo texto en español con chrome inglés → noindex, ver CLAUDE.md)
      filter: (page) => !page.includes('/styleguide') && !/\/en\/(blog|portfolio)\/[^/]+\/$/.test(page),
    }),
  ],
  i18n: {
    defaultLocale: 'es',
    locales: ['es', 'en'],
    routing: {
      prefixDefaultLocale: false,
    },
  },
  vite: {
    plugins: [tailwindcss()],
  },
});
