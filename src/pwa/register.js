// =====================================================================
// PWA: daftarkan service worker (hanya di build PWA, lewat https/localhost)
// Toast pojok kanan bawah HANYA muncul saat aplikasi pertama kali disimpan
// untuk offline. Setelah tersimpan, toast tidak muncul lagi di pembukaan berikutnya.
// =====================================================================
import { registerSW } from 'virtual:pwa-register';
import { $ } from '@/support/dom.js';

const HIDE_AFTER_MS = 4000; // lama toast "Siap dipakai offline" tampil sebelum hilang

let hideTimer = null;
function toast(text, state) {
    clearTimeout(hideTimer);
    $('toastText').textContent = text;
    const ico = $('toastIco');
    ico.className = 'toast-ico ' + state; // 'spin' = sedang mengunduh, 'ok' = selesai
    ico.textContent = state === 'ok' ? '✓' : '';
    $('toast').classList.add('show');
}
function hideToast(delay = 0) {
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => $('toast').classList.remove('show'), delay);
}

export async function initPWA() {
    // build single-file / dibuka dari file:// → tidak ada service worker
    if (import.meta.env.MODE !== 'pwa' || !('serviceWorker' in navigator) || !isSecureContext) return;

    // controller sudah ada = aplikasi sudah tersimpan untuk offline → tanpa toast
    const firstTime = !navigator.serviceWorker.controller;
    if (firstTime) toast('Menyimpan aplikasi untuk offline…', 'spin');

    registerSW({
        immediate: true,
        onOfflineReady() {
            if (!firstTime) return;
            toast('Siap dipakai offline', 'ok');
            hideToast(HIDE_AFTER_MS);
        },
        onRegisterError: () => hideToast(),
    });

    // minta browser tidak menghapus cache otomatis saat ruang penyimpanan menipis
    try {
        if (navigator.storage && navigator.storage.persist) await navigator.storage.persist();
    } catch {}
}
