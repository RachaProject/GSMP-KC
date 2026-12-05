/**
 * ตัวเชื่อมระหว่างเว็บ GSMP-KC กับ Google Sheet "บัญชีคุมงบ"
 *
 * วิธีติดตั้ง (ทำครั้งเดียว ด้วยบัญชีที่เป็นเจ้าของชีต):
 * 1. เปิดชีตบัญชีคุมงบ > ส่วนขยาย > Apps Script แล้ววางโค้ดนี้แทนของเดิม
 * 2. ตั้งค่าโปรเจกต์ (รูปเฟือง) > คุณสมบัติของสคริปต์
 *    KEY = รหัสลับยาว ๆ ที่ตั้งเอง (ใช้เซ็นบัตรผ่านของครู ไม่ต้องแจกใคร)
 *    ADMIN_KEY = รหัสหลังบ้าน (หัวหน้าวิชาการ/หัวหน้าห้องเรียนพิเศษ)
 * 3. ทำให้ใช้งานได้ > จัดการการทำให้ใช้งานได้ > แก้ไข > เวอร์ชันใหม่
 *    ประเภท: เว็บแอป · ดำเนินการในฐานะ: ฉัน · ผู้มีสิทธิ์เข้าถึง: ทุกคน
 *
 * สิทธิ์
 * - สาธารณะ (ไม่ต้องล็อกอิน): GET ?what=public → กิจกรรม ยอดใช้แต่ละครั้ง ปฏิทิน รายชื่อครู (ไม่มี PIN)
 * - ครูห้องเรียนพิเศษ: POST action=login (ชื่อ + PIN) ได้บัตรผ่าน (token) อายุ 30 วัน
 *   ครั้งแรก ช่อง PIN ในแท็บครูยังว่าง ครูตั้ง PIN 6 หลักเอง ระบบเก็บเป็นค่าแฮช (ไม่มีใครอ่าน PIN ได้)
 *   ลืม PIN: ผู้ดูแลลบช่อง PIN ของครูคนนั้นในแท็บครู แล้วให้ครูตั้งใหม่
 *   แล้วใช้ token อ่านข้อมูลเต็ม (data) และบันทึกการขอใช้ (addPayment) โดยระบบลงชื่อผู้บันทึกให้เอง
 * - หลังบ้าน: updatePayment ต้องมี token และ ADMIN_KEY
 */

const TAB = { act: 'กิจกรรม', pay: 'การเบิก', teacher: 'ครู', signer: 'ผู้ลงนาม', student: 'นักเรียน', est: 'ประมาณการโครงการ', adv: 'ครูที่ปรึกษา', rb: 'งบรายห้อง', rc: 'ตัดงบรายห้อง' };

// คอลัมน์แท็บการเบิก (K = เงินคืน เป็นสูตร ห้ามเขียนทับ) S = ผู้บันทึก (มาจากบัตรผ่าน)
const PAY_COLS = ['id', 'activity', 'date', 'title', 'requester', 'amount', 'borrow', 'borrower',
  'contract', 'actual', 'refund', 'status', 'closedDate', 'note', 'start', 'end', 'place', 'kind', 'by'];
const PUBLIC_PAY = ['เลขที่รายการ', 'รหัสกิจกรรม', 'วันที่ขอ', 'รายการ/เรื่อง', 'ยอดขอ (บาท)', 'ยอดใช้จริง (บาท)', 'สถานะ', 'วันเริ่ม', 'วันสิ้นสุด', 'สถานที่', 'ประเภท'];
const TOKEN_DAYS = 30;

function doGet(e) {
  return handle_(() => {
    const p = e.parameter || {};
    if (!p.key && (p.what || 'public') === 'public') return publicData_();
    checkKey_(p.key); // เจ้าของระบบใช้ KEY อ่านข้อมูลเต็มได้เหมือนเดิม
    if (p.what === 'students') return { students: rows_(TAB.student) };
    return fullData_();
  });
}

function doPost(e) {
  return handle_(() => {
    const body = JSON.parse(e.postData.contents || '{}');
    if (body.action === 'login') return login_(body.name, body.pin, body.newPin);
    const who = whoAmI_(body);
    if (body.action === 'data') return Object.assign(fullData_(), { user: who });
    if (body.action === 'students') return { students: rows_(TAB.student) };
    if (body.action === 'checkAdmin') { checkAdmin_(body.admin); return { ok: true, admin: true }; }
    const lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try {
      if (body.action === 'addPayment') return addPayment_(body.row || {}, who);
      if (body.action === 'updatePayment') { checkAdmin_(body.admin); return updatePayment_(body.id, body.fields || {}); }
      throw new Error('ไม่รู้จักคำสั่ง ' + body.action);
    } finally {
      lock.releaseLock();
    }
  });
}

// ---------- ข้อมูล ----------
function publicData_() {
  const pays = rows_(TAB.pay);
  const head = sheet_(TAB.pay).getRange(1, 1, 1, PAY_COLS.length).getDisplayValues()[0];
  // ส่งเฉพาะคอลัมน์ที่ไม่ใช่ข้อมูลบุคคล (ไม่ส่งผู้ขอ ผู้ยืม เลขสัญญา หมายเหตุ ผู้บันทึก)
  const keep = head.filter(h => PUBLIC_PAY.indexOf(h) >= 0);
  return {
    public: true,
    activities: rows_(TAB.act),
    payments: pays.map(r => { const o = {}; keep.forEach(h => o[h] = r[h]); return o; }),
    teachers: rows_(TAB.teacher).map(t => ({ 'ชื่อ-สกุล': t['ชื่อ-สกุล'], 'ระดับที่สังกัด': t['ระดับที่สังกัด'], hasPin: !!String(t.PIN || '').trim() })),
    roomBudgets: opt_(TAB.rb), roomCuts: opt_(TAB.rc),
    at: new Date().toISOString(),
  };
}

function fullData_() {
  const has = n => !!SpreadsheetApp.getActive().getSheetByName(n);
  return {
    activities: rows_(TAB.act),
    payments: rows_(TAB.pay),
    teachers: rows_(TAB.teacher).map(t => { const o = Object.assign({}, t); delete o.PIN; return o; }),
    signers: rows_(TAB.signer),
    estimates: has(TAB.est) ? rows_(TAB.est) : [],
    advisors: has(TAB.adv) ? rows_(TAB.adv) : [],
    roomBudgets: opt_(TAB.rb), roomCuts: opt_(TAB.rc),
    at: new Date().toISOString(),
  };
}

// ---------- ล็อกอินด้วยชื่อ + PIN ----------
function login_(name, pin, newPin) {
  name = String(name || '').trim();
  pin = String(pin || '').trim();
  const cache = CacheService.getScriptCache();
  const fk = 'fail:' + Utilities.base64EncodeWebSafe(name);
  const fails = Number(cache.get(fk) || 0);
  if (fails >= 5) throw new Error('ใส่ PIN ผิดเกิน 5 ครั้ง ลองใหม่ใน 15 นาที');
  const sh = sheet_(TAB.teacher);
  const v = sh.getDataRange().getDisplayValues();
  const head = v[0];
  const cName = head.indexOf('ชื่อ-สกุล'), cPin = head.indexOf('PIN'), cPos = head.indexOf('ตำแหน่ง'), cLv = head.indexOf('ระดับที่สังกัด');
  if (cPin < 0) throw new Error('แท็บครูยังไม่มีคอลัมน์ PIN');
  const i = v.findIndex((r, k) => k > 0 && String(r[cName]).trim() === name);
  if (i < 0) throw new Error('ไม่พบชื่อในรายชื่อครูห้องเรียนพิเศษ');
  const stored = String(v[i][cPin] || '').trim();
  let first = false;
  if (!stored) {
    // ครั้งแรก: ครูตั้ง PIN เอง
    if (!/^\d{6}$/.test(pin)) throw new Error('ตั้ง PIN เป็นตัวเลข 6 หลัก');
    sh.getRange(i + 1, cPin + 1).setValue(hashPin_(name, pin));
    first = true;
  } else if (stored !== hashPin_(name, pin)) {
    cache.put(fk, String(fails + 1), 900);
    throw new Error('PIN ไม่ถูกต้อง');
  }
  cache.remove(fk);
  if (newPin) { // เปลี่ยน PIN (ต้องใส่ PIN เดิมถูกก่อน)
    if (!/^\d{6}$/.test(String(newPin))) throw new Error('PIN ใหม่ต้องเป็นตัวเลข 6 หลัก');
    sh.getRange(i + 1, cPin + 1).setValue(hashPin_(name, String(newPin)));
  }
  const exp = Date.now() + TOKEN_DAYS * 86400000;
  const user = { name: name, position: (cPos >= 0 && v[i][cPos]) || 'ครู', level: cLv >= 0 ? v[i][cLv] : '' };
  return { ok: true, token: sign_(name + '|' + exp), user: user, exp: exp, first: first };
}

function hashPin_(name, pin) {
  const secret = PropertiesService.getScriptProperties().getProperty('KEY') || '';
  const d = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, secret + '|' + name + '|' + pin);
  return 'h:' + Utilities.base64EncodeWebSafe(d);
}

function sign_(payload) {
  const secret = PropertiesService.getScriptProperties().getProperty('KEY');
  if (!secret) throw new Error('ยังไม่ได้ตั้ง KEY ในคุณสมบัติของสคริปต์');
  const mac = Utilities.computeHmacSha256Signature(payload, secret);
  return Utilities.base64EncodeWebSafe(payload) + '.' + Utilities.base64EncodeWebSafe(mac);
}

// คืนชื่อผู้ใช้จาก token (หรือ "เจ้าของระบบ" ถ้าใช้ KEY)
function whoAmI_(body) {
  const k = PropertiesService.getScriptProperties().getProperty('KEY');
  if (body.key && k && body.key === k) return { name: 'เจ้าของระบบ', position: '', level: '' };
  const tok = String(body.token || '');
  const i = tok.indexOf('.');
  if (i < 0) throw new Error('กรุณาเข้าสู่ระบบก่อน');
  const payload = Utilities.newBlob(Utilities.base64DecodeWebSafe(tok.slice(0, i))).getDataAsString();
  if (sign_(payload) !== tok) throw new Error('บัตรผ่านไม่ถูกต้อง กรุณาเข้าสู่ระบบใหม่');
  const [name, exp] = payload.split('|');
  if (Date.now() > Number(exp)) throw new Error('หมดเวลาเข้าสู่ระบบ กรุณาเข้าสู่ระบบใหม่');
  const t = rows_(TAB.teacher).find(r => String(r['ชื่อ-สกุล']).trim() === name);
  if (!t) throw new Error('ไม่พบชื่อในแท็บครู');
  return { name: name, position: t['ตำแหน่ง'] || 'ครู', level: t['ระดับที่สังกัด'] || '' };
}

function addPayment_(row, who) {
  const sh = sheet_(TAB.pay);
  const last = lastRowByColA_(sh);
  const year = row.year || String(new Date().getFullYear() + 543);
  const seq = String(last).padStart(4, '0');
  const id = year + '-' + seq;
  const r = last + 1;
  const left = [id, row.activity || '', row.date || '', row.title || '', row.requester || '',
    Number(row.amount) || 0, row.borrow || 'ไม่ยืม', row.borrower || '', row.contract || '',
    row.actual === undefined || row.actual === '' ? '' : Number(row.actual)];
  sh.getRange(r, 1, 1, 10).setValues([left]);
  sh.getRange(r, 12, 1, 3).setValues([[row.status || 'ขออนุมัติ', row.closedDate || '', row.note || '']]);
  // O–R: วันเริ่ม วันสิ้นสุด สถานที่ ประเภท (ใช้ทำปฏิทินงาน)
  sh.getRange(r, 15, 1, 5).setValues([[row.start ? "'" + row.start : '', row.end ? "'" + row.end : '', row.place || '', row.kind || '', (who && who.name) || '']]); // วันที่เก็บเป็นข้อความ YYYY-MM-DD · S = ผู้บันทึก
  if (Array.isArray(row.rooms) && row.rooms.length) writeRoomCuts_(id, row.activity, row.term, row.rooms, Number(row.amount) || 0, row.status || 'ขออนุมัติ');
  return { ok: true, id: id, row: r };
}

// ---------- ตัดงบรายห้อง: แบ่งยอดตามจำนวนนักเรียนของแต่ละห้อง (เศษบาทไปห้องที่มีเศษมากสุด) ----------
function splitByHeads_(amount, rooms) {
  const heads = rooms.map(x => Math.max(Number(x.students) || 0, 0));
  const total = heads.reduce((a, b) => a + b, 0) || rooms.length;
  const raw = rooms.map((x, i) => amount * (total === rooms.length && !heads.some(Boolean) ? 1 : heads[i]) / total);
  const base = raw.map(v => Math.floor(v));
  let left = Math.round(amount - base.reduce((a, b) => a + b, 0));
  raw.map((v, i) => [v - base[i], i]).sort((p, q) => q[0] - p[0] || q[1] - p[1]).forEach(([, i]) => { if (left > 0) { base[i]++; left--; } });
  return base;
}
function writeRoomCuts_(id, code, term, rooms, amount, status) {
  const sh = sheet_(TAB.rc);
  const all = rows_(TAB.rc);
  const parts = splitByHeads_(amount, rooms);
  const out = rooms.map((x, i) => {
    const k = all.filter(c => c['รหัส'] === code && c['ห้อง'] === x.room).length + 1;
    return [id, code, term || '', x.room, k, Number(x.students) || '', parts[i], status, 'ระบบ'];
  });
  sh.getRange(lastRowByColA_(sh) + 1, 1, out.length, out[0].length).setValues(out);
}
// ปรับยอดตัดรายห้องของรายการเดิม (ยอดใช้จริง/สถานะ) โดยแบ่งตามจำนวนนักเรียนเดิม
function syncRoomCuts_(id, fields) {
  const sh = SpreadsheetApp.getActive().getSheetByName(TAB.rc); if (!sh) return;
  const v = sh.getDataRange().getValues();
  const idx = []; for (let i = 1; i < v.length; i++) if (String(v[i][0]) === String(id)) idx.push(i);
  if (!idx.length) return;
  if (fields.actual !== undefined && fields.actual !== '') {
    const parts = splitByHeads_(Number(fields.actual) || 0, idx.map(i => ({ students: v[i][5] })));
    idx.forEach((i, k) => sh.getRange(i + 1, 7).setValue(parts[k]));
  }
  if (fields.status) idx.forEach(i => sh.getRange(i + 1, 8).setValue(fields.status === 'ยกเลิก' ? 'ยกเลิก' : fields.status));
  if (fields.status === 'ยกเลิก') idx.forEach(i => sh.getRange(i + 1, 7).setValue(0));
}

function updatePayment_(id, fields) {
  const sh = sheet_(TAB.pay);
  const ids = sh.getRange(2, 1, Math.max(sh.getLastRow() - 1, 1), 1).getValues().map(x => String(x[0]));
  const i = ids.indexOf(String(id));
  if (i < 0) throw new Error('ไม่พบรายการ ' + id);
  const r = i + 2;
  Object.keys(fields).forEach(k => {
    const c = PAY_COLS.indexOf(k) + 1;
    if (c < 1 || k === 'id' || k === 'refund' || k === 'by') return; // ไม่เขียนทับเลขที่และสูตรเงินคืน
    sh.getRange(r, c).setValue(fields[k]);
  });
  syncRoomCuts_(id, fields);
  return { ok: true, id: id };
}

// ---------- ตัวช่วย ----------
function rows_(name) {
  const sh = sheet_(name);
  const v = sh.getDataRange().getDisplayValues();
  const raw = sh.getDataRange().getValues();
  if (v.length < 2) return [];
  const head = v[0];
  const out = [];
  for (let i = 1; i < v.length; i++) {
    if (!v[i][0]) continue;
    const o = {};
    head.forEach((h, j) => {
      o[h] = typeof raw[i][j] === 'number' ? raw[i][j] : v[i][j];
    });
    out.push(o);
  }
  return out;
}

function opt_(name) { return SpreadsheetApp.getActive().getSheetByName(name) ? rows_(name) : []; }

function sheet_(name) {
  const sh = SpreadsheetApp.getActive().getSheetByName(name);
  if (!sh) throw new Error('ไม่พบแท็บ ' + name);
  return sh;
}

function lastRowByColA_(sh) {
  const n = sh.getLastRow();
  if (n < 2) return 1;
  const a = sh.getRange(1, 1, n, 1).getValues();
  for (let i = a.length - 1; i >= 0; i--) if (String(a[i][0]).trim() !== '') return i + 1;
  return 1;
}

// หลังบ้าน: แก้สถานะ/ยอดใช้จริง/ปิดรายการ ต้องใช้ ADMIN_KEY (ตั้งในคุณสมบัติของสคริปต์) แยกจาก KEY ปกติ
function checkAdmin_(admin) {
  const k = PropertiesService.getScriptProperties().getProperty('ADMIN_KEY');
  if (!k) throw new Error('ยังไม่ได้ตั้ง ADMIN_KEY ในคุณสมบัติของสคริปต์');
  if (admin !== k) throw new Error('รหัสผู้ดูแลไม่ถูกต้อง');
}

function checkKey_(key) {
  const k = PropertiesService.getScriptProperties().getProperty('KEY');
  if (!k) throw new Error('ยังไม่ได้ตั้ง KEY ในคุณสมบัติของสคริปต์');
  if (key !== k) throw new Error('รหัสลับไม่ถูกต้อง');
}

function handle_(fn) {
  let res;
  try {
    res = fn();
  } catch (err) {
    res = { ok: false, error: String(err.message || err) };
  }
  return ContentService.createTextOutput(JSON.stringify(res)).setMimeType(ContentService.MimeType.JSON);
}
