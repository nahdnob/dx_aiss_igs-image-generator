// =====================================================================
// KONFIGURASI GAMBAR OUTPUT (PNG 1596 × 934)
// Teks, posisi, warna, dan font yang digambar oleh services/output/nameplate-image.js.
// File ini yang PALING SERING DIEDIT.
// =====================================================================

// ---- font gambar output ----
export const FONT = 'Arial, "Liberation Sans", Helvetica, sans-serif';
export const FCOND = '"RC", "Arial Narrow", Arial, sans-serif';

// ---- ukuran kanvas ----
export const SCALE = 2; // output = W×SCALE × H×SCALE = 1596 × 934 px
export const W = 798; // ukuran kanvas logis
export const H = 467;

// ---- isi & tata letak ----
export const TEMPLATE = {
    checkpoint: 1, // nomor titik cek: tampil di lingkaran & di nama file (mis. 039100-2881-01.PNG)
    title: 'Nameplate',
    notes: [
        'Nameplate tidak terlepas, terbalik, miring, geser, double, atau bubble.',
        'P/No. Denso benar sesuai kanban. Terbaca jelas, tidak gores, tidak berbayang, tidak ada material asing',
        'Authorization number benar, terbaca jelas, tidak gores, tidak berbayang, tidak ada material asing',
    ],
    plate: { x: 248, y: 211, w: 258, h: 132 }, // posisi nameplate besar di kanvas
    ecuArea: { x: 8, y: 172, w: 230, h: 190 }, // area gambar ECU default
    ecuUserArea: { x: 12, y: 176, w: 222, h: 182 }, // area bila ECU diganti foto sendiri
    // posisi oval nameplate kecil, relatif terhadap gambar ECU (0..1), diputar 180°
    ecuLabel: { cx: 0.325, cy: 0.376, w: 0.26, h: 0.165, rot: Math.PI },
    // kotak merah default bila baris teks tidak terdeteksi: [x, y, w, h]
    defaultBoxes: { pn: [253.5, 272, 198.5, 22], au: [351, 297, 101, 21] },
};

// ---- warna ----
export const COL = {
    frame: '#1f1e2a',
    blue: '#a0cff6',
    orange: '#ffcc99',
    red: '#e00000',
    tri: '#bfe3e3',
};
