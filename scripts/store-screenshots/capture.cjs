// Mağaza ekran görüntüleri: web derlemesinden, hazır kayıtlarla, 430×932 @3x (=1290×2796).
// Kullanım: node capture.cjs <kayıt klasörü> <çıktı klasörü> [adres]
// Gerekenler: puppeteer-core (projeye eklenmez, ayrı bir klasöre kur), Microsoft Edge.
const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const [SAVES, OUT, BASE = 'http://127.0.0.1:8775'] = process.argv.slice(2);
fs.mkdirSync(OUT, { recursive: true });

const SCENES = [
  { id: '1-morning', url: '/' },
  { id: '2-haggle', url: '/' },
  { id: '3-auction', url: '/', click: { tr: 'Müzayede', en: 'Auction' } },
  { id: '4-regular', url: '/' },
  { id: '5-progress', url: '/progress' },
  { id: '6-shop', url: '/' },
];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const browser = await puppeteer.launch({ executablePath: EDGE, headless: true, args: ['--hide-scrollbars'] });
  for (const lang of ['tr', 'en']) {
    for (const sc of SCENES) {
      const page = await browser.newPage();
      await page.setViewport({ width: 430, height: 932, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
      const game = fs.readFileSync(path.join(SAVES, `${sc.id}.json`), 'utf8');
      // rehber görüldü, ses kapalı: ekran görüntüsünde modal ve ses olmasın
      const settings = JSON.stringify({
        state: { language: lang, sound: false, music: false, haptics: false, introSeen: true },
        version: 0,
      });
      await page.evaluateOnNewDocument(
        (game, settings) => {
          localStorage.setItem('game', game);
          localStorage.setItem('settings', settings);
        },
        game,
        settings,
      );
      await page.goto(BASE + sc.url, { waitUntil: 'networkidle0' });
      await sleep(1500);
      if (sc.click) {
        const [el] = await page.$$(`xpath/.//*[text()="${sc.click[lang]}"]`);
        if (el) await el.click();
        await sleep(600);
      }
      // müşteri yürüyüp yerine gelsin
      await sleep(1500);
      await page.screenshot({ path: path.join(OUT, `${lang}-${sc.id}.png`) });
      // tanıtım görseli için sahne
      if (sc.id === '6-shop' && lang === 'tr') {
        const scene = await page.$('[aria-label="Tezgah"]');
        if (scene) await scene.screenshot({ path: path.join(OUT, 'scene-shop.png') });
      }
      if (sc.id === '2-haggle' && lang === 'tr') {
        const scene = await page.$('[aria-label="Tezgah"]');
        if (scene) await scene.screenshot({ path: path.join(OUT, 'scene-stall.png') });
      }
      console.log(lang, sc.id);
      await page.close();
    }
  }
  await browser.close();
})();
