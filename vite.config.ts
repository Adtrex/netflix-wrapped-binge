import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/** Runs the same /api handlers used in production inside the Vite dev server. */
function devApi(): Plugin {
  return {
    name: 'binged-dev-api',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith('/api/')) return next();
        try {
          const env = loadEnv('development', process.cwd(), '');
          if (env.TMDB_TOKEN) process.env.TMDB_TOKEN = env.TMDB_TOKEN;
          const mod = await server.ssrLoadModule('/api/_tmdb.ts');
          const chunks: Buffer[] = [];
          for await (const c of req) chunks.push(c as Buffer);
          const request = new Request('http://localhost' + req.url, {
            method: req.method,
            headers: req.headers as Record<string, string>,
            body: req.method === 'GET' || req.method === 'HEAD' ? undefined : Buffer.concat(chunks),
          });
          const response: Response = await mod.route(request);
          res.statusCode = response.status;
          response.headers.forEach((v, k) => res.setHeader(k, v));
          res.end(Buffer.from(await response.arrayBuffer()));
        } catch (e) {
          res.statusCode = 500;
          res.end(String(e));
        }
      });
    },
  };
}


/** SEO: fills the site URL into index.html and serves/emits robots.txt + sitemap.xml (set VITE_SITE_URL). */
function seo(): Plugin {
  let site = 'https://bingetape.com';
  const robots = () => `User-agent: *
Allow: /

Sitemap: ${site}/sitemap.xml
`;
  const sitemap = () =>
    `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${site}/</loc><changefreq>weekly</changefreq><priority>1.0</priority></url>
</urlset>
`;
  return {
    name: 'binge-tape-seo',
    configResolved(c) {
      const env = loadEnv(c.mode, process.cwd(), '');
      // VITE_SITE_URL wins; otherwise on Vercel use the project's production domain (your custom domain once
      // attached, else the .vercel.app address), so nothing needs changing when the domain goes live
      const vercel = env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${env.VERCEL_PROJECT_PRODUCTION_URL}` : '';
      site = (env.VITE_SITE_URL || vercel || site).replace(/\/+$/, '');
    },
    transformIndexHtml: (html) => html.replaceAll('__SITE_URL__', site),
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.url === '/robots.txt') return void (res.setHeader('Content-Type', 'text/plain'), res.end(robots()));
        if (req.url === '/sitemap.xml') return void (res.setHeader('Content-Type', 'application/xml'), res.end(sitemap()));
        next();
      });
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: robots() });
      this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: sitemap() });
    },
  };
}

export default defineConfig({
  plugins: [react(), devApi(), seo()],
  worker: { format: 'es' },
  test: { environment: 'node' },
} as never);
