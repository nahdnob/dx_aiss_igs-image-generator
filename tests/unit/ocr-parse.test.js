// Tes parser OCR. Jalankan: npm test
// Tips: kalau ada hasil baca yang salah di lapangan, salin teks dari panel
// "Teks mentah hasil baca" ke sini sebagai kasus baru, lalu perbaiki src/services/ocr/parse.js.
import { describe, expect, it } from 'vitest';
import { clean, parseAuth, parseCode, parsePN, parsePNStrict, toDig, toLet, voteAuth, votePN } from '@/services/ocr/parse.js';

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

describe('parsePNStrict', () => {
    it('baris pas format', () => {
        expect(parsePNStrict('JK039100-0084')).toBe('JK039100-0084');
    });
    it('karakter ekstra (kasus plat biru) → ditolak, bukan dipotong', () => {
        expect(parsePNStrict('JK0359100-0084')).toBe('');
        expect(parsePN('JK0359100-0084')).toBe('KO359100-0084'); // parsePN biasa salah potong
    });
});

describe('votePN', () => {
    it('kasus plat biru: hasil pas format menang atas hasil potongan', () => {
        expect(votePN(['JK0359100-0084', 'JK039100-0084'])).toBe('JK039100-0084');
    });
    it('dua hasil pas format tapi berbeda → yang keyakinannya lebih tinggi', () => {
        const reads = [
            { text: 'JK0359100-0084', conf: 70 },
            { text: 'JK059100-0084', conf: 8 },
            { text: 'JK039100-0084', conf: 58 },
        ];
        expect(votePN(reads)).toBe('JK039100-0084');
    });
    it('tidak ada yang cocok', () => {
        expect(votePN(['DENSO', ''])).toBe('');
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

describe('parseAuth (format 4 huruf + 2 angka)', () => {
    it('format normal, abaikan 12V/DENSO', () => {
        expect(parseAuth('DENSO 12V TBDY06')).toBe('TBDY06');
    });
    it('kasus plat merah: O→0 dan G→6 di posisi angka', () => {
        expect(parseAuth('TBDYOG')).toBe('TBDY06');
    });
    it('angka di posisi huruf dikoreksi: 8→B', () => {
        expect(parseAuth('T8DY06')).toBe('TBDY06');
    });
    it('pilih kata yang cocok format meski ada kata lain', () => {
        expect(parseAuth('ABCD TBDY06 ABCDEFGH')).toBe('TBDY06');
    });
    it('tidak ada yang cocok format → kata paling dekat 6 karakter (untuk dicek manual)', () => {
        expect(parseAuth('TBDY0 XYZ')).toBe('TBDY0');
    });
    it('kata tanpa huruf diabaikan', () => {
        expect(parseAuth('123456')).toBe('');
    });
});

describe('voteAuth', () => {
    it('voting per posisi bila semua posisi terisi', () => {
        const pos = [{ A: 2, 4: 1 }, { B: 1 }, { 1: 3 }, { 2: 1 }];
        expect(voteAuth([], pos)).toBe('AB12');
    });
    it('6 posisi: suara O dan 0 digabung, posisi 5-6 jadi angka (kasus TBDYO6)', () => {
        // baca per baris memberi "O" (bobot lebih besar), baca per karakter memberi "0"
        const pos = [{ T: 3 }, { B: 3 }, { D: 2, O: 1 }, { Y: 3 }, { O: 3.6, 0: 2.4 }, { 6: 3, G: 3.6 }];
        expect(voteAuth([], pos)).toBe('TBDY06');
    });
    it('cadangan: voting string utuh, kandidat yang cocok format diberi bonus', () => {
        expect(voteAuth(['TBDY0', 'TBDYOG', 'TBDY0', 'TBDY06'], null)).toBe('TBDY06');
    });
    it('posisi kosong → pakai voting string', () => {
        expect(voteAuth(['TBDYO6'], [{ T: 1 }, {}])).toBe('TBDY06');
    });
    it('tidak ada kandidat', () => {
        expect(voteAuth([], null)).toBe('');
    });
});
