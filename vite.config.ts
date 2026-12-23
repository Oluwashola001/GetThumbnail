import path from 'path';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

/** Serves the Vercel functions in /api during `npm run dev`. Vercel runs them itself in production. */
function localApi(): Plugin {
  return {
    name: 'local-api',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const route = req.url?.match(/^\/api\/([a-z]+)$/)?.[1];
        if (!route || req.method !== 'POST') return next();
        try {
          const { POST } = await server.ssrLoadModule(`/api/${route}.ts`);
          const chunks: Buffer[] = [];
          for await (const chunk of req) chunks.push(chunk);
          const response: Response = await POST(
            new Request(`http://${req.headers.host}${req.url}`, {
              method: 'POST',
              headers: {
                'content-type': 'application/json',
                host: req.headers.host ?? '',
                origin: req.headers.origin ?? '',
              },
              body: Buffer.concat(chunks),
            }),
          );
          res.writeHead(response.status, { 'content-type': 'application/json' });
          res.end(await response.text());
        } catch (error) {
          next(error);
        }
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  // Only the dev server reads these. Do not add them to `define`: that would publish the keys.
  Object.assign(process.env, loadEnv(mode, '.', 'CLOUDFLARE_'));
  return {
    server: {
      port: 3000,
      host: '0.0.0.0',
    },
    plugins: [react(), tailwindcss(), localApi()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
  };
});
