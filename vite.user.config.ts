import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react-swc';
import path from 'path';

const ROOT = path.resolve(__dirname);

// Standalone user watch app — port 3002
// Admin app:  npm run dev  → http://localhost:8080
// User app:   npm run user → http://localhost:3002
export default defineConfig({
    // Keep root at project root so all src files are accessible
    root: ROOT,
    // Tell Vite to serve user.html instead of index.html
    // by overriding the index document
    server: {
        host: '::',
        port: 3002,
        hmr: { overlay: false },
        // Allow serving from project root
        fs: {
            allow: [ROOT],
        },
    },
    plugins: [
        react(),
        // Intercept requests for / and redirect to user.html
        {
            name: 'user-html-middleware',
            configureServer(server) {
                server.middlewares.use((req, _res, next) => {
                    if (req.url === '/' || req.url === '/index.html' || req.url === '') {
                        req.url = '/user.html';
                    }
                    next();
                });
            },
        },
    ],
    resolve: {
        alias: {
            '@': path.resolve(ROOT, './src'),
        },
    },
    build: {
        outDir: path.resolve(ROOT, 'dist-user'),
        emptyOutDir: true,
        rollupOptions: {
            input: { main: path.resolve(ROOT, 'user.html') },
        },
    },
});
