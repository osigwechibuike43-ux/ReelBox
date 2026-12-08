import { env } from '@/lib/config'

export class HttpError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.name = 'HttpError'
    this.status = status
  }
}

/** GET a Supabase Edge Function with query params. */
export async function callFunction<T>(name: string, params: Record<string, string | number | undefined>, signal?: AbortSignal): Promise<T> {
  const url = new URL(`${env.supabaseUrl}/functions/v1/${name}`)
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== '') url.searchParams.set(k, String(v))
  let res: Response
  try {
    res = await fetch(url, { headers: { apikey: env.supabaseKey }, signal })
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') throw err
    throw new HttpError(0, 'Network error. Check your connection and try again.')
  }
  if (!res.ok) {
    let message = `Request failed (${res.status})`
    try {
      const body = (await res.json()) as { error?: string }
      if (body.error) message = body.error
    } catch {
      /* non-JSON error body */
    }
    if (res.status === 429) message = 'You are going a bit fast. Please wait a moment.'
    throw new HttpError(res.status, message)
  }
  return (await res.json()) as T
}
