import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
import { replay } from './sim.mjs';

// #76：Node 和 Chrome 的 Math.sin/cos/atan2 末位差異可能改變狀態摘要。
// 保留逐筆嚴格比對，收齊兩版結果才報錯，避免舊版失敗遮住現行版。
export function verifyReplays(samples) {
  const errors = [];
  const rows = samples.map(({ record, ticks, final, events }, index) => {
    const { version, seed, commands } = record;
    const r = replay({ ...record, ticks });
    const label = `#${index + 1} v${version} seed=${seed} tick=${ticks}`;
    try { assert.equal(r.final, final, `${label} Node 重跑與瀏覽器不同`); }
    catch (error) { errors.push(error); }
    try { assert.equal(r.log.length, events, `${label} 事件數不同`); }
    catch (error) { errors.push(error); }
    return { version, seed, ticks, commands: commands.length, Node: r.final, Chrome: final, NodeEvents: r.log.length, ChromeEvents: events };
  });
  console.table(rows);
  for (const version of [8, 67]) assert(rows.some(row => row.version === version), `缺少模擬版本 ${version}`);
  if (errors.length) throw new AggregateError(errors, `跨端重播有 ${errors.length} 項不符，詳見 #76`);
}

// 現行版以 HTTP 載入 ES 模組，舊版仍使用單檔離線入口。
export async function currentMatch(open, checkpoint) {
  const server = spawn('python3', ['-u', '-m', 'http.server', '0', '--bind', '127.0.0.1'], {
    cwd: new URL('../', import.meta.url), stdio: ['ignore', 'pipe', 'ignore']
  });
  try {
    const port = await new Promise((resolve, reject) => {
      server.once('error', reject);
      server.once('exit', code => reject(new Error('HTTP server exited: ' + code)));
      server.stdout.on('data', chunk => {
        const match = String(chunk).match(/port (\d+)/);
        if (match) resolve(match[1]);
      });
    });
    const source = `http://127.0.0.1:${port}/dev02-four-seats/battle_craft-v6-60.html`;
    // v6-60 預設每幀一步，沿用 v6-0 的南席、seed、購兵格順序與輸入間隔。
    // 新版時鐘讀取 performance.now，須與測試的 requestAnimationFrame 同步。
    const prelude = `{
      const step = window.__step;
      let now = 1000;
      performance.now = () => now;
      window.__step = (n = 1, dt = 33.34) => {
        for (let i = 0; i < n; i++) { now += dt; step(1, dt); }
      };
    }`;
    const page = await open('S', { source, seed: 20261126, prelude });
    await page.eval('__step(2)');
    // v6-60 已取消數字快捷鍵，必須點購兵按鈕才能錄到輸入。
    // 固定一輪 1213，再點一次第三格停止購兵，讓兩端以相同的五筆指令跑到終局。
    const pads = [0, 1, 0, 2, 2];
    for (let i = 0; i < 400 && await page.eval('__dev02.mode()') === 'play'; i++) {
      if (i < pads.length) await page.clickOn(`#shop [data-pad="${pads[i]}"]`);
      // 每次輸入間隔仍為 150 × 33.34 ms，每幀約 10 步，低於 matchClock 的 12 步上限。
      await page.eval('__step(15, 333.4)');
      if (i % 20 === 0) console.log('v6-60 tick', await page.eval('__dev02.snapshot().tick'));
    }
    const commands = await page.eval('__dev02.record().commands');
    assert.deepEqual(commands.map(c => [c.type, c.index]), pads.map(i => ['shop', i]));
    assert.equal(await page.eval('__dev02.mode()'), 'end');
    await checkpoint(page, 67);
    await page.done();
  } finally {
    server.kill();
  }
}
