// Dopisuje nowe rolki z kanału YouTube do content/portal/rolki.json i pobiera ich okładki.
//   node scripts/rolki-sync.mjs           15 najnowszych filmów z publicznego RSS (bez klucza API)
//   node scripts/rolki-sync.mjs --z-pliku odczyt.json   pełny odczyt kanału: odświeża też ranking
// Nie odpytujemy YouTube o każdy film osobno: przy kilkudziesięciu zapytaniach naraz blokuje dostęp.
// Istniejące wpisy: zmienia się tytuł i opis, a wyświetlenia tylko przy pełnym odczycie, żeby ranking miał jedną datę.
// Adres strony (slug) zostaje na zawsze.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import sharp from 'sharp';
import { slugify } from './rolki.mjs';

const root = resolve(import.meta.dirname, '..');
const PLIK = resolve(root, 'content/portal/rolki.json');
const KANAL = 'UClwz6yaPQC_SKtlrHjTqnYg';
const START = '2026-12-13'; // wcześniej kanał publikował wiadomości
const POLITYKA = /trybuna|\bTK\b|sejm|premier\b|prezydent\b|\bTusk|nawrocki|kaczy[nń]ski|mentzen|wybory|kontrasygnat|\bPiS\b|fakt i skutek/i;

const jezyk = (r) => (!/[ąćęłńóśźż]/i.test(r.tytul) && /\b(the|this|that|of|has|its|under|inside)\b/i.test(r.tytul) ? 'en' : 'pl');
const xml = (s) => s.replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&quot;', '"').replaceAll('&#39;', "'").replaceAll('&amp;', '&');

async function zRss() {
  const res = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${KANAL}`);
  if (!res.ok) throw new Error(`RSS YouTube: HTTP ${res.status}`);
  const wpisy = (await res.text()).split('<entry>').slice(1);
  if (!wpisy.length) throw new Error('RSS YouTube: brak wpisów');
  const jeden = (e, re) => xml(e.match(re)?.[1] || '');
  return wpisy.filter((e) => e.includes('youtube.com/shorts/')).map((e) => ({
    id: jeden(e, /<yt:videoId>(.*?)</), tytul: jeden(e, /<title>(.*?)</), data: jeden(e, /<published>(.*?)</).slice(0, 19) + 'Z',
    wyswietlenia: Number(jeden(e, /views="(\d+)"/)), opis: jeden(e, /<media:description>([\s\S]*?)</),
  }));
}

// Pełny odczyt kanału zapisany wcześniej do pliku: [{id, title, view_count, timestamp, description}].
function zPliku(plik) {
  return JSON.parse(readFileSync(resolve(plik), 'utf8')).map((r) => ({
    id: r.id, tytul: r.title, data: new Date(r.timestamp * 1000).toISOString().slice(0, 19) + 'Z', wyswietlenia: r.view_count || 0, opis: r.description,
  }));
}

async function okladka(id) {
  const cel = resolve(root, `public/okladki/${id}.webp`);
  if (existsSync(cel)) return true;
  for (const plik of ['oar2', 'oardefault', 'hq720']) {
    const res = await fetch(`https://i.ytimg.com/vi/${id}/${plik}.jpg`);
    if (!res.ok) continue;
    await sharp(Buffer.from(await res.arrayBuffer())).resize(480, 854, { fit: 'cover' }).webp({ quality: 74 }).toFile(cel);
    return true;
  }
  return false;
}

const stan = existsSync(PLIK) ? JSON.parse(readFileSync(PLIK, 'utf8')) : { odczyt: '', rolki: [] };
const baza = new Map(stan.rolki.map((r) => [r.id, r]));
const plik = process.argv[process.argv.indexOf('--z-pliku') + 1];
const pelny = process.argv.includes('--z-pliku');
const pobrane = pelny ? zPliku(plik) : await zRss();
const nowe = [];
for (const r of pobrane.sort((a, b) => a.data.localeCompare(b.data))) {
  if (r.data < START) continue;
  if (POLITYKA.test(r.tytul)) { console.log(`pominięto (polityka): ${r.tytul}`); continue; }
  const jest = baza.get(r.id);
  if (!jest) {
    if (!(await okladka(r.id))) { console.warn(`brak okładki, spróbuję następnym razem: ${r.tytul}`); continue; }
    let slug = slugify(r.tytul);
    if ([...baza.values()].some((x) => x.slug === slug)) slug += `-${r.id.toLowerCase().replace(/[^a-z0-9]/g, '')}`;
    baza.set(r.id, { id: r.id, slug, jezyk: jezyk(r), ...r, wyswietlenia: pelny ? r.wyswietlenia : 0 });
    nowe.push(r.tytul);
  } else Object.assign(jest, { tytul: r.tytul, opis: r.opis }, pelny && { wyswietlenia: r.wyswietlenia });
}
// Data odczytu rankingu zmienia się tylko, gdy odświeżono wszystkie rolki.
const swieze = pelny && [...baza.keys()].every((id) => pobrane.some((r) => r.id === id));
const wynik = { odczyt: swieze ? new Date().toISOString().slice(0, 10) : stan.odczyt, rolki: [...baza.values()].sort((a, b) => b.data.localeCompare(a.data)) };
writeFileSync(PLIK, JSON.stringify(wynik, null, 1) + '\n');
console.log(`rolki: ${wynik.rolki.length}, nowe: ${nowe.length}${nowe.length ? '\n  ' + nowe.join('\n  ') : ''}\nodczyt wyświetleń: ${wynik.odczyt || 'niepełny'}`);
