const store = new Map();

export function getCache(key) {
  const entry = store.get(key);
  if (!entry) return null;
  if (entry.exp <= Date.now()) { store.delete(key); return null; }
  return entry.value;
}

export function setCache(key, value, ttlSeconds = 30) {
  store.set(key, { value, exp: Date.now() + ttlSeconds * 1000 });
}

export function clearCacheByPrefix(prefix = '') {
  for (const key of store.keys()) {
    if (key.startsWith(prefix)) store.delete(key);
  }
}