import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = "https://sxcjkifvocwuiipwgbdj.supabase.co"
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InN4Y2praWZ2b2N3dWlpcHdnYmRqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzMyMDUyODYsImV4cCI6MjA4ODc4MTI4Nn0.1sNfxQLDtFTWEc29T38j4n3eoEYjXiRAOTCNYSxD4oM"

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)