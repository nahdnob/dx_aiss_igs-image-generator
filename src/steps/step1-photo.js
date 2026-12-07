// =====================================================================
// LANGKAH 1: AMBIL FOTO (kamera langsung / pilih file)
// =====================================================================
import { MAX_SOURCE_PX, PLATE_RATIO } from '@/config/app.js';
import { $ } from '@/support/dom.js';
import { setStep } from './wizard.js';

let stream = null;

/** Buka langkah 1 (dipakai tombol "kembali"). */
export function showPhotoStep() {
    setStep(1);
    camMsg('');
}

/** Pesan di bawah tombol kamera (bad = merah). */
export function camMsg(t, bad) {
    $('camMsg').textContent = t;
    $('camMsg').classList.toggle('err', !!bad);
}

async function startLive() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        camMsg('Kamera langsung tidak tersedia di sini. Pakai tombol "Ambil foto".', true);
        return;
    }
    try {
        stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } },
            audio: false,
        });
        const v = $('vid');
        v.srcObject = stream;
        await v.play();
        $('liveBox').classList.remove('hidden');
        camMsg('* Arahkan kamera ke nameplate, lalu tekan "JEPRET"');
    } catch {
        camMsg('Akses kamera ditolak/tidak tersedia di tampilan ini. Pakai tombol "Ambil foto" (di HP akan membuka kamera).', true);
    }
}

export function stopLive() {
    if (stream) {
        stream.getTracks().forEach((t) => t.stop());
        stream = null;
    }
    $('liveBox').classList.add('hidden');
}

/**
 * Pasang event tombol langkah 1.
 * @param {(src: HTMLCanvasElement, pts?: number[][]) => void} onPhoto dipanggil saat foto siap
 */
export function initPhotoStep(onPhoto) {
    $('btnLive').onclick = startLive;
    $('btnStop').onclick = stopLive;

    $('btnSnap').onclick = () => {
        // 1. ambil frame video
        const v = $('vid'),
            c = document.createElement('canvas');
        c.width = v.videoWidth;
        c.height = v.videoHeight;
        c.getContext('2d').drawImage(v, 0, 0);
        // 2. titik awal = kotak pemandu di layar (margin 12%, rasio nameplate, tengah vertikal)
        const gw = c.width * 0.76,
            gh = gw / PLATE_RATIO,
            gx = c.width * 0.12,
            gy = (c.height - gh) / 2;
        stopLive();
        onPhoto(c, [
            [gx, gy],
            [gx + gw, gy],
            [gx + gw, gy + gh],
            [gx, gy + gh],
        ]);
    };

    $('fPhoto').onchange = (e) => {
        const f = e.target.files[0];
        if (!f) return;
        const img = new Image();
        img.onload = () => {
            // perkecil foto besar supaya proses tetap ringan
            const k = Math.min(1, MAX_SOURCE_PX / Math.max(img.naturalWidth, img.naturalHeight));
            const c = document.createElement('canvas');
            c.width = Math.round(img.naturalWidth * k);
            c.height = Math.round(img.naturalHeight * k);
            c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
            URL.revokeObjectURL(img.src);
            stopLive();
            onPhoto(c);
        };
        img.onerror = () => camMsg('Gambar tidak bisa dibuka.', true);
        img.src = URL.createObjectURL(f);
        e.target.value = '';
    };

    // matikan kamera kalau tab ditutup / pindah halaman
    window.addEventListener('pagehide', stopLive);
}
