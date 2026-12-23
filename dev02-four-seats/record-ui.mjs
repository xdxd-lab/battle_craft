// v6-60 web entry only. No imported data enters the active match.
const input = document.getElementById('record-file');
const button = document.getElementById('record-import');
const result = document.getElementById('record-result');
let worker;

function finish(text, color = 'var(--muted)') {
  worker?.terminate();
  worker = null;
  button.textContent = '匯入紀錄並驗證';
  result.style.color = color;
  result.textContent = text;
  if (text) result.scrollIntoView({ block: 'nearest' });
}

button.onclick = () => worker ? finish('已取消驗證。') : input.click();
input.onchange = () => {
  const file = input.files[0];
  if (!file) return;
  input.value = '';
  finish('正在重算對局，長局可能需要幾分鐘…');
  button.textContent = '取消驗證';
  const error = () => finish('無法啟動驗證，請重新載入網頁後再試。', '#ffac99');
  try {
    const job = new Worker(document.documentElement.dataset.recordWorker || './verify-record-worker.mjs', { type: 'module' });
    worker = job;
    job.onerror = () => { if (worker === job) error(); };
    job.onmessage = ({ data }) => {
      if (worker !== job) return;
      if (data.ok) {
        const outcome = { A: '甲隊獲勝', B: '乙隊獲勝', draw: '平手' }[data.winner] ?? '對局進行中';
        finish(`驗證通過 · ${outcome}\n模擬 ${data.version} · 種子 ${data.seed} · ${data.ticks} 步 · 摘要 ${data.actual}`, '#88e2bd');
      } else {
        const hashes = data.code === 'mismatch' ? `\n檔案 ${data.expected} · 重算 ${data.actual}` : '';
        finish(`驗證未通過 · ${data.message}${hashes}`, '#ffac99');
      }
    };
    job.postMessage(file);
  } catch { error(); }
};

// Do not keep computing behind the battlefield, or carry a result into another match.
document.getElementById('card').addEventListener('click', e => {
  if (e.target.closest('[data-seat], #look, #restart')) finish('');
});
