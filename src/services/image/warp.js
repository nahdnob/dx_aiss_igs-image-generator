// =====================================================================
// MELURUSKAN FOTO (perspective warp / homography 4 titik)
// =====================================================================

/** Eliminasi Gauss dengan partial pivot. Menyelesaikan A·x = b. */
export function solve(A, b) {
    const n = b.length;
    for (let i = 0; i < n; i++) {
        let m = i;
        for (let r = i + 1; r < n; r++) if (Math.abs(A[r][i]) > Math.abs(A[m][i])) m = r;
        [A[i], A[m]] = [A[m], A[i]];
        [b[i], b[m]] = [b[m], b[i]];
        for (let r = i + 1; r < n; r++) {
            const f = A[r][i] / A[i][i];
            for (let k = i; k < n; k++) A[r][k] -= f * A[i][k];
            b[r] -= f * b[i];
        }
    }
    const x = new Array(n);
    for (let i = n - 1; i >= 0; i--) {
        let s = b[i];
        for (let k = i + 1; k < n; k++) s -= A[i][k] * x[k];
        x[i] = s / A[i][i];
    }
    return x;
}

/** Matriks 3×3 (h33 = 1, disimpan sebagai array 9) yang memetakan from → to. */
export function homography(from, to) {
    const A = [],
        b = [];
    for (let i = 0; i < 4; i++) {
        const [x, y] = from[i],
            [u, v] = to[i];
        A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]);
        b.push(u);
        A.push([0, 0, 0, x, y, 1, -v * x, -v * y]);
        b.push(v);
    }
    const h = solve(A, b);
    h.push(1);
    return h;
}

/**
 * Luruskan area 4 titik pada foto jadi persegi panjang outW × outH.
 * Tiap piksel output dicari posisinya di foto sumber, sampling bilinear.
 * @param {HTMLCanvasElement} src
 * @param {number[][]} pts 4 titik: kiri-atas, kanan-atas, kanan-bawah, kiri-bawah
 */
export function warp(src, pts, outW, outH) {
    const M = homography(
        [
            [0, 0],
            [outW, 0],
            [outW, outH],
            [0, outH],
        ],
        pts,
    );
    const sw = src.width,
        sh = src.height;
    const sd = src.getContext('2d').getImageData(0, 0, sw, sh).data;
    const out = new ImageData(outW, outH),
        od = out.data;
    for (let y = 0; y < outH; y++) {
        for (let x = 0; x < outW; x++) {
            const X = x + 0.5,
                Y = y + 0.5,
                w = M[6] * X + M[7] * Y + 1;
            let u = (M[0] * X + M[1] * Y + M[2]) / w - 0.5,
                v = (M[3] * X + M[4] * Y + M[5]) / w - 0.5;
            u = Math.max(0, Math.min(sw - 1.001, u));
            v = Math.max(0, Math.min(sh - 1.001, v));
            const x0 = u | 0,
                y0 = v | 0,
                fx = u - x0,
                fy = v - y0;
            const i00 = (y0 * sw + x0) * 4,
                i10 = i00 + 4,
                i01 = i00 + sw * 4,
                i11 = i01 + 4,
                o = (y * outW + x) * 4;
            for (let c = 0; c < 3; c++)
                od[o + c] = (sd[i00 + c] * (1 - fx) + sd[i10 + c] * fx) * (1 - fy) + (sd[i01 + c] * (1 - fx) + sd[i11 + c] * fx) * fy;
            od[o + 3] = 255;
        }
    }
    return out;
}
