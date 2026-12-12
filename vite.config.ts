import path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

function localApiDevPlugin(): Plugin {
  return {
    name: 'lostandfound-local-api',
    configureServer(server) {
      const env = loadEnv(server.config.mode, process.cwd(), '');
      for (const [key, value] of Object.entries(env)) {
        if (process.env[key] === undefined) {
          process.env[key] = value;
        }
      }

      server.middlewares.use('/api', async (req: IncomingMessage, res: ServerResponse, next) => {
        try {
          const urlPath = (req.url || '/').split('?')[0].replace(/^\/+/, '');
          const routeName = urlPath.split('/')[0];
          if (!routeName || routeName.startsWith('_')) {
            next();
            return;
          }

          const handlerPath = path.resolve(__dirname, `./api/${routeName}.ts`);
          const mod = await server.ssrLoadModule(handlerPath);
          if (typeof mod.default !== 'function') {
            res.statusCode = 404;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: `API route /api/${routeName} not found` }));
            return;
          }

          await mod.default(req, res);
        } catch (err) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json');
          res.end(
            JSON.stringify({
              error: err instanceof Error ? err.message : 'Internal API error',
            })
          );
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), localApiDevPlugin()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
});
