// Wejście podstron portalu: style, zgoda, analityka po zgodzie i filtry spisu rolek.
import '../styles/tokens.css';
import '../styles/base.css';
import '../styles/consent.css';
import '../styles/lang.css';
import '../styles/home.css';
import '../styles/portal.css';
import { initConsent } from './consent.js';

initConsent();

const form = document.querySelector('[data-filters]');
if (form) {
  const karty = [...document.querySelectorAll('[data-wall] .reel')];
  const pokaz = () => {
    const { kierunek, temat } = form.elements;
    let ile = 0;
    for (const k of karty) {
      k.hidden = Boolean((kierunek.value && k.dataset.kraj !== kierunek.value) || (temat.value && k.dataset.temat !== temat.value));
      if (!k.hidden) ile += 1;
    }
    form.querySelector('[data-count]').textContent = `Widoczne rolki: ${ile}`;
    document.querySelector('[data-empty]').hidden = ile > 0;
  };
  const zAdresu = () => {
    const q = new URLSearchParams(location.search);
    for (const s of [form.elements.kierunek, form.elements.temat]) {
      const v = q.get(s.name) || '';
      s.value = [...s.options].some((o) => o.value === v) ? v : '';
    }
    pokaz();
  };
  form.addEventListener('change', () => {
    const url = new URL(location.href); // zostawia UTM w adresie
    for (const s of [form.elements.kierunek, form.elements.temat]) s.value ? url.searchParams.set(s.name, s.value) : url.searchParams.delete(s.name);
    history.replaceState(null, '', url);
    pokaz();
  });
  form.addEventListener('submit', (e) => e.preventDefault());
  form.hidden = false;
  zAdresu();
}
