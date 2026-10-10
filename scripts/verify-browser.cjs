const { createRequire } = require('node:module');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const crypto = require('node:crypto');
const bundle = process.env.PLAYWRIGHT_MODULE_ROOT;
const loader = bundle ? createRequire(path.resolve(bundle, 'package.json')) : require;
const { chromium } = loader('playwright');
const origin = process.env.PREVIEW_URL || 'http://127.0.0.1:4314';
const output = path.resolve(process.env.QA_OUTPUT || '../outputs');
fs.mkdirSync(output, { recursive: true });
const results = [];
const errors = [];
const hash = buffer => crypto.createHash('sha256').update(buffer).digest('hex');

async function pixels(page) {
  return page.locator('canvas').evaluate(canvas => {
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    const data = new Uint8Array(canvas.width * canvas.height * 4);
    gl.readPixels(0, 0, canvas.width, canvas.height, gl.RGBA, gl.UNSIGNED_BYTE, data);
    const colors = new Set();
    let bright = 0;
    for (let i = 0; i < data.length; i += 40) {
      colors.add(`${data[i]},${data[i+1]},${data[i+2]}`);
      if (Math.max(data[i], data[i+1], data[i+2]) > 90) bright++;
    }
    return { width: canvas.width, height: canvas.height, colors: colors.size, bright };
  });
}

async function prepare(page, url) {
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => { if (response.status() >= 400 && /\.(js|css|woff2|png|jpg)/.test(response.url())) errors.push(`${response.status()} ${response.url()}`); });
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function(type, attributes) {
      return original.call(this, type, /webgl/.test(type) ? { ...attributes, preserveDrawingBuffer: true } : attributes);
    };
  });
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.locator('.scene-label').first().waitFor({ timeout: 60000 });
  await page.waitForFunction(() => !document.querySelector('.scene-loading'), null, { timeout: 60000 });
  await page.waitForFunction(() => {
    const canvas = document.querySelector('canvas');
    const gl = canvas?.getContext('webgl2') || canvas?.getContext('webgl');
    if (!gl) return false;
    const data = new Uint8Array(4);
    gl.readPixels(canvas.width / 2, canvas.height / 2, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, data);
    return data[3] > 0;
  }, null, { timeout: 60000 });
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--enable-webgl', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    for (const route of ['/', '/blockchain-research-lab/']) {
      const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
      await prepare(page, origin + route);
      const assets = await page.locator('script[src]').evaluateAll(scripts => scripts.map(script => new URL(script.src).pathname));
      assert.ok(assets.length > 0);
      assert.ok(assets.every(asset => asset.startsWith(route === '/' ? '/_next/' : '/blockchain-research-lab/_next/')), 'Production scripts must carry the correct basePath');
      await page.getByRole('button', { name: '暂停场景', exact: true }).click();
      await page.mouse.move(0, 0);
      await page.waitForTimeout(1200);
      const stats = await pixels(page);
      assert.ok(stats.colors > 100 && stats.bright > 100, JSON.stringify(stats));
      assert.equal(await page.locator('.scene-label').count(), 4);
      const prefix = route === '/' ? 'root' : 'pages';
      await page.screenshot({ path: path.join(output, `${prefix}-desktop.png`) });
      const before = hash(await page.locator('canvas').screenshot());
      await page.getByRole('button', { name: '俯视镜头', exact: true }).click();
      await page.waitForTimeout(1800);
      assert.notEqual(hash(await page.locator('canvas').screenshot()), before, 'Camera must change canvas');
      await page.getByRole('button', { name: '总览镜头', exact: true }).click();
      await page.waitForTimeout(1800);
      // Click the model below its projected label, rather than a DOM selector.
      assert.equal(await page.locator('.scene-label.expanded').count(), 1, 'Only selected node label expands by default');
      const box = await page.locator('.scene-label[data-node-id="asset"]').boundingBox();
      await page.mouse.click(box.x + box.width / 2, box.y + box.height + 48);
      await page.waitForTimeout(300);
      assert.equal(await page.locator('.node-detail h2').textContent(), '数字资产', 'Mesh raycast selection must update research');
      const dao = page.locator('.node-selector').getByRole('button', { name: /DAO/ });
      await dao.focus(); await page.keyboard.press('Enter');
      assert.equal(await dao.getAttribute('aria-pressed'), 'true');
      assert.equal(await page.locator('.node-detail h2').textContent(), 'DAO');
      assert.ok(await page.locator('#research-dao').evaluate(el => el.classList.contains('is-selected')));
      await page.getByRole('link', { name: '查看研究领域', exact: true }).click();
      await page.waitForTimeout(700);
      assert.ok(page.url().endsWith('#research-dao'));
      await page.locator('#research-ai .card-action').click();
      await page.waitForTimeout(700);
      assert.equal(await page.locator('.node-detail h2').textContent(), 'AI + Blockchain');
      const focusBefore = hash(await page.locator('canvas').screenshot());
      await page.getByRole('button', { name: '聚焦选中节点', exact: true }).click();
      await page.waitForTimeout(1800);
      assert.notEqual(hash(await page.locator('canvas').screenshot()), focusBefore);
      await page.screenshot({ path: path.join(output, `${prefix}-focus.png`) });
      await page.getByRole('button', { name: '总览镜头', exact: true }).click();
      await page.waitForTimeout(1800);
      const canvasBox = await page.locator('canvas').boundingBox();
      await page.getByRole('button', { name: '切换镜头拖动', exact: true }).click();
      assert.equal(await page.getByRole('button', { name: '切换镜头拖动', exact: true }).getAttribute('aria-pressed'), 'true');
      const orbitBefore = hash(await page.locator('canvas').screenshot());
      await page.mouse.move(canvasBox.x + 200, canvasBox.y + 180); await page.mouse.down();
      await page.mouse.move(canvasBox.x + 340, canvasBox.y + 205, { steps: 12 }); await page.mouse.up();
      await page.waitForTimeout(700);
      assert.notEqual(hash(await page.locator('canvas').screenshot()), orbitBefore, 'Orbit drag must change canvas');
      await page.getByRole('combobox', { name: '场景画质' }).selectOption('low');
      await page.waitForFunction(() => !document.querySelector('.scene-loading'), null, { timeout: 60000 });
      await page.waitForTimeout(1200);
      assert.ok((await pixels(page)).width <= canvasBox.width + 1);
      await page.getByRole('button', { name: '播放场景', exact: true }).click();
      const moving = hash(await page.locator('canvas').screenshot()); await page.waitForTimeout(1400);
      assert.notEqual(hash(await page.locator('canvas').screenshot()), moving, 'Animation must move');
      await page.getByRole('button', { name: '暂停场景', exact: true }).click();
      await page.waitForTimeout(1000);
      const still = hash(await page.locator('canvas').screenshot()); await page.waitForTimeout(800);
      assert.equal(hash(await page.locator('canvas').screenshot()), still, 'Pause must stop motion');
      await page.getByRole('button', { name: '拓扑', exact: true }).click();
      await page.locator('.static-nodes').getByRole('button', { name: /智能合约/ }).click();
      assert.equal(await page.locator('.node-detail h2').textContent(), '智能合约');
      assert.equal(await page.locator('canvas').count(), 0);
      const search = page.getByRole('textbox', { name: '搜索研究领域', exact: true });
      await search.fill('治理');
      assert.equal(await page.locator('.research-card').count(), 1);
      assert.equal(await page.locator('.research-card h3').textContent(), 'DAO');
      await search.fill('不存在的研究');
      await page.getByText('没有匹配的研究领域', { exact: true }).waitFor();
      await page.getByRole('button', { name: '清除筛选', exact: true }).click();
      assert.equal(await page.locator('.research-card').count(), 4);
      await page.locator('.research-filters').getByRole('button', { name: 'DAO', exact: true }).click();
      assert.equal(await page.locator('.research-card').count(), 1);
      await page.locator('.node-selector').getByRole('button', { name: /数字资产/ }).click();
      await page.getByRole('link', { name: '查看研究领域', exact: true }).click();
      await page.waitForTimeout(900);
      assert.equal(await page.locator('.research-card').count(), 4);
      assert.ok(page.url().endsWith('#research-asset'));
      const targetTop = await page.locator('#research-asset').evaluate(node => node.getBoundingClientRect().top);
      const navBottom = await page.locator('.nav-shell').evaluate(node => node.getBoundingClientRect().bottom);
      const targetBottom = await page.locator('#research-asset').evaluate(node => node.getBoundingClientRect().bottom);
      assert.ok(targetTop > navBottom && targetTop < 250 && targetBottom < 900, `Research target must be fully visible below nav: ${targetTop}..${targetBottom}`);
      await page.screenshot({ path: path.join(output, `${prefix}-research.png`) });
      await page.locator('#network').scrollIntoViewIfNeeded();
      await page.screenshot({ path: path.join(output, `${prefix}-protocol.png`) });
      results.push({ route, viewport: '1440x900', stats, checks: ['mesh selection', 'focused labels', 'keyboard', 'research links', 'cameras', 'orbit mode', 'quality', 'motion/pause', 'DOM mode', 'search/filter/empty/reset', 'filtered research navigation'] });
      await page.close();
    }
    for (const viewport of [{ width: 390, height: 844 }, { width: 360, height: 800 }]) {
    const mobile = await browser.newPage({ viewport, isMobile: true, hasTouch: true });
    await prepare(mobile, origin + '/blockchain-research-lab/');
    assert.equal(await mobile.getByRole('combobox', { name: '场景画质' }).inputValue(), 'low');
    const mobilePixels = await pixels(mobile);
    assert.ok(mobilePixels.colors > 100 && mobilePixels.bright > 100);
    assert.ok(await mobile.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await mobile.screenshot({ path: path.join(output, `pages-mobile-${viewport.width}.png`) });
    const cdp = await mobile.context().newCDPSession(mobile);
    const canvasRect = await mobile.locator('canvas').boundingBox();
    assert.equal(await mobile.getByRole('button', { name: '切换镜头拖动', exact: true }).getAttribute('aria-pressed'), 'false');
    const x = canvasRect.x + canvasRect.width * 0.2;
    const y = canvasRect.y + canvasRect.height * 0.75;
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    for (let n = 1; n <= 8; n++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y - n * 16 }] }); await mobile.waitForTimeout(25); }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await mobile.waitForTimeout(500);
    assert.ok(await mobile.evaluate(() => scrollY > 45), 'Default canvas gesture must scroll the page');
    await mobile.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
    await mobile.getByRole('button', { name: '切换镜头拖动', exact: true }).tap();
    await mobile.getByRole('button', { name: '暂停场景', exact: true }).tap();
    const beforeTouchOrbit = hash(await mobile.locator('canvas').screenshot());
    const activeRect = await mobile.locator('canvas').boundingBox();
    const orbitX = activeRect.x + activeRect.width * 0.3;
    const orbitY = activeRect.y + activeRect.height * 0.5;
    const scrollBefore = await mobile.evaluate(() => scrollY);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: orbitX, y: orbitY }] });
    for (let n = 1; n <= 8; n++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: orbitX + n * 9, y: orbitY - n * 6 }] }); await mobile.waitForTimeout(25); }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await mobile.waitForTimeout(500);
    assert.notEqual(hash(await mobile.locator('canvas').screenshot()), beforeTouchOrbit, 'Touch camera mode must rotate');
    assert.equal(await mobile.evaluate(() => scrollY), scrollBefore, 'Camera mode must not scroll the page');
    await mobile.getByRole('button', { name: '切换镜头拖动', exact: true }).tap();
    await mobile.locator('.node-selector').getByRole('button', { name: /AI \+ Blockchain/ }).tap();
    assert.equal(await mobile.locator('.node-detail h2').textContent(), 'AI + Blockchain');
    await mobile.getByRole('button', { name: '打开导航', exact: true }).tap();
    await mobile.locator('nav').getByRole('link', { name: '研究领域', exact: true }).tap();
    assert.equal(await mobile.getByRole('button', { name: '打开导航', exact: true }).getAttribute('aria-expanded'), 'false');
    await mobile.screenshot({ path: path.join(output, `pages-mobile-research-${viewport.width}.png`) });
    assert.ok(await mobile.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    results.push({ route: '/blockchain-research-lab/', viewport: `${viewport.width}x${viewport.height}`, stats: mobilePixels, checks: ['low quality default', 'no overflow', 'touch selection', 'mobile navigation', 'native canvas page scroll', 'explicit touch camera mode'] });
    await mobile.close();
    }
    const fallback = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await fallback.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function(type, ...args) { return /webgl/.test(type) ? null : original.call(this, type, ...args); };
    });
    await fallback.goto(origin + '/blockchain-research-lab/', { waitUntil: 'networkidle' });
    await fallback.getByText('WebGL 不可用 · 静态拓扑', { exact: true }).waitFor();
    await fallback.locator('.static-nodes').getByRole('button', { name: /DAO/ }).click();
    assert.equal(await fallback.locator('.node-detail h2').textContent(), 'DAO');
    await fallback.screenshot({ path: path.join(output, 'webgl-fallback.png') });
    results.push({ checks: ['WebGL unavailable fallback usable'] });
    await fallback.close();
    const reduced = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
    await prepare(reduced, origin + '/blockchain-research-lab/');
    assert.equal(await reduced.getByRole('button', { name: '播放场景', exact: true }).getAttribute('aria-pressed'), 'true');
    assert.equal(await reduced.getByRole('combobox', { name: '场景画质' }).inputValue(), 'low');
    await reduced.getByRole('button', { name: '俯视镜头', exact: true }).click();
    await reduced.waitForTimeout(800);
    const reducedStill = hash(await reduced.locator('canvas').screenshot()); await reduced.waitForTimeout(800);
    assert.equal(hash(await reduced.locator('canvas').screenshot()), reducedStill);
    await reduced.locator('canvas').evaluate(canvas => (canvas.getContext('webgl2') || canvas.getContext('webgl')).getExtension('WEBGL_lose_context').loseContext());
    await reduced.getByText('WebGL 不可用 · 静态拓扑', { exact: true }).waitFor();
    await reduced.locator('.static-nodes').getByRole('button', { name: /数字资产/ }).click();
    assert.equal(await reduced.locator('.node-detail h2').textContent(), '数字资产');
    results.push({ checks: ['reduced motion paused/low', 'static frame', 'context loss recovery'] });
    await reduced.close();
    const nojs = await browser.newPage({ javaScriptEnabled: false });
    await nojs.goto(origin + '/blockchain-research-lab/');
    assert.equal(await nojs.locator('.research-card').count(), 4);
    assert.equal(await nojs.locator('.static-node').count(), 4);
    assert.equal(await nojs.locator('a[href^="mailto:"]').count(), 1);
    results.push({ checks: ['static HTML narrative/topology/contact'] });
    await nojs.close();
    assert.deepEqual(errors, []);
    fs.writeFileSync(path.join(output, 'browser-verification.json'), JSON.stringify({ passed: true, results, errors }, null, 2));
    console.log(JSON.stringify({ passed: true, results, errors }, null, 2));
  } finally { await browser.close(); }
})().catch(error => { fs.writeFileSync(path.join(output, 'browser-verification-failure.txt'), error.stack); console.error(error); process.exitCode = 1; });
