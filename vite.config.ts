import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import pkg from './package.json' with { type: 'json' }

// La app solo se usa dentro del programa de Windows (Tauri) y del APK de Android (Capacitor): base "/" y sin service worker.
export default defineConfig({
  base: '/',
  clearScreen: false,
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  server: { port: 5173, strictPort: true },
  plugins: [react()],
  optimizeDeps: { exclude: ['@ffmpeg/ffmpeg', '@ffmpeg/util'] },
  test: { environment: 'node', include: ['src/**/*.test.ts'] },
})
