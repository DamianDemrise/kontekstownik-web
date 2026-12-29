// Testy funkcjonalne na zbudowanej stronie: linki, klawiatura, focus, hover, reduced motion, brak JS.
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

const OUT = process.env.KX_SHOTS || 'docs/screenshots';
mkdirSync(OUT, { recursive: true });

const URL_ = process.argv[2] || 'http://localhost:4188/';
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const browser = await chromium.launch({ executablePath: CHROME, args: process.env.CHROME_ARGS ? [process.env.CHROME_ARGS] : [] });
const results = [];
const check = (name, ok, info = '') => results.push(`${ok ? 'ok  ' : 'FAIL'} ${name}${info ? ' – ' + info : ''}`);

let hasArchive = false;
let archivePaths = [];

const REJECTED = `localStorage.setItem('kontekstownik-consent', JSON.stringify({ v: 1, analytics: false }))`;
{
  const ctx0 = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  await ctx0.addInitScript(REJECTED);
  const page = await ctx0.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.goto(URL_, { waitUntil: 'networkidle' });
  const links = await page.$$eval('.travel-social a[data-platform]', (as) => as.map((a) => ({ href: a.href, target: a.target, rel: a.rel, name: a.getAttribute('aria-label') })));
  check('link YouTube', links[0]?.href === 'https://www.youtube.com/@kontekstowniktv' && links[0].target === '_blank' && links[0].rel === 'noopener noreferrer', links[0]?.href);
  check('link TikTok', links[1]?.href === 'https://www.tiktok.com/@kontekstownik' && links[1].target === '_blank' && links[1].rel === 'noopener noreferrer', links[1]?.href);
  check('nazwy dostępne', links.every((l) => l.name && l.name.length > 10));
  check('profil główny: dokładnie YouTube i TikTok', (await page.$$('.travel-social a[data-platform]')).length === 2);
  const home = await page.evaluate(() => ({
    heading: document.querySelector('h1')?.textContent,
    channels: [...document.querySelectorAll('.travel-channels a')].map(a => a.getAttribute('href')),
    mainOnly: !document.querySelector('.travel-cover [data-channel], .travel-cover a[href*="/kids/"], .travel-cover a[href*="/influ/"]'),
    topics: [...document.querySelectorAll('.travel-list h3')].map(h => h.textContent),
    refs: [...document.querySelectorAll('.travel-list a')].map(a => [a.hostname, a.target, a.rel]),
    nav: [...document.querySelectorAll('.journey a[href^="#"]')].every(a => document.querySelector(a.hash)),
    cards: [...document.querySelectorAll('.materials .card__main')].map(a => a.href),
    archived: document.querySelector('.materials__title')?.textContent,
    channelsAfter: document.querySelector('.travel-channels')?.getBoundingClientRect().top > innerHeight,
    height: document.querySelector('.travel-cover').getBoundingClientRect().height,
    viewport: innerHeight,
  }));
  check('okładka: tylko główny Kontekstownik', home.heading === 'Podróże z kontekstem' && home.mainOnly);
  check('działające odnośniki wewnętrzne', home.nav);
  hasArchive = home.cards.length > 0;
  if (!hasArchive) {
    check('główna PL: pełna okładka, pod nią portal', home.height >= home.viewport * .88 && await page.evaluate(() =>
      document.querySelectorAll('#najnowsze .reel').length === 6 && document.querySelectorAll('#najlepsze .reel').length === 6 && document.querySelectorAll('.place').length > 4));
  } else {
    check('stopka z odnośnikami do trzech kanałów', home.channelsAfter && home.channels.join() === '/,/kids/,/influ/');
    check('trzy wskazówki podróżnicze ze źródłami', home.topics.join() === 'Kanał Elbląski,Wenecja,Madera' &&
      home.refs.map(r => r[0]).join() === 'zegluga.com.pl,actv.avmspa.it,visitmadeira.com' &&
      home.refs.every(([,target,rel]) => target === '_blank' && rel === 'noopener noreferrer'));
    check('archiwum ma unikalne karty', home.archived === 'Archiwum Kontekstownika' && new Set(home.cards).size === home.cards.length);
  }
  // Nawigacja klawiaturą przez logo, menu i wybór języka.
  const beforeYoutube = await page.evaluate(() => [...document.querySelectorAll('a[href],button,input,select,textarea')].filter(e => e.getClientRects().length && !e.disabled).findIndex(e => e.matches('.travel-social a[data-platform="youtube"]')));
  for (let i = 0; i <= beforeYoutube; i++) await page.keyboard.press('Tab');
  const f1 = await page.evaluate(() => [document.activeElement.dataset.platform, getComputedStyle(document.activeElement).outlineStyle]);
  await page.keyboard.press('Tab');
  const f2 = await page.evaluate(() => document.activeElement.dataset.platform);
  check('Tab: nagłówek i język → YouTube → TikTok z widocznym focusem', f1[0] === 'youtube' && f1[1] === 'solid' && f2 === 'tiktok', `${f1.join('/')} → ${f2}`);
  if (!process.env.KX_SKIP_SHOTS) await page.screenshot({ path: `${OUT}/focus-keyboard-1366.png` });

  const before = await page.$eval('.travel-social a:first-child', (e) => getComputedStyle(e).borderTopColor);
  await page.hover('.travel-social a:first-child');
  await page.waitForTimeout(500);
  const after = await page.$eval('.travel-social a:first-child', (e) => getComputedStyle(e).borderTopColor);
  check('hover przycisku YouTube zmienia obramowanie', before !== after);
  if (!process.env.KX_SKIP_SHOTS) await page.screenshot({ path: `${OUT}/hover-youtube-1366.png` });

  check('okładka: panorama i nowy logotyp', await page.evaluate(() => {
    const art = document.querySelector('.travel-image');
    const logo = document.querySelector('.travel-logo');
    return art.naturalWidth >= 1200 && logo.alt === 'KONTEKSTOWNIK' && logo.src.endsWith('/brand/main/podroze-logo.svg');
  }));
  const missingImgs = await page.$$eval('img', (is) => is.filter((i) => { const r = i.getBoundingClientRect(); return r.height && r.top < innerHeight && r.bottom > 0 && (!i.complete || i.naturalWidth === 0); }).length); // karty na dalszych stronach są ukryte (lazy nie ruszy)
  check('brak brakujących grafik', missingImgs === 0);
  check('brak błędów JS/konsoli', errors.length === 0, errors.join(' | '));
  await ctx0.close();
}
{
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' });
  await ctx.addInitScript(REJECTED);
  const page = await ctx.newPage();
  await page.goto(URL_, { waitUntil: 'networkidle' });
  const anim = await page.evaluate(() => [...document.querySelectorAll('.travel-copy, .travel-path path')].map(e => getComputedStyle(e).animationName));
  check('reduced motion: tekst i trasa na mapie pozostają nieruchome', anim.length && anim.every(n => n === 'none'), anim.join(','));
  await ctx.close();
}
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto(URL_);
  const vis = await page.$eval('.travel-social a[data-platform="youtube"]', (e) => e.getBoundingClientRect().height >= 44);
  check('bez JavaScriptu przyciski działają', vis);
  check('bez JS dostępne są cztery profile, e-mail i wybór języka', await page.evaluate(() =>
    document.querySelectorAll('.travel-social a[href]').length === 5 && document.querySelectorAll('.lang a[href]').length === 2));
  if (hasArchive) check('bez JS dostępne są karty archiwum i trzy trasy', await page.evaluate(() =>
    document.querySelectorAll('.travel-list article a').length === 3 &&
    [...document.querySelectorAll('[data-mgrid] .card__main')].every(a => a.getClientRects().length)));
  await ctx.close();
}
// --- Zgoda i analityka. Nic nie trafia do GA: żądania /g/collect są blokowane, a sendBeacon podmieniony na zapis lokalny.
async function consentContext(viewport = { width: 1366, height: 768 }) {
  const ctx = await browser.newContext({ viewport });
  const log = { gtag: 0, hits: [] };
  await ctx.addInitScript(() => { navigator.sendBeacon = (url, data) => { (window.__beacons ||= []).push(url + '&' + (data || '')); return true; }; });
  await ctx.route(/\/g\/collect/, (r) => r.abort());
  ctx.on('request', (r) => { if (/\/g\/collect/.test(r.url())) log.hits.push(r.url() + '&' + (r.postData() || '')); });
  await ctx.route(/youtube\.com|tiktok\.com|instagram\.com|facebook\.com/, (r) => r.abort());
  ctx.on('request', (r) => { if (r.url().includes('googletagmanager.com/gtag/js')) log.gtag++; });
  return { ctx, log };
}
{
  const { ctx, log } = await consentContext();
  const page = await ctx.newPage();
  await page.goto(URL_, { waitUntil: 'networkidle' });
  check('baner zgody widoczny przy pierwszej wizycie', await page.isVisible('#consent'));
  check('przed zgodą brak gtag.js i cookies', log.gtag === 0 && (await ctx.cookies()).length === 0);
  if (!process.env.KX_SKIP_SHOTS) await page.screenshot({ path: `${OUT}/consent-banner-1366.png` });
  await page.click('[data-consent="reject"]');
  await page.waitForTimeout(800);
  check('Odrzucam: baner znika, nic się nie ładuje', !(await page.isVisible('#consent')) && log.gtag === 0);
  await page.reload({ waitUntil: 'networkidle' });
  check('Odrzucam: wybór zapamiętany po przeładowaniu', !(await page.isVisible('#consent')) && log.gtag === 0 && (await ctx.cookies()).length === 0);
  await ctx.close();
}
{
  const { ctx, log } = await consentContext();
  const page = await ctx.newPage();
  await page.goto(URL_, { waitUntil: 'networkidle' });
  await page.click('[data-consent="accept"]');
  await page.waitForTimeout(2500);
  const ga = (await ctx.cookies()).filter((c) => c.name.startsWith('_ga'));
  check('Akceptuję: gtag.js ładuje się, cookies _ga zapisane', log.gtag === 1 && ga.length >= 1, ga.map((c) => c.name).join(','));
  check('Akceptuję: page_view wysłany', log.hits.some((h) => /[?&]en=page_view/.test(h)));
  ctx.on('page', (p) => p.close().catch(() => {}));
  // GA4 łączy zdarzenia w paczki wysyłane z kilkusekundowym opóźnieniem
  await page.click('.travel-social a[data-platform="youtube"]');
  await page.waitForTimeout(7000);
  await page.click('.travel-social a[data-platform="tiktok"]');
  await page.waitForTimeout(7000);
  const beacons = await page.evaluate(() => window.__beacons || []);
  const pc = [...log.hits, ...beacons].filter((h) => /en=platform_click/.test(h));
  check('klik YouTube -> platform_click platform=youtube', pc.some((h) => /ep\.platform=youtube/.test(h)));
  check('klik TikTok -> platform_click platform=tiktok', pc.some((h) => /ep\.platform=tiktok/.test(h)));
  await page.reload({ waitUntil: 'networkidle' });
  check('Akceptuję: po przeładowaniu bez banera, analityka działa', !(await page.isVisible('#consent')) && log.gtag === 2);
  await page.click('[data-consent-open]');
  check('Ustawienia cookies otwierają baner', await page.isVisible('#consent'));
  await Promise.all([page.waitForNavigation(), page.click('[data-consent="reject"]')]);
  await page.waitForLoadState('networkidle');
  const left = (await ctx.cookies()).filter((c) => c.name.startsWith('_ga'));
  check('wycofanie zgody usuwa cookies _ga i wyłącza GA', left.length === 0 && log.gtag === 2, left.map((c) => c.name).join(','));
  await ctx.close();
}
{
  const { ctx } = await consentContext({ width: 390, height: 844 });
  const page = await ctx.newPage();
  await page.goto(URL_, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1200);
  const r = await page.evaluate(() => [...document.querySelectorAll('.consent__btn')].map((b) => b.getBoundingClientRect().height));
  check('baner na telefonie: przyciski ≥ 44 px', r.every((h) => h >= 44), r.join('/'));
  if (!process.env.KX_SKIP_SHOTS) await page.screenshot({ path: `${OUT}/consent-banner-390.png` });
  await page.goto(URL_ + 'polityka-prywatnosci/', { waitUntil: 'networkidle' });
  check('polityka prywatności: 200 i nagłówek', (await page.textContent('h1')).includes('Polityka prywatności'));
  if (!process.env.KX_SKIP_SHOTS) await page.screenshot({ path: `${OUT}/polityka-390.png`, fullPage: true });
  await ctx.close();
}
// --- Kanały dodatkowe: Facebook, Instagram, e-mail
{
  const { ctx, log } = await consentContext({ width: 1366, height: 768 });
  const page = await ctx.newPage();
  await page.goto(URL_, { waitUntil: 'networkidle' });
  const soc = await page.$$eval('.travel-social a[data-social]', (as) => as.map((a) => ({ n: a.dataset.social, href: a.href, t: a.target, rel: a.rel, name: a.getAttribute('aria-label'), h: a.getBoundingClientRect().height })));
  check('kanały: Facebook, Instagram, e-mail', soc.map((x) => x.n).join() === 'instagram,facebook,email', soc.map((x) => x.href).join(' '));
  check('kanały: FB/IG w nowej karcie z noopener, mailto do kontekstownik@gmail.com',
    soc.filter((x) => x.n !== 'email').every((x) => x.t === '_blank' && x.rel === 'noopener noreferrer') && soc.find((x) => x.n === 'email').href === 'mailto:kontekstownik@gmail.com');
  check('kanały: nazwy dostępne i cel dotykowy ≥ 44 px', soc.every((x) => x.name && x.h >= 44));
  await page.click('[data-consent="accept"]');
  await page.waitForTimeout(2500);
  ctx.on('page', (p) => p.close().catch(() => {}));
  await page.click('.travel-social a[data-social="instagram"]');
  await page.waitForTimeout(7000);
  const beacons = await page.evaluate(() => window.__beacons || []);
  const all = [...log.hits, ...beacons];
  check('klik Instagram -> social_click (nie platform_click)', all.some((h) => /en=social_click/.test(h) && /ep\.network=instagram/.test(h)) && !all.some((h) => /en=platform_click/.test(h)));
  await ctx.close();
}
// --- Sekcja materiałów (tylko gdy build ma opublikowane materiały, np. `npm run build:przyklad`)
{
  const { ctx, log } = await consentContext({ width: 1366, height: 768 });
  const page = await ctx.newPage();
  await page.goto(URL_, { waitUntil: 'networkidle' });
  const sitemap = await (await page.request.get(new URL('sitemap.xml', URL_).href)).text();
  archivePaths = [...sitemap.matchAll(/<loc>https:\/\/www\.kontekstownik\.pl(\/(?:materialy|en\/materials)\/[a-z0-9-]+\/)<\/loc>/g)].map(m => m[1]);
  const n = await page.$$eval('.materials .card', (c) => c.length);
  if (!n) {
    check('okładka nie pokazuje sekcji filmów ani paska archiwum', !(await page.$('#materialy')) && !(await page.$('[data-new-pill]')));
  } else {
    const info = await page.evaluate(() => ({
      embeds: document.querySelectorAll('iframe, video, embed, object').length,
      bad: [...document.querySelectorAll('.materials a[data-platform]')].filter((a) => a.target !== '_blank' || a.rel !== 'noopener noreferrer' || !/^https:\/\/(www\.youtube\.com|youtu\.be|youtube\.com|www\.tiktok\.com)\//.test(a.href)).length,
      pages: [...document.querySelectorAll('.card__main')].map((a) => new URL(a.href).pathname),
      imgs: [...document.querySelectorAll('.card__cover img')].map((i) => [i.getAttribute('width'), i.getAttribute('loading'), i.srcset.split(',').length]),
      names: [...document.querySelectorAll('.materials a')].map((a) => a.textContent.replace(/\s+/g, ' ').trim()),
    }));
    check(`materiały: ${n} kart, zero odtwarzaczy na stronie`, info.embeds === 0);
    check('materiały: przyciski prowadzą do konkretnych filmów, nowa karta, noopener', info.bad === 0);
    check('materiały: okładka i tytuł karty prowadzą do podstrony', info.pages.every((x) => /^\/materialy\/[a-z0-9-]+\/$/.test(x)));
    check('materiały: okładki lazy, wymiary, srcset 3 szer.', info.imgs.every(([w, l, s]) => w === '1920' && l === 'lazy' && s === 3));
    check('materiały: linki mają nazwę z tytułem lub platformą', info.names.every((t) => t.length > 12));
    // Pasek „Archiwum”: czeka na decyzję o cookies, potem pojawia się; klik przewija do sekcji i znika
    await page.waitForTimeout(1800);
    check('pasek ukryty, dopóki widać baner zgody', await page.$eval('[data-new-pill]', (p) => p.hidden));
    await page.click('[data-consent="reject"]');
    await page.waitForTimeout(800);
    check('pasek nie zasłania hero: ukryty, dopóki widać okładkę', await page.$eval('[data-new-pill]', (p) => p.hidden));
    await page.evaluate(() => window.scrollTo(0, document.querySelector('.travel-cover').getBoundingClientRect().bottom + scrollY + 40));
    await page.waitForTimeout(1200);
    check('pasek „Archiwum” pojawia się po przewinięciu poza hero', await page.isVisible('[data-new-pill]'));
    if (!process.env.KX_SKIP_SHOTS) await page.screenshot({ path: `${OUT}/archiwum-pasek-1366.png` });
    await page.click('[data-new-pill-link]');
    // Płynne przewijanie i obrazy lazy mogą kończyć się w różnych klatkach.
    await page.waitForFunction(() => document.querySelector('[data-new-pill]').hidden &&
      Math.abs(document.getElementById('materialy').getBoundingClientRect().top) < 40, null, {timeout: 6500});
    const after = await page.evaluate(() => ({ top: document.getElementById('materialy').getBoundingClientRect().top, hidden: document.querySelector('[data-new-pill]').hidden }));
    check('klik paska przewija do materiałów i chowa pasek', Math.abs(after.top) < 40 && after.hidden);
    await page.waitForFunction(() => [...document.querySelectorAll('.card__cover img')].every(i =>
      !i.getClientRects().length || i.complete), null, {timeout: 6500});
    const broken = await page.$$eval('.card__cover img', (is) => is.filter((i) => i.getClientRects().length && (!i.complete || !i.naturalWidth)).length);
    check('materiały: okładki się wczytują', broken === 0);
    await page.click('[data-consent-open]');
    await page.click('[data-consent="accept"]');
    await page.waitForTimeout(2500);
    ctx.on('page', (p) => p.close().catch(() => {}));
    // Tagi i sortowanie
    {
      const t = await page.evaluate(() => ({
        visible: !document.querySelector('[data-mtools]').hidden,
        chips: [...document.querySelectorAll('[data-filter]')].map((b) => b.dataset.filter),
        cats: [...new Set([...document.querySelectorAll('[data-mgrid] > li')].map((li) => li.dataset.category))],
      }));
      check('tagi: pasek widoczny, „Wszystkie” + tylko kategorie z materiałami', t.visible && t.chips[0] === 'all' && t.chips.slice(1).sort().join() === t.cats.sort().join(), t.chips.join(','));
      if (t.chips.length > 2) {
        await page.click(`[data-filter="${t.chips[1]}"]`);
        const f = await page.evaluate((c) => { const all = [...document.querySelectorAll('[data-mgrid] > li')]; const visible = all.filter(li => !li.hidden); return visible.length > 0 && visible.every(li => li.dataset.category === c) && all.filter(li => li.dataset.category !== c).every(li => li.hidden); }, t.chips[1]);
        check('tagi: filtr pokazuje tylko wybraną kategorię', f);
        await page.click('[data-filter="all"]');
      }
      const before = await page.$$eval('[data-mgrid] > li', (l) => l.map((x) => x.dataset.date));
      await page.click('[data-sort="oldest"]');
      const after = await page.$$eval('[data-mgrid] > li', (l) => l.map((x) => x.dataset.date));
      check('sortowanie: Najstarsze odwraca kolejność, Najnowsze przywraca', after.join() === [...before].sort().join());
      await page.click('[data-sort="newest"]');
      // „Masz temat?”: wysyłka do Formularza Google przechwycona (nic nie trafia do arkusza)
      const posts = [];
      await page.route(/docs\.google\.com\/forms\/.*\/formResponse/, (r) => { posts.push(r.request().postData()); r.fulfill({ status: 200, body: 'ok' }); });
      const form = '.materials [data-topic-form]';
      await page.fill(`${form} input[name^="entry."]`, 'ab');
      await page.click(`${form} button[type="submit"]`);
      const short = await page.textContent(`${form} [data-topic-status]`);
      await page.fill(`${form} input[name^="entry."]`, 'Skąd biorą się ceny prądu?');
      const counter = await page.textContent(`${form} [data-topic-count]`);
      await page.click(`${form} button[type="submit"]`);
      await page.waitForTimeout(800);
      const ok = await page.$eval(`${form} [data-topic-status]`, (e) => [e.textContent, e.dataset.state]);
      const body = new URLSearchParams(posts[0] || '');
      check('temat: za krótki tekst nie jest wysyłany', /więcej|more/.test(short) && posts.length === 1);
      check('temat: wysyła tylko treść (jedno pole entry.*), licznik znaków', [...body.keys()].length === 1 && /^entry\.\d+$/.test([...body.keys()][0]) && body.get([...body.keys()][0]) === 'Skąd biorą się ceny prądu?' && counter === '26/100');
      check('temat: komunikat podziękowania, pole wyczyszczone', ok[1] === 'ok' && (await page.inputValue(`${form} input[name^="entry."]`)) === '');
      await page.fill(`${form} input[name^="entry."]`, 'Drugi temat od razu');
      await page.click(`${form} button[type="submit"]`);
      await page.waitForTimeout(400);
      check('temat: limit – drugi temat w ciągu minuty zablokowany', posts.length === 1 && (await page.$eval(`${form} [data-topic-status]`, (e) => e.dataset.state)) === 'err');
      check('temat: maxlength 100, brak pola e-mail', (await page.$eval(`${form} input[name^="entry."]`, (i) => i.maxLength)) === 100 && !(await page.$(`${form} input[type="email"]`)));
      await page.unroute(/docs\.google\.com/);
    }
    const first = await page.$eval('.card .watch-link--tt', (a) => a.dataset.material);
    await page.click('.card .watch-link--tt');
    await page.waitForTimeout(7000);
    const beacons = await page.evaluate(() => window.__beacons || []);
    const hit = [...log.hits, ...beacons].find((h) => /en=platform_click/.test(h) && h.includes('placement=material'));
    check('klik w karcie -> platform_click z material_id i kategorią', !!hit && hit.includes(`ep.material_id=${first}`) && /ep\.category=/.test(hit));
    // Zamknięcie paska krzyżykiem pamiętane do końca wizyty (osobny kontekst ze zgodą zapisaną, baner nie blokuje)
    const ctx2 = await browser.newContext({ viewport: { width: 390, height: 844 } });
    await ctx2.addInitScript(REJECTED);
    const p2 = await ctx2.newPage();
    await p2.goto(URL_, { waitUntil: 'networkidle' });
    await p2.waitForTimeout(1800);
    check('telefon: pasek nie zasłania okładki', await p2.$eval('[data-new-pill]', (p) => p.hidden));
    await p2.evaluate(() => window.scrollTo(0, document.querySelector('.travel-cover').getBoundingClientRect().bottom + scrollY + 40));
    await p2.waitForTimeout(1200);
    await p2.click('[data-new-pill-close]');
    await p2.waitForTimeout(600);
    await p2.reload({ waitUntil: 'networkidle' });
    await p2.waitForTimeout(1800);
    check('zamknięty pasek nie wraca w tej samej wizycie', !(await p2.isVisible('[data-new-pill]')));
    await ctx2.close();
  }
  await ctx.close();
}
// Bezpośrednie adresy starszych materiałów działają też po ukryciu listy na głównej.
const plExample = archivePaths.find(p => p.startsWith('/materialy/'));
if (plExample) {
  const sub = new URL(plExample, URL_).href;
  const spCtx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  await spCtx.addInitScript(REJECTED);
  const sp = await spCtx.newPage();
  const errs = [];
  sp.on('pageerror', (e) => errs.push(e.message));
  sp.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  const resp = await sp.goto(sub, { waitUntil: 'networkidle' });
  const d = await sp.evaluate(() => {
    const meta = (n) => document.querySelector(`meta[property="${n}"], meta[name="${n}"]`)?.content;
    let ld = null;
    try { ld = JSON.parse(document.querySelector('script[type="application/ld+json"]').textContent); } catch { /* błąd = test nie przejdzie */ }
    return {
      canonical: document.querySelector('link[rel=canonical]')?.href, title: document.title, h1: document.querySelectorAll('h1').length,
      og: meta('og:image'), ogType: meta('og:type'), desc: meta('description'),
      ld: ld?.['@graph']?.map((x) => x['@type']).join(','),
      embeds: document.querySelectorAll('iframe, video, embed, object').length,
      ctas: [...document.querySelectorAll('.mp-watch a[data-platform]')].map((a) => [a.dataset.platform, a.target, a.rel, a.dataset.placement]),
      sources: [...document.querySelectorAll('.mp-sources a')].every((a) => a.target === '_blank' && a.rel === 'noopener noreferrer' && a.href.startsWith('https://')),
      hscroll: document.documentElement.scrollWidth > innerWidth,
      coverEager: document.querySelector('.mp-cover img')?.getAttribute('fetchpriority') === 'high',
    };
  });
  check('podstrona: 200, jeden h1, opis, brak błędów JS', resp.status() === 200 && d.h1 === 1 && !!d.desc && errs.length === 0, errs.join('|'));
  check('podstrona: canonical na adres podstrony', d.canonical === `https://www.kontekstownik.pl${new URL(sub).pathname}`, d.canonical);
  check('podstrona: Open Graph article z własną grafiką', d.ogType === 'article' && /\/okladki\/.+-og\.jpg$/.test(d.og || ''), d.og);
  check('podstrona: dane strukturalne Article + BreadcrumbList', d.ld === 'Article,BreadcrumbList', d.ld);
  check('podstrona: zero odtwarzaczy, przyciski platform w nowej karcie', d.embeds === 0 && d.ctas.length >= 1 && d.ctas.every(([, t, r, pl]) => t === '_blank' && r === 'noopener noreferrer' && pl === 'podstrona'));
  check('podstrona: źródła jako bezpieczne linki https', d.sources);
  check('podstrona: okładka ładowana priorytetowo, bez poziomego przewijania', d.coverEager && !d.hscroll);
  const og = await sp.request.get(new URL(new URL(d.og).pathname, URL_).href);
  const ogBuf = await og.body();
  check('podstrona: grafika OG istnieje (JPEG)', og.status() === 200 && ogBuf[0] === 0xff && ogBuf[1] === 0xd8);
  await spCtx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(URL_).origin });
  await sp.evaluate(() => { delete Navigator.prototype.share; });
  await sp.click('[data-share]');
  await sp.waitForTimeout(400);
  check('podstrona: Udostępnij kopiuje link', (await sp.textContent('.mp-share__status')).includes('skopiowany'));
  // Ocena „Czy pomógł?” – wysyłka przechwycona
  const ratePosts = [];
  await sp.route(/docs\.google\.com\/forms\/.*\/formResponse/, (r) => { ratePosts.push(r.request().postData()); r.fulfill({ status: 200, body: 'ok' }); });
  await sp.click('[data-rate="tak"]');
  await sp.waitForTimeout(700);
  const rb = new URLSearchParams(ratePosts[0] || '');
  const vals = [...rb.values()];
  check('ocena: wysyła tylko id materiału i „tak (pl)”, podziękowanie', ratePosts.length === 1 && [...rb.keys()].length === 2 && vals.includes('tak (pl)') && (await sp.textContent('[data-rate-status]')).includes('Dziękujemy'), vals.join(' | '));
  await sp.reload({ waitUntil: 'networkidle' });
  check('ocena: po przeładowaniu zablokowana, bez ponownej wysyłki', ratePosts.length === 1 && (await sp.$eval('[data-rate="tak"]', (b) => b.disabled && b.getAttribute('aria-pressed') === 'true')));
  const extras = await sp.evaluate(() => ({
    points: document.querySelectorAll('.mp-points li').length,
    transcript: document.querySelectorAll('.mp-transcript__body p').length,
    transcriptClosed: document.querySelector('.mp-transcript') ? !document.querySelector('.mp-transcript').open : true,
    moreTitle: document.querySelector('.mp-more .materials__title')?.textContent || '',
  }));
  check('podstrona: „W skrócie” 2–5 punktów i tekst filmu zwinięty (jeśli w danych)', (extras.points === 0 || (extras.points >= 2 && extras.points <= 5)) && extras.transcriptClosed, `punkty ${extras.points}, akapity ${extras.transcript}`);
  check('podstrona: sekcja powiązanych (jeśli są inne materiały)', !extras.moreTitle || /Ten temat w innych|Więcej materiałów/.test(extras.moreTitle), extras.moreTitle);
  const tl = await sp.$$eval('.mp-timeline li', (l) => l.length);
  const hasTl = await sp.evaluate(() => !!document.querySelector('.mp-timeline'));
  check('podstrona: oś czasu (jeśli w danych) + pole „Masz temat?”', (!hasTl || tl >= 2) && !!(await sp.$('[data-topic-form]')), `wydarzeń: ${tl}`);
  await spCtx.close();
}
// --- Wersja angielska: język, hreflang, przełącznik, zgodność struktury z PL, brak polskich resztek
{
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(e.message));
  const scan = () => page.evaluate(() => ({
    lang: document.documentElement.lang,
    canonical: document.querySelector('link[rel=canonical]')?.href,
    alt: Object.fromEntries([...document.querySelectorAll('link[rel=alternate][hreflang]')].map((l) => [l.hreflang, l.href])),
    current: document.querySelector('.lang a[aria-current="page"]')?.textContent,
    other: [...document.querySelectorAll('.lang a:not([aria-current])')].map((a) => new URL(a.href).pathname),
    platforms: document.querySelectorAll('.travel-social a[data-platform]').length,
    socials: document.querySelectorAll('.travel-social a[data-social]').length,
    topics: [...document.querySelectorAll('.travel-list h3')].map((x) => x.textContent),
    archiveLink: document.querySelector('.travel-archive-pl')?.getAttribute('href'),
    profiles: [...document.querySelectorAll('.travel-social a')].map(a => a.href),
    heading: document.querySelector('h1')?.textContent,
    hasContent: !!document.querySelector('.travel-channels, .travel-notes, #materialy, [data-topic-form], [data-new-pill], .journey a[href^="#"]'),
    cards: [...document.querySelectorAll('.card__main')].map((a) => new URL(a.href).pathname),
    privacy: document.querySelector('.legal a') ? new URL(document.querySelector('.legal a').href).pathname : null,
    consent: document.querySelector('.consent__title')?.textContent,
    text: document.body.innerText,
  }));
  await page.goto(URL_, { waitUntil: 'networkidle' });
  const pl = await scan();
  await page.goto(new URL('en/', URL_).href, { waitUntil: 'networkidle' });
  const en = await scan();
  const S = 'https://www.kontekstownik.pl';
  check('EN: lang="en", canonical /en/', en.lang === 'en' && en.canonical === `${S}/en/`, en.canonical);
  check('hreflang PL↔EN wzajemne + x-default', pl.alt.en === `${S}/en/` && en.alt.pl === `${S}/` && pl.alt['x-default'] === `${S}/` && en.alt['x-default'] === `${S}/`);
  check('przełącznik: PL→/en/, EN→/', pl.current === 'PL' && pl.other.join() === '/en/' && en.current === 'EN' && en.other.join() === '/');
  check('EN i PL mają te same cztery profile i e-mail', en.platforms === 2 && en.socials === 3 && en.profiles.join() === pl.profiles.join());
  check('EN: nagłówek, baner i polityka po angielsku', en.heading === 'Travel in context' && en.consent === 'Your privacy' && en.privacy === '/en/privacy-policy/');
  if (hasArchive) {
    check('EN: trasy po angielsku', en.topics.join() === 'Elbląg Canal,Venice,Madeira');
    check('EN prowadzi do całości archiwum PL', en.archiveLink === '/#materialy');
  } else {
    check('EN: tylko okładka bez dodatkowych sekcji i pustych odnośników', !en.hasContent);
  }
  const leftovers = ['Oglądaj', 'Wyjaśniamy', 'Polityka prywatności', 'Ustawienia cookies', 'Najnowsze', 'Obejrzyj', 'Odrzucam', 'Akceptuję'].filter((w) => en.text.includes(w));
  check('EN: brak polskich tekstów interfejsu', leftovers.length === 0, leftovers.join(','));
  check('EN: informacja, że filmy są po polsku', /Videos in Polish/i.test(en.text));
  // Po angielsku są tylko materiały z tłumaczeniem (pole en), więc EN może mieć mniej kart niż PL
  const enExample = archivePaths.find(p => p.startsWith('/en/materials/'));
  if (enExample) {
    if (hasArchive) check('EN: karty prowadzą do /en/materials/…', en.cards.every((x) => x.startsWith('/en/materials/')), en.cards.join(' '));
    await page.goto(new URL(enExample, URL_).href, { waitUntil: 'networkidle' });
    const sub = await scan();
    const og = await page.$eval('meta[property="og:locale"]', (m) => m.content);
    check('EN podstrona: lang en, hreflang do PL, og:locale en_GB', sub.lang === 'en' && sub.alt.pl?.startsWith(`${S}/materialy/`) && sub.alt.en === `${S}${enExample}` && og === 'en_GB');
    check('EN podstrona: przełącznik prowadzi do polskiej podstrony', sub.other.length === 1 && `${S}${sub.other[0]}` === sub.alt.pl);
    check('EN podstrona: dopisek, że film jest po polsku, przyciski Watch on', /The video is in Polish/.test(sub.text) && /Watch on YouTube/.test(sub.text));
  }
  await page.goto(new URL('en/privacy-policy/', URL_).href, { waitUntil: 'networkidle' });
  const pp = await scan();
  check('EN polityka: lang en, hreflang do polskiej, odesłanie do wersji PL jako wiążącej', pp.lang === 'en' && pp.alt.pl === `${S}/polityka-prywatnosci/` && /Polish version prevails/.test(pp.text));
  check('EN: brak błędów JS', errs.length === 0, errs.join('|'));
  await ctx.close();
}
{ // wszystkie obrazy (także lazy) na stronie głównej i podstronach marek ładują się po przewinięciu
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.addInitScript(REJECTED);
  const page = await ctx.newPage();
  for (const path of ['', 'kids/', 'influ/']) {
    await page.goto(new URL(path, URL_).href, { waitUntil: 'networkidle' });
    await page.evaluate(async () => { for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight / 2) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 120)); } });
    await page.waitForTimeout(800);
    const broken = await page.$$eval('img', (is) => is.filter((i) => i.getBoundingClientRect().width > 0 && (!i.complete || i.naturalWidth === 0)).map((i) => i.getAttribute('src')));
    check(`/${path}: wszystkie widoczne obrazy po przewinięciu załadowane (okładki Kids, Influ, materiały)`, broken.length === 0, broken.join(', '));
  }
  await ctx.close();
}
if (hasArchive) { // formularz tematu: wybór kanału (tylko z JS), limit 100 znaków liczony z prefiksem, cele dotykowe
  const noJs = await browser.newContext({ viewport: { width: 390, height: 844 }, javaScriptEnabled: false });
  const p0 = await noJs.newPage();
  await p0.goto(URL_);
  check('formularz bez JS: wybór kanału ukryty (temat idzie do Kontekstownika jak dotąd)', await p0.$eval('[data-topic-channels]', (e) => !e.offsetParent));
  await noJs.close();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.addInitScript(REJECTED);
  const page = await ctx.newPage();
  await page.goto(URL_, { waitUntil: 'networkidle' });
  const sizes = await page.$$eval('.topic-form__channel span', (els) => els.map((e) => Math.round(e.getBoundingClientRect().height)));
  check('formularz z JS: trzy kanały, cele ≥ 44 px', sizes.length === 3 && sizes.every((h) => h >= 44), sizes.join('/'));
  await page.fill('.topic-form__input', 'x'.repeat(100));
  check('Kontekstownik: limit 100 znaków', await page.$eval('.topic-form__input', (e) => e.value.length === 100 && e.maxLength === 100));
  await page.click('.topic-form__channel--kids');
  check('Kids: prefiks „[Kids] ” wlicza się do limitu (93), nadmiar ucięty, licznik zgodny', await page.evaluate(() => {
    const i = document.querySelector('.topic-form__input');
    return i.maxLength === 93 && i.value.length === 93 && document.querySelector('[data-topic-count]').textContent === '93/93';
  }));
  await page.click('.topic-form__channel--influ');
  check('Influ: limit 92 („[Influ] ”)', await page.$eval('.topic-form__input', (e) => e.maxLength === 92 && e.value.length === 92));
  await ctx.close();
}
await browser.close();
console.log(results.join('\n'));
process.exit(results.some((r) => r.startsWith('FAIL')) ? 1 : 0);
