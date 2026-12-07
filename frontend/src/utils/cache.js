import API_URL from '../config/api';

// In-memory Stale-While-Revalidate cache with freshness timestamps
const store = new Map();
const timestamps = new Map();
let prefetched = false;

export function getCache(key) {
  return store.get(key);
}

export function isFresh(key, ttlMs = 20000) {
  const ts = timestamps.get(key);
  return typeof ts === 'number' && Date.now() - ts < ttlMs;
}

export function setCache(key, value) {
  store.set(key, value);
  timestamps.set(key, Date.now());
}

export function clearCache() {
  store.clear();
  timestamps.clear();
  prefetched = false;
}

// Silently warm remaining tabs in the background so first click on any tab is 0ms
export async function prefetchAppData(token) {
  if (prefetched || !token) return;
  prefetched = true;

  const headers = { Authorization: `Bearer ${token}` };
  try {
    const [txRes, recRes, meRes, fxRes] = await Promise.allSettled([
      fetch(`${API_URL}/api/transaction?page=1&limit=10&sortBy=date&order=desc`, { headers, credentials: 'include' }),
      fetch(`${API_URL}/api/recurring`, { headers, credentials: 'include' }),
      fetch(`${API_URL}/api/auth/me`, { headers, credentials: 'include' }),
      fetch('https://open.er-api.com/v6/latest/USD')
    ]);

    if (txRes.status === 'fulfilled' && txRes.value.ok) {
      const txData = await txRes.value.json();
      setCache('transactions_default', { transactions: txData.transactions || [], pagination: txData.pagination });
    }
    if (recRes.status === 'fulfilled' && recRes.value.ok) {
      const recData = await recRes.value.json();
      setCache('recurringRules', recData || []);
    }
    if (meRes.status === 'fulfilled' && meRes.value.ok) {
      const userData = await meRes.value.json();
      setCache('settings', {
        email: userData.email || '',
        name: userData.name || '',
        salary: userData.salary != null ? String(userData.salary) : '',
        categories: getCache('customCategories') || []
      });
    }
    if (fxRes.status === 'fulfilled' && fxRes.value.ok) {
      const fxData = await fxRes.value.json();
      if (fxData?.rates) {
        setCache('fx_USD', fxData.rates);
      }
    }
  } catch {
    // Non-fatal background prefetch
  }
}
