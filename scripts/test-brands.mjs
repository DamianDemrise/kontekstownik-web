// Contract checks on built brand routes: addressability, identity, content isolation and safe links.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {loadMaterials} from './materials.mjs';
import {forLang} from './materials-render.mjs';
const read = path => readFileSync(new URL(`../dist/${path}`, import.meta.url),'utf8');
const main = read('index.html');
const kids = read('kids/index.html');
const influ = read('influ/index.html');
for (const [id,html] of [['kids',kids],['influ',influ]]) {
  assert.match(html, /aria-label="Wybierz kanał"/);
  for (const path of ['/','/kids/','/influ/']) assert.ok(html.includes(`href="${path}"`));
  assert.equal((html.match(/data-channel="[^"]+" aria-current="page"/g)||[]).length,1,`${id}: one current channel`);
  assert.doesNotMatch(html, /<(?:iframe|video|embed)\b/i,`${id}: external viewing only`);
}
assert.match(main, /rel="canonical" href="https:\/\/www.kontekstownik.pl\/"/);
const sitemap = read('sitemap.xml');
const materials = await loadMaterials();
for (const [lang,html] of [['pl',main],['en',read('en/index.html')]]) {
  assert.match(html, /class="travel-cover"/);
  assert.match(html, /src="\/brand\/main\/podroze-logo.svg"/);
  assert.match(html, /rel="icon" href="\/brand\/main\/podroze-k.svg"/);
  assert.match(html, /og-podroze\.jpg/);
  assert.doesNotMatch(html, /<(?:iframe|video|embed)\b/i);
  assert.match(html, /data-consent-open/);
  assert.ok(html.includes(lang === 'pl' ? 'href="/polityka-prywatnosci/"' : 'href="/en/privacy-policy/"'));
  for (const id of ['youtube','tiktok','instagram','facebook','email']) {
    assert.ok(html.includes(`data-${['youtube','tiktok'].includes(id) ? 'platform' : 'social'}="${id}"`), `${lang}: missing ${id}`);
  }
  // Kontrola okładki. Testy kart i formularza w przeglądarce nadal obsługują rozbudowany wariant.
  assert.doesNotMatch(html, /id="(?:materialy|trasy)"|data-topic-form|data-new-pill|data-channel=/);
  if (lang === 'en') assert.doesNotMatch(html, /href="#/, 'EN: sama okładka');
  assert.doesNotMatch(html, /href="\/(?:kids|influ)\//);
  for (const m of forLang(materials,lang)) {
    const path = lang === 'pl' ? `materialy/${m.slug}/` : `en/materials/${m.en.slug || m.slug}/`;
    assert.ok(sitemap.includes(`<loc>https://www.kontekstownik.pl/${path}</loc>`),path);
    assert.ok(read(path+'index.html').includes(`rel="canonical" href="https://www.kontekstownik.pl/${path}"`),path);
  }
}
assert.match(kids, /rel="canonical" href="https:\/\/www.kontekstownik.pl\/kids\/"/);
assert.match(influ, /rel="canonical" href="https:\/\/www.kontekstownik.pl\/influ\/"/);
assert.doesNotMatch(kids, /@kontekstownikinflu|rtMQjyIiy5M|DfPX0XItP7Z/);
assert.doesNotMatch(influ, /@kontekstownikkids|DfNhbSTKhlu/);
assert.doesNotMatch(kids, /www\.tiktok\.com/,'Kids TikTok is deferred');
for (const reel of ['DfNhbSTKhlu','DfNhpEBqtMV','DfNh0UPK9AN','DfNiE5Aqsit']) assert.match(kids,new RegExp(reel));
assert.match(influ,/rtMQjyIiy5M/);
assert.match(influ,/DfPX0XItP7Z/);
assert.match(influ,/tiktok\.com\/@kontekstownikinflu\/video\/7703563013369957654/);
assert.match(read('sitemap.xml'),/https:\/\/www.kontekstownik.pl\/kids\//);
assert.match(read('sitemap.xml'),/https:\/\/www.kontekstownik.pl\/influ\//);
console.log('brand route, identity, isolation, existing material and sitemap contracts: OK');
