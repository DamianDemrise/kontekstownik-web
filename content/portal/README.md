# Portal podróżniczy: treść

| Plik | Co zawiera | Kto zmienia |
|---|---|---|
| `rolki.json` | rolki z YouTube: tytuł, opis, data, wyświetlenia | `npm run rolki`, nie ręcznie |
| `metki.json` | miejsce, kierunek i temat rolki | ręcznie, opcjonalnie |
| `kierunki.json` | lista kierunków i słowa, po których nowa rolka sama do nich trafia | ręcznie |
| `egipt.json` | treść strony kierunku (wzór dla kolejnych, włącza ją `"strona": true`) | ręcznie |
| `historie.json` | rozwinięcie wybranej rolki, ze źródłem pod każdym akapitem | ręcznie |
| `blog.json` | wpis blogowy pod rolką: akapity z tytułami, ciekawostka, źródła (klucz to id filmu na YouTube) | ręcznie |

Nowa rolka: `npm run rolki`, potem `npm run build`. Historia, źródła („Fakty: …”, „Źródła: …”) i autorzy zdjęć pochodzą z opisu na YouTube.
Rolki po angielsku i polityczne są pomijane. Zdjęcia wyłącznie z prawem użycia, z autorem i licencją.

## Linki do opisów rolek

Do powiedzenia w filmie: `kontekstownik.pl/egipt`. Do wklejenia w opis lub bio, żeby było wiadomo, skąd ktoś przyszedł:

| Skąd | Adres |
|---|---|
| YouTube | `https://www.kontekstownik.pl/egipt/?utm_source=youtube&utm_medium=social&utm_campaign=rolki` |
| TikTok | `https://www.kontekstownik.pl/egipt/?utm_source=tiktok&utm_medium=social&utm_campaign=rolki` |
| Facebook | `https://www.kontekstownik.pl/egipt/?utm_source=facebook&utm_medium=social&utm_campaign=rolki` |
| Instagram | `https://www.kontekstownik.pl/egipt/?utm_source=instagram&utm_medium=social&utm_campaign=rolki` |

Google Analytics widzi tylko osoby, które zgodziły się na cookies.

## Automat i nowe strony kierunków

- `.github/workflows/rolki.yml` co dwie godziny w dzień pobiera nowe rolki i publikuje stronę. Zaczyna działać dopiero po wejściu na `main`. Wyłączenie: GitHub, Actions, „Nowe rolki z YouTube”, Disable workflow.
- Nowa rolka z automatu ma w rankingu 0 wyświetleń do czasu pełnego odczytu kanału (`npm run rolki -- --z-pliku odczyt.json`), żeby cały ranking miał jedną datę.
- Nowa strona kierunku: plik `<id>.json` (wzór: `japonia.json`), `"strona": true` w `kierunki.json`, zdjęcia w `public/kierunki/<id>/` (`hero.webp` 1920×1275, `hero-960.webp`, `og.jpg` 1200×630) i folder `/<id>/` w `.gitignore`.
- Kliknięcia w film: zdarzenie `platform_click` w GA4, z rolką (`material_id`), krajem (`category`) i miejscem (`placement`). Tylko po zgodzie na statystyki.
