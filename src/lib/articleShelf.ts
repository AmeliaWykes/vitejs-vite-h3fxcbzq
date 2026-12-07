/** Articles you've read and saved on the Community page. Kept per person (synced to your own account only). */
const READ_KEY = "ivf-read-articles";
const SAVED_KEY = "ivf-saved-articles";
export const SHELF_CHANGED = "ivf-article-shelf-updated";

function read(key: string): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

function write(key: string, ids: string[]) {
  try {
    localStorage.setItem(key, JSON.stringify(ids));
  } catch {
    /* storage full or blocked: nothing else to do */
  }
  window.dispatchEvent(new Event(SHELF_CHANGED));
}

export const readArticles = () => read(READ_KEY);
export const savedArticles = () => read(SAVED_KEY);

export function markRead(id: string) {
  const ids = read(READ_KEY);
  if (!ids.includes(id)) write(READ_KEY, [...ids, id]);
}

/** Saves or unsaves an article. Newest saves come first. Returns whether it's now saved. */
export function toggleSaved(id: string): boolean {
  const ids = read(SAVED_KEY);
  const on = !ids.includes(id);
  write(SAVED_KEY, on ? [id, ...ids] : ids.filter((x) => x !== id));
  return on;
}
