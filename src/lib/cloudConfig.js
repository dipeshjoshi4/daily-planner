// The online copy (Supabase). Both values are public by design: they are inside
// every page load. What keeps planners private are the rules in supabase/schema.sql.
// Never put a secret or service_role key here.
//
// Leave the address empty to build a planner that works in one browser only.

export const CLOUD_URL = import.meta.env.VITE_CLOUD_URL ?? 'https://agsiildujsrvegcrwwni.supabase.co'
export const CLOUD_KEY = import.meta.env.VITE_CLOUD_KEY ?? 'sb_publishable_iKR9EZ_9soJk1a0Fnipp4g_jSkAO0I_'
export const cloudReady = Boolean(CLOUD_URL && CLOUD_KEY)
