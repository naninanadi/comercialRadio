import { createClient } from '@supabase/supabase-js'

// Os valores vêm do arquivo .env.local (veja .env.example).
export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY,
)
