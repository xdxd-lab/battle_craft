import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { webkit, chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PACKAGE || 'playwright');
const engine = process.env.BROWSER || 'webkit';
const base = process.env.BC_URL || 'http://127.0.0.1:8751/dev02-four-seats/battle_craft-v6-26-pause-lab.html';
const browser = await (engine === 'chromium' ? chromium : webkit).launch(engine === 'chromium' ? {
  ...(process.env.CHROME ? { executablePath: process.env.CHROME } : {}),
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
} : {});
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 600 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => {
    localStorage.setItem('battle_craft.dev02.display', JSON.stringify({ music: 0, sfx: 0 }));
  });
  await page.goto(base + '#seed=42&quality=std');
  const hitPoint = async selector => {
    const point = await page.locator(selector).first().evaluate(node => {
      const r = node.getBoundingClientRect();
      const x = r.x + r.width / 2, y = r.y + r.height / 2;
      return { x, y, hit: node.contains(document.elementFromPoint(x, y)) };
    });
    assert(point.hit, selector + ' must receive pointer clicks');
    return point;
  };
  const click = async selector => {
    const point = await hitPoint(selector);
    await page.mouse.click(point.x, point.y);
  };
  const state = () => page.evaluate(() => ({
    mode: __dev02.mode(), tick: __dev02.snapshot().tick, label: document.querySelector('#pause').textContent,
    speed: document.querySelector('#speed').textContent, focus: document.activeElement.id,
  }));
  const playing = async () => assert.equal((await state()).mode, 'play');
  const paused = async () => {
    const before = await state();
    assert.equal(before.mode, 'paused');
    assert.equal(before.label, '繼續');
    await page.waitForTimeout(250);
    assert.equal((await state()).tick, before.tick, 'Match ticks must not run while paused');
    return before;
  };
  await click('#pick [data-seat="N"]');
  await playing();
  const point = await hitPoint('#pause');
  await page.mouse.move(point.x, point.y);
  await page.mouse.down();
  await playing(); // Mouse down alone is not activation.
  await page.mouse.move(400, 10);
  await page.mouse.up();
  await playing(); // A release outside the control must not activate it.
  await page.evaluate(() => {
    window.pauseMouseTrace = [];
    for (const type of ['pointerup', 'click']) window.addEventListener(type, e => {
      if (e.target.id === 'pause') window.pauseMouseTrace.push([type, __dev02.mode()]);
    });
  });
  await click('#pause');
  await paused();
  const trace = await page.evaluate(() => window.pauseMouseTrace);
  assert.deepEqual(trace[0], ['pointerup', 'paused'], 'Release activates even before click');
  if (!trace.some(([type]) => type === 'click')) {
    // Some WebKit configurations omit the native click. Deliver a compatibility
    // click to exercise the same deduplication path in that case.
    await page.locator('#pause').dispatchEvent('click', { detail: 1 });
  }
  await paused(); // A compatibility click must never undo the pause.
  assert.deepEqual(await page.evaluate(() => window.pauseMouseTrace),
    [['pointerup', 'paused'], ['click', 'paused']]);
  await click('#pause');
  await playing();
  await page.keyboard.down('Space');
  await page.keyboard.down('Space'); // Playwright sends repeat=true after the first keydown.
  await page.keyboard.up('Space');
  await paused();
  await page.keyboard.press('Space');
  await playing();
  await page.locator('#opt-quality').focus();
  await page.keyboard.press('Escape');
  await paused();
  await page.keyboard.press('Escape');
  await playing();
  await page.locator('#pause').focus();
  await page.keyboard.press('Enter');
  assert.equal((await paused()).focus, 'pause');
  await page.keyboard.press('Space');
  await playing();
  await page.locator('#speed').focus();
  await page.keyboard.press('Space');
  await playing();
  assert.equal((await state()).speed, '2×', 'Space on another button retains native activation');
  await page.evaluate(() => {
    window.steadyPause = { text: document.querySelector('#pause').firstChild, writes: 0, tick: __dev02.snapshot().tick };
    const count = records => { window.steadyPause.writes += records.length; };
    new MutationObserver(count).observe(document.querySelector('#pause'), { childList: true, attributes: true });
  });
  await page.waitForFunction(() => __dev02.snapshot().tick > window.steadyPause.tick, { }, { timeout: 30000 });
  assert.deepEqual(await page.evaluate(() => [document.querySelector('#pause').firstChild === window.steadyPause.text, window.steadyPause.writes]), [true, 0]);
  assert.deepEqual(errors, []);
  console.log(engine + ': mouse, single/held Space, Escape on a focused control, native keyboard activation, stopped ticks, and stable pause button passed');
} finally {
  await browser.close();
}
