// Simple in-memory Stale-While-Revalidate cache for instant tab switching
const store = new Map();

export function getCache(key) {
  return store.get(key);
}

export function setCache(key, value) {
  store.set(key, value);
}

export function clearCache() {
  store.clear();
}
