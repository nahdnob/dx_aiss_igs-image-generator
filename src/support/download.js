// =====================================================================
// DOWNLOAD FILE
// Pakai API download dari host bila tersedia, selain itu pakai <a download>.
// =====================================================================

let DL = null;
try {
    if (window.claude && window.claude.use)
        window.claude
            .use('downloads')
            .then((d) => (DL = d))
            .catch(() => {});
} catch {}

/**
 * Simpan blob sebagai file.
 * @param {Blob} blob
 * @param {string} name nama file
 * @param {(msg: string) => void} onError dipanggil bila download gagal
 */
export async function downloadBlob(blob, name, onError) {
    if (DL) {
        try {
            await DL.save({ filename: name, data: blob });
        } catch (e) {
            if (e && e.code !== 'declined') onError('Download gagal: ' + (e.message || e.code));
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
