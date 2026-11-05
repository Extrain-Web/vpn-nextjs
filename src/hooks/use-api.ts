"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { api, errorMessage } from "@/lib/api-client";

/**
 * Loads JSON from one of the app's API routes and keeps it in state.
 * `reload()` re-fetches; `setData` lets pages apply optimistic updates.
 */
export function useApi<T>(url: string | null) {
  const [data, setData] = useState<T | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(!!url);
  const latest = useRef(0);

  // Only touches state after the request settles (never synchronously inside an effect).
  const fetchInto = useCallback(
    async (ticket: number) => {
      if (!url) return;
      try {
        const json = await api<T>(url);
        if (ticket === latest.current) {
          setData(json);
          setError(null);
        }
      } catch (err) {
        if (ticket === latest.current) setError(errorMessage(err));
      } finally {
        if (ticket === latest.current) setLoading(false);
      }
    },
    [url]
  );

  useEffect(() => {
    fetchInto(++latest.current);
  }, [fetchInto]);

  const reload = useCallback(async () => {
    setLoading(true);
    await fetchInto(++latest.current);
  }, [fetchInto]);

  return { data, setData, error, loading, reload };
}
