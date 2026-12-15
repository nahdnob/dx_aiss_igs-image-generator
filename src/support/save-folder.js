// =====================================================================
// SIMPAN KE FOLDER
// Pakai File System Access API (Chrome / Edge desktop): user memilih folder
// tujuan, lalu aplikasi membuat subfolder dan menulis file di dalamnya.
// Browser lain (Firefox, Safari, iPhone) tidak punya API ini → pakai download biasa.
// =====================================================================

/** true bila browser bisa memilih folder & menulis file langsung ke sana. */
export const canPickFolder = () => typeof window.showDirectoryPicker === 'function';

/**
 * Buka dialog pilih folder tujuan.
 * Mengembalikan handle folder, atau null bila user membatalkan.
 */
export async function pickFolder() {
    try {
        // id: browser mengingat folder terakhir yang dipilih untuk dialog ini
        return await window.showDirectoryPicker({ id: 'igs-output', mode: 'readwrite' });
    } catch (e) {
        if (e && e.name === 'AbortError') return null;
        throw e;
    }
}

/**
 * Buat (atau pakai bila sudah ada) subfolder `folderName` di dalam `dir`,
 * lalu tulis semua `files` di dalamnya (file lama dengan nama sama ditimpa).
 * @param {FileSystemDirectoryHandle} dir folder tujuan
 * @param {string} folderName nama subfolder, mis. 039100-2881
 * @param {{ name: string, blob: Blob }[]} files mis. [{ name: '039100-2881-01.PNG', blob }]
 */
export async function saveToFolder(dir, folderName, files) {
    if ((await dir.queryPermission?.({ mode: 'readwrite' })) !== 'granted') {
        if ((await dir.requestPermission?.({ mode: 'readwrite' })) === 'denied') throw new Error('Izin menulis ke folder ditolak');
    }
    const sub = await dir.getDirectoryHandle(folderName, { create: true });
    for (const { name, blob } of files) {
        const fh = await sub.getFileHandle(name, { create: true });
        const w = await fh.createWritable();
        await w.write(blob);
        await w.close();
    }
}
