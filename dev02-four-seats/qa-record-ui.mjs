// Exercise the actual export Blob and the file input without opening a native dialog.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { launch } from '../tools/browser.mjs';

const entry = process.argv[2] ?? 'v6-64';
assert(['v6-60', 'v6-61', 'v6-62', 'v6-63', 'v6-64'].includes(entry), 'expected v6-60 through v6-64');

const server = spawn('python3', ['-u', '-m', 'http.server', '0', '--bind', '127.0.0.1'], {
  cwd: new URL('../', import.meta.url), stdio: ['ignore', 'pipe', 'ignore']
});
let browser;
try {
  const port = await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.once('exit', code => reject(new Error('HTTP server exited: ' + code)));
    server.stdout.on('data', chunk => {
      const match = String(chunk).match(/port (\d+)/);
      if (match) resolve(match[1]);
    });
  });
  browser = await launch();
  for (const [w, h] of [[1440, 900], [844, 390]]) {
    const page = await browser.open(`http://127.0.0.1:${port}/dev02-four-seats/battle_craft-${entry}.html#seed=20261126`, {
      w, h, stepped: true, prelude: `
        let clock = 1000;
        performance.now = () => clock;
        const step = window.__step;
        window.advance = n => { while (n--) { clock += 33.34; step(); } };`
    });
    const evaluate = page.eval;
    await page.until('!!window.__dev02 && !!document.querySelector("[data-seat]")', 60000)
      .catch(error => { throw new Error([error.message, ...page.errors].join('\n')); });
    assert((await evaluate('document.title')).includes(entry));
    await evaluate('advance(2)');
    await page.clickOn('[data-seat="S"]');
    await evaluate('advance(2)');
    await page.clickOn('#shop [data-pad="0"]');
    await evaluate('advance(15)');
    if (await evaluate("document.getElementById('save').hidden")) await page.clickOn('#opt-engineering');
    await evaluate(`HTMLAnchorElement.prototype.click = function () {
      window.saved = fetch(this.href).then(r => r.text());
    }`);
    await page.clickOn('#save');
    const saved = await evaluate('window.saved');
    assert.equal(JSON.parse(saved).commands[0].type, 'shop');
    await page.clickOn('#again');
    const before = await evaluate('__dev02.digest()');
    const status = 'document.getElementById("record-result").textContent';
    async function load(text, expected, shot) {
      await evaluate(`{
        const dt = new DataTransfer(), input = document.getElementById('record-file');
        dt.items.add(new File([${JSON.stringify(text)}], 'match.json', {type:'application/json'}));
        input.files = dt.files;
        input.dispatchEvent(new Event('change'));
        if (${expected === '已取消驗證'}) document.getElementById('record-import').click();
      }`);
      await page.until(`${status}.includes(${JSON.stringify(expected)})`);
      assert.equal(await evaluate('__dev02.digest()'), before);
      assert(await evaluate('document.getElementById("record-result").getBoundingClientRect().bottom <= innerHeight + 1'));
      if (process.env.SHOTS && shot) await page.shot(`${process.env.SHOTS}/${shot}-${w}.png`);
    }
    await load(saved, '驗證通過', 'verified');
    assert((await evaluate(status)).includes(JSON.parse(saved).digest));
    await load('{', '無法解析 JSON');
    await load(JSON.stringify({ ...JSON.parse(saved), seed: 17 }), '摘要不符', 'mismatch');
    await load(saved, '已取消驗證');
    await load(saved, '驗證通過');
    await page.clickOn('[data-seat="W"]');
    assert.equal(await evaluate(status), '');
    assert.deepEqual(page.errors, []);
    await page.close();
    console.log(`${w}×${h} export, verification, invalid JSON, mismatch, cancellation and restart passed`);
  }
} finally {
  server.kill();
  await browser?.close();
}
