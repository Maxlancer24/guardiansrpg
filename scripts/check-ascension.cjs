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
      const refund = el('vitality-refund');
      assert.deepEqual(await refund.locator('code').allTextContents(), ['!refund_ascension', '!refund_ascension confirm']);
      assert.match(await refund.innerText(), lang === 'es' ? /12 puntos de Ascensión/ : /12 Ascension points/);
      assert.match(await refund.innerText(), lang === 'es' ? /una sola vez/ : /once/);
      const barrier = page.locator('[data-item="barrera_inicial"]');
      assert.equal(await barrier.getAttribute('data-price'), '10');
      assert.equal(await barrier.getAttribute('data-base'), '5');
      assert.equal(await barrier.getAttribute('data-step'), '5');
      assert.match(await barrier.innerText(), lang === 'es' ? /primer turno/ : /first turn/);
      assert.equal(await page.locator('html').getAttribute('lang'), lang);
      assert.equal(await page.locator('[data-item]').count(), 24);
      assert.equal(await page.locator('[data-group="EXTERNAL"],[data-item="slot_global"],[data-item="slot_season"]').count(), 0);
      assert.equal(await page.locator('[data-item="liora"]').getAttribute('data-price'), '120');
      assert.match(await el('season').innerText(), lang === 'es' ? /7 días o menos/ : /7 days old or younger/);
      assert.match(await el('planner').innerText(), /\/ascension.*!ascension/s);
      assert.equal(await page.locator('[data-item="slot_consumible"]').getAttribute('data-price'), '90');
      assert.match(await page.locator('[data-item="oil"]').innerText(), lang === 'es' ? /2\.000 OIL/ : /2,000 OIL/);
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
      const slotButton = page.locator('[data-item="slot_consumible"] button');
      await slotButton.click();
      assert.equal(await slotButton.isDisabled(), true);
      assert.match(await el('balance').innerText(), /90.*\b30\b/);
      await page.locator('[data-remove="slot_consumible"]').click();
      const oilButton = page.locator('[data-item="oil"] button');
      await oilButton.click();
      await oilButton.click();
      assert.match(await el('selection').innerText(), /4[.,\s]?000 OIL/);
      await page.locator('[data-remove="oil"]').click();
      await page.locator('[data-remove="oil"]').click();
      await page.locator('[data-item="liora"] button').click();
      assert.equal(await page.locator('[data-item="liora"] button').isDisabled(), true);
      assert.equal(await el('selection').locator('small').innerText(), '120 pts');
      assert.match(await el('balance').innerText(), /120.*\b0\b/);
      await page.locator('[data-remove="liora"]').click();
      await el('personal').fill('11560000');
      const planItem = id => page.locator('#selection li').filter({has:page.locator('[data-remove="' + id + '"]')});
      const rank = lang === 'es' ? 'Rango ' : 'Rank ';
      for (const [category, id, count, cost, effect] of [
        ['BASIC', 'vitalidad', 5, 60, lang === 'es' ? /\+15 HP máximos/ : /\+15 maximum HP/],
        ['BASIC', 'potencia', 2, 56, /\+2\s?%/],
        ['BASIC', 'fortuna', 2, 32, /\+2\s?%.*OIL/],
        ['PASSIVE', 'segundo_aire', 3, 102, /36 HP.*25\s?%/],
        ['ACTIVE', 'auxilio', 3, 90, lang === 'es' ? /80 HP a otro aliado/ : /another living, wounded ally for 80 HP/],
      ]) {
        await el('category').selectOption(category);
        for (let i = 0; i < count; i++) await page.locator('[data-item="' + id + '"] button').click();
        assert.match(await planItem(id).locator('span').innerText(), effect);
        assert.equal(await planItem(id).locator('small').innerText(), rank + count + ' · ' + cost + ' pts');
      }
      assert.match(await el('balance').innerText(), /340.*\b0\b/);
      await page.locator('[data-remove="vitalidad"]').click();
      assert.match(await planItem('vitalidad').locator('span').innerText(), /\+12 /);
      assert.equal(await planItem('vitalidad').locator('small').innerText(), rank + '4 · 48 pts');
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
    console.log('PASS: bilingual guide, navigation, XP boundaries, historical medals, shop effects by rank and mobile widths.');
  } finally {
    if (browser) await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
})().catch(e => {console.error(e);process.exitCode=1;});
