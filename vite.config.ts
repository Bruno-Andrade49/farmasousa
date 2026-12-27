import { defineConfig, type Plugin } from 'vite';

/**
 * Public address of the site, used for canonical, Open Graph, JSON-LD, sitemap and robots.
 * Change it with the SITE_URL environment variable (e.g. on Vercel) when the final domain exists.
 */
const VERCEL_HOST = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
const DEFAULT_SITE_URL = VERCEL_HOST ? `https://${VERCEL_HOST}/` : 'https://farmasousa.vercel.app/';
const SITE_URL = (process.env.SITE_URL || DEFAULT_SITE_URL).trim().replace(/\/+$/, '') + '/';

const PROD_CSP =
  "default-src 'self'; script-src 'self' https://www.googletagmanager.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://lh3.googleusercontent.com https://*.google-analytics.com https://*.googletagmanager.com; font-src 'self'; connect-src 'self' https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com; worker-src 'self' blob:; object-src 'none'; base-uri 'self'; form-action 'none'; upgrade-insecure-requests";

function seo(): Plugin {
  const today = new Date().toISOString().slice(0, 10);
  return {
    name: 'farmasousa-seo',
    // %SITE_URL% in index.html / 404.html becomes the absolute address; injects strict CSP meta in production builds
    transformIndexHtml: (html, ctx) => {
      let out = html.replaceAll('%SITE_URL%', SITE_URL).replaceAll('%BUILD_DATE%', today);
      if (ctx.bundle) {
        out = out.replace(
          '<meta name="viewport"',
          `<meta http-equiv="Content-Security-Policy" content="${PROD_CSP}" />\n    <meta name="viewport"`,
        );
      }
      return out;
    },
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'robots.txt',
        source: [
          '# Search engines & AI search crawlers',
          'User-agent: *',
          'Allow: /',
          'Disallow: /design-system',
          'Disallow: /design-system.html',
          '',
          'User-agent: OAI-SearchBot',
          'Allow: /',
          '',
          'User-agent: GPTBot',
          'Allow: /',
          '',
          'User-agent: ChatGPT-User',
          'Allow: /',
          '',
          'User-agent: PerplexityBot',
          'Allow: /',
          '',
          'User-agent: ClaudeBot',
          'Allow: /',
          '',
          'User-agent: Google-Extended',
          'Allow: /',
          '',
          'User-agent: Applebot-Extended',
          'Allow: /',
          '',
          `Sitemap: ${SITE_URL}sitemap.xml`,
          `# LLMs context: ${SITE_URL}llms.txt`,
          `# LLMs full context: ${SITE_URL}llms-full.txt`,
          '',
        ].join('\n'),
      });
      this.emitFile({
        type: 'asset',
        fileName: 'sitemap.xml',
        source: `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
  <url>
    <loc>${SITE_URL}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
    <image:image>
      <image:loc>${SITE_URL}og.jpg</image:loc>
      <image:title>FarmaSousa — Farmácia em Cabaceiras (PB)</image:title>
    </image:image>
    <image:image>
      <image:loc>${SITE_URL}photos/fachada-900.webp</image:loc>
      <image:title>Fachada da FarmaSousa no Centro de Cabaceiras (PB)</image:title>
    </image:image>
    <image:image>
      <image:loc>${SITE_URL}photos/medicamentos-900.webp</image:loc>
      <image:title>Corredor de medicamentos na FarmaSousa em Cabaceiras</image:title>
    </image:image>
    <image:image>
      <image:loc>${SITE_URL}photos/gondola-900.webp</image:loc>
      <image:title>Prateleiras de cosméticos e beleza na FarmaSousa</image:title>
    </image:image>
  </url>
  <url>
    <loc>${SITE_URL}privacidade</loc>
    <lastmod>${today}</lastmod>
    <changefreq>yearly</changefreq>
    <priority>0.2</priority>
  </url>
</urlset>
`,
      });
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [seo()],
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 900,
    rollupOptions: { input: { main: 'index.html', privacy: 'privacidade.html', notFound: '404.html', designSystem: 'design-system.html' } },
  },
});
