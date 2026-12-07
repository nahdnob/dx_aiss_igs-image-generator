// =====================================================================
// LANGKAH 2: ATUR 4 SUDUT NAMEPLATE (tarik titik di kanvas)
// =====================================================================
import { PLATE_RATIO } from './config.js';
import { $ } from './dom.js';

const ed = $('ed'), edc = ed.getContext('2d');

/** State editor: foto sumber + 4 titik (kiri-atas, kanan-atas, kanan-bawah, kiri-bawah). */
export const editor = { src: null, pts: null, initPts: null };

function defaultPts(c) {
    const w = c.width * 0.8, h = Math.min(w / PLATE_RATIO, c.height * 0.8), ww = h * PLATE_RATIO;
    const x = (c.width - ww) / 2, y = (c.height - h) / 2;
    return [[x, y], [x + ww, y], [x + ww, y + h], [x, y + h]];
}

/** Muat foto baru ke editor. pts opsional (dari kotak pemandu kamera). */
export function loadSource(c, pts) {
    editor.src = c;
    editor.pts = pts || defaultPts(c);
    editor.initPts = editor.pts.map((p) => p.slice());
}

export function drawEditor() {
    if (!editor.src) return;
    const s = editor.src, pts = editor.pts;
    ed.width = s.width;
    ed.height = s.height;
    edc.drawImage(s, 0, 0);
    const k = s.width / Math.max(1, ed.clientWidth || s.width); // px kanvas per px layar
    // 1. gelapkan area di luar 4 titik
    edc.fillStyle = 'rgba(0,0,0,.35)';
    edc.beginPath();
    edc.rect(0, 0, s.width, s.height);
    edc.moveTo(...pts[0]);
    pts.slice(1).reverse().forEach((p) => edc.lineTo(...p));
    edc.closePath();
    edc.fill('evenodd');
    // 2. garis tepi + titik bernomor
    edc.strokeStyle = '#2e90fa';
    edc.lineWidth = 2.5 * k;
    edc.beginPath();
    pts.forEach((p, i) => (i ? edc.lineTo(...p) : edc.moveTo(...p)));
    edc.closePath();
    edc.stroke();
    pts.forEach((p, i) => {
        edc.beginPath();
        edc.arc(p[0], p[1], 13 * k, 0, Math.PI * 2);
        edc.fillStyle = 'rgba(46,144,250,.35)';
        edc.fill();
        edc.lineWidth = 2.5 * k;
        edc.strokeStyle = '#fff';
        edc.stroke();
        edc.fillStyle = '#fff';
        edc.font = `700 ${12 * k}px Arial`;
        edc.textAlign = 'center';
        edc.textBaseline = 'middle';
        edc.fillText(String(i + 1), p[0], p[1]);
    });
}

/** Putar foto sumber 90° searah jarum jam (titik di-reset). */
export function rotateSource() {
    const s = editor.src, c = document.createElement('canvas');
    c.width = s.height;
    c.height = s.width;
    const x = c.getContext('2d');
    x.translate(c.width, 0);
    x.rotate(Math.PI / 2);
    x.drawImage(s, 0, 0);
    loadSource(c);
    drawEditor();
}

export function initEditor() {
    let drag = -1;
    const pos = (e) => {
        const r = ed.getBoundingClientRect();
        return [((e.clientX - r.left) * ed.width) / r.width, ((e.clientY - r.top) * ed.height) / r.height];
    };
    ed.addEventListener('pointerdown', (e) => {
        if (!editor.src) return;
        const p = pos(e), k = ed.width / ed.getBoundingClientRect().width;
        const dist = editor.pts.map((q) => Math.hypot(q[0] - p[0], q[1] - p[1]));
        const best = dist.indexOf(Math.min(...dist));
        if (dist[best] > 40 * k) editor.pts[best] = p; // tap di luar titik: pindahkan titik terdekat ke situ
        drag = best;
        ed.setPointerCapture(e.pointerId);
        drawEditor();
    });
    ed.addEventListener('pointermove', (e) => {
        if (drag < 0) return;
        const p = pos(e);
        editor.pts[drag] = [Math.max(0, Math.min(ed.width, p[0])), Math.max(0, Math.min(ed.height, p[1]))];
        drawEditor();
    });
    ed.addEventListener('pointerup', () => (drag = -1));
    ed.addEventListener('pointercancel', () => (drag = -1));
    window.addEventListener('resize', () => {
        if (editor.src && !$('step2').classList.contains('hidden')) drawEditor();
    });
    $('btnReset').onclick = () => {
        editor.pts = editor.initPts.map((p) => p.slice());
        drawEditor();
    };
    $('btnRot').onclick = rotateSource;
}
