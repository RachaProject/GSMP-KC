// ทป.03 หนังสือขออนุญาตใช้รถยนต์ราชการและเบิกค่าน้ำมัน (ตามแบบฟอร์มงานยานพาหนะ)
const fs = require('fs');
const { Document, Packer, Paragraph, TextRun, ImageRun, AlignmentType, TabStopType } = require('docx');
const F = 'TH SarabunPSK';
const cm = c => Math.round(c * 567);
const r = (text, o = {}) => new TextRun({ text, font: { ascii: F, hAnsi: F, eastAsia: F, cs: F }, size: (o.size || 16) * 2, sizeComplexScript: (o.size || 16) * 2, bold: o.bold, boldComplexScript: o.bold });
const P = (runs, o = {}) => new Paragraph({ children: Array.isArray(runs) ? runs : [runs], alignment: o.align, indent: o.indent, spacing: { before: o.before || 0, after: o.after || 0 }, tabStops: o.tabs, keepNext: o.keep, keepLines: o.keep });
const body = (runs, o = {}) => P(runs, { align: AlignmentType.THAI_DISTRIBUTE, ...o });
const C = AlignmentType.CENTER, R = AlignmentType.RIGHT;
const garuda = new ImageRun({ type: 'png', data: fs.readFileSync(__dirname + '/garuda.png'), transformation: { width: 57, height: 57 } });
const sig = (lines, left, before = 0, keep = false) => lines.map((t, i) => P(r(t), { align: C, indent: { left: cm(left) }, before: i === 0 ? before : 0, keep: keep && i < lines.length - 1 }));
const W = cm(16);

const kids = [
  P([r('\t'), garuda, r('\t'), r('ทป. 03', { bold: true })], { tabs: [{ type: TabStopType.CENTER, position: W / 2 }, { type: TabStopType.RIGHT, position: W }] }),
  P(r('หนังสือขออนุญาตใช้รถยนต์ราชการและเบิกค่าน้ำมัน', { bold: true, size: 18 }), { align: C }),
  P(r('โรงเรียนกุดชุมวิทยาคม', { bold: true, size: 18 }), { align: C }),
  P(r('วันที่ {day} เดือน {month} พ.ศ. {year}'), { align: R }),
  P(r('เรียน ผู้อำนวยการโรงเรียนกุดชุมวิทยาคม'), { before: 40 }),
  body(r('ข้าพเจ้า {req_name} ตำแหน่ง {req_pos} ฝ่าย/งาน/กลุ่มสาระ {req_group} พร้อมด้วย คณะครู {n_teacher} คน นักเรียน {n_student} คน อื่นๆ {n_other} มีความประสงค์จะขอใช้รถยนต์ราชการส่วนกลาง ไปที่ {place} อำเภอ{amphoe} จังหวัด{province} เพื่อ{purpose} ดังรายชื่อและต้นเรื่องที่แนบ โดยมีความประสงค์ขอเบิกบิลน้ำมัน และขออนุมัติใช้รถตู้ {n_van} คัน/หกล้อ {n_truck} คัน/รถยนต์อเนกประสงค์ {n_suv} คัน ในวันที่ {go_date} เวลา {go_time} น. โดยให้ ({m_one}) ไปส่งเที่ยวเดียว ({m_both}) ไปส่ง - และไปรับ ({m_stay}) ส่งพร้อมรับกลับ'), { indent: { firstLine: cm(2.5) } }),
  body(r('ซึ่ง ({ref_yes}) มี ({ref_no}) ไม่มี ต้นเรื่อง/โครงการ แนบ เพราะ {because}'), { indent: { firstLine: cm(2.5) } }),
  P(r('จึงเรียนมาเพื่อขออนุมัติ'), { indent: { firstLine: cm(2.5) }, before: 40, keep: true }),
  ...sig(['ลงชื่อ..........................................ผู้ขออนุมัติ', '({req_name})', 'โทรศัพท์ {phone}'], 6.5, 80, true),
  ...sig(['ลงชื่อ...............................หัวหน้างานยานพาหนะ', '({sig_vehicle})'], 6.5, 60, true),
  P(r('เรียน ผู้อำนวยการโรงเรียนกุดชุมวิทยาคม'), { before: 40 }),
  P(r('เพื่อโปรดพิจารณา ให้ใช้รถยนต์ราชการส่วนกลาง')),
  ...[['รถยนต์ตู้โตโยต้า นข 2302', 'มอบ ( ) นายสายันต์ ทับแสงแสง เป็นพนักงานขับรถ'], ['รถยนต์หกล้อ 40-0143', 'มอบ ( ) นายธนาพงษ์ พลเยี่ยม เป็นพนักงานขับรถ'], ['รถยนต์ตู้นิสสัน นข 197', ''], ['รถยนต์นั่งอเนกประสงค์ (เชฟโรเลต) กง 4899', '']]
    .map(([a, b]) => P([r('( ) ' + a), ...(b ? [r('\t' + b)] : [])], { indent: { left: cm(0.3) }, tabs: [{ type: TabStopType.LEFT, position: cm(8) }] })),
  P(r('ความเห็น รองผู้อำนวยการกลุ่มบริหารงานทั่วไป', { bold: true }), { before: 40, keep: true }),
  P(r('..............................................................................................................................................'), { keep: true }),
  ...sig(['ลงชื่อ..........................................', '({sig_vp_general})', 'รองผู้อำนวยการกลุ่มบริหารงานทั่วไป'], 6.5, 40, true),
  P(r('( ) อนุญาต ...........................................................'), { indent: { left: cm(5) }, before: 40, keep: true }),
  P(r('( ) ไม่อนุญาต .......................................................'), { indent: { left: cm(5) }, keep: true }),
  ...sig(['ลงชื่อ..........................................', '({sig_director})', '{director_title}'], 6.5, 40, true),
];
const doc = new Document({
  styles: { default: { document: { run: { font: F, size: 32, language: { value: 'en-US', eastAsia: 'en-US', bidirectional: 'th-TH' } } } } },
  sections: [{ properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: cm(1.5), bottom: cm(1.5), left: cm(3), right: cm(2) } } }, children: kids }],
});
Packer.toBuffer(doc).then(b => fs.writeFileSync(process.argv[2] || 'tp03_raw.docx', b));
