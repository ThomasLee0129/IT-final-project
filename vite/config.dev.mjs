import { defineConfig } from 'vite';

export default defineConfig({
    base: './',
    build: {
        rollupOptions: {
            output: {
                manualChunks: {
                    phaser: ['phaser']
                }
            }
        },
    },
    server: {
        host: true,
        port: 8080,
        // 避免埠號被占用時自動換埠，導致瀏覽器仍開到舊版本首頁。
        strictPort: true,
        headers: {
            'Cache-Control': 'no-store'
        },
        proxy: {
            '/ws': {
                target: 'http://127.0.0.1:8081',
                ws: true,
                changeOrigin: true
            }
        }
    }
});
