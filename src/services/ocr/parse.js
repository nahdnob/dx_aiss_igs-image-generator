// =====================================================================
// PARSING TEKS HASIL OCR → nilai kolom
// Fungsi murni (tanpa DOM) supaya mudah dites: lihat tests/unit/ocr-parse.test.js
// =====================================================================

/** Huruf yang sering salah baca → angka (dipakai di posisi yang pasti angka). */
export const toDig = (s) =>
    s
        .replace(/[OQDU]/g, '0')
        .replace(/[IL|!]/g, '1')
        .replace(/Z/g, '2')
        .replace(/S/g, '5')
        .replace(/B/g, '8')
        .replace(/G/g, '6')
        .replace(/T/g, '7')
        .replace(/A/g, '4');

/** Angka yang sering salah baca → huruf (dipakai di posisi yang pasti huruf). */
export const toLet = (s) => s.replace(/0/g, 'O').replace(/1/g, 'I').replace(/5/g, 'S').replace(/8/g, 'B').replace(/2/g, 'Z');

/** Huruf besar, macam-macam strip jadi "-", buang karakter lain. */
export const clean = (t) =>
    t
        .toUpperCase()
        .replace(/[—–_~=]/g, '-')
        .replace(/[^A-Z0-9\-\n ]/g, '');

/** Part Number: 2 huruf + 6 angka + "-" + 4 angka, mis. JK039100-1800 */
export function parsePN(t) {
    for (const line of clean(t).split('\n')) {
        const s = line.replace(/\s+/g, '');
        const m = s.match(/([A-Z0-9]{2})([A-Z0-9]{6})-+([A-Z0-9]{4})/) || s.match(/([A-Z0-9]{2})([A-Z0-9]{6})([A-Z0-9]{4})/);
        if (m) return toLet(m[1]) + toDig(m[2]) + '-' + toDig(m[3]);
    }
    return '';
}

/** Kode atas, mis. BYW-H594A-10 */
export function parseCode(t) {
    for (const line of clean(t).split('\n')) {
        const s = line.replace(/\s+/g, '');
        const m = s.match(/([A-Z0-9])([A-Z0-9]{2})-+([A-Z0-9]{4,6})-+([A-Z0-9]{2})/);
        if (m) return toLet(m[1]) + toDig(m[2]) + '-' + m[3] + '-' + toDig(m[4]);
    }
    return '';
}

/** Authorization: kata 4-8 karakter yang mengandung huruf, paling dekat ke 6 karakter. */
export function parseAuth(t) {
    const toks = clean(t)
        .split(/[\s\-]+/)
        .filter((w) => /^[A-Z0-9]{4,8}$/.test(w) && !/^(DENSO|INDONESIA|12V|I2V)$/.test(w) && /[A-Z]/.test(w));
    toks.sort((a, b) => Math.abs(a.length - 6) - Math.abs(b.length - 6));
    return toks[0] || '';
}

/**
 * Gabungkan kandidat auth: voting per posisi karakter (bila tersedia),
 * kalau tidak voting string utuh.
 * @param {string[]} lines kandidat dari baca per baris
 * @param {Array<Record<string, number>>|null} pos skor per posisi karakter
 */
export function voteAuth(lines, pos) {
    if (pos) {
        const res = pos.map((p) => (Object.entries(p).sort((a, b) => b[1] - a[1])[0] || ['?'])[0]).join('');
        if (!res.includes('?') && /[A-Z]/.test(res)) return res;
    }
    const votes = {};
    lines.forEach((v) => (votes[v] = (votes[v] || 0) + 1 + (v.length === 6 ? 0.5 : 0)));
    const top = Object.entries(votes).sort((a, b) => b[1] - a[1])[0];
    return top ? top[0] : '';
}
