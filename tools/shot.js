// Anim Studio engine - preview helper: serves engine + one project over localhost, renders chosen times (s) to JPEG.
// Usage: node tools/shot.js [--project SLUG] <outDir> <sec> [sec...]
const fs = require('fs');
const path = require('path');
const http = require('http');
const puppeteer = require('C:/Users/laure/tools/node_modules/puppeteer-core');
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const REPO = path.resolve(__dirname, '..');
const ENGINE = path.join(REPO, 'engine');
const PORT = parseInt(process.env.ANIM_SHOT_PORT || '8791', 10);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.css': 'text/css' };
const raw = process.argv.slice(2);
let slugArg = '';
const pos = [];
for (let i = 0; i < raw.length; i++) {
  if (raw[i] === '--project') { slugArg = raw[++i] || ''; } else { pos.push(raw[i]); }
}
function resolveProject() {
  let s = slugArg || process.env.ANIM_PROJECT || '';
  if (!s) { try { s = fs.readFileSync(path.join(REPO, 'projects', 'active.txt'), 'utf8').trim(); } catch (e) { } }
  const dir = path.join(REPO, 'projects', s);
  if (!s || !fs.existsSync(path.join(dir, 'project.json'))) throw new Error('no project "' + s + '" under ' + path.join(REPO, 'projects'));
  return { slug: s, dir };
}
const PROJ = resolveProject();
const outDir = path.resolve(pos[0] || path.join(PROJ.dir, 'work', 'previews'));
const times = pos.slice(1).map(Number).filter(n => Number.isFinite(n));
const quality = parseFloat(process.env.ANIM_QUALITY || '0.85');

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
    res.writeHead(200, { 'Content-Type': MIME[path.extname(fp)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(data);
  });
});

(async () => {
  await new Promise(r => server.listen(PORT, '127.0.0.1', r));
  const browser = await puppeteer.launch({
    executablePath: EDGE, headless: true,
    args: ['--enable-gpu', '--ignore-gpu-blocklist', '--hide-scrollbars', '--mute-audio', '--no-first-run', '--disable-extensions',
      '--force-device-scale-factor=1', '--window-size=1080,1920', '--allow-file-access-from-files'],
    defaultViewport: { width: 1080, height: 1920, deviceScaleFactor: 1 },
    protocolTimeout: 900000,
  });
  try {
    const page = await browser.newPage();
    page.on('pageerror', e => console.error('[pageerror]', e.message));
    page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.error('[console.' + m.type() + ']', m.text()); });
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'load', timeout: 180000 });
    await page.waitForFunction('window.sceneReady === true', { timeout: 180000 });
    const info = await page.evaluate(() => window.SCENE_INFO || {});
    console.log('project:', PROJ.slug, 'ready:', JSON.stringify(info));
    fs.mkdirSync(outDir, { recursive: true });
    let n = 0;
    for (const t of times) {
      const b64 = await page.evaluate((tt, q) => {
        window.setFrame(Math.round(tt * window.FPS), window.FPS);
        return document.querySelector('#out').toDataURL('image/jpeg', q).split(',')[1];
      }, t, quality);
      const fp = path.join(outDir, `t${t.toFixed(2).padStart(7, '0')}.jpg`);
      fs.writeFileSync(fp, Buffer.from(b64, 'base64'));
      n++;
    }
    console.log('wrote', n, 'shots to', outDir);
  } finally {
    await browser.close();
    server.close();
  }
})().catch(e => { console.error('FATAL', e && e.stack ? e.stack : e); server.close(); process.exit(1); });
