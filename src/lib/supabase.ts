import { createClient } from '@supabase/supabase-js'
import { env, isConfigured } from './config'

// When env vars are missing the app renders a setup screen instead of calling this client.
export const supabase = createClient(
  isConfigured ? env.supabaseUrl : 'https://placeholder.supabase.co',
  isConfigured ? env.supabaseKey : 'placeholder',
  { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'pkce' } },
)
