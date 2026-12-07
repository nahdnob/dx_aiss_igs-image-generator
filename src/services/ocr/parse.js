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
export const toLet = (s) =>
    s
        .replace(/0/g, 'O')
        .replace(/1/g, 'I')
        .replace(/5/g, 'S')
        .replace(/8/g, 'B')
        .replace(/2/g, 'Z')
        .replace(/6/g, 'G')
        .replace(/7/g, 'T')
        .replace(/4/g, 'A');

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

/**
 * Part Number yang PERSIS sesuai format: satu baris utuh (tanpa spasi) = 2 + 6 + "-" + 4 karakter.
 * Berbeda dengan parsePN yang mencari potongan di mana saja (bisa salah potong
 * bila OCR menyisipkan karakter ekstra, mis. JK0359100-0084 → KO359100-0084).
 */
export function parsePNStrict(t) {
    for (const line of clean(t).split('\n')) {
        const m = line.replace(/\s+/g, '').match(/^([A-Z0-9]{2})([A-Z0-9]{6})-*([A-Z0-9]{4})$/);
        if (m) return toLet(m[1]) + toDig(m[2]) + '-' + toDig(m[3]);
    }
    return '';
}

/**
 * Pilih Part Number dari beberapa hasil baca (variasi gambar).
 * Suara = (2 bila persis sesuai format, 1 bila hasil potongan) × keyakinan Tesseract (0..1).
 * Jadi dua hasil yang sama-sama sesuai format diputuskan oleh keyakinannya.
 * @param {Array<string | {text: string, conf?: number}>} reads teks mentah OCR (+ keyakinan 0..100)
 */
export function votePN(reads) {
    const votes = new Map();
    for (const r of reads) {
        const { text, conf = 100 } = typeof r === 'string' ? { text: r } : r;
        const strict = parsePNStrict(text),
            v = strict || parsePN(text);
        if (v) votes.set(v, (votes.get(v) || 0) + (strict ? 2 : 1) * (conf / 100));
    }
    let best = '',
        top = 0;
    for (const [v, n] of votes) if (n > top) [best, top] = [v, n];
    return best;
}

/** Customer P/No. (pita atas plat), mis. BYW-H594A-10 */
export function parseCode(t) {
    for (const line of clean(t).split('\n')) {
        const s = line.replace(/\s+/g, '');
        const m = s.match(/([A-Z0-9])([A-Z0-9]{2})-+([A-Z0-9]{4,6})-+([A-Z0-9]{2})/);
        if (m) return toLet(m[1]) + toDig(m[2]) + '-' + m[3] + '-' + toDig(m[4]);
    }
    return '';
}

/** Format Authorization: selalu 4 huruf + 2 angka, mis. TBDY06 */
export const AUTH_RE = /^[A-Z]{4}[0-9]{2}$/;

/** Paksa kandidat 6 karakter ke format auth: 4 posisi pertama → huruf, 2 terakhir → angka (O→0, G→6, …). */
export const fixAuth = (s) => (s.length === 6 ? toLet(s.slice(0, 4)) + toDig(s.slice(4)) : s);

/**
 * Authorization dari satu baris teks OCR.
 * Utamakan kata yang (setelah dikoreksi) cocok format 4 huruf + 2 angka;
 * kalau tidak ada, ambil kata 4-8 karakter yang panjangnya paling dekat ke 6 (untuk diisi manual).
 */
export function parseAuth(t) {
    const toks = clean(t)
        .split(/[\s\-]+/)
        .filter((w) => /^[A-Z0-9]{4,8}$/.test(w) && !/^(DENSO|INDONESIA|12V|I2V)$/.test(w) && /[A-Z]/.test(w));
    const ok = toks.map(fixAuth).find((w) => AUTH_RE.test(w));
    if (ok) return ok;
    toks.sort((a, b) => Math.abs(a.length - 6) - Math.abs(b.length - 6));
    return toks[0] || '';
}

/**
 * Gabungkan kandidat auth: voting per posisi karakter (bila tersedia),
 * kalau tidak voting string utuh. Kandidat 6 karakter dikoreksi ke format 4 huruf + 2 angka.
 * @param {string[]} lines kandidat dari baca per baris
 * @param {Array<Record<string, number>>|null} pos skor per posisi karakter
 */
export function voteAuth(lines, pos) {
    if (pos) {
        // 6 posisi = format auth: suara "O" dan "0" di posisi angka digabung (begitu juga di posisi huruf)
        const norm = pos.length === 6 ? (i, ch) => (i < 4 ? toLet(ch) : toDig(ch)) : (i, ch) => ch;
        const res = pos
            .map((p, i) => {
                const merged = {};
                for (const [ch, v] of Object.entries(p)) merged[norm(i, ch)] = (merged[norm(i, ch)] || 0) + v;
                return (Object.entries(merged).sort((a, b) => b[1] - a[1])[0] || ['?'])[0];
            })
            .join('');
        if (!res.includes('?') && /[A-Z]/.test(res)) return res;
    }
    const votes = {};
    lines.map(fixAuth).forEach((v) => (votes[v] = (votes[v] || 0) + 1 + (AUTH_RE.test(v) ? 0.5 : 0)));
    const top = Object.entries(votes).sort((a, b) => b[1] - a[1])[0];
    return top ? top[0] : '';
}
