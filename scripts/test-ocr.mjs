// =====================================================================
// UJI OCR + WARNA DENGAN FOTO ASLI
//   npm run test:ocr                 semua kasus di tests/ocr/cases.json
//   npm run test:ocr -- blue green   hanya foto yang namanya mengandung "blue" / "green"
//   npm run test:ocr -- -v           tampilkan juga teks mentah OCR
//
// Cara kerja: nyalakan Vite (mode pwa), buka tests/ocr/ocr-check.html di Chrome/Edge
// tanpa jendela (headless), tunggu hasilnya, lalu bandingkan dengan nilai yang benar.
// Butuh Chrome atau Edge terinstal. Lokasi lain: set env OCR_BROWSER=path\ke\chrome.exe
// =====================================================================
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'vite';

const args = process.argv.slice(2);
const verbose = args.includes('-v') || args.includes('--verbose');
const only = args.filter((a) => !a.startsWith('-'));
const TIMEOUT_MS = (Number(process.env.OCR_TIMEOUT) || 300) * 1000; // detik, default 5 menit

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function findBrowser() {
    const env = process.env;
    const list = [
        env.OCR_BROWSER,
        `${env['ProgramFiles(x86)']}/Microsoft/Edge/Application/msedge.exe`,
        `${env.ProgramFiles}/Microsoft/Edge/Application/msedge.exe`,
        `${env.ProgramFiles}/Google/Chrome/Application/chrome.exe`,
        `${env['ProgramFiles(x86)']}/Google/Chrome/Application/chrome.exe`,
        `${env.LOCALAPPDATA}/Google/Chrome/Application/chrome.exe`,
        '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
        '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
        '/usr/bin/google-chrome',
        '/usr/bin/chromium',
        '/usr/bin/chromium-browser',
        '/usr/bin/microsoft-edge',
    ];
    return list.find((p) => p && !p.startsWith('undefined') && existsSync(p));
}

/** Jalankan browser headless, kembalikan { ws, close } untuk DevTools Protocol. */
async function launchBrowser(exe) {
    const profile = mkdtempSync(join(tmpdir(), 'ocr-test-'));
    const proc = spawn(
        exe,
        ['--headless=new', '--disable-gpu', '--no-first-run', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'],
        {
            stdio: 'ignore',
        },
    );
    // browser menulis port DevTools ke file ini setelah siap
    const portFile = join(profile, 'DevToolsActivePort');
    let port;
    for (let i = 0; i < 100 && !port; i++) {
        await sleep(100);
        if (existsSync(portFile)) port = readFileSync(portFile, 'utf8').split('\n')[0].trim();
    }
    if (!port) throw new Error('Browser tidak merespons (DevToolsActivePort tidak muncul).');
    let page;
    for (let i = 0; i < 50 && !page; i++) {
        const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
        page = list.find((t) => t.type === 'page');
        if (!page) await sleep(100);
    }
    const ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((ok, no) => ((ws.onopen = ok), (ws.onerror = no)));
    const close = async () => {
        ws.close();
        proc.kill();
        await sleep(300);
        try {
            rmSync(profile, { recursive: true, force: true });
        } catch {} // Windows kadang masih mengunci file profil sebentar
    };
    return { ws, close };
}

/** Kirim perintah DevTools Protocol. */
function cdp(ws, logs) {
    let id = 0;
    const pending = new Map();
    ws.onmessage = (e) => {
        const m = JSON.parse(e.data);
        if (m.id && pending.has(m.id)) pending.get(m.id)(m.result);
        // rekam console & error halaman, ditampilkan bila uji macet
        else if (m.method === 'Runtime.consoleAPICalled')
            logs.push(`[console.${m.params.type}] ` + m.params.args.map((a) => a.value ?? a.description ?? '').join(' '));
        else if (m.method === 'Runtime.exceptionThrown')
            logs.push('[error] ' + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text));
        else if (m.method === 'Log.entryAdded') logs.push(`[${m.params.entry.level}] ${m.params.entry.text} ${m.params.entry.url || ''}`);
    };
    // tiap perintah dibatasi 15 detik: browser yang berhenti menjawab tidak boleh membuat uji macet selamanya
    return (method, params = {}) =>
        new Promise((ok, no) => {
            const n = ++id,
                t = setTimeout(() => {
                    pending.delete(n);
                    no(new Error(`Browser tidak menjawab perintah ${method} (15 detik).`));
                }, 15000);
            pending.set(n, (res) => {
                clearTimeout(t);
                pending.delete(n);
                ok(res);
            });
            ws.send(JSON.stringify({ id: n, method, params }));
        });
}

const FIELDS = [
    ['color', 'Warna'],
    ['code', 'Cust P/No'],
    ['pn', 'Part Number'],
    ['auth', 'Auth'],
];

function report(results) {
    let ok = 0,
        total = 0,
        skipped = 0;
    for (const r of results) {
        if (r.missing) {
            skipped++;
            console.log(`- ${r.file}: foto tidak ada di samples/, dilewati`);
            continue;
        }
        const cells = [];
        for (const [k, label] of FIELDS) {
            if (r.expect[k] === undefined) continue;
            total++;
            const g = r.got[k] || '';
            if (g === r.expect[k]) {
                ok++;
                cells.push(`✓ ${g}`);
            } else cells.push(`✗ ${label}: ${g || '(kosong)'} → harus ${r.expect[k]}`);
        }
        const pass = cells.every((c) => c.startsWith('✓'));
        console.log(`${pass ? '✓' : '✗'} ${r.file}  (${r.info})\n    ${cells.join('  |  ')}`);
        if (verbose || !pass) console.log('    ' + r.raw.join('\n    ').replace(/\n(?! {4})/g, '\n      '));
    }
    console.log(`\nBenar ${ok}/${total} kolom` + (skipped ? `, ${skipped} foto dilewati` : ''));
    return { ok, total };
}

// ---------------------------------------------------------------------
const exe = findBrowser();
if (!exe) {
    console.error('Chrome/Edge tidak ditemukan. Set env OCR_BROWSER ke lokasi chrome.exe / msedge.exe.');
    process.exit(1);
}
const server = await createServer({ mode: 'pwa', logLevel: 'error', server: { port: 5198 } });
await server.listen();
const base = server.resolvedUrls.local[0];
const url = `${base}tests/ocr/ocr-check.html` + (only.length ? `?only=${only.join(',')}` : '');
console.log(`Menjalankan uji OCR${only.length ? ` (${only.join(', ')})` : ''}…\n`);

let browser,
    code = 1;
// Ctrl+C: matikan browser & server dulu supaya tidak ada proses yang tertinggal
process.on('SIGINT', async () => {
    if (browser) await browser.close();
    await server.close();
    process.exit(130);
});
try {
    browser = await launchBrowser(exe);
    const logs = [];
    const send = cdp(browser.ws, logs);
    await send('Runtime.enable');
    await send('Log.enable');
    await send('Page.navigate', { url });
    const until = Date.now() + TIMEOUT_MS;
    let text = '';
    while (Date.now() < until) {
        await sleep(500);
        const r = await send('Runtime.evaluate', {
            expression: "(document.getElementById('out') || {}).textContent || ''",
            returnByValue: true,
        });
        text = r.result.value || '';
        if (text.startsWith('DONE') || text.startsWith('ERR')) break;
    }
    if (text.startsWith('ERR')) console.error('Error di halaman uji:\n' + text);
    else if (!text.startsWith('DONE')) {
        console.error(`Waktu habis (${TIMEOUT_MS / 1000} detik). Status halaman: "${text}"`);
        console.error('Pesan dari browser:\n  ' + (logs.join('\n  ') || '(tidak ada)'));
    } else {
        const { ok, total } = report(JSON.parse(text.slice(5)));
        if (!total) console.error('Tidak ada kasus yang diuji. Taruh foto di samples/ sesuai tests/ocr/cases.json.');
        code = total && ok === total ? 0 : 1;
    }
} catch (e) {
    console.error(e.message || e);
} finally {
    if (browser) await browser.close();
    await server.close();
}
process.exit(code);
