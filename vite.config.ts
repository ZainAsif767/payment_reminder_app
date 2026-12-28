import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        assetFileNames: asset => asset.names.includes('eng.traineddata.gz') ? 'ocr/[name][extname]' : 'assets/[name]-[hash][extname]',
        onlyExplicitManualChunks: true,
        // Keep the database transport cacheable across UI releases.
        manualChunks(id) {
          if (id.includes('/node_modules/@firebase/webchannel-wrapper/')) return 'webchannel'
          if (id.includes('/node_modules/@firebase/firestore/')) return 'firestore'
        },
      },
    },
  },
})
