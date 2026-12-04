import { AsyncResource } from "node:async_hooks";

// Created outside any request, so a background refresh does not hold the current response open.
const detached = new AsyncResource("stale-cache-refresh");

/**
 * Keeps the last good result of a slow load. A fresh copy is returned straight away; an older one is
 * still returned straight away while a refresh runs in the background, so staff pages never wait on
 * the remote record store once it has answered once. Only the first load, or a load after `clear`,
 * waits for the network.
 */
export function staleCache<T>(load: () => Promise<T>, options: { freshMs: number; keepMs: number }) {
  let value: { data: T; at: number } | null = null;
  let pending: Promise<T> | null = null;
  let generation = 0;

  function refresh() {
    if (pending) return pending;
    const started = generation;
    pending = load()
      .then((data) => {
        // A clear() during the load means this answer may predate a write, so it is not kept.
        if (started === generation) value = { data, at: Date.now() };
        return data;
      })
      .finally(() => {
        pending = null;
      });
    return pending;
  }

  return {
    get(): Promise<T> {
      const age = value ? Date.now() - value.at : Number.POSITIVE_INFINITY;
      if (value && age < options.freshMs) return Promise.resolve(value.data);
      if (value && age < options.keepMs) {
        detached.runInAsyncScope(() =>
          refresh().catch(() => {
            // Keep serving the older copy; the next request tries again.
          }),
        );
        return Promise.resolve(value.data);
      }
      return refresh();
    },
    /** Forget the kept copy after a write, so the next read waits for the new state. */
    clear() {
      generation += 1;
      value = null;
      pending = null;
    },
  };
}
