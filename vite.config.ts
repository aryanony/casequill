import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { defineConfig } from 'vite';

const ROOT_DIR = import.meta.dirname;

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(ROOT_DIR, 'dist');
          const srcAssets = path.resolve(ROOT_DIR, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, { recursive: true, force: true });
          }
          // Keep prompt/design chat attachments out of production dist/
          const distPromptUploads = path.resolve(distDir, 'assets/aistudio');
          if (fs.existsSync(distPromptUploads)) {
            fs.rmSync(distPromptUploads, { recursive: true, force: true });
          }
        },
      },
    ],
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react', 'dexie', 'zod'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(ROOT_DIR, '.'),
        '@casequill/config': path.resolve(ROOT_DIR, 'packages/config/src/index.ts'),
        '@casequill/schemas': path.resolve(ROOT_DIR, 'packages/schemas/src/index.ts'),
        '@casequill/domain': path.resolve(ROOT_DIR, 'packages/domain/src/index.ts'),
        '@casequill/templates': path.resolve(ROOT_DIR, 'packages/templates/src/index.ts'),
        '@casequill/composer': path.resolve(ROOT_DIR, 'packages/composer/src/index.ts'),
        '@casequill/i18n': path.resolve(ROOT_DIR, 'packages/i18n/src/index.ts'),
        '@casequill/ui': path.resolve(ROOT_DIR, 'packages/ui/src/index.ts'),
      },
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules/react') || id.includes('node_modules/react-dom')) {
              return 'vendor-react';
            }
            if (id.includes('node_modules/dexie') || id.includes('node_modules/zod')) {
              return 'vendor-data';
            }
            if (id.includes('node_modules/@supabase')) {
              return 'vendor-supabase';
            }
            if (id.includes('node_modules/lucide-react')) {
              return 'vendor-icons';
            }
            if (id.includes('packages/templates/')) {
              return 'pkg-templates';
            }
            return undefined;
          },
        },
      },
    },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
    test: {
      environment: 'node',
      include: ['tests/**/*.test.ts'],
    },
  };
});
