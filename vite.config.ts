import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'

const fontPackages = ['cormorant-garamond', 'manrope', 'marck-script']

export default defineConfig({
  build: { rollupOptions: { input: ['index.html', 'sending.html'] } },
  base: process.env.PAGES_BASE_PATH ? `${process.env.PAGES_BASE_PATH.replace(/\/$/, '')}/` : '/',
  plugins: [{
    name: 'font-licenses',
    apply: 'build',
    generateBundle() {
      for (const font of fontPackages) {
        const source = readFileSync(new URL(`./node_modules/@fontsource/${font}/LICENSE`, import.meta.url))
        this.emitFile({ type: 'asset', fileName: `licenses/${font}-OFL.txt`, source })
      }
    },
  }],
})
