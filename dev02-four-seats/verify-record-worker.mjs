import { verifyRecord, MAX_BYTES } from './verify-record.mjs';

self.onmessage = async ({ data: file }) => {
  if (file.size > MAX_BYTES) {
    self.postMessage({ ok: false, message: '紀錄超過 4 MiB。' });
    return;
  }
  try {
    self.postMessage(verifyRecord(await file.text()));
  } catch {
    self.postMessage({ ok: false, message: '無法讀取或重算這份紀錄。' });
  }
};
