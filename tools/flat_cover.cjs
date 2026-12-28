// Takes a straight-on picture of the real cover: public/resimler/kapak-duz.webp's source.
// usage: node tools/flat_cover.cjs <address of the running site> out.png   (then see POPUP-PROMPTS.md 16)
const { chromium } = require("playwright");
(async () => {
  const [url, out] = process.argv.slice(2);
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 4 })).newPage();
  await p.goto(url + "sayfa/1?lang=tr");
  await p.waitForTimeout(2500);
  await p.evaluate(() => { document.querySelector(".unzoom")?.click(); });
  await p.waitForTimeout(1300);
  await p.keyboard.press("ArrowLeft"); // back to the closed book
  await p.waitForTimeout(2500);
  await p.addStyleTag({ content: `.focus { transform: none !important; } .cover-front, .pf-page { border-radius: 0 !important; }
    body *:not(:has(.cover-front)):not(.cover-front):not(.cover-front *) { visibility: hidden !important; }` });
  await p.waitForTimeout(800);
  await p.locator(".cover-front:not(.back-cover)").first().screenshot({ path: out });
  await b.close();
})();
