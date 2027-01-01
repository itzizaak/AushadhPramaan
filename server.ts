import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { POST as mapColumnsPost } from './api/map-columns.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function getCliArg(name: string): string | undefined {
  const idx = process.argv.indexOf(`--${name}`);
  if (idx !== -1 && idx + 1 < process.argv.length) {
    return process.argv[idx + 1];
  }
  const prefix = `--${name}=`;
  const match = process.argv.find((arg) => arg.startsWith(prefix));
  return match ? match.slice(prefix.length) : undefined;
}

const cliPort = Number(getCliArg('port'));
const PORT =
  Number.isFinite(cliPort) && cliPort > 0
    ? cliPort
    : Number(process.env.PORT) || 3000;
const HOST = getCliArg('host') || '0.0.0.0';
const isProduction = process.env.NODE_ENV === 'production';

async function handleMapColumnsExpress(req: Request, res: Response): Promise<void> {
  try {
    const webRequest = new globalThis.Request(`http://localhost:${PORT}/api/map-columns`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(req.body ?? {}),
    });
    const webResponse = await mapColumnsPost(webRequest);
    const data = await webResponse.json();
    res.status(webResponse.status).json(data);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to complete AI column mapping.';
    console.error('Map columns adapter error:', message);
    res.status(500).json({
      error: 'AI column mapping failed. Please verify or assign columns manually.',
    });
  }
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '512kb' }));

  // Health check endpoint
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', service: 'aushadhpraman' });
  });

  // Delegate to standalone Vercel serverless handler (api/map-columns.ts)
  app.post('/api/map-columns', handleMapColumnsExpress);
  app.post('/api/ai/map-columns', handleMapColumnsExpress);

  // Frontend serving: Vite middleware in dev, static dist/ in production
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, '.');
    const staticDir = path.basename(distDir) === 'dist' ? distDir : path.resolve(__dirname, 'dist');
    app.use(express.static(staticDir));
    app.use((req: Request, res: Response, next) => {
      if (req.path.startsWith('/api/')) {
        next();
        return;
      }
      res.sendFile(path.join(staticDir, 'index.html'));
    });
  }

  app.listen(PORT, HOST, () => {
    console.log(`AushadhPraman server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start AushadhPraman server:', err);
  process.exit(1);
});
