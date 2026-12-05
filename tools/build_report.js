// รายงานการเดินทางไปราชการ: แบบ 8708 ส่วนที่ 1 (ใบเบิก) + ส่วนที่ 2 (หลักฐานการจ่าย, แนวนอน 20 คน/หน้า)
// + เอกสารแนบ 2 ใบสำคัญรับเงินค่าใช้จ่ายในการจัดกิจกรรมสำหรับนักเรียน (เฉพาะเมื่อมีค่าอาหารนักเรียน)
// ตามแบบฟอร์มชุดทัศนศึกษา ปีการศึกษา 2569 ที่ผู้ใช้ส่งมา
const fs = require('fs');
const { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, AlignmentType, BorderStyle, TabStopType, PageBreak, VerticalAlign, PageOrientation, HeightRule, Header, PageNumber } = require('docx');
const F = 'TH SarabunPSK';
const cm = c => Math.round(c * 567);
const r = (text, o = {}) => new TextRun({ text, font: { ascii: F, hAnsi: F, eastAsia: F, cs: F }, size: (o.size || 16) * 2, sizeComplexScript: (o.size || 16) * 2, bold: !!o.bold, boldComplexScript: !!o.bold, underline: o.u ? {} : undefined });
const P = (runs, o = {}) => new Paragraph({ children: Array.isArray(runs) ? runs : [runs], alignment: o.align, indent: o.indent, keepNext: o.keepNext, spacing: { before: o.before || 0, after: o.after || 0 }, tabStops: o.tabs, border: o.border });
const body = (runs, o = {}) => P(runs, { align: AlignmentType.THAI_DISTRIBUTE, ...o });
const C = AlignmentType.CENTER, L = AlignmentType.LEFT, R = AlignmentType.RIGHT;
const line = { style: BorderStyle.SINGLE, size: 6, color: '000000' };
const B = { top: line, bottom: line, left: line, right: line };
const W = cm(16);
const sig = (t, o = {}) => P(r(t, o), { align: C, indent: { left: cm(o.left ?? 6) }, before: o.before || 0, keepNext: o.keep });
const RT = (t, pos) => P([r(t)], { tabs: [{ type: TabStopType.RIGHT, position: pos || W }] });
const styles = { default: { document: { run: { font: F, size: 32, language: { value: 'en-US', eastAsia: 'en-US', bidirectional: 'th-TH' } } } } };
const A4P = { size: { width: 11906, height: 16838 }, margin: { top: cm(1.5), bottom: cm(1.2), left: cm(3), right: cm(2) } };
const A4L = { size: { width: 11906, height: 16838, orientation: PageOrientation.LANDSCAPE }, margin: { top: 839, bottom: 284, left: 811, right: 629 } };
const brk = () => [r('{#brk}'), new PageBreak(), r('{/brk}')];

// ---------- ส่วนที่ 1 (จัดหน้าตามฉบับทัศนศึกษา 2569) ----------
// หน้า 1: ใบเบิกจนถึงลายเซ็นผู้ขอรับเงิน · หน้า 2: ความเห็นการเงิน/รองฯ/ผู้อำนวยการ · หน้า 3: อนุมัติจ่าย ใบรับเงิน หมายเหตุ คำชี้แจง
const pb = () => P(new PageBreak());
const K = { keep: true };
const part1 = [
  P(r('ส่วนที่ 1'), { align: R }), P(r('แบบ 8708'), { align: R }),
  P(r('สัญญาเงินยืมเลขที่ {loan_no} วันที่ {loan_date}')),
  P(r('ชื่อผู้ยืม {borrower} จำนวนเงิน {loan_total} บาท'), { after: 60 }),
  P(r('ใบเบิกค่าใช้จ่ายในการเดินทางไปราชการ', { bold: true, size: 20 }), { align: C, before: 60, after: 60 }),
  P(r('ที่ทำการ โรงเรียนกุดชุมวิทยาคม'), { indent: { left: cm(9) } }),
  P(r('วันที่ {day} เดือน{month} พ.ศ. {year}'), { indent: { left: cm(9) }, after: 60 }),
  P(r('เรื่อง    ขออนุมัติเบิกค่าใช้จ่ายในการเดินทางไปราชการ')),
  P(r('เรียน    ผู้อำนวยการโรงเรียนกุดชุมวิทยาคม'), { after: 60 }),
  body(r('ตามคำสั่งโรงเรียนกุดชุมวิทยาคม ที่ {order_no} ลงวันที่ {order_date} ได้อนุมัติให้ข้าพเจ้า {req_name} ตำแหน่ง {req_pos} วิทยฐานะ {req_rank} สังกัด โรงเรียนกุดชุมวิทยาคม พร้อมด้วย {companions_text} เดินทางไปปฏิบัติราชการ {subject} ณ {place}'), { indent: { firstLine: cm(2.5) } }),
  body(r('โดยออกเดินทางจาก [{c_home}] บ้านพัก [{c_office}] สำนักงาน [ ] ประเทศไทย ตั้งแต่วันที่ {start_text} เวลา {leave_time} น. และกลับถึง [{c_home}] บ้านพัก [{c_office}] สำนักงาน [ ] ประเทศไทย วันที่ {end_text} เวลา {back_time} น. รวมเวลาไปราชการครั้งนี้ {days} วัน {hours} ชั่วโมง')),
  body(r('ข้าพเจ้าขอเบิกค่าใช้จ่ายในการเดินทางไปราชการ สำหรับ [{c_self}] ข้าพเจ้า [{c_group}] คณะเดินทาง ดังนี้'), { indent: { firstLine: cm(2.5) } }),
  RT('ค่าเบี้ยเลี้ยงเดินทางประเภท ก จำนวน {a_days} วัน ({a_n} คน)\tรวม {a_total} บาท'),
  RT('ค่าเช่าที่พักประเภท เหมาจ่าย/ตามจ่ายจริง จำนวน {h_nights} วัน\tรวม {h_total} บาท'),
  RT('ค่าพาหนะ [{c_own}] ใช้รถส่วนตัวทะเบียน {plate} [{c_gov}] รถโรงเรียน (น้ำมันรถ)\tรวม {t_total} บาท'),
  RT('ค่าใช้จ่ายอื่น ๆ {o_desc}\tรวม {o_total} บาท'),
  P([r('\tรวมเงินทั้งสิ้น {total} บาท', { bold: true })], { tabs: [{ type: TabStopType.RIGHT, position: W }] }),
  P(r('จำนวนเงิน (ตัวอักษร) ({total_text})'), { after: 60 }),
  body(r('ข้าพเจ้าขอรับรองว่ารายการที่กล่าวมาข้างต้นเป็นความจริง และหลักฐานการจ่ายที่ส่งมาด้วย จำนวน {docs} ฉบับ รวมทั้งจำนวนเงินที่ขอเบิกถูกต้องตามกฎหมายทุกประการ'), { indent: { firstLine: cm(2.5) }, keepNext: true }),
  sig('ลงชื่อ..........................................ผู้ขอรับเงิน', { before: 360, keep: true }), sig('({req_name})', K), sig('ตำแหน่ง {req_pos}'),
  pb(),
  P(r('เรียน    ผู้อำนวยการโรงเรียนกุดชุมวิทยาคม'), { before: 240 }),
  body(r('งานบริหารการเงิน กลุ่มบริหารงบประมาณ ได้ตรวจสอบเอกสารหลักฐานตามแนบแล้ว เอกสารหลักฐานมีความสมบูรณ์ ถูกต้องตามระเบียบปฏิบัติ เห็นควรพิจารณา ดังนี้'), { indent: { firstLine: cm(2.5) } }),
  body(r('1. อนุมัติให้เบิกเงินค่าใช้จ่ายในการเดินทางฯ ของ {req_name} จำนวน {total} บาท ({total_text})'), { indent: { left: cm(4) } }),
  P(r('2. ลงนามในแบบรายงานการเดินทาง รวม .......... ฉบับ'), { indent: { left: cm(4) } }),
  sig('ลงชื่อ..........................................เจ้าหน้าที่การเงิน', { before: 600, keep: true }), sig('({sig_finance})'),
  P(r('1. เห็นควรอนุมัติตามที่เสนอ'), { indent: { left: cm(4) }, before: 480 }), P(r('2. ลงนามรับทราบบันทึกรายงานไปราชการ'), { indent: { left: cm(4) }, keepNext: true }),
  sig('ลงชื่อ..........................................', { before: 600, keep: true }), sig('({sig_vp_budget})', K), sig('รองผู้อำนวยการกลุ่มบริหารงบประมาณ'),
  P(r('(  ) 1. อนุมัติ'), { indent: { left: cm(4) }, before: 480, keepNext: true }), P(r('(  ) 2. ลงนามแล้ว'), { indent: { left: cm(4) }, keepNext: true }),
  sig('ลงชื่อ..........................................', { before: 600, keep: true }), sig('({sig_director})', K), sig('{director_title}'),
  pb(),
];
const CW = [W / 2, W / 2];
const NB0 = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
const two = (a, b) => new Table({ width: { size: W, type: WidthType.DXA }, columnWidths: CW, borders: { top: NB0, bottom: NB0, left: NB0, right: NB0, insideHorizontal: NB0, insideVertical: NB0 },
  rows: [new TableRow({ cantSplit: true, children: [a, b].map((ls, i) => new TableCell({ width: { size: CW[i], type: WidthType.DXA }, margins: { left: 0, right: cm(0.2) }, children: ls.map((t, j) => P(r(t), { align: j === 0 && !t.startsWith('ลงชื่อ') ? L : C, before: t.startsWith('ลงชื่อ') ? 480 : 0 })) })) })] });
const sep = () => P(r(''), { border: { bottom: { style: BorderStyle.DASHED, size: 6, color: '000000', space: 1 } }, before: 120, after: 120 });
const part1b = [
  sep(),
  two(['ได้ตรวจสอบหลักฐานการเบิกจ่ายเงินที่แนบถูกต้องแล้ว เห็นควรอนุมัติให้เบิกจ่ายได้', 'ลงชื่อ......................................', '({sig_vp_budget})', 'ตำแหน่ง รองผู้อำนวยการกลุ่มบริหารงบประมาณ', 'วันที่......................................'],
    ['อนุมัติให้จ่ายได้', 'ลงชื่อ......................................', '({sig_director})', 'ตำแหน่ง {director_title}', 'วันที่......................................']),
  sep(),
  body(r('ได้รับเงินค่าใช้จ่ายในการเดินทางไปราชการ จำนวน {total} บาท ({total_text}) ไว้เป็นการถูกต้องแล้ว'), { indent: { firstLine: cm(2.5) } }),
  two(['ลงชื่อ......................................ผู้รับเงิน', '({req_name})', 'ตำแหน่ง {req_pos}', 'วันที่......................................'],
    ['ลงชื่อ......................................ผู้จ่ายเงิน', '({sig_finance})', 'ตำแหน่ง เจ้าหน้าที่งานการเงิน', 'วันที่......................................']),
  P(r('จากเงินยืมตามสัญญาเลขที่ {loan_no} วันที่ {loan_date}'), { before: 240 }),
  P([r('หมายเหตุ', { u: true }), r(' {remark}')], { before: 120 }),
  ...Array.from({ length: 3 }, () => P(r('.......................................................................................................................................'))),
  P(r(''), { border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: '000000', space: 1 } }, after: 120 }),
  P([r('คำชี้แจง', { u: true, size: 14 }), r('  1. กรณีเดินทางเป็นหมู่คณะและจัดทำใบเบิกค่าใช้จ่ายรวมฉบับเดียวกัน หากระยะเวลาในการเริ่มต้นและสิ้นสุดการเดินทางของแต่ละบุคคลแตกต่างกัน ให้แสดงรายละเอียดของวันเวลาที่แตกต่างกันของบุคคลนั้นในช่องหมายเหตุ', { size: 14 })], { align: AlignmentType.THAI_DISTRIBUTE }),
  ...['2. กรณียื่นขอเบิกค่าใช้จ่ายรายบุคคล ให้ผู้ขอรับเงินเป็นผู้ลงลายมือชื่อผู้รับเงินและวันเดือนปีที่รับเงิน กรณีที่มีการยืมเงินให้ระบุวันที่ที่ได้รับเงินยืม เลขที่สัญญายืมและวันที่อนุมัติเงินยืมด้วย',
    '3. กรณียื่นขอเบิกค่าใช้จ่ายรวมเป็นหมู่คณะ ผู้ขอรับเงินมิต้องลงลายมือชื่อในช่องผู้รับเงิน ทั้งนี้ให้ผู้มีสิทธิแต่ละคนลงลายมือชื่อผู้รับเงินในหลักฐานการจ่ายเงิน (ส่วนที่ 2)'].map(t => body(r(t, { size: 14 }), { indent: { firstLine: cm(1.3) } })),
];

// ---------- ส่วนที่ 2 หลักฐานการจ่าย (ใบขวาง ตามฉบับทัศนศึกษา 2569 · เฉพาะครู/บุคลากร · 20 คน/หน้า) ----------
const LW = 16838 - 811 - 629;
const c2 = ['959', '3118', '1276', '1276', '1134', '1134', '1417', '1276', '1418', '1559', '1043'].map(Number);
const c2sum = c2.reduce((a, b) => a + b);
c2.forEach((w, i) => { c2[i] = Math.floor(w * LW / c2sum); });
c2[1] += LW - c2.reduce((a, b) => a + b);
const tc = (t, w, o = {}) => new TableCell({ width: { size: w, type: WidthType.DXA }, borders: B, columnSpan: o.span, rowSpan: o.rows, verticalAlign: o.v || VerticalAlign.CENTER, margins: { left: 60, right: 60 }, children: (Array.isArray(t) ? t : [t]).map(x => P(r(x, { size: o.size || 16, bold: o.bold }), { align: o.align || C })) });
const part2 = [
  P([...brk(), r('\t'), r('หลักฐานการจ่ายเงินค่าใช้จ่ายในการเดินทางไปราชการ', { bold: true }), r('\tส่วนที่ 2')], { tabs: [{ type: TabStopType.CENTER, position: LW / 2 }, { type: TabStopType.RIGHT, position: LW }] }),
  P(r('แบบ 8708'), { align: R }),
  P(r('ส่วนราชการ โรงเรียนกุดชุมวิทยาคม อำเภอกุดชุม จังหวัดยโสธร', { bold: true }), { align: C }),
  P(r('ประกอบการเบิกค่าใช้จ่ายไปราชการของ {req_name} และคณะ (ไปราชการ{date_line}) คำสั่งที่ {order_no} ลงวันที่ {order_date}'), { align: C, after: 60 }),
  new Table({ width: { size: LW, type: WidthType.DXA }, columnWidths: c2, layout: 'fixed', rows: [
    new TableRow({ tableHeader: true, children: [tc(['ลำดับ', 'ที่'], c2[0], { rows: 2, bold: true }), tc('ชื่อ-สกุล', c2[1], { rows: 2, bold: true }), tc('ตำแหน่ง', c2[2], { rows: 2, bold: true }), tc('ค่าใช้จ่าย (บาท)', c2[3] + c2[4] + c2[5] + c2[6], { span: 4, bold: true }), tc(['รวม', '(บาท)'], c2[7], { rows: 2, bold: true }), tc(['ลายมือชื่อ', 'ผู้รับเงิน'], c2[8], { rows: 2, bold: true }), tc(['วัน เดือน ปี', 'ที่รับเงิน'], c2[9], { rows: 2, bold: true }), tc(['หมาย', 'เหตุ'], c2[10], { rows: 2, bold: true })] }),
    new TableRow({ tableHeader: true, children: [tc(['ค่าเบี้ย', 'เลี้ยง'], c2[3], { bold: true }), tc(['ค่าเช่า', 'ที่พัก'], c2[4], { bold: true }), tc(['ค่า', 'พาหนะ'], c2[5], { bold: true }), tc(['ค่าใช้จ่าย', 'อื่น'], c2[6], { bold: true })] }),
    new TableRow({ cantSplit: true, children: [tc('{#rows}{no}', c2[0]), tc('{name}', c2[1], { align: L }), tc('{position}', c2[2]), tc('{a}', c2[3], { align: R }), tc('{h}', c2[4], { align: R }), tc('{t}', c2[5], { align: R }), tc('{o}', c2[6], { align: R }), tc('{sum}', c2[7], { align: R }), tc('', c2[8]), tc('', c2[9]), tc('{note}{/rows}', c2[10], { size: 14 })] }),
    new TableRow({ cantSplit: true, children: [tc('{#last}รวมเงิน', c2[0] + c2[1] + c2[2], { span: 3, bold: true }), tc('{ta}', c2[3], { align: R, bold: true }), tc('{th}', c2[4], { align: R, bold: true }), tc('{tt}', c2[5], { align: R, bold: true }), tc('{to}', c2[6], { align: R, bold: true }), tc('{total}', c2[7], { align: R, bold: true }), tc(['ตามสัญญายืมที่ {loan_no}', 'ลงวันที่ {loan_date}{/last}'], c2[8] + c2[9] + c2[10], { span: 3 })] }),
  ] }),
  P(r('{#last}')),
  P(r('จำนวนเงินทั้งสิ้น (ตัวอักษร) ({total_text})'), { before: 120, keepNext: true }),
  P(r('ลงชื่อ..........................................ผู้จ่ายเงิน'), { align: C, indent: { left: cm(15) }, before: 360, keepNext: true }),
  P(r('({borrower})'), { align: C, indent: { left: cm(15) }, keepNext: true }),
  P(r('ตำแหน่ง {borrower_pos}'), { align: C, indent: { left: cm(15) }, keepNext: true }),
  P(r('วันที่..........................................'), { align: C, indent: { left: cm(15) } }),
  P(r('คำชี้แจง 1. ค่าเบี้ยเลี้ยงและค่าเช่าที่พักให้ระบุอัตราวันละ และจำนวนวันที่ขอเบิกแต่ละบุคคลในช่องหมายเหตุ', { size: 14 }), { before: 80 }),
  P(r('2. ให้ผู้มีสิทธิแต่ละคนเป็นผู้ลงลายมือชื่อผู้รับเงินและวันเดือนปีที่ได้รับเงิน กรณีเป็นการรับจากเงินยืมให้ระบุวันที่ที่ได้รับจากเงินยืม', { size: 14 }), { indent: { left: cm(1.3) } }),
  P(r('3. ผู้จ่ายเงินหมายถึงผู้ที่ขอยืมเงินจากทางราชการและจ่ายเงินยืมนั้นแก่ผู้เดินทางแต่ละคน เป็นผู้ลงลายมือชื่อผู้จ่ายเงิน', { size: 14 }), { indent: { left: cm(1.3) } }),
  P(r('{/last}')),
];

const doc = new Document({ styles, sections: [
  { properties: { page: { ...A4P, pageNumbers: { start: 1 } }, titlePage: true }, headers: { first: new Header({ children: [P(r(''))] }), default: new Header({ children: [P([r('- '), new TextRun({ children: [PageNumber.CURRENT], font: { ascii: F, hAnsi: F, cs: F }, size: 32, sizeComplexScript: 32 }), r(' -')], { align: C })] }) }, children: [...part1, ...part1b] },
  { properties: { page: A4L }, children: [P(r('{#pages}')), ...part2, P(r('{/pages}'))] },
] });
Packer.toBuffer(doc).then(b => fs.writeFileSync(process.argv[2] || 'report_raw.docx', b));
