// One value in localStorage that React can follow with useSyncExternalStore
// Used for the cart and for the checkout, which both have to survive a reload
// and stay in step between tabs

export interface StoredValue<T> {
  get: () => T;
  update: (change: (value: T) => T) => void;
  subscribe: (listener: () => void) => () => void;
}

// parse gets whatever was saved, or null, and must return something safe
export function storedValue<T>(key: string, parse: (saved: unknown) => T): StoredValue<T> {
  const listeners = new Set<() => void>();
  // The saved text that "value" belongs to. Undefined before the first read
  let text: string | null | undefined;
  let value: T;

  // Looks at the storage every time, so a change from another tab is never
  // overwritten, even when its event has not arrived yet. The same text gives
  // the same object, because a new one each time would make React render for ever
  function get(): T {
    const saved = readText(key);

    if (saved !== text) {
      text = saved;
      value = parse(parseJson(saved));
    }

    return value;
  }

  function update(change: (value: T) => T): void {
    const next = change(get());
    if (next === value) return;

    value = next;

    try {
      const json = JSON.stringify(next);
      localStorage.setItem(key, json);
      text = json;
    } catch {
      // Storage can be full or blocked. The value then lasts until the page closes
    }

    listeners.forEach((notify) => notify());
  }

  // Fires only in the other tabs. The key is null when all storage was cleared
  function onStorage(event: StorageEvent): void {
    if (event.key === key || event.key === null) listeners.forEach((notify) => notify());
  }

  function subscribe(listener: () => void): () => void {
    if (listeners.size === 0) window.addEventListener('storage', onStorage);
    listeners.add(listener);

    return () => {
      listeners.delete(listener);
      if (listeners.size === 0) window.removeEventListener('storage', onStorage);
    };
  }

  return { get, update, subscribe };
}

function readText(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function parseJson(text: string | null): unknown {
  try {
    return JSON.parse(text ?? 'null');
  } catch {
    return null;
  }
}
