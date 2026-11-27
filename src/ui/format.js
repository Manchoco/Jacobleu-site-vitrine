import { getLang } from '../i18n.js';

export function price(w) {
  const lang = getLang();
  const nf = new Intl.NumberFormat(lang === 'en' ? 'en-GB' : 'fr-FR');
  return lang === 'en'
    ? `XOF ${nf.format(w.xof)} <small>≈ €${nf.format(w.eur)}</small>`
    : `${nf.format(w.xof)} FCFA <small>≈ ${nf.format(w.eur)} €</small>`;
}

const TECH_EN = {
  'Technique mixte sur toile': 'Mixed media on canvas',
  'Technique mixte sur bâche recyclée': 'Mixed media on recycled tarpaulin',
  'Technique mixte sur papier recyclé': 'Mixed media on recycled paper',
  'Technique mixte sur papier': 'Mixed media on paper',
  'Technique mixte sur papier, fil de lumière LED': 'Mixed media on paper, LED light wire',
};
export const tech = (w) => (getLang() === 'en' ? TECH_EN[w.tech] || w.tech : w.tech);

export function dimsCm(w) {
  const m = w.dims.match(/(\d+)\s*×\s*(\d+)/);
  return m ? [Number(m[1]), Number(m[2])] : [0, 0];
}

export function sizeClass(w) {
  const [a, b] = dimsCm(w);
  const max = Math.max(a, b);
  return max <= 50 ? 's' : max <= 120 ? 'm' : 'l';
}

export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
