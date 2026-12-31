import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Servi par Express sous /v2 (voir server.js). Une entrée HTML par route.
// `--mode public` (déploiement Vercel) ne compile que les pages ouvertes aux visiteurs.
export default defineConfig(({ mode }) => ({
  base: '/v2/',
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': path.resolve(__dirname, './src') },
  },
  server: {
    port: 5173,
    // Toutes les routes /api/* (y compris /api/ask → /api/rag-ask) passent par Express.
    proxy: { '/api': 'http://localhost:3000' },
  },
  build: {
    rollupOptions: {
      input: {
        main: path.resolve(__dirname, 'index.html'),
        'mentions-legales': path.resolve(__dirname, 'mentions-legales.html'),
        introuvable: path.resolve(__dirname, 'introuvable.html'),
        confiance: path.resolve(__dirname, 'confiance.html'),
        charger: path.resolve(__dirname, 'charger.html'),
        groupes: path.resolve(__dirname, 'groupes.html'),
        echange: path.resolve(__dirname, 'echange.html'),
        'vue-cockpit': path.resolve(__dirname, 'vue-cockpit.html'),
        ...(mode === 'public' ? {} : {
          'sign-in': path.resolve(__dirname, 'sign-in.html'),
          dashboard: path.resolve(__dirname, 'dashboard.html'),
          cockpit: path.resolve(__dirname, 'cockpit.html'),
        }),
      },
    },
  },
}))
