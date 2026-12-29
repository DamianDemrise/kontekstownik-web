// Testy portalu na buildzie: każda podstrona, linki, filtry, zgoda, telefon i komputer. Wymaga `npm run preview`.
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { loadPortal, rozbierzOpis, zgadnijKraj, slugify } from './rolki.mjs';

const URL_ = process.argv[2] || 'http://localhost:4188/';
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const p = loadPortal();
let zle = 0;
const check = (nazwa, ok, info = '') => { if (!ok) zle++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${nazwa}${info ? ' – ' + info : ''}`); };

// Dane
const probka = rozbierzOpis('Tytuł #Shorts\n🇯🇵 Nara, Japonia\nJelenie się kłaniają.\n\nByliście tam?\nSubskrybuj Kontekstownik! 🌍 #Japonia\n#Nara #podróże\n\nMuzyka: własna.\nFakty: https://a.pl/x | https://b.pl/y', 'Tytuł #Shorts');
check('opis z YouTube: historia, źródła, autorzy', probka.historia.join() === 'Jelenie się kłaniają.' && probka.zrodla.length === 2 && probka.autorzy.join() === 'Muzyka: własna.', JSON.stringify(probka));
check('nowa rolka bez metki trafia do kierunku', zgadnijKraj({ tytul: 'Coś', opis: '#Tokio' }, p.kierunki) === 'japonia');
check('adres bez polskich znaków i emoji', slugify('Żółta łódź 🚤 #Shorts') === 'zolta-lodz');
check('adresy rolek są unikalne', new Set(p.rolki.map((r) => r.path)).size === p.rolki.length);
check('każda rolka ma treść', p.rolki.every((r) => r.historia.length || r.rozwiniecie), p.rolki.filter((r) => !r.historia.length && !r.rozwiniecie).map((r) => r.id).join());

// Wpisy blogowe: komplet pól, źródło w https, bez myślników i bez wpisów do nieistniejących rolek
const blog = JSON.parse(readFileSync(new URL('../content/portal/blog.json', import.meta.url), 'utf8'));
const zleWpisy = Object.entries(blog).filter(([id, b]) => !p.rolki.some((r) => r.id === id) || !b.sekcje?.length || b.sekcje.some((x) => !x.tytul || !x.tekst) || !b.ciekawostka || !b.zrodla?.length || b.zrodla.some((z) => !z.nazwa || !z.url.startsWith('https://')) || /[–—]/.test(JSON.stringify(b.sekcje) + b.ciekawostka)).map(([id]) => id);
check(`wpisy blogowe: ${Object.keys(blog).length}`, !zleWpisy.length, zleWpisy.join());

const browser = await chromium.launch({ executablePath: CHROME });
const strony = p.kierunki.filter((k) => k.strona);
const paths = ['/', '/rolki/', ...strony.map((k) => `/${k.id}/`), ...p.rolki.map((r) => r.path)];
const linki = new Set();
for (const [nazwa, viewport, isMobile] of [['telefon 390', { width: 390, height: 844 }, true], ['telefon 320', { width: 320, height: 568 }, true], ['komputer 1440', { width: 1440, height: 900 }, false]]) {
  const ctx = await browser.newContext({ viewport, isMobile, hasTouch: isMobile });
  await ctx.addInitScript(`localStorage.setItem('kontekstownik-consent', JSON.stringify({ v: 1, analytics: false }))`);
  const bledy = [];
  const kolejka = [...paths];
  await Promise.all(Array.from({ length: 4 }, async () => {
    const page = await ctx.newPage();
    page.on('pageerror', (e) => bledy.push(`${page.url()} ${e.message}`));
    page.on('response', (r) => r.status() >= 400 && bledy.push(`${r.status()} ${r.url()}`));
    page.on('request', (r) => new URL(r.url()).host !== new URL(URL_).host && bledy.push(`zewnętrzne zapytanie: ${r.url()}`));
    for (let path; (path = kolejka.shift());) {
      await page.goto(new URL(path, URL_).href, { waitUntil: 'load' });
      const r = await page.evaluate(() => ({
        w: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth), vw: document.documentElement.clientWidth, h1: document.querySelectorAll('h1').length,
        poza: [...document.querySelectorAll('main *, header *')].filter((e) => !e.closest('.rail') && !e.closest('svg') && !e.matches('.visually-hidden, .place img') && e.getClientRects().length && e.getBoundingClientRect().right > innerWidth + 1).length,
        zgoda: !!document.querySelector('[data-consent-open]') && !!document.querySelector('.legal a[href="/polityka-prywatnosci/"]'),
        linki: [...document.querySelectorAll('a[href]')].filter((a) => a.host === location.host).map((a) => a.pathname + a.hash),
        zle: [...document.querySelectorAll('a[target=_blank]')].filter((a) => a.rel !== 'noopener noreferrer').length,
        kreska: /[–—]/.test(document.querySelector('main').innerText),
      }));
      r.linki.forEach((l) => linki.add(l));
      if (r.w > r.vw || r.poza || r.h1 !== 1 || !r.zgoda || r.zle) bledy.push(`${path} ${JSON.stringify({ ...r, linki: undefined })}`);
      if (r.kreska) bledy.push(`${path}: myślnik w tekście`);
    }
  }));
  check(`${nazwa}: ${paths.length} stron bez błędów, wychodzenia poza ekran i zewnętrznych zapytań`, !bledy.length, bledy.slice(0, 8).join('\n     '));
  await ctx.close();
}
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage();
  const martwe = [];
  for (const l of linki) {
    const [sciezka, kotwica] = l.split('#');
    const res = await page.request.get(new URL(sciezka, URL_).href);
    if (!res.ok() || (kotwica && !(await res.text()).includes(`id="${kotwica}"`))) martwe.push(l);
  }
  check(`linki wewnętrzne: ${linki.size}`, !martwe.length, martwe.join(', '));
  await page.goto(new URL('/egipt/?utm_source=tiktok', URL_).href);
  check('baner zgody na podstronie: widoczny, znika po „Odrzucam”, bez cookies', await page.isVisible('#consent') && (await page.click('[data-consent=reject]'), !(await page.isVisible('#consent'))) && !(await ctx.cookies()).length);
  await page.goto(new URL('/rolki/?kierunek=japonia&utm_source=tiktok', URL_).href);
  const widac = () => page.locator('[data-wall] .reel:visible').count();
  const japonia = p.rolki.filter((r) => r.kraj === 'japonia');
  check('filtr z adresu', await widac() === japonia.length, String(await widac()));
  await page.selectOption('select[name=temat]', 'jedzenie');
  check('dwa filtry naraz i UTM zostaje w adresie', await widac() === japonia.filter((r) => r.temat === 'jedzenie').length && page.url().includes('utm_source=tiktok') && page.url().includes('temat=jedzenie'));
  await page.goto(new URL('/rolki/', URL_).href);
  await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 40)); } });
  await page.waitForLoadState('networkidle');
  const puste = await page.$$eval('.reel img', (is) => is.filter((i) => !i.naturalWidth).length);
  check('wszystkie okładki się wczytują', puste === 0, String(puste));
  // SEO: dane strukturalne, opis i adres kanoniczny na każdej podstronie, komplet w mapie strony, zdjęcia kierunków istnieją
  const mapa = await (await page.request.get(new URL('/sitemap.xml', URL_).href)).text();
  const seo = [];
  const opisy = new Set();
  for (const path of paths.slice(1)) {
    const html = await (await page.request.get(new URL(path, URL_).href)).text();
    const ld = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1] || '{}')['@graph'] || [];
    const opis = html.match(/<meta name="description" content="([^"]*)"/)?.[1] || '';
    if (!ld.some((x) => x['@type'] === 'BreadcrumbList') || !ld.some((x) => ['Article', 'CollectionPage'].includes(x['@type']))) seo.push(`${path} dane`);
    if (opis.length < 25 || opis.length > 170 || opisy.has(opis)) seo.push(`${path} opis (${opis.length})`);
    opisy.add(opis);
    if (!html.includes(`rel="canonical" href="https://www.kontekstownik.pl${path}"`) || !mapa.includes(`<loc>https://www.kontekstownik.pl${path}</loc>`)) seo.push(`${path} adres`);
  }
  for (const k of strony) for (const src of [k.strona.hero.src, k.strona.hero.maly, k.strona.hero.og, ...k.strona.ciekawostki.map((c) => c.foto.src)]) if (!(await page.request.get(new URL(src, URL_).href)).headers()['content-type']?.startsWith('image/')) seo.push(src);
  check('SEO podstron i zdjęcia kierunków', !seo.length, seo.slice(0, 8).join(', '));

  // Pomiar: po zgodzie kliknięcie w film wysyła platform_click z rolką i kierunkiem (Google zablokowany w teście)
  const zgoda = await browser.newContext();
  await zgoda.addInitScript(`localStorage.setItem('kontekstownik-consent', JSON.stringify({ v: 1, analytics: true }))`);
  await zgoda.route((u) => u.host !== new URL(URL_).host, (r) => r.abort());
  const z = await zgoda.newPage();
  await z.goto(new URL('/japonia/', URL_).href);
  await z.evaluate(() => { document.addEventListener('click', (e) => e.preventDefault()); document.querySelector('.feature .watch').click(); });
  const zdarzenie = await z.evaluate(() => (window.dataLayer || []).map((a) => [...a]).find((a) => a[0] === 'event' && a[1] === 'platform_click')?.[2]);
  check('kliknięcie w film jest mierzone po zgodzie', zdarzenie?.category === 'japonia' && zdarzenie?.placement === 'rolka' && Boolean(zdarzenie?.material_id), JSON.stringify(zdarzenie));

  const bezJs = await browser.newContext({ javaScriptEnabled: false });
  const q = await bezJs.newPage();
  await q.goto(new URL('/rolki/', URL_).href);
  check('bez JavaScriptu widać wszystkie rolki', await q.locator('.reel:visible').count() === p.rolki.length && !(await q.isVisible('[data-filters]')));
}
await browser.close();
process.exit(zle ? 1 : 0);
