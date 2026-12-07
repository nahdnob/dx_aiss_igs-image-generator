// =====================================================================
// OCR: Tesseract.js dimuat saat pertama kali dibutuhkan
// readPlate() mengembalikan { code, pn, auth, raw } — tidak menyentuh DOM form,
// jadi tampilan diatur oleh steps/step3-result.js.
// =====================================================================
import { OCR } from '@/config/app.js';
import { isRedPlate } from '@/services/image/imaging.js';
import { clean, parseAuth, parseCode, parsePN, parsePNStrict, voteAuth, votePN } from './parse.js';
import { authBoxes, authRoi, inkMask, maskCanvas, region } from './segment.js';

let worker = null;

function loadScript(src) {
    return new Promise((ok, no) => {
        const s = document.createElement('script');
        s.src = src;
        s.onload = ok;
        s.onerror = no;
        document.head.appendChild(s);
    });
}

async function getWorker(onStatus) {
    if (worker) return worker;
    if (!window.Tesseract) await loadScript(OCR.paths.script);
    const { workerPath, corePath, langPath } = OCR.paths;
    worker = await window.Tesseract.createWorker('eng', 1, {
        workerPath,
        corePath,
        langPath,
        gzip: true,
        workerBlobURL: !OCR.isHttp,
        logger: (m) => {
            if (m.status && m.progress != null && m.status.includes('load'))
                onStatus(`Menyiapkan pembaca teks… ${Math.round(m.progress * 100)}%`);
        },
    });
    return worker;
}

/** Authorization number: campuran huruf & angka → baca per baris + per karakter, lalu voting. */
async function readAuth(w, src, raw, roi, keepRed) {
    const lines = [];
    // 1. baca per baris dari crop biasa (beberapa varian)
    await w.setParameters({ tessedit_pageseg_mode: '7' });
    for (const [sc, bin] of [
        [2, false],
        [3, false],
        [2, true],
    ]) {
        const t = (await w.recognize(region(src, ...roi, { scale: sc, binar: bin, keepRed }))).data.text;
        raw.push('[Auth] ' + t.trim());
        const v = parseAuth(t);
        if (v) lines.push(v);
    }
    // 2. crop rapat hasil segmentasi, baca per baris lagi
    const mk = inkMask(src, roi, 1.5, keepRed),
        boxes = authBoxes(mk);
    raw.push('[Auth] segmen: ' + (boxes ? boxes.length : 0) + ', kanal: ' + mk.channel);
    let pos = null;
    if (boxes && boxes.length >= 4 && boxes.length <= 8) {
        const all = {
            x0: boxes[0].x0,
            x1: boxes[boxes.length - 1].x1,
            y0: Math.min(...boxes.map((b) => b.y0)),
            y1: Math.max(...boxes.map((b) => b.y1)),
        };
        for (const thick of [0, 1]) {
            const t = (await w.recognize(maskCanvas(mk, all, { targetH: 40, stretch: 1.3, thick, pad: 24 }))).data.text;
            raw.push('[Auth/crop] ' + t.trim());
            const v = parseAuth(t);
            if (v) lines.push(v);
        }
        // 3. baca per karakter (psm 10), gabung dengan hasil baris yang panjangnya cocok
        const n = boxes.length;
        pos = boxes.map(() => ({}));
        const add = (i, ch, wt) => {
            if (ch) pos[i][ch] = (pos[i][ch] || 0) + wt;
        };
        lines.filter((v) => v.length === n).forEach((v) => [...v].forEach((ch, i) => add(i, ch, 1.2)));
        await w.setParameters({ tessedit_pageseg_mode: '10' });
        const per = [];
        for (let i = 0; i < n; i++) {
            let s = '';
            for (const opt of [{ thick: 0 }, { thick: 1 }, { gray: true }]) {
                const r = (await w.recognize(maskCanvas(mk, boxes[i], { targetH: 48, stretch: 1.2, ...opt }))).data;
                const ch = clean(r.text).replace(/[^A-Z0-9]/g, '')[0] || '';
                add(i, ch, 0.5 + (r.confidence || 0) / 100);
                s += ch || '?';
            }
            per.push(s);
        }
        raw.push('[Auth/char] ' + per.join(' '));
    }
    // 4. voting per posisi, cadangan voting string utuh
    return voteAuth(lines, pos);
}

/**
 * Baca Customer P/No. (code), Part Number, dan Authorization dari foto plat.
 * @param {HTMLCanvasElement} src foto plat (sudah diluruskan & diperjelas)
 * @param {object|null} layout hasil plateLayout()
 * @param {(msg: string) => void} onStatus
 */
export async function readPlate(src, layout, onStatus) {
    const w = await getWorker(onStatus),
        raw = [],
        R = OCR.roi;
    await w.setParameters({ tessedit_char_whitelist: OCR.whitelist, tessedit_pageseg_mode: '7' });
    // plat dicetak merah → merah = tulisan (jangan dibuang seperti tanda spidol)
    const keepRed = isRedPlate(src.getContext('2d').getImageData(0, 0, src.width, src.height).data);
    // 1. Customer P/No. di pita atas (teks putih di pita hitam/merah → invert)
    onStatus('Membaca Customer P/No.…');
    const c1 = region(src, ...R.code, { invert: true, keepRed });
    const r1 = (await w.recognize(c1)).data.text;
    raw.push('[Cust P/No] ' + r1.trim());
    // 2. part number
    onStatus('Membaca Part Number…');
    const c2 = region(src, ...R.pn, { keepRed });
    const d2 = (await w.recognize(c2)).data,
        r2 = d2.text;
    raw.push('[P/No] ' + r2.trim());
    // hasil pertama tidak persis sesuai format → baca ulang dengan variasi gambar, lalu voting
    const pnReads = [{ text: r2, conf: d2.confidence }];
    if (!parsePNStrict(r2)) {
        // variasi: diperbesar, dan kanal greyscale lain (kanal otomatis kadang menambah karakter palsu)
        const alt = c2.dataset.channel === 'luma' ? 'B' : 'luma';
        for (const opt of [{ scale: 3 }, { channel: alt }, { channel: alt, scale: 3 }]) {
            const d = (await w.recognize(region(src, ...R.pn, { keepRed, ...opt }))).data;
            raw.push(`[P/No ulang] ${d.text.trim()} (yakin ${Math.round(d.confidence)}%)`);
            pnReads.push({ text: d.text, conf: d.confidence });
        }
    }
    // 3. authorization number
    onStatus('Membaca Authorization No.…');
    let auth = '';
    try {
        auth = await readAuth(w, src, raw, authRoi(layout, R.auth, src.width, src.height), keepRed);
    } catch (e) {
        console.log('Auth OCR error', e);
    }
    let code = parseCode(r1),
        pn = votePN(pnReads);
    // 4. cadangan: baca seluruh plat dalam mode blok
    if (!code || !pn || !auth) {
        await w.setParameters({ tessedit_pageseg_mode: '6' });
        const a = (await w.recognize(region(src, 0, 0.4, 1, 1, { scale: 1.5, keepRed }))).data.text;
        const b = (await w.recognize(region(src, 0, 0, 1, 0.45, { invert: true, scale: 1.5, keepRed }))).data.text;
        raw.push('[Plate] ' + a.trim(), '[Band] ' + b.trim());
        code = code || parseCode(b) || parseCode(a);
        pn = pn || parsePN(a);
        if (!auth) {
            const l = clean(a)
                .split('\n')
                .find((x) => /12V|I2V/.test(x.replace(/\s/g, '')));
            auth = parseAuth(l || '');
        }
    }
    await w.setParameters({ tessedit_pageseg_mode: '7' });
    // kanal greyscale yang dipakai (luma = normal; R/G/B = greyscale adaptif aktif)
    raw.unshift(`[Kanal] Cust=${c1.dataset.channel}, P/No=${c2.dataset.channel}` + (keepRed ? ' · plat merah' : ''));
    return { code, pn, auth, raw };
}
