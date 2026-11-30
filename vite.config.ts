import { defineConfig, type Plugin } from 'vite';

/**
 * Public address of the site, used for canonical, Open Graph, JSON-LD, sitemap and robots.
 * Change it with the SITE_URL environment variable (e.g. on Vercel) when the final domain exists.
 */
const SITE_URL = (process.env.SITE_URL || 'https://bruno-andrade49.github.io/farmasousa/').trim().replace(/\/+$/, '') + '/';

function seo(): Plugin {
  const today = new Date().toISOString().slice(0, 10);
  return {
    name: 'farmasousa-seo',
    // %SITE_URL% in index.html / 404.html becomes the absolute address
    transformIndexHtml: (html) => html.replaceAll('%SITE_URL%', SITE_URL),
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'robots.txt',
        source: `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}sitemap.xml\n`,
      });
      this.emitFile({
        type: 'asset',
        fileName: 'sitemap.xml',
        source: `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${SITE_URL}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>1.0</priority>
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
    rollupOptions: { input: { main: 'index.html', notFound: '404.html' } },
  },
});
