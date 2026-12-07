// Tes parser OCR. Jalankan: npm test
// Tips: kalau ada hasil baca yang salah di lapangan, salin teks dari panel
// "Teks mentah hasil baca" ke sini sebagai kasus baru, lalu perbaiki src/services/ocr/parse.js.
import { describe, expect, it } from 'vitest';
import { clean, parseAuth, parseCode, parsePN, toDig, toLet, voteAuth } from '@/services/ocr/parse.js';

describe('toDig / toLet', () => {
    it('mengoreksi huruf yang mirip angka', () => {
        expect(toDig('O1ISBZ')).toBe('011582');
    });
    it('mengoreksi angka yang mirip huruf', () => {
        expect(toLet('0158')).toBe('OISB');
    });
});

describe('clean', () => {
    it('huruf besar, strip seragam, buang simbol', () => {
        expect(clean('jk039100—1800 *#')).toBe('JK039100-1800 ');
    });
});

describe('parsePN', () => {
    it('format normal', () => {
        expect(parsePN('JK039100-1800')).toBe('JK039100-1800');
    });
    it('dengan spasi & huruf kecil', () => {
        expect(parsePN('jk 039100 - 1800')).toBe('JK039100-1800');
    });
    it('strip hilang terbaca', () => {
        expect(parsePN('JK0391001800')).toBe('JK039100-1800');
    });
    it('koreksi salah baca: O→0 di angka, 1→I di prefix', () => {
        expect(parsePN('J1O39IOO-I8OO')).toBe('JI039100-1800');
    });
    it('cari di baris kedua', () => {
        expect(parsePN('DENSO\nJK039100-1800\n')).toBe('JK039100-1800');
    });
    it('kosong bila tidak cocok', () => {
        expect(parsePN('DENSO 12V')).toBe('');
    });
    // CATATAN: teks huruf panjang (≥12 karakter tanpa spasi) masih lolos sebagai P/No.
    // Ini perilaku dari versi asli. Bila ingin diperketat (mis. wajib ada ≥4 angka asli),
    // ubah parsePN lalu ganti harapan di bawah menjadi ''.
    it('perilaku saat ini: "DENSO INDONESIA" terbaca sebagai P/No. palsu', () => {
        expect(parsePN('DENSO INDONESIA')).toBe('DEN501N0-0NE5');
    });
});

describe('parseCode', () => {
    it('format normal', () => {
        expect(parseCode('BYW-H594A-10')).toBe('BYW-H594A-10');
    });
    it('strip ganda & salah baca angka di akhir', () => {
        expect(parseCode('BYW--H594A--IO')).toBe('BYW-H594A-10');
    });
    it('kosong bila tidak cocok', () => {
        expect(parseCode('12V')).toBe('');
    });
});

describe('parseAuth', () => {
    it('ambil kata yang mengandung huruf, abaikan 12V/DENSO', () => {
        expect(parseAuth('DENSO 12V AB12CD')).toBe('AB12CD');
    });
    it('pilih yang panjangnya paling dekat 6', () => {
        expect(parseAuth('ABCD AB12CD ABCDEFGH')).toBe('AB12CD');
    });
    it('kata tanpa huruf diabaikan', () => {
        expect(parseAuth('123456')).toBe('');
    });
});

describe('voteAuth', () => {
    it('voting per posisi bila semua posisi terisi', () => {
        const pos = [{ A: 2, 4: 1 }, { B: 1 }, { '1': 3 }, { '2': 1 }];
        expect(voteAuth([], pos)).toBe('AB12');
    });
    it('cadangan: voting string utuh, panjang 6 diberi bonus', () => {
        expect(voteAuth(['ABCDE', 'AB12CD', 'ABCDE', 'AB12CD'], null)).toBe('AB12CD');
    });
    it('posisi kosong → pakai voting string', () => {
        expect(voteAuth(['XY12Z9'], [{ X: 1 }, {}])).toBe('XY12Z9');
    });
    it('tidak ada kandidat', () => {
        expect(voteAuth([], null)).toBe('');
    });
});
