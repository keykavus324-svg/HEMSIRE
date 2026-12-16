import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          supabase: ['@supabase/supabase-js'],
          docxlib: ['docx'],
          xlsxlib: ['xlsx'],
          vendor: ['react', 'react-dom', 'lucide-react', 'papaparse'],
        },
      },
    },
    chunkSizeWarningLimit: 1100,
  },
  server: {
    host: '0.0.0.0',
    port: 5173,
    allowedHosts: true,
  },
  preview: {
    host: '0.0.0.0',
    port: 4173,
    allowedHosts: true,
  },
});
