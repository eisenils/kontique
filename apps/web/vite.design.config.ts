import { resolve } from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// Builds the design system as ONE self-contained HTML file (JS, CSS and fonts inlined)
// that opens by double-click and can be attached to a Claude project: docs/design-system.html
export default defineConfig({
  plugins: [react(), tailwindcss(), viteSingleFile()],
  publicDir: false,
  build: {
    target: 'es2022',
    outDir: resolve(import.meta.dirname, '../../docs'),
    emptyOutDir: false,
    rollupOptions: { input: resolve(import.meta.dirname, 'design-system.html') },
  },
});
