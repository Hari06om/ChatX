import { useCallback, useEffect, useState } from 'react';
import { userApi } from '../services/api';
import useDebounce from './useDebounce';

/** Paginated, debounced user search against the ChatX API. */
export default function useUserSearch(query, enabled = true, limit = 20) {
  const debounced = useDebounce(query.trim(), 300);
  const [users, setUsers] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    userApi
      .search(debounced, 1, limit)
      .then((d) => {
        if (cancelled) return;
        setUsers(d.users);
        setPage(1);
        setHasMore(d.hasMore);
      })
      .catch((e) => !cancelled && setError(e.message))
      .finally(() => !cancelled && setLoading(false));
    return () => { cancelled = true; };
  }, [debounced, enabled, limit]);

  const loadMore = useCallback(async () => {
    if (!hasMore || loading) return;
    setLoading(true);
    try {
      const d = await userApi.search(debounced, page + 1, limit);
      setUsers((u) => [...u, ...d.users.filter((x) => !u.some((y) => y._id === x._id))]);
      setPage(page + 1);
      setHasMore(d.hasMore);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [debounced, page, hasMore, loading, limit]);

  return { users, loading, error, hasMore, loadMore };
}
