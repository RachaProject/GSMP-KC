/**
 * ตัวเชื่อมระหว่างเว็บ GSMP-KC กับ Google Sheet "บัญชีคุมงบ"
 *
 * วิธีติดตั้ง (ทำครั้งเดียว ด้วยบัญชีที่เป็นเจ้าของชีต):
 * 1. เปิดชีตบัญชีคุมงบ > ส่วนขยาย > Apps Script แล้ววางโค้ดนี้แทนของเดิม
 * 2. ตั้งค่าโปรเจกต์ (รูปเฟือง) > คุณสมบัติของสคริปต์ > เพิ่ม KEY = รหัสลับที่ตั้งเอง
 * 3. ทำให้ใช้งานได้ > การทำให้ใช้งานได้รายการใหม่ > ประเภท: เว็บแอป
 *    ดำเนินการในฐานะ: ฉัน · ผู้มีสิทธิ์เข้าถึง: ทุกคน
 * 4. คัดลอก URL ที่ลงท้ายด้วย /exec ไปใส่ในหน้า "ตั้งค่า" ของเว็บ พร้อมรหัสลับ KEY
 *
 * ทุกคำขอต้องมี key ตรงกับ KEY จึงจะอ่านหรือเขียนได้
 */

const TAB = { act: 'กิจกรรม', pay: 'การเบิก', teacher: 'ครู', signer: 'ผู้ลงนาม', student: 'นักเรียน', est: 'ประมาณการโครงการ', adv: 'ครูที่ปรึกษา' };

// คอลัมน์แท็บการเบิก (K = เงินคืน เป็นสูตร ห้ามเขียนทับ)
const PAY_COLS = ['id', 'activity', 'date', 'title', 'requester', 'amount', 'borrow', 'borrower',
  'contract', 'actual', 'refund', 'status', 'closedDate', 'note', 'start', 'end', 'place', 'kind'];

function doGet(e) {
  return handle_(() => {
    checkKey_(e.parameter.key);
    const what = e.parameter.what || 'all';
    if (what === 'students') return { students: rows_(TAB.student) };
    return {
      activities: rows_(TAB.act),
      payments: rows_(TAB.pay),
      teachers: rows_(TAB.teacher),
      signers: rows_(TAB.signer),
      estimates: SpreadsheetApp.getActive().getSheetByName(TAB.est) ? rows_(TAB.est) : [],
      advisors: SpreadsheetApp.getActive().getSheetByName(TAB.adv) ? rows_(TAB.adv) : [],
      at: new Date().toISOString(),
    };
  });
}

function doPost(e) {
  return handle_(() => {
    const body = JSON.parse(e.postData.contents || '{}');
    checkKey_(body.key);
    const lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try {
      if (body.action === 'addPayment') return addPayment_(body.row || {});
      if (body.action === 'checkAdmin') { checkAdmin_(body.admin); return { ok: true, admin: true }; }
      if (body.action === 'updatePayment') { checkAdmin_(body.admin); return updatePayment_(body.id, body.fields || {}); }
      throw new Error('ไม่รู้จักคำสั่ง ' + body.action);
    } finally {
      lock.releaseLock();
    }
  });
}

function addPayment_(row) {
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
  sh.getRange(r, 15, 1, 4).setValues([[row.start ? "'" + row.start : '', row.end ? "'" + row.end : '', row.place || '', row.kind || '']]); // เก็บวันที่เป็นข้อความ YYYY-MM-DD
  return { ok: true, id: id, row: r };
}

function updatePayment_(id, fields) {
  const sh = sheet_(TAB.pay);
  const ids = sh.getRange(2, 1, Math.max(sh.getLastRow() - 1, 1), 1).getValues().map(x => String(x[0]));
  const i = ids.indexOf(String(id));
  if (i < 0) throw new Error('ไม่พบรายการ ' + id);
  const r = i + 2;
  Object.keys(fields).forEach(k => {
    const c = PAY_COLS.indexOf(k) + 1;
    if (c < 1 || k === 'id' || k === 'refund') return; // ไม่เขียนทับเลขที่และสูตรเงินคืน
    sh.getRange(r, c).setValue(fields[k]);
  });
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
