import { useEffect, useState } from 'react';
import { userApi } from '../services/api';
import useDebounce from './useDebounce';

export default function useUserSearch(query, enabled = true) {
  const debounced = useDebounce(query.trim(), 300);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    userApi
      .search(debounced)
      .then((d) => !cancelled && setUsers(d.users))
      .catch((e) => !cancelled && setError(e.message))
      .finally(() => !cancelled && setLoading(false));
    return () => { cancelled = true; };
  }, [debounced, enabled]);

  return { users, loading, error };
}
