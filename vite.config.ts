import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, loadEnv } from 'vite';

const API_FILES: Record<string, string> = {
  '/api/create-order': '/api/create-order.ts',
  '/api/create-razorpay-order': '/api/create-order.ts',
  '/api/verify-payment': '/api/verify-payment.ts',
  '/api/verify-razorpay-payment': '/api/verify-payment.ts',
  '/api/create-cod-order': '/api/create-cod-order.ts',
};

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      {
        // Runs the same files locally that Vercel runs on the live site
        name: 'local-api',
        configureServer(server) {
          server.middlewares.use(async (req, res, next) => {
            const file = API_FILES[req.url?.split('?')[0] ?? ''];
            if (!file) return next();

            // Real environment variables win over .env, as on Vercel
            for (const [key, value] of Object.entries(loadEnv(mode, process.cwd(), ''))) {
              process.env[key] ??= value;
            }
            let body = '';
            for await (const chunk of req) body += chunk;
            const vercelRes = Object.assign(res, {
              status(code: number) {
                res.statusCode = code;
                return vercelRes;
              },
              json(data: unknown) {
                res.setHeader('Content-Type', 'application/json');
                res.end(JSON.stringify(data));
                return vercelRes;
              },
            });
            try {
              const { default: handler } = await server.ssrLoadModule(file);
              await handler(Object.assign(req, { body }), vercelRes);
            } catch (err) {
              next(err);
            }
          });
        },
      },
    ],
  };
});
