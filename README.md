# Jacobleu Art Gallery — site vitrine 3D

Concept « Le Rituel Bleu » : un pinceau peint une tache bleue dans laquelle apparaît le logo, puis le visiteur plonge dans le bleu. Les œuvres se peignent au défilement (esquisse → lavis → couleur), et chaque visite compose un tableau unique, téléchargeable.

## Lancer en local

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # version de production dans dist/
```

## Modifier le contenu

- `src/data/works.json` : catalogue des œuvres (titre, série, dimensions, prix XOF/€, `hero: true` pour les 5 œuvres qui se peignent au chapitre 3). Les images sont dans `public/art/` (grand format) et `public/thumbs/` (vignettes), en WebP, nommées d'après `slug`.
- `src/data/site.js` : contacts, liens WhatsApp, agenda, pays d'exposition.
- `src/i18n.js` : tous les textes en français et en anglais.

## Technique

Vite, Three.js (scène unique : toile, pinceau 3D, peinture en relief, shader de peinture des œuvres), GSAP ScrollTrigger, Lenis. Respecte `prefers-reduced-motion` et propose une version sans 3D si WebGL est indisponible. Déployé sur Vercel (`vercel.json`).
