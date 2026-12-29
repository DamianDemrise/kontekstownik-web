// Rolki z YouTube: odczyt content/portal/*.json i rozbiór opisu na historię, źródła i autorów.
// Opis z YouTube jest jedynym źródłem treści: rolka z dobrym opisem dostaje pełną stronę bez ręcznej pracy.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const DIR = resolve(import.meta.dirname, '../content/portal');
const json = (f) => JSON.parse(readFileSync(resolve(DIR, f), 'utf8'));

export const TEMATY = {
  jakdziala: 'Jak to działa',
  przyroda: 'Przyroda i nauka',
  historia: 'Historia',
  zwyczaje: 'Ludzie i zwyczaje',
  jedzenie: 'Jedzenie',
};

const EMOJI = /[\p{Extended_Pictographic}\p{Regional_Indicator}\u{E0020}-\u{E007F}\uFE0F\u200D]+/gu;
const bezEmoji = (s) => s.replace(EMOJI, '').replace(/\s+/g, ' ').trim();
export const czystyTytul = (t) => bezEmoji(t.replace(/#\S+/g, ''));

export function slugify(t) {
  return czystyTytul(t).toLowerCase().replaceAll('ł', 'l').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').split('-').slice(0, 9).join('-');
}

const URL_RE = /https?:\/\/[^\s|)]+/g;
const CTA = /subskryb|zapisz na później|podróże z kontekstem|👇|🔔/i;
const TECHNICZNE = /^(wideo|zdjęci|fotografi|ujęci|nagrani|głos|muzyka|narracj|mapa|schemat|dźwięk|fale|animacj|scenka|materiał|okładka|licencj|kadrowani|fragment|wikimedia|to rekonstrukcja|rekonstrukcja|alaska i okładka|pociągi i perony|kadry|linia rejsu|zmiany)/i;
const ZRODLA = /^(fakty|źródł[ao]|więcej o miejscu)\s*[:•]?\s*/i;
const LICENCJA = /creativecommons\.org|commons\.wikimedia|pexels|pixabay|envato/i;

export function rozbierzOpis(opis, tytul) {
  const historia = [], zrodla = [], autorzy = [];
  let blok = 'historia'; // historia -> (źródła) -> autorzy
  for (const surowa of opis.split('\n')) {
    const linia = surowa.trim();
    if (!linia) { if (blok === 'zrodla') blok = 'autorzy'; continue; }
    if (/^#\S+(\s+#\S+)*$/.test(linia)) { blok = 'autorzy'; continue; }
    const linki = (linia.match(URL_RE) || []).map((u) => u.replace(/[.,;]+$/, ''));
    if (ZRODLA.test(linia) || (blok === 'zrodla' && linki.length)) {
      if (linki.length) zrodla.push(...linki.map((url) => ({ url })));
      else {
        const nazwa = linia.replace(ZRODLA, '');
        if (nazwa) zrodla.push({ nazwa });
        else blok = 'zrodla';
      }
      continue;
    }
    if (linki.length && linia === linki.join(' ') && !LICENCJA.test(linia) && blok === 'historia') { zrodla.push({ url: linki[0] }); continue; }
    if (blok === 'historia' && (TECHNICZNE.test(linia) || LICENCJA.test(linia))) blok = 'autorzy';
    if (blok !== 'historia') { if (!CTA.test(linia)) autorzy.push(linia); continue; }
    if (czystyTytul(linia) === czystyTytul(tytul)) continue;
    // Pytanie do komentarzy i zachęta do subskrypcji mają sens na YouTube, nie na stronie.
    const zdania = bezEmoji(linia).split(/(?<=[.!?])\s+/).filter((z) => !CTA.test(z));
    if (CTA.test(linia) && zdania.every((z) => z.endsWith('?'))) continue;
    const tekst = zdania.join(' ').replace(/(^|\s+)#\S+/g, '').replace(' – ', ': ').trim();
    if (!tekst || (tekst.endsWith('?') && historia.length)) continue;
    if (/^\p{Regional_Indicator}|^🏴|^📍|\p{Regional_Indicator}$/u.test(linia) && tekst.length < 60) continue; // sama nazwa miejsca, jest w „miejsce”
    historia.push(tekst);
  }
  const widziane = new Set();
  return { historia, autorzy, zrodla: zrodla.filter((z) => !widziane.has(z.url || z.nazwa) && widziane.add(z.url || z.nazwa)) };
}

// Nowa rolka bez ręcznej metki: kraj po słowach kluczowych w tytule, hashtagach i opisie.
export function zgadnijKraj(r, kierunki) {
  const tekst = `${r.tytul}\n${(r.opis.match(/#\S+/g) || []).join(' ')}\n${r.opis.slice(0, 350)}`;
  return kierunki.find((k) => new RegExp(k.slowa, 'iu').test(tekst))?.id;
}

export function loadPortal() {
  const { odczyt, rolki } = json('rolki.json');
  const metki = json('metki.json');
  const historie = json('historie.json');
  const blog = json('blog.json');
  const kierunki = json('kierunki.json');
  const lista = rolki.filter((r) => r.jezyk !== 'en').map((r) => {
    const m = metki[r.id] || {};
    const kraj = metki[r.id] ? m.kraj || null : zgadnijKraj(r, kierunki) || null;
    const opis = rozbierzOpis(r.opis, r.tytul);
    if (m.opis) opis.historia = [m.opis];
    return {
      ...r, ...opis, kraj, temat: m.temat || null,
      tytul: czystyTytul(r.tytul), rozwiniecie: historie[r.id] || null, blog: blog[r.id] || null,
      miejsce: m.miejsce || kierunki.find((k) => k.id === kraj)?.nazwa || '',
      path: `/rolki/${r.slug}/`, okladka: `/okladki/${r.id}.webp`, url: `https://www.youtube.com/shorts/${r.id}`,
    };
  }).sort((a, b) => b.data.localeCompare(a.data));
  return {
    odczyt, rolki: lista,
    top: [...lista].sort((a, b) => b.wyswietlenia - a.wyswietlenia),
    kierunki: kierunki.map((k) => ({ ...k, rolki: lista.filter((r) => r.kraj === k.id), strona: k.strona ? json(`${k.id}.json`) : null })),
  };
}
