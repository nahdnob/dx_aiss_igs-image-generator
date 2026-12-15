// =====================================================================
// LANGKAH 3: perjelas foto, baca teks (OCR), isi kolom, preview & simpan ke folder
// =====================================================================
import ecuUrl from '@/assets/images/ecu.webp';
import { PH, PW } from '@/config/app.js';
import { enhance } from '@/services/image/imaging.js';
import { plateColor } from '@/services/image/plate-color.js';
import { plateLayout } from '@/services/image/plate-layout.js';
import { readPlate } from '@/services/ocr/index.js';
import { CHECKPOINT_IMAGES, checkpointBlob } from '@/services/output/checkpoint-images.js';
import { draw, fileName, folderName } from '@/services/output/nameplate-image.js';
import { $ } from '@/support/dom.js';
import { downloadBlob } from '@/support/download.js';
import { canPickFolder, pickFolder, saveToFolder } from '@/support/save-folder.js';
import { alertMsg, setStep } from './wizard.js';

const cv = $('cv'),
    ctx = cv.getContext('2d');
const enh = $('enh'),
    enhc = enh.getContext('2d');
const ecu = new Image();

/** State langkah 3. */
const st = {
    raw: null, // ImageData plat setelah diluruskan (belum diperjelas)
    photo: null, // kanvas plat setelah diperjelas
    layout: null, // posisi baris P/No. & auth
    ecuImg: null, // foto ECU pengganti (opsional, belum ada tombolnya)
    busy: false, // OCR sedang jalan
};

/** Buka langkah 3 dengan foto plat yang sudah diluruskan, lalu jalankan OCR. */
export function openResult(raw) {
    st.raw = raw;
    setStep(3);
    applyEnhance();
    runOCR();
}

// ---------------------------------------------------------------------
// Slider kecerahan / kontras / ketajaman
// ---------------------------------------------------------------------
function applyEnhance() {
    if (!st.raw) return;
    const b = +$('sB').value,
        c = +$('sC').value,
        s = +$('sS').value;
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
function queueEnhance() {
    if (enhQueued) return;
    enhQueued = true;
    requestAnimationFrame(() => {
        enhQueued = false;
        applyEnhance();
    });
}

// ---------------------------------------------------------------------
// OCR → isi kolom
// ---------------------------------------------------------------------
const INFO_ICON =
    '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" style="display:inline-block;vertical-align:-3px;margin-right:6px"><circle cx="12" cy="12" r="10"/><path d="M12 16v-5M12 8h.01"/></svg>';

/** Status OCR. info = true → ikon (i) di depan pesan. */
function setOcr(t, info) {
    const el = $('ocrStat');
    el.textContent = t;
    if (info) el.insertAdjacentHTML('afterbegin', INFO_ICON);
}

function markAuto(id, val) {
    if (val) {
        $(id).value = val;
        $(id).classList.add('auto'); // kuning = hasil otomatis
    }
}

async function runOCR() {
    if (st.busy || !st.photo) return;
    st.busy = true;
    // warna dibaca dulu (cepat, tanpa OCR), jadi tetap terisi meski OCR gagal.
    // Dari foto SEBELUM diperjelas (st.raw): enhance() menggeser warna.
    const col = plateColor(st.raw);
    markAuto('cColor', col.name);
    const colInfo = `[Warna] plat=${col.name} rgb(${col.band}), putih=rgb(${col.white}), tulisan=${col.inkName}`;
    $('ocrRaw').textContent = colInfo;
    setOcr('Menyiapkan pembaca teks…');
    try {
        const { code, pn, auth, raw } = await readPlate(st.photo, st.layout, setOcr);
        $('ocrRaw').textContent = [colInfo, ...raw].join('\n');
        markAuto('cCode', code);
        markAuto('cPN', pn);
        markAuto('cAuth', auth);
        const miss = [!code && 'Customer P/No.', !pn && 'Part Number', !auth && 'Authorization'].filter(Boolean);
        setOcr(
            miss.length
                ? `Sebagian terbaca. Isi manual: ${miss.join(', ')}.`
                : 'Teks terbaca. Cocokkan kolom kuning dengan nameplate asli.',
            !miss.length,
        );
    } catch (e) {
        console.log('OCR error', e);
        setOcr('Pembaca teks otomatis tidak tersedia di sini (butuh internet / buka versi online). Isi kolom secara manual.');
    }
    st.busy = false;
    render();
}

// ---------------------------------------------------------------------
// Form, preview & download
// ---------------------------------------------------------------------
function formData() {
    const pn = $('cPN').value.trim().toUpperCase(),
        k = pn.lastIndexOf('-');
    return {
        code: $('cCode').value.trim().toUpperCase(), // Customer P/No.
        auth: $('cAuth').value.trim().toUpperCase(),
        color: $('cColor').value.trim(), // warna plat: tidak wajib, tidak digambar di PNG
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
    $('cFolder').textContent = folderName(d) || '-';
}

/** Cek kolom wajib sebelum download. Mengembalikan pesan error, atau '' bila lengkap. */
function validate(d) {
    const miss = [];
    if (!d.code) miss.push('Customer P/No.');
    if (!d.prefix || !d.suffix) miss.push('Part Number (format XX000000-0000)');
    if (!d.auth) miss.push('Authorization No.');
    return miss.length ? 'Lengkapi dulu: ' + miss.join(', ') : '';
}

// ---------------------------------------------------------------------
// Modal "Buat Folder": pilih lokasi → buat <lokasi>/<folder P/No.>/ berisi
// gambar nameplate (-01) + gambar titik cek tetap (-02, -03, -04)
// ---------------------------------------------------------------------
const pngBlob = () => new Promise((res, rej) => cv.toBlob((b) => (b ? res(b) : rej(new Error('Gagal membuat PNG'))), 'image/png'));

/** Nama semua file output untuk data form d. */
const outputNames = (d) => [fileName(d), ...CHECKPOINT_IMAGES.map(([n]) => fileName(d, n))];

/** Semua file output: [{ name, blob }]. */
async function outputFiles(d) {
    const main = { name: fileName(d), blob: await pngBlob() };
    const extra = await Promise.all(CHECKPOINT_IMAGES.map(async ([n, url]) => ({ name: fileName(d, n), blob: await checkpointBlob(url) })));
    return [main, ...extra];
}

/** Tampilkan path folder + daftar file di modal. */
function showPlan(destName, d) {
    $('fPath').textContent = [`${destName}/${folderName(d)}/`, ...outputNames(d).map((n) => '  ' + n)].join('\n');
}

function initFolderDialog() {
    const dlg = $('dlgFolder');
    let dest = null; // handle folder tujuan, diingat selama aplikasi terbuka

    const setDest = (h) => {
        dest = h;
        $('fDest').value = h ? h.name : '';
        $('btnFCreate').disabled = !h;
    };

    $('btnDl').onclick = () => {
        const d = formData(),
            err = validate(d);
        if (err) return alertMsg(err);
        render();
        // browser tanpa API folder (Firefox, Safari, iPhone): download PNG biasa
        if (!canPickFolder()) {
            alertMsg('Browser ini tidak bisa membuat folder; gambar di-download satu per satu (pakai Chrome/Edge untuk fitur folder).');
            return outputFiles(d).then(
                async (files) => {
                    for (const f of files) {
                        await downloadBlob(f.blob, f.name, alertMsg);
                        await new Promise((r) => setTimeout(r, 300)); // jeda supaya browser tidak memblokir download beruntun
                    }
                },
                (e) => alertMsg(e.message),
            );
        }
        showPlan(dest ? dest.name : '…', d);
        $('fMsg').textContent = '';
        setDest(dest);
        dlg.showModal();
    };

    $('btnPickDest').onclick = async () => {
        try {
            const h = await pickFolder();
            if (!h) return; // dibatalkan
            setDest(h);
            showPlan(h.name, formData());
            $('fMsg').textContent = '';
        } catch (e) {
            $('fMsg').textContent = 'Tidak bisa membuka folder: ' + (e.message || e.name);
        }
    };

    $('btnFCreate').onclick = async () => {
        if (!dest) return;
        const d = formData(),
            btn = $('btnFCreate');
        btn.disabled = true;
        btn.textContent = 'Menyimpan…';
        try {
            render();
            const files = await outputFiles(d);
            await saveToFolder(dest, folderName(d), files);
            dlg.close();
            alertMsg(`Tersimpan ${files.length} file di ${dest.name}/${folderName(d)}/`);
        } catch (e) {
            $('fMsg').textContent = 'Gagal menyimpan: ' + (e.message || e.name);
        } finally {
            btn.textContent = 'Buat';
            btn.disabled = !dest;
        }
    };
}

// ---------------------------------------------------------------------
// Pasang event langkah 3
// ---------------------------------------------------------------------
export function initResultStep() {
    ['sB', 'sC', 'sS'].forEach((id) => $(id).addEventListener('input', queueEnhance));

    ['cCode', 'cPN', 'cAuth', 'cColor'].forEach((id) =>
        $(id).addEventListener('input', () => {
            $(id).classList.remove('auto');
            render();
        }),
    );
    $('btnReOcr').onclick = runOCR;
    $('cBoxes').onchange = render;

    initFolderDialog();

    // muat gambar ECU & font, lalu render bila foto sudah ada
    ecu.onload = () => {
        Promise.race([document.fonts.load('700 19px RC'), new Promise((r) => setTimeout(r, 2000))])
            .catch(() => {})
            .then(render);
    };
    ecu.src = ecuUrl;
}
