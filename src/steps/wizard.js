// =====================================================================
// WIZARD: penunjuk langkah 1-2-3 di atas, tombol "kembali", pesan error
// =====================================================================
import { $ } from '@/support/dom.js';

/** Tampilkan langkah n (1, 2, atau 3) dan tandai langkah sebelumnya sebagai selesai. */
export function setStep(n) {
    ['st1', 'st2', 'st3'].forEach((id, i) => {
        $(id).classList.toggle('on', i + 1 === n);
        $(id).classList.toggle('done', i + 1 < n);
        $('step' + (i + 1)).classList.toggle('hidden', i + 1 !== n);
    });
    $('panel').style.setProperty('--k', n - 2); // penunjuk panel ke langkah aktif
}

/** Pesan merah di bawah tombol download, hilang sendiri setelah 6 detik. */
export function alertMsg(t) {
    $('msg').textContent = t;
    setTimeout(() => ($('msg').textContent = ''), 6000);
}

/**
 * Pasang navigasi: tombol .back dan klik penunjuk langkah yang sudah selesai.
 * @param {{ toPhoto: () => void, toCrop: () => void }} go cara membuka langkah 1 & 2
 */
export function initWizard(go) {
    document.querySelectorAll('.back').forEach((b) => (b.onclick = go.toPhoto));
    $('st1').onclick = () => {
        if ($('st1').classList.contains('done')) go.toPhoto();
    };
    $('st2').onclick = () => {
        if ($('st2').classList.contains('done')) go.toCrop();
    };
}
