// Tylko strona główna PL i EN. Wszystkie odnośniki działają bez JavaScriptu.
import { siFacebook, siInstagram, siTiktok, siYoutube } from 'simple-icons';

const profiles = [
  ['youtube', siYoutube, 'https://www.youtube.com/@kontekstowniktv'],
  ['tiktok', siTiktok, 'https://www.tiktok.com/@kontekstownik'],
  ['instagram', siInstagram, 'https://www.instagram.com/kontekstownik/'],
  ['facebook', siFacebook, 'https://www.facebook.com/profile.php?id=61595806302950'],
];

const copy = {
  pl: {
    email: 'Napisz do nas',
    lead: 'Podróże', accent: 'z kontekstem', subtitle: 'Po co na Maderze sanki? Jak statki jeżdżą po trawie? W Shortsach i dłuższych zestawieniach odkrywamy historie miejsc i ludzi.',
    follow: 'Nasz YouTube', open: 'otwiera się w nowej karcie',
  },
  en: {
    email: 'Email us',
    lead: 'Travel', accent: 'in context', subtitle: 'Sledges in Madeira? Boats on rails? Explore the places and people behind our Shorts and longer travel stories. Videos in Polish.',
    follow: 'Our YouTube', open: 'opens in a new tab',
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

// PL ma pod okładką portal, więc dostaje menu i zachętę do przewinięcia. EN zostaje samą okładką.
export function renderHomeHero(lang) {
  const t = copy[lang];
  return `<section class="travel-cover" aria-labelledby="travel-heading">
    <img class="travel-image" src="/brand/main/podroze.webp" alt="" fetchpriority="high">
    <div class="travel-wrap">
    <header class="travel-header">
      <a href="${lang === 'pl' ? '/' : '/en/'}"><img class="travel-logo" src="/brand/main/podroze-logo.svg" width="1160" height="124" alt="KONTEKSTOWNIK"></a>
      ${lang === 'pl' ? '<nav class="travel-nav" aria-label="Menu"><a href="#kierunki">Kierunki</a><a href="#najlepsze">Najlepsze</a><a href="/rolki/">Rolki</a></nav>' : ''}
      <nav class="lang" aria-label="${lang === 'pl' ? 'Język' : 'Language'}">${['pl','en'].map(l =>
        `<a href="${l === 'pl' ? '/' : '/en/'}" hreflang="${l}" lang="${l}"${lang === l ? ' aria-current="page"' : ''}>${l.toUpperCase()}</a>`).join('')}</nav>
    </header>
    <div class="travel-copy">
      <h1 id="travel-heading">${t.lead} <em>${t.accent}</em></h1>
      <p>${t.subtitle}</p>
      ${socials(t)}
    </div>
    <div class="travel-foot">
      ${lang === 'pl' ? '<a class="travel-next" href="#najnowsze"><span aria-hidden="true">↓</span>Zobacz najnowsze rolki</a>' : ''}
      <svg aria-hidden="true" viewBox="0 0 550 96" fill="none" stroke="currentColor" stroke-width="1.7" class="travel-path">
        <path d="M7 67C66 10 101 86 178 55S296 16 302 40 256 64 274 34 365 86 449 60L539 17" stroke-dasharray="5 6" stroke-linecap="round"/>
        <circle cx="7" cy="67" r="4" fill="currentColor"/><circle cx="539" cy="17" r="8"/><circle cx="539" cy="17" r="4" fill="#ff8a00" stroke="none"/></svg>
      ${compass()}
    </div></div></section>`;
}
