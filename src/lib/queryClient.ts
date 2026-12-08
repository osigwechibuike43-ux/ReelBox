import { QueryClient } from '@tanstack/react-query'
import { HttpError } from '@/services/http'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60_000,
      gcTime: 30 * 60_000,
      refetchOnWindowFocus: false,
      retry: (count, err) => !(err instanceof HttpError && err.status >= 400 && err.status < 500 && err.status !== 429) && count < 2,
    },
  },
})
