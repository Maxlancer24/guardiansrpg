const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {createServer} = require('./preview.cjs');

(async () => {
  const server = createServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = 'http://127.0.0.1:' + server.address().port;
  let browser;
  try {
    browser = await chromium.launch({executablePath: process.env.GUARDIANS_BROWSER ||
      (process.platform === 'win32' ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : undefined)});
    const page = await browser.newPage({reducedMotion: 'reduce'});
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/*', route => route.request().url().startsWith(base) ? route.continue() : route.abort());
    for (const [lang, path] of [['es','/es/'], ['en','/']]) {
      await page.goto(base + path + 'ascension/');
      const el = id => page.locator('#' + id);
      assert.equal(await page.locator('html').getAttribute('lang'), lang);
      assert.equal(await page.locator('[data-item]').count(), 29);
      assert.equal(await page.locator('[data-item="liora"]').getAttribute('data-price'), '120');
      assert.equal(await page.locator('figure img').evaluate(im => im.complete && im.naturalWidth > 0), true);
      // Level thresholds and point ranges from the bot's XP curve, including its level-25 scaling change.
      const vectors = [[1,100,0,0],[10,3162,10,11],[25,12500,34,36],[26,13387,36,38],[30,17197,43,45],[40,28452,64,66],[75,85480,151,154],[101,143904,228,231]];
      for (const [level, requirement, floor, ceiling] of vectors) {
        await el('partial').fill('0');
        await el('level').fill(String(level));
        assert.equal(await el('payout').innerText(), String(floor));
        await el('partial').fill(String(requirement - 1));
        assert.equal(await el('payout').innerText(), String(ceiling));
        await el('partial').fill(String(requirement));
        assert.equal(await el('payout').innerText(), '—');
      }
      await el('level').fill('40');
      await el('partial').fill('0');
      await page.locator('#first-period summary').click();
      for (const id of ['bronze','silver','gold','diamond','liberation']) await el(id).fill('1');
      assert.equal(await el('payout').innerText(), '91');
      await el('period').selectOption('later');
      await el('personal').fill('1440000');
      assert.equal(await el('payout').innerText(), '120');
      await page.locator('[data-item="liora"] button').click();
      assert.equal(await page.locator('[data-item="liora"] button').isDisabled(), true);
      assert.match(await el('balance').innerText(), /120.*\b0\b/);
      await page.locator('[data-remove="liora"]').click();
      await el('category').selectOption('EXTERNAL');
      await page.locator('[data-item="cfb_pack_20"] button').click();
      assert.equal(await page.locator('[data-item="common_plot"] button').isDisabled(), true);
      await page.locator('[data-remove="cfb_pack_20"]').click();
      await el('category').selectOption('BASIC');
      await page.locator('[data-item="vitalidad"] button').dblclick();
      assert.match(await el('selection').innerText(), /× 2/);
      await el('personal').fill('0');
      await el('affordable').check();
      assert.equal(await el('empty').isVisible(), true);
      await el('personal').fill('-1');
      assert.equal(await el('payout').innerText(), '—');
      for (const width of [320,390,820,1440]) {
        await page.setViewportSize({width,height:850});
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true, 'Overflow at ' + width);
      }
      await page.goto(base + path);
      await page.waitForSelector('.ed-header');
      const link=page.locator('.ed-journal a[href="' + path + 'ascension/"]');
      await link.click();
      assert.equal(new URL(page.url()).pathname, path+'ascension/');
      assert.equal(await page.locator('h1').innerText(), lang==='es'?'Ascensión':'Ascension');
    }
    assert.deepEqual(errors, []);
    console.log('PASS: bilingual guide, navigation, XP boundaries, historical medals, purchases, stock limit and mobile widths.');
  } finally {
    if (browser) await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
})().catch(e => {console.error(e);process.exitCode=1;});
