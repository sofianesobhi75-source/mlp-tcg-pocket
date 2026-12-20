import { defineConfig } from 'vite';

/**
 * Configuration Vite avec chemin relatif (`base: './'`) pour permettre
 * le déploiement sur GitHub Pages sous n'importe quel nom de dépôt.
 */
export default defineConfig({
  base: './',
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    emptyOutDir: true,
  },
});
