// ใบยืม: บันทึกขออนุมัติยืมเงิน (หน้า 1) + สัญญายืมเงิน (หน้า 2) + ตรวจสอบ/คำอนุมัติ/ใบรับเงิน/รายการส่งใช้ (หน้า 3)
// ตามแบบฟอร์มชุดทัศนศึกษาที่ผู้ใช้ส่งมา
const fs = require('fs');
const { Document, Packer, Paragraph, TextRun, ImageRun, Table, TableRow, TableCell, WidthType, AlignmentType, BorderStyle, TabStopType, PageBreak, VerticalAlign, HeightRule } = require('docx');
const F = 'TH SarabunPSK';
const cm = c => Math.round(c * 567);
const r = (text, o = {}) => new TextRun({ text, font: { ascii: F, hAnsi: F, eastAsia: F, cs: F }, size: (o.size || 16) * 2, sizeComplexScript: (o.size || 16) * 2, bold: !!o.bold, boldComplexScript: !!o.bold });
const P = (runs, o = {}) => new Paragraph({ children: Array.isArray(runs) ? runs : [runs], alignment: o.align, indent: o.indent, pageBreakBefore: o.pbb, spacing: { before: o.before || 0, after: o.after || 0 }, tabStops: o.tabs, border: o.border, keepNext: o.keep, keepLines: o.keep });
const body = (runs, o = {}) => P(runs, { align: AlignmentType.THAI_DISTRIBUTE, ...o });
const C = AlignmentType.CENTER, L = AlignmentType.LEFT, R = AlignmentType.RIGHT;
const W = cm(16);
const NB = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
const noB = { top: NB, bottom: NB, left: NB, right: NB, insideHorizontal: NB, insideVertical: NB };
const line = { style: BorderStyle.SINGLE, size: 6, color: '000000' };
const B = { top: line, bottom: line, left: line, right: line };
const garuda = new ImageRun({ type: 'png', data: fs.readFileSync(__dirname + '/garuda.png'), transformation: { width: 57, height: 57 } });
const sig = (t, o = {}) => P(r(t), { align: C, indent: { left: cm(o.left ?? 6) }, before: o.before || 0, keep: o.keep });

// ---------- หน้า 1 บันทึกขออนุมัติยืมเงิน ----------
const CW = [W / 2, W / 2];
const twoSig = (a, b) => new Table({ width: { size: W, type: WidthType.DXA }, columnWidths: CW, borders: noB, rows: [new TableRow({ cantSplit: true, children: [a, b].map((ls, i) => new TableCell({ width: { size: CW[i], type: WidthType.DXA }, borders: noB, margins: { left: 0, right: 0 }, children: ls.map((t, j) => typeof t === 'string' ? P(r(t), { align: j === 0 ? L : C }) : t) })) })] });
const page1 = [
  P([garuda, r('\t'), r('บันทึกข้อความ', { size: 29, bold: true })], { tabs: [{ type: TabStopType.CENTER, position: W / 2 }] }),
  P([r('ส่วนราชการ', { size: 18, bold: true }), r('  {unit} โรงเรียนกุดชุมวิทยาคม')]),
  P([r('ที่', { size: 18, bold: true }), r('  {doc_no}'), r('\t'), r('วันที่', { size: 18, bold: true }), r('  {day} เดือน{month} พ.ศ. {year}')], { tabs: [{ type: TabStopType.LEFT, position: cm(7) }] }),
  P([r('เรื่อง', { size: 18, bold: true }), r('  ขออนุมัติยืมเงิน{purpose_short}')], { border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: '000000', space: 2 } }, after: 60 }),
  P([r('เรียน', { size: 18, bold: true }), r('  ผู้อำนวยการโรงเรียนกุดชุมวิทยาคม')], { before: 60 }),
  body(r('ด้วย{unit} มีความประสงค์{purpose}{order_ref} ซึ่งเป็นกิจกรรมตามแผนปฏิบัติราชการประจำปีการศึกษา {academic_year} โครงการ{project} กิจกรรม{activity} {when} ณ {place}'), { indent: { firstLine: cm(2.5) }, before: 60 }),
  body(r('จึงขออนุมัติยืมเงินเป็นจำนวน {total} บาท ({total_text}) รายละเอียดดังเอกสารแนบ'), { indent: { firstLine: cm(2.5) } }),
  P(r('จึงเรียนมาเพื่อโปรดทราบและพิจารณา'), { indent: { firstLine: cm(2.5) }, before: 120, keep: true }),
  sig('ลงชื่อ..........................................', { before: 300, keep: true }),
  sig('({borrower})', { keep: true }),
  sig('ตำแหน่ง {borrower_pos}'),
  P(r(''), { before: 120 }),
  twoSig(['ความเห็นเจ้าหน้าที่การเงิน', '..........................................................', '..........................................................', P(r('ลงชื่อ..................................'), { align: C, before: 240 }), '({sig_finance})'],
    ['ความเห็นรองผู้อำนวยการกลุ่มบริหารงบประมาณ', '..........................................................', '..........................................................', P(r('ลงชื่อ..................................'), { align: C, before: 240 }), '({sig_vp_budget})']),
  P(r('คำสั่งผู้อำนวยการ'), { before: 120, keep: true }),
  P(r('☐ อนุมัติ    ☐ ไม่อนุมัติ'), { indent: { left: cm(2) }, before: 60, keep: true }),
  sig('ลงชื่อ..........................................', { before: 300, keep: true }),
  sig('({sig_director})', { keep: true }),
  sig('{director_title}'),
];

// ---------- หน้า 2 สัญญายืมเงิน ----------
const col = [cm(11.6), cm(3.2), cm(1.2)];
const TW = col.reduce((a, b) => a + b);
const cell = (children, w, o = {}) => new TableCell({ width: { size: w, type: WidthType.DXA }, borders: B, columnSpan: o.span, verticalAlign: o.v || VerticalAlign.TOP, margins: { left: 80, right: 80 }, children });
const contract = new Table({ width: { size: TW, type: WidthType.DXA }, columnWidths: col, rows: [
  new TableRow({ children: [
    cell([P(r('สัญญายืมเงิน', { bold: true }), { align: C }), P(r('ยื่นต่อ เจ้าหน้าที่การเงินโรงเรียนกุดชุมวิทยาคม')),
      body(r('ข้าพเจ้า {borrower} ตำแหน่ง {borrower_pos} สังกัดสำนักงานเขตพื้นที่การศึกษามัธยมศึกษาศรีสะเกษ ยโสธร มีความประสงค์ขอยืมเงินจากโรงเรียนกุดชุมวิทยาคม อำเภอกุดชุม เพื่อเป็นค่าใช้จ่ายในการ{purpose}{order_ref} รายละเอียดดังนี้'), { indent: { firstLine: cm(1) } })], col[0]),
    cell([P(r('เลขที่ ............/............')), P(r('วันครบกำหนด'), { before: 120 }), P(r('{due_date}'))], col[1] + col[2], { span: 2 }),
  ] }),
  new TableRow({ tableHeader: true, children: [cell([P(r('รายการ'), { align: C })], col[0]), cell([P(r('จำนวนเงิน'), { align: C })], col[1] + col[2], { span: 2 })] }),
  new TableRow({ cantSplit: true, height: { value: cm(0.75), rule: HeightRule.ATLEAST }, children: [cell([P(r('{#items}{no}{name}'))], col[0]), cell([P(r('{baht}'), { align: R })], col[1]), cell([P(r('{st}{/items}'), { align: C })], col[2])] }),
  new TableRow({ cantSplit: true, children: [cell([P(r('ตัวอักษร ({total_text})\tรวมเงิน (บาท)'), { tabs: [{ type: TabStopType.RIGHT, position: col[0] - 160 }] })], col[0]), cell([P(r('{total}', { bold: true }), { align: R })], col[1]), cell([P(r('{total_st}', { bold: true }), { align: C })], col[2])] }),
  new TableRow({ cantSplit: true, children: [cell([
    body(r('ข้าพเจ้าสัญญาว่าจะปฏิบัติตามระเบียบของทางราชการทุกประการและจะนำใบสำคัญคู่จ่ายที่ถูกต้องพร้อมทั้งเงินเหลือจ่าย (ถ้ามี) ส่งใช้ภายในกำหนดไว้ในระเบียบการเบิกจ่ายเงินจากคลังคือ ภายใน {due_days} วันนับแต่วันกลับมาปฏิบัติราชการ ถ้าข้าพเจ้าไม่ส่งตามกำหนด ข้าพเจ้ายินยอมให้หักเงินเดือน ค่าจ้าง เบี้ยหวัด บำเหน็จ บำนาญ หรือเงินอื่นใดที่ข้าพเจ้าจะพึงได้รับจากทางราชการชดใช้จำนวนเงินที่ยืมไปจนครบถ้วนได้ทันที'), { indent: { firstLine: cm(1) } }),
    P(r('(ลงชื่อ)..................................................ผู้ยืมเงิน  วันที่..........................................'), { before: 200 }),
    P(r('({borrower})'), { indent: { left: cm(1.8) } }),
  ], TW, { span: 3 })] }),
  new TableRow({ children: [cell([P(r('เสนอ  ผู้อำนวยการโรงเรียนกุดชุมวิทยาคม', { bold: true }))], TW, { span: 3 })] }),
] });

// ---------- หน้า 3 ตรวจสอบ · คำอนุมัติ · ใบรับเงิน · รายการส่งใช้ ----------
const back = new Table({ width: { size: TW, type: WidthType.DXA }, columnWidths: [TW], rows: [
  new TableRow({ cantSplit: true, children: [cell([
    body(r('ได้ตรวจสอบแล้ว เห็นสมควรอนุมัติให้ยืมตามใบยืมฉบับนี้ได้ จำนวน..................................บาท'), { indent: { firstLine: cm(1.5) } }),
    sig('ลงชื่อ..................................................เจ้าหน้าที่การเงิน', { before: 240, left: 4 }), sig('({sig_finance})', { left: 4 }),
    sig('ลงชื่อ..................................................', { before: 240, left: 4 }), sig('({sig_vp_budget})', { left: 4 }), sig('รองผู้อำนวยการกลุ่มบริหารงบประมาณ', { left: 4 }),
  ], TW)] }),
  new TableRow({ cantSplit: true, children: [cell([
    P(r('คำอนุมัติ', { bold: true }), { align: C }),
    body(r('อนุมัติให้ยืมตามเงื่อนไขข้างต้นได้ เป็นจำนวนเงิน..................................บาท'), { indent: { firstLine: cm(1.5) } }),
    sig('ลงชื่อ..................................................ผู้อนุมัติ', { before: 240, left: 4 }), sig('({sig_director})', { left: 4 }), sig('{director_title}', { left: 4 }), sig('วันที่..........................................', { left: 4 }),
  ], TW)] }),
  new TableRow({ cantSplit: true, children: [cell([
    P(r('ใบรับเงิน', { bold: true }), { align: C }),
    P(r('ได้รับเงินยืม จำนวน..................................บาท (..........................................................................)')),
    P(r('ไปเป็นการถูกต้องแล้ว'), { before: 60 }),
    sig('ลงชื่อ..................................................ผู้รับเงิน', { before: 240, left: 4 }), sig('({borrower})', { left: 4 }), sig('วันที่..........................................', { left: 4 }),
  ], TW)] }),
] });
const rcol = [cm(1.3), cm(2), cm(3.6), cm(2.2), cm(0.9), cm(2), cm(2.2), cm(1.8)];
const RW = rcol.reduce((a, b) => a + b);
const rc = (t, w, o = {}) => new TableCell({ width: { size: w, type: WidthType.DXA }, borders: B, columnSpan: o.span, rowSpan: o.rows, verticalAlign: VerticalAlign.CENTER, children: [P(r(t, { size: 14 }), { align: C })] });
const repay = new Table({ width: { size: RW, type: WidthType.DXA }, columnWidths: rcol, rows: [
  new TableRow({ children: [rc('ครั้งที่', rcol[0], { rows: 2 }), rc('วัน/เดือน/ปี', rcol[1], { rows: 2 }), rc('รายการส่งใช้', rcol[2] + rcol[3] + rcol[4], { span: 3 }), rc('คงค้าง', rcol[5], { rows: 2 }), rc('ลายมือชื่อผู้รับเงิน', rcol[6], { rows: 2 }), rc('ใบรับเลขที่', rcol[7], { rows: 2 })] }),
  new TableRow({ children: [rc('เงินสด/ใบสำคัญ/ใบเสร็จ', rcol[2]), rc('จำนวนเงิน', rcol[3] + rcol[4], { span: 2 })] }),
  ...Array.from({ length: 8 }, () => new TableRow({ height: { value: cm(0.7), rule: HeightRule.ATLEAST }, children: rcol.map(w => rc('', w)) })),
] });

const doc = new Document({
  styles: { default: { document: { run: { font: F, size: 32, language: { value: 'en-US', eastAsia: 'en-US', bidirectional: 'th-TH' } } } } },
  sections: [
    { properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: cm(1.5), bottom: cm(1.5), left: cm(3), right: cm(2) } } }, children: page1 },
    { properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: cm(1.5), bottom: cm(1.2), left: cm(2.5), right: cm(2) } } }, children: [contract] },
    { properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: cm(1.5), bottom: cm(1.2), left: cm(2.5), right: cm(2) } } }, children: [back, P(r('รายการส่งใช้เงินยืม', { bold: true }), { align: C, before: 360, after: 60 }), repay] },
  ],
});
Packer.toBuffer(doc).then(b => fs.writeFileSync(process.argv[2] || 'loan_raw.docx', b));
