// =====================================================================
// MAIN: alur wizard (langkah 1-3), form, preview & download
// =====================================================================
import './style.css';
import ecuUrl from './assets/ecu.webp';
import { PH, PW } from './config.js';
import { $ } from './dom.js';
import { camMsg, initCamera } from './camera.js';
import { drawEditor, editor, initEditor, loadSource } from './editor.js';
import { warp } from './warp.js';
import { enhance } from './imaging.js';
import { plateLayout } from './layout.js';
import { readPlate } from './ocr/index.js';
import { draw, fileName } from './render.js';
import { initPWA } from './pwa.js';

const cv = $('cv'), ctx = cv.getContext('2d');
const enh = $('enh'), enhc = enh.getContext('2d');
const ecu = new Image();

/** State langkah 3. */
const st = {
    raw: null, // ImageData plat setelah diluruskan (belum diperjelas)
    photo: null, // kanvas plat setelah diperjelas
    layout: null, // posisi baris P/No. & auth
    ecuImg: null, // foto ECU pengganti (opsional, belum ada tombolnya)
    busy: false, // OCR sedang jalan
};

// ---------------------------------------------------------------------
// Wizard & pesan
// ---------------------------------------------------------------------
function setStep(n) {
    ['st1', 'st2', 'st3'].forEach((id, i) => {
        $(id).classList.toggle('on', i + 1 === n);
        $(id).classList.toggle('done', i + 1 < n);
        $('step' + (i + 1)).classList.toggle('hidden', i + 1 !== n);
    });
    $('panel').style.setProperty('--k', n - 2); // penunjuk panel ke langkah aktif
}
function alertMsg(t) {
    $('msg').textContent = t;
    setTimeout(() => ($('msg').textContent = ''), 6000);
}
const INFO_ICON =
    '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" style="display:inline-block;vertical-align:-3px;margin-right:6px"><circle cx="12" cy="12" r="10"/><path d="M12 16v-5M12 8h.01"/></svg>';
/** Status OCR. info = true → ikon (i) di depan pesan. */
function setOcr(t, info) {
    const el = $('ocrStat');
    el.textContent = t;
    if (info) el.insertAdjacentHTML('afterbegin', INFO_ICON);
}

function backToPhoto() {
    setStep(1);
    camMsg('');
}
document.querySelectorAll('.back').forEach((b) => (b.onclick = backToPhoto));
$('st1').onclick = () => { if ($('st1').classList.contains('done')) backToPhoto(); };
$('st2').onclick = () => {
    if ($('st2').classList.contains('done')) {
        setStep(2);
        drawEditor();
    }
};

// ---------------------------------------------------------------------
// Langkah 1 → 2
// ---------------------------------------------------------------------
initCamera((src, pts) => {
    loadSource(src, pts);
    setStep(2);
    drawEditor();
});
initEditor();

// ---------------------------------------------------------------------
// Langkah 2 → 3: luruskan, perjelas, baca teks
// ---------------------------------------------------------------------
$('btnWarp').onclick = async () => {
    const b = $('btnWarp'), label = b.textContent;
    b.disabled = true;
    b.textContent = 'Memproses…';
    await new Promise((r) => setTimeout(r, 30)); // beri waktu UI update sebelum proses berat
    st.raw = warp(editor.src, editor.pts, PW, PH);
    setStep(3);
    applyEnhance();
    b.disabled = false;
    b.textContent = label;
    runOCR();
};

function applyEnhance() {
    if (!st.raw) return;
    const b = +$('sB').value, c = +$('sC').value, s = +$('sS').value;
    $('vB').textContent = b > 0 ? '+' + b : b;
    $('vC').textContent = c + '%';
    $('vS').textContent = s + '%';
    enh.width = PW;
    enh.height = PH;
    enhc.putImageData(enhance(st.raw, b, c, s), 0, 0);
    st.photo = enh;
    st.layout = plateLayout(enh); // posisi baris P/No. & auth untuk kotak merah + OCR
    render();
}
// slider: proses maksimal 1× per frame supaya tidak patah-patah di HP
let enhQueued = false;
const queueEnhance = () => {
    if (enhQueued) return;
    enhQueued = true;
    requestAnimationFrame(() => {
        enhQueued = false;
        applyEnhance();
    });
};
['sB', 'sC', 'sS'].forEach((id) => $(id).addEventListener('input', queueEnhance));

// ---------------------------------------------------------------------
// OCR → isi kolom
// ---------------------------------------------------------------------
function markAuto(id, val) {
    if (val) {
        $(id).value = val;
        $(id).classList.add('auto'); // kuning = hasil otomatis
    }
}
['cCode', 'cPN', 'cAuth'].forEach((id) =>
    $(id).addEventListener('input', () => {
        $(id).classList.remove('auto');
        render();
    }),
);

async function runOCR() {
    if (st.busy || !st.photo) return;
    st.busy = true;
    setOcr('Menyiapkan pembaca teks…');
    try {
        const { code, pn, auth, raw } = await readPlate(st.photo, st.layout, setOcr);
        $('ocrRaw').textContent = raw.join('\n');
        markAuto('cCode', code);
        markAuto('cPN', pn);
        markAuto('cAuth', auth);
        const miss = [!code && 'Kode atas', !pn && 'Part Number', !auth && 'Authorization'].filter(Boolean);
        setOcr(
            miss.length ? `Sebagian terbaca. Isi manual: ${miss.join(', ')}.` : 'Teks terbaca. Cocokkan kolom kuning dengan nameplate asli.',
            !miss.length,
        );
    } catch (e) {
        console.log('OCR error', e);
        setOcr('Pembaca teks otomatis tidak tersedia di sini (butuh internet / buka versi online). Isi kolom secara manual.');
    }
    st.busy = false;
    render();
}
$('btnReOcr').onclick = runOCR;

// ---------------------------------------------------------------------
// Preview & download
// ---------------------------------------------------------------------
function formData() {
    const pn = $('cPN').value.trim().toUpperCase(), k = pn.lastIndexOf('-');
    return {
        code: $('cCode').value.trim().toUpperCase(),
        auth: $('cAuth').value.trim().toUpperCase(),
        prefix: k > 0 ? pn.slice(0, k) : pn,
        suffix: k > 0 ? pn.slice(k + 1) : '',
        photo: st.photo,
        layout: st.layout,
        ecu,
        ecuImg: st.ecuImg,
        boxes: $('cBoxes').checked,
    };
}
function render() {
    if (!st.photo || !ecu.complete) return;
    const d = formData();
    draw(ctx, d);
    $('cName').textContent = fileName(d);
}
$('cBoxes').onchange = render;

/** Cek kolom wajib sebelum download. Mengembalikan pesan error, atau '' bila lengkap. */
function validate(d) {
    const miss = [];
    if (!d.code) miss.push('Kode atas');
    if (!d.prefix || !d.suffix) miss.push('Part Number (format XX000000-0000)');
    if (!d.auth) miss.push('Authorization No.');
    return miss.length ? 'Lengkapi dulu: ' + miss.join(', ') : '';
}

let DL = null; // API download dari host (bila tersedia), selain itu pakai <a download>
try {
    if (window.claude && window.claude.use) window.claude.use('downloads').then((d) => (DL = d)).catch(() => {});
} catch {}
async function downloadBlob(blob, name) {
    if (DL) {
        try {
            await DL.save({ filename: name, data: blob });
        } catch (e) {
            if (e && e.code !== 'declined') alertMsg('Download gagal: ' + (e.message || e.code));
        }
        return;
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
$('btnDl').onclick = () => {
    const d = formData(), err = validate(d);
    if (err) return alertMsg(err);
    render();
    cv.toBlob((b) => downloadBlob(b, fileName(d)), 'image/png');
};

// ---------------------------------------------------------------------
// Init: muat gambar ECU & font, lalu render bila foto sudah ada
// ---------------------------------------------------------------------
ecu.onload = () => {
    Promise.race([document.fonts.load('700 19px RC'), new Promise((r) => setTimeout(r, 2000))])
        .catch(() => {})
        .then(render);
};
ecu.src = ecuUrl;

initPWA();
