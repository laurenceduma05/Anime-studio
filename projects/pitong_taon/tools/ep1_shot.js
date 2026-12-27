// Preview helper for Pitong Taon Ep1: renders chosen times (seconds) of ep1/story.html to JPEG (Windows Node + puppeteer-core).
// Usage: node ep1_shot.js <outDir> <sec> [sec...]
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const puppeteer = require('C:/Users/laure/tools/node_modules/puppeteer-core');
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const URL = process.env.EP1_URL || pathToFileURL(path.resolve(__dirname, '..', 'legacy', 'ep1', 'story.html')).href;
const outDir = path.resolve(process.argv[2] || path.join(__dirname, '..', 'work', 'previews', 'v1prev'));
const times = process.argv.slice(3).map(Number).filter(n => Number.isFinite(n));
const quality = parseFloat(process.env.EP1_QUALITY || '0.82');

(async () => {
  const browser = await puppeteer.launch({
    executablePath: EDGE, headless: true,
    args: ['--enable-gpu', '--ignore-gpu-blocklist', '--hide-scrollbars', '--mute-audio', '--no-first-run', '--disable-extensions',
      '--force-device-scale-factor=1', '--window-size=1080,1920', '--allow-file-access-from-files'],
    defaultViewport: { width: 1080, height: 1920, deviceScaleFactor: 1 },
    protocolTimeout: 600000,
  });
  try {
    const page = await browser.newPage();
    page.on('pageerror', e => console.error('[pageerror]', e.message));
    page.on('console', m => { if (m.type() === 'error') console.error('[console]', m.text()); });
    await page.goto(URL, { waitUntil: 'load', timeout: 180000 });
    await page.waitForFunction('window.sceneReady === true', { timeout: 180000 });
    const info = await page.evaluate(() => ({ d: window.DURATION, n: window.TOTAL_FRAMES }));
    console.log('ready:', JSON.stringify(info));
    fs.mkdirSync(outDir, { recursive: true });
    for (const t of times) {
      const b64 = await page.evaluate((tt, q) => {
        window.setFrame(Math.round(tt * 30), 30);
        return document.querySelector('canvas').toDataURL('image/jpeg', q).split(',')[1];
      }, t, quality);
      const fp = path.join(outDir, `t${t.toFixed(2).padStart(7, '0')}.jpg`);
      fs.writeFileSync(fp, Buffer.from(b64, 'base64'));
      console.log('wrote', fp, Buffer.from(b64, 'base64').length);
    }
  } finally {
    await browser.close();
  }
})().catch(e => { console.error('FATAL', e && e.stack ? e.stack : e); process.exit(1); });
