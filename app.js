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
      if (!S.data.estimates) S.data.estimates = (await (await fetch('data/base.json')).json()).estimates || [];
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
  renderCal();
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
      <div class="row gap"><button class="btn" style="flex:1" data-open="${esc(a[H.code])}">ขออนุญาตดำเนินกิจกรรม</button>
      <button class="btn ghost" style="flex:1" data-travel="${esc(a[H.code])}">ไปราชการ</button></div>
    </article>`;
  }).join('') : '<div class="empty card">ไม่มีกิจกรรมในตัวเลือกนี้</div>';
  $$('[data-open]').forEach(b => b.onclick = () => openForm(b.dataset.open));
  $$('[data-travel]').forEach(b => b.onclick = () => openTravel(b.dataset.travel));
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
  $('#f-plan_used').value = usedOf(a);
  $('#f-act_start').value = ''; $('#f-act_end').value = ''; $('#f-place').value = '';
  actChanged();
  renderEst(a);
  $('#f-record').checked = S.live;
  $('#f-record').disabled = !S.live;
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
function usedOf(a) { return String(a[H.budget]).trim() === '' ? '' : String(num(a[H.used]) + num(a[H.held])); }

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
  const noBudget = String(a[H.budget]).trim() === '';
  const used = String(o.used ?? '').trim();
  const ck = v => v ? ' ' + v : dots;
  return {
    admin_group: o.admin_group || 'วิชาการ', unit: o.unit || 'ห้องเรียนพิเศษวิทยาศาสตร์ คณิตศาสตร์ ' + lv,
    doc_no: o.doc_no || '........', doc_year: d.year, day: d.day, month: d.month, year: d.year,
    program: 'วิทยาศาสตร์ คณิตศาสตร์ ' + lv, project: PROJECT(lv), activity: a[H.name],
    budget_year: o.budget_year || '2569', act_date: o.act_date || '..............................',
    term: o.term || String(a[H.term]), academic_year: o.acadYear || String(a[H.year]), amount: Thai.money(t),
    owner_name: a[H.owner], vp_name: signer(o.vpRole), vp_group: o.vpRole.replace('รองผู้อำนวยการกลุ่มบริหาร', ''),
    plan_allocated: noBudget ? '..........' : Thai.money(num(a[H.budget])),
    plan_used: used === '' ? '..........' : Thai.money(num(used)),
    sig_plan: signer('หัวหน้างานนโยบายและแผน'), sig_finance: signer('เจ้าหน้าที่การเงิน'),
    sig_vp_budget: signer('รองผู้อำนวยการกลุ่มบริหารงบประมาณ'), sig_director: signer('ผู้อำนวยการ'),
    sig_supply: signer('เจ้าหน้าที่พัสดุ'),
    checker1: ck(o.checkers?.[0]), checker2: ck(o.checkers?.[1]), checker3: ck(o.checkers?.[2]),
    items: rows, total: Thai.money(t),
  };
}

async function genApproval() {
  const a = S.act, msg = $('#gen-msg');
  const items = S.items.filter(it => it.name || it.amount);
  if (!items.length) { msg.className = 'note warn'; msg.textContent = 'กรุณาใส่รายการค่าใช้จ่ายอย่างน้อย 1 รายการ'; return; }
  const t = total();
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
    if (!S.live && $('#f-act_start').value) addLocalEvent({ code: a[H.code], title: a[H.name], start: $('#f-act_start').value, end: $('#f-act_end').value || $('#f-act_start').value, place: $('#f-place').value, kind: 'กิจกรรม' });
    if ($('#f-record').checked && S.live) {
      const r = await api('POST', { action: 'addPayment', row: {
        year: d.year, activity: a[H.code], date: $('#f-date').value, title: 'ขออนุญาตดำเนินกิจกรรม ' + a[H.name],
        requester: a[H.owner], amount: t, borrow: 'ไม่ยืม', status: 'ขออนุมัติ',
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
  S.people = [{ name: a[H.owner], position: 'ครู', allow: true }];
  srcChanged();
  $('#drivers').innerHTML = DRIVERS.map(d => `<option value="${esc(d.name)}">`).join('');
  $('#t-driver').value = ''; $('#t-car').value = 'gov'; $('#t-driver-wrap').hidden = $('#t-tp03').hidden = false;
  $('#t-night').checked = /ค้างคืน/.test(a[H.note] || '');
  applyNight();
  $('#t-record').checked = S.live; $('#t-record').disabled = !S.live;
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

async function genTravel() {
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
    sig_director: signer('ผู้อำนวยการ'), director_title: 'ผู้อำนวยการโรงเรียนกุดชุมวิทยาคม',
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
  const budData = { ...common, subject: ' ' + common.subject,
    party: String(Math.max(people.length - 1, 0) + x.students),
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
  if (x.fTotal) items.push({ name: `ค่าอาหารนักเรียน (${x.students} คน × ${Thai.money(x.fRate)} บาท)`, amount: x.fTotal });
  if (x.rTotal) items.push({ name: 'ค่าลงทะเบียน', amount: x.rTotal });
  const apData = src && items.length ? approvalData(src, items, {
    date: $('#t-date').value, vpRole: 'รองผู้อำนวยการกลุ่มบริหารวิชาการ', used: $('#t-src_used').value,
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
    msg.className = 'note ok'; msg.textContent = `ดาวน์โหลดเอกสาร ${k} ฉบับแล้ว`;
    if (!S.live) addLocalEvent({ code: a[H.code], title: 'ไปราชการ: ' + $('#t-subject').value, start: $('#t-start').value, end: $('#t-end').value || $('#t-start').value, place: $('#t-place').value, kind: 'ไปราชการ' });
    if ($('#t-record').checked && S.live && x.total) {
      const r = await api('POST', { action: 'addPayment', row: {
        year: d.year, activity: $('#t-src').value, date: $('#t-date').value, title: 'ไปราชการ: ' + $('#t-subject').value,
        requester: req, amount: x.total, borrow: 'ไม่ยืม', status: 'ขออนุมัติ', note: 'กิจกรรม ' + a[H.code],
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
  $$('.view').forEach(v => v.hidden = v.id !== 'view-' + view);
  $$('.tabs button').forEach(b => b.classList.toggle('on', b.dataset.view === view || ((view === 'form' || view === 'travel') && b.dataset.view === 'acts')));
  window.scrollTo(0, 0);
}

document.addEventListener('DOMContentLoaded', () => {
  $$('.tabs button').forEach(b => b.onclick = () => show(b.dataset.view));
  $$('[data-back]').forEach(b => b.onclick = () => show('acts'));
  $('#only-test').onchange = e => { S.onlyTest = e.target.checked; renderActs(); };
  $('#add-item').onclick = () => { S.items.push({ name: '', amount: '', note: '' }); renderItems(); };
  $('#gen-approval').onclick = genApproval;
  ['#f-act_start', '#f-act_end'].forEach(id => $(id).addEventListener('change', actChanged));
  $('#cal-prev').onclick = () => { S.calMonth = new Date(S.calMonth.getFullYear(), S.calMonth.getMonth() - 1, 1); renderCal(); };
  $('#cal-next').onclick = () => { S.calMonth = new Date(S.calMonth.getFullYear(), S.calMonth.getMonth() + 1, 1); renderCal(); };
  $('#f-date').addEventListener('change', actChanged);
  $('#gen-travel').onclick = genTravel;
  $('#add-person').onclick = () => { S.people.push({ name: '', position: 'ครู', allow: true }); renderPeople(); };
  $('#t-night').onchange = applyNight;
  $('#t-place').addEventListener('input', mapLink); mapLink();
  $('#t-src').addEventListener('change', () => { srcChanged(); travelCalc(); });
  $('#t-car').addEventListener('change', () => { $('#t-driver-wrap').hidden = $('#t-tp03').hidden = $('#t-car').value !== 'gov'; if ($('#t-car').value !== 'gov') { $('#t-driver').value = ''; setDriver(); } });
  $('#t-driver').addEventListener('change', setDriver);
  ['#t-km', '#t-km_rate', '#t-src_used', '#t-start', '#t-end', '#t-a_rate', '#t-a_days', '#t-t_total', '#t-h_nights', '#t-h_rate', '#t-h_rooms', '#t-students', '#t-f_rate', '#t-r_total', '#t-src']
    .forEach(id => $(id).addEventListener('input', travelCalc));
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
