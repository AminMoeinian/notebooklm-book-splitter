import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Use relative base path so it works seamlessly on GitHub Pages
// regardless of repository name (e.g., https://user.github.io/repo/)
export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    target: 'esnext',
  },
});
