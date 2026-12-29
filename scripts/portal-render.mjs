// HTML portalu podróżniczego (PL): sekcje strony głównej, spis rolek, strona rolki i strona kierunku.
// Dane: scripts/rolki.mjs. Wszystkie strony działają bez JavaScriptu; skrypt dokłada tylko filtry.
import { TEMATY } from './rolki.mjs';

const SITE = 'https://www.kontekstownik.pl';
const YT = 'https://www.youtube.com/@kontekstowniktv';
const NOWA = 'target="_blank" rel="noopener noreferrer"';
const SR = '<span class="visually-hidden"> (otwiera się w nowej karcie)</span>';
const esc = (s) => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const dzien = (iso) => new Date(iso).toLocaleDateString('pl-PL', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Warsaw' });
const ileRolek = (n) => `${n} ${n === 1 ? 'rolka' : n % 10 >= 2 && n % 10 <= 4 && !(n % 100 >= 12 && n % 100 <= 14) ? 'rolki' : 'rolek'}`;
const host = (url) => new URL(url).hostname.replace(/^www\./, '');
const PLAY = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M7 4.5v15l13-7.5z"/></svg>';
const filtr = (k) => (k.strona ? `/${k.id}/` : `/rolki/?kierunek=${k.id}`);

// Link w kadrze od razu na stronę rolki u nas; film otwiera się stamtąd na YouTube (bez odtwarzacza, patrz CLAUDE.md).
function karta(r, { numer, h = 'h3' } = {}) {
  return `<article class="reel" data-kraj="${r.kraj || ''}" data-temat="${r.temat || ''}">
    <a href="${r.path}">
      <span class="reel__cover"><img src="${r.okladka}" width="480" height="854" alt="" loading="lazy" decoding="async">${numer ? `<span class="reel__no" aria-hidden="true">${numer}</span>` : ''}<span class="reel__play">${PLAY}</span></span>
      <span class="reel__place">${esc(r.miejsce)}</span>
      <${h} class="reel__title">${esc(r.tytul)}</${h}>
    </a></article>`;
}

const naglowek = (id, tytul, akcent, link = '') => `<div class="part__head"><h2 id="${id}">${tytul} <em>${akcent}</em></h2>${link}</div>`;

export function renderHomeSections(p) {
  const egipt = p.kierunki.find((k) => k.id === 'egipt');
  const inne = p.kierunki.filter((k) => k !== egipt && k.rolki.length >= 2).sort((a, b) => b.rolki.length - a.rolki.length).slice(0, 8);
  const okl = (k) => p.rolki.find((r) => r.id === k.okladka)?.okladka || k.rolki[0].okladka;
  return `<section class="part part--paper" id="najnowsze" aria-labelledby="h-najnowsze"><div class="travel-wrap">
      ${naglowek('h-najnowsze', 'Najnowsze', 'rolki', '<a class="more" href="/rolki/">Wszystkie rolki</a>')}
      <p class="part__lead">Przychodzisz z filmu? Tu znajdziesz całą historię i źródła.</p>
      <div class="rail">${p.rolki.slice(0, 6).map((r) => karta(r)).join('')}</div>
    </div></section>
    <section class="part part--ink" id="kierunki" aria-labelledby="h-kierunki"><div class="travel-wrap">
      ${naglowek('h-kierunki', 'Ciekawe', 'kierunki')}
      <div class="places">
        <a class="place place--big" href="/${egipt.id}/"><img src="${egipt.strona.hero.maly}" width="960" height="638" alt="" loading="lazy">
          <span class="place__text"><strong>${egipt.nazwa}</strong><span>${esc(egipt.zajawka)}</span></span></a>
        ${inne.map((k) => `<a class="place" href="${filtr(k)}"><img src="${okl(k)}" width="480" height="854" alt="" loading="lazy"${k.kadr ? ` style="object-position:${k.kadr}"` : ''}>
          <span class="place__text"><strong>${k.nazwa}</strong><span>${ileRolek(k.rolki.length)}</span></span></a>`).join('')}
      </div>
    </div></section>
    <section class="part part--paper" id="najlepsze" aria-labelledby="h-najlepsze"><div class="travel-wrap">
      ${naglowek('h-najlepsze', 'Najchętniej', 'oglądane')}
      <p class="part__lead">Kolejność według wyświetleń na YouTube, stan na ${dzien(p.odczyt)}.</p>
      <div class="rail">${p.top.slice(0, 6).map((r, i) => karta(r, { numer: i + 1 })).join('')}</div>
    </div></section>
    <section class="part part--ink part--topics" aria-labelledby="h-tematy"><div class="travel-wrap">
      ${naglowek('h-tematy', 'Czego chcesz się', 'dowiedzieć?')}
      <ul class="themes">${Object.entries(TEMATY).map(([id, nazwa]) => `<li><a href="/rolki/?temat=${id}">${nazwa}<span>${ileRolek(p.rolki.filter((r) => r.temat === id).length)}</span></a></li>`).join('')}</ul>
    </div></section>`;
}

// Wspólna powłoka podstron. Stopka i baner zgody pochodzą z index.html, żeby istniały w jednym miejscu.
// dane = lista obiektów schema.org; okruszki dostaje każda podstrona.
const ORG = { '@type': 'Organization', '@id': `${SITE}/#organization`, name: 'KONTEKSTOWNIK', url: `${SITE}/` };
const okruszkiLd = (lista) => ({ '@type': 'BreadcrumbList', itemListElement: [['Start', '/'], ...lista].map(([name, u], i) => ({ '@type': 'ListItem', position: i + 1, name, item: `${SITE}${u}` })) });
const ldJson = (dane) => JSON.stringify({ '@context': 'https://schema.org', '@graph': dane }).replaceAll('<', '\\u003c');

function strona(szablon, { path, title, desc, tresc, dane, og = '/brand/main/og-podroze.jpg' }) {
  const stopka = szablon.slice(szablon.indexOf('  <footer class="legal">')).replace('class="legal"', 'class="legal legal--static"');
  return `<!doctype html>
<html lang="pl">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(desc)}">
  <link rel="canonical" href="${SITE}${path}">
  <meta name="theme-color" content="#062733">
  <meta property="og:type" content="article">
  <meta property="og:locale" content="pl_PL">
  <meta property="og:site_name" content="KONTEKSTOWNIK">
  <meta property="og:url" content="${SITE}${path}">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(desc)}">
  <meta property="og:image" content="${SITE}${og}">
  <link rel="icon" href="/brand/main/podroze-k.svg" type="image/svg+xml">
  <link rel="apple-touch-icon" href="/brand/main/podroze-180.png">
  <link rel="manifest" href="/brand/main/podroze.webmanifest">
  <link rel="preload" href="/fonts/montserrat-latin-v2.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="/fonts/montserrat-latin-ext-v2.woff2" as="font" type="font/woff2" crossorigin>
  <script type="application/ld+json">${ldJson(dane)}</script>
  <script type="module" src="/src/scripts/portal.js"></script>
</head>
<body class="portal">
  <header class="bar"><div class="travel-wrap">
    <a href="/"><img src="/brand/main/podroze-logo.svg" width="1160" height="124" alt="KONTEKSTOWNIK, strona główna"></a>
    <nav aria-label="Menu"><a href="/#kierunki">Kierunki</a><a href="/rolki/"${path === '/rolki/' ? ' aria-current="page"' : ''}>Rolki</a></nav>
  </div></header>
  <main class="journey">${tresc}</main>
${stopka}`;
}

const zrodla = (lista) => lista.map((z) => (z.url ? `<a href="${esc(z.url)}" ${NOWA}>${esc(z.nazwa || host(z.url))}${SR}</a>` : esc(z.nazwa))).join(', ');
const zLinkami = (t) => esc(t).replace(/https?:\/\/[^\s|)]+/g, (u) => `<a href="${u}" ${NOWA}>${host(u.replaceAll('&amp;', '&'))}${SR}</a>`);
const przyciskFilmu = (r, tekst = 'Obejrzyj na YouTube') =>
  `<a class="watch" href="${r.url}" ${NOWA} data-platform="youtube" data-placement="rolka" data-material="${r.id}" data-category="${r.kraj || 'inne'}">${PLAY}${tekst}${SR}</a>`;
const okruszki = (...x) => `<nav class="crumbs" aria-label="Okruszki"><a href="/">Start</a>${x.map(([t, u]) => `<span aria-hidden="true">/</span>${u ? `<a href="${u}">${esc(t)}</a>` : `<span aria-current="page">${esc(t)}</span>`}`).join('')}</nav>`;

const opisRolki = (r) => r.rozwiniecie?.sekcje[0].tekst || r.historia.join(' ');
// Opis do wyszukiwarki: całe słowa, do 155 znaków.
const skrot = (t) => (t.length <= 155 ? t : `${t.slice(0, 154).replace(/\s+\S*$/, '').replace(/[,.;:]$/, '')}…`);

function renderRolka(szablon, p, r) {
  const kierunek = p.kierunki.find((k) => k.id === r.kraj);
  const podobne = [...new Set([...p.rolki.filter((x) => r.kraj && x.kraj === r.kraj), ...p.rolki.filter((x) => r.temat && x.temat === r.temat), ...p.rolki])]
    .filter((x) => x.id !== r.id).slice(0, 4);
  const roz = r.rozwiniecie;
  const lista = [...r.zrodla, ...(r.blog?.zrodla || [])].filter((z, i, t) => t.findIndex((x) => (x.url || x.nazwa) === (z.url || z.nazwa)) === i);
  const wszystkieZrodla = roz || !lista.length ? '' : `<p class="sources"><strong>Źródła:</strong> ${zrodla(lista)}</p>`;
  return strona(szablon, {
    path: r.path, title: `${r.tytul} | KONTEKSTOWNIK`, desc: skrot(opisRolki(r)) || r.tytul,
    dane: [{
      '@type': 'Article', headline: r.tytul, description: skrot(opisRolki(r)) || r.tytul, inLanguage: 'pl-PL', datePublished: r.data,
      mainEntityOfPage: `${SITE}${r.path}`, image: `${SITE}${r.okladka}`, author: ORG, publisher: ORG,
      ...(r.miejsce ? { contentLocation: { '@type': 'Place', name: r.miejsce } } : {}),
      video: { '@type': 'VideoObject', name: r.tytul, description: opisRolki(r) || r.tytul, thumbnailUrl: `${SITE}${r.okladka}`, uploadDate: r.data, url: r.url, embedUrl: `https://www.youtube.com/embed/${r.id}` },
    }, okruszkiLd([['Rolki', '/rolki/'], [r.tytul, r.path]])],
    tresc: `<article class="part part--paper story"><div class="travel-wrap">
      ${okruszki(['Rolki', '/rolki/'], [r.miejsce || r.tytul])}
      <div class="story__grid">
        <a class="story__cover" href="${r.url}" ${NOWA} data-platform="youtube" data-placement="okladka" data-material="${r.id}" data-category="${r.kraj || 'inne'}"><img src="${r.okladka}" width="480" height="854" alt=""><span class="reel__play">${PLAY}</span><span class="visually-hidden">Obejrzyj rolkę na YouTube (otwiera się w nowej karcie)</span></a>
        <div class="story__text">
          <p class="kicker">${esc(r.miejsce)}</p>
          <h1>${esc(r.tytul)}</h1>
          <p class="story__date"><time datetime="${r.data.slice(0, 10)}">${dzien(r.data)}</time></p>
          ${roz ? '' : r.historia.map((t) => `<p>${esc(t)}</p>`).join('')}
          ${roz ? roz.sekcje.map((s) => `<h2>${esc(s.tytul)}</h2><p>${esc(s.tekst)}</p><p class="sources"><strong>Źródła:</strong> ${zrodla(s.zrodla)}</p>`).join('') : ''}
          ${roz?.rekonstrukcja ? `<p class="note">${esc(roz.rekonstrukcja)}</p>` : ''}
          ${r.blog ? `${r.blog.sekcje.map((s) => `<h2>${esc(s.tytul)}</h2><p>${esc(s.tekst)}</p>`).join('')}
          <aside class="did-you-know"><h2>Ciekawostka</h2><p>${esc(r.blog.ciekawostka)}</p></aside>` : ''}
          ${wszystkieZrodla}
          <p class="story__cta">${przyciskFilmu(r)}${kierunek?.strona ? `<a class="more" href="/${kierunek.id}/">Więcej: ${esc(kierunek.nazwa)}</a>` : ''}</p>
          ${r.autorzy.length ? `<details class="credits"><summary>Autorzy zdjęć i nagrań</summary>${r.autorzy.map((a) => `<p>${zLinkami(a)}</p>`).join('')}</details>` : ''}
        </div>
      </div></div></article>
      <section class="part part--ink" aria-labelledby="h-dalej"><div class="travel-wrap">${naglowek('h-dalej', 'Jedź', 'dalej')}
        <div class="rail rail--4">${podobne.map((x) => karta(x)).join('')}</div></div></section>`,
  });
}

function renderSpis(szablon, p) {
  const kraje = p.kierunki.filter((k) => k.rolki.length).sort((a, b) => a.nazwa.localeCompare(b.nazwa, 'pl'));
  return strona(szablon, {
    path: '/rolki/', title: 'Wszystkie rolki | KONTEKSTOWNIK', desc: 'Krótkie filmy o niezwykłych miejscach. Każdy z historią i autorami zdjęć.',
    dane: [{ '@type': 'CollectionPage', name: 'Wszystkie rolki', url: `${SITE}/rolki/`, inLanguage: 'pl-PL', publisher: ORG }, okruszkiLd([['Rolki', '/rolki/']])],
    tresc: `<section class="part part--paper"><div class="travel-wrap">${okruszki(['Rolki'])}
      <h1 class="page-title">Wszystkie <em>rolki</em></h1>
      <form class="filters" data-filters hidden>
        <label>Kierunek<select name="kierunek"><option value="">Cały świat</option>${kraje.map((k) => `<option value="${k.id}">${k.nazwa}</option>`).join('')}</select></label>
        <label>Temat<select name="temat"><option value="">Wszystkie tematy</option>${Object.entries(TEMATY).map(([id, n]) => `<option value="${id}">${n}</option>`).join('')}</select></label>
        <p role="status" data-count></p>
      </form>
      <div class="wall" data-wall>${p.rolki.map((r) => karta(r, { h: 'h2' })).join('')}</div>
      <p class="part__lead" data-empty hidden>Nie mamy jeszcze takiej rolki. Wybierz inny temat albo kierunek.</p>
    </div></section>`,
  });
}

// Miejsce na ofertę wyjazdu. Bez danych (oferta: null) nic nie trafia na stronę.
// Podgląd układu tylko lokalnie: PODGLAD_OFERTY=1 npm run build
function oferta(dane) {
  if (dane) throw new Error('Oferta: najpierw potrzebna umowa partnerska i oznaczenie reklamy');
  return process.env.PODGLAD_OFERTY ? `<section class="part part--paper"><div class="travel-wrap"><div class="offer-slot"><strong>Miejsce na ofertę wyjazdu</strong><p>Podgląd układu. Widz tego nie zobaczy.</p></div></div></section>` : '';
}

function renderKierunek(szablon, p, k) {
  const s = k.strona;
  const glowne = [...k.rolki].sort((a, b) => b.wyswietlenia - a.wyswietlenia).slice(0, 2);
  const reszta = k.rolki.filter((r) => !glowne.includes(r));
  const foto = (f) => `<figure><img src="${f.src}" width="${f.szer}" height="${f.wys}" alt="${esc(f.alt)}" loading="lazy"><figcaption>Fot. <a href="${f.url}" ${NOWA}>${esc(f.autor)}${SR}</a></figcaption></figure>`;
  const inne = p.kierunki.filter((x) => x.id !== k.id && (x.strona || x.rolki.length >= 3)).sort((a, b) => Boolean(b.strona) - Boolean(a.strona) || b.rolki.length - a.rolki.length).slice(0, 5);
  return strona(szablon, {
    path: `/${k.id}/`, title: `${k.nazwa} z kontekstem | KONTEKSTOWNIK`, desc: s.seo, og: s.hero.og,
    dane: [{
      '@type': 'CollectionPage', name: `${k.nazwa} z kontekstem`, description: s.seo, url: `${SITE}/${k.id}/`, inLanguage: 'pl-PL', image: `${SITE}${s.hero.og}`, publisher: ORG,
      about: { '@type': 'Place', name: k.nazwa },
      mainEntity: { '@type': 'ItemList', itemListElement: k.rolki.map((r, i) => ({ '@type': 'ListItem', position: i + 1, name: r.tytul, url: `${SITE}${r.path}` })) },
    }, okruszkiLd([[k.nazwa, `/${k.id}/`]])],
    tresc: `<section class="dest" aria-labelledby="dest-title">
        <img class="dest__img" src="${s.hero.src}" srcset="${s.hero.maly} 960w, ${s.hero.src} 1920w" sizes="100vw" width="1920" height="1275" alt="${esc(s.hero.alt)}" fetchpriority="high">
        <div class="travel-wrap">${okruszki(['Kierunki', '/#kierunki'], [k.nazwa])}
          <h1 id="dest-title">${esc(s.tytul)} <em>${esc(s.akcent)}</em></h1><p>${esc(s.opis)}</p></div>
        <p class="dest__credit">Fot. <a href="${s.hero.url}" ${NOWA}>${esc(s.hero.autor)}${SR}</a></p>
      </section>
      <section class="part part--paper" aria-labelledby="h-rolki"><div class="travel-wrap">
        ${naglowek('h-rolki', 'Nasze', 'rolki stąd')}
        ${glowne.map((r) => `<article class="feature"><a class="story__cover" href="${r.url}" ${NOWA} data-platform="youtube" data-placement="kierunek" data-material="${r.id}" data-category="${r.kraj || 'inne'}"><img src="${r.okladka}" width="480" height="854" alt="" loading="lazy"><span class="reel__play">${PLAY}</span><span class="visually-hidden">Obejrzyj rolkę na YouTube (otwiera się w nowej karcie)</span></a>
          <div><p class="kicker">${esc(r.miejsce)}</p><h3>${esc(r.tytul)}</h3><p>${esc(r.rozwiniecie?.sekcje[0].tekst || r.historia.join(' '))}</p>
          ${r.rozwiniecie?.rekonstrukcja ? `<p class="note">${esc(r.rozwiniecie.rekonstrukcja)}</p>` : ''}
          <p class="story__cta">${przyciskFilmu(r)}<a class="more" href="${r.path}">Cała historia</a></p></div></article>`).join('')}
        ${reszta.length ? `<h3 class="rest-title">Więcej z tego kierunku</h3><div class="wall">${reszta.map((r) => karta(r, { h: 'h4' })).join('')}</div>` : ''}
      </div></section>
      <section class="part part--ink" aria-labelledby="h-fakty"><div class="travel-wrap">
        ${naglowek('h-fakty', 'Warto', 'wiedzieć')}
        <dl class="numbers">${s.liczby.map((l) => `<div><dt>${esc(l.liczba)}</dt><dd>${esc(l.opis)}</dd></div>`).join('')}</dl>
        <div class="facts">${s.ciekawostki.map((c) => `<article>${c.foto ? foto(c.foto) : ''}<h3>${esc(c.tytul)}</h3><p>${esc(c.tekst)}</p><p class="sources"><strong>Źródła:</strong> ${zrodla(c.zrodla)}</p></article>`).join('')}</div>
      </div></section>
      <section class="part part--paper" aria-labelledby="h-plan"><div class="travel-wrap">
        ${naglowek('h-plan', 'Zanim', 'polecisz')}
        <p class="part__lead">Sprawdzone ${dzien(s.praktyczne.stan)}. Zasady i ceny się zmieniają, więc przed wyjazdem zajrzyj do źródła.</p>
        <dl class="plan">${s.praktyczne.punkty.map((x) => `<div><dt>${esc(x.tytul)}</dt><dd>${esc(x.tekst)} <a href="${x.zrodlo.url}" ${NOWA}>${esc(x.zrodlo.nazwa)}${SR}</a></dd></div>`).join('')}</dl>
      </div></section>
      ${oferta(s.oferta)}
      <section class="part part--ink" aria-labelledby="h-inne"><div class="travel-wrap">
        ${naglowek('h-inne', 'Inne', 'kierunki')}
        <ul class="themes">${inne.map((x) => `<li><a href="${filtr(x)}">${x.nazwa}<span>${ileRolek(x.rolki.length)}</span></a></li>`).join('')}</ul>
        <p class="story__cta"><a class="watch" href="${YT}" ${NOWA} data-platform="youtube" data-placement="kierunek">Subskrybuj na YouTube${SR}</a></p>
      </div></section>`,
  });
}

export function renderPortalPages(szablon, p) {
  return [
    { path: '/rolki/', html: renderSpis(szablon, p) },
    ...p.rolki.map((r) => ({ path: r.path, html: renderRolka(szablon, p, r) })),
    ...p.kierunki.filter((k) => k.strona).map((k) => ({ path: `/${k.id}/`, html: renderKierunek(szablon, p, k) })),
  ];
}

// Wpisy do sitemap.xml. Data strony kierunku: ostatnie sprawdzenie faktów albo najnowsza rolka.
export function portalSitemapEntries(p) {
  const url = (path, data) => `<url><loc>${SITE}${path}</loc><lastmod>${data.slice(0, 10)}</lastmod></url>`;
  return [
    url('/rolki/', p.rolki[0].data),
    ...p.kierunki.filter((k) => k.strona).map((k) => url(`/${k.id}/`, [k.strona.praktyczne.stan, k.rolki[0]?.data || ''].sort().at(-1))),
    ...p.rolki.map((r) => url(r.path, r.data)),
  ].join('');
}
