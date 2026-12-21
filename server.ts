/**
 * CaseQuill Full-Stack Entry Server (Express + Vite dev middleware / static prod dist).
 *
 * Serves:
 * - /api/clinical/*  (Server-side Gemini clinical history-taking & reasoning engine)
 * - /                (Vite SPA dev middleware in development, dist/ static assets in production)
 */

import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import { createClinicalAiRouter } from './server/clinical-ai-service.ts';

const PORT = Number(process.env.PORT ?? 3000);
const isProduction = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '512kb' }));

  // Mount server-side Gemini AI Clinical Reasoning routes
  app.use('/api/clinical', createClinicalAiRouter());

  if (!isProduction) {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
        watch: process.env.DISABLE_HMR === 'true' ? null : {},
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Production build not found. Run npm run build.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(
      `CaseQuill server listening on http://localhost:${PORT} (mode=${isProduction ? 'production' : 'development'}, clinicalAI=${Boolean(process.env.GEMINI_API_KEY?.trim()) ? 'configured' : 'missing_key'})`,
    );
  });
}

startServer().catch((err) => {
  console.error('Failed to start CaseQuill server:', err);
  process.exit(1);
});
