// Streaming JPEG frame capture for rust_renderer (Pitong Taon Ep1). Emits [u32 BE len][JPEG] on stdout.
// Args: --total N --fps 30 [--start S] [--url URL] [--quality 92]
const path = require('path');
const { pathToFileURL } = require('url');
const puppeteer = require('C:/Users/laure/tools/node_modules/puppeteer-core');
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const arg = (name, def) => {
  const i = process.argv.indexOf('--' + name);
  return i >= 0 && i + 1 < process.argv.length ? process.argv[i + 1] : def;
};
const URL = arg('url', pathToFileURL(path.resolve(__dirname, '..', 'legacy', 'ep1', 'story.html')).href);
const TOTAL = parseInt(arg('total', '0'), 10);
const FPS = parseInt(arg('fps', '30'), 10);
const START = parseInt(arg('start', '0'), 10);
const QUALITY = parseInt(arg('quality', '88'), 10);

function log(...a) { console.error('[capture]', ...a); }

function writeFrame(buf) {
  return new Promise((resolve, reject) => {
    const head = Buffer.alloc(4);
    head.writeUInt32BE(buf.length, 0);
    const ok = process.stdout.write(head) && process.stdout.write(buf);
    if (ok) return resolve();
    process.stdout.once('drain', resolve);
    process.stdout.once('error', reject);
  });
}

(async () => {
  const browser = await puppeteer.launch({
    executablePath: EDGE, headless: true,
    args: ['--enable-gpu', '--ignore-gpu-blocklist', '--hide-scrollbars', '--mute-audio', '--no-first-run',
      '--disable-extensions', '--force-device-scale-factor=1', '--window-size=1080,1920', '--allow-file-access-from-files'],
    defaultViewport: { width: 1080, height: 1920, deviceScaleFactor: 1 },
    protocolTimeout: 600000,
  });
  try {
    const page = await browser.newPage();
    page.on('pageerror', e => log('pageerror:', e.message));
    await page.goto(URL, { waitUntil: 'load', timeout: 180000 });
    await page.waitForFunction('window.sceneReady === true', { timeout: 180000 });
    await new Promise(r => setTimeout(r, 300));
    const info = await page.evaluate(() => ({ total: window.TOTAL_FRAMES, fps: window.FPS }));
    log('TOTAL_FRAMES:', info.total, 'FPS:', info.fps);
    const t0 = Date.now();
    const count = TOTAL > 0 ? TOTAL : info.total;
    for (let i = 0; i < count; i++) {
      const f = START + i;
      const b64 = await page.evaluate((fr, fp, q) => {
        window.setFrame(fr, fp);
        return document.querySelector('canvas').toDataURL('image/jpeg', q).split(',')[1];
      }, f, FPS, QUALITY / 100);
      const buf = Buffer.from(b64, 'base64');
      if (buf.length < 100 || buf[0] !== 0xFF || buf[1] !== 0xD8) throw new Error('bad jpeg at frame ' + f);
      await writeFrame(buf);
      if (i % 300 === 0 || i === count - 1) {
        const el = (Date.now() - t0) / 1000;
        log(`frame ${f} (${i + 1}/${count}) ${el.toFixed(1)}s ${(el / (i + 1)).toFixed(3)}s/frame`);
      }
    }
    log(`done ${count} frames in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
  } finally {
    await browser.close();
  }
})().catch(e => { log('FATAL', e && e.stack ? e.stack : e); process.exit(1); });
