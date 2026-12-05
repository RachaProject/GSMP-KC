// เอกสารแนบ 2 ใบสำคัญรับเงินค่าใช้จ่ายในการจัดกิจกรรมสำหรับนักเรียน (แนวตั้ง ตามฟอร์ม) + แบบใบลงเวลาการเข้าร่วมกิจกรรมโครงการ
// ใช้แนบท้ายใบขวาง (ส่วนที่ 2) เฉพาะเมื่อแจกเบี้ยเลี้ยงนักเรียนเป็นเงินสด
const fs = require('fs');
const { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, AlignmentType, BorderStyle, PageBreak, VerticalAlign, HeightRule, TabStopType } = require('docx');
const F = 'TH SarabunPSK';
const cm = c => Math.round(c * 567);
const r = (text, o = {}) => new TextRun({ text, font: { ascii: F, hAnsi: F, eastAsia: F, cs: F }, size: (o.size || 16) * 2, sizeComplexScript: (o.size || 16) * 2, bold: !!o.bold, boldComplexScript: !!o.bold });
const P = (runs, o = {}) => new Paragraph({ children: Array.isArray(runs) ? runs : [runs], alignment: o.align, indent: o.indent, spacing: { before: o.before || 0, after: o.after || 0 }, tabStops: o.tabs });
const C = AlignmentType.CENTER, L = AlignmentType.LEFT, R = AlignmentType.RIGHT;
const line = { style: BorderStyle.SINGLE, size: 6, color: '000000' };
const B = { top: line, bottom: line, left: line, right: line };
const brk = () => [r('{#brk}'), new PageBreak(), r('{/brk}')];
const tc = (t, w, o = {}) => new TableCell({ width: { size: w, type: WidthType.DXA }, borders: B, columnSpan: o.span, verticalAlign: VerticalAlign.CENTER, margins: { left: 40, right: 40 }, children: (Array.isArray(t) ? t : [t]).map(x => P(r(x, { size: o.size || 15, bold: o.bold }), { align: o.align || C })) });
const sig = (t, o = {}) => P(r(t), { align: C, indent: { left: cm(o.left ?? 8) }, before: o.before || 0 });

const c3 = [cm(1.1), cm(4.6), cm(1.6), cm(1.6), cm(1.5), cm(1.5), cm(1.8), cm(1.8), cm(2)];
const W3 = c3.reduce((a, b) => a + b);
const receipt = [
  P([...brk(), r('เอกสารแนบ 2')], { align: R }),
  P(r('แบบใบสำคัญรับเงินค่าใช้จ่ายในการจัดกิจกรรมสำหรับนักเรียน', { bold: true, size: 18 }), { align: C }),
  P(r('ส่วนราชการ ฝ่าย/งาน/กลุ่มสาระการเรียนรู้ {unit}')),
  P(r('โครงการ/หลักสูตร/กิจกรรม {project}')),
  P(r('กิจกรรม{activity}')),
  P(r('{date_line}')),
  P(r('จำนวนผู้เข้าร่วมกิจกรรม {st_count} คน')),
  P(r('ผู้เข้าร่วมกิจกรรมได้รับเงินจากโรงเรียนกุดชุมวิทยาคม สังกัดสำนักงานเขตพื้นที่การศึกษามัธยมศึกษาศรีสะเกษ ยโสธร ปรากฏรายละเอียดดังนี้'), { after: 60 }),
  new Table({ width: { size: W3, type: WidthType.DXA }, columnWidths: c3, rows: [
    new TableRow({ tableHeader: true, children: [['ลำดับ', 'ที่'], 'ชื่อ – สกุล', ['ระดับ', 'ชั้น'], ['ค่าอาหาร', '(บาท)'], ['ค่าที่พัก', '(บาท)'], ['ค่าพาหนะ', '(บาท)'], ['รวมเป็น', 'เงิน (บาท)'], 'ลายมือชื่อ', ['วัน เดือน ปี', 'ที่รับเงิน']].map((t, i) => tc(t, c3[i], { size: 14, bold: true })) }),
    new TableRow({ cantSplit: true, height: { value: cm(0.68), rule: HeightRule.ATLEAST }, children: [tc('{#srows}{no}', c3[0]), tc('{name}', c3[1], { align: L }), tc('{cls}', c3[2]), tc('{f}', c3[3], { align: R }), tc('{hh}', c3[4], { align: R }), tc('{tt}', c3[5], { align: R }), tc('{sum}', c3[6], { align: R }), tc('', c3[7]), tc('{/srows}', c3[8])] }),
    new TableRow({ cantSplit: true, children: [tc('{#slast}รวมเป็นเงินทั้งสิ้น', c3[0] + c3[1] + c3[2], { span: 3, bold: true }), tc('{sf}', c3[3], { align: R, bold: true }), tc('-', c3[4]), tc('-', c3[5]), tc('{stotal}', c3[6], { align: R, bold: true }), tc('({stotal_text}){/slast}', c3[7] + c3[8], { span: 2, size: 13 })] }),
  ] }),
  P(r('{#slast}')),
  sig('(ลงชื่อ)..........................................ผู้จ่ายเงิน', { before: 200 }), sig('({borrower})'), sig('ตำแหน่ง {borrower_pos}'),
  P(r('{/slast}')),
];
const c4 = [cm(1), cm(5.2), cm(1.6), cm(1.6), cm(2.1), cm(1.6), cm(2.1), cm(2.3)];
const W4 = c4.reduce((a, b) => a + b);
const attend = [
  P([...brk(), r('แบบใบลงเวลาการเข้าร่วมกิจกรรมโครงการ', { bold: true, size: 18 })], { align: C }),
  P(r('โครงการ {project}'), { align: C }),
  P(r('กิจกรรม{activity}'), { align: C }),
  P(r('{date_line} จำนวนผู้เข้าร่วมกิจกรรม {st_count} คน'), { align: C }),
  P(r('โรงเรียนกุดชุมวิทยาคม สำนักงานเขตพื้นที่การศึกษามัธยมศึกษาศรีสะเกษ ยโสธร'), { align: C, after: 60 }),
  new Table({ width: { size: W4, type: WidthType.DXA }, columnWidths: c4, rows: [
    new TableRow({ tableHeader: true, children: ['ที่', 'ชื่อ-สกุล', ['ชั้น/', 'ห้อง'], ['เวลา', 'มา'], 'ลายมือชื่อ', ['เวลา', 'กลับ'], 'ลายมือชื่อ', 'หมายเหตุ'].map((t, i) => tc(t, c4[i], { size: 14, bold: true })) }),
    new TableRow({ cantSplit: true, height: { value: cm(0.68), rule: HeightRule.ATLEAST }, children: [tc('{#arows}{no}', c4[0]), tc('{name}', c4[1], { align: L }), tc('{cls}', c4[2]), tc('', c4[3]), tc('', c4[4]), tc('', c4[5]), tc('', c4[6]), tc('{/arows}', c4[7])] }),
  ] }),
  P(r('{#alast}')),
  P([r('ลงชื่อ..................................ผู้ควบคุมนักเรียน'), r('\tลงชื่อ..................................ผู้รับผิดชอบโครงการ')], { tabs: [{ type: TabStopType.LEFT, position: cm(8.6) }], before: 240 }),
  P([r('      ({supervisor})'), r('\t      ({owner})')], { tabs: [{ type: TabStopType.LEFT, position: cm(8.6) }] }),
  P(r('{/alast}')),
];
const styles = { default: { document: { run: { font: F, size: 32, language: { value: 'en-US', eastAsia: 'en-US', bidirectional: 'th-TH' } } } } };
const page = { size: { width: 11906, height: 16838 }, margin: { top: cm(1.5), bottom: cm(1.2), left: cm(2), right: cm(1.5) } };
const doc = new Document({ styles, sections: [{ properties: { page }, children: [P(r('{#rpages}')), ...receipt, P(r('{/rpages}')), P(r('{#apages}')), ...attend, P(r('{/apages}'))] }] });
Packer.toBuffer(doc).then(b => fs.writeFileSync(process.argv[2] || 'report_st_raw.docx', b));
