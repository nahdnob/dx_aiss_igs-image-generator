// =====================================================================
// OLAH CITRA DASAR: blur, ambang Otsu, perjelas gambar
// =====================================================================

/** Piksel merah. Di plat bertulisan hitam, merah = tanda spidol/stiker → diabaikan saat membaca teks. */
export const isRed = (d, i) => d[i] > d[i + 1] + 60 && d[i] > d[i + 2] + 60;

/**
 * Plat yang DICETAK merah (pita merah + tulisan merah) bila piksel merah ≥ 15% luas plat.
 * Di plat seperti ini merah = tulisan, jadi tidak boleh dibuang.
 * Coretan spidol di plat hitam biasanya jauh di bawah 15%.
 */
const RED_PLATE_MIN = 0.15;
export function isRedPlate(d) {
    let n = 0;
    for (let i = 0; i < d.length; i += 4) if (isRed(d, i)) n++;
    return n / (d.length / 4) >= RED_PLATE_MIN;
}
/** Kecerahan piksel (luma). */
export const lum = (d, i) => 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];

/** Blur kotak separable (horizontal lalu vertikal). src = Float32Array w×h. */
export function boxBlur(src, w, h, r) {
    const tmp = new Float32Array(src.length),
        out = new Float32Array(src.length);
    for (let y = 0; y < h; y++) {
        let acc = 0;
        const row = y * w;
        for (let x = -r; x <= r; x++) acc += src[row + Math.min(w - 1, Math.max(0, x))];
        for (let x = 0; x < w; x++) {
            tmp[row + x] = acc / (2 * r + 1);
            acc += src[row + Math.min(w - 1, x + r + 1)] - src[row + Math.max(0, x - r)];
        }
    }
    for (let x = 0; x < w; x++) {
        let acc = 0;
        for (let y = -r; y <= r; y++) acc += tmp[Math.min(h - 1, Math.max(0, y)) * w + x];
        for (let y = 0; y < h; y++) {
            out[y * w + x] = acc / (2 * r + 1);
            acc += tmp[Math.min(h - 1, y + r + 1) * w + x] - tmp[Math.max(0, y - r) * w + x];
        }
    }
    return out;
}

/** Ambang terbaik pemisah tinta vs background dari histogram 256 bin. */
export function otsu(hist, tot) {
    let sum = 0;
    for (let i = 0; i < 256; i++) sum += i * hist[i];
    let sB = 0,
        wB = 0,
        best = 0,
        th = 128;
    for (let t = 0; t < 256; t++) {
        wB += hist[t];
        if (!wB) continue;
        const wF = tot - wB;
        if (!wF) break;
        sB += t * hist[t];
        const mB = sB / wB,
            mF = (sum - sB) / wF,
            v = wB * wF * (mB - mF) ** 2;
        if (v > best) {
            best = v;
            th = t;
        }
    }
    return th;
}

// ---------------------------------------------------------------------
// GREYSCALE ADAPTIF
// Rumus luma (kecerahan menurut mata manusia) tidak selalu memisahkan
// tulisan dari latar dengan baik. Contoh: tulisan biru di plat kuning
// hampir sama terangnya, tapi di kanal Biru bedanya sangat jelas.
// Jadi untuk setiap area dicoba beberapa kanal, lalu dipakai yang
// paling tajam memisahkan dua kelompok warna (tulisan vs latar).
// ---------------------------------------------------------------------

/** Kanal kandidat. Index 0 (luma) = pilihan default. */
export const CHANNELS = [
    { name: 'luma', get: lum },
    { name: 'R', get: (d, i) => d[i] },
    { name: 'G', get: (d, i) => d[i + 1] },
    { name: 'B', get: (d, i) => d[i + 2] },
];

/** Kanal lain dipakai hanya bila minimal sekian kali lebih tajam dari luma (hindari ganti kanal tanpa alasan). */
const SWITCH_MARGIN = 1.25;
/**
 * Skor minimum supaya kanal lain boleh dipakai. Area yang isinya cuma noise kamera
 * (tanpa tulisan) skornya ±2–3 di semua kanal; area bertulisan biasanya > 10.
 */
const MIN_SPLIT = 5;

/**
 * Seberapa jelas tulisan terpisah dari latar: jarak antara dua kelompok warna
 * dibanding sebaran (noise) di dalam tiap kelompok. Rasio Fisher σB² / σW²,
 * dengan σB² dari ambang Otsu terbaik.
 * Kanal yang kontrasnya tinggi TAPI berisik tidak otomatis menang, karena noise ikut dihitung.
 */
export function splitScore(hist, tot) {
    let sum = 0,
        sum2 = 0;
    for (let i = 0; i < 256; i++) {
        sum += i * hist[i];
        sum2 += i * i * hist[i];
    }
    const varT = sum2 / tot - (sum / tot) ** 2; // sebaran total
    let sB = 0,
        wB = 0,
        varB = 0;
    for (let t = 0; t < 256; t++) {
        wB += hist[t];
        if (!wB) continue;
        const wF = tot - wB;
        if (!wF) break;
        sB += t * hist[t];
        const v = (wB / tot) * (wF / tot) * (sB / wB - (sum - sB) / wF) ** 2;
        if (v > varB) varB = v;
    }
    return varB / Math.max(1, varT - varB); // sebaran di dalam kelompok minimal 1 supaya tidak bagi nol
}

/**
 * Pilih kanal greyscale terbaik untuk area persegi di data piksel RGBA.
 * Piksel merah (tanda spidol, lihat isRed) tidak ikut dihitung, kecuali keepRed (plat dicetak merah).
 * @param {Uint8ClampedArray} d data piksel RGBA
 * @param {number} w lebar gambar
 * @param {number[]} [rect] [x0, y0, x1, y1] area yang dinilai (default: seluruh gambar)
 * @param {boolean} [keepRed] true = piksel merah ikut dinilai (plat dicetak merah)
 * @returns {{ name: string, get: (d, i) => number }} salah satu dari CHANNELS
 */
export function pickChannel(d, w, rect, keepRed = false) {
    const h = d.length / 4 / w,
        [x0, y0, x1, y1] = rect || [0, 0, w, h];
    const hists = CHANNELS.map(() => new Uint32Array(256));
    let tot = 0;
    for (let y = y0; y < y1; y++)
        for (let x = x0; x < x1; x++) {
            const i = (y * w + x) * 4;
            if (!keepRed && isRed(d, i)) continue;
            for (let k = 0; k < CHANNELS.length; k++) hists[k][CHANNELS[k].get(d, i) | 0]++;
            tot++;
        }
    if (!tot) return CHANNELS[0];
    const scores = hists.map((hs) => splitScore(hs, tot));
    let best = 0;
    for (let k = 1; k < scores.length; k++) if (scores[k] > scores[best]) best = k;
    const better = scores[best] >= scores[0] * SWITCH_MARGIN && scores[best] >= MIN_SPLIT;
    return best && better ? CHANNELS[best] : CHANNELS[0];
}

/**
 * Perjelas foto plat: auto levels + kecerahan/kontras + unsharp mask.
 * @param {ImageData} raw
 * @param {number} bright  -60..60
 * @param {number} contrast persen (100 = normal)
 * @param {number} sharp   persen (0 = mati)
 */
export function enhance(raw, bright, contrast, sharp) {
    const pw = raw.width,
        ph = raw.height,
        n = pw * ph,
        d = raw.data,
        hist = new Uint32Array(256);
    // 1. auto levels: buang 0.5% piksel tergelap & terterang
    for (let i = 0; i < n; i++) hist[lum(d, i * 4) | 0]++;
    let lo = 0,
        hi = 255,
        acc = 0;
    for (let i = 0; i < 256; i++) {
        acc += hist[i];
        if (acc > n * 0.005) {
            lo = i;
            break;
        }
    }
    acc = 0;
    for (let i = 255; i >= 0; i--) {
        acc += hist[i];
        if (acc > n * 0.005) {
            hi = i;
            break;
        }
    }
    const span = Math.max(30, hi - lo);
    // 2. blur per channel untuk unsharp mask
    const blur =
        sharp > 0
            ? [0, 1, 2].map((c) => {
                  const ch = new Float32Array(n);
                  for (let i = 0; i < n; i++) ch[i] = d[i * 4 + c];
                  return boxBlur(boxBlur(ch, pw, ph, 2), pw, ph, 1);
              })
            : null;
    // 3. gabungkan semua
    const out = new ImageData(pw, ph),
        od = out.data,
        cf = contrast / 100,
        amt = sharp / 100;
    for (let i = 0; i < n; i++) {
        for (let c = 0; c < 3; c++) {
            let v = d[i * 4 + c];
            if (blur) v += amt * (v - blur[c][i]);
            v = ((v - lo) * 255) / span;
            v = (v - 128) * cf + 128 + bright;
            od[i * 4 + c] = v < 0 ? 0 : v > 255 ? 255 : v;
        }
        od[i * 4 + 3] = 255;
    }
    return out;
}
