// Tylko strona główna PL i EN. Wszystkie trasy i odnośniki działają bez JavaScriptu.
import { siFacebook, siInstagram, siTiktok, siYoutube } from 'simple-icons';

const profiles = [
  ['youtube', siYoutube, 'https://www.youtube.com/@kontekstowniktv'],
  ['tiktok', siTiktok, 'https://www.tiktok.com/@kontekstownik'],
  ['instagram', siInstagram, 'https://www.instagram.com/kontekstownik/'],
  ['facebook', siFacebook, 'https://www.facebook.com/profile.php?id=61595806302950'],
];

const trips = [
  {
    url: 'https://zegluga.com.pl/rejsy-po-pochylniach-kanalu-elblaskiego/',
    pl: ['Polska', 'Kanał Elbląski', 'Statkiem po trawie',
      'Jak pokonać prawie sto metrów różnicy poziomów? Tu statek wypływa z wody na wózku. Po szynach jedzie po zboczu, a pasażerowie zostają na pokładzie.',
      'Wybierz sezonowy rejs z Buczyńca do Elbląga. Na tej trasie pokonasz wszystkie pięć pochylni.', 'Trasy rejsów'],
    en: ['Poland', 'Elbląg Canal', 'A ship on rails',
      'How do you get a boat across a height difference of nearly 100 metres? Here, a rail trolley carries the whole ship over a hillside. Passengers stay on board.',
      'Take a seasonal cruise from Buczyniec to Elbląg to ride all five inclined planes.', 'Cruise routes in Polish'],
  },
  {
    url: 'https://actv.avmspa.it/en/content/orari-servizio-di-navigazione-0',
    pl: ['Włochy', 'Wenecja', 'Tramwaj bez torów',
      'W Wenecji na „jedynkę” czekasz na pomoście. Vaporetto to miejski tramwaj wodny. Z jego pokładu zobaczysz, jak dostawcy rozwożą towar łodziami po Canal Grande.',
      'Przed dworcem Santa Lucia znajdź przystanek Ferrovia. Wsiądź w linię 1 w stronę Lido. Na targ wysiądź na Rialto Mercato, jeden przystanek przed Rialto.', 'Rozkład ACTV'],
    en: ['Italy', 'Venice', 'A bus on the water',
      'In Venice, the number one bus pulls up at a floating pier. From the deck of a vaporetto, you can watch delivery boats ferry goods along the Grand Canal.',
      'Look for Ferrovia outside Santa Lucia station. Board line 1 towards Lido. For the market, get off at Rialto Mercato, one stop before Rialto.', 'ACTV timetable'],
  },
  {
    url: 'https://visitmadeira.com/en/what-to-do/experiencing-the-city-of-funchal/touring-the-city/monte-sledges/',
    pl: ['Portugalia', 'Madera', 'Sankami po asfalcie',
      'W XIX wieku mieszkańcy Monte zjeżdżali do Funchal w wiklinowych saniach. Do dziś hamulcami są gumowe podeszwy butów dwóch prowadzących, zwanych carreiros.',
      'Start na Caminho do Monte. Po dwóch kilometrach wysiądziesz w Livramento. Stąd do centrum Funchal trzeba jeszcze kawałek dojechać.', 'Dojazd i godziny'],
    en: ['Portugal', 'Madeira', 'Sledging on tarmac',
      'In the 19th century, locals rode wicker sledges down from Monte towards Funchal. Two drivers, called carreiros, still use the rubber soles of their boots as brakes.',
      'Start on Caminho do Monte. The two-kilometre ride ends in Livramento. Allow time to get from there to central Funchal.', 'Directions and opening hours'],
  },
];

const copy = {
  pl: {
    nav: 'Na stronie', routes: 'Trasy', archive: 'Archiwum', topic: 'Zaproponuj temat', email: 'Napisz do nas',
    lead: 'Podróże', accent: 'z kontekstem', subtitle: 'Po co na Maderze sanki? Jak statki jeżdżą po trawie? W Shortsach i dłuższych zestawieniach odkrywamy historie miejsc i ludzi.',
    follow: 'Nasz YouTube', open: 'otwiera się w nowej karcie', next: 'Odkryj trzy trasy', feature: 'Z notesu podróżnika',
    title: 'Kiedy sama droga', italic: 'jest atrakcją', guide: 'Jak tam trafić', channels: 'Wybierz kanał',
  },
  en: {
    nav: 'On this page', routes: 'Routes', archive: 'Archive', topic: 'Suggest a story', email: 'Email us',
    lead: 'Travel', accent: 'in context', subtitle: 'Sledges in Madeira? Boats on rails? Explore the places and people behind our Shorts and longer travel stories. Videos in Polish.',
    follow: 'Our YouTube', open: 'opens in a new tab', next: 'Explore three routes', feature: 'Field notes',
    title: 'When the journey', italic: 'is the attraction', guide: 'Getting there', channels: 'Choose a channel',
  },
};

const external = 'target="_blank" rel="noopener noreferrer"';
function socials(t) {
  return `<div class="travel-social">` + profiles.map(([id, icon, url]) => {
    const attr = id === 'youtube' || id === 'tiktok' ? 'data-platform' : 'data-social';
    const title = id === 'youtube' ? t.follow : icon.title;
    return `<a href="${url}" ${external} ${attr}="${id}" aria-label="${title} · Kontekstownik (${t.open})" title="${title}">
      <svg viewBox="0 0 24 24" width="21" height="21" aria-hidden="true"><path fill="currentColor" d="${icon.path}"/></svg>
      ${id === 'youtube' ? title : ''}</a>`;
  }).join('') + `<a href="mailto:kontekstownik@gmail.com" data-social="email" aria-label="${t.email}: kontekstownik@gmail.com" title="kontekstownik@gmail.com">
    <svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
      <rect x="2" y="4.5" width="20" height="15" rx="3"/><path d="m3 6 9 7 9-7"/></svg></a></div>`;
}

function compass() {
  return `<svg class="travel-compass" aria-hidden="true" viewBox="0 0 132 132" fill="none" stroke="currentColor">
    <circle cx="66" cy="66" r="52" stroke-dasharray="1 3.08" stroke-width="5"/><circle cx="66" cy="66" r="48"/>
    <path d="M66 20V112M20 66H112M35 35L97 97M35 97L97 35" opacity=".65"/>
    <path d="M66 39L73 59 93 66 73 73 66 93 59 73 39 66 59 59Z"/>
    <g transform="rotate(27 66 66)"><path d="M66 20L76 66 66 112 56 66Z" fill="#0b3944"/>
    <path d="M66 20L76 66H56Z" fill="#ff8a00" stroke="#ff8a00"/><path d="M66 66V112L56 66Z" fill="currentColor"/></g>
    <g text-anchor="middle" fill="currentColor" stroke="none" font-size="10" font-weight="700">
    <text x="66" y="9">N</text><text x="66" y="130">S</text><text x="126" y="70">E</text><text x="6" y="70">W</text></g></svg>`;
}

export function renderHomeHero(lang) {
  const t = copy[lang];
  return `<section class="travel-cover" aria-labelledby="travel-heading">
    <img class="travel-image" src="/brand/main/podroze.webp" alt="" fetchpriority="high">
    <div class="travel-wrap">
    <header class="travel-header">
      <a href="${lang === 'pl' ? '/' : '/en/'}"><img class="travel-logo" src="/brand/main/podroze-logo.svg" width="1160" height="124" alt="KONTEKSTOWNIK"></a>
      <nav class="travel-nav" aria-label="${t.nav}"><a href="#trasy">${t.routes}</a><a href="#materialy">${t.archive}</a>
        <a href="#topic-${lang}-title">${t.topic}</a></nav>
      <nav class="lang" aria-label="${lang === 'pl' ? 'Język' : 'Language'}">${['pl','en'].map(l =>
        `<a href="${l === 'pl' ? '/' : '/en/'}" hreflang="${l}" lang="${l}"${lang === l ? ' aria-current="page"' : ''}>${l.toUpperCase()}</a>`).join('')}</nav>
    </header>
    <div class="travel-copy">
      <h1 id="travel-heading">${t.lead} <em>${t.accent}</em></h1>
      <p>${t.subtitle}</p>
      ${socials(t)}
    </div>
    <div class="travel-foot">
      <a href="#trasy"><span aria-hidden="true">↓</span>${t.next}</a>
      <svg aria-hidden="true" viewBox="0 0 550 96" fill="none" stroke="currentColor" stroke-width="1.7" class="travel-path">
        <path d="M7 67C66 10 101 86 178 55S296 16 302 40 256 64 274 34 365 86 449 60L539 17" stroke-dasharray="5 6" stroke-linecap="round"/>
        <circle cx="7" cy="67" r="4" fill="currentColor"/><circle cx="539" cy="17" r="8"/><circle cx="539" cy="17" r="4" fill="#ff8a00" stroke="none"/></svg>
      ${compass()}
    </div></div></section>`;
}

export function renderTrips(lang) {
  const t = copy[lang];
  return `<section class="travel-notes" id="trasy" aria-labelledby="trips">
    <div class="travel-wrap"><p class="travel-kicker">${t.feature}</p>
    <h2 id="trips">${t.title} <em>${t.italic}</em></h2>
    <div class="travel-list">${trips.map((item, index) => {
      const [country, place, title, story, tip, cta] = item[lang];
      return `<article>
        <div class="travel-location"><span>0${index + 1}</span> ${country}</div>
        <h3>${place}</h3>
        <h4>${title}</h4>
        <p>${story}</p>
        <p class="travel-tip"><strong>${t.guide}</strong> ${tip}</p>
        <a href="${item.url}" ${external}>${cta}<span aria-hidden="true">↗</span><span class="visually-hidden"> (${t.open})</span></a>
      </article>`;
    }).join('')}</div></div></section>`;
}

export function renderChannels(lang) {
  return `<nav class="travel-channels" aria-label="${copy[lang].channels}">
    <a href="${lang === 'pl' ? '/' : '/en/'}" data-channel="main" aria-current="page">Kontekstownik</a>
    <a id="najnowsze-kids" href="/kids/" data-channel="kids" hreflang="pl">Kids</a>
    <a id="najnowsze-influ" href="/influ/" data-channel="influ" hreflang="pl">Influ</a>
  </nav>`;
}
