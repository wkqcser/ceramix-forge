import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig, loadEnv } from 'vite';

const imageProxyPlugin = () => ({
  name: 'local-image-proxy',
  configureServer(server: any) {
    server.middlewares.use('/api/image-proxy', async (req: any, res: any) => {
      try {
        const requestUrl = new URL(req.url || '/', 'http://localhost');
        const imageUrl = requestUrl.searchParams.get('url');

        if (!imageUrl || !/^https?:\/\//i.test(imageUrl)) {
          res.statusCode = 400;
          res.end('Invalid image url');
          return;
        }

        const upstream = await fetch(imageUrl);
        const buffer = Buffer.from(await upstream.arrayBuffer());

        res.statusCode = upstream.status;
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Content-Type', upstream.headers.get('content-type') || 'image/png');
        res.end(buffer);
      } catch (error) {
        res.statusCode = 500;
        res.end(error instanceof Error ? error.message : 'Image proxy failed');
      }
    });
  },
});

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '');

  return {
    plugins: [react(), tailwindcss(), imageProxyPlugin()],
    define: {
      'process.env.GEMINI_API_KEY': JSON.stringify(env.GEMINI_API_KEY),
      'process.env.HUNYUAN3D_API_URL': JSON.stringify(env.HUNYUAN3D_API_URL || 'http://127.0.0.1:8081'),
      'process.env.MODLY_API_URL': JSON.stringify(env.MODLY_API_URL || 'http://127.0.0.1:8000'),
      'process.env.MODLY_MODEL_ID': JSON.stringify(env.MODLY_MODEL_ID || 'sf3d'),
      'process.env.SILICONFLOW_API_BASE': JSON.stringify(env.SILICONFLOW_API_BASE || '/api/siliconflow'),
      'process.env.SILICONFLOW_IMAGE_MODEL': JSON.stringify(env.SILICONFLOW_IMAGE_MODEL || 'Tongyi-MAI/Z-Image-Turbo'),
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR can be disabled in AI Studio via DISABLE_HMR to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      proxy: env.SILICONFLOW_API_KEY ? {
        '/api/siliconflow': {
          target: 'https://api.siliconflow.cn',
          changeOrigin: true,
          rewrite: (proxyPath) => proxyPath.replace(/^\/api\/siliconflow/, '/v1'),
          headers: {
            Authorization: `Bearer ${env.SILICONFLOW_API_KEY}`,
          },
        },
      } : undefined,
    },
  };
});
