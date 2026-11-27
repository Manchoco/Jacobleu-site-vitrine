// Coordonnées et contenus éditables de la galerie.
// Sources : Instagram @jacobleuartgallery, jacobleu.net, DakArtNews (nov. 2025).

export const CONTACT = {
  whatsapp: '2250798286450',
  whatsappLabel: '+225 07 98 28 64 50',
  email: 'jacobleu@jacobleu.art',
  maps: 'https://www.google.com/maps/search/?api=1&query=Jacobleu+Art+Gallery+Abidjan+2+Plateaux',
  instagram: 'https://www.instagram.com/jacobleuartgallery/',
  facebook: 'https://www.facebook.com/lebasquiart/',
  youtube: 'https://www.youtube.com/@jacobleuartgallery',
  artistSite: 'https://jacobleu.net',
};

export function waLink(text) {
  return `https://wa.me/${CONTACT.whatsapp}?text=${encodeURIComponent(text)}`;
}

// Actualités récentes reprises d'Instagram (novembre 2026). Une date précise n'est
// indiquée que lorsque la galerie l'a publiée.
export const EVENTS = [
  {
    kind: { fr: 'Marché', en: 'Market' },
    title: { fr: 'Le Marché des collectionneurs', en: "The Collectors' Market" },
    text: {
      fr: 'Collectionneurs, passionnés d’art, d’objets rares ou de design : une rencontre pour acquérir et échanger.',
      en: 'For collectors and lovers of art, rare objects and design: a gathering to acquire and exchange.',
    },
    when: { fr: 'Annoncé fin novembre 2026', en: 'Announced late November 2026' },
    color: '#E57F25',
  },
  {
    kind: { fr: 'Exposition', en: 'Exhibition' },
    title: { fr: 'Franckasso — « Cercles de vie »', en: 'Franckasso — “Cercles de vie”' },
    text: {
      fr: 'Exposition de peintures : l’univers de Franckasso, artiste invité de la galerie.',
      en: 'Painting exhibition: the world of Franckasso, guest artist of the gallery.',
    },
    when: { fr: 'Automne 2026', en: 'Autumn 2026' },
    color: '#044AAB',
  },
  {
    kind: { fr: 'Concert', en: 'Live music' },
    title: { fr: 'Show live Blues & Jazz', en: 'Live Blues & Jazz show' },
    text: {
      fr: 'Le Passion Blues and Jazz Trio revient sur la scène de la galerie.',
      en: 'The Passion Blues and Jazz Trio returns to the gallery stage.',
    },
    when: { fr: 'Novembre 2026', en: 'November 2026' },
    color: '#1B2FA0',
  },
  {
    kind: { fr: 'Slam', en: 'Spoken word' },
    title: { fr: 'Performance slam — Lyne des Mots', en: 'Slam performance — Lyne des Mots' },
    text: {
      fr: '« Certains bruits fatiguent l’âme pendant que certaines paroles la réveillent. »',
      en: '“Some noises tire the soul while some words awaken it.”',
    },
    when: { fr: 'Samedi 7 novembre 2026, 19 h', en: 'Saturday 7 November 2026, 7 pm' },
    color: '#E13829',
  },
  {
    kind: { fr: 'Hors les murs', en: 'Off-site' },
    title: { fr: 'Dak’Art 2026 — Exposition OFF Jacobleu', en: 'Dak’Art 2026 — Jacobleu OFF exhibition' },
    text: {
      fr: 'Maison Ousmane Sow, Yoff Virage, Dakar (Sénégal).',
      en: 'Maison Ousmane Sow, Yoff Virage, Dakar (Senegal).',
    },
    when: { fr: 'Novembre 2026', en: 'November 2026' },
    color: '#08989F',
  },
];

export const COUNTRIES = {
  fr: ["Côte d'Ivoire", 'France', 'Canada', 'Grèce', 'Japon', 'Allemagne', 'Espagne', 'Italie',
    'Royaume-Uni', 'Maroc', 'Tunisie', 'Gabon', 'Nigeria', 'Ghana', 'Sénégal'],
  en: ["Côte d'Ivoire", 'France', 'Canada', 'Greece', 'Japan', 'Germany', 'Spain', 'Italy',
    'United Kingdom', 'Morocco', 'Tunisia', 'Gabon', 'Nigeria', 'Ghana', 'Senegal'],
};
