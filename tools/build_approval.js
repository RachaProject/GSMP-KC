const fs = require('fs');
const { Document, Packer, Paragraph, TextRun, ImageRun, Table, TableRow, TableCell, WidthType, AlignmentType, BorderStyle, TabStopType, PageBreak, VerticalAlign } = require('docx');
const F = 'TH SarabunPSK';
const cm = c => Math.round(c * 567);
const r = (text, o = {}) => new TextRun({ text, font: { ascii: F, hAnsi: F, eastAsia: F, cs: F }, size: (o.size || 16) * 2, sizeComplexScript: (o.size || 16) * 2, bold: o.bold, boldComplexScript: o.bold });
const P = (runs, o = {}) => new Paragraph({ children: Array.isArray(runs) ? runs : [runs], alignment: o.align, pageBreakBefore: o.pbb, indent: o.indent, spacing: { before: o.before || 0, after: o.after || 0 }, tabStops: o.tabs });
const body = (runs, o = {}) => P(runs, { align: AlignmentType.THAI_DISTRIBUTE, ...o });
const NB = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
const noB = { top: NB, bottom: NB, left: NB, right: NB, insideHorizontal: NB, insideVertical: NB };
const W = cm(16);
const sigBlock = (lines) => lines.map(t => P(r(t), { align: AlignmentType.CENTER }));
const CW = [cm(7.3), W - cm(7.3)];
const twoCol = (left, right) => new Table({ width: { size: W, type: WidthType.DXA }, columnWidths: CW, borders: noB,
  rows: [new TableRow({ children: [left, right].map((c, i) => new TableCell({ width: { size: CW[i], type: WidthType.DXA }, borders: noB, margins: { left: 0, right: 0 }, children: sigBlock(c) })) })] });
const sigRows = (rows) => new Table({ width: { size: W, type: WidthType.DXA }, columnWidths: CW, borders: noB,
  rows: rows.map(pair => new TableRow({ children: pair.map((c, i) => new TableCell({ width: { size: CW[i], type: WidthType.DXA }, borders: noB, margins: { left: 0, right: 0 }, children: sigBlock(c) })) })) });
const garuda = new ImageRun({ type: 'png', data: fs.readFileSync(__dirname + '/garuda.png'), transformation: { width: 57, height: 57 } });

const page1 = [
  P([garuda, r('\t'), r('บันทึกข้อความ', { size: 29, bold: true })], { tabs: [{ type: TabStopType.CENTER, position: W / 2 }] }),
  P([r('ส่วนราชการ', { size: 18, bold: true }), r('  กลุ่มบริหารงาน{admin_group} กลุ่มสาระ/งาน{unit}')]),
  P([r('ที่', { size: 18, bold: true }), r('  {doc_no}/{doc_year}'), r('\t'), r('วันที่', { size: 18, bold: true }), r(' {day} เดือน{month} พ.ศ. {year}')], { tabs: [{ type: TabStopType.LEFT, position: cm(5.5) }] }),
  P([r('เรื่อง', { size: 18, bold: true }), r('  ขออนุญาตดำเนินกิจกรรม{activity}{subject_extra} ห้องเรียนพิเศษ{program}')]),
  P([r('เรียน', { size: 18, bold: true }), r('  ผู้อำนวยการโรงเรียนกุดชุมวิทยาคม')], { before: 120 }),
  body(r('ตามที่กลุ่มบริหาร/กลุ่มสาระฯ/งาน {unit} ได้รับอนุมัติให้ดำเนินโครงการ{project} กิจกรรม{activity} ประจำปีงบประมาณ {budget_year} โดยจะดำเนินการในวันที่ {act_date} ภาคเรียนที่ {term} ปีการศึกษา {academic_year} นั้น'), { indent: { firstLine: cm(2.5) }, before: 120 }),
  body(r('กลุ่มบริหาร/กลุ่มสาระฯ/งาน {unit} ขออนุญาตดำเนินโครงการ{project} กิจกรรม{activity} และขออนุมัติใช้งบประมาณ ตามโครงการและแผนงานที่ได้รับจัดสรร เป็นจำนวนเงิน {amount} บาท ดังรายละเอียดตามโครงการและค่าใช้จ่ายที่แนบ'), { indent: { firstLine: cm(2.5) } }),
  P(r('จึงเรียนมาเพื่อโปรดทราบและพิจารณาอนุมัติ'), { indent: { firstLine: cm(2.5) } }),
  P(r('', { size: 8 })),
  twoCol(['ลงชื่อ..................................ผู้รับผิดชอบโครงการ', '({owner_name})'], ['ลงชื่อ...................................', '({vp_name})', 'รองผู้อำนวยการกลุ่มบริหาร{vp_group}']),
  P(r('เรียนเสนอผู้อำนวยการโรงเรียน', { bold: true }), { before: 120 }),
  body(r('งานนโยบายและแผนพัฒนาคุณภาพการศึกษา ได้ตรวจสอบแล้วเป็นกิจกรรมตามโครงการ{project} และได้รับจัดสรรเป็นเงิน รวม {plan_allocated} บาท ใช้ไปแล้ว {plan_used} บาท ขอใช้ครั้งนี้ {amount} บาท'), { indent: { firstLine: cm(2.5) } }),
  P(r('', { size: 8 })),
  sigRows([
    [['ลงชื่อ...................................', '({sig_plan})', 'หัวหน้างานนโยบายและแผนงาน'], ['ลงชื่อ...................................', '({sig_finance})', 'เจ้าหน้าที่การเงิน']],
    [['○ ทราบ        ○ อนุมัติ', 'ลงชื่อ...................................', '({sig_director})', 'ผู้อำนวยการโรงเรียนกุดชุมวิทยาคม'], ['ลงชื่อ...................................', '({sig_vp_budget})', 'รองผู้อำนวยการกลุ่มบริหารงบประมาณ']],
  ]),
];

const cols = [cm(1.4), cm(8.2), cm(2.8), cm(3.6)];
const TW = cols.reduce((a, b) => a + b);
const line = { style: BorderStyle.SINGLE, size: 6, color: '000000' };
const B = { top: line, bottom: line, left: line, right: line };
const cell = (t, w, o = {}) => new TableCell({ width: { size: w, type: WidthType.DXA }, columnSpan: o.span, borders: B, verticalAlign: VerticalAlign.CENTER,
  children: [P(r(t, { bold: o.bold }), { align: o.align || AlignmentType.LEFT })] });
const C = AlignmentType.CENTER, R = AlignmentType.RIGHT;
const costTable = new Table({ width: { size: TW, type: WidthType.DXA }, columnWidths: cols, rows: [
  new TableRow({ tableHeader: true, children: [cell('ที่', cols[0], { align: C }), cell('รายการ', cols[1], { align: C }), cell('จำนวนเงิน', cols[2], { align: C }), cell('หมายเหตุ', cols[3], { align: C })] }),
  new TableRow({ children: [cell('{#items}{no}', cols[0], { align: C }), cell('{name}', cols[1]), cell('{amount}', cols[2], { align: R }), cell('{note}{/items}', cols[3])] }),
  new TableRow({ children: [cell('รวมเงิน', cols[0] + cols[1], { span: 2, align: C }), cell('{total}', cols[2], { align: R, bold: true }), cell('', cols[3])] }),
] });
const page2 = [
  P(r('รายละเอียดประมาณการค่าใช้จ่ายแนบท้ายโครงการ', { bold: true }), { align: C, pbb: true }),
  P(r('กิจกรรม/โครงการ {activity}', { bold: true }), { indent: { left: cm(2.5) }, after: 60 }),
  costTable,
  P(r(''), { before: 240 }),
  twoCol(['ลงชื่อ...............................ผู้รับผิดชอบโครงการ', '({owner_name})'], ['ลงชื่อ...............................เจ้าหน้าที่พัสดุ', '({sig_supply})']),
  P(r('', { size: 8 })),
  ...sigBlock(['({sig_director})', 'ผู้อำนวยการโรงเรียนกุดชุมวิทยาคม']),
  P(r('ผู้ตรวจชุดเบิก', { bold: true }), { before: 120 }),
  P(r('1.{checker1}'), { indent: { left: cm(2.3) } }),
  P(r('2.{checker2}'), { indent: { left: cm(2.3) } }),
  P(r('3.{checker3}'), { indent: { left: cm(2.3) } }),
];

const doc = new Document({
  styles: { default: { document: { run: { font: F, size: 32, language: { value: 'en-US', eastAsia: 'en-US', bidirectional: 'th-TH' } } } } },
  sections: [{ properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: cm(1.5), bottom: cm(1.5), left: cm(3), right: cm(2) } } }, children: [...page1, ...page2] }],
});
Packer.toBuffer(doc).then(b => fs.writeFileSync(process.argv[2] || 'out.docx', b));
