import { defineConfig } from 'vite';
import { resolve } from 'node:path';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { loadMaterials, renderCovers, contentDir } from './scripts/materials.mjs';
import { renderPage, renderSitemap, forLang } from './scripts/materials-render.mjs';

import { renderHomeHero } from './scripts/home-render.mjs';
import { loadPortal } from './scripts/rolki.mjs';
import { portalSitemapEntries, renderHomeSections, renderPortalPages } from './scripts/portal-render.mjs';
import {prepareBrands, brandsPlugin, brandSitemapEntries} from './scripts/brands.mjs';

const root = import.meta.dirname;

// Podstrony materiałów: źródłowe HTML generowane do materialy/<slug>/ i en/materials/<slug>/ (oba w .gitignore),
// żeby Vite przetworzył je jak zwykłe strony. Okładki WebP/OG i sitemap.xml emituje plugin.
async function prepareMaterials() {
  const items = await loadMaterials();
  const covers = await renderCovers(items);
  const inputs = {};
  for (const [lang, rel] of [['pl', 'materialy'], ['en', 'en/materials']]) {
    const dir = resolve(root, rel);
    rmSync(dir, { recursive: true, force: true });
    for (const m of forLang(items, lang)) {
      const slug = lang === 'en' ? m.en.slug || m.slug : m.slug;
      mkdirSync(resolve(dir, slug), { recursive: true });
      writeFileSync(resolve(dir, slug, 'index.html'), renderPage(m, items, lang));
      inputs[`material-${lang}-${slug}`] = resolve(dir, slug, 'index.html');
    }
  }
  return { items, covers, inputs };
}

// Portal podróżniczy: /rolki/, /rolki/<slug>/ i strony kierunków (np. /egipt/). Generowane, w .gitignore.
function preparePortal() {
  const portal = loadPortal();
  const inputs = {};
  const szablon = readFileSync(resolve(root, 'index.html'), 'utf8');
  rmSync(resolve(root, 'rolki'), { recursive: true, force: true });
  for (const { path, html } of renderPortalPages(szablon, portal)) {
    const dir = resolve(root, `.${path}`);
    mkdirSync(dir, { recursive: true });
    writeFileSync(resolve(dir, 'index.html'), html);
    inputs[`portal${path.replaceAll('/', '-')}`] = resolve(dir, 'index.html');
  }
  return { portal, inputs };
}

function materials(data, portal) {
  return {
    name: 'kontekstownik-materialy',
    transformIndexHtml(html, ctx) {
      const lang = { [resolve(root, 'index.html')]: 'pl', [resolve(root, 'en/index.html')]: 'en' }[ctx.filename];
      if (!lang) return html;
      // Tylko strona główna. Starszy szablon head pozostaje bazą dla odrębnych marek.
      if (lang === 'pl') html = html.replace('<main class="journey">', '<main class="journey journey--portal">').replace('<footer class="legal">', '<footer class="legal legal--static">');
      return html.replace('<!--home:hero-->', renderHomeHero(lang) + (lang === 'pl' ? renderHomeSections(portal) : ''))
        .replace('content="#080D12"', 'content="#062733"')
        .replace('href="/favicon.svg"', 'href="/brand/main/podroze-k.svg"')
        .replace(/<link rel="icon" href="\/favicon-32.png"[^>]*>/, '')
        .replace('href="/apple-touch-icon.png"', 'href="/brand/main/podroze-180.png"')
        .replace('href="/site.webmanifest"', 'href="/brand/main/podroze.webmanifest"');
    },
    async generateBundle() {
      for (const c of data.covers) this.emitFile({ type: 'asset', fileName: c.fileName, source: await c.render() });
      this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: renderSitemap(data.items).replace('</urlset>', portalSitemapEntries(portal) + brandSitemapEntries() + '</urlset>') });
    },
    configureServer(server) {
      // dev: zmiana w content/ wymaga restartu serwera (strony generowane przy starcie)
      server.watcher.add(resolve(contentDir()));
      server.middlewares.use(async (req, res, next) => {
        const c = data.covers.find((f) => `/${f.fileName}` === req.url);
        if (!c) return next();
        res.setHeader('Content-Type', c.fileName.endsWith('.jpg') ? 'image/jpeg' : 'image/webp');
        res.end(await c.render());
      });
    },
  };
}

export default defineConfig(async () => {
  const data = await prepareMaterials();
  const { portal, inputs: portalInputs } = preparePortal();
  const brandInputs = prepareBrands(root);
  return {
    plugins: [materials(data, portal), brandsPlugin()],
    build: {
      outDir: 'dist',
      emptyOutDir: true,
      assetsInlineLimit: 0, // osobne pliki: prostszy CSP i cache
      target: 'es2020',
      rollupOptions: {
        input: {
          main: resolve(root, 'index.html'),
          privacy: resolve(root, 'polityka-prywatnosci/index.html'),
          en: resolve(root, 'en/index.html'),
          enPrivacy: resolve(root, 'en/privacy-policy/index.html'),
          ...data.inputs,
          ...portalInputs,
          ...brandInputs,
        },
      },
    },
    server: { port: 5178, strictPort: true },
    preview: { port: 4188, strictPort: true },
  };
});
