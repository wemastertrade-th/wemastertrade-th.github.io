// =====================================================================
// WMT Loyalty Club – configuration
// Leave SUPABASE_URL empty to run in DEMO mode (sample data stored in the
// browser only). Fill both values from Supabase → Project Settings → API
// to go live. The anon key is safe to publish: access is enforced by the
// Row Level Security rules in supabase/schema.sql.
// =====================================================================
window.WMT_CONFIG = {
  SUPABASE_URL: 'https://lmcrvavktmivjxuxbtgw.supabase.co',
  SUPABASE_ANON_KEY: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxtY3J2YXZrdG1pdmp4dXhidGd3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTcyNDgxNDcsImV4cCI6MjExMjgyNDE0N30.pwmyUq0Xu1aQn_OLLSUJm2PusA4RrbpkMa7fK3cd-lk',
  // Where the "Buy package" buttons go
  BUY_URL: 'https://my.wemastertrade.com/login',
  // LINE Official Account for support
  LINE_URL: 'https://line.me/R/ti/p/@wemastertrade?from=page&searchId=wemastertrade',
  // Shown on the submit screen
  SLA_TEXT: 'ภายใน 24 ชั่วโมง'
};
