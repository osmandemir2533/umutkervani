import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

/**
 * Canlı site: https://balikesirumutkervani.com/ (özel domain, kökte yayın)
 * Eski adres https://osmandemir2533.github.io/umutkervani/ artık çalışmaz (base yolu değişti).
 */
const PAGES_BASE = '/'

export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss()],
  // Lokal `npm run dev` ve production build → `/`
  base: mode === 'production' ? PAGES_BASE : '/',
}))

/*
 * إِنَّ اللَّهَ يَأْمُرُ بِالْعَدْلِ وَالْإِحْسَانِ
 * "Şüphesiz Allah adaleti ve iyiliği emreder." (Nahl 16/90)
 */
