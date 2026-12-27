import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

function codeEscapeDevApiPlugin() {
  return {
    name: 'codequest-code-escape-dev-api',
    configureServer(server) {
      server.middlewares.use('/api/code-escape', async (req, res) => {
        const mod = await import('./api/code-escape.js');
        return mod.default(req, res);
      });
      server.middlewares.use('/api/code-tanks', async (req, res) => {
        const mod = await import('./api/code-tanks.js');
        return mod.default(req, res);
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), codeEscapeDevApiPlugin()],
  server: {
    port: 5173,
    open: false,
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom', 'react-router-dom'],
          'vendor-neon': ['@neon/auth'],
          'vendor-firebase': ['firebase/app', 'firebase/auth', 'firebase/firestore', 'firebase/functions'],
          'vendor-monaco': ['@monaco-editor/react'],
          'vendor-icons': ['lucide-react'],
        },
      },
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/test/setup.js',
    css: false,
  },
});
