import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { VitePWA } from 'vite-plugin-pwa';
import { fileURLToPath } from 'node:url';

// '@/...' = folder src/ (seperti namespace App\ di Laravel), mis. import ... from '@/config/template.js'
const src = fileURLToPath(new URL('./src', import.meta.url));

// Dua jenis build:
//   npm run build      → dist/index.html, satu file (dibuka langsung dari file, OCR via CDN)
//   npm run build:pwa  → dist-pwa/, aplikasi yang bisa di-install & jalan offline (OCR ikut tersimpan)
// tag <head> khusus PWA: ikon, warna bilah judul, ikon iPhone
const pwaHead = () => ({
    name: 'pwa-head',
    transformIndexHtml: () => [
        { tag: 'link', attrs: { rel: 'icon', href: 'icons/favicon-32.png', sizes: '32x32' }, injectTo: 'head' },
        { tag: 'link', attrs: { rel: 'apple-touch-icon', href: 'icons/apple-touch-icon.png' }, injectTo: 'head' },
        { tag: 'meta', attrs: { name: 'theme-color', content: '#0284c7' }, injectTo: 'head' },
    ],
});

export default defineConfig(({ mode }) => {
    if (mode !== 'pwa') {
        return {
            base: './',
            publicDir: false,
            resolve: { alias: { '@': src, 'virtual:pwa-register': '/src/pwa/register-stub.js' } },
            plugins: [tailwindcss(), viteSingleFile()],
            build: { target: 'es2020' },
        };
    }

    return {
        base: './',
        publicDir: 'public', // ikon + ocr/ (ocr/ diisi oleh scripts/copy-ocr.mjs)
        resolve: { alias: { '@': src } },
        plugins: [
            tailwindcss(),
            pwaHead(),
            VitePWA({
                registerType: 'autoUpdate', // versi baru dipasang otomatis saat online
                injectRegister: false, // didaftarkan manual di src/pwa/register.js
                manifest: {
                    name: 'IGS Image Generator',
                    short_name: 'Nameplate',
                    description: 'Ambil foto nameplate, luruskan, baca otomatis, lalu download PNG.',
                    lang: 'id',
                    start_url: './',
                    scope: './',
                    display: 'standalone',
                    orientation: 'any',
                    background_color: '#eef2f6',
                    theme_color: '#0284c7',
                    icons: [
                        { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
                        { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
                        { src: 'icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
                    ],
                },
                workbox: {
                    // simpan SEMUA file (termasuk OCR ±17 MB) saat pertama kali dibuka online
                    globPatterns: ['**/*.{html,js,css,png,svg,webp,woff2,wasm,gz}'],
                    maximumFileSizeToCacheInBytes: 12 * 1024 * 1024,
                    navigateFallback: 'index.html',
                    cleanupOutdatedCaches: true,
                },
            }),
        ],
        build: { target: 'es2020', outDir: 'dist-pwa' },
    };
});
