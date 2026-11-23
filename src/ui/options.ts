import { askPersist, cacheNotice, storagePersisted } from '../map/MapCache.ts';

export type CacheApi = {
  cacheStats: () => Promise<{ count: number; bytes: number; notice: string; persisted: boolean | null }>;
  clearMapCache: () => Promise<void>;
};

function fmtBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 ** 2) return `${(n / 1024).toFixed(1)} KB`;
  if (n < 1024 ** 3) return `${(n / 1024 ** 2).toFixed(1)} MB`;
  return `${(n / 1024 ** 3).toFixed(2)} GB`;
}

export function bindOptions(root: HTMLElement, api: CacheApi): () => Promise<void> {
  const sizeEl = root.querySelector('#mcSize')!;
  const countEl = root.querySelector('#mcCount')!;
  const persistEl = root.querySelector('#mcPersist')!;
  const noticeEl = root.querySelector('#mcNotice')!;
  const clearBtn = root.querySelector<HTMLButtonElement>('#mcClear')!;

  async function refresh(): Promise<void> {
    await askPersist();
    const s = await api.cacheStats();
    sizeEl.textContent = `${fmtBytes(s.bytes)} of 16 GB`;
    countEl.textContent = String(s.count);
    const p = s.persisted ?? storagePersisted;
    persistEl.textContent = p === true ? 'granted' : p === false ? 'not granted' : 'unknown';
    noticeEl.textContent = s.notice || cacheNotice || '';
  }

  clearBtn.addEventListener('click', async () => {
    await api.clearMapCache();
    await refresh();
  });
  void refresh();
  return refresh;
}
