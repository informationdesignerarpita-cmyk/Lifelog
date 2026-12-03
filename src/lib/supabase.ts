import { createClient } from '@supabase/supabase-js'

// Arpita's project. The publishable key is meant to be public: row-level security
// in supabase/schema.sql is what keeps the data private. Env vars override these.
const DEFAULT_URL = 'https://bfyeanpodrrwescyqlto.supabase.co'
const DEFAULT_KEY = 'sb_publishable_TV4y_n7siOjvYxNeSwWSfQ_91_bHvbx'

const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined) || DEFAULT_URL
const key = (import.meta.env.VITE_SUPABASE_KEY as string | undefined) || DEFAULT_KEY

export const supabase = createClient(url, key, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
})
