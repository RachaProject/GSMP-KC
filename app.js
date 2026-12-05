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
const cfg = {
  get url() { try { return localStorage.getItem('gsmp.url') || ''; } catch { return ''; } },
  get key() { try { return localStorage.getItem('gsmp.key') || ''; } catch { return ''; } },
  save(url, key) { try { localStorage.setItem('gsmp.url', url); localStorage.setItem('gsmp.key', key); } catch {} },
};

async function api(method, payload) {
  if (!cfg.url) throw new Error('ยังไม่ได้ตั้งค่า URL ของบัญชีคุมงบ');
  let res;
  if (method === 'GET') {
    const q = new URLSearchParams({ key: cfg.key, ...(payload || {}) });
    res = await fetch(cfg.url + '?' + q.toString());
  } else {
    res = await fetch(cfg.url, { method: 'POST', body: JSON.stringify({ key: cfg.key, ...payload }) });
  }
  const j = await res.json();
  if (j.ok === false) throw new Error(j.error);
  return j;
}

async function load() {
  const conn = $('#conn');
  try {
    if (cfg.url) {
      S.data = await api('GET');
      S.live = true;
      conn.textContent = 'เชื่อมบัญชีคุมงบแล้ว';
      conn.className = 'pill ok';
    } else throw new Error('offline');
  } catch (e) {
    S.data = await (await fetch('data/base.json')).json();
    S.live = false;
    conn.textContent = e.message === 'offline' ? 'ใช้ข้อมูลตั้งต้น (ยังไม่เชื่อมชีต)' : 'เชื่อมชีตไม่ได้: ' + e.message;
    conn.className = 'pill';
  }
  renderActs();
  renderLedger();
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
      <button class="btn" data-open="${esc(a[H.code])}">ออกเอกสาร</button>
    </article>`;
  }).join('') : '<div class="empty card">ไม่มีกิจกรรมในตัวเลือกนี้</div>';
  $$('[data-open]').forEach(b => b.onclick = () => openForm(b.dataset.open));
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
  $('#f-record').checked = S.live;
  $('#f-record').disabled = !S.live;
  $('#gen-msg').textContent = '';
  renderItems();
  show('form');
}

function renderItems() {
  $('#items tbody').innerHTML = S.items.map((it, i) => `<tr>
    <td>${i + 1}</td>
    <td><input data-i="${i}" data-k="name" value="${esc(it.name)}" placeholder="เช่น ค่าอาหารและอาหารว่าง (30 คน × 120 บาท)"></td>
    <td><input data-i="${i}" data-k="amount" value="${esc(it.amount)}" inputmode="decimal" class="r"></td>
    <td><input data-i="${i}" data-k="note" value="${esc(it.note)}"></td>
    <td><button class="link" data-del="${i}" aria-label="ลบรายการที่ ${i + 1}">ลบ</button></td></tr>`).join('');
  $$('#items input').forEach(inp => inp.oninput = () => { S.items[inp.dataset.i][inp.dataset.k] = inp.value; updateTotal(); });
  $$('[data-del]').forEach(b => b.onclick = () => { S.items.splice(+b.dataset.del, 1); if (!S.items.length) S.items.push({ name: '', amount: '', note: '' }); renderItems(); });
  updateTotal();
}

function total() { return S.items.reduce((s, it) => s + (Number(String(it.amount).replace(/,/g, '')) || 0), 0); }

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

async function genApproval() {
  const a = S.act, msg = $('#gen-msg');
  const items = S.items.filter(it => it.name || it.amount);
  if (!items.length) { msg.className = 'note warn'; msg.textContent = 'กรุณาใส่รายการค่าใช้จ่ายอย่างน้อย 1 รายการ'; return; }
  const t = total();
  const d = Thai.thDate($('#f-date').value || new Date());
  const vpRole = $('#f-vp').value;
  const lv = a[H.level];
  const dots = '..................................................';
  const rows = items.map((it, i) => ({ no: String(i + 1), name: it.name, amount: Thai.money(Number(String(it.amount).replace(/,/g, '')) || 0), note: it.note }));
  while (rows.length < 15) rows.push({ no: '', name: '', amount: '', note: '' });
  const data = {
    admin_group: $('#f-admin_group').value, unit: $('#f-unit').value,
    doc_no: $('#f-doc_no').value || '........', doc_year: d.year, day: d.day, month: d.month, year: d.year,
    program: 'วิทยาศาสตร์ คณิตศาสตร์ ' + lv, project: PROJECT(lv), activity: a[H.name],
    budget_year: $('#f-budget_year').value, act_date: $('#f-act_date').value || '..............................',
    term: String(a[H.term]), academic_year: String(a[H.year]), amount: Thai.money(t),
    owner_name: a[H.owner], vp_name: signer(vpRole), vp_group: vpRole.replace('รองผู้อำนวยการกลุ่มบริหาร', ''),
    plan_allocated: String(a[H.budget]).trim() === '' ? '..........' : Thai.money(num(a[H.budget])),
    plan_used: String(a[H.budget]).trim() === '' ? '..........' : Thai.money(num(a[H.used]) + num(a[H.held])),
    sig_plan: signer('หัวหน้างานนโยบายและแผน'), sig_finance: signer('เจ้าหน้าที่การเงิน'),
    sig_vp_budget: signer('รองผู้อำนวยการกลุ่มบริหารงบประมาณ'), sig_director: signer('ผู้อำนวยการ'),
    sig_supply: signer('เจ้าหน้าที่พัสดุ'),
    checker1: $('#f-checker1').value ? ' ' + $('#f-checker1').value : dots,
    checker2: $('#f-checker2').value ? ' ' + $('#f-checker2').value : dots,
    checker3: $('#f-checker3').value ? ' ' + $('#f-checker3').value : dots,
    items: rows, total: Thai.money(t),
  };
  try {
    const blob = await fillDocx('templates/approval.docx', data);
    download(blob, `ขออนุญาตดำเนินกิจกรรม-${a[H.code]}-${a[H.name]}.docx`.replace(/[^\p{L}\p{M}\p{N}\s._-]/gu, ''));
    msg.className = 'note ok'; msg.textContent = 'ดาวน์โหลดเอกสารแล้ว';
    if ($('#f-record').checked && S.live) {
      const r = await api('POST', { action: 'addPayment', row: {
        year: d.year, activity: a[H.code], date: $('#f-date').value, title: 'ขออนุญาตดำเนินกิจกรรม ' + a[H.name],
        requester: a[H.owner], amount: t, borrow: 'ไม่ยืม', status: 'ขออนุมัติ',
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
  const prep = v => Array.isArray(v) ? v.map(prep) : (v && typeof v === 'object') ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, prep(x)])) : Thai.breakThai(Thai.arabic(v));
  const doc = new window.docxtemplater(new PizZip(buf), { paragraphLoop: true, linebreaks: true, nullGetter: () => '' });
  doc.render(prep(data));
  return doc.getZip().generate({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
}

function download(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

// ---------- หน้า บัญชีคุมงบ ----------
function renderLedger() {
  const pays = S.data.payments || [];
  const t = $('#pay-table');
  if (!S.live) { t.innerHTML = '<tr><td class="empty">ยังไม่เชื่อมบัญชีคุมงบ ไปที่ "ตั้งค่า" ก่อน</td></tr>'; return; }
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

// ---------- การนำทาง ----------
function show(view) {
  $$('.view').forEach(v => v.hidden = v.id !== 'view-' + view);
  $$('.tabs button').forEach(b => b.classList.toggle('on', b.dataset.view === view || (view === 'form' && b.dataset.view === 'acts')));
  window.scrollTo(0, 0);
}

document.addEventListener('DOMContentLoaded', () => {
  $$('.tabs button').forEach(b => b.onclick = () => show(b.dataset.view));
  $$('[data-back]').forEach(b => b.onclick = () => show('acts'));
  $('#only-test').onchange = e => { S.onlyTest = e.target.checked; renderActs(); };
  $('#add-item').onclick = () => { S.items.push({ name: '', amount: '', note: '' }); renderItems(); };
  $('#gen-approval').onclick = genApproval;
  $('#reload').onclick = load;
  $('#s-url').value = cfg.url; $('#s-key').value = cfg.key;
  $('#s-save').onclick = async () => {
    cfg.save($('#s-url').value.trim(), $('#s-key').value.trim());
    const m = $('#s-msg');
    try { await api('GET'); m.className = 'note ok'; m.textContent = 'เชื่อมสำเร็จ'; load(); }
    catch (e) { m.className = 'note warn'; m.textContent = 'เชื่อมไม่สำเร็จ: ' + e.message; }
  };
  load();
});
