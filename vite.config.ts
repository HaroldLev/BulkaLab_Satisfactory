import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => ({
  // Development stays at the root; production builds and preview use the
  // repository subpath required by GitHub Pages.
  base: mode === 'production' ? '/BulkaLab_Satisfactory/' : '/',
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true,
    host: true,
  },
}))
