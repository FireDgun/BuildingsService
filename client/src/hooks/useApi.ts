import { useState, useCallback } from 'react';
import type { AxiosResponse } from 'axios';

interface UseApiState<T> {
  data: T | null;
  isLoading: boolean;
  error: string | null;
}

export function useApi<T = unknown>() {
  const [state, setState] = useState<UseApiState<T>>({
    data: null,
    isLoading: false,
    error: null,
  });

  const execute = useCallback(async (apiCall: () => Promise<AxiosResponse<{ data: T }>>) => {
    setState((prev) => ({ ...prev, isLoading: true, error: null }));
    try {
      const response = await apiCall();
      const data = response.data.data ?? (response.data as unknown as T);
      setState({ data, isLoading: false, error: null });
      return data;
    } catch (err: any) {
      const message = err.response?.data?.message || err.message || 'An error occurred';
      setState((prev) => ({ ...prev, isLoading: false, error: message }));
      throw err;
    }
  }, []);

  const reset = useCallback(() => {
    setState({ data: null, isLoading: false, error: null });
  }, []);

  return { ...state, execute, reset };
}
