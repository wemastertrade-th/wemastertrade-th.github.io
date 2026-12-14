// =====================================================================
// WMT Loyalty Club – configuration
// Leave SUPABASE_URL empty to run in DEMO mode (sample data stored in the
// browser only). Fill both values from Supabase → Project Settings → API
// to go live. The anon key is safe to publish: access is enforced by the
// Row Level Security rules in supabase/schema.sql.
// =====================================================================
window.WMT_CONFIG = {
  SUPABASE_URL: '',
  SUPABASE_ANON_KEY: '',
  // Where the "Buy package" buttons go
  BUY_URL: 'https://my.wemastertrade.com/login',
  // LINE Official Account for support
  LINE_URL: 'https://line.me/R/ti/p/@wemastertrade?from=page&searchId=wemastertrade',
  // Shown on the submit screen
  SLA_TEXT: 'ภายใน 24 ชั่วโมง'
};
