import { useCallback, useEffect, useRef, useState } from 'react';
import { forgetActiveSessionOf } from '../../../lib/storage/activeSessionStore';
import { taskRepository, type TaskBreakdown } from '../../../repositories/taskRepository';
import { historyStatusFor, type HistoryStatus } from './useTaskBreakdowns';

const PAGE_SIZE = 20;

// A breakdown created while paging shifts every offset by one, which would repeat a row at the
// page boundary. Dropping ids already shown keeps the list clean without cursor pagination.
function appendUnique(current: TaskBreakdown[], page: TaskBreakdown[]): TaskBreakdown[] {
  const seen = new Set(current.map((item) => item.id));
  return [...current, ...page.filter((item) => !seen.has(item.id))];
}

/** The full history, loaded a page at a time as the list scrolls. */
export function useTaskHistory() {
  const [items, setItems] = useState<TaskBreakdown[]>([]);
  const [status, setStatus] = useState<HistoryStatus>('loading');
  const [hasMore, setHasMore] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [loadMoreFailed, setLoadMoreFailed] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  // Guards against onEndReached firing again before the previous page has arrived.
  const pagingRef = useRef(false);
  // Read by `reload`, which must not change with the list: the screen reloads whenever it does.
  const shownRef = useRef(0);
  useEffect(() => {
    shownRef.current = items.length;
  }, [items.length]);

  const fetchPage = useCallback(async (offset: number, size = PAGE_SIZE) => {
    const rows = await taskRepository.listPage({ offset, limit: size + 1 });
    return { rows: rows.slice(0, size), more: rows.length > size };
  }, []);

  const reload = useCallback(async () => {
    try {
      // As many as are on screen, so coming back from a task further down does not lose the place.
      const { rows, more } = await fetchPage(0, Math.max(PAGE_SIZE, shownRef.current));
      setItems(rows);
      setHasMore(more);
      setLoadMoreFailed(false);
      setStatus('ready');
    } catch (error) {
      setStatus(historyStatusFor(error));
    }
  }, [fetchPage]);

  const refresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      await reload();
    } finally {
      setIsRefreshing(false);
    }
  }, [reload]);

  const loadMore = useCallback(async () => {
    // A failed reload is no reason to stop: the rows it left on screen can still be paged on from.
    if (pagingRef.current || !hasMore) return;
    pagingRef.current = true;
    setIsLoadingMore(true);
    try {
      const { rows, more } = await fetchPage(items.length);
      setItems((current) => appendUnique(current, rows));
      setHasMore(more);
      setLoadMoreFailed(false);
    } catch {
      // The rows already shown stay; the footer offers a retry.
      setLoadMoreFailed(true);
    } finally {
      pagingRef.current = false;
      setIsLoadingMore(false);
    }
  }, [fetchPage, hasMore, items.length]);

  const remove = useCallback(
    async (id: string) => {
      const previous = items;
      setItems(previous.filter((item) => item.id !== id));
      try {
        await taskRepository.remove(id);
      } catch (error) {
        setItems(previous);
        throw error;
      }
      await forgetActiveSessionOf(id).catch(() => {});
    },
    [items]
  );

  return {
    items,
    status,
    hasMore,
    isLoadingMore,
    loadMoreFailed,
    isRefreshing,
    reload,
    refresh,
    loadMore,
    remove,
  };
}
