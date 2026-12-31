// =====================================================================
// WMT Loyalty Club – data layer
// One API for every page. Uses Supabase when configured, otherwise a
// DEMO backend that keeps sample data in localStorage.
// =====================================================================
(function () {
  const cfg = window.WMT_CONFIG || {};
  const LIVE = !!(cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY);

  const fmt = (n, d = 0) => Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  const lpOf = (amount) => Math.floor(Number(amount) || 0);

  function tierFor(lp, tiers) {
    const sorted = [...tiers].sort((a, b) => b.min_spend - a.min_spend);
    return (sorted.find(t => Number(lp) >= Number(t.min_spend)) || sorted[sorted.length - 1]).code;
  }

  // ------------------------------------------------------------------
  // LIVE backend (Supabase)
  // ------------------------------------------------------------------
  function liveApi() {
    const sb = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY, {
      auth: { persistSession: true, autoRefreshToken: true }
    });
    const must = ({ data, error }) => { if (error) throw new Error(error.message); return data; };
    return {
      mode: 'live',
      async sendOtp(email) { must(await sb.auth.signInWithOtp({ email, options: { shouldCreateUser: true, emailRedirectTo: new URL('index.html', location.href.replace(/[^/]*$/, '')).href } })); },
      async verifyOtp(email, token) { must(await sb.auth.verifyOtp({ email, token, type: 'email' })); },
      async session() { const { data } = await sb.auth.getSession(); return data.session; },
      async signOut() { await sb.auth.signOut(); },
      async me() {
        const s = await this.session(); if (!s) return null;
        const uid = s.user.id;
        const [member, tiers, settings, subs, bonus] = await Promise.all([
          sb.from('members').select('*').eq('id', uid).single().then(must),
          sb.from('tiers').select('*').order('sort').then(must),
          sb.from('settings').select('*').eq('id', 1).single().then(must),
          sb.from('submissions').select('*').eq('member_id', uid).order('created_at', { ascending: false }).then(must),
          sb.from('bonus_claims').select('*').eq('member_id', uid).then(must)
        ]);
        return { member, tiers, settings, submissions: subs, bonus };
      },
      async submit({ mt5_id, package_name }) {
        const s = await this.session();
        must(await sb.from('submissions').insert({ member_id: s.user.id, mt5_id, package_name, lp: 0 }));
      },
      async publicConfig() {
        return { tiers: must(await sb.from('tiers').select('*').order('sort')), settings: must(await sb.from('settings').select('*').eq('id', 1).single()) };
      },
      // ---------- admin ----------
      async isAdmin() { const s = await this.session(); if (!s) return false; return !!must(await sb.rpc('is_admin')); },
      async adminEmail() { const s = await this.session(); return s ? s.user.email : ''; },
      async submissions(status) {
        let q = sb.from('submissions').select('*, members(email, tier, lp)').order('created_at', { ascending: status === 'pending' });
        if (status && status !== 'all') q = q.eq('status', status);
        return must(await q.limit(500));
      },
      async mt5Counts() {
        const rows = must(await sb.from('submissions').select('mt5_id, status').in('status', ['pending', 'approved']));
        return rows.reduce((m, r) => (m[r.mt5_id] = (m[r.mt5_id] || 0) + 1, m), {});
      },
      async approve(id, checklist, amount) { must(await sb.rpc('approve_submission', { p_id: id, p_checklist: checklist, p_amount: amount })); },
      async reject(id, reason) { must(await sb.rpc('reject_submission', { p_id: id, p_reason: reason })); },
      async refund(id, reason) { must(await sb.rpc('refund_submission', { p_id: id, p_reason: reason })); },
      async credit(o) { must(await sb.rpc('admin_credit', { p_email: o.email, p_mt5: o.mt5_id, p_package: o.package_name, p_amount: o.paid_amount, p_reason: o.reason })); },
      async members() {
        const [m, b] = await Promise.all([
          sb.from('members').select('*').order('lp', { ascending: false }).limit(1000).then(must),
          sb.from('bonus_claims').select('*').then(must)
        ]);
        return m.map(x => ({ ...x, bonus: b.filter(y => y.member_id === x.id).map(y => y.tier) }));
      },
      async recordBonus(member_id, tier, mt5, note) { must(await sb.rpc('record_bonus', { p_member: member_id, p_tier: tier, p_mt5: mt5, p_note: note })); },
      async setMemberStatus(member_id, status) { must(await sb.rpc('set_member_status', { p_member: member_id, p_status: status })); },
      async saveConfig(tiers, settings) {
        for (const t of tiers) {
          must(await sb.from('tiers').update({ min_spend: t.min_spend, discount_pct: t.discount_pct, bonus_account: t.bonus_account, discount_code: t.discount_code, updated_at: new Date().toISOString() }).eq('code', t.code));
        }
        must(await sb.from('settings').update({ ...settings, updated_at: new Date().toISOString() }).eq('id', 1));
      },
      async annualReset(start, end) { must(await sb.rpc('annual_reset', { p_start: start, p_end: end })); }
    };
  }

  // ------------------------------------------------------------------
  // DEMO backend (localStorage) – same behaviour as the SQL functions
  // ------------------------------------------------------------------
  function demoApi() {
    const KEY = 'wmt_loyalty_demo_v1';
    const now = () => new Date().toISOString();
    const daysAgo = (d, h = 10) => { const x = new Date(); x.setDate(x.getDate() - d); x.setHours(h, 15, 0, 0); return x.toISOString(); };
    function seed() {
      const y = new Date().getFullYear();
      const tiers = [
        { code: 'bronze', name: 'Bronze', sort: 1, min_spend: 0, discount_pct: 30, bonus_account: null, discount_code: 'BRONZE30' },
        { code: 'silver', name: 'Silver', sort: 2, min_spend: 3000, discount_pct: 35, bonus_account: 50000, discount_code: 'SILVER35' },
        { code: 'gold', name: 'Gold', sort: 3, min_spend: 6000, discount_pct: 38, bonus_account: 50000, discount_code: 'GOLD38' },
        { code: 'diamond', name: 'Diamond', sort: 4, min_spend: 15000, discount_pct: 40, bonus_account: 100000, discount_code: 'DIAMOND40' }
      ];
      const members = [
        { id: 'm1', email: 'somchai.k@gmail.com', status: 'active', created_at: daysAgo(200) },
        { id: 'm2', email: 'nattaya.p@gmail.com', status: 'active', created_at: daysAgo(150) },
        { id: 'm3', email: 'krit.t@outlook.com', status: 'active', created_at: daysAgo(90) },
        { id: 'm4', email: 'ploy.s@gmail.com', status: 'active', created_at: daysAgo(40) },
        { id: 'm5', email: 'vip.diamond@gmail.com', status: 'active', created_at: daysAgo(300) },
        { id: 'a1', email: 'admin@wemastertrade.com', status: 'active', created_at: daysAgo(300) }
      ];
      let id = 100;
      const S = (member_id, mt5_id, package_name, paid_amount, status, d, extra = {}) => ({ id: ++id, member_id, mt5_id, package_name, paid_amount, lp: lpOf(paid_amount), status, source: 'customer', reason: null, created_at: daysAgo(d, 9 + (id % 10)), reviewed_at: status === 'pending' ? null : daysAgo(Math.max(d - 1, 0)), ...extra });
      const submissions = [
        S('m1', '8841029', '$200K Pro', 2500, 'approved', 60), S('m1', '8878399', '$100K Challenge', 1350, 'approved', 16),
        S('m1', '9001588', 'Manual credit', 2000, 'approved', 12, { source: 'admin', reason: 'ลูกค้าส่งผ่าน LINE' }),
        S('m1', '8810551', '$50K Challenge', 420, 'refunded', 100, { reason: 'refund' }),
        S('m1', '8878000', '$25K Challenge', 650, 'approved', 8),
        S('m5', '9001122', '$200K Pro', 12500, 'approved', 30), S('m5', '9001123', '$100K Pro', 3740, 'approved', 20),
        S('m2', '9001300', '$100K Challenge', 3410, 'approved', 25),
        S('m3', '8878399', '$100K Instant', null, 'pending', 0),
        S('m2', '9001356', '$100K Challenge', 1180, 'pending', 0),
        S('m4', '9001410', '$25K Challenge', 186.27, 'pending', 1),
        S('m1', '9001122', '$50K Instant', null, 'pending', 0),
        S('m4', '9001240', '$25K Challenge', 210, 'rejected', 3, { reason: 'ยอดไม่ตรงกับระบบ' })
      ];
      const db = { tiers, members, submissions, bonus: [{ member_id: 'm1', tier: 'silver', mt5_id: '8841031', claimed_at: daysAgo(55) }, { member_id: 'm1', tier: 'gold', mt5_id: '9001588', claimed_at: daysAgo(10) }, { member_id: 'm5', tier: 'silver', claimed_at: daysAgo(29) }, { member_id: 'm5', tier: 'gold', claimed_at: daysAgo(29) }, { member_id: 'm2', tier: 'silver', claimed_at: daysAgo(24) }],
        settings: { cycle_start: `${y}-01-01`, cycle_end: `${y}-12-31`, sla_hours: 24, auto_downgrade_on_refund: false },
        admins: ['a1'], session: null, pendingOtp: null, seq: id };
      db.members.forEach(m => { m.tier = 'bronze'; m.lp = 0; });
      db.members.forEach(m => recalc(db, m.id, true));
      return db;
    }
    function load() { try { const v = JSON.parse(localStorage.getItem(KEY)); if (v && v.tiers) return v; } catch (e) {} const d = seed(); save(d); return d; }
    function save(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} }
    function recalc(db, mid, force) {
      const m = db.members.find(x => x.id === mid); if (!m) return;
      const s = db.settings;
      const lp = db.submissions.filter(x => x.member_id === mid && x.status === 'approved' && x.created_at.slice(0, 10) >= s.cycle_start && x.created_at.slice(0, 10) <= s.cycle_end).reduce((a, x) => a + Number(x.lp), 0);
      let t = tierFor(lp, db.tiers);
      const sort = c => db.tiers.find(x => x.code === c).sort;
      if (!force && sort(t) < sort(m.tier) && !s.auto_downgrade_on_refund) t = m.tier;
      m.lp = lp; m.tier = t;
    }
    const wait = (v) => new Promise(r => setTimeout(() => r(v), 250));
    const meId = (db) => db.session && db.session.member_id;
    function guardAdmin(db) { if (!db.session || !db.admins.includes(db.session.member_id)) throw new Error('not allowed'); }
    return {
      mode: 'demo',
      async sendOtp(email) { const db = load(); db.pendingOtp = { email: email.trim().toLowerCase(), code: '123456' }; save(db); return wait(); },
      async verifyOtp(email, token) {
        const db = load(); email = email.trim().toLowerCase();
        if (!db.pendingOtp || db.pendingOtp.email !== email || token !== db.pendingOtp.code) throw new Error('รหัสไม่ถูกต้อง (โหมดเดโม: ใช้ 123456)');
        let m = db.members.find(x => x.email === email);
        if (!m) { m = { id: 'u' + Date.now(), email, lp: 0, tier: 'bronze', status: 'active', created_at: now() }; db.members.push(m); }
        db.session = { member_id: m.id, email }; db.pendingOtp = null; save(db); return wait();
      },
      async session() { const db = load(); return db.session ? { user: { id: db.session.member_id, email: db.session.email } } : null; },
      async signOut() { const db = load(); db.session = null; save(db); },
      async me() {
        const db = load(); const id = meId(db); if (!id) return null;
        return wait({ member: db.members.find(x => x.id === id), tiers: db.tiers, settings: db.settings,
          submissions: db.submissions.filter(x => x.member_id === id).sort((a, b) => b.created_at.localeCompare(a.created_at)),
          bonus: db.bonus.filter(x => x.member_id === id) });
      },
      async submit({ mt5_id, package_name }) {
        const db = load(); const id = meId(db); if (!id) throw new Error('กรุณาเข้าสู่ระบบ');
        if (!/^[0-9]{4,12}$/.test(mt5_id)) throw new Error('MT5 ID ต้องเป็นตัวเลข 4–12 หลัก');
        if (db.submissions.filter(x => x.member_id === id && x.status === 'pending').length >= 10) throw new Error('มีคำขอรออนุมัติมากเกินไป');
        db.submissions.push({ id: ++db.seq, member_id: id, mt5_id, package_name, paid_amount: null, lp: 0, status: 'pending', source: 'customer', reason: null, created_at: now(), reviewed_at: null });
        save(db); return wait();
      },
      async publicConfig() { const db = load(); return { tiers: db.tiers, settings: db.settings }; },
      async isAdmin() { const db = load(); return !!db.session && db.admins.includes(db.session.member_id); },
      async adminEmail() { const db = load(); return db.session ? db.session.email : ''; },
      async submissions(status) {
        const db = load(); guardAdmin(db);
        let r = db.submissions.map(x => ({ ...x, members: (({ email, tier, lp }) => ({ email, tier, lp }))(db.members.find(m => m.id === x.member_id) || {}) }));
        if (status && status !== 'all') r = r.filter(x => x.status === status);
        r.sort((a, b) => status === 'pending' ? a.created_at.localeCompare(b.created_at) : b.created_at.localeCompare(a.created_at));
        return wait(r);
      },
      async mt5Counts() { const db = load(); return db.submissions.filter(x => ['pending', 'approved'].includes(x.status)).reduce((m, r) => (m[r.mt5_id] = (m[r.mt5_id] || 0) + 1, m), {}); },
      async approve(id, checklist, amount) { const db = load(); guardAdmin(db); const s = db.submissions.find(x => x.id === id && x.status === 'pending'); if (!s) throw new Error('submission not pending'); const amt = Number(amount ?? s.paid_amount); if (!(amt > 0 && amt < 1e6)) throw new Error('amount required'); Object.assign(s, { status: 'approved', paid_amount: amt, lp: lpOf(amt), checklist, reviewed_at: now() }); recalc(db, s.member_id); save(db); return wait(); },
      async reject(id, reason) { const db = load(); guardAdmin(db); const s = db.submissions.find(x => x.id === id && x.status === 'pending'); if (!s) throw new Error('submission not pending'); Object.assign(s, { status: 'rejected', reason, reviewed_at: now() }); save(db); return wait(); },
      async refund(id, reason) { const db = load(); guardAdmin(db); const s = db.submissions.find(x => x.id === id && x.status === 'approved'); if (!s) throw new Error('submission not approved'); Object.assign(s, { status: 'refunded', reason, reviewed_at: now() }); recalc(db, s.member_id); save(db); return wait(); },
      async credit(o) {
        const db = load(); guardAdmin(db);
        if (!String(o.reason || '').trim()) throw new Error('กรุณาระบุเหตุผล');
        const m = db.members.find(x => x.email === String(o.email).trim().toLowerCase()); if (!m) throw new Error('ไม่พบสมาชิก – ลูกค้าต้องเข้าสู่ระบบอย่างน้อย 1 ครั้ง');
        db.submissions.push({ id: ++db.seq, member_id: m.id, mt5_id: o.mt5_id, package_name: o.package_name, paid_amount: Number(o.paid_amount), lp: lpOf(o.paid_amount), status: 'approved', source: 'admin', reason: o.reason, created_at: now(), reviewed_at: now() });
        recalc(db, m.id); save(db); return wait();
      },
      async members() { const db = load(); guardAdmin(db); return wait(db.members.filter(m => !db.admins.includes(m.id)).map(m => ({ ...m, bonus: db.bonus.filter(b => b.member_id === m.id).map(b => b.tier) })).sort((a, b) => b.lp - a.lp)); },
      async recordBonus(member_id, tier, mt5_id, note) { const db = load(); guardAdmin(db); if (db.bonus.find(b => b.member_id === member_id && b.tier === tier)) throw new Error('บันทึกโบนัสระดับนี้ไปแล้ว'); db.bonus.push({ member_id, tier, mt5_id, note, claimed_at: now() }); save(db); return wait(); },
      async setMemberStatus(member_id, status) { const db = load(); guardAdmin(db); db.members.find(m => m.id === member_id).status = status; save(db); return wait(); },
      async saveConfig(tiers, settings) { const db = load(); guardAdmin(db); tiers.forEach(t => Object.assign(db.tiers.find(x => x.code === t.code), t)); Object.assign(db.settings, settings); db.members.forEach(m => recalc(db, m.id)); save(db); return wait(); },
      async annualReset(start, end) { const db = load(); guardAdmin(db); db.settings.cycle_start = start; db.settings.cycle_end = end; db.members.forEach(m => { m.lp = 0; m.tier = 'bronze'; }); db.bonus = []; save(db); return wait(); },
      resetDemo() { localStorage.removeItem(KEY); }
    };
  }

  window.WMT = { api: LIVE ? liveApi() : demoApi(), fmt, lpOf, tierFor };
})();
