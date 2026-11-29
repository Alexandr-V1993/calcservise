function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}
function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    window.dispatchEvent(new Event('calc-storage'));
  } catch {
    /* ignore */
  }
}

export const getFavorites = (): string[] => read<string[]>('calc:fav', []);
export function toggleFavorite(slug: string): boolean {
  const list = getFavorites();
  const i = list.indexOf(slug);
  if (i >= 0) list.splice(i, 1);
  else list.unshift(slug);
  write('calc:fav', list);
  return i < 0;
}

export const getRecent = (): string[] => read<string[]>('calc:recent', []);
export function pushRecent(slug: string) {
  const list = getRecent().filter((s) => s !== slug);
  list.unshift(slug);
  write('calc:recent', list.slice(0, 8));
}

export function removeRecent(slug: string) {
  write('calc:recent', getRecent().filter((s) => s !== slug));
}
export function clearRecent() {
  write('calc:recent', []);
}
