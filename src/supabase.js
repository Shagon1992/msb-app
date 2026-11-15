import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;
export const WORKER_URL = import.meta.env.VITE_WORKER_URL;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  console.error('Supabase URL/KEY belum di-set di .env');
}

export const client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);