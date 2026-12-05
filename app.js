/* GSMP-KC: ระบบเอกสารห้องเรียนพิเศษวิทย์–คณิต โรงเรียนกุดชุมวิทยาคม */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const H = { // หัวคอลัมน์ในชีต
  code: 'รหัส', level: 'ระดับ', year: 'ปีการศึกษา', term: 'ภาคเรียน', no: 'กิจกรรมที่', name: 'ชื่อกิจกรรม',
  owner: 'ผู้รับผิดชอบ', budget: 'งบอนุมัติ (บาท)', used: 'ใช้จริงแล้ว (บาท)', held: 'กันไว้ (บาท)',
  left: 'คงเหลือ (บาท)', test: 'ทดสอบปี 2569', note: 'หมายเหตุ',
};
const PROJECT = lv => 'พัฒนาและส่งเสริมศักยภาพผู้เรียนของห้องเรียนพิเศษวิทยาศาสตร์และคณิตศาสตร์ ' + lv;
const STATUSES = ['ขออนุมัติ', 'อนุมัติแล้ว กันงบ', 'ยืมเงิน รอส่งใช้', 'ปิดรายการแล้ว', 'ยกเลิก'];

const S = { data: null, live: false, level: 'ม.ต้น', term: 2, onlyTest: true, act: null, items: [] };

// ---------- การตั้งค่าและการเชื่อมชีต ----------
// โหมดทดลอง (?demo): ไม่เชื่อมชีต ไม่ต้องล็อกอิน ไม่บันทึกข้อมูล รายชื่อนักเรียนเป็นชื่อสมมติ
const DEMO = /[?&]demo\b/.test(location.search);
const cfg = {
  get url() { if (DEMO) return ''; try { return localStorage.getItem('gsmp.url') || (window.GSMP && GSMP.url) || ''; } catch { return (window.GSMP && GSMP.url) || ''; } },
  get token() { try { return localStorage.getItem('gsmp.token') || ''; } catch { return ''; } },
  get user() { try { return JSON.parse(localStorage.getItem('gsmp.user') || 'null'); } catch { return null; } },
  saveLogin(token, user) { try { if (token) { localStorage.setItem('gsmp.token', token); localStorage.setItem('gsmp.user', JSON.stringify(user)); } else { localStorage.removeItem('gsmp.token'); localStorage.removeItem('gsmp.user'); } } catch {} },
  get key() { try { return localStorage.getItem('gsmp.key') || ''; } catch { return ''; } },
  get admin() { try { return localStorage.getItem('gsmp.admin') || ''; } catch { return ''; } },
  saveAdmin(v) { try { v ? localStorage.setItem('gsmp.admin', v) : localStorage.removeItem('gsmp.admin'); } catch {} },
  save(url) { try { url && url !== (window.GSMP && GSMP.url) ? localStorage.setItem('gsmp.url', url) : localStorage.removeItem('gsmp.url'); } catch {} },
};

async function api(method, payload) {
  if (!cfg.url) throw new Error('ยังไม่ได้ตั้งค่า URL ของบัญชีคุมงบ');
  let res;
  if (method === 'GET') {
    const q = new URLSearchParams({ what: 'public', ...(payload || {}) }); // สาธารณะ: ไม่ส่งรหัสใด ๆ
    res = await fetch(cfg.url + '?' + q.toString());
  } else {
    res = await fetch(cfg.url, { method: 'POST', body: JSON.stringify({ token: cfg.token, admin: cfg.admin || undefined, ...payload }) });
  }
  const j = await res.json();
  if (j.ok === false) throw new Error(j.error);
  return j;
}

async function load() {
  const conn = $('#conn');
  try {
    if (cfg.url) {
      S.user = null;
      if (cfg.token) {
        try { const d = await api('POST', { action: 'data' }); S.user = d.user || cfg.user; S.data = d; }
        catch (e) { if (/เข้าสู่ระบบ|บัตรผ่าน|ไม่พบชื่อ/.test(e.message)) cfg.saveLogin(''); else throw e; }
      }
      if (!S.user) S.data = await api('GET');
      S.live = true;
      if (!S.data.estimates) S.data.estimates = (await (await fetch('data/base.json')).json()).estimates || [];
      conn.textContent = S.user ? S.user.name : 'ดูได้ทุกคน · ขอใช้ต้องเข้าสู่ระบบ';
      conn.className = S.user ? 'pill ok' : 'pill';
    } else throw new Error('offline');
  } catch (e) {
    S.data = await (await fetch('data/base.json')).json();
    S.live = false; S.user = null;
    conn.textContent = DEMO ? 'โหมดทดลอง · ไม่บันทึกข้อมูล' : e.message === 'offline' ? 'ใช้ข้อมูลตั้งต้น (ยังไม่เชื่อมชีต)' : 'เชื่อมชีตไม่ได้: ' + e.message;
    conn.className = 'pill';
  }
  renderUser();
  renderActing();
  renderActs();
  renderLedger();
  renderCal();
}
// S.auth = เชื่อมชีตและเข้าสู่ระบบแล้ว (บันทึกลงบัญชีคุมได้)
Object.defineProperty(S, 'auth', { get() { return S.live && !!S.user; } });

// ---------- เข้าสู่ระบบ (ครูห้องเรียนพิเศษ) ----------
function renderUser() {
  const b = $('#login-btn');
  b.hidden = !cfg.url;
  b.textContent = S.user ? 'ออกจากระบบ' : 'เข้าสู่ระบบ';
  const sel = $('#l-name');
  const ts = (S.data.teachers || []).filter(t => t['ชื่อ-สกุล']);
  sel.innerHTML = '<option value="">— เลือกชื่อ —</option>' + ['ม.ต้น', 'ม.ปลาย'].map(lv => `<optgroup label="ห้องเรียนพิเศษ ${lv}">` +
    ts.filter(t => t['ระดับที่สังกัด'] === lv).map(t => `<option data-has="${t.hasPin === false ? 0 : 1}">${esc(t['ชื่อ-สกุล'])}</option>`).join('') + '</optgroup>').join('');
  try { const last = localStorage.getItem('gsmp.lastName'); if (last) sel.value = last; } catch {}
  loginMode();
  $('#pin-card').hidden = !S.user;
  // แท็บตั้งค่าเห็นเฉพาะผู้ล็อกอินแล้ว (หรือเปิดด้วย ?setup เพื่อใส่ URL ครั้งแรก)
  const setup = /[?&]setup\b/.test(location.search) || !cfg.url;
  $('[data-view=settings]').hidden = DEMO || !(S.user || setup);
  $('#url-card').hidden = !setup && !!(window.GSMP && GSMP.url);
  $('#admin-wrap').hidden = !S.user;
  if (!S.user && !setup && !$('#view-settings').hidden) show('acts');
}
function loginMode() {
  const o = $('#l-name').selectedOptions[0];
  const first = !!o && o.dataset.has === '0';
  $('#l-pin2-wrap').hidden = !first;
  $('#l-pin-label').firstChild.textContent = first ? 'ตั้ง PIN ใหม่ (ตัวเลข 6 หลัก) ' : 'PIN ';
  $('#l-note').textContent = first ? 'เข้าใช้ครั้งแรก: ตั้ง PIN ของตัวเอง 6 หลัก จำไว้ใช้ครั้งต่อไป ไม่มีใครเห็น PIN นี้ รวมถึงผู้ดูแล' : '';
}
function showLogin(next) {
  S.afterLogin = next || null;
  $('#l-pin').value = $('#l-pin2').value = ''; $('#l-msg').textContent = '';
  show('login');
}
async function doLogin() {
  const name = $('#l-name').value, pin = $('#l-pin').value.trim(), m = $('#l-msg');
  const first = !$('#l-pin2-wrap').hidden;
  m.className = 'note warn';
  if (!name) { m.textContent = 'เลือกชื่อก่อน'; return; }
  if (!/^\d{6}$/.test(pin)) { m.textContent = 'PIN เป็นตัวเลข 6 หลัก'; return; }
  if (first && pin !== $('#l-pin2').value.trim()) { m.textContent = 'PIN สองช่องไม่ตรงกัน'; return; }
  m.className = 'note'; m.textContent = 'กำลังเข้าสู่ระบบ...';
  try {
    const r = await api('POST', { action: 'login', name, pin });
    cfg.saveLogin(r.token, r.user);
    try { localStorage.setItem('gsmp.lastName', name); } catch {}
    await load();
    const next = S.afterLogin; S.afterLogin = null;
    if (next) openSet(next); else show('acts');
  } catch (e) { m.className = 'note warn'; m.textContent = e.message; }
}
async function changePin() {
  const m = $('#cp-msg'), old = $('#cp-old').value.trim(), nw = $('#cp-new').value.trim();
  m.className = 'note warn';
  if (!/^\d{6}$/.test(nw)) { m.textContent = 'PIN ใหม่ต้องเป็นตัวเลข 6 หลัก'; return; }
  if (nw !== $('#cp-new2').value.trim()) { m.textContent = 'PIN ใหม่สองช่องไม่ตรงกัน'; return; }
  try {
    const r = await api('POST', { action: 'login', name: S.user.name, pin: old, newPin: nw });
    cfg.saveLogin(r.token, r.user);
    $('#cp-old').value = $('#cp-new').value = $('#cp-new2').value = '';
    m.className = 'note ok'; m.textContent = 'เปลี่ยน PIN แล้ว';
  } catch (e) { m.textContent = e.message; }
}

// ---------- หน้า กิจกรรม ----------
function segment(el, opts, cur, onPick) {
  el.innerHTML = opts.map(o => `<button aria-pressed="${o.v === cur}" class="${o.v === cur ? 'on' : ''}" data-v="${esc(o.v)}">${esc(o.t)}</button>`).join('');
  $$('button', el).forEach(b => b.onclick = () => onPick(b.dataset.v));
}

function num(v) { return typeof v === 'number' ? v : Number(String(v).replace(/[^\d.]/g, '')) || 0; }

function renderActs() {
  segment($('#seg-level'), [{ v: 'ม.ต้น', t: 'ห้องเรียนพิเศษ ม.ต้น' }, { v: 'ม.ปลาย', t: 'ห้องเรียนพิเศษ ม.ปลาย' }], S.level, v => { S.level = v; renderActs(); });
  segment($('#seg-term'), [{ v: '1', t: 'ภาคเรียนที่ 1' }, { v: '2', t: 'ภาคเรียนที่ 2' }], String(S.term), v => { S.term = +v; renderActs(); });
  $('#only-test').checked = S.onlyTest;
  const list = (S.data.activities || []).filter(a => a[H.level] === S.level
    && (S.onlyTest ? a[H.test] === 'ใช้' : String(a[H.term]) === String(S.term)));
  $('#act-list').innerHTML = list.length ? list.map(a => {
    const b = num(a[H.budget]), u = num(a[H.used]), h = num(a[H.held]);
    const has = String(a[H.budget]).trim() !== '';
    return `<article class="card act">
      <div class="row between"><span class="muted small">${esc(a[H.code])} · ภาคเรียนที่ ${esc(a[H.term])}</span>
      <span class="tag ${has ? '' : 'warn'}">${has ? 'พร้อมเบิก' : 'รอตรวจงบ'}</span></div>
      <h3>${esc(a[H.name])}</h3>
      <div class="muted small">ผู้รับผิดชอบ: ${esc(a[H.owner] || '-')}</div>
      <div class="kv"><span>งบ</span><b>${has ? Thai.money(b) : '-'}</b></div>
      <div class="bar"><i style="width:${has && b ? Math.min(100, u / b * 100) : 0}%"></i><i class="h" style="width:${has && b ? Math.min(100, h / b * 100) : 0}%"></i></div>
      <div class="kv"><span>คงเหลือ</span><b>${has ? Thai.money(b - u - h) : '-'}</b></div>
      ${a[H.note] ? `<div class="muted small">${esc(a[H.note])}</div>` : ''}
      <button class="btn" data-set="${esc(a[H.code])}">ทำเอกสารทั้งชุด</button>
    </article>`;
  }).join('') : '<div class="empty card">ไม่มีกิจกรรมในตัวเลือกนี้</div>';
  $$('[data-set]').forEach(b => b.onclick = () => openSet(b.dataset.set));
  $$('[data-travel]').forEach(b => b.onclick = () => openTravel(b.dataset.travel));
  $$('[data-student]').forEach(b => b.onclick = () => openStudent(b.dataset.student));
}

// ---------- หน้า ฟอร์ม ----------
function teacherOptions(sel) {
  const t = (S.data.teachers || []).map(x => x['ชื่อ-สกุล']);
  return '<option value="">— เว้นว่าง —</option>' + t.map(n => `<option ${n === sel ? 'selected' : ''}>${esc(n)}</option>`).join('');
}
function signer(role) {
  const s = (S.data.signers || []).find(x => x['บทบาท'] === role);
  return s ? s['ชื่อ'] : '';
}
// ผู้ลงนามแทนผู้อำนวยการ (รักษาราชการแทน) เลือกได้ในหน้าออกเอกสาร
const DIR_TITLE = 'ผู้อำนวยการโรงเรียนกุดชุมวิทยาคม';
function dirName() { const v = $('#c-acting') ? $('#c-acting').value : ''; return v ? signer(v) : signer('ผู้อำนวยการ'); }
function dirTitle() { const v = $('#c-acting') ? $('#c-acting').value : ''; return v ? `รองผู้อำนวยการโรงเรียนกุดชุมวิทยาคม\nรักษาราชการแทน ${DIR_TITLE}` : DIR_TITLE; }
function renderActing() {
  const sel = $('#c-acting'); if (!sel) return;
  const vps = (S.data.signers || []).filter(x => /^รองผู้อำนวยการกลุ่ม/.test(x['บทบาท']) && x['ชื่อ']);
  sel.innerHTML = `<option value="">${esc(signer('ผู้อำนวยการ') || 'ผู้อำนวยการ')} (ผู้อำนวยการลงนามเอง)</option>` + vps.map(x => `<option value="${esc(x['บทบาท'])}">${esc(x['ชื่อ'])} · ${esc(x['บทบาท'])} (รักษาราชการแทน)</option>`).join('');
}

function openForm(code) {
  const a = S.data.activities.find(x => x[H.code] === code);
  S.act = a;
  S.items = [{ name: '', amount: '', note: '' }];
  const lv = a[H.level];
  $('#form-head').innerHTML = `<div class="muted small">${esc(PROJECT(lv))} · ภาคเรียนที่ ${esc(a[H.term])}/${esc(a[H.year])}</div>
    <h1>${esc(a[H.name])}</h1><div class="muted">ผู้รับผิดชอบกิจกรรม (ผู้ขอ): ${esc(a[H.owner])}</div>`;
  $('#f-unit').value = 'ห้องเรียนพิเศษวิทยาศาสตร์ คณิตศาสตร์ ' + lv;
  $('#f-date').valueAsDate = new Date();
  const vps = (S.data.signers || []).filter(x => String(x['บทบาท']).startsWith('รองผู้อำนวยการกลุ่มบริหาร'));
  $('#f-vp').innerHTML = vps.map(x => `<option value="${esc(x['บทบาท'])}" ${x['บทบาท'].endsWith('วิชาการ') ? 'selected' : ''}>${esc(x['ชื่อ'])} (${esc(x['บทบาท'].replace('รองผู้อำนวยการกลุ่มบริหาร', ''))})</option>`).join('');
  ['checker1', 'checker2', 'checker3'].forEach(id => $('#f-' + id).innerHTML = teacherOptions(''));
  $('#f-plan_used').value = usedOf(a);
  $('#f-act_start').value = ''; $('#f-act_end').value = ''; $('#f-place').value = '';
  initLoan('f', a, 30);
  actChanged();
  renderEst(a);
  $('#f-record').checked = S.auth;
  $('#f-record').disabled = !S.auth;
  $('#gen-msg').textContent = '';
  renderItems();
  show('form');
}

// วันที่ดำเนินการจากปฏิทิน -> ข้อความในบันทึก + ภาคเรียน
function actChanged() {
  const s0 = $('#f-act_start').value, e0 = $('#f-act_end').value;
  $('#f-act_text').textContent = s0 ? 'ข้อความในบันทึก: วันที่ ' + rangeText(s0, e0 || s0) : 'ยังไม่ได้เลือกวันที่ (ในบันทึกจะเว้นเป็นจุดไว้)';
  const t = termOf(s0 || $('#f-date').value); $('#f-term').value = t.term; $('#f-acad').value = t.year;
}

// ประมาณการตามเล่มโครงการ (ดูเทียบอย่างเดียว)
function renderEst(a) {
  const rows = (S.data.estimates || []).filter(r => r['รหัส'] === a[H.code]);
  const box = $('#est-box');
  if (!rows.length) { box.innerHTML = '<div class="est muted">ยังไม่มีประมาณการตามเล่มโครงการของกิจกรรมนี้ (เพิ่มได้ในแท็บ "ประมาณการโครงการ" ของชีต)</div>'; return; }
  const sum = rows.reduce((x, r) => x + num(r['จำนวนเงิน (บาท)']), 0);
  let cls = '';
  const body = rows.map(r => {
    const head = r['ระดับชั้น'] !== cls ? (cls = r['ระดับชั้น'], `<tr><th colspan="3">ระดับชั้น ${esc(cls)}</th></tr>`) : '';
    const q = r['จำนวน'] !== '' && r['จำนวน'] != null ? ` (${r['จำนวน']} ${esc(r['หน่วย'] || '')} × ${Thai.money(num(r['ราคาต่อหน่วย']))} บาท)` : '';
    return head + `<tr><td>${esc(r['ลำดับ'])}</td><td>${esc(r['รายการ'])}${q}</td><td class="r">${Thai.money(num(r['จำนวนเงิน (บาท)']))}</td></tr>`;
  }).join('');
  const book = String(a[H.budget]).trim() === '' ? sum : num(a[H.budget]);
  const diff = Math.abs(book - sum) >= 1 ? ` · ผลรวมรายการ ${Thai.money(sum)} บาท (ต่างจากงบในเล่มเพราะปัดเศษ/ตัวเลขในเล่ม)` : '';
  box.innerHTML = `<details class="est" open><summary>ประมาณการในเล่มโครงการ · งบ ${Thai.money(book)} บาท (ดูเทียบ ไม่ได้ใส่ลงเอกสาร)${diff}</summary><table>${body}</table></details>`;
}

const amountOf = it => it.subs && it.subs.length ? it.subs.reduce((x, u) => x + (Number(String(u.qty).replace(/,/g, '')) || 0) * (Number(String(u.price).replace(/,/g, '')) || 0), 0) : (Number(String(it.amount).replace(/,/g, '')) || 0);

function renderItems() {
  const rowsHtml = S.items.map((it, i) => {
    const has = it.subs && it.subs.length;
    const main = `<tr>
    <td>${i + 1}</td>
    <td><input data-i="${i}" data-k="name" value="${esc(it.name)}" placeholder="เช่น ค่าอาหารและอาหารว่าง (30 คน × 120 บาท)"></td>
    <td><input data-i="${i}" data-k="amount" value="${has ? Thai.money(amountOf(it)) : esc(it.amount)}" inputmode="decimal" class="r" ${has ? 'readonly title="ยอดรวมจากรายการย่อย"' : ''}></td>
    <td><input data-i="${i}" data-k="note" value="${esc(it.note)}"></td>
    <td style="white-space:nowrap"><button class="link" data-split="${i}">${has ? 'เพิ่มรายการย่อย' : 'แจกแจงรายการ'}</button> · <button class="link" data-del="${i}" aria-label="ลบรายการที่ ${i + 1}">ลบ</button></td></tr>`;
    const subs = (it.subs || []).map((u, j) => `<tr class="sub"><td></td><td colspan="4"><div class="sub-grid">
      <input data-si="${i}" data-sj="${j}" data-sk="name" value="${esc(u.name)}" placeholder="- ชื่อวัสดุ เช่น กระดาษ A4" aria-label="ชื่อรายการย่อย">
      <input data-si="${i}" data-sj="${j}" data-sk="qty" value="${esc(u.qty)}" inputmode="decimal" class="r" placeholder="จำนวน" aria-label="จำนวน">
      <input data-si="${i}" data-sj="${j}" data-sk="unit" value="${esc(u.unit)}" placeholder="หน่วย" aria-label="หน่วย">
      <input data-si="${i}" data-sj="${j}" data-sk="price" value="${esc(u.price)}" inputmode="decimal" class="r" placeholder="บาท/หน่วย" aria-label="ราคาต่อหน่วย">
      <span class="r" data-sline="${i}-${j}">${Thai.money((Number(String(u.qty).replace(/,/g, '')) || 0) * (Number(String(u.price).replace(/,/g, '')) || 0))}</span>
      <button class="link" data-sdel="${i}-${j}">ลบ</button></div></td></tr>`).join('');
    return main + subs;
  }).join('');
  $('#items tbody').innerHTML = rowsHtml;
  $$('#items input[data-k]').forEach(inp => inp.oninput = () => { S.items[inp.dataset.i][inp.dataset.k] = inp.value; updateTotal(); });
  $$('#items input[data-sk]').forEach(inp => inp.oninput = () => {
    const it = S.items[inp.dataset.si], u = it.subs[inp.dataset.sj];
    u[inp.dataset.sk] = inp.value;
    $(`[data-sline="${inp.dataset.si}-${inp.dataset.sj}"]`).textContent = Thai.money((Number(String(u.qty).replace(/,/g, '')) || 0) * (Number(String(u.price).replace(/,/g, '')) || 0));
    $(`#items input[data-i="${inp.dataset.si}"][data-k="amount"]`).value = Thai.money(amountOf(it));
    updateTotal();
  });
  $$('[data-split]').forEach(b => b.onclick = () => { const it = S.items[+b.dataset.split]; (it.subs = it.subs || []).push({ name: '', qty: '', unit: '', price: '' }); renderItems(); });
  $$('[data-sdel]').forEach(b => b.onclick = () => { const [i, j] = b.dataset.sdel.split('-').map(Number); S.items[i].subs.splice(j, 1); renderItems(); });
  $$('[data-del]').forEach(b => b.onclick = () => { S.items.splice(+b.dataset.del, 1); if (!S.items.length) S.items.push({ name: '', amount: '', note: '' }); renderItems(); });
  updateTotal();
}

function total() { return S.items.reduce((s, it) => s + amountOf(it), 0); }

function updateTotal() {
  const t = total(), a = S.act;
  $('#items-total').textContent = Thai.money(t);
  $('#items-text').textContent = t ? '(' + Thai.bahtText(t) + ')' : '';
  const box = $('#budget-check');
  if (String(a[H.budget]).trim() === '') {
    box.className = 'note warn'; box.textContent = 'กิจกรรมนี้ยังไม่มียอดงบในบัญชีคุมงบ ระบบตรวจไม่ได้ว่างบพอหรือไม่';
    return;
  }
  const left = num(a[H.budget]) - num(a[H.used]) - num(a[H.held]);
  if (t > left) {
    box.className = 'note warn';
    box.textContent = `ยอดที่ขอ ${Thai.money(t)} บาท เกินคงเหลือ ${Thai.money(left)} บาท (ขาด ${Thai.money(t - left)} บาท) ต้องทำบันทึกขออนุมัติใช้เงินโครงการอื่นเพิ่ม`;
  } else {
    box.className = 'note ok';
    box.textContent = `คงเหลือ ${Thai.money(left)} บาท · หลังขอครั้งนี้เหลือ ${Thai.money(left - t)} บาท`;
  }
}

// ยอด "ใช้ไปแล้ว" ตั้งต้นจากบัญชีคุม (ปิดรายการแล้ว + กันไว้) ผู้ใช้แก้ได้
// ภาคเรียนตามวันที่ขอใช้: พ.ค.–ต.ค. = ภาคเรียนที่ 1, พ.ย.–เม.ย. = ภาคเรียนที่ 2 (ปีการศึกษาเริ่ม พ.ค.)
function termOf(v) {
  const d = v ? new Date(v) : new Date(), m = d.getMonth() + 1, be = d.getFullYear() + 543;
  return m >= 5 && m <= 10 ? { term: '1', year: String(be) } : { term: '2', year: String(m >= 11 ? be : be - 1) };
}
// ยอดใช้ไปแล้วของกิจกรรม (จากบัญชีคุมรายห้อง + รายการในระบบ) ใช้เติมช่อง "ใช้ไปแล้ว" ในบันทึกขอใช้
function usedOf(a) { return budgetOf(a) > 0 ? String(usesOf(a[H.code]).reduce((z, u) => z + u.amount, 0)) : ''; }

// ข้อมูลบันทึกขออนุญาตดำเนินกิจกรรม (ใช้ทั้งหน้าขออนุญาตและหน้าไปราชการ)
function approvalData(a, items, o) {
  const lv = a[H.level], d = Thai.thDate(o.date || new Date()), t = items.reduce((x, it) => x + amountOf(it), 0);
  const dots = '..................................................';
  const nm = v => Number(String(v ?? '').replace(/,/g, '')) || 0;
  const rows = items.flatMap((it, i) => [
    { no: String(i + 1), name: it.name, amount: Thai.money(amountOf(it)), note: it.note || '' },
    ...(it.subs || []).filter(u => u.name).map(u => ({ no: '', name: `- ${u.name}${u.qty ? ` ${u.qty} ${u.unit || ''} × ${Thai.money(nm(u.price))} บาท` : ''}`, amount: Thai.money(nm(u.qty) * nm(u.price)), note: '' })),
  ]);
  while (rows.length < 15) rows.push({ no: '', name: '', amount: '', note: '' });
  const noBudget = !(budgetOf(a) > 0);
  const used = String(o.used ?? '').trim();
  const ck = v => v ? ' ' + v : dots;
  return {
    admin_group: o.admin_group || 'วิชาการ', unit: o.unit || 'ห้องเรียนพิเศษวิทยาศาสตร์ คณิตศาสตร์ ' + lv,
    doc_no: o.doc_no || '........', doc_year: d.year, day: d.day, month: d.month, year: d.year,
    program: 'วิทยาศาสตร์ คณิตศาสตร์ ' + lv, project: PROJECT(lv), activity: a[H.name], subject_extra: o.subjectExtra || '',
    budget_year: o.budget_year || '2569', act_date: o.act_date || '..............................',
    term: o.term || String(a[H.term]), academic_year: o.acadYear || String(a[H.year]), amount: Thai.money(t),
    owner_name: a[H.owner], vp_name: signer(o.vpRole), vp_group: o.vpRole.replace('รองผู้อำนวยการกลุ่มบริหาร', ''),
    plan_allocated: noBudget ? '..........' : Thai.money(budgetOf(a)),
    plan_used: used === '' ? '..........' : Thai.money(num(used)),
    sig_plan: signer('หัวหน้างานนโยบายและแผน'), sig_finance: signer('เจ้าหน้าที่การเงิน'),
    sig_vp_budget: signer('รองผู้อำนวยการกลุ่มบริหารงบประมาณ'), sig_director: dirName(),
    sig_supply: signer('เจ้าหน้าที่พัสดุ'), director_title: dirTitle(),
    checker1: ck(o.checkers?.[0]), checker2: ck(o.checkers?.[1]), checker3: ck(o.checkers?.[2]),
    items: rows, total: Thai.money(t),
  };
}

async function genApproval(extra = []) {
  const a = S.act, msg = $('#gen-msg');
  const items = [...S.items.filter(it => it.name || it.amount), ...extra];
  if (!items.length) { msg.className = 'note warn'; msg.textContent = 'กรุณาใส่รายการค่าใช้จ่ายอย่างน้อย 1 รายการ'; return; }
  const t = items.reduce((z, it) => z + amountOf(it), 0);
  const d = Thai.thDate($('#f-date').value || new Date());
  const data = approvalData(a, items, {
    date: $('#f-date').value, admin_group: $('#f-admin_group').value, unit: $('#f-unit').value, doc_no: $('#f-doc_no').value,
    budget_year: $('#f-budget_year').value, act_date: $('#f-act_start').value ? rangeText($('#f-act_start').value, $('#f-act_end').value || $('#f-act_start').value) : '', term: $('#f-term').value, acadYear: $('#f-acad').value, vpRole: $('#f-vp').value, used: $('#f-plan_used').value,
    checkers: [$('#f-checker1').value, $('#f-checker2').value, $('#f-checker3').value],
  });
  try {
    const blob = await fillDocx('templates/approval.docx', data);
    download(blob, `ขออนุญาตดำเนินกิจกรรม-${a[H.code]}-${a[H.name]}.docx`.replace(/[^\p{L}\p{M}\p{N}\s._-]/gu, ''));
    msg.className = 'note ok'; msg.textContent = 'ดาวน์โหลดเอกสารแล้ว';
    if ($('#f-loan').checked) {
      const s0 = $('#f-act_start').value, e0 = $('#f-act_end').value || s0;
      const lt = await genLoan('f', a, items, { date: $('#f-date').value, purpose: 'ดำเนินกิจกรรม' + a[H.name], purposeShort: 'จัดกิจกรรม' + a[H.name], acad: $('#f-acad').value,
        when: s0 ? (s0 === e0 ? 'ในวันที่ ' : 'ระหว่างวันที่ ') + rangeText(s0, e0) : '', place: $('#f-place').value, tag: s0 || $('#f-date').value });
      msg.textContent += lt ? ` · ใบยืม ${Thai.money(lt)} บาท` : ' · ไม่มีรายการที่ต้องยืม';
    }
    if (!S.auth && $('#f-act_start').value) addLocalEvent({ code: a[H.code], title: a[H.name], start: $('#f-act_start').value, end: $('#f-act_end').value || $('#f-act_start').value, place: $('#f-place').value, kind: 'กิจกรรม' });
    if ($('#f-record').checked && S.auth) {
      const r = await api('POST', { action: 'addPayment', row: {
        year: d.year, activity: a[H.code], date: $('#f-date').value, title: 'ขออนุญาตดำเนินกิจกรรม ' + a[H.name],
        requester: a[H.owner], amount: t, borrow: 'ไม่ยืม', status: 'ขออนุมัติ', rooms: roomsFor(a[H.code]), term: String(a[H.term]),
        start: $('#f-act_start').value, end: $('#f-act_end').value || $('#f-act_start').value, place: $('#f-place').value, kind: 'กิจกรรม',
      } });
      msg.textContent += ` · บันทึกลงบัญชีคุมงบแล้ว (เลขที่รายการ ${r.id})`;
      await load();
    }
  } catch (e) {
    msg.className = 'note warn'; msg.textContent = 'ออกเอกสารไม่สำเร็จ: ' + e.message;
  }
}

// เติมแม่แบบ .docx (ข้อความไทยทุกช่องแทรกตัวแบ่งคำให้ Word ตัดบรรทัดถูก)
async function fillDocx(path, data) {
  const buf = await (await fetch(path)).arrayBuffer();
  const prep = v => typeof v === 'boolean' ? v : Array.isArray(v) ? v.map(prep) : (v && typeof v === 'object') ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, prep(x)])) : Thai.breakThai(Thai.arabic(v));
  const doc = new window.docxtemplater(new PizZip(buf), { paragraphLoop: true, linebreaks: true, nullGetter: () => '' });
  doc.render(prep(data));
  return doc.getZip().generate({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
}

function download(blob, name) {
  if (S.collect) { S.collect.push({ blob, name }); return; } // โหมดออกทั้งชุด: เก็บไว้รวมเป็นไฟล์เดียว
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}


// ---------- รายงานการเดินทางไปราชการ (แบบ 8708 + ใบสำคัญรับเงินนักเรียน) ----------
async function reportBlobs() {
  const a = S.act, x = travelNums(), people = S.people.filter(p => p.name), req = $('#t-req').value;
  const V = '✓', B0 = ' ', car = $('#t-car').value, m = v => v ? Thai.money(v) : '-';
  const d = Thai.thDate(new Date());
  const borrower = $('#t-borrower').value || req;
  // เบี้ยเลี้ยงนักเรียน (แจกเงินสด) + ค่าลงทะเบียน รวมใน "ค่าใช้จ่ายอื่น" ของครูผู้ยืม
  const cash = $('#t-f_mode').value === 'cash' && x.fTotal > 0;
  const other = x.rTotal + (cash ? x.fTotal : 0);
  const oDesc = [cash ? `เบี้ยเลี้ยงนักเรียน ${x.students} คน × ${Thai.money(x.fRate)} บาท` : '', x.rTotal ? 'ค่าลงทะเบียน (ใบเสร็จจากผู้จัด)' : ''].filter(Boolean).join(' และ ') || '-';
  // แบ่งรายคน: เบี้ยเลี้ยงตามสิทธิ์ · ค่าที่พักเฉลี่ยทุกคน · ค่าน้ำมันลงที่ผู้ขอ · ค่าใช้จ่ายอื่นลงที่ผู้ยืม
  const hEach = people.length ? Math.floor(x.hTotal / people.length) : 0, hRest = x.hTotal - hEach * people.length;
  const otherAt = people.some(p => p.name === borrower) ? borrower : req;
  const rows = people.map((p, i) => {
    const av = p.allow ? x.aDays * x.aRate : 0, hv = hEach + (i === 0 ? hRest : 0), tv = p.name === req ? x.tTotal : 0, ov = p.name === otherAt ? other : 0;
    return { no: String(i + 1), name: p.name, position: p.position, a: m(av), h: m(hv), t: m(tv), o: m(ov), sum: m(av + hv + tv + ov), note: p.allow ? `${Thai.money(x.aRate)}×${x.aDays} วัน` : '' };
  });
  const total = x.aTotal + x.hTotal + x.tTotal + other;
  const chunk = (arr, n) => arr.length ? Array.from({ length: Math.ceil(arr.length / n) }, (_, i) => arr.slice(i * n, i * n + n)) : [[]];
  const pages = chunk(rows, 20).map((rs, i, all) => {
    return { brk: i > 0, last: i === all.length - 1, rows: rs, ta: m(x.aTotal), th: m(x.hTotal), tt: m(x.tTotal), to: m(other), total: Thai.money(total) };
  });
  const others = people.filter(p => p.name !== req);
  const s0 = $('#t-start').value, e0 = $('#t-end').value || s0;
  // สัญญายืมที่ใช้ในรายงาน: ใบยืมที่มีค่าใช้จ่ายไปราชการ (ปกติคือใบยืมแหล่งเงินไปราชการ)
  const TL = (S.loans || {}).t || (S.loans || {}).f;
  const common = {
    loan_no: (TL && rpVal(TL.pre, 'no')) || '....................', loan_date: (TL && rpVal(TL.pre, 'date')) || '....................',
    borrower, borrower_pos: $('#t-borrower_pos').value || 'ครู', loan_total: TL ? Thai.money(TL.total) : '....................',
    day: d.day, month: d.month, year: d.year, req_name: req, req_pos: $('#t-req_pos').value,
    project: PROJECT(a[H.level]), activity: a[H.name], unit: 'ห้องเรียนพิเศษวิทยาศาสตร์ คณิตศาสตร์ ' + a[H.level],
    date_line: s0 === e0 ? `วันที่ ${oneDate(s0)}` : `วันที่ ${oneDate(s0)} ถึงวันที่ ${oneDate(e0)}`,
    date_only: s0 === e0 ? oneDate(s0) : `${oneDate(s0)} ถึงวันที่ ${oneDate(e0)}`,
  };
  const data = { ...common,
    order_no: $('#t-order_no').value || '....................', order_date: $('#t-order_date').value || '..............................', req_rank: $('#t-rank').value || '-',
    companions_text: others.length ? others.map(p => p.name).join(', ') + (x.students ? ` และนักเรียน จำนวน ${x.students} คน` : '') : (x.students ? `นักเรียน จำนวน ${x.students} คน` : '-'),
    subject: $('#t-subject').value, place: $('#t-place').value || '..............................',
    c_home: $('#t-from').value === 'home' ? V : B0, c_office: $('#t-from').value === 'office' ? V : B0,
    start_text: oneDate(s0), end_text: oneDate(e0), leave_time: $('#t-leave_time').value || $('#t-go_time').value || '..........', back_time: $('#t-back_time').value || '..........',
    days: String(x.days || '..........'), hours: '-', c_self: people.length > 1 ? B0 : V, c_group: people.length > 1 ? V : B0,
    a_days: String(x.aDays), a_n: String(x.aN), a_total: m(x.aTotal), h_nights: x.hN ? String(x.hN) : '-', h_total: m(x.hTotal),
    c_own: car === 'own' ? V : B0, c_gov: car === 'gov' ? V : B0, plate: car === 'own' && $('#t-plate').value ? $('#t-plate').value : '..........', t_total: m(x.tTotal),
    o_desc: oDesc, o_total: m(other), total: Thai.money(total), total_text: Thai.bahtText(total), docs: '..........',
    sig_finance: signer('เจ้าหน้าที่การเงิน'), sig_vp_budget: signer('รองผู้อำนวยการกลุ่มบริหารงบประมาณ'), sig_director: dirName(), director_title: dirTitle(), remark: '',
    pages,
  };
  const blobs = [await fillDocx('templates/report.docx', data)], notes = ['รายงานไปราชการ (แบบ 8708 ส่วนที่ 1–2)'];
  if (cash) {
    // เอกสารแนบ 2 ใบสำคัญรับเงินนักเรียน แนบท้ายใบขวาง (ไม่ออกใบลงเวลา เพราะใช้แบบลงทะเบียนที่นักเรียนเซ็นแล้วแทน)
    const stl = parseStudents($('#t-stlist').value);
    const st = stl.length ? stl : Array.from({ length: x.students }, () => ({ name: '', cls: '' }));
    const list = st.map((s1, i) => ({ no: String(i + 1), name: s1.name, cls: s1.cls ? 'ม.' + s1.cls : '' }));
    const rpages = chunk(list.map(r1 => ({ ...r1, f: Thai.money(x.fRate), hh: '-', tt: '-', sum: Thai.money(x.fRate) })), 25)
      .map((rs, i, all) => ({ brk: i > 0, slast: i === all.length - 1, srows: rs, sf: Thai.money(x.fTotal), stotal: Thai.money(x.fTotal), stotal_text: Thai.bahtText(x.fTotal) }));
    blobs.push(await fillDocx('templates/report_st.docx', { ...common, st_count: String(st.length), rpages, apages: [], supervisor: borrower, owner: a[H.owner] }));
    notes.push(`เอกสารแนบ 2 ใบสำคัญรับเงินนักเรียน ${st.length} คน`);
  }
  return { blobs, notes };
}

// ---------- ใบยืม (บันทึกขออนุมัติยืมเงิน + สัญญายืม) ----------
// ค่าจ้างเหมาบริการรถโดยสารไม่อยู่ในใบยืม (จ่ายผ่านการจัดจ้าง)
const NOT_IN_LOAN = /จ้างเหมา\S*\s*บริการรถ|รถโดยสารไม่ประจำทาง/;
function initLoan(pre, a, days) {
  $(`#${pre}-loan`).checked = false;
  $(`#${pre}-borrower`).innerHTML = (S.data.teachers || []).map(x => x['ชื่อ-สกุล']).map(n => `<option ${n === a[H.owner] ? 'selected' : ''}>${esc(n)}</option>`).join('');
  $(`#${pre}-due_days`).value = String(days);
}
// อ้างคำสั่งในใบยืม: แข่งขัน/ค่าย = คำสั่งไปราชการ (งานบุคคล) · ในโรงเรียน = คำสั่งแต่งตั้ง/ดูแลนักเรียน · ไม่มีเลข = เว้นจุด
function orderRef() {
  const y = Thai.thDate(new Date()).year;
  if (S.mode === 'contest' || S.mode === 'camp') {
    const no = $('#t-order_no').value.trim(), dt = $('#t-order_date').value.trim();
    return ` ตามคำสั่งโรงเรียนกุดชุมวิทยาคม ที่ ${no || '........../' + y} ลงวันที่ ${dt || '..............................'}`;
  }
  const no = $('#s-order_no').value.trim();
  if (!no) return ` ตามคำสั่งโรงเรียนกุดชุมวิทยาคม ที่ ........../${y} ลงวันที่ ..............................`;
  const od = Thai.thDate($('#s-order_date').value || new Date());
  return ` ตามคำสั่งโรงเรียนกุดชุมวิทยาคม ที่ ${no} ลงวันที่ ${od.day} เดือน${od.month} พ.ศ. ${od.year}`;
}
async function genLoan(pre, a, items, o) {
  const list = items.filter(it => !NOT_IN_LOAN.test(it.name) && amountOf(it) > 0);
  if (!list.length) return null;
  const t = list.reduce((x, it) => x + amountOf(it), 0);
  const d = Thai.thDate(o.date || new Date());
  const rows = list.map((it, i) => { const v = amountOf(it); return { no: `${i + 1}. `, name: it.name, baht: Thai.money(Math.floor(v)), st: String(Math.round((v % 1) * 100)).padStart(2, '0') }; });
  while (rows.length < 6) rows.push({ no: '', name: '', baht: '', st: '' });
  const data = {
    order_ref: orderRef(),
    unit: 'กลุ่มบริหารวิชาการ งานห้องเรียนพิเศษวิทยาศาสตร์ คณิตศาสตร์ ' + a[H.level], doc_no: '......../' + d.year, day: d.day, month: d.month, year: d.year,
    purpose_short: 'เพื่อ' + o.purposeShort, purpose: o.purpose, academic_year: o.acad || String(a[H.year]), project: PROJECT(a[H.level]), activity: a[H.name],
    when: o.when || '', place: o.place || '..............................',
    total: Thai.money(Math.floor(t)), total_st: String(Math.round((t % 1) * 100)).padStart(2, '0'), total_text: Thai.bahtText(t),
    borrower: $(`#${pre}-borrower`).value, borrower_pos: $(`#${pre}-borrower_pos`).value, due_days: $(`#${pre}-due_days`).value || '..........', due_date: '..........................',
    sig_finance: signer('เจ้าหน้าที่การเงิน'), sig_vp_budget: signer('รองผู้อำนวยการกลุ่มบริหารงบประมาณ'), sig_director: dirName(), director_title: dirTitle(),
    items: rows,
  };
  download(await fillDocx('templates/loan.docx', data), safeName(`ใบยืม-${a[H.code]}-${o.tag}.docx`));
  (S.loans = S.loans || {})[pre] = { pre, act: a, items: list, total: t, borrower: data.borrower, pos: data.borrower_pos };
  return t;
}

// ---------- หน้า ไปราชการ ----------
const DRIVERS = [{ name: 'นายธนาพงษ์ พลเยี่ยม', position: 'พนักงานขับรถ' }, { name: 'นายสายันต์ ทับแสงแสง', position: 'พนักงานขับรถ' }];
const DEV_SRC = { 'ม.ต้น': 'ต1-13', 'ม.ปลาย': 'ป1-09' };
const VP_ACAD = () => ({ name: signer('รองผู้อำนวยการกลุ่มบริหารวิชาการ'), position: 'รองผู้อำนวยการโรงเรียน', allow: true });

function personPool() {
  const t = (S.data.teachers || []).map(x => ({ name: x['ชื่อ-สกุล'], position: 'ครู' }));
  const ex = (S.data.signers || []).filter(x => /^รองผู้อำนวยการ/.test(x['บทบาท'])).map(x => ({ name: x['ชื่อ'], position: 'รองผู้อำนวยการโรงเรียน' }));
  const seen = new Set();
  return [...ex, ...t, ...DRIVERS].filter(p => p.name && !seen.has(p.name) && seen.add(p.name));
}

function openTravel(code) {
  const a = S.data.activities.find(x => x[H.code] === code);
  S.act = a;
  const lv = a[H.level];
  $('#travel-head').innerHTML = `<div class="muted small">${esc(PROJECT(lv))}</div><h1>ไปราชการ · ${esc(a[H.name])}</h1>`;
  const pool = personPool();
  $('#t-req').innerHTML = pool.map(p => `<option ${p.name === a[H.owner] ? 'selected' : ''}>${esc(p.name)}</option>`).join('');
  $('#t-date').valueAsDate = new Date();
  $('#t-src').innerHTML = S.data.activities.map(x => `<option value="${esc(x[H.code])}" ${x[H.code] === DEV_SRC[lv] ? 'selected' : ''}>${esc(x[H.code])} ${esc(x[H.name])}</option>`).join('');
  S.people = [{ name: a[H.owner], position: 'ครู', allow: true }]; S.peopleCode = code;
  $('#t-stlist').value = S.stText[code] || '';
  initLoan('t', a, 15);
  { const n0 = parseStudents($('#t-stlist').value).length; if (n0) $('#t-students').value = String(n0); }
  srcChanged();
  $('#drivers').innerHTML = DRIVERS.map(d => `<option value="${esc(d.name)}">`).join('');
  $('#t-driver').value = ''; $('#t-car').value = 'gov'; $('#t-driver-wrap').hidden = $('#t-tp03').hidden = false;
  $('#t-night').checked = /ค้างคืน/.test(a[H.note] || '');
  applyNight();
  $('#t-record').checked = S.auth; $('#t-record').disabled = !S.auth;
  $('#travel-msg').textContent = '';
  show('travel');
}

// พนักงานขับรถ: ทราบชื่อหลังติดต่องานยานพาหนะ ใส่แล้วต่อท้ายรายชื่อผู้ไปราชการให้เอง
function setDriver() {
  S.people = S.people.filter(p => !p.driver);
  const name = $('#t-driver').value.trim();
  if (name) S.people.push({ name, position: 'พนักงานขับรถ', allow: true, driver: true });
  renderPeople();
}

function srcChanged() {
  const src = S.data.activities.find(x => x[H.code] === $('#t-src').value);
  $('#t-src_used').value = src ? usedOf(src) : '';
}

function applyNight() {
  const vp = VP_ACAD();
  S.people = S.people.filter(p => p.name !== vp.name);
  if ($('#t-night').checked && vp.name) S.people.unshift(vp);
  renderPeople();
}

function renderPeople() {
  const pool = personPool();
  $('#people tbody').innerHTML = S.people.map((p, i) => `<tr><td>${i + 1}</td>
    <td><input list="pool" data-pi="${i}" data-pk="name" value="${esc(p.name)}"></td>
    <td><input data-pi="${i}" data-pk="position" value="${esc(p.position)}"></td>
    <td><input type="checkbox" data-pi="${i}" data-pk="allow" ${p.allow ? 'checked' : ''} aria-label="เบิกเบี้ยเลี้ยง"></td>
    <td><button class="link" data-pdel="${i}">ลบ</button></td></tr>`).join('') +
    `<datalist id="pool">${pool.map(p => `<option value="${esc(p.name)}">`).join('')}</datalist>`;
  $$('#people input').forEach(inp => inp.oninput = inp.onchange = () => {
    const p = S.people[inp.dataset.pi];
    if (inp.dataset.pk === 'allow') p.allow = inp.checked; else p[inp.dataset.pk] = inp.value;
    if (inp.dataset.pk === 'name') { const m = pool.find(x => x.name === inp.value); if (m) { p.position = m.position; renderPeople(); return; } }
    travelCalc();
  });
  $$('[data-pdel]').forEach(b => b.onclick = () => { S.people.splice(+b.dataset.pdel, 1); renderPeople(); });
  travelCalc();
}

function dayCount() {
  const s = $('#t-start').value, e = $('#t-end').value;
  if (!s || !e) return 0;
  return Math.round((new Date(e) - new Date(s)) / 864e5) + 1;
}
const n = id => Number(String($(id).value).replace(/,/g, '')) || 0;
function rangeText(s, e) {
  if (!s) return '..............................';
  const a = Thai.thDate(s), b = Thai.thDate(e || s);
  if (s === e || !e) return `${a.day} เดือน${a.month} พ.ศ. ${a.year}`;
  if (a.month === b.month && a.year === b.year) return `${a.day}–${b.day} เดือน${a.month} พ.ศ. ${a.year}`;
  return `${a.day} เดือน${a.month} พ.ศ. ${a.year} ถึงวันที่ ${b.day} เดือน${b.month} พ.ศ. ${b.year}`;
}
function oneDate(s) { if (!s) return '..............................'; const a = Thai.thDate(s); return `${a.day} เดือน${a.month} พ.ศ. ${a.year}`; }

function travelNums() {
  const days = dayCount();
  if (!$('#t-a_days').value && days) $('#t-a_days').placeholder = String(days);
  if (n('#t-km')) $('#t-t_total').value = String(fuelCost());
  $('#t-t_total').readOnly = !!n('#t-km');
  const aDays = n('#t-a_days') || days, aN = S.people.filter(p => p.allow && p.name).length, aRate = n('#t-a_rate');
  const x = {
    days, aDays, aN, aRate, aTotal: aN * aDays * aRate, tTotal: n('#t-t_total'),
    hN: n('#t-h_nights'), hRate: n('#t-h_rate'), hRooms: n('#t-h_rooms'), students: n('#t-students'), fRate: n('#t-f_rate'), rTotal: n('#t-r_total'),
  };
  x.hTotal = x.hN * x.hRate * x.hRooms; x.fTotal = x.students * x.fRate;
  x.total = x.aTotal + x.tTotal + x.hTotal + x.fTotal + x.rTotal;
  return x;
}

function travelCalc() {
  const x = travelNums(), src = S.data.activities.find(a => a[H.code] === $('#t-src').value);
  let msg = `เบี้ยเลี้ยง ${x.aN} คน × ${x.aDays} วัน × ${Thai.money(x.aRate)} = ${Thai.money(x.aTotal)} บาท · รวมขอใช้ ${Thai.money(x.total)} บาท (${Thai.bahtText(x.total)})`;
  let warn = false;
  if (src && String(src[H.budget]).trim() !== '') {
    const left = num(src[H.budget]) - num($('#t-src_used').value);
    msg += ` · คงเหลือใน ${src[H.code]} ${Thai.money(left)} บาท`;
    if (x.total > left) { warn = true; msg += ` (เกิน ${Thai.money(x.total - left)} บาท ต้องขอใช้เงินโครงการอื่น)`; }
  }
  $('#t-sum').className = 'note ' + (warn ? 'warn' : 'ok'); $('#t-sum').textContent = msg;
}

async function genTravel(opt = {}) {
  const a = S.act, msg = $('#travel-msg'), x = travelNums();
  const people = S.people.filter(p => p.name);
  if (!$('#t-subject').value || !$('#t-start').value) { msg.className = 'note warn'; msg.textContent = 'กรุณากรอกเรื่องที่ไปราชการและวันเริ่ม'; return; }
  const d = Thai.thDate($('#t-date').value || new Date());
  const req = $('#t-req').value, V = '✓', B = ' ', car = $('#t-car').value;
  const dots = s => s || '..............................';
  const common = {
    doc_no: '......../......', doc_year: d.year, day: d.day, month: d.month, year: d.year,
    req_name: req, req_pos: $('#t-req_pos').value, req_group: $('#t-req_group').value,
    subject: $('#t-subject').value, place: dots($('#t-place').value),
    sig_director: dirName(), director_title: dirTitle(),
  };
  const reqData = { ...common,
    companions: String(Math.max(people.length - (people.some(p => p.name === req) ? 1 : 0), 0)),
    ref_no: $('#t-ref_no').value || '...............', ref_date: $('#t-ref_date').value || '..................................',
    trip_dates: rangeText($('#t-start').value, $('#t-end').value), days: String(x.days || ''),
    c_nofee: x.total ? B : V, c_fee: x.total ? V : B,
    c_trans: x.tTotal && car !== 'gov' ? V : B, c_fuel: x.tTotal && car === 'gov' ? V : B, c_allow: x.aTotal ? V : B,
    c_hotel: x.hTotal ? V : B, c_food: x.fTotal ? V : B, c_reg: x.rTotal ? V : B,
    c_govcar: car === 'gov' ? V : B, c_owncar: car === 'own' ? V : B, plate: car === 'own' && $('#t-plate').value ? $('#t-plate').value : '..........',
    c_other: car === 'none' ? V : B, other: car === 'none' ? dots($('#t-plate').value) : '..............................',
    sig_hr_head: signer('หัวหน้ากลุ่มบริหารงานบุคคล'), sig_hr_vp: signer('รองผู้อำนวยการกลุ่มบริหารงานบุคคล'),
    project: PROJECT(a[H.level]), activity: a[H.name],
    people: people.map((p, i) => ({ no: String(i + 1), name: p.name, position: p.position, note: '' })),
  };
  const m = v => v ? Thai.money(v) : '-';
  const stl = parseStudents($('#t-stlist').value);
  const stAtt = { has_students: stl.length > 0, st_title: 'บัญชีรายชื่อนักเรียนแนบท้ายบันทึก' , st_sub: `${$('#t-subject').value} จำนวน ${stl.length} คน`,
    students: stl.map((x, i) => ({ no: String(i + 1), sid: x.sid, name: x.name, cls: x.cls ? 'ม.' + x.cls : '' })) };
  Object.assign(reqData, stAtt, { st_title: 'บัญชีรายชื่อนักเรียนแนบท้ายบันทึกขออนุญาตไปราชการ', students_text: x.students ? ` และนักเรียน จำนวน ${x.students} คน ตามรายชื่อแนบ` : '' });
  const budData = { ...common, subject: ' ' + common.subject,
    party: `คณะครู จำนวน ${Math.max(people.length - (people.some(p => p.name === req) ? 1 : 0), 0)} คน` + (x.students ? ` และนักเรียน จำนวน ${x.students} คน ตามรายชื่อแนบ` : ''),
    ...stAtt, st_title: 'บัญชีรายชื่อนักเรียนแนบท้ายบันทึกขอใช้งบประมาณเพื่อไปราชการ',
    start_text: oneDate($('#t-start').value), end_text: oneDate($('#t-end').value || $('#t-start').value),
    a_n: String(x.aN), a_days: String(x.aDays), a_rate: Thai.money(x.aRate), a_total: m(x.aTotal),
    t_desc: fuelDesc(), t_total: m(x.tTotal),
    h_nights: x.hN ? String(x.hN) : '-', h_rate: m(x.hRate), h_rooms: x.hRooms ? String(x.hRooms) : '-', h_total: m(x.hTotal),
    f_n: x.students && x.fRate ? String(x.students) : '-', f_rate: m(x.fRate), f_total: m(x.fTotal), r_total: m(x.rTotal),
    total: Thai.money(x.total), total_text: Thai.bahtText(x.total),
    sig_finance: signer('เจ้าหน้าที่การเงิน'), sig_vp_budget: signer('รองผู้อำนวยการกลุ่มบริหารงบประมาณ'),
  };
  // ขออนุญาตดำเนินกิจกรรมของแหล่งเงิน (เช่น ป1-09) ตารางค่าใช้จ่ายมาจากตัวเลขด้านบน
  const src = S.data.activities.find(z => z[H.code] === $('#t-src').value);
  const items = [];
  if (x.aTotal) items.push({ name: `ค่าเบี้ยเลี้ยงครู (${x.aN} คน × ${x.aDays} วัน × ${Thai.money(x.aRate)} บาท)`, amount: x.aTotal });
  if (x.tTotal) items.push({ name: n('#t-km') ? `ค่าน้ำมันเชื้อเพลิงรถยนต์ราชการ (${Thai.money(n('#t-km'))} กม. × 2 × ${Thai.money(n('#t-km_rate'))} บาท) (ประมาณการ)` : ($('#t-t_desc').value || 'ค่าพาหนะ'), amount: x.tTotal });
  if (x.hTotal) items.push({ name: `ค่าที่พัก (${x.hRooms} ห้อง × ${x.hN} คืน × ${Thai.money(x.hRate)} บาท)`, amount: x.hTotal });
  if (x.fTotal) items.push({ name: `${$('#t-f_mode').value === 'cash' ? 'เบี้ยเลี้ยงนักเรียน' : 'ค่าอาหารและอาหารว่าง'} (${x.students} คน × ${Thai.money(x.fRate)} บาท)`, amount: x.fTotal });
  if (x.rTotal) items.push({ name: 'ค่าลงทะเบียน', amount: x.rTotal });
  // แข่งขัน: ค่าใช้จ่ายนักเรียน (อาหาร/ลงทะเบียน) ไปอยู่ในบันทึกขอใช้ของกิจกรรม · ถ้าแหล่งเงินคือกิจกรรมเดียวกัน รวมเป็นฉบับเดียว
  if (opt.teacherOnly) for (let i = items.length - 1; i >= 0; i--) if (/นักเรียน|ลงทะเบียน|อาหาร/.test(items[i].name)) items.splice(i, 1);
  S.travelItems = items.slice();
  const apData = src && items.length && !opt.skipSrcApproval ? approvalData(src, items, {
    date: $('#t-date').value, vpRole: 'รองผู้อำนวยการกลุ่มบริหารวิชาการ', used: $('#t-src_used').value, subjectExtra: ' (ค่าใช้จ่ายไปราชการ)',
    term: termOf($('#t-start').value).term, acadYear: termOf($('#t-start').value).year,
    act_date: rangeText($('#t-start').value, $('#t-end').value),
  }) : null;
  // ทป.03 ขอใช้รถยนต์ราชการ
  const pl = $('#t-place').value, am = (pl.match(/อำเภอ\s*(\S+)/) || [])[1], pv = (pl.match(/จังหวัด\s*(\S+)/) || [])[1];
  const sd = $('#t-start').value ? Thai.thDate($('#t-start').value) : null, ed = $('#t-end').value ? Thai.thDate($('#t-end').value) : null;
  const mode = $('#t-mode').value, nT = people.filter(p => p.name !== req && !/ขับรถ/.test(p.position)).length;
  const tpData = car === 'gov' ? { ...common,
    n_teacher: String(nT), n_student: String(n('#t-car_students')), n_other: $('#t-car_other').value || '-',
    place: pl.replace(/\s*อำเภอ.*$/, '') || '..............................', amphoe: am || '.................', province: pv || '.................',
    purpose: $('#t-subject').value, n_van: String(n('#t-van')), n_truck: String(n('#t-truck')), n_suv: String(n('#t-suv')),
    go_date: !sd ? '..........' : (ed && $('#t-end').value !== $('#t-start').value && sd.month === ed.month ? `${sd.day}–${ed.day} เดือน${sd.month} พ.ศ. ${sd.year}` : $('#t-end').value && $('#t-end').value !== $('#t-start').value ? `${sd.day} เดือน${sd.month} พ.ศ. ${sd.year} ถึง ${ed.day} เดือน${ed.month} พ.ศ. ${ed.year}` : `${sd.day} เดือน${sd.month} พ.ศ. ${sd.year}`),
    go_time: $('#t-go_time').value || '..........',
    m_one: mode === 'one' ? V : B, m_both: mode === 'both' ? V : B, m_stay: mode === 'stay' ? V : B,
    ref_yes: V, ref_no: B, because: 'ไปราชการตามโครงการ' + PROJECT(a[H.level]) + ' กิจกรรม' + a[H.name],
    phone: $('#t-phone').value || '..............................',
    sig_vehicle: signer('หัวหน้างานยานพาหนะ'), sig_vp_general: signer('รองผู้อำนวยการกลุ่มบริหารทั่วไป'),
  } : null;
  try {
    const tag = `${a[H.code]}-${$('#t-start').value}`;
    let k = 2;
    download(await fillDocx('templates/travel_request.docx', reqData), safeName(`2 งานบุคคล-ขออนุญาตไปราชการ-${tag}.docx`));
    download(await fillDocx('templates/travel_budget.docx', budData), safeName(`3 การเงิน-ขอใช้งบไปราชการ-${tag}.docx`));
    if (apData) { k++; download(await fillDocx('templates/approval.docx', apData), safeName(`1 ขออนุญาตดำเนินกิจกรรม-${src[H.code]}-ค่าไปราชการ-${tag}.docx`)); }
    if (tpData) { k++; download(await fillDocx('templates/tp03.docx', tpData), safeName(`4 งานยานพาหนะ-ทป03 ขอใช้รถราชการ-${tag}.docx`)); }
    if ($('#t-loan').checked && !opt.skipTravelLoan) {
      const s0 = $('#t-start').value, e0 = $('#t-end').value || s0;
      if (await genLoan('t', src || a, items, { date: $('#t-date').value, purpose: $('#t-subject').value, purposeShort: 'ไปราชการ' + $('#t-subject').value.replace(/^นำ/, 'นำ'), acad: termOf(s0).year,
        when: s0 ? (s0 === e0 ? 'ในวันที่ ' : 'ระหว่างวันที่ ') + rangeText(s0, e0) : '', place: $('#t-place').value, tag: s0 })) k++;
    }
    msg.className = 'note ok'; msg.textContent = `ดาวน์โหลดเอกสาร ${k} ฉบับแล้ว`;
    if (!S.auth) addLocalEvent({ code: a[H.code], title: 'ไปราชการ: ' + $('#t-subject').value, start: $('#t-start').value, end: $('#t-end').value || $('#t-start').value, place: $('#t-place').value, kind: 'ไปราชการ' });
    if ($('#t-record').checked && S.auth && x.total) {
      const r = await api('POST', { action: 'addPayment', row: {
        year: d.year, activity: $('#t-src').value, date: $('#t-date').value, title: 'ไปราชการ: ' + $('#t-subject').value,
        rooms: roomsFor($('#t-src').value), term: String((S.data.activities.find(z => z[H.code] === $('#t-src').value) || {})[H.term] || ''),
        requester: req, amount: opt.teacherOnly ? (S.travelItems || []).reduce((z, it) => z + amountOf(it), 0) : x.total, borrow: 'ไม่ยืม', status: 'ขออนุมัติ', note: 'กิจกรรม ' + a[H.code],
        start: $('#t-start').value, end: $('#t-end').value || $('#t-start').value, place: $('#t-place').value, kind: 'ไปราชการ',
      } });
      msg.textContent += ` · บันทึกลงบัญชีคุมงบแล้ว (เลขที่รายการ ${r.id})`;
      await load();
    }
  } catch (e) { msg.className = 'note warn'; msg.textContent = 'ออกเอกสารไม่สำเร็จ: ' + e.message; }
}
// ค่าน้ำมันรถราชการ = ระยะทางเที่ยวเดียว (Google Maps) × 2 × อัตรา ปัดลงเป็นหลักร้อย
function fuelCost() { return Math.floor(n('#t-km') * 2 * n('#t-km_rate') / 100) * 100; }
function mapLink() {
  const to = $('#t-place').value.trim();
  $('#t-map').href = 'https://www.google.com/maps/dir/' + encodeURIComponent('โรงเรียนกุดชุมวิทยาคม') + '/' + encodeURIComponent(to || '');
}
function fuelDesc() {
  if (n('#t-km')) return `${$('#t-t_desc').value || 'ค่าน้ำมันเชื้อเพลิงรถยนต์ราชการ'} ระยะทาง ${Thai.money(n('#t-km'))} กม. × 2 × ${Thai.money(n('#t-km_rate'))} บาท (ประมาณการ)`;
  return $('#t-t_desc').value || '-';
}
const safeName = s => s.replace(/[^\p{L}\p{M}\p{N}\s._-]/gu, '');

// ---------- งบรายห้อง (แท็บ งบรายห้อง / ตัดงบรายห้อง) ----------
const RB = () => S.data.roomBudgets || [], RC = () => (S.data.roomCuts || []).filter(c => c['สถานะ'] !== 'ยกเลิก');
const roomRows = code => RB().filter(r => r['รหัส'] === code);
const ROOMS = { 'ม.ต้น': ['ม.1/1', 'ม.2/1', 'ม.3/1'], 'ม.ปลาย': ['ม.4/1', 'ม.5/1', 'ม.6/1'] };
const roomBudget = code => roomRows(code).reduce((z, r) => z + num(r['งบประมาณ (บาท)']), 0);
const budgetOf = a => roomRows(a[H.code]).length ? roomBudget(a[H.code]) : num(a[H.budget]);
// เลือกห้องที่ตัดงบ (ในหน้าออกเอกสาร) · ค่าเริ่มต้น: ทุกห้องที่มีงบกิจกรรมนั้น · จำนวนนักเรียน = เป้าหมายในบัญชีคุม
function renderRooms() {
  const box = $('#rooms-box'); if (!box || !S.act) return;
  const codes = [S.act[H.code]];
  if ((S.mode === 'contest' || S.mode === 'camp') && $('#t-src').value && $('#t-src').value !== S.act[H.code]) codes.push($('#t-src').value);
  box.innerHTML = codes.map(code => {
    const rr = roomRows(code), a = S.data.activities.find(x => x[H.code] === code);
    const head = `<div class="q-head">${esc(code)} · ${esc(a ? a[H.name] : '')}${code !== S.act[H.code] ? ' <span class="muted small">(แหล่งเงินไปราชการ)</span>' : ''}</div>`;
    if (!rr.length) return `<div class="q">${head}<p class="muted small">กิจกรรมนี้ยังไม่มีงบรายห้อง จึงตัดเฉพาะยอดรวมของกิจกรรม</p></div>`;
    return `<div class="q" data-rcode="${esc(code)}">${head}<div class="row wrap gap">` + rr.map(r =>
      `<label class="chk"><input type="checkbox" data-room="${esc(r['ห้อง'])}" checked> ${esc(r['ห้อง'])} <input data-heads="${esc(r['ห้อง'])}" value="${esc(r['เป้าหมาย (คน)'])}" inputmode="numeric" style="width:56px"> คน</label>`).join('') + '</div></div>';
  }).join('');
}
function roomsFor(code) {
  const box = $(`[data-rcode="${code}"]`); if (!box) return [];
  return $$('[data-room]', box).filter(c => c.checked).map(c => ({ room: c.dataset.room, students: num($(`[data-heads="${c.dataset.room}"]`, box).value) }));
}

// ---------- หน้า บัญชีคุมงบ ----------
// บัญชีคุมงบ (ทุกคนเห็น): งบตั้งต้น · จำนวนครั้ง · ใช้ครั้งละเท่าไร · คงเหลือ · แยกห้องแบบบัญชีคุมเงินรายห้อง
S.ledLevel = 'ม.ปลาย'; S.ledView = 'act'; S.ledRoom = '';
const payUsed = p => p['สถานะ'] === 'ปิดรายการแล้ว' && p['ยอดใช้จริง (บาท)'] !== '' ? num(p['ยอดใช้จริง (บาท)']) : num(p['ยอดขอ (บาท)']);
// รายการใช้เงินของกิจกรรม (รวมทุกห้อง): ยอดยกมาจากบัญชีคุมเดิม (รวมตามครั้งที่) + รายการที่ขอผ่านระบบ
function usesOf(code) {
  const out = [], cuts = RC().filter(c => c['รหัส'] === code);
  // ยอดยกมา: รวมทุกห้องตามครั้งที่และที่มา · สถานะอื่นที่ไม่ใช่ปิดรายการ (เช่น ยังไม่ยืนยัน) แสดงเป็นรายการค้าง
  const carry = new Map();
  cuts.filter(c => c['เลขที่รายการ'] === 'ยกมา').forEach(c => {
    const src = c['ที่มา'] && c['ที่มา'] !== 'บัญชีคุมเดิม' ? c['ที่มา'] : 'ยกมาจากบัญชีคุมเดิม', key = c['ครั้งที่'] + '|' + src;
    const x = carry.get(key) || { k: num(c['ครั้งที่']), label: src, amount: 0, done: true, pend: c['สถานะ'] };
    x.amount += num(c['ยอดตัด (บาท)']); if (c['สถานะ'] !== 'ปิดรายการแล้ว') { x.done = false; x.pend = c['สถานะ']; }
    carry.set(key, x);
  });
  [...carry.values()].sort((x, y) => x.k - y.k).forEach(x => out.push(x));
  (S.data.payments || []).filter(p => p['รหัสกิจกรรม'] === code && p['สถานะ'] !== 'ยกเลิก').forEach(p => {
    const mine = cuts.filter(c => c['เลขที่รายการ'] === p['เลขที่รายการ']);
    out.push({ label: p['รายการ/เรื่อง'], date: p['วันที่ขอ'], amount: mine.length ? mine.reduce((z, c) => z + num(c['ยอดตัด (บาท)']), 0) : payUsed(p), done: p['สถานะ'] === 'ปิดรายการแล้ว' });
  });
  return out;
}
// รายการใช้เงินของกิจกรรมในห้องหนึ่ง เรียงตามครั้งที่
function roomUses(code, room) {
  const cuts = RC().filter(c => c['รหัส'] === code && c['ห้อง'] === room);
  return cuts.map((c, i) => ({ k: num(c['ครั้งที่']) || i + 1, amount: num(c['ยอดตัด (บาท)']), id: c['เลขที่รายการ'], done: c['สถานะ'] === 'ปิดรายการแล้ว' })).sort((x, y) => x.k - y.k);
}
function renderSummary() {
  segment($('#led-level'), [{ v: 'ม.ต้น', t: 'ม.ต้น' }, { v: 'ม.ปลาย', t: 'ม.ปลาย' }], S.ledLevel, v => { S.ledLevel = v; S.ledRoom = ''; renderSummary(); });
  segment($('#led-view'), [{ v: 'act', t: 'รวมตามกิจกรรม' }, { v: 'room', t: 'แยกห้อง' }], S.ledView, v => { S.ledView = v; renderSummary(); });
  $('#led-summary').hidden = S.ledView !== 'act'; $('#led-rooms').hidden = S.ledView !== 'room';
  const acts = S.data.activities.filter(a => a[H.level] === S.ledLevel && (budgetOf(a) > 0));
  const rows = acts.map(a => {
    const us = usesOf(a[H.code]), spent = us.reduce((z, u) => z + u.amount, 0), budget = budgetOf(a);
    const list = us.map((u, i) => `<div class="small">${i + 1}) ${u.date ? esc(rangeText(String(u.date).slice(0, 10), String(u.date).slice(0, 10))) + ' · ' : ''}${esc(u.label)} · <b>${Thai.money(u.amount)}</b> บาท${u.done ? '' : ` <span class="muted">(${esc(u.pend || 'รอส่งใช้')})</span>`}</div>`).join('');
    return `<tr><td>${esc(a[H.code])}</td><td>${esc(a[H.name])}</td><td class="r">${Thai.money(budget)}</td><td class="r">${us.length}</td><td>${list || '<span class="muted small">ยังไม่มีการใช้</span>'}</td><td class="r b${budget - spent < 0 ? ' neg' : ''}">${Thai.money(budget - spent)}</td></tr>`;
  });
  $('#led-summary').innerHTML = `<div class="scroll card"><table class="tbl"><thead><tr><th>รหัส</th><th>กิจกรรม</th><th class="r">งบตั้งต้น</th><th class="r">ใช้ (ครั้ง)</th><th>รายการที่ใช้ (ครั้งละ)</th><th class="r">คงเหลือ</th></tr></thead><tbody>${rows.join('') || '<tr><td colspan="6" class="empty">ยังไม่มีกิจกรรมที่ลงงบ</td></tr>'}</tbody></table></div>`;
  // แยกห้อง
  const rooms = ROOMS[S.ledLevel]; if (!rooms.includes(S.ledRoom)) S.ledRoom = rooms[0];
  segment($('#led-room'), rooms.map(r => ({ v: r, t: r })), S.ledRoom, v => { S.ledRoom = v; renderSummary(); });
  $('#led-room-table').innerHTML = [1, 2].map(term => roomTable(S.ledRoom, term)).join('');
}
function roomTermData(room, term) {
  return RB().filter(r => r['ห้อง'] === room && String(r['ภาคเรียน']) === String(term)).map(r => {
    const us = roomUses(r['รหัส'], room), used = us.reduce((z, u) => z + u.amount, 0);
    return { code: r['รหัส'], name: r['ชื่อในบัญชีคุม'], n: num(r['เป้าหมาย (คน)']), per: num(r['ค่าใช้จ่าย/คน (บาท)']), budget: num(r['งบประมาณ (บาท)']), uses: us, used, left: num(r['งบประมาณ (บาท)']) - used };
  });
}
function roomTable(room, term) {
  const rs = roomTermData(room, term); if (!rs.length) return '';
  const K = Math.max(7, ...rs.map(r => r.uses.length));
  const cell = u => u ? `${Thai.money(u.amount)}${u.done ? '' : '<span class="muted">*</span>'}` : '';
  const sum = f => rs.reduce((z, r) => z + f(r), 0);
  return `<div class="scroll card"><h2>${esc(room)} · ภาคเรียนที่ ${term}</h2><table class="tbl small"><thead><tr><th>ที่</th><th>โครงการ/กิจกรรม</th><th class="r">เป้าหมาย</th><th class="r">ค่าใช้จ่าย/คน</th><th class="r">งบประมาณ</th>${Array.from({ length: K }, (_, i) => `<th class="r">ครั้งที่ ${i + 1}</th>`).join('')}<th class="r">ใช้ไปแล้ว</th><th class="r">คงเหลือ</th></tr></thead><tbody>` +
    rs.map((r, i) => `<tr><td>${i + 1}</td><td>${esc(r.name)} <span class="muted">${esc(r.code)}</span></td><td class="r">${r.n}</td><td class="r">${Thai.money(Math.round(r.per * 100) / 100)}</td><td class="r">${Thai.money(r.budget)}</td>${Array.from({ length: K }, (_, k) => `<td class="r">${cell(r.uses[k])}</td>`).join('')}<td class="r">${Thai.money(r.used)}</td><td class="r b${r.left < 0 ? ' neg' : ''}">${Thai.money(r.left)}</td></tr>`).join('') +
    `<tr class="b"><td></td><td>รวมภาคเรียนนี้</td><td></td><td></td><td class="r">${Thai.money(sum(r => r.budget))}</td>${Array.from({ length: K }, (_, k) => `<td class="r">${Thai.money(sum(r => r.uses[k] ? r.uses[k].amount : 0)) || ''}</td>`).join('')}<td class="r">${Thai.money(sum(r => r.used))}</td><td class="r">${Thai.money(sum(r => r.left))}</td></tr></tbody></table><p class="muted small">* = ยังไม่ปิดรายการ (ขอใช้แล้วรอส่งใช้ หรือยังไม่ยืนยัน)</p></div>`;
}
// ดาวน์โหลด Excel แบบบัญชีคุมเงินรายห้อง (1 แผ่นงานต่อห้อง)
async function exportRoomsXlsx() {
  if (!window.XLSX) await new Promise((ok, no) => { const t = document.createElement('script'); t.src = 'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js'; t.onload = ok; t.onerror = () => no(new Error('โหลดตัวสร้าง Excel ไม่ได้')); document.head.appendChild(t); });
  const wb = XLSX.utils.book_new();
  [...ROOMS['ม.ต้น'], ...ROOMS['ม.ปลาย']].forEach(room => {
    const aoa = [[`บัญชีคุมเงินห้องเรียนพิเศษ วิทย์-คณิต ${room}  ประจำปีงบประมาณ 2569`]];
    [1, 2].forEach(term => {
      const rs = roomTermData(room, term); if (!rs.length) return;
      aoa.push([`ภาคเรียนที่ ${term}/2569`]);
      aoa.push(['ที่', 'โครงการ/กิจกรรม', 'รหัส', 'เป้าหมาย(คน)', 'ค่าใช้จ่าย/คน', 'งบประมาณ', ...[1, 2, 3, 4, 5, 6, 7].map(k => 'ครั้งที่ ' + k), 'ยอดที่ใช้ไปแล้ว', 'คงเหลือ']);
      rs.forEach((r, i) => aoa.push([i + 1, r.name, r.code, r.n, Math.round(r.per * 100) / 100, r.budget, ...[0, 1, 2, 3, 4, 5, 6].map(k => r.uses[k] ? r.uses[k].amount : ''), r.used, r.left]));
      aoa.push(['', 'รวมภาคเรียนนี้', '', '', '', rs.reduce((z, r) => z + r.budget, 0), ...[0, 1, 2, 3, 4, 5, 6].map(k => rs.reduce((z, r) => z + (r.uses[k] ? r.uses[k].amount : 0), 0) || ''), rs.reduce((z, r) => z + r.used, 0), rs.reduce((z, r) => z + r.left, 0)]);
      aoa.push([]);
    });
    const ws = XLSX.utils.aoa_to_sheet(aoa);
    ws['!cols'] = [{ wch: 4 }, { wch: 48 }, { wch: 7 }, { wch: 10 }, { wch: 11 }, { wch: 11 }, ...Array(7).fill({ wch: 10 }), { wch: 13 }, { wch: 11 }];
    XLSX.utils.book_append_sheet(wb, ws, room.replace('/', '-'));
  });
  XLSX.writeFile(wb, `บัญชีคุมเงินรายห้อง ${new Date().toISOString().slice(0, 10)}.xlsx`);
}

function renderLedger() {
  renderSummary();
  $('#led-admin').hidden = !(S.auth && cfg.admin);
  const pays = S.data.payments || [];
  const t = $('#pay-table');
  if (!S.auth) { t.innerHTML = '<tr><td class="empty">ยังไม่เชื่อมบัญชีคุมงบ ไปที่ "ตั้งค่า" ก่อน</td></tr>'; return; }
  if (!pays.length) { t.innerHTML = '<tr><td class="empty">ยังไม่มีรายการเบิก</td></tr>'; return; }
  t.innerHTML = `<thead><tr><th>เลขที่</th><th>กิจกรรม</th><th>เรื่อง</th><th>ผู้ขอ / ผู้ยืม</th><th class="r">ยอดขอ</th><th class="r">ใช้จริง</th><th>สถานะ</th><th></th></tr></thead><tbody>` +
    pays.map(p => `<tr>
      <td>${esc(p['เลขที่รายการ'])}</td><td>${esc(p['รหัสกิจกรรม'])}</td><td>${esc(p['รายการ/เรื่อง'])}</td>
      <td>${esc(p['ผู้ขอ (ผู้รับผิดชอบกิจกรรม)'])}${p['ผู้ยืม'] ? '<br><span class="muted small">ยืม: ' + esc(p['ผู้ยืม']) + '</span>' : ''}</td>
      <td class="r">${Thai.money(num(p['ยอดขอ (บาท)']))}</td>
      <td class="r"><input data-actual="${esc(p['เลขที่รายการ'])}" value="${p['ยอดใช้จริง (บาท)'] === '' ? '' : esc(p['ยอดใช้จริง (บาท)'])}" inputmode="decimal" style="width:110px"></td>
      <td><select data-status="${esc(p['เลขที่รายการ'])}">${STATUSES.map(s => `<option ${s === p['สถานะ'] ? 'selected' : ''}>${s}</option>`).join('')}</select></td>
      <td><button class="btn ghost" data-save="${esc(p['เลขที่รายการ'])}">บันทึก</button></td></tr>`).join('') + '</tbody>';
  $$('[data-save]').forEach(b => b.onclick = async () => {
    const id = b.dataset.save;
    const fields = { status: $(`[data-status="${id}"]`).value };
    const act = $(`[data-actual="${id}"]`).value.replace(/,/g, '');
    if (act !== '') fields.actual = Number(act);
    if (fields.status === 'ปิดรายการแล้ว') fields.closedDate = new Date().toISOString().slice(0, 10);
    b.disabled = true; b.textContent = 'กำลังบันทึก';
    try { await api('POST', { action: 'updatePayment', id, fields }); await load(); }
    catch (e) { alertBox(e.message); b.disabled = false; b.textContent = 'บันทึก'; }
  });
}
function alertBox(m) { const n = $('#gen-msg') || document.body; n.className = 'note warn'; n.textContent = m; }

// รายชื่อนักเรียนต่อกิจกรรม เก็บในหน่วยความจำระหว่างเปิดหน้าเว็บเท่านั้น
S.stText = {};
// รายชื่อนักเรียนสมมติสำหรับโหมดทดลอง (รหัส 9xxxx ไม่ใช่นักเรียนจริง)
function demoStudents() {
  const boys = ['ภูมิ', 'ธนกร', 'ปัณณวิชญ์', 'กิตติพัฒน์', 'ณัฐวุฒิ', 'พีรพัฒน์', 'ศุภกร', 'ธีรเดช', 'วรเมธ', 'อภิวิชญ์', 'ชยพล', 'ภานุวัฒน์', 'ปกรณ์', 'สิรวิชญ์', 'ธนภัทร'];
  const girls = ['ปภาวรินทร์', 'ณัฐธิดา', 'กัญญาณัฐ', 'พิมพ์ชนก', 'ศิริกานต์', 'อรปรียา', 'ชนิดาภา', 'วรรณิดา', 'ธัญชนก', 'ปุณยวีร์', 'เบญญาภา', 'สุพิชญา', 'ภัทรธิดา', 'อัญชิสา', 'รินรดา'];
  const last = ['ทดลองดี', 'ใจงาม', 'สมสมมติ', 'ตัวอย่างไทย', 'แสนสาธิต', 'รักเรียน', 'มีสุข', 'ศรีทดสอบ', 'พงษ์จำลอง', 'บุญสาธิต'];
  const out = [];
  ['1/1', '2/1', '3/1', '4/1', '5/1', '6/1'].forEach((cls, c) => {
    for (let i = 0; i < 30; i++) {
      const g = i % 2, first = (g ? girls : boys)[(i * 7 + c * 3) % 15];
      out.push({ 'รหัสประจำตัว': String(90000 + c * 100 + i + 1), 'คำนำหน้า': g ? 'เด็กหญิง' : 'เด็กชาย', 'ชื่อ': first, 'นามสกุล': last[(i + c) % 10], 'ชั้น/ห้อง': 'ม.' + cls });
      if (c >= 3) out[out.length - 1]['คำนำหน้า'] = g ? 'นางสาว' : 'นาย';
    }
  });
  return out;
}

// ---------- หน้า เอกสารนักเรียน: คำสั่ง · หนังสือผู้ปกครอง · ใบลงทะเบียน ----------
// รายชื่อนักเรียนใช้เฉพาะตอนออกเอกสาร ไม่บันทึกในเว็บหรือ repo
const ROLE_LIST = ['ประธานกรรมการ', 'รองประธานกรรมการ', 'กรรมการ', 'กรรมการและเลขานุการ', 'กรรมการและผู้ช่วยเลขานุการ'];
function presetGroups(kind, a, ctx) {
  const vp = signer('รองผู้อำนวยการกลุ่มบริหารวิชาการ'), owner = a[H.owner];
  const head = signer(a[H.level] === 'ม.ต้น' ? 'หัวหน้าห้องเรียนพิเศษ ม.ต้น' : 'หัวหน้าห้องเรียนพิเศษ ม.ปลาย') || owner;
  const where = '[งาน]'; // แทนด้วย ชื่องาน ณ สถานที่ ระหว่างวันที่ ... ตอนออกเอกสาร
  const admin = { title: 'คณะกรรมการอำนวยการ ประกอบด้วย', members: [
    `${signer('ผู้อำนวยการ')} | ผู้อำนวยการโรงเรียนกุดชุมวิทยาคม | ประธานกรรมการ`,
    `${vp} | รองผู้อำนวยการกลุ่มบริหารวิชาการ | รองประธานกรรมการ`,
    `${signer('รองผู้อำนวยการกลุ่มบริหารงานบุคคล')} | รองผู้อำนวยการกลุ่มบริหารงานบุคคล | กรรมการ`,
    `${signer('รองผู้อำนวยการกลุ่มบริหารทั่วไป')} | รองผู้อำนวยการกลุ่มบริหารทั่วไป | กรรมการ`,
    `${signer('รองผู้อำนวยการกลุ่มบริหารงบประมาณ')} | รองผู้อำนวยการกลุ่มบริหารงบประมาณ | กรรมการ`,
    `${owner} | ครู | กรรมการและเลขานุการ`,
    ...(head !== owner ? [`${head} | ครู | กรรมการและผู้ช่วยเลขานุการ`] : []),
  ].join('\n'), duties: ['ให้คำปรึกษา เสนอแนะ สนับสนุน อำนวยความสะดวกให้เป็นไปอย่างมีประสิทธิภาพ', 'ตัดสินใจแก้ปัญหาที่อาจเกิดขึ้นระหว่างการดำเนินการ', 'กำกับดูแลการปฏิบัติหน้าที่ของคณะกรรมการฝ่ายต่าง ๆ ให้เป็นไปอย่างมีประสิทธิภาพ'].join('\n') };
  const staff = (ctx.staff.length ? ctx.staff : [{ name: owner, position: 'ครู' }]);
  const staffLines = (chair) => staff.map((p, i) => `${p.name} | ${p.position} | ${i === 0 ? chair : i === staff.length - 1 && staff.length > 1 ? 'กรรมการและเลขานุการ' : 'กรรมการ'}`).join('\n');
  if (kind === 'contest') return [admin, { title: 'ครูควบคุมนักเรียนเข้าร่วมการแข่งขัน ประกอบด้วย', members: staffLines('ประธานกรรมการ'), duties: [
    `ควบคุมดูแลนักเรียนเข้าร่วม${where}`, 'ดูแลความปลอดภัยของนักเรียนตลอดการเดินทางและการแข่งขัน', 'ปฏิบัติหน้าที่อื่น ๆ ตามที่ได้รับมอบหมาย'].join('\n') }];
  const ops = { title: kind === 'camp' ? 'คณะกรรมการดำเนินงานและควบคุมดูแลนักเรียน' : 'คณะกรรมการดำเนินงาน', members: staffLines('ประธานกรรมการ'), duties: [
    `ดำเนินกิจกรรม${where}`, ...(kind === 'camp' ? ['ควบคุมดูแลพนักงานขับรถไม่ให้ขับรถเร็วเกินกฎหมายกำหนด', 'ดูแลนักเรียนเข้าร่วมกิจกรรมให้อยู่ในความเรียบร้อยและปลอดภัยตลอดการจัดกิจกรรม'] : ['ดูแลนักเรียนเข้าร่วมกิจกรรมให้อยู่ในความเรียบร้อย']), 'ปฏิบัติหน้าที่อื่น ๆ ตามที่ได้รับมอบหมาย'].join('\n') };
  const sub = (title, d) => ({ title, members: `${owner} | ครู | ประธานกรรมการ`, duties: [d, 'ปฏิบัติหน้าที่อื่น ๆ ตามที่ได้รับมอบหมาย'].join('\n') });
  const extra = kind === 'camp'
    ? [sub('คณะกรรมการดำเนินงานฝ่ายบันทึกภาพ', `บันทึกภาพตลอดการนำนักเรียนเข้าร่วม${where}`), sub('คณะกรรมการดำเนินงานฝ่ายพยาบาล', `จัดเตรียมยาและเวชภัณฑ์สำหรับนักเรียนที่เข้าร่วม${where}`), sub('คณะกรรมการดำเนินงานฝ่ายวัดผลและประเมินผล', 'สรุปรายงานการประเมินเพื่อนำเสนอต่อฝ่ายบริหาร')]
    : [sub('คณะกรรมการฝ่ายสถานที่', 'จัดเตรียมสถานที่ ประสานการขอใช้สถานที่และอุปกรณ์'), sub('คณะกรรมการดำเนินงานฝ่ายวัดผลและประเมินผล', 'สรุปรายงานการประเมินเพื่อนำเสนอต่อฝ่ายบริหาร')];
  return [admin, ops, ...extra];
}

function studentCtx() {
  const s0 = $('#s-start').value, e0 = $('#s-end').value || s0;
  return { event: $('#s-event').value.trim() || '..............................', place: $('#s-place').value.trim() || '..............................',
    dates: s0 ? rangeText(s0, e0) : '..............................', when: s0 && s0 !== e0 ? 'ระหว่างวันที่' : 'ในวันที่', purpose: $('#s-purpose').value.trim(),
    staff: S.peopleCode === S.act?.[H.code] ? (S.people || []).filter(p => p.name && !/ขับรถ/.test(p.position)) : [] };
}
function parseStudents(text) {
  return (text ?? $('#s-students').value).split('\n').map(l => l.trim()).filter(Boolean).map(l => {
    const m = l.replace(/\t+/g, ' ').match(/^(\d+)?\s*(.+?)\s+(?:ม\.)?(\d\/\d+)$/);
    return m ? { sid: m[1] || '', name: m[2].replace(/\s+/g, ' '), cls: m[3] } : { sid: '', name: l, cls: '' };
  });
}
function renderSupervisors() {
  const st = parseStudents(), cls = [...new Set(st.map(x => x.cls).filter(Boolean))];
  $('#s-count').textContent = st.length ? `${st.length} คน · ${cls.map(c => `ม.${c} ${st.filter(x => x.cls === c).length} คน`).join(' · ')}` : 'ยังไม่มีรายชื่อ (ถ้าไม่ใส่ จะได้หนังสือผู้ปกครองแบบเว้นชื่อ 1 แผ่น และใบลงทะเบียนเปล่า)';
  const prev = Object.fromEntries($$('#s-supervisors input').map(i => [i.dataset.cls, i.value]));
  const list = cls.length ? cls : [''];
  // ค่าเริ่มต้นผู้ควบคุม: ไปทั้งห้อง = ครูที่ปรึกษา (แท็บ "ครูที่ปรึกษา") · ไปแข่ง = ครูที่ไปด้วยตามหน้าไปราชการ
  const goers = S.peopleCode === S.act[H.code] ? (S.people || []).filter(p => p.name && /^ครู/.test(p.position)).map(p => p.name) : [];
  const adv = c => { const a0 = (S.data.advisors || []).find(x => String(x['ชั้น/ห้อง']).replace(/^ม\./, '') === c); return a0 ? [a0['ครูที่ปรึกษา'], a0['ครูที่ปรึกษา (คนที่ 2)']].filter(Boolean).join(', ') : ''; };
  const def = (c, i) => $('#s-kind').value === 'contest' ? (goers[i % Math.max(goers.length, 1)] || S.act[H.owner]) : (adv(c) || S.act[H.owner]);
  $('#s-supervisors').innerHTML = list.map((c, i) => `<label>ผู้ควบคุม ${c ? 'ม.' + esc(c) : '(ใบเปล่า)'} <input data-cls="${esc(c)}" list="pool-s" value="${esc(prev[c] || def(c, i))}"></label>`).join('') +
    `<datalist id="pool-s">${personPool().map(p => `<option value="${esc(p.name)}">`).join('')}</datalist>`;
}
function renderGroups() {
  $('#s-groups').innerHTML = S.groups.map((g, i) => `<div class="grp">
    <div class="row gap"><b>${i + 1}.</b><input data-g="${i}" data-gk="title" value="${esc(g.title)}" style="flex:1"><button class="link" data-gdel="${i}">ลบคณะนี้</button></div>
    <label class="small">กรรมการ (ชื่อ | ตำแหน่ง | หน้าที่ในคณะ)<textarea data-g="${i}" data-gk="members" rows="${Math.max(3, g.members.split('\n').length)}">${esc(g.members)}</textarea></label>
    <label class="small">มีหน้าที่ (บรรทัดละข้อ)<textarea data-g="${i}" data-gk="duties" rows="${Math.max(2, g.duties.split('\n').length)}">${esc(g.duties)}</textarea></label></div>`).join('');
  $$('#s-groups [data-gk]').forEach(el => el.oninput = () => { S.groups[el.dataset.g][el.dataset.gk] = el.value; });
  $$('[data-gdel]').forEach(b => b.onclick = () => { S.groups.splice(+b.dataset.gdel, 1); renderGroups(); });
}
function autoTexts(force) {
  const a = S.act, c = studentCtx(), kind = $('#s-kind').value;
  const st = parseStudents(), cls = [...new Set(st.map(x => x.cls).filter(Boolean))].map(x => 'ม.' + x).join(', ');
  const acad = termOf($('#s-start').value).year;
  const set = (id, v) => { const el = $(id); if (force || !el.dataset.edited) el.value = v; };
  set('#s-subject', kind === 'contest' ? `แต่งตั้งครูควบคุมนักเรียนห้องเรียนพิเศษวิทยาศาสตร์ คณิตศาสตร์ เข้าร่วม${c.event} ณ ${c.place}`
    : `แต่งตั้งคณะกรรมการดำเนินกิจกรรมและปฏิบัติหน้าที่ควบคุมนักเรียนห้องเรียนพิเศษวิทยาศาสตร์ คณิตศาสตร์ เข้าร่วม${c.event} ณ ${c.place} ${c.when} ${c.dates}`);
  set('#s-intro', `ด้วยงานห้องเรียนพิเศษวิทยาศาสตร์ คณิตศาสตร์ โรงเรียนกุดชุมวิทยาคม อำเภอกุดชุม จังหวัดยโสธร มีกำหนดการ${kind === 'contest' ? 'นำนักเรียนเข้าร่วม' : 'จัด'}${c.event} ณ ${c.place} ${c.when} ${c.dates} ของนักเรียนโครงการห้องเรียนพิเศษวิทยาศาสตร์ คณิตศาสตร์ ประจำปีการศึกษา ${acad}${cls ? ' ชั้น ' + cls : ''} ${c.purpose}`.trim());
  set('#s-pbody', `ด้วยงานห้องเรียนพิเศษวิทยาศาสตร์ คณิตศาสตร์ โรงเรียนกุดชุมวิทยาคม ได้${kind === 'contest' ? 'นำนักเรียนเข้าร่วม' : 'จัด'}${c.event} ${c.purpose} ซึ่งจะจัดกิจกรรม${c.when} ${c.dates} ณ ${c.place}`.replace(/\s+/g, ' '));
}

function openStudent(code) {
  const a = S.data.activities.find(x => x[H.code] === code);
  S.act = a;
  $('#student-head').innerHTML = `<div class="muted small">${esc(PROJECT(a[H.level]))}</div><h1>คำสั่ง · หนังสือผู้ปกครอง · ใบลงทะเบียน · ${esc(a[H.name])}</h1>`;
  ['#s-event', '#s-place', '#s-purpose', '#s-students', '#s-order_no', '#s-letter_no', '#s-contacts'].forEach(id => { $(id).value = ''; });
  ['#s-subject', '#s-intro', '#s-pbody'].forEach(id => delete $(id).dataset.edited);
  $('#s-event').value = a[H.name];
  $('#s-students').value = S.stText[code] || '';
  $('#s-start').value = $('#s-end').value = '';
  $('#s-order_date').valueAsDate = new Date(); $('#s-letter_date').valueAsDate = new Date();
  $('#s-kind').value = /แข่ง|เลิศ/.test(a[H.name] + (a[H.note] || '')) ? 'contest' : /ค้างคืน|ค่าย/.test(a[H.name] + (a[H.note] || '')) ? 'camp' : 'school';
  $('#s-classes').value = a[H.level] === 'ม.ต้น' ? '1/1, 2/1, 3/1' : '4/1, 5/1, 6/1';
  $('#s-pull').disabled = !(S.auth || DEMO);
  S.groups = presetGroups($('#s-kind').value, a, studentCtx());
  renderGroups(); renderSupervisors(); autoTexts(true);
  $('#student-msg').textContent = '';
  show('student');
}

async function pullStudents() {
  const msg = $('#student-msg');
  try {
    const want = $('#s-classes').value.split(/[,\s]+/).map(x => x.replace(/^ม\./, '')).filter(Boolean);
    const r = DEMO ? { students: demoStudents() } : await api('POST', { action: 'students' });
    const rows = (r.students || []).filter(x => !want.length || want.includes(String(x['ชั้น/ห้อง']).replace(/^ม\./, '')));
    if (!rows.length) { msg.className = 'note warn'; msg.textContent = 'ไม่พบรายชื่อในแท็บ "นักเรียน" ของชีตสำหรับห้องที่เลือก'; return; }
    $('#s-students').value = S.stText[S.act[H.code]] = rows.map(x => `${x['รหัสประจำตัว']} ${x['คำนำหน้า']}${x['ชื่อ']} ${x['นามสกุล']} ${String(x['ชั้น/ห้อง']).replace(/^ม\./, '')}`).join('\n');
    renderSupervisors(); autoTexts();
    msg.className = 'note ok'; msg.textContent = `ดึงรายชื่อ ${rows.length} คนแล้ว`;
  } catch (e) { msg.className = 'note warn'; msg.textContent = 'ดึงรายชื่อไม่สำเร็จ: ' + e.message; }
}

async function genStudent() {
  const a = S.act, msg = $('#student-msg'), c = studentCtx(), st = parseStudents();
  const od = Thai.thDate($('#s-order_date').value || new Date()), ld = Thai.thDate($('#s-letter_date').value || new Date());
  const groups = S.groups.map((g, i) => ({
    gno: String(i + 1), title: g.title,
    members: g.members.split('\n').map(x => x.trim()).filter(Boolean).map((x, j) => { const [name, position = '', role = ''] = x.split('|').map(y => y.trim()); return { mno: `${i + 1}.${j + 1}`, name, position, role }; }),
    duties: g.duties.split('\n').map(x => x.trim()).filter(Boolean).map((d, j) => ({ dno: String(j + 1), d: d.replace(/\[งาน\]/g, `${c.event} ณ ${c.place} ${c.when} ${c.dates}`), lbl: j === 0 ? 'มีหน้าที่' : '' })),
  }));
  const common = { sig_director: dirName(), director_title: dirTitle() };
  const order = { ...common, order_no: $('#s-order_no').value || '..........', year: od.year, day: od.day, month: od.month,
    subject: $('#s-subject').value, intro: $('#s-intro').value, groups, event: c.event,
    has_students: $('#s-attach').checked && st.length > 0, student_count: String(st.length),
    students: st.map((x, i) => ({ no: String(i + 1), sid: x.sid, name: x.name, cls: x.cls ? 'ม.' + x.cls : '' })) };
  const subject = `ขออนุญาตให้นักเรียนเข้าร่วม${c.event} ห้องเรียนพิเศษวิทยาศาสตร์ คณิตศาสตร์ โรงเรียนกุดชุมวิทยาคม ณ ${c.place}`;
  const letterBase = { ...common, letter_no: $('#s-letter_no').value || '....................', l_day: ld.day, l_month: ld.month, l_year: ld.year,
    subject, body: $('#s-pbody').value, contacts: $('#s-contacts').value || '..................................................' };
  const letter = { ...letterBase, event: c.event };
  const s0 = $('#s-start').value;
  const wd = s0 ? ['อาทิตย์', 'จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์', 'เสาร์'][new Date(s0).getDay()] : '';
  const dl = s0 ? (() => { const t = Thai.thDate(s0); return `วัน${wd} ที่ ${t.day} เดือน${t.month} พ.ศ. ${t.year}`; })() : 'วันที่ ........ เดือน .................... พ.ศ. ..........';
  const sup = Object.fromEntries($$('#s-supervisors input').map(i => [i.dataset.cls, i.value]));
  // ห้องละหน้า (30 คน/หน้า) ถ้ารวมทั้งหมดไม่เกิน 30 คน รวมไว้หน้าเดียว
  const clsList = [...new Set(st.map(x => x.cls))];
  const byCls = !st.length ? [['', []]] : st.length <= 30 && clsList.length > 1 ? [[clsList.join(', '), st]] : clsList.map(k => [k, st.filter(x => x.cls === k)]);
  const pages = [];
  byCls.forEach(([k, list]) => {
    for (let p = 0; p < Math.max(1, Math.ceil(list.length / 30)); p++) {
      const chunk = list.slice(p * 30, p * 30 + 30);
      const rows = chunk.map((x, j) => ({ no: String(p * 30 + j + 1), sid: x.sid, name: x.name, cls: x.cls }));
      while (rows.length < 30) rows.push({ no: String(p * 30 + rows.length + 1), sid: '', name: '', cls: '' });
      pages.push({ brk: pages.length > 0, event: c.event, date_line: dl, place: c.place, cls: k || '....../......', rows, owner: a[H.owner], supervisor: sup[k] || sup[clsList[0]] || a[H.owner] });
    }
  });
  try {
    const tag = `${a[H.code]}-${s0 || 'ไม่ระบุวัน'}`;
    download(await fillDocx('templates/order.docx', order), safeName(`คำสั่งแต่งตั้ง-${tag}.docx`));
    if (!S.skipParent) download(await fillDocx('templates/parent.docx', letter), safeName(`หนังสือขออนุญาตผู้ปกครอง-${tag}.docx`));
    download(await fillDocx('templates/register.docx', { pages }), safeName(`แบบลงทะเบียน-${tag}.docx`));
    msg.className = 'note ok'; msg.textContent = `ดาวน์โหลด 3 ฉบับแล้ว (หนังสือผู้ปกครอง 1 แบบ ถ่ายเอกสารตามจำนวนนักเรียน · ใบลงทะเบียน ${pages.length} หน้า)`;
  } catch (e) { msg.className = 'note warn'; msg.textContent = 'ออกเอกสารไม่สำเร็จ: ' + e.message; }
}

// ---------- ทป.01 · จ้างทำอาหาร · ส่งใช้เงินยืม ----------
const isFood = it => /อาหาร/.test(it.name) && !/เบี้ยเลี้ยงนักเรียน/.test(it.name);
function foodAmount() {
  let t = S.items.filter(isFood).reduce((z, it) => z + amountOf(it), 0);
  if ((S.mode === 'contest' || S.mode === 'camp') && $('#t-f_mode').value === 'hire') t += travelNums().fTotal;
  return t;
}
function whenText(s0, e0) { if (!s0) return ''; e0 = e0 || s0; return (s0 === e0 ? 'ในวันที่ ' : 'ระหว่างวันที่ ') + rangeText(s0, e0); }
async function genTp01() {
  const a = S.act, v = $('#p-venue').value; if (v === '') return;
  const s0 = $('#c-start').value, e0 = $('#c-end').value || s0;
  const ds = s0 ? Thai.thDate(s0) : null, de = e0 ? Thai.thDate(e0) : null, d = Thai.thDate(new Date());
  const V = '✓', B0 = ' ', data = { doc_no: '....................', day: d.day, month: d.month, year: d.year,
    req_name: a[H.owner], req_pos: 'ครู', unit: 'ห้องเรียนพิเศษวิทยาศาสตร์ คณิตศาสตร์ ' + a[H.level],
    v_other: v === 'other' ? V : B0, other_place: v === 'other' ? $('#p-other').value : '..............................',
    s_day: ds ? ds.day : '........', s_month: ds ? ds.month : '................', s_year: ds ? ds.year : '........', e_day: de ? de.day : '........', e_month: de ? de.month : '................', e_year: de ? de.year : '........',
    s_time: $('#p-stime').value || '..........', e_time: $('#p-etime').value || '..........', days: s0 ? String(Math.round((new Date(e0) - new Date(s0)) / 864e5) + 1) : '.....',
    purpose: `จัดกิจกรรม${$('#c-event').value || a[H.name]}`, participants: $('#p-people').value || String(parseStudents($('#s-students').value).length || '..........'),
    e_sound: $('#p-sound').checked ? V : B0, e_proj: $('#p-proj').checked ? V : B0, e_tbl: n('#p-tables') || n('#p-chairs') ? V : B0, tables: $('#p-tables').value || '.....', chairs: $('#p-chairs').value || '.....',
    e_sofa: $('#p-sofa').checked ? V : B0, e_break: n('#p-breaks') ? V : B0, breaks: $('#p-breaks').value || '.....', e_other: $('#p-eother').value ? V : B0, equip_other: $('#p-eother').value || '..........................................',
    e_plan: $('#p-plan').checked ? V : B0, sig_building: signer('หัวหน้างานอาคารสถานที่'), sig_vp_general: signer('รองผู้อำนวยการกลุ่มบริหารทั่วไป') };
  for (let i = 0; i < 10; i++) data['v_' + i] = String(i) === v ? V : B0;
  download(await fillDocx('templates/tp01.docx', data), safeName(`ทป01 ขอใช้สถานที่-${a[H.code]}-${s0}.docx`));
}
function tp01Warn() {
  const s0 = $('#c-start').value, el = $('#p-warn'); if (!el) return;
  if (!s0 || $('#p-venue').value === '') { el.textContent = ''; return; }
  const dl = minusWorkdays(s0, 3);
  el.className = 'note ' + (isoDay(new Date()) > dl ? 'warn' : 'ok');
  el.textContent = `ต้องยื่น ทป.01 ภายในวันที่ ${oneDate(dl)} (ล่วงหน้า 3 วันทำการ)`;
}
async function genFood() {
  const a = S.act, amt = foodAmount(); if (!amt) return;
  const d = Thai.thDate(new Date()), s0 = $('#c-start').value, e0 = $('#c-end').value || s0;
  const payee = $('#f-borrower').value || a[H.owner];
  const ck = id => $(id).value || '..........................................';
  download(await fillDocx('templates/food.docx', {
    doc_no: '....................', day: d.day, month: d.month, year: d.year,
    unit: 'ห้องเรียนพิเศษวิทยาศาสตร์ คณิตศาสตร์ ' + a[H.level], activity: $('#c-event').value || a[H.name], when: whenText(s0, e0), place: $('#c-place').value || 'โรงเรียนกุดชุมวิทยาคม',
    project: PROJECT(a[H.level]), amount: Thai.money(amt), amount_text: Thai.bahtText(amt), payee, payee_pos: $('#f-borrower_pos').value || 'ครู',
    sig_finance: signer('เจ้าหน้าที่การเงิน'), sig_vp_budget: signer('รองผู้อำนวยการกลุ่มบริหารงบประมาณ'), sig_director: dirName(), director_title: dirTitle(),
    checker1: ck('#f-checker1'), checker2: ck('#f-checker2'), checker3: ck('#f-checker3'),
    sig_head: signer(a[H.level] === 'ม.ต้น' ? 'หัวหน้าห้องเรียนพิเศษ ม.ต้น' : 'หัวหน้าห้องเรียนพิเศษ ม.ปลาย') || a[H.owner], sig_vp: signer('รองผู้อำนวยการกลุ่มบริหารวิชาการ'),
  }), safeName(`จ้างทำอาหาร-${a[H.code]}-${s0}.docx`));
}
// ---------- หลังจบงาน: ส่งใช้เงินยืม (ใบยืมละ 1 บันทึก) + รายงานไปราชการ + เอกสารแนบ 2 รวมไฟล์เดียว ----------
const RP = ['ใบสำคัญรับเงิน', 'ใบเสร็จรับเงิน', 'บิลเงินสด', 'ใบเบิกค่าใช้จ่ายในการเดินทางไปราชการ', 'เงินสดคืน'];
// ประมาณยอดหลักฐานจากรายการในใบยืม (แก้ได้): นักเรียนเงินสด/วิทยากร = ใบสำคัญ · ไปราชการ = ใบเบิกเดินทาง · อื่น ๆ = ใบเสร็จ
function repayGuess(items) {
  const v = [0, 0, 0, 0, 0];
  items.forEach(it => { const n0 = it.name, x = amountOf(it); v[/เบี้ยเลี้ยงนักเรียน|วิทยากร/.test(n0) ? 0 : /เบี้ยเลี้ยงครู|ที่พัก|น้ำมัน|พาหนะ/.test(n0) ? 3 : 1] += x; });
  return v;
}
function renderRepay() {
  const box = $('#repay-loans'); if (!box) return;
  const loans = Object.values(S.loans || {});
  if (!loans.length) { box.innerHTML = '<p class="muted small">ยังไม่มีใบยืมในรอบนี้ ถ้าเลือกยืมเงินไว้ ระบบจะคำนวณใบยืมให้ตอนกดออกเอกสารหลังจบงาน</p>'; return; }
  box.innerHTML = loans.map(L => { const g = repayGuess(L.items); return `<div class="rp" data-pre="${L.pre}">
    <h3>ใบยืม ${esc(L.act[H.code])} · ${esc(L.borrower)} · ${Thai.money(L.total)} บาท</h3>
    <div class="fields">
      <label>สัญญายืมเลขที่ <input data-k="no" placeholder="เว้นว่างได้"></label>
      <label>สัญญายืมลงวันที่ <input data-k="date" placeholder="เว้นว่างได้"></label>
      ${RP.map((t, k) => `<label>${t} (บาท) <input data-k="r${k}" inputmode="decimal" value="${g[k] ? g[k] : ''}"></label>`).join('')}
    </div></div>`; }).join('');
}
const rpVal = (pre, k) => { const el = $(`.rp[data-pre="${pre}"] [data-k="${k}"]`); return el ? el.value.trim() : ''; };
async function repayBlob(L) {
  const a = L.act, parts = [0, 1, 2, 3, 4].map(k => num(rpVal(L.pre, 'r' + k))), rt = parts.reduce((z, x) => z + x, 0);
  const d = Thai.thDate(new Date()), dots = '..........';
  return { blob: await fillDocx('templates/repay.docx', {
    doc_no: '....................', day: d.day, month: d.month, year: d.year, borrower: L.borrower || a[H.owner], borrower_pos: L.pos || 'ครู',
    loan_no: rpVal(L.pre, 'no') || '....................', loan_date: rpVal(L.pre, 'date') || '....................',
    project: PROJECT(a[H.level]), activity: a[H.name], loan_total: Thai.money(L.total), loan_text: Thai.bahtText(L.total),
    r1: parts[0] ? Thai.money(parts[0]) : dots, r2: parts[1] ? Thai.money(parts[1]) : dots, r3: parts[2] ? Thai.money(parts[2]) : dots, r4: parts[3] ? Thai.money(parts[3]) : dots, r5: parts[4] ? Thai.money(parts[4]) : dots,
    r_total: rt ? Thai.money(rt) : dots, r_text: rt ? Thai.bahtText(rt) : '..............................',
    sig_finance: signer('เจ้าหน้าที่การเงิน'), sig_budget_head: signer('หัวหน้ากลุ่มบริหารงบประมาณ'), sig_vp_budget: signer('รองผู้อำนวยการกลุ่มบริหารงบประมาณ'), sig_director: dirName(), director_title: dirTitle(),
  }), warn: rt && Math.abs(rt - L.total) > 0.009 ? `ใบยืม ${a[H.code]}: ยอดส่งใช้ ${Thai.money(rt)} ไม่เท่ายอดยืม ${Thai.money(L.total)} บาท` : '' };
}
async function genAfter() {
  const a = S.act, msg = $('#after-msg'), travel = S.mode === 'contest' || S.mode === 'camp';
  msg.className = 'note'; msg.textContent = 'กำลังออกเอกสารหลังจบงาน...';
  try {
    if (!S.loans || !Object.keys(S.loans).length) {
      // ยังไม่ได้ออกชุดเอกสารในรอบนี้: คำนวณใบยืมแบบไม่ดาวน์โหลดและไม่บันทึกบัญชี
      S.dryRun = true; try { await genSet(); } finally { S.dryRun = false; }
    }
    const blobs = [], notes = [], warns = [];
    for (const pre of ['f', 't']) { const L = (S.loans || {})[pre]; if (!L) continue; const x = await repayBlob(L); blobs.push(x.blob); notes.push('ส่งใช้เงินยืม ' + L.act[H.code]); if (x.warn) warns.push(x.warn); }
    if (travel) {
      const rp = await reportBlobs();
      blobs.push(...rp.blobs); notes.push(...rp.notes);
      if (!$('#t-order_no').value.trim()) warns.push('ยังไม่ได้กรอกเลขคำสั่งไปราชการ (ในส่วน "เลขที่หนังสือ/คำสั่ง") รายงานเว้นจุดไว้');
    }
    if (!blobs.length) throw new Error('ไม่มีใบยืมและไม่ใช่งานไปราชการ จึงไม่มีเอกสารหลังจบงาน');
    const out = blobs.length > 1 ? await mergeDocx(blobs) : blobs[0];
    download(out, safeName(`หลังจบงาน-${a[H.code]}-${$('#c-start').value || 'ไม่ระบุวัน'}.docx`));
    msg.className = warns.length ? 'note warn' : 'note ok';
    msg.textContent = `ดาวน์โหลดไฟล์เดียว: ${notes.map((t, i) => `${i + 1}) ${t}`).join(' · ')}` + (warns.length ? ' · ⚠ ' + warns.join(' · ') : '');
  } catch (e) { msg.className = 'note warn'; msg.textContent = 'ออกเอกสารไม่สำเร็จ: ' + e.message; }
}

// ---------- หน้า ทำเอกสารทั้งชุด (3 แบบ) ----------
const MODE_NOTE = {
  contest: 'ขอใช้โครงการ (ค่าใช้จ่ายนักเรียน) · ขอใช้โครงการแหล่งเงินไปราชการ · ขอไปราชการ + ขอใช้งบไปราชการ (แนบรายชื่อนักเรียน) · ทป.03 · คำสั่งครูควบคุม · หนังสือผู้ปกครอง · ลงทะเบียน · ใบยืม · หลังจบงาน: รายงานไปราชการ',
  school: 'ขอใช้โครงการ · คำสั่งแต่งตั้ง · หนังสือผู้ปกครอง (เฉพาะวันหยุด/ค้างคืน/เลยเวลาราชการ) · ลงทะเบียน · ใบยืม',
  camp: 'ขอใช้โครงการ (กิจกรรม + แหล่งเงินไปราชการ) · ขอไปราชการ + ขอใช้งบไปราชการ · ทป.03 · คำสั่งแต่งตั้ง · หนังสือผู้ปกครอง · ลงทะเบียน · ใบยืม (ตัดค่าจ้างรถ) · ค้างคืนส่ง สพม.: ใช้ชุดนี้ แนบสำเนากรมธรรม์ประกันอุบัติเหตุเพิ่มเอง · หลังจบงาน: รายงานไปราชการ',
};
function guessMode(a) {
  const t = a[H.name] + ' ' + (a[H.note] || '');
  return /แข่ง|เลิศ|ศักยภาพ/.test(t) ? 'contest' : /ค่าย|ค้างคืน|ทัศนศึกษา|จ\.|จังหวัด/.test(t) && !/ในโรงเรียน/.test(t) ? 'camp' : 'school';
}
// คำถาม "มีเลขหนังสือ/คำสั่งแล้วหรือยัง" — ยังไม่มี = ล้างค่าและเว้นจุดในเอกสาร
function setQ(q, yes) {
  const box = $(`.q[data-q="${q}"]`); if (!box) return;
  $$('.q-seg button', box).forEach(b => { const on = (b.dataset.v === 'yes') === yes; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  $('.q-fields', box).hidden = !yes;
  if (!yes) $$('input', box).forEach(i => { i.value = ''; });
}
function parentQ() { const b = $('.q[data-q="let"]'); if (b) b.hidden = !$('#s-need-parent').checked; }
function applyMode(m) {
  S.mode = m;
  $$('#set-mode button').forEach(b => { b.classList.toggle('on', b.dataset.mode === m); b.setAttribute('aria-pressed', b.dataset.mode === m); });
  $$('#view-set [data-modes]').forEach(el => { el.hidden = !el.dataset.modes.split(' ').includes(m); });
  $('#set-mode-note').textContent = 'เอกสารที่จะได้: ' + MODE_NOTE[m];
  $('#s-kind').value = m;
  S.groups = presetGroups(m, S.act, studentCtx()); renderGroups(); $('#s-supervisors').innerHTML = ''; renderSupervisors(); autoTexts();
  $('#s-need-parent-wrap').hidden = m !== 'school';
  $('#s-need-parent').checked = m !== 'school';
  parentQ();
  if (m === 'contest' || m === 'camp') { const dev = DEV_SRC[S.act[H.level]]; if (dev) { $('#t-src').value = dev; srcChanged(); travelCalc(); } }
  renderRooms();
}
function syncCommon() {
  const ev = $('#c-event').value.trim(), pl = $('#c-place').value.trim(), s0 = $('#c-start').value, e0 = $('#c-end').value;
  const set = (id, v, evt = 'input') => { const el = $(id); if (el && el.value !== v) { el.value = v; el.dispatchEvent(new Event(evt)); } };
  set('#s-event', ev); set('#s-place', pl); set('#s-start', s0); set('#s-end', e0 || s0); set('#s-purpose', $('#c-purpose').value.trim());
  set('#f-place', pl); set('#f-act_start', s0, 'change'); set('#f-act_end', e0, 'change');
  set('#t-place', pl); set('#t-start', s0); set('#t-end', e0 || s0);
  if (!$('#t-subject').dataset.edited && ev) $('#t-subject').value = `นำนักเรียนห้องเรียนพิเศษวิทยาศาสตร์และคณิตศาสตร์ ${S.act[H.level]} เข้าร่วม${ev}`;
  travelCalc();
}
function openSet(code) {
  if (cfg.url && !S.user) { showLogin(code); return; } // ขอใช้ต้องเข้าสู่ระบบก่อน (ไม่เชื่อมชีต = โหมดทดลอง)
  openForm(code); openTravel(code); openStudent(code);
  const a = S.act;
  $('#set-head').innerHTML = `<div class="muted small">${esc(PROJECT(a[H.level]))}</div><h1>${esc(a[H.code])} · ${esc(a[H.name])}</h1><div class="muted">ผู้รับผิดชอบกิจกรรม: ${esc(a[H.owner])}</div>`;
  ['#c-place', '#c-start', '#c-end', '#c-purpose', '#p-other', '#p-stime', '#p-etime', '#p-people', '#p-tables', '#p-chairs', '#p-breaks', '#p-eother'].forEach(id => { $(id).value = ''; });
  S.loans = {}; renderRepay(); $('#after-msg').textContent = '';
  $('#p-venue').value = ''; ['#h-food', '#p-sound', '#p-proj', '#p-sofa', '#p-plan'].forEach(id => { $(id).checked = false; }); $('#p-warn').textContent = ''; $('#h-sum').textContent = '';
  $('#c-event').value = a[H.name];
  ['ord', 'let', 'trv'].forEach(q => setQ(q, false));
  $('#c-acting').value = '';
  $('#set-record').checked = S.auth; $('#set-record').disabled = !S.auth;
  delete $('#t-subject').dataset.edited;
  $('#set-msg').textContent = '';
  applyMode(guessMode(a));
  syncCommon();
  renderRooms();
  show('set');
}
const RANK = [[/^1 |ขออนุญาตดำเนินกิจกรรม/, 1], [/งานบุคคล|ขออนุญาตไปราชการ/, 3], [/การเงิน|ขอใช้งบไปราชการ/, 4], [/ทป03/, 5], [/ทป01/, 6], [/จ้าง/, 7], [/คำสั่ง/, 8], [/ผู้ปกครอง/, 9], [/ลงทะเบียน/, 10], [/ใบยืม/, 11]];
const rankOf = n => (RANK.find(([re]) => re.test(n)) || [0, 99])[1];
async function genSet() {
  const a = S.act, m = S.mode, msg = $('#set-msg'), dry = !!S.dryRun;
  if (!dry) { msg.className = 'note'; msg.textContent = 'กำลังออกเอกสาร...'; }
  $('#f-record').checked = $('#t-record').checked = !dry && $('#set-record').checked && S.auth;
  S.collect = []; S.loans = {};
  try {
    const travel = m === 'contest' || m === 'camp';
    const same = travel && $('#t-src').value === a[H.code];
    let extra = [];
    if (travel) {
      // คำนวณรายการไปราชการก่อน เพื่อแยกส่วนของนักเรียน/รวมเมื่อแหล่งเงินเป็นกิจกรรมเดียวกัน
      const x = travelNums();
      if (m === 'contest' || same) {
        if (x.fTotal) extra.push({ name: `${$('#t-f_mode').value === 'cash' ? 'เบี้ยเลี้ยงนักเรียน' : 'ค่าอาหารและอาหารว่าง'} (${x.students} คน × ${Thai.money(x.fRate)} บาท)`, amount: x.fTotal });
        if (x.rTotal) extra.push({ name: 'ค่าลงทะเบียน', amount: x.rTotal });
      }
    }
    const before = S.collect.length;
    if (travel && same) $('#t-record').checked = false; // บันทึกบัญชีครั้งเดียวผ่านบันทึกขอใช้ของกิจกรรม
    if (travel && same) {
      // แหล่งเงินคือกิจกรรมเดียวกัน: เอารายการครูรวมเข้าบันทึกขอใช้ฉบับเดียว
      S.collect = []; await genTravel({ teacherOnly: true, skipSrcApproval: true, skipTravelLoan: true, dryItems: true });
      const tItems = (S.travelItems || []).slice(); const travelDocs = S.collect; S.collect = [];
      await genApproval([...extra, ...tItems]);
      S.collect.push(...travelDocs);
    } else {
      await genApproval(extra);
      if (travel) await genTravel({ teacherOnly: m === 'contest' });
    }
    if (m === 'school') await genTp01();
    if ($('#h-food').checked) await genFood();
    S.skipParent = m === 'school' && !$('#s-need-parent').checked;
    await genStudent();
    S.skipParent = false;
    const errs = [$('#gen-msg'), $('#travel-msg'), $('#student-msg')].map(e => e.textContent).filter(t => /ไม่สำเร็จ|กรุณา/.test(t));
    if (errs.length) throw new Error(errs.join(' · '));
    const docs = S.collect.map((d, i) => ({ ...d, i })).sort((p, q) => rankOf(p.name) - rankOf(q.name) || p.i - q.i);
    S.collect = null;
    renderRepay();
    if (dry) return;
    const merged = await mergeDocx(docs.map(d => d.blob));
    download(merged, safeName(`ชุดเอกสาร-${a[H.code]}-${$('#c-event').value.slice(0, 40).trim()}-${$('#c-start').value || 'ไม่ระบุวัน'}.docx`));
    msg.className = 'note ok';
    msg.textContent = `ดาวน์โหลดไฟล์เดียว ${docs.length} ฉบับ เรียงตามลำดับยื่น: ` + docs.map((d, i) => `${i + 1}) ${d.name.replace(/\.docx$/, '').replace(/^\d+ /, '')}`).join(' · ');
  } catch (e) {
    S.collect = null; msg.className = 'note warn'; msg.textContent = 'ออกเอกสารไม่สำเร็จ: ' + e.message;
    if (dry) throw e;
  }
}

// ---------- ปฏิทินงาน ----------
// ข้อมูลมาจากรายการในบัญชีคุมงบ (คอลัมน์ วันเริ่ม/วันสิ้นสุด/สถานที่/ประเภท) ถ้ายังไม่เชื่อมชีต ใช้รายการที่ออกในรอบนี้
S.events = [];
S.calMonth = (() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); })();
const SCHOOL_VENUES = /หอประชุม|ห้องประชุม|ห้องเกียรติยศ|ห้องสมุด|ห้องบูรณาการ|ห้องคอม|โดม|อาคารกีฬา|โรงเรียนกุดชุมวิทยาคม/;
function addLocalEvent(e) { S.events.push(e); renderCal(); }
function isoDay(d) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
function minusWorkdays(iso, n) { const d = new Date(iso); while (n > 0) { d.setDate(d.getDate() - 1); if (d.getDay() % 6) n--; } return isoDay(d); }
function calEvents() {
  const fromSheet = (S.data?.payments || []).filter(p => p['วันเริ่ม'] && p['สถานะ'] !== 'ยกเลิก').map(p => ({
    code: p['รหัสกิจกรรม'], title: p['รายการ/เรื่อง'], start: String(p['วันเริ่ม']).slice(0, 10), end: String(p['วันสิ้นสุด'] || p['วันเริ่ม']).slice(0, 10), place: p['สถานที่'], kind: p['ประเภท'],
  }));
  const ev = [...fromSheet, ...S.events].map(e => ({ ...e, cls: String(e.code).startsWith('ต') ? 'lo' : 'up' }));
  // กำหนดยื่น ทป.01 ขอใช้สถานที่ในโรงเรียน: ล่วงหน้า 3 วันทำการ
  ev.filter(e => e.kind === 'กิจกรรม' && SCHOOL_VENUES.test(e.place || '')).forEach(e => {
    const dl = minusWorkdays(e.start, 3);
    ev.push({ code: e.code, title: 'กำหนดยื่น ทป.01 ขอใช้สถานที่: ' + e.title, start: dl, end: dl, kind: 'กำหนดส่ง', cls: 'dl' });
  });
  return ev;
}
function renderCal() {
  if (!$('#cal')) return;
  const m = S.calMonth, ev = calEvents();
  $('#cal-title').textContent = `${Thai.MONTHS[m.getMonth()]} ${m.getFullYear() + 543}`;
  const first = new Date(m.getFullYear(), m.getMonth(), 1), start = new Date(first); start.setDate(1 - first.getDay());
  const today = isoDay(new Date());
  let html = ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'].map(d => `<div class="dow">${d}</div>`).join('');
  for (let i = 0; i < 42; i++) {
    const d = new Date(start); d.setDate(start.getDate() + i); const k = isoDay(d);
    const todays = ev.filter(e => e.start <= k && k <= e.end);
    html += `<div class="day ${d.getMonth() !== m.getMonth() ? 'out' : ''} ${k === today ? 'today' : ''}"><div class="num">${d.getDate()}</div>${todays.map(e => `<i class="ev ${e.cls}" title="${esc(e.code + ' ' + e.title + (e.place ? ' · ' + e.place : ''))}">${esc(e.title)}</i>`).join('')}</div>`;
  }
  $('#cal').innerHTML = html;
  const mk = `${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, '0')}`;
  const list = ev.filter(e => e.start.slice(0, 7) <= mk && mk <= e.end.slice(0, 7)).sort((x, y) => x.start.localeCompare(y.start));
  $('#cal-list').innerHTML = `<h2>รายการเดือนนี้</h2>` + (list.length ? '<ul>' + list.map(e => `<li><b>${esc(rangeText(e.start, e.end))}</b> · ${esc(e.code)} ${esc(e.title)}${e.place ? ' · ' + esc(e.place) : ''}</li>`).join('') + '</ul>'
    : `<p class="muted">ยังไม่มีงานในเดือนนี้${S.live ? '' : ' (ยังไม่เชื่อมชีต ปฏิทินแสดงเฉพาะรายการที่ออกเอกสารในรอบนี้)'}</p>`);
}

// ---------- การนำทาง ----------
function show(view) {
  if (view === 'form' || view === 'travel' || view === 'student') view = 'set';
  $$('.view').forEach(v => v.hidden = v.id !== 'view-' + view);
  $$('.tabs button').forEach(b => b.classList.toggle('on', b.dataset.view === view || (view === 'set' && b.dataset.view === 'acts')));
  window.scrollTo(0, 0);
}

document.addEventListener('DOMContentLoaded', () => {
  if (DEMO) $('#app').insertAdjacentHTML('afterbegin', '<div class="note warn demo-bar">โหมดทดลอง: ลองออกเอกสารได้ทุกแบบ แต่ไม่บันทึกลงบัญชีคุมงบ และรายชื่อนักเรียนเป็นชื่อสมมติ · ใช้งานจริงให้เปิดลิงก์ปกติแล้วเข้าสู่ระบบ</div>');
  try { localStorage.removeItem('gsmp.key'); } catch {} // เลิกใช้รหัส KEY ในเบราว์เซอร์ ใช้การล็อกอินแทน
  $$('.tabs button').forEach(b => b.onclick = () => show(b.dataset.view));
  $$('[data-back]').forEach(b => b.onclick = () => show('acts'));
  $('#only-test').onchange = e => { S.onlyTest = e.target.checked; renderActs(); };
  $('#add-item').onclick = () => { S.items.push({ name: '', amount: '', note: '' }); renderItems(); };
  $('#gen-approval').onclick = () => genApproval();
  $('#gen-set').onclick = genSet;
  $('#gen-after').onclick = genAfter;
  ['#p-venue', '#c-start'].forEach(id => $(id).addEventListener('change', tp01Warn));
  $('#h-food').addEventListener('change', () => { const t = foodAmount(); $('#h-sum').textContent = t ? `ยอดจ้างทำอาหาร ${Thai.money(t)} บาท` : 'ยังไม่มีรายการค่าอาหารในตารางค่าใช้จ่าย'; });
  $$('#set-mode button').forEach(b => b.onclick = () => applyMode(b.dataset.mode));
  $$('.q').forEach(box => $$('.q-seg button', box).forEach(b => b.onclick = () => setQ(box.dataset.q, b.dataset.v === 'yes')));
  $('#s-need-parent').addEventListener('change', parentQ);
  ['#c-event', '#c-place', '#c-start', '#c-end', '#c-purpose'].forEach(id => $(id).addEventListener('input', syncCommon));
  ['#c-start', '#c-end'].forEach(id => $(id).addEventListener('change', syncCommon));
  $('#t-subject').addEventListener('input', () => { $('#t-subject').dataset.edited = '1'; });
  $('#gen-student').onclick = genStudent;
  $('#s-pull').onclick = pullStudents;
  $('#s-add-group').onclick = () => { S.groups.push({ title: 'คณะกรรมการ...', members: '', duties: 'ปฏิบัติหน้าที่อื่น ๆ ตามที่ได้รับมอบหมาย' }); renderGroups(); };
  $('#s-students').addEventListener('input', () => { S.stText[S.act[H.code]] = $('#s-students').value; $('#t-stlist').value = $('#s-students').value; { const n0 = parseStudents($('#s-students').value).length; if (n0) { $('#t-students').value = String(n0); travelCalc(); } } renderSupervisors(); autoTexts(); });
  $('#t-stlist').addEventListener('input', () => { S.stText[S.act[H.code]] = $('#t-stlist').value; const n0 = parseStudents($('#t-stlist').value).length; if (n0) { $('#t-students').value = String(n0); travelCalc(); } });
  ['#s-subject', '#s-intro', '#s-pbody'].forEach(id => $(id).addEventListener('input', () => { $(id).dataset.edited = '1'; }));
  ['#s-event', '#s-place', '#s-start', '#s-end', '#s-purpose'].forEach(id => $(id).addEventListener('input', () => autoTexts()));
  $('#s-kind').addEventListener('change', () => { S.groups = presetGroups($('#s-kind').value, S.act, studentCtx()); renderGroups(); $('#s-supervisors').innerHTML = ''; renderSupervisors(); autoTexts(); });
  ['#f-act_start', '#f-act_end'].forEach(id => $(id).addEventListener('change', actChanged));
  $('#cal-prev').onclick = () => { S.calMonth = new Date(S.calMonth.getFullYear(), S.calMonth.getMonth() - 1, 1); renderCal(); };
  $('#cal-next').onclick = () => { S.calMonth = new Date(S.calMonth.getFullYear(), S.calMonth.getMonth() + 1, 1); renderCal(); };
  $('#f-date').addEventListener('change', actChanged);
  $('#gen-travel').onclick = () => genTravel();
  $('#add-person').onclick = () => { S.people.push({ name: '', position: 'ครู', allow: true }); renderPeople(); };
  $('#t-night').onchange = applyNight;
  $('#t-place').addEventListener('input', mapLink); mapLink();
  $('#t-src').addEventListener('change', () => { srcChanged(); travelCalc(); renderRooms(); });
  $('#led-xlsx').onclick = () => exportRoomsXlsx().catch(e => { $('#led-room-table').insertAdjacentHTML('afterbegin', `<div class="note warn">${esc(e.message)}</div>`); });
  $('#t-car').addEventListener('change', () => { $('#t-driver-wrap').hidden = $('#t-tp03').hidden = $('#t-car').value !== 'gov'; if ($('#t-car').value !== 'gov') { $('#t-driver').value = ''; setDriver(); } });
  $('#t-driver').addEventListener('change', setDriver);
  ['#t-km', '#t-km_rate', '#t-src_used', '#t-start', '#t-end', '#t-a_rate', '#t-a_days', '#t-t_total', '#t-h_nights', '#t-h_rate', '#t-h_rooms', '#t-students', '#t-f_rate', '#t-r_total', '#t-src']
    .forEach(id => $(id).addEventListener('input', travelCalc));
  $('#reload').onclick = load;
  $('#s-url').value = cfg.url;
  $('#login-btn').onclick = () => { if (S.user) { cfg.saveLogin(''); cfg.saveAdmin(''); load(); show('acts'); } else showLogin(); };
  $('#l-name').addEventListener('change', loginMode);
  $('#l-go').onclick = doLogin;
  $('#l-pin').addEventListener('keydown', e => { if (e.key === 'Enter' && $('#l-pin2-wrap').hidden) doLogin(); });
  $('#cp-go').onclick = changePin;
  $('#s-admin').value = cfg.admin;
  $('#s-save').onclick = async () => {
    cfg.save($('#s-url').value.trim());
    const m = $('#s-msg');
    try { await api('GET'); m.className = 'note ok'; m.textContent = 'เชื่อมสำเร็จ'; load(); }
    catch (e) { m.className = 'note warn'; m.textContent = 'เชื่อมไม่สำเร็จ: ' + e.message; }
  };
  $('#a-save').onclick = async () => {
    const m = $('#a-msg'), v = $('#s-admin').value.trim();
    cfg.saveAdmin(v);
    if (!v) { m.className = 'note'; m.textContent = 'ล้างรหัสผู้ดูแลแล้ว'; renderLedger(); return; }
    try { await api('POST', { action: 'checkAdmin' }); m.className = 'note ok'; m.textContent = 'เข้าหลังบ้านได้ (ดูที่แท็บบัญชีคุมงบ)'; renderLedger(); }
    catch (e) { cfg.saveAdmin(''); m.className = 'note warn'; m.textContent = 'รหัสผู้ดูแลไม่ถูกต้อง: ' + e.message; }
  };
  load();
});
