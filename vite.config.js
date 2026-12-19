import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  server: { port: 3000, open: true },
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        detail: resolve(__dirname, 'detail.html'),
        edit: resolve(__dirname, 'edit.html'),
        import: resolve(__dirname, 'import.html'),
      },
    },
  },
});
