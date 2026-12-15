// =====================================================================
// GAMBAR TITIK CEK TETAP (02, 03, 04)
// Gambar ini sama untuk semua part; ikut disimpan ke folder output dengan
// nama sesuai Part Number, mis. 039100-2881-02.PNG.
// Untuk mengganti gambar: timpa file di src/assets/images/checkpoints/.
// Untuk menambah titik cek: taruh file baru di sana lalu tambahkan di daftar ini.
// =====================================================================
import cp02 from '@/assets/images/checkpoints/02.png';
import cp03 from '@/assets/images/checkpoints/03.png';
import cp04 from '@/assets/images/checkpoints/04.png';

/** Daftar [nomor titik cek, url gambar]. */
export const CHECKPOINT_IMAGES = [
    [2, cp02],
    [3, cp03],
    [4, cp04],
];

/** Ambil isi gambar titik cek sebagai Blob. */
export async function checkpointBlob(url) {
    const r = await fetch(url);
    if (!r.ok) throw new Error('Gambar titik cek tidak bisa dimuat');
    return r.blob();
}
