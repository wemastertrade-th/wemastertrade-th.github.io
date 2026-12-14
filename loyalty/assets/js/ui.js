// Small shared helpers for member + admin pages
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const dt = (iso, withTime) => {
    if (!iso) return '—';
    const d = new Date(iso), p = n => String(n).padStart(2, '0');
    return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()}` + (withTime ? ` ${p(d.getHours())}:${p(d.getMinutes())}` : '');
  };
  const STATUS = { pending: 'รออนุมัติ', approved: 'อนุมัติแล้ว', rejected: 'ปฏิเสธ', refunded: 'คืนเงินแล้ว' };
  let tt;
  function toast(msg, err) {
    let el = $('#toast'); if (!el) { el = document.createElement('div'); el.id = 'toast'; el.className = 'toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
    el.textContent = msg; el.classList.toggle('err', !!err); el.classList.add('show');
    clearTimeout(tt); tt = setTimeout(() => el.classList.remove('show'), 3200);
  }
  function demoBar(prefix) {
    if (WMT.api.mode !== 'demo') return;
    const b = document.createElement('div'); b.className = 'demo-bar';
    b.innerHTML = `โหมดเดโม · ข้อมูลตัวอย่างเก็บในเบราว์เซอร์นี้เท่านั้น · OTP = 123456 · แอดมิน: admin@wemastertrade.com · <button type="button">รีเซ็ตข้อมูลเดโม</button>`;
    b.querySelector('button').onclick = () => { WMT.api.resetDemo(); location.reload(); };
    document.body.prepend(b);
  }
  function copyBtn(btn, text) {
    btn.addEventListener('click', () => { try { navigator.clipboard.writeText(text); } catch (e) {} const o = btn.textContent; btn.textContent = 'คัดลอกแล้ว'; setTimeout(() => btn.textContent = o, 1800); });
  }
  function countUp(el, to) {
    const s = performance.now();
    const f = n => { const k = Math.min(1, (n - s) / 1300); el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))).toLocaleString('en-US'); if (k < 1) requestAnimationFrame(f); };
    requestAnimationFrame(f);
  }
  // In-page dialog (replaces prompt/confirm, which some frames block)
  function dialog({ title, message = '', inputs = [], ok = 'ยืนยัน', danger = false }) {
    return new Promise(res => {
      const ov = document.createElement('div'); ov.className = 'overlay open'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true');
      ov.innerHTML = `<form style="background:#fff;border-radius:24px;padding:26px;width:100%;max-width:440px;box-shadow:0 30px 80px rgba(0,0,0,.4)"><div style="font-size:20px;font-weight:700;margin-bottom:6px">${esc(title)}</div>${message ? `<div style="font-size:14px;color:var(--text2);white-space:pre-line;margin-bottom:12px">${esc(message)}</div>` : ''}${inputs.map((f, i) => `<label class="field" style="margin-top:10px">${esc(f.label)}<input class="input" name="f${i}" value="${esc(f.value || '')}" ${f.type ? `type="${f.type}"` : ''} ${f.required ? 'required' : ''}></label>`).join('')}<div style="display:flex;gap:10px;margin-top:20px"><button type="button" class="btn btn-line" style="flex:1" data-c>ยกเลิก</button><button class="btn ${danger ? 'btn-danger' : 'btn-ink'}" style="flex:1">${esc(ok)}</button></div></form>`;
      const done = v => { ov.remove(); res(v); };
      ov.querySelector('[data-c]').onclick = () => done(null);
      ov.addEventListener('click', e => { if (e.target === ov) done(null); });
      ov.querySelector('form').onsubmit = e => { e.preventDefault(); done(inputs.length ? inputs.map((_, i) => e.target['f' + i].value.trim()) : true); };
      document.body.appendChild(ov); const first = ov.querySelector('input') || ov.querySelector('button:not([data-c])'); first && first.focus();
    });
  }
  window.UI = { $, $$, esc, dt, STATUS, toast, demoBar, copyBtn, countUp, dialog };
})();
