// =====================================================================
// GAMBAR OUTPUT (PNG 1596 × 934)
// =====================================================================
import { COL, FCOND, FONT, H, SCALE, TEMPLATE as T, W } from '@/config/template.js';

function setFont(c, size, weight = '400', fam = FONT) {
    c.font = `${weight} ${size}px ${fam}`;
}
function rrect(c, x, y, w, h, r) {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
}

/** Garis berpatah + kepala panah di titik terakhir. */
function arrow(c, pts) {
    c.strokeStyle = COL.red;
    c.fillStyle = COL.red;
    c.lineWidth = 1.6;
    c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(...pts[0]);
    for (const p of pts.slice(1)) c.lineTo(...p);
    c.stroke();
    const [x1, y1] = pts[pts.length - 2],
        [x2, y2] = pts[pts.length - 1];
    const a = Math.atan2(y2 - y1, x2 - x1),
        L = 10,
        Wd = 4.5;
    c.beginPath();
    c.moveTo(x2, y2);
    c.lineTo(x2 - L * Math.cos(a) + Wd * Math.sin(a), y2 - L * Math.sin(a) - Wd * Math.cos(a));
    c.lineTo(x2 - L * Math.cos(a) - Wd * Math.sin(a), y2 - L * Math.sin(a) + Wd * Math.cos(a));
    c.closePath();
    c.fill();
}

/** Label + nilai sebaris; font dikecilkan sampai muat di maxW. */
function labelValue(c, label, value, x, y, maxW, sLabel, sValue, shrinkLabel) {
    for (;;) {
        setFont(c, sLabel);
        const w1 = c.measureText(label).width;
        setFont(c, sValue);
        const w2 = c.measureText(value).width;
        if (w1 + w2 <= maxW || sValue < 9) break;
        sValue -= 0.5;
        if (shrinkLabel) sLabel -= 0.5;
    }
    c.fillStyle = '#000';
    setFont(c, sLabel);
    c.fillText(label, x, y);
    const x2 = x + c.measureText(label).width;
    setFont(c, sValue);
    c.fillText(value, x2, y);
}

/** Posisi gambar ECU default di kanvas (dipusatkan di T.ecuArea, rasio dijaga). */
function ecuBox(ecu) {
    const A = T.ecuArea,
        k = Math.min(A.w / ecu.naturalWidth, A.h / ecu.naturalHeight);
    const w = ecu.naturalWidth * k,
        h = ecu.naturalHeight * k;
    return { x: A.x + (A.w - w) / 2, y: A.y + (A.h - h) / 2, w, h };
}

/** Nameplate kecil di oval ECU = salinan nameplate besar, diputar seperti posisi asli di unit. */
function drawEcuLabel(c, box) {
    const P = T.plate,
        E = T.ecuLabel;
    // 1. salin nameplate besar yang sudah jadi dari kanvas (sebelum kotak merah)
    const t = document.createElement('canvas');
    t.width = P.w * SCALE;
    t.height = P.h * SCALE;
    t.getContext('2d').drawImage(c.canvas, P.x * SCALE, P.y * SCALE, t.width, t.height, 0, 0, t.width, t.height);
    // 2. tempel di oval ECU
    const w = box.w * E.w,
        h = box.h * E.h;
    const cx = box.x + box.w * E.cx,
        cy = box.y + box.h * E.cy;
    c.save();
    c.translate(cx, cy);
    c.rotate(E.rot);
    c.shadowColor = 'rgba(0,0,0,.35)';
    c.shadowBlur = 2;
    c.shadowOffsetY = -1;
    rrect(c, -w / 2, -h / 2, w, h, 2);
    c.fillStyle = '#fff';
    c.fill();
    c.shadowColor = 'transparent';
    rrect(c, -w / 2, -h / 2, w, h, 2);
    c.clip();
    c.drawImage(t, -w / 2, -h / 2, w, h);
    c.restore();
}

/** Kotak merah P/No. & auth: default, atau dari deteksi baris pada foto. */
export function inspectionBoxes(layout) {
    if (!layout) return { pn: [...T.defaultBoxes.pn], au: [...T.defaultBoxes.au] };
    const P = T.plate;
    // 1. relatif foto → koordinat kanvas, beri jarak 3px dari tulisan
    const toBox = (r) => {
        const x0 = P.x + r.u0 * P.w - 3,
            x1 = P.x + r.u1 * P.w + 3;
        const y0 = P.y + r.v0 * P.h - 3,
            y1 = P.y + r.v1 * P.h + 3;
        return [x0, y0, x1 - x0, y1 - y0];
    };
    const pn = toBox(layout.pn),
        au = toBox(layout.auth);
    // 2. jangan sampai dua kotak saling tumpuk
    const gap = au[1] - (pn[1] + pn[3]);
    if (gap < 1) {
        const k = (1 - gap) / 2;
        pn[3] -= k;
        au[1] += k;
        au[3] -= k;
    }
    return { pn, au };
}

/**
 * Gambar seluruh output ke context c.
 * @param {CanvasRenderingContext2D} c
 * @param {object} d data dari formData(): prefix, suffix, auth, photo, layout, ecu, ecuImg, boxes
 */
export function draw(c, d) {
    c.canvas.width = W * SCALE;
    c.canvas.height = H * SCALE;
    c.setTransform(SCALE, 0, 0, SCALE, 0, 0);
    c.imageSmoothingQuality = 'high';
    c.textBaseline = 'alphabetic';
    c.textAlign = 'left';

    // 1. bingkai + background
    c.fillStyle = COL.frame;
    c.fillRect(0, 0, W, H);
    c.fillStyle = '#fff';
    c.fillRect(4, 4, W - 8, H - 8);
    c.fillStyle = COL.blue;
    c.fillRect(7, 7, W - 14, H - 14);

    // 2. judul
    c.fillStyle = '#fff';
    c.fillRect(20, 15, 209, 57);
    c.fillStyle = '#000';
    setFont(c, 25, '700', FCOND);
    c.textAlign = 'center';
    c.fillText(T.title, 124.5, 52);
    c.textAlign = 'left';

    // 3. kotak poin cek (word-wrap, rata tengah vertikal)
    T.notes.forEach((t, i) => {
        const y = 16 + i * 61;
        c.fillStyle = COL.orange;
        c.fillRect(240, y, 545, 56);
        c.fillStyle = '#000';
        setFont(c, 19, '700', FCOND);
        const lines = [];
        for (const w of t.split(' ')) {
            const last = lines[lines.length - 1],
                tt = last ? last + ' ' + w : w;
            if (last && c.measureText(tt).width > 526) lines.push(w);
            else lines[Math.max(lines.length - 1, 0)] = tt;
        }
        const lh = 24,
            top = y + 35 - ((lines.length - 1) * lh) / 2;
        lines.forEach((ln, k) => c.fillText(ln, 250, top + k * lh));
    });

    // 4. foto ECU (default atau foto sendiri)
    let box = null;
    if (d.ecuImg) {
        const A = T.ecuUserArea,
            iw = d.ecuImg.naturalWidth,
            ih = d.ecuImg.naturalHeight;
        const k = Math.min(A.w / iw, A.h / ih),
            w = iw * k,
            h = ih * k;
        const x = A.x + (A.w - w) / 2,
            y = A.y + (A.h - h) / 2;
        c.save();
        rrect(c, x, y, w, h, 6);
        c.clip();
        c.drawImage(d.ecuImg, x, y, w, h);
        c.restore();
    } else {
        box = ecuBox(d.ecu);
        c.drawImage(d.ecu, box.x, box.y, box.w, box.h);
    }

    // 5. penanda titik cek
    c.beginPath();
    c.arc(67, 318, 29, 0, Math.PI * 2);
    c.fillStyle = '#fff';
    c.fill();
    c.strokeStyle = COL.red;
    c.lineWidth = 1.5;
    c.stroke();
    c.fillStyle = COL.red;
    setFont(c, 28);
    c.textAlign = 'center';
    c.fillText(String(T.checkpoint), 67, 328);
    c.textAlign = 'left';

    // 6. nameplate besar = foto hasil
    const P = T.plate;
    c.save();
    c.shadowColor = 'rgba(0,0,0,.25)';
    c.shadowBlur = 5;
    c.shadowOffsetY = 2;
    rrect(c, P.x, P.y, P.w, P.h, 8);
    c.fillStyle = '#fff';
    c.fill();
    c.restore();
    c.save();
    rrect(c, P.x, P.y, P.w, P.h, 8);
    c.clip();
    c.drawImage(d.photo, P.x, P.y, P.w, P.h);
    c.restore();

    // 7. nameplate kecil di ECU (hanya untuk gambar ECU default)
    if (box) drawEcuLabel(c, box);

    // 8. kotak merah + panah
    const { pn, au } = inspectionBoxes(d.layout);
    if (d.boxes) {
        c.strokeStyle = COL.red;
        c.lineWidth = 1.5;
        c.strokeRect(...pn);
        c.strokeRect(...au);
    }
    arrow(c, [
        [pn[0] + pn[2], pn[1] + pn[3] / 2],
        [507, 254],
    ]);
    const ax = Math.min(au[0] + 5, 380);
    arrow(c, [
        [ax, au[1] + au[3]],
        [ax, 356],
        [396, 356],
    ]);

    // 9. keterangan Part Number & Authorization Number
    labelValue(c, 'Part Number ', `"${d.prefix}-${d.suffix}"`, 513, 262, 272, 18, 22, true);
    labelValue(c, 'Authorization Number ', `"${d.auth}"`, 401, 362, 252, 14, 24, false);

    // 10. simbol R
    c.beginPath();
    c.moveTo(663, 353);
    c.lineTo(755, 353);
    c.lineTo(709, 435);
    c.closePath();
    c.fillStyle = COL.tri;
    c.fill();
    c.strokeStyle = COL.red;
    c.lineWidth = 2;
    c.lineJoin = 'miter';
    c.stroke();
    setFont(c, 40, '700');
    c.textAlign = 'center';
    c.fillStyle = '#3a0000';
    c.fillText('R', 711, 393);
    c.fillStyle = COL.red;
    c.fillText('R', 709, 391);
    c.textAlign = 'left';
}

/** Nama folder output: Part Number tanpa huruf depan, mis. JK039100-2881 → 039100-2881. */
export const folderName = (d) =>
    [d.prefix.replace(/^[A-Z]+/, '') || d.prefix, d.suffix]
        .filter(Boolean)
        .join('-')
        .replace(/[\\/:*?"<>|]+/g, '_');

/**
 * Nama file: <nama folder>-<nomor titik cek 2 digit>.PNG, mis. 039100-2881-01.PNG
 * @param {number} [n] nomor titik cek; default = titik cek gambar nameplate (TEMPLATE.checkpoint)
 */
export const fileName = (d, n = T.checkpoint) => `${folderName(d)}-${String(n).padStart(2, '0')}.PNG`;
