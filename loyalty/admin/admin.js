// WMT Loyalty Club – CMS Admin (option A: manual approval with checklist)
(async () => {
  const { $, $$, esc, dt, STATUS, toast } = UI, api = WMT.api;
  UI.demoBar();
  const gate = $('#gate');
  if (!(await api.session())) { location.replace('../member/login.html'); return; }
  if (!(await api.isAdmin())) {
    gate.innerHTML = `<div><h1 style="font-size:28px">บัญชีนี้ไม่มีสิทธิ์เข้า CMS</h1><p style="color:var(--muted)">ติดต่อผู้ดูแลระบบเพื่อเพิ่มสิทธิ์แอดมิน</p><button class="btn btn-ink" id="out">ออกจากระบบ</button></div>`;
    $('#out').onclick = async () => { await api.signOut(); location.replace('../member/login.html'); };
    return;
  }
  gate.classList.add('hidden'); $('#app').classList.remove('hidden');
  $('#adminEmail').textContent = await api.adminEmail();
  $('#logout').onclick = async () => { await api.signOut(); location.replace('../member/login.html'); };

  const CHECKS = ['MT5 ID มีอยู่จริงและเป็นของอีเมลนี้', 'คำสั่งซื้อชำระเงินสำเร็จ ไม่มีคืนเงิน/Chargeback', 'กรอกยอดชำระตรงกับยอดหลังหักส่วนลดในระบบ', 'ไม่ใช่แพ็กเกจฟรีหรือบัญชีโบนัส', 'ยังไม่เคยส่งคะแนนจากคำสั่งซื้อนี้', 'วันที่ชำระอยู่ในรอบการสะสมปัจจุบัน'];
  const REASONS = ['ยอดไม่ตรงกับระบบ', 'MT5 ID ไม่ใช่ของสมาชิก', 'ส่งซ้ำ', 'คำสั่งซื้อถูกคืนเงิน', 'แพ็กเกจฟรี/บัญชีโบนัส', 'อยู่นอกรอบการสะสม'];
  const main = $('#main');
  const ttl = (th, en, right = '') => `<div class="ttl"><div><div class="en">${en}</div><h1>${th}</h1></div>${right}</div>`;
  const hrs = iso => (Date.now() - new Date(iso)) / 36e5;
  const ago = iso => { const h = hrs(iso); return h < 1 ? Math.max(1, Math.round(h * 60)) + ' นาที' : h < 48 ? Math.round(h) + ' ชม.' : Math.round(h / 24) + ' วัน'; };
  let cfg = await api.publicConfig();
  const tierChip = (code) => { const t = cfg.tiers.find(x => x.code === code); return `<span class="chip ${code}">${t ? t.name : code}</span>`; };
  async function refreshCount() { try { const p = await api.submissions('pending'); $('#pendCnt').textContent = p.length; return p; } catch (e) { return []; } }

  // ---------------- Pending ----------------
  let selId = null;
  async function pending() {
    const [rows, counts] = await Promise.all([refreshCount(), api.mt5Counts()]);
    const today = new Date().toDateString();
    const all = await api.submissions('all');
    const done = all.filter(x => x.reviewed_at && new Date(x.reviewed_at).toDateString() === today);
    const apr = done.filter(x => x.status === 'approved'), rej = done.filter(x => x.status === 'rejected');
    const sla = cfg.settings.sla_hours || 24, late = rows.filter(r => hrs(r.created_at) > sla).length;
    if (!rows.find(r => r.id === selId)) selId = rows[0] ? rows[0].id : null;
    main.innerHTML = ttl('รายการรออนุมัติ', 'Pending Approvals', `<input class="input" id="q" placeholder="ค้นหาอีเมลหรือ MT5 ID" style="max-width:280px;padding:11px 14px;font-size:14px" aria-label="ค้นหา">`) +
      `<div class="kpis"><div class="kpi"><div class="l">รออนุมัติ</div><div class="v">${rows.length}</div><div class="s" style="${late ? 'color:var(--bad);font-weight:700' : ''}">เกิน ${sla} ชม.: ${late}</div></div><div class="kpi"><div class="l">อนุมัติวันนี้</div><div class="v">${apr.length}</div><div class="s">+${WMT.fmt(apr.reduce((a, x) => a + Number(x.lp), 0))} LP</div></div><div class="kpi"><div class="l">ปฏิเสธวันนี้</div><div class="v">${rej.length}</div><div class="s">&nbsp;</div></div><div class="kpi"><div class="l">SLA</div><div class="v">${sla} ชม.</div><div class="s">ตั้งค่าได้ในหน้าตั้งค่า</div></div></div>` +
      `<div style="display:flex;flex-wrap:wrap;gap:16px;align-items:flex-start"><div class="panel scroll-x" style="flex:999 1 560px;min-width:0"><table class="t" style="min-width:640px"><thead><tr><th scope="col">วันที่ส่ง</th><th scope="col">สมาชิก</th><th scope="col">MT5 ID</th><th scope="col">แพ็กเกจ</th><th scope="col" class="r">ยอดชำระ</th><th scope="col" class="r">LP</th><th scope="col" class="r">รอมาแล้ว</th></tr></thead><tbody id="pBody"></tbody></table></div><div class="detail" id="detail"></div></div>`;
    const body = $('#pBody');
    const draw = (q = '') => {
      const f = rows.filter(r => !q || r.members.email.includes(q) || r.mt5_id.includes(q));
      body.innerHTML = f.length ? f.map(r => `<tr class="click ${r.id === selId ? 'sel' : ''}" data-id="${r.id}"><td>${dt(r.created_at, true)}</td><td><div style="font-weight:600">${esc(r.members.email)}</div>${counts[r.mt5_id] > 1 ? '<span class="chip rejected" style="margin-top:4px">MT5 นี้มีหลายรายการ</span>' : ''}</td><td class="mono">#${esc(r.mt5_id)}</td><td>${esc(r.package_name || '—')}</td><td class="r">${r.paid_amount == null ? '<span class="chip gray">รอแอดมินกรอก</span>' : '$' + WMT.fmt(r.paid_amount, 2) + '<div style="font-size:11px;color:var(--muted)">ลูกค้ากรอก</div>'}</td><td class="r" style="font-weight:700">${r.paid_amount == null ? '—' : '+' + WMT.fmt(r.lp)}</td><td class="r" style="font-weight:600;color:${hrs(r.created_at) > sla ? 'var(--bad)' : 'var(--text2)'}">${ago(r.created_at)}</td></tr>`).join('') : `<tr><td colspan="7" class="empty">ไม่มีรายการรออนุมัติ 🎉</td></tr>`.replace(' 🎉', '');
      $$('tr[data-id]', body).forEach(tr => tr.onclick = () => { selId = +tr.dataset.id; draw($('#q').value.trim().toLowerCase()); detail(); });
    };
    const detail = () => {
      const r = rows.find(x => x.id === selId), el = $('#detail');
      if (!r) { el.innerHTML = '<div class="empty">เลือกรายการทางซ้ายเพื่อตรวจสอบ</div>'; return; }
      el.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center"><span style="font-size:18px;font-weight:700">ตรวจสอบคำขอ #${r.id}</span><span class="chip pending">รออนุมัติ</span></div>
        <div class="kv"><div><div class="k">สมาชิก</div><div style="font-weight:600;word-break:break-all">${esc(r.members.email)}</div></div><div><div class="k">ระดับปัจจุบัน</div>${tierChip(r.members.tier)} <span style="font-size:13px">${WMT.fmt(r.members.lp)} LP</span></div>
        <div><div class="k">MT5 ID</div><div class="mono" style="font-weight:700">#${esc(r.mt5_id)}</div></div><div><div class="k">แพ็กเกจ</div><div style="font-weight:600">${esc(r.package_name || '—')}</div></div>
</div>
        <div style="background:#FFF8E1;border:1px solid #F1D98A;border-radius:14px;padding:14px;margin-bottom:12px">
          <label style="display:flex;flex-direction:column;gap:6px;font-size:13px;font-weight:700">ยอดชำระจริงหลังหักส่วนลด (USD)<span style="font-weight:500;color:var(--muted)">ดูจากคำสั่งซื้อในระบบ แล้วกรอกยอดที่ลูกค้าจ่ายจริง</span>
            <input class="sel" id="amt" inputmode="decimal" autocomplete="off" placeholder="เช่น 186.27" value="${r.paid_amount == null ? '' : Number(r.paid_amount)}" style="font-size:18px;font-weight:700"></label>
          ${r.paid_amount == null ? '' : `<div style="font-size:12px;color:#8A6400;margin-top:6px">ลูกค้าเคยกรอกไว้ $${WMT.fmt(r.paid_amount, 2)} (คำขอแบบเดิม) – ตรวจสอบให้ตรงกับคำสั่งซื้อ</div>`}
          <div style="display:flex;justify-content:space-between;margin-top:10px;font-size:14px"><span style="color:var(--muted)">หลังอนุมัติ</span><span style="font-weight:700" id="amtLp">—</span></div>
        </div>
        ${counts[r.mt5_id] > 1 ? '<div style="background:var(--bad-bg);color:var(--bad);border-radius:12px;padding:10px 12px;font-size:13px;font-weight:600;margin-bottom:8px">MT5 นี้มีรายการอื่นที่รอ/อนุมัติแล้ว – ตรวจสอบว่าไม่ใช่คำสั่งซื้อซ้ำ</div>' : ''}
        <div style="font-size:13px;font-weight:700;color:var(--muted)">เช็กลิสต์ก่อนอนุมัติ (<span id="cc">0</span>/${CHECKS.length})</div>
        ${CHECKS.map((c, i) => `<label class="chk"><input type="checkbox" data-i="${i}">${c}</label>`).join('')}
        <label style="display:flex;flex-direction:column;gap:6px;font-size:13px;font-weight:600;margin-top:14px">เหตุผลที่ปฏิเสธ<select class="sel" id="reason"><option value="">— เลือกเหตุผล (กรณีปฏิเสธ) —</option>${REASONS.map(x => `<option>${x}</option>`).join('')}</select></label>
        <div style="display:flex;gap:10px;margin-top:16px"><button class="btn btn-danger" style="flex:1;border-radius:12px" id="rej">ปฏิเสธ</button><button class="btn btn-ink gold-text" style="flex:2;border-radius:12px" id="apr" disabled>กรอกยอดชำระก่อนอนุมัติ</button></div>`;
      const boxes = $$('input[type=checkbox]', el), apr = $('#apr'), amtIn = $('#amt');
      const amount = () => { const v = parseFloat(amtIn.value); return v > 0 && v < 1e6 ? Math.round(v * 100) / 100 : 0; };
      const refresh = () => {
        const n = boxes.filter(x => x.checked).length, a = amount(), lp = WMT.lpOf(a);
        $('#cc').textContent = n;
        $('#amtLp').textContent = a ? `+${WMT.fmt(lp)} LP → ${WMT.fmt(Number(r.members.lp) + lp)} LP` : '—';
        apr.disabled = !(n === CHECKS.length && a);
        apr.textContent = !a ? 'กรอกยอดชำระก่อนอนุมัติ' : n < CHECKS.length ? 'เช็กให้ครบก่อนอนุมัติ' : `อนุมัติ +${WMT.fmt(lp)} LP`;
      };
      amtIn.oninput = () => { amtIn.value = amtIn.value.replace(/[^0-9.]/g, ''); refresh(); };
      boxes.forEach(b => b.onchange = refresh); refresh();
      apr.onclick = async () => { const a = amount(); if (!a) { amtIn.focus(); return; } apr.disabled = true; try { await api.approve(r.id, CHECKS, a); toast(`อนุมัติแล้ว $${WMT.fmt(a, 2)} · +${WMT.fmt(WMT.lpOf(a))} LP · ${r.members.email}`); selId = null; pending(); } catch (e) { toast(/amount/.test(e.message) ? 'กรุณากรอกยอดชำระ' : e.message, 1); apr.disabled = false; } };
      $('#rej').onclick = async () => { const why = $('#reason').value; if (!why) { toast('กรุณาเลือกเหตุผลที่ปฏิเสธ', 1); $('#reason').focus(); return; } try { await api.reject(r.id, why); toast('ปฏิเสธคำขอแล้ว'); selId = null; pending(); } catch (e) { toast(e.message, 1); } };
    };
    draw(); detail();
    $('#q').oninput = e => draw(e.target.value.trim().toLowerCase());
  }

  // ---------------- Config ----------------
  async function config() {
    cfg = await api.publicConfig();
    const s = cfg.settings, T = cfg.tiers.slice().sort((a, b) => a.sort - b.sort);
    const sw = (id, on, t, sub, disabled) => `<div style="display:flex;align-items:center;gap:14px;padding:14px 0;border-bottom:1px solid var(--line)"><div style="flex:1"><div style="font-weight:600">${t}</div><div style="font-size:13px;color:var(--muted)">${sub}</div></div><button type="button" class="switch" role="switch" id="${id || ''}" aria-checked="${on}" ${disabled ? 'disabled title="กฎหลักของโปรแกรม"' : ''}></button></div>`;
    main.innerHTML = ttl('ตั้งค่าระดับสมาชิก', 'Dynamic Config', `<button class="btn btn-ink gold-text" style="border-radius:12px" id="save">บันทึกการเปลี่ยนแปลง</button>`) +
      `<div style="background:var(--pend-bg);border-radius:14px;padding:12px 16px;font-size:14px;margin-bottom:16px">การแก้ไขมีผลทันทีกับหน้าสมาชิกและการคำนวณระดับ · ระบบบันทึกผู้แก้ไขและเวลาไว้</div>
      <div class="panel scroll-x" style="margin-bottom:16px"><table class="t" style="min-width:760px"><thead><tr><th scope="col" style="width:14%">ระดับ</th><th scope="col" style="width:18%">ยอดขั้นต่ำ (LP/ปี)</th><th scope="col" style="width:14%">ส่วนลด (%)</th><th scope="col" style="width:20%">บัญชีโบนัส ($)</th><th scope="col" style="width:34%">โค้ดส่วนลดจริงในระบบชำระเงิน</th></tr></thead><tbody>
      ${T.map(t => `<tr data-code="${t.code}"><th scope="row" style="background:#fff;border-bottom:1px solid var(--line);padding:14px 12px">${tierChip(t.code)}</th><td><input class="minput num" data-f="min_spend" value="${t.min_spend}" ${t.code === 'bronze' ? 'disabled' : ''} inputmode="numeric"></td><td><input class="minput" data-f="discount_pct" value="${t.discount_pct}" inputmode="numeric"></td><td><input class="minput" data-f="bonus_account" value="${t.bonus_account ?? ''}" placeholder="ไม่มี" inputmode="numeric"></td><td><input class="minput mono" data-f="discount_code" value="${esc(t.discount_code || '')}"></td></tr>`).join('')}
      </tbody></table></div>
      <div style="display:flex;flex-wrap:wrap;gap:16px"><div class="panel" style="flex:1 1 420px;padding:8px 22px"><div style="font-weight:700;font-size:17px;padding:14px 0 4px">กฎการสะสมคะแนน</div>
      ${sw('', true, '$1 = 1 LP จากยอดหลังหักส่วนลด', 'ปัดเศษลง · นับเฉพาะที่ชำระสำเร็จ', 1)}${sw('', true, 'อัปเกรดทันทีเมื่อถึงเกณฑ์', 'ไม่ต้องรอสิ้นรอบ', 1)}${sw('', true, 'โค้ดระดับใหม่แทนโค้ดเดิม', 'ใช้ร่วมกันไม่ได้', 1)}${sw('sDown', !!s.auto_downgrade_on_refund, 'ลดระดับอัตโนมัติเมื่อคืนเงินจนต่ำกว่าเกณฑ์', 'ปิด = คงระดับเดิม หักเฉพาะ LP')}</div>
      <div class="panel" style="flex:1 1 300px;padding:22px"><div style="font-weight:700;font-size:17px;margin-bottom:12px">รอบการสะสม</div><div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px"><label class="field">เริ่ม<input type="date" class="minput" id="cs" value="${s.cycle_start}"></label><label class="field">สิ้นสุด<input type="date" class="minput" id="ce" value="${s.cycle_end}"></label></div><label class="field" style="margin-top:12px">SLA การอนุมัติ (ชั่วโมง)<input class="minput" id="sla" value="${s.sla_hours}" inputmode="numeric"></label><div style="font-size:13px;color:var(--muted);margin-top:10px">คำขอที่รอเกิน SLA แสดงเป็นสีแดงในหน้ารออนุมัติ</div></div></div>`;
    $('#sDown').onclick = e => e.currentTarget.setAttribute('aria-checked', e.currentTarget.getAttribute('aria-checked') !== 'true');
    $('#save').onclick = async () => {
      const tiers = $$('tr[data-code]').map(tr => { const g = f => $(`[data-f=${f}]`, tr).value.trim(); return { code: tr.dataset.code, min_spend: Number(g('min_spend')) || 0, discount_pct: Number(g('discount_pct')) || 0, bonus_account: g('bonus_account') ? Number(g('bonus_account')) : null, discount_code: g('discount_code') }; });
      for (let i = 1; i < tiers.length; i++) if (tiers[i].min_spend <= tiers[i - 1].min_spend) { toast('ยอดขั้นต่ำต้องเพิ่มขึ้นตามระดับ', 1); return; }
      try { await api.saveConfig(tiers, { cycle_start: $('#cs').value, cycle_end: $('#ce').value, sla_hours: Number($('#sla').value) || 24, auto_downgrade_on_refund: $('#sDown').getAttribute('aria-checked') === 'true' }); toast('บันทึกแล้ว'); cfg = await api.publicConfig(); } catch (e) { toast(e.message, 1); }
    };
  }

  // ---------------- History ----------------
  let hFilter = 'all';
  async function history() {
    const rows = await api.submissions(hFilter);
    const F = [['all', 'ทั้งหมด'], ['approved', 'อนุมัติแล้ว'], ['pending', 'รออนุมัติ'], ['rejected', 'ปฏิเสธ'], ['refunded', 'คืนเงิน']];
    main.innerHTML = ttl('ประวัติรายการ & คืนคะแนน', 'Transaction History & Refund', `<button class="btn btn-line" style="border-radius:12px;min-height:44px" id="csv">ส่งออก CSV</button>`) +
      `<form class="panel" style="padding:20px 22px;margin-bottom:16px" id="cr"><div style="font-weight:700;font-size:17px">เพิ่มคะแนนโดยแอดมิน <span style="font-weight:500;color:var(--muted);font-size:14px">(Manual Admin Credit)</span></div><div style="font-size:13px;color:var(--muted);margin:2px 0 14px">ใช้เมื่อลูกค้าส่งผ่านแชทหรือแก้ไขรายการ · ต้องระบุเหตุผลทุกครั้ง · ลูกค้าต้องเข้าสู่ระบบอย่างน้อย 1 ครั้งก่อน</div>
      <div style="display:flex;flex-wrap:wrap;gap:12px;align-items:flex-end">${[['email', 'อีเมลสมาชิก', 'trader@gmail.com', '220px'], ['mt5', 'MT5 ID', '8849201', '130px'], ['pkg', 'แพ็กเกจ', '$50K Challenge', '160px'], ['amt', 'ยอดชำระจริง ($)', '500.00', '130px'], ['why', 'เหตุผล', 'ลูกค้าส่งผ่าน LINE', '200px']].map(([n, l, p, w]) => `<label class="field" style="flex:1 1 ${w};font-size:13px">${l}<input class="minput" name="${n}" placeholder="${p}" required></label>`).join('')}<button class="btn btn-ink gold-text" style="border-radius:12px;min-height:42px">+ เพิ่ม LP</button></div></form>
      <div class="filters">${F.map(([k, l]) => `<button type="button" data-f="${k}" class="${k === hFilter ? 'on' : ''}">${l}</button>`).join('')}</div>
      <div class="panel scroll-x"><table class="t" style="min-width:860px"><thead><tr><th scope="col">วันที่</th><th scope="col">สมาชิก</th><th scope="col">MT5 ID</th><th scope="col">แพ็กเกจ</th><th scope="col" class="r">ยอด</th><th scope="col" class="r">LP</th><th scope="col">สถานะ</th><th scope="col" class="r">จัดการ</th></tr></thead><tbody>
      ${rows.length ? rows.map(r => `<tr><td>${dt(r.created_at, true)}</td><td><div style="font-weight:600">${esc(r.members.email)}</div>${r.source === 'admin' ? '<div style="font-size:12px;color:var(--muted)">เพิ่มโดยแอดมิน</div>' : ''}</td><td class="mono">#${esc(r.mt5_id)}</td><td>${esc(r.package_name || '—')}</td><td class="r">${r.paid_amount == null ? '—' : '$' + WMT.fmt(r.paid_amount, 2)}</td><td class="r" style="font-weight:700;${['rejected', 'refunded'].includes(r.status) ? 'color:#9A958A;text-decoration:line-through' : ''}">${r.paid_amount == null ? '—' : '+' + WMT.fmt(r.lp)}</td><td><span class="chip ${r.status}">${STATUS[r.status]}</span>${r.reason ? `<div style="font-size:12px;color:var(--muted);margin-top:3px">${esc(r.reason)}</div>` : ''}</td><td class="r">${r.status === 'approved' ? `<button class="btn btn-danger btn-sm" data-refund="${r.id}">คืนคะแนน</button>` : ''}</td></tr>`).join('') : '<tr><td colspan="8" class="empty">ไม่มีรายการ</td></tr>'}
      </tbody></table></div><div style="font-size:13px;color:var(--muted);margin-top:12px">การคืนคะแนนจะหัก LP และคำนวณระดับใหม่ · ทุกการกระทำบันทึกชื่อแอดมินและเวลา</div>`;
    $$('.filters button').forEach(b => b.onclick = () => { hFilter = b.dataset.f; history(); });
    $$('[data-refund]').forEach(b => b.onclick = async () => { const v = await UI.dialog({ title: 'คืนคะแนนรายการนี้?', message: 'LP จะถูกหักออกและคำนวณระดับใหม่', inputs: [{ label: 'เหตุผล', value: 'คำสั่งซื้อถูกคืนเงิน', required: true }], ok: 'คืนคะแนน', danger: true }); if (!v) return; try { await api.refund(+b.dataset.refund, v[0]); toast('คืนคะแนนแล้ว'); history(); } catch (e) { toast(e.message, 1); } });
    $('#cr').onsubmit = async e => { e.preventDefault(); const f = e.target; const amt = parseFloat(f.amt.value); if (!(amt > 0) || !/^[0-9]{4,12}$/.test(f.mt5.value.trim())) { toast('ตรวจสอบ MT5 ID และยอดชำระ', 1); return; } try { await api.credit({ email: f.email.value, mt5_id: f.mt5.value.trim(), package_name: f.pkg.value, paid_amount: amt, reason: f.why.value }); toast(`เพิ่ม +${WMT.fmt(WMT.lpOf(amt))} LP แล้ว`); history(); } catch (err) { toast(err.message, 1); } };
    $('#csv').onclick = () => {
      const head = ['id', 'created_at', 'email', 'mt5_id', 'package', 'paid_amount', 'lp', 'status', 'source', 'reason', 'reviewed_at'];
      const q = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
      const csv = '﻿' + [head.join(',')].concat(rows.map(r => [r.id, r.created_at, r.members.email, r.mt5_id, r.package_name, r.paid_amount, r.lp, r.status, r.source, r.reason, r.reviewed_at].map(q).join(','))).join('\n');
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = `loyalty-${hFilter}-${new Date().toISOString().slice(0, 10)}.csv`; a.click(); toast('ดาวน์โหลด CSV แล้ว');
    };
  }

  // ---------------- Members ----------------
  async function members() {
    const list = await api.members(); cfg = await api.publicConfig();
    const T = cfg.tiers.slice().sort((a, b) => a.sort - b.sort), withBonus = T.filter(t => t.bonus_account);
    const cnt = c => list.filter(m => m.tier === c).length;
    main.innerHTML = ttl('สมาชิก & สถานะรางวัล', 'Member Management · Anti-fraud flags', `<input class="input" id="mq" placeholder="ค้นหาอีเมล" style="max-width:260px;padding:11px 14px;font-size:14px" aria-label="ค้นหาสมาชิก">`) +
      `<div class="kpis"><div class="kpi"><div class="l">สมาชิกทั้งหมด</div><div class="v">${list.length}</div></div>${T.slice(1).map(t => `<div class="kpi"><div class="l">${t.name}</div><div class="v">${cnt(t.code)}</div><div class="s">${t.bonus_account ? 'รอบันทึกโบนัส ' + list.filter(m => (T.find(x => x.code === m.tier).sort >= t.sort) && !m.bonus.includes(t.code)).length : ''}</div></div>`).join('')}</div>
      <div class="panel scroll-x"><table class="t" style="min-width:900px"><thead><tr><th scope="col">สมาชิก / สถานะ</th><th scope="col" class="r">LP รอบนี้</th><th scope="col">ระดับ</th><th scope="col">บัญชีโบนัส (1 ครั้ง/ระดับ)</th><th scope="col" class="r">จัดการ</th></tr></thead><tbody id="mBody"></tbody></table></div>
      <div style="font-size:13px;color:var(--muted);margin-top:12px">ระบบบล็อกการบันทึกโบนัสซ้ำในระดับเดียวกัน · สมาชิกที่ถูกล็อกจะส่งคะแนนใหม่ไม่ได้ · รหัส OTP ลูกค้าขอเองจากหน้าเข้าสู่ระบบ</div>`;
    const draw = (q = '') => {
      $('#mBody').innerHTML = list.filter(m => !q || m.email.includes(q)).map(m => {
        const ms = T.find(x => x.code === m.tier).sort;
        const chips = withBonus.map(t => m.bonus.includes(t.code) ? `<span class="chip approved">✓ ${t.name}</span>` : t.sort <= ms ? `<button class="chip pending" style="border:0;cursor:pointer" data-bonus="${m.id}" data-tier="${t.code}" title="บันทึกว่าส่งบัญชีโบนัสแล้ว">+ บันทึก ${t.name}</button>` : `<span class="chip gray">○ ${t.name}</span>`).join(' ');
        return `<tr><td><div style="font-weight:600">${esc(m.email)}</div><span class="chip ${m.status === 'active' ? 'approved' : 'rejected'}">${m.status === 'active' ? 'ใช้งานปกติ' : 'ล็อก'}</span></td><td class="r" style="font-weight:700">${WMT.fmt(m.lp)}</td><td>${tierChip(m.tier)}</td><td><div style="display:flex;flex-wrap:wrap;gap:4px">${chips}</div></td><td class="r"><button class="btn btn-sm ${m.status === 'active' ? 'btn-danger' : 'btn-line'}" data-lock="${m.id}" data-to="${m.status === 'active' ? 'locked' : 'active'}">${m.status === 'active' ? 'ล็อก' : 'ปลดล็อก'}</button></td></tr>`;
      }).join('') || '<tr><td colspan="5" class="empty">ไม่พบสมาชิก</td></tr>';
      $$('[data-bonus]').forEach(b => b.onclick = async () => { const v = await UI.dialog({ title: `บันทึกบัญชีโบนัส ${b.dataset.tier.toUpperCase()}`, message: 'บันทึกหลังจากส่งบัญชีโบนัสให้ลูกค้าแล้วเท่านั้น · บันทึกได้ครั้งเดียวต่อระดับ', inputs: [{ label: 'MT5 ID ของบัญชีโบนัส', required: true }, { label: 'หมายเหตุ (ถ้ามี)' }], ok: 'บันทึก' }); if (!v) return; try { await api.recordBonus(b.dataset.bonus, b.dataset.tier, v[0], v[1]); toast('บันทึกบัญชีโบนัสแล้ว'); members(); } catch (e) { toast(/duplicate|ไปแล้ว/i.test(e.message) ? 'บันทึกโบนัสระดับนี้ไปแล้ว' : e.message, 1); } });
      $$('[data-lock]').forEach(b => b.onclick = async () => { if (!(await UI.dialog({ title: b.dataset.to === 'locked' ? 'ล็อกสมาชิกนี้?' : 'ปลดล็อกสมาชิกนี้?', message: b.dataset.to === 'locked' ? 'สมาชิกจะส่งคำขอสะสมคะแนนใหม่ไม่ได้จนกว่าจะปลดล็อก' : '', ok: b.dataset.to === 'locked' ? 'ล็อก' : 'ปลดล็อก', danger: b.dataset.to === 'locked' }))) return; try { await api.setMemberStatus(b.dataset.lock, b.dataset.to); toast('อัปเดตแล้ว'); members(); } catch (e) { toast(e.message, 1); } });
    };
    draw(); $('#mq').oninput = e => draw(e.target.value.trim().toLowerCase());
  }

  // ---------------- Router ----------------
  const VIEWS = { pending, config, history, members };
  async function go(tab) {
    if (!VIEWS[tab]) tab = 'pending';
    $$('aside .tab').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
    main.innerHTML = '<div class="empty"><span class="spinner"></span></div>';
    try { await VIEWS[tab](); } catch (e) { main.innerHTML = `<div class="empty">โหลดไม่สำเร็จ: ${esc(e.message)}</div>`; }
  }
  $$('aside .tab').forEach(b => b.onclick = () => { location.hash = b.dataset.tab; });
  window.addEventListener('hashchange', () => go(location.hash.slice(1)));
  $('#resetYear').onclick = async () => {
    const y = new Date().getFullYear() + (new Date().getMonth() === 11 ? 1 : 0);
    const v = await UI.dialog({ title: 'เริ่มรอบการสะสมใหม่', message: 'LP และระดับของสมาชิกทุกคนจะรีเซ็ตเป็น Bronze 0 LP และสิทธิ์บัญชีโบนัสเริ่มใหม่ (ประวัติยังเก็บไว้)\nย้อนกลับไม่ได้', inputs: [{ label: 'วันเริ่ม', type: 'date', value: `${y}-01-01`, required: true }, { label: 'วันสิ้นสุด', type: 'date', value: `${y}-12-31`, required: true }], ok: 'ยืนยันเริ่มรอบใหม่', danger: true });
    if (!v) return;
    try { await api.annualReset(v[0], v[1]); toast('เริ่มรอบใหม่แล้ว'); cfg = await api.publicConfig(); go(location.hash.slice(1)); } catch (e) { toast(e.message, 1); }
  };
  refreshCount();
  go(location.hash.slice(1));
})();
