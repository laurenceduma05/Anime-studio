// Anim Studio engine - streaming JPEG capture for rust_renderer. Emits [u32 BE len][JPEG] on stdout.
// Serves /engine/* from <repo>/engine and /project/* from <repo>/projects/<slug>.
// Args: --total N --fps 30 [--start S] [--quality 88] [--project SLUG]; project also from env ANIM_PROJECT or projects/active.txt
const fs = require('fs');
const path = require('path');
const http = require('http');
const puppeteer = require('C:/Users/laure/tools/node_modules/puppeteer-core');
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const REPO = path.resolve(__dirname, '..');
const ENGINE = path.join(REPO, 'engine');
const PORT = parseInt(process.env.ANIM_PORT || '8792', 10);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.css': 'text/css' };
const arg = (name, def) => { const i = process.argv.indexOf('--' + name); return i >= 0 && i + 1 < process.argv.length ? process.argv[i + 1] : def; };
const TOTAL = parseInt(arg('total', '0'), 10);
const FPS = parseInt(arg('fps', '30'), 10);
const START = parseInt(arg('start', '0'), 10);
const QUALITY = parseInt(arg('quality', '88'), 10);
function log(...a) { console.error('[capture]', ...a); }
function resolveProject() {
  let s = arg('project', process.env.ANIM_PROJECT || '');
  if (!s) { try { s = fs.readFileSync(path.join(REPO, 'projects', 'active.txt'), 'utf8').trim(); } catch (e) { } }
  const dir = path.join(REPO, 'projects', s);
  if (!s || !fs.existsSync(path.join(dir, 'project.json'))) throw new Error('no project "' + s + '" under ' + path.join(REPO, 'projects'));
  return { slug: s, dir };
}
const PROJ = resolveProject();
function writeFrame(buf) {
  return new Promise((resolve, reject) => {
    const head = Buffer.alloc(4); head.writeUInt32BE(buf.length, 0);
    const ok = process.stdout.write(head) && process.stdout.write(buf);
    if (ok) return resolve();
    process.stdout.once('drain', resolve); process.stdout.once('error', reject);
  });
}
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]); if (p === '/') p = '/engine/index.html';
  if (p === '/favicon.ico') { res.writeHead(204); return res.end(); }
  let base;
  if (p.startsWith('/engine/')) { base = ENGINE; p = p.slice('/engine'.length); }
  else if (p.startsWith('/project/')) { base = PROJ.dir; p = p.slice('/project'.length); }
  else { res.writeHead(404); return res.end('nf'); }
  const fp = path.normalize(path.join(base, p));
  if (!fp.startsWith(base + path.sep)) { res.writeHead(403); return res.end('forbidden'); }
  fs.readFile(fp, (err, data) => {
    if (err) { res.writeHead(404); res.end('nf'); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(fp)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); res.end(data);
  });
});
(async () => {
  await new Promise(r => server.listen(PORT, '127.0.0.1', r));
  log('project:', PROJ.slug, 'port:', PORT);
  const browser = await puppeteer.launch({
    executablePath: EDGE, headless: true,
    args: ['--enable-gpu', '--ignore-gpu-blocklist', '--hide-scrollbars', '--mute-audio', '--no-first-run', '--disable-extensions',
      '--force-device-scale-factor=1', '--window-size=1080,1920', '--allow-file-access-from-files'],
    defaultViewport: { width: 1080, height: 1920, deviceScaleFactor: 1 }, protocolTimeout: 900000,
  });
  try {
    const page = await browser.newPage();
    page.on('pageerror', e => log('pageerror:', e.message));
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'load', timeout: 180000 });
    await page.waitForFunction('window.sceneReady === true', { timeout: 180000 });
    await new Promise(r => setTimeout(r, 300));
    const info = await page.evaluate(() => ({ total: window.TOTAL_FRAMES, fps: window.FPS, shots: window.SCENE_INFO.shots }));
    log('TOTAL_FRAMES:', info.total, 'FPS:', info.fps, 'shots:', info.shots);
    const t0 = Date.now(); const count = TOTAL > 0 ? TOTAL : info.total;
    for (let i = 0; i < count; i++) {
      const f = START + i;
      const b64 = await page.evaluate((fr, fp, q) => { window.setFrame(fr, fp); return document.querySelector('#out').toDataURL('image/jpeg', q).split(',')[1]; }, f, FPS, QUALITY / 100);
      const buf = Buffer.from(b64, 'base64');
      if (buf.length < 100 || buf[0] !== 0xFF || buf[1] !== 0xD8) throw new Error('bad jpeg at frame ' + f);
      await writeFrame(buf);
      if (i % 300 === 0 || i === count - 1) { const el = (Date.now() - t0) / 1000; log(`frame ${f} (${i + 1}/${count}) ${el.toFixed(1)}s ${(el / (i + 1)).toFixed(3)}s/frame`); }
    }
    log(`done ${count} frames in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
  } finally { await browser.close(); server.close(); }
})().catch(e => { log('FATAL', e && e.stack ? e.stack : e); server.close(); process.exit(1); });
