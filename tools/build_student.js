// แม่แบบเอกสารฝั่งนักเรียน: คำสั่งแต่งตั้งคณะกรรมการ/ควบคุมดูแลนักเรียน, หนังสือขออนุญาตผู้ปกครอง, แบบลงทะเบียน
// ใช้: node build_student.js <โฟลเดอร์ปลายทาง>   (ได้ order_raw.docx parent_raw.docx register_raw.docx แล้วผ่าน thai_fix.py)
const fs = require('fs');
const { Document, Packer, Paragraph, TextRun, ImageRun, Table, TableRow, TableCell, WidthType, AlignmentType, BorderStyle, TabStopType, PageBreak, VerticalAlign, HeightRule, Header, PageNumber } = require('docx');
const F = 'TH SarabunPSK';
const cm = c => Math.round(c * 567);
const r = (text, o = {}) => new TextRun({ text, font: { ascii: F, hAnsi: F, eastAsia: F, cs: F }, size: (o.size || 16) * 2, sizeComplexScript: (o.size || 16) * 2, bold: !!o.bold, boldComplexScript: !!o.bold });
const P = (runs, o = {}) => new Paragraph({ children: Array.isArray(runs) ? runs : [runs], alignment: o.align, indent: o.indent, keepNext: o.keepNext, spacing: { before: o.before || 0, after: o.after || 0 }, tabStops: o.tabs });
const body = (runs, o = {}) => P(runs, { align: AlignmentType.THAI_DISTRIBUTE, ...o });
const C = AlignmentType.CENTER, L = AlignmentType.LEFT;
const NB = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
const noB = { top: NB, bottom: NB, left: NB, right: NB, insideHorizontal: NB, insideVertical: NB };
const line = { style: BorderStyle.SINGLE, size: 6, color: '000000' };
const B = { top: line, bottom: line, left: line, right: line };
const garuda = (px) => new ImageRun({ type: 'png', data: fs.readFileSync(__dirname + '/garuda.png'), transformation: { width: px, height: px } });
const A4 = { width: 11906, height: 16838 };
const styles = { default: { document: { run: { font: F, size: 32, language: { value: 'en-US', eastAsia: 'en-US', bidirectional: 'th-TH' } } } } };
// ขึ้นหน้าใหม่เฉพาะชุดที่ 2 เป็นต้นไป (brk = true)
const brk = () => [r('{#brk}'), new PageBreak(), r('{/brk}')];
const out = process.argv[2] || '.';
const save = (name, doc) => Packer.toBuffer(doc).then(b => fs.writeFileSync(`${out}/${name}`, b));

// ---------- 1) คำสั่ง ----------
{
  const W = cm(16);
  const mcol = [cm(6.0), cm(5.8), W - cm(11.8)];
  const cell = (t, w, o = {}) => new TableCell({ width: { size: w, type: WidthType.DXA }, borders: noB, margins: { left: 0, right: 0 }, children: [P(r(t, o), {})] });
  const members = new Table({ width: { size: W, type: WidthType.DXA }, columnWidths: mcol, borders: noB, rows: [
    new TableRow({ cantSplit: true, children: [cell('{#members}{mno} {name}', mcol[0]), cell('{position}', mcol[1]), cell('{role}{/members}', mcol[2])] }),
  ] });
  // มีหน้าที่: ตารางไร้เส้น 3 คอลัมน์ แถวละข้อ (คำว่า "มีหน้าที่" เฉพาะข้อแรก)
  const dcol = [cm(2), cm(0.8), W - cm(2.8)];
  const dc = (t, w, o = {}) => new TableCell({ width: { size: w, type: WidthType.DXA }, borders: noB, margins: { left: 0, right: 0 }, children: [o.body ? body(r(t)) : P(r(t, o))] });
  const duties = new Table({ width: { size: W, type: WidthType.DXA }, columnWidths: dcol, borders: noB, rows: [
    new TableRow({ cantSplit: true, children: [dc('{#duties}{lbl}', dcol[0], { bold: true }), dc('{dno}.', dcol[1]), dc('{d}{/duties}', dcol[2], { body: true })] }),
  ] });
  const scol = [cm(1.2), cm(2.6), cm(8.2), W - cm(12)];
  const scell = (t, w, o = {}) => new TableCell({ width: { size: w, type: WidthType.DXA }, borders: B, verticalAlign: VerticalAlign.CENTER, children: [P(r(t, o), { align: o.align || L })] });
  const students = new Table({ width: { size: W, type: WidthType.DXA }, columnWidths: scol, rows: [
    new TableRow({ tableHeader: true, children: [scell('ที่', scol[0], { bold: true, align: C }), scell('รหัสประจำตัว', scol[1], { bold: true, align: C }), scell('ชื่อ - สกุล', scol[2], { bold: true, align: C }), scell('ชั้น', scol[3], { bold: true, align: C })] }),
    new TableRow({ cantSplit: true, children: [scell('{#students}{no}', scol[0], { align: C }), scell('{sid}', scol[1], { align: C }), scell('{name}', scol[2]), scell('{cls}{/students}', scol[3], { align: C })] }),
  ] });
  const kids = [
    P(garuda(113), { align: C }),
    P(r('คำสั่งโรงเรียนกุดชุมวิทยาคม', { bold: true }), { align: C, before: 60 }),
    P(r('ที่ {order_no}/{year}', { bold: true }), { align: C }),
    P(r('เรื่อง {subject}', { bold: true }), { align: C }),
    P(r('-------------------------------------'), { align: C, after: 60 }),
    body(r('{intro}'), { indent: { firstLine: cm(2.5) } }),
    body(r('เพื่อให้การดำเนินการเป็นไปด้วยความเรียบร้อย สำเร็จลุล่วงตามวัตถุประสงค์ อาศัยอำนาจตามความในมาตรา 39 (1) แห่งพระราชบัญญัติระเบียบบริหารราชการกระทรวงศึกษาธิการ พ.ศ. 2546 จึงแต่งตั้งคณะกรรมการดำเนินงาน ดังนี้'), { indent: { firstLine: cm(2.5) }, after: 60 }),
    P(r('{#groups}')),
    P(r('{gno}. {title}', { bold: true }), { before: 100, keepNext: true }),
    members,
    duties,
    P(r('{/groups}')),
    body(r('ทั้งนี้ให้คณะกรรมการที่ได้รับการแต่งตั้งปฏิบัติหน้าที่ที่ได้รับมอบหมายให้สำเร็จลุล่วงไปด้วยดีบังเกิดผลดีต่อโรงเรียนและทางราชการ'), { indent: { firstLine: cm(2.5) }, before: 120, keepNext: true }),
    P(r('สั่ง ณ วันที่ {day} {month} พ.ศ. {year}'), { align: C, before: 160, keepNext: true }),
    P(r('({sig_director})'), { align: C, before: 600, keepNext: true }),
    P(r('{director_title}'), { align: C }),
    P([r('{#has_students}'), new PageBreak(), r('บัญชีรายชื่อนักเรียนแนบท้ายคำสั่งโรงเรียนกุดชุมวิทยาคม ที่ {order_no}/{year}', { bold: true })], { align: C }),
    P(r('{event} จำนวน {student_count} คน'), { align: C, after: 120 }),
    students,
    P(r('{/has_students}')),
  ];
  save('order_raw.docx', new Document({ styles, sections: [{ properties: { titlePage: true, page: { pageNumbers: { start: 1 }, size: A4, margin: { top: cm(2), bottom: cm(2), left: cm(3), right: cm(2), header: cm(1) } } }, headers: { first: new Header({ children: [P(r(''))] }), default: new Header({ children: [P([r('- '), new TextRun({ children: [PageNumber.CURRENT], font: { ascii: F, hAnsi: F, cs: F }, size: 32, sizeComplexScript: 32 }), r(' -')], { align: C })] }) }, children: kids }] }));
}

// ---------- 2) หนังสือขออนุญาตผู้ปกครอง (แผ่นเดียว ใช้ได้ทุกคน ส่งคืนทั้งแผ่น) ----------
{
  const TAB = [{ type: TabStopType.LEFT, position: cm(1.5) }];
  const sig = (t, o = {}) => P(r(t), { align: C, indent: { left: cm(7) }, before: o.before || 0 });
  const kids = [
    P(garuda(113), { align: C }),
    P([r('ที่ ศธ 04336.74/{letter_no}'), r('\tโรงเรียนกุดชุมวิทยาคม')], { tabs: [{ type: TabStopType.LEFT, position: cm(11) }] }),
    P(r('\tตำบลกุดชุม อำเภอกุดชุม'), { tabs: [{ type: TabStopType.LEFT, position: cm(11) }] }),
    P(r('\tจังหวัดยโสธร 35140'), { tabs: [{ type: TabStopType.LEFT, position: cm(11) }] }),
    P(r('{l_day} {l_month} {l_year}'), { align: C, indent: { left: cm(7) }, before: 40, after: 40 }),
    P([r('เรื่อง\t'), r('{subject}')], { tabs: TAB, indent: { left: cm(1.5), hanging: cm(1.5) } }),
    P([r('เรียน\t'), r('ผู้ปกครองของ..................................................ชั้นมัธยมศึกษาปีที่....../......')], { tabs: TAB, before: 60 }),
    body(r('{body}'), { indent: { firstLine: cm(2.5) }, before: 60 }),
    body(r('จึงเรียนมาเพื่อโปรดทราบและอนุญาตให้นักเรียนในความปกครองของท่านเข้าร่วมกิจกรรมในครั้งนี้'), { indent: { firstLine: cm(2.5) } }),
    sig('ขอแสดงความนับถือ', { before: 100 }),
    sig('({sig_director})', { before: 480 }),
    sig('{director_title}'),
    P(r('ครูผู้รับผิดชอบโครงการ {contacts}'), { before: 80 }),
    new Paragraph({ border: { bottom: { style: BorderStyle.SINGLE, size: 8, color: '000000', space: 1 } }, spacing: { before: 40, after: 100 }, children: [] }),
    P([r('แบบตอบรับการเข้าร่วมกิจกรรม', { bold: true }), r(' (โปรดส่งคืนครูที่ปรึกษา / ครูผู้รับผิดชอบโครงการ)')]),
    body(r('ข้าพเจ้า (นาย/นาง/นางสาว)............................................................... เป็นผู้ปกครองของ..................................................... ชั้นมัธยมศึกษาปีที่....../...... ได้รับทราบรายละเอียดการเข้าร่วม{event}แล้ว')),
    P(r('○  อนุญาต ให้นักเรียนในความปกครองเข้าร่วมกิจกรรมดังกล่าว'), { indent: { left: cm(4) } }),
    P(r('○  ไม่อนุญาต เนื่องจาก ...................................................................'), { indent: { left: cm(4) } }),
    sig('ลงชื่อ..........................................ผู้ปกครอง', { before: 160 }),
    sig('(..........................................)'),
    sig('โทร..........................................'),
  ];
  save('parent_raw.docx', new Document({ styles, sections: [{ properties: { page: { size: A4, margin: { top: cm(1.5), bottom: cm(1.2), left: cm(2.5), right: cm(1.5) } } }, children: kids }] }));
}

// ---------- 3) แบบลงทะเบียน (30 คน/หน้า แยกห้อง) ----------
{
  const col = [cm(1), cm(2.3), cm(5.4), cm(1.4), cm(1.6), cm(2), cm(1.6), cm(2), cm(1.7)];
  const W = col.reduce((a, b) => a + b);
  const h = cm(0.62);
  const cell = (t, w, o = {}) => new TableCell({ width: { size: w, type: WidthType.DXA }, borders: B, verticalAlign: VerticalAlign.CENTER, margins: { left: 60, right: 60 }, children: [P(r(t, { bold: o.bold, size: o.size }), { align: o.align || C })] });
  const heads = ['ที่', 'รหัสประจำตัว', 'ชื่อ - สกุล', 'ชั้น ม.', 'เวลามา', 'ลายมือชื่อ', 'เวลากลับ', 'ลายมือชื่อ', 'หมายเหตุ'];
  const table = new Table({ width: { size: W, type: WidthType.DXA }, columnWidths: col, rows: [
    new TableRow({ tableHeader: true, height: { value: h, rule: HeightRule.ATLEAST }, children: heads.map((t, i) => cell(t, col[i], { bold: true, size: 15 })) }),
    new TableRow({ cantSplit: true, height: { value: h, rule: HeightRule.EXACT }, children: [
      cell('{#rows}{no}', col[0]), cell('{sid}', col[1]), cell('{name}', col[2], { align: L }), cell('{cls}', col[3]),
      cell('', col[4]), cell('', col[5]), cell('', col[6]), cell('', col[7]), cell('{/rows}', col[8]),
    ] }),
  ] });
  const scol = [W / 2, W / 2];
  const sig = new Table({ width: { size: W, type: WidthType.DXA }, columnWidths: scol, borders: noB, rows: [new TableRow({ children: [
    ['ลงชื่อ.................................ผู้รับผิดชอบโครงการ', '({owner})'], ['ลงชื่อ.................................ผู้ควบคุม', '({supervisor})'],
  ].map((ls, i) => new TableCell({ width: { size: scol[i], type: WidthType.DXA }, borders: noB, children: ls.map(t => P(r(t), { align: C })) })) })] });
  const kids = [
    P([...brk(), r('แบบลงทะเบียนเข้าร่วม{event}', { bold: true })], { align: C }),
    P(r('ห้องเรียนพิเศษวิทยาศาสตร์ คณิตศาสตร์ โรงเรียนกุดชุมวิทยาคม', { bold: true }), { align: C }),
    P(r('{date_line}'), { align: C }),
    P(r('ณ {place}'), { align: C }),
    P(r('ระดับชั้นมัธยมศึกษาปีที่ {cls}', { bold: true }), { align: C, after: 60 }),
    table,
    P(r(''), { before: 120 }),
    sig,
  ];
  save('register_raw.docx', new Document({ styles, sections: [{ properties: { page: { size: A4, margin: { top: cm(1.3), bottom: cm(1), left: cm(1.5), right: cm(1.2) } } }, children: [P(r('{#pages}')), ...kids, P(r('{/pages}'))] }] }));
}
