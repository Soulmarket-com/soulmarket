// /llms.txt (https://llmstxt.org): mapa en markdown para agentes y LLMs.
// Se genera en build, así que blog y portfolio salen siempre al día desde Strapi.
import type { APIRoute } from 'astro';
import { getBlogPosts, getPortfolioItems } from '../lib/strapi';

const site = 'https://soulmarket.es';

export const GET: APIRoute = async () => {
  const [posts, projects] = await Promise.all([getBlogPosts(), getPortfolioItems()]);
  const line = (path: string, title: string, desc: string) => `- [${title}](${site}${path}): ${desc.replace(/\s+/g, ' ').trim()}`;

  const body = `# Soulmarket

> Agencia digital de Gijón (Asturias, España) que diseña, desarrolla y mantiene webs a medida: alojamiento en servidores de la UE, seguridad, copias de seguridad, IA y automatización, SEO/GEO, branding, vídeo/fotografía y marketing digital. Equipo: José Miguel Díaz (desarrollo, sistemas y marketing digital) y Sergio Guild (audiovisual). Trabajamos en español e inglés.

Contacto: hola@soulmarket.es · formulario en ${site}/contacto/ (presupuesto sin compromiso).

## Páginas principales

${line('/', 'Inicio', 'qué hacemos, proyectos destacados y últimos artículos')}
${line('/servicios/', 'Servicios y precios', 'catálogo completo de servicios con precios orientativos')}
${line('/abrir-negocio-gijon/', 'Pack Apertura: web para abrir negocio en Gijón', 'web a medida, correo con dominio, dominio y ficha de Google desde 865 € + IVA, lista en 3–5 días; precios y preguntas frecuentes')}
${line('/mantenimiento-web-gijon/', 'Alojamiento y mantenimiento web', 'planes mensuales de hosting, seguridad, copias y soporte, con precios y preguntas frecuentes')}
${line('/portfolio/', 'Portfolio', 'proyectos realizados')}
${line('/blog/', 'Blog', 'guías sobre diseño web, precios, SEO y marketing digital')}
${line('/sobre-mi/', 'Sobre nosotros', 'equipo y forma de trabajar')}
${line('/contacto/', 'Contacto', 'formulario para pedir presupuesto')}

## Blog

${posts.map((p) => line(`/blog/${p.id}/`, p.data.title, p.data.description)).join('\n')}

## Portfolio

${projects.map((p) => line(`/portfolio/${p.id}/`, p.data.title, p.data.description)).join('\n')}

## Optional

${line('/en/', 'English version', 'main pages in English')}
${line('/privacidad/', 'Privacidad', 'política de privacidad')}
`;

  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
