// TH / EN language switch for WeMasterTrade Loyalty Club.
// The pages are written in Thai; in English mode every Thai text node and
// attribute is swapped through the dictionary below (and patterns for text
// that contains numbers or names). Content rendered later by scripts is
// caught by a MutationObserver. Choice is remembered in localStorage.
(function () {
  const KEY = 'wmt_lang';
  const TH = /[฀-๿]/;
  let lang = 'th';
  try { lang = localStorage.getItem(KEY) === 'en' ? 'en' : 'th'; } catch (e) {}
  const q = new URLSearchParams(location.search).get('lang');
  if (q === 'en' || q === 'th') { lang = q; try { localStorage.setItem(KEY, q); } catch (e) {} }

  const D = {
    // ---------- shared / landing ----------
    'ใหม่': 'NEW',
    'ยิ่งเทรดมาก': 'Trade more,',
    'ยิ่งได้มาก': 'earn more',
    'ยิ่งเทรดมาก ยิ่งได้มาก': 'Trade more, earn more',
    'WeMasterTrade Loyalty Club – ยิ่งเทรดมาก ยิ่งได้มาก': 'WeMasterTrade Loyalty Club – Trade more, earn more',
    'สะสม 1 แต้มทุก $1 ที่ชำระ อัปเกรดระดับทันที รับส่วนลดสูงสุด 40% และบัญชีโบนัสสูงสุด $100K': 'Earn 1 Loyalty Point for every $1 you pay. Upgrade instantly and get up to 40% off plus bonus accounts up to $100K.',
    'สะสม 1 แต้มทุก $1 อัปเกรดระดับทันที รับส่วนลดสูงสุด 40% และบัญชีโบนัสสูงสุด $100K': 'Earn 1 Loyalty Point for every $1. Upgrade instantly and get up to 40% off plus bonus accounts up to $100K.',
    'ดูระดับของฉัน': 'View my tier',
    'ดูสิทธิประโยชน์': 'See benefits',
    'ส่วนลดสูงสุด': 'Max discount',
    'บัญชีโบนัสสูงสุด': 'Max bonus account',
    'อัปเกรดทันที': 'Instant upgrade',
    'เข้าสู่ระบบสมาชิก': 'Member login',
    '4 ระดับ สิทธิ์ที่ดีขึ้นทุกขั้น': '4 tiers, better perks at every step',
    'คำนวณจากยอดใช้จ่ายรอบ 01/01/2027 – 31/12/2027 ถึงเกณฑ์เมื่อไรอัปเกรดทันที ไม่ต้องรอสิ้นปี': 'Based on your spend from 01/01/2027 – 31/12/2027. Upgrade the moment you reach the threshold, no waiting until year end.',
    'ส่วนลดทุกแพ็กเกจ': 'off every package',
    '+ บัญชีโบนัส 50K': '+ $50K bonus account',
    '+ บัญชีโบนัส $50K': '+ $50K bonus account',
    '+ บัญชีโบนัส $100K': '+ $100K bonus account',
    '$0 – $2,999 / ปี': '$0 – $2,999 / year',
    '$3,000 – $5,999 / ปี': '$3,000 – $5,999 / year',
    '$6,000 – $14,999 / ปี': '$6,000 – $14,999 / year',
    '$15,000+ / ปี': '$15,000+ / year',
    'ระดับของคุณ': 'Your tier',
    'ทุกอย่างของคุณ': 'Everything you need',
    'อยู่ในหน้าเดียว': 'in one place',
    'ติดตามคะแนนแบบเรียลไทม์': 'Track your Loyalty Points in real time',
    'เห็นคะแนนปัจจุบันและอีกกี่แต้มจะถึงระดับถัดไป': 'See your current Loyalty Points and how many more you need for the next tier',
    'คัดลอกโค้ดส่วนลดได้ในคลิกเดียว': 'Copy your discount code in one click',
    'โค้ดระดับใหม่แทนโค้ดเดิมอัตโนมัติ': 'Your new tier code replaces the old one automatically',
    'รับบัญชีโบนัสเมื่ออัปเกรด': 'Get a bonus account when you upgrade',
    'ได้รับ 1 ครั้งต่อระดับ สูงสุด $100K': 'Once per tier, up to $100K',
    'อีก 8,500 LP': '8,500 LP to go',
    'อีก 8,500 LP สู่ Diamond': '8,500 LP more to Diamond',
    'อีก 8,500 LP สู่ระดับ Diamond': '8,500 LP more to Diamond',
    'บัญชี $100K เป็นของคุณ': 'and the $100K account is yours',
    'ดูแพ็กเกจทั้งหมด': 'View all packages',
    'โค้ดส่วนลด 38%': '38% discount code',
    'คะแนนสะสม': 'Loyalty Points',
    'ส่งแต้ม': 'Submit LP',
    'โค้ดส่วนลด': 'Discount code',
    'รางวัล': 'Rewards',
    'กิจกรรมล่าสุด': 'Recent activity',
    'บัญชีโบนัส Gold': 'Gold bonus account',
    'บัญชีโบนัส Diamond': 'Diamond bonus account',
    'ได้รับแล้ว': 'Received',
    'ล็อก': 'Locked',
    'รออนุมัติ': 'Pending',
    'กำไร': 'Profit',
    'Payout อนุมัติแล้ว': 'Payout approved',
    '10 ธ.ค. · #9001122': '10 Dec · #9001122',
    'บัตร Bronze': 'Bronze card', 'บัตร Silver': 'Silver card', 'บัตร Gold': 'Gold card', 'บัตร Diamond': 'Diamond card',
    'บัตร': 'Card',
    'สวัสดี, Somchai': 'Hi, Somchai',
    'ระดับปัจจุบัน': 'Current tier',
    'อัปเกรดระดับ': 'Tier upgrade',
    // ---------- login ----------
    'เข้าสู่ระบบสมาชิก – WeMasterTrade Loyalty Club': 'Member login – WeMasterTrade Loyalty Club',
    'WeMasterTrade – หน้าแรก': 'WeMasterTrade – Home',
    'ส่วนลดสูงสุด 40% · บัญชีโบนัสสูงสุด $100K': 'Up to 40% off · Bonus accounts up to $100K',
    'กรอกอีเมลของคุณ เราจะส่งรหัสยืนยัน 6 หลักไปให้ แนะนำให้ใช้อีเมลเดียวกับที่ซื้อแพ็กเกจ เพื่อให้ตรวจสอบคะแนนได้เร็วขึ้น': 'Enter your email and we will send you a 6-digit code. Use the same email you buy packages with so we can verify your Loyalty Points faster.',
    'อีเมล': 'Email',
    'ส่งรหัส OTP': 'Send OTP code',
    'เข้าใช้ครั้งแรก? ระบบจะสร้างบัญชีสมาชิกให้อัตโนมัติ': 'First time here? Your member account is created automatically.',
    'ข้อมูลคะแนนและรางวัลจะแสดงหลังยืนยันตัวตนเท่านั้น': 'Loyalty Points and rewards are shown only after you verify your identity.',
    '← เปลี่ยนอีเมล': '← Change email',
    'กรอกรหัสยืนยัน': 'Enter verification code',
    'ส่งรหัส 6 หลักไปที่': 'We sent a 6-digit code to',
    'แล้ว (ตรวจสอบกล่องสแปมด้วย)': '(please also check your spam folder)',
    'ยืนยันและเข้าสู่ระบบ': 'Verify and log in',
    'ไม่ได้รับรหัส?': "Didn't get the code?",
    'ส่งรหัสอีกครั้ง': 'Resend code',
    'กรุณากรอกรหัสให้ครบ 6 หลัก': 'Please enter all 6 digits',
    'รหัสไม่ถูกต้องหรือหมดอายุ': 'The code is wrong or has expired',
    'ขอรหัสบ่อยเกินไป กรุณารอสักครู่': 'Too many requests. Please wait a moment.',
    'คุณเข้าสู่ระบบอยู่ในชื่อ': 'You are logged in as',
    'ไปต่อ': 'Continue',
    'ใช้บัญชีอื่น': 'Use another account',
    'บัญชีแอดมิน → CMS Admin': 'Admin account → CMS Admin',
    'บัญชีสมาชิก → หน้าสมาชิก': 'Member account → Member page',
    'โหมดเดโม: รหัสคือ 123456': 'Demo mode: the code is 123456',
    'หลักที่': 'Digit',
    'รหัสไม่ถูกต้อง (โหมดเดโม: ใช้ 123456)': 'Wrong code (demo mode: use 123456)',
    // ---------- dashboard ----------
    'หน้าสมาชิก – WeMasterTrade Loyalty Club': 'Member page – WeMasterTrade Loyalty Club',
    'ภาพรวม': 'Overview',
    'ส่งคะแนน': 'Submit Points',
    'ประวัติ': 'History',
    'ออกจากระบบ': 'Log out',
    'สวัสดี,': 'Hi,',
    '+ ส่งคะแนนสะสม': '+ Submit Loyalty Points',
    '+ ส่งคะแนน': '+ Submit Loyalty Points',
    'ซื้อแพ็กเกจ': 'Buy package',
    'คุณอยู่ระดับสูงสุดแล้ว': 'You are at the highest tier',
    'ใช้ได้กับทุกแพ็กเกจ · ใช้ร่วมกับโค้ดอื่นไม่ได้': 'Valid on all packages · Cannot be combined with other codes',
    'คัดลอก': 'Copy',
    'คัดลอกแล้ว': 'Copied',
    'ไม่มีบัญชีโบนัส': 'No bonus account',
    'บัญชีโบนัสรับได้ 1 ครั้งต่อระดับ · ติดต่อแอดมินเพื่อรับ': 'Bonus account can be claimed once per tier · Contact admin to claim',
    'ติดต่อ LINE OA': 'Contact LINE OA',
    'พร้อมรับ · ติดต่อแอดมิน': 'Ready to claim · Contact admin',
    'พร้อมรับ – ติดต่อแอดมิน': 'Ready to claim – Contact admin',
    'รอบการสะสม': 'Earning cycle',
    'วันที่เหลือ': 'days left',
    'เส้นทางระดับสมาชิก': 'Membership journey',
    '✓ ผ่านแล้ว': '✓ Reached',
    'ประวัติการส่งคะแนน': 'Loyalty Points history',
    'วันที่': 'Date',
    'แพ็กเกจ': 'Package',
    'ยอดชำระ': 'Amount paid',
    'สถานะ': 'Status',
    'ยังไม่มีรายการ · กด “ส่งคะแนน” หลังซื้อแพ็กเกจ': 'No submissions yet · Tap “Submit Points” after buying a package',
    'แอดมินเพิ่ม': 'Added by admin',
    'อนุมัติแล้ว': 'Approved',
    'ปฏิเสธ': 'Rejected',
    'คืนเงินแล้ว': 'Refunded',
    'กติกาการสะสมคะแนน': 'Loyalty Points rules',
    'การสะสมคะแนน': 'Earning Loyalty Points',
    'ทุก': 'Every',
    'ที่ชำระจริงหลังหักส่วนลด =': 'actually paid after discount =',
    'นับเฉพาะรายการที่ชำระเงินสำเร็จแล้วเท่านั้น': 'Only successfully paid orders count.',
    'นับตั้งแต่': 'Runs from',
    'รอบปัจจุบันนับตั้งแต่': 'The current cycle runs from',
    '01/01/2027 – 31/12/2027': '01/01/2027 – 31/12/2027',
    '1 ม.ค. – 31 ธ.ค.': '1 Jan – 31 Dec',
    'ของทุกปี เมื่อเริ่มปีใหม่ ยอดสะสมรายปีจะกลับเป็น 0 และมีการพิจารณาระดับสมาชิกใหม่': 'every year. When a new year starts, annual spend resets to 0 and your tier is reviewed again.',
    'เมื่อเริ่มปีใหม่ ยอดสะสมรายปีจะกลับเป็น 0 และมีการพิจารณาระดับสมาชิกใหม่': '– when a new year starts, annual spend resets to 0 and your tier is reviewed again.',
    'หลักการรับสิทธิประโยชน์': 'Benefit rules',
    'โค้ดส่วนลดเป็นสิทธิประโยชน์ประจำของแต่ละระดับ โค้ดของระดับใหม่จะใช้แทนโค้ดระดับเดิม ไม่สามารถใช้ร่วมกันได้': 'The discount code is a standing benefit of each tier. A new tier code replaces the old one; they cannot be combined.',
    'บัญชีโบนัสรับได้เพียง 1 ครั้งเมื่อขึ้นถึงระดับนั้น': 'A bonus account is given only once, when you reach that tier.',
    'เมื่อเลื่อนจาก Gold เป็น Diamond จะได้รับเฉพาะบัญชีโบนัสของ Diamond และจะไม่ได้รับบัญชีโบนัสของ Gold ซ้ำอีก': 'When moving from Gold to Diamond you receive only the Diamond bonus account, not the Gold one again.',
    'รางวัลของฉัน': 'My rewards',
    'รอรับ': 'To claim',
    'ต้องการความช่วยเหลือ?': 'Need help?',
    'ติดต่อแอดมินเพื่อรับบัญชีโบนัสหรือสอบถามคะแนน': 'Contact admin to claim a bonus account or ask about your Loyalty Points',
    'แชทผ่าน LINE': 'Chat on LINE',
    'ติดต่อแอดมินเพื่อรับโบนัส': 'Contact admin to claim bonus',
    'ภายหลัง': 'Later',
    // submit modal
    'ส่งคะแนนสะสม': 'Submit Loyalty Points',
    'กรอกข้อมูลคำสั่งซื้อเพื่อให้แอดมินตรวจสอบ': 'Enter your order details for admin to verify',
    'ปิด': 'Close',
    'ตัวเลข 4–12 หลัก': '4–12 digits',
    'เช่น 8849201': 'e.g. 8849201',
    'ประเภทแพ็กเกจ': 'Package type',
    'ขนาดบัญชี': 'Account size',
    'ยอดทุนที่คุณซื้อ': 'Account balance you bought',
    'ยอดชำระจริงหลังหักส่วนลด (USD)': 'Amount paid after discount (USD)',
    'คะแนนที่จะได้รับเมื่ออนุมัติ': 'Loyalty Points you will get when approved',
    'หลังส่ง สถานะจะเป็น': 'After submitting, the status will be',
    'จนกว่าแอดมินจะตรวจสอบ (': 'until admin reviews it (',
    'แอดมินจะตรวจสอบคำสั่งซื้อ กรอกยอดชำระ และเพิ่มคะแนนให้ (': '– admin will check your order, enter the amount paid and add your Loyalty Points (',
    ') · 1 USD ที่ชำระจริง = 1 LP · ยอดที่คืนเงิน ยกเลิก แพ็กเกจฟรี และบัญชีโบนัสไม่นับคะแนน': ') · 1 USD actually paid = 1 LP · Refunds, cancellations, free packages and bonus accounts do not earn Loyalty Points',
    ') · ยอดที่คืนเงิน ยกเลิก แพ็กเกจฟรี และบัญชีโบนัสไม่นับคะแนน': ') · Refunds, cancellations, free packages and bonus accounts do not earn Loyalty Points',
    'ส่งคำขอสะสมคะแนน': 'Submit request',
    'ส่งคำขอเรียบร้อย': 'Request submitted',
    'แอดมินจะตรวจสอบและเพิ่มคะแนนให้': 'Admin will verify and add your Loyalty Points',
    'กลับหน้าสมาชิก': 'Back to member page',
    'MT5 ID ต้องเป็นตัวเลข 4–12 หลัก': 'MT5 ID must be 4–12 digits',
    'กรุณากรอกยอดชำระ': 'Please enter the amount paid',
    'กรุณากรอกยอดทุนที่คุณซื้อ': 'Please enter the account balance you bought',
    'มีคำขอรออนุมัติมากเกินไป กรุณารอแอดมินตรวจสอบ': 'Too many pending requests. Please wait for admin to review.',
    'มีคำขอรออนุมัติมากเกินไป': 'Too many pending requests',
    'กรุณาเข้าสู่ระบบ': 'Please log in',
    'โหลดข้อมูลไม่สำเร็จ': 'Could not load data',
    // level-up popup
    'ยินดีด้วย! คุณคือสมาชิก': 'Congratulations! You are now a',
    'สิทธิพิเศษใหม่ของคุณพร้อมแล้ว': 'Your new benefits are ready',
    'โค้ดส่วนลดใหม่': 'New discount code',
    'บัญชีโบนัส': 'Bonus account',
    'รับได้ 1 ครั้ง': 'Claim once',
    // ui.js
    'ยืนยัน': 'Confirm',
    'ยกเลิก': 'Cancel',
    'รีเซ็ตข้อมูลเดโม': 'Reset demo data',
    'ลูกค้าส่งผ่าน LINE': 'Customer sent via LINE'
  };

  // Text that contains numbers, dates or names.
  const P = [
    [/^ยอดสะสมรอบนี้ (.+?) LP · รอบ (.+?) – (.+)$/, 'This cycle: $1 LP · Cycle $2 – $3'],
    [/^(.+?) – (.+?) · ยอดสะสมรีเซ็ตเมื่อเริ่มรอบใหม่$/, '$1 – $2 · Loyalty Points reset when a new cycle starts'],
    [/^อีก (.+?) LP สู่ระดับ (.+)$/, '$1 LP more to $2'],
    [/^อีก (.+?) LP สู่ (.+)$/, '$1 LP more to $2'],
    [/^อีก (.+?) LP$/, '$1 LP to go'],
    [/^ปลดล็อกที่ (.+?) LP$/, 'Unlocks at $1 LP'],
    [/^บัญชีโบนัสระดับ (.+)$/, '$1 tier bonus account'],
    [/^บัญชีโบนัส (.+)$/, '$1 bonus account'],
    [/^โค้ดส่วนลดระดับ (.+)$/, '$1 tier discount code'],
    [/^ส่วนลด (\d+)% · โบนัส Account (.+)$/, '$1% off · $2 bonus account'],
    [/^ส่วนลด (\d+)%$/, '$1% off'],
    [/^✓ ได้รับแล้ว(.*)$/, '✓ Received$1'],
    [/^ส่งอีกครั้งใน (.+)$/, 'Resend in $1'],
    [/^ส่งไม่สำเร็จ: ?(.*)$/, 'Could not submit: $1'],
    [/^ส่งรหัสไม่สำเร็จ: ?(.*)$/, 'Could not send code: $1'],
    [/^ภายใน (\d+) ชั่วโมง$/, 'within $1 hours'],
    [/^สวัสดี, (.+)$/, 'Hi, $1'],
    [/^บัตร (.+)$/, '$1 card'],
    [/^Customize (.+)$/, 'Customize $1'],
    [/^หลักที่ (\d+)$/, 'Digit $1'],
    [/^(.*)โหมดเดโม · ข้อมูลตัวอย่างเก็บในเบราว์เซอร์นี้เท่านั้น · OTP = 123456 · แอดมิน: (.+?) ·(.*)$/, '$1Demo mode · Sample data is stored in this browser only · OTP = 123456 · Admin: $2 ·$3']
  ];

  function tr(s) {
    const t = s.replace(/\s+/g, ' ').trim();
    if (!t || !TH.test(t)) return null;
    if (D[t] != null) return D[t];
    for (const [re, rep] of P) if (re.test(t)) { const r = t.replace(re, rep); if (!TH.test(r)) return r; const inner = r.replace(/([฀-๿][^·]*)/g, m => D[m.trim()] || m); return inner; }
    return null;
  }

  const ATTRS = ['placeholder', 'aria-label', 'title', 'alt'];
  const orig = new WeakMap();      // text node -> original Thai
  const origAttr = new WeakMap();  // element -> {attr: original}
  let busy = false;

  function doNode(n) {
    if (n.nodeType === 3) {
      if (lang === 'en') {
        const v = n.nodeValue; const r = tr(v);
        if (r != null) { if (!orig.has(n)) orig.set(n, v); const lead = v.match(/^\s*/)[0], tail = v.match(/\s*$/)[0]; n.nodeValue = lead + r + tail; }
      } else if (orig.has(n)) { n.nodeValue = orig.get(n); orig.delete(n); }
      return;
    }
    if (n.nodeType !== 1 || n.tagName === 'SCRIPT' || n.tagName === 'STYLE') return;
    if (n.tagName === 'IMG') swapImg(n);
    for (const a of ATTRS) {
      if (!n.hasAttribute(a)) continue;
      const saved = origAttr.get(n) || {};
      if (lang === 'en') { const v = n.getAttribute(a); const r = tr(v); if (r != null) { if (!(a in saved)) saved[a] = v; origAttr.set(n, saved); n.setAttribute(a, r); } }
      else if (a in saved) { n.setAttribute(a, saved[a]); delete saved[a]; }
    }
    for (const c of n.childNodes) doNode(c);
  }

  // Card pictures have the tier text engraved; English mode uses the *-en.webp set.
  const IMG_RE = /((?:card|tier)-(?:bronze|silver|gold|diamond))(-en)?\.webp/;
  function swapImg(img) {
    const src = img.getAttribute('src'); if (!src || !IMG_RE.test(src)) return;
    const want = src.replace(IMG_RE, lang === 'en' ? '$1-en.webp' : '$1.webp');
    if (want !== src) img.setAttribute('src', want);
  }

  function applyAll() {
    busy = true;
    document.documentElement.lang = lang;
    doNode(document.body);
    if (lang === 'en') { if (!orig.has(document)) orig.set(document, document.title); const r = tr(document.title); if (r) document.title = r; }
    else if (orig.has(document)) document.title = orig.get(document);
    document.querySelectorAll('[data-lang-switch]').forEach(paintSwitch);
    busy = false;
  }

  function paintSwitch(el) {
    el.querySelectorAll('[data-set-lang]').forEach(b => {
      const on = b.dataset.setLang === lang;
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.style.opacity = on ? '1' : '.55';
      b.style.fontWeight = on ? '800' : '600';
    });
  }

  function setLang(l) {
    if (l === lang) return;
    lang = l; try { localStorage.setItem(KEY, l); } catch (e) {}
    applyAll();
  }

  // Switch markup: <span data-lang-switch></span> is filled with TH | EN buttons.
  function buildSwitches() {
    document.querySelectorAll('[data-lang-switch]').forEach(el => {
      if (el.dataset.built) return; el.dataset.built = '1';
      const color = el.dataset.color || 'inherit';
      el.style.display = 'inline-flex'; el.style.alignItems = 'center'; el.style.gap = '2px';
      el.innerHTML = ['th', 'en'].map((l, i) => (i ? `<span style="opacity:.4;color:${color}">|</span>` : '') +
        `<button type="button" data-set-lang="${l}" style="background:none;border:0;cursor:pointer;font:inherit;font-size:15px;padding:8px 8px;color:${color}">${l.toUpperCase()}</button>`).join('');
      el.addEventListener('click', e => { const b = e.target.closest('[data-set-lang]'); if (b) { e.preventDefault(); setLang(b.dataset.setLang); } });
    });
  }

  function start() {
    buildSwitches();
    applyAll();
    new MutationObserver(ms => {
      if (busy) return;
      if (lang !== 'en') { for (const m of ms) if (m.type === 'attributes' && m.attributeName === 'src') swapImg(m.target); return; }
      busy = true;
      for (const m of ms) {
        if (m.type === 'characterData') doNode(m.target);
        else if (m.type === 'attributes') { if (m.attributeName === 'src') swapImg(m.target); else doNode(m.target); }
        else m.addedNodes.forEach(doNode);
      }
      busy = false;
    }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS.concat('src') });
  }

  window.WMT_I18N = { get lang() { return lang; }, setLang, t: s => (lang === 'en' ? (tr(s) ?? s) : s) };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
