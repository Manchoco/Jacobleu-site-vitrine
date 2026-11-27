import { defineConfig } from 'vite';

// Chemins relatifs : le site fonctionne à la racine (Vercel) comme dans un sous-dossier.
export default defineConfig({
  base: './',
  build: { chunkSizeWarningLimit: 900 },
});
