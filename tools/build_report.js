// รายงานการเดินทางไปราชการ: แบบ 8708 ส่วนที่ 1 (ใบเบิก) + ส่วนที่ 2 (หลักฐานการจ่าย, แนวนอน 20 คน/หน้า)
// + เอกสารแนบ 2 ใบสำคัญรับเงินค่าใช้จ่ายในการจัดกิจกรรมสำหรับนักเรียน (เฉพาะเมื่อมีค่าอาหารนักเรียน)
// ตามแบบฟอร์มชุดทัศนศึกษา ปีการศึกษา 2569 ที่ผู้ใช้ส่งมา
const fs = require('fs');
const { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, AlignmentType, BorderStyle, TabStopType, PageBreak, VerticalAlign, PageOrientation, HeightRule } = require('docx');
const F = 'TH SarabunPSK';
const cm = c => Math.round(c * 567);
const r = (text, o = {}) => new TextRun({ text, font: { ascii: F, hAnsi: F, eastAsia: F, cs: F }, size: (o.size || 16) * 2, sizeComplexScript: (o.size || 16) * 2, bold: !!o.bold, boldComplexScript: !!o.bold, underline: o.u ? {} : undefined });
const P = (runs, o = {}) => new Paragraph({ children: Array.isArray(runs) ? runs : [runs], alignment: o.align, indent: o.indent, keepNext: o.keepNext, spacing: { before: o.before || 0, after: o.after || 0 }, tabStops: o.tabs, border: o.border });
const body = (runs, o = {}) => P(runs, { align: AlignmentType.THAI_DISTRIBUTE, ...o });
const C = AlignmentType.CENTER, L = AlignmentType.LEFT, R = AlignmentType.RIGHT;
const line = { style: BorderStyle.SINGLE, size: 6, color: '000000' };
const B = { top: line, bottom: line, left: line, right: line };
const W = cm(16);
const sig = (t, o = {}) => P(r(t, o), { align: C, indent: { left: cm(o.left ?? 6) }, before: o.before || 0 });
const RT = (t, pos) => P([r(t)], { tabs: [{ type: TabStopType.RIGHT, position: pos || W }] });
const styles = { default: { document: { run: { font: F, size: 32, language: { value: 'en-US', eastAsia: 'en-US', bidirectional: 'th-TH' } } } } };
const A4P = { size: { width: 11906, height: 16838 }, margin: { top: cm(1.5), bottom: cm(1.2), left: cm(3), right: cm(2) } };
const A4L = { size: { width: 11906, height: 16838, orientation: PageOrientation.LANDSCAPE }, margin: { top: cm(1.5), bottom: cm(1.2), left: cm(1.5), right: cm(1.5) } };
const brk = () => [r('{#brk}'), new PageBreak(), r('{/brk}')];

// ---------- ส่วนที่ 1 ----------
const part1 = [
  P(r('ส่วนที่ 1'), { align: R }), P(r('แบบ 8708'), { align: R }),
  P(r('สัญญาเงินยืมเลขที่ {loan_no} วันที่ {loan_date}')),
  P(r('ชื่อผู้ยืม {borrower} จำนวนเงิน {loan_total} บาท')),
  P(r('ใบเบิกค่าใช้จ่ายในการเดินทางไปราชการ', { bold: true, size: 18 }), { align: C, before: 120 }),
  P(r('ที่ทำการ โรงเรียนกุดชุมวิทยาคม'), { indent: { left: cm(9) } }),
  P(r('วันที่ {day} เดือน{month} พ.ศ. {year}'), { indent: { left: cm(9) } }),
  P(r('เรื่อง    ขออนุมัติเบิกค่าใช้จ่ายในการเดินทางไปราชการ')),
  P(r('เรียน    ผู้อำนวยการโรงเรียนกุดชุมวิทยาคม')),
  body(r('ตามคำสั่งโรงเรียนกุดชุมวิทยาคม ที่ {order_no} ลงวันที่ {order_date} ได้อนุมัติให้ข้าพเจ้า {req_name} ตำแหน่ง {req_pos} วิทยฐานะ {req_rank} สังกัด โรงเรียนกุดชุมวิทยาคม พร้อมด้วย {companions_text} เดินทางไปปฏิบัติราชการ {subject} ณ {place}'), { indent: { firstLine: cm(1.5) } }),
  body(r('โดยออกเดินทางจาก [{c_home}] บ้านพัก [{c_office}] สำนักงาน [ ] ประเทศไทย ตั้งแต่วันที่ {start_text} เวลา {leave_time} น. และกลับถึง [{c_home}] บ้านพัก [{c_office}] สำนักงาน [ ] ประเทศไทย วันที่ {end_text} เวลา {back_time} น. รวมเวลาไปราชการครั้งนี้ {days} วัน {hours} ชั่วโมง')),
  body(r('ข้าพเจ้าขอเบิกค่าใช้จ่ายในการเดินทางไปราชการ สำหรับ [{c_self}] ข้าพเจ้า [{c_group}] คณะเดินทาง ดังนี้'), { indent: { firstLine: cm(1.5) } }),
  RT('ค่าเบี้ยเลี้ยงเดินทางประเภท ก จำนวน {a_days} วัน ({a_n} คน)\tรวม {a_total} บาท'),
  RT('ค่าเช่าที่พักประเภท เหมาจ่าย/ตามจ่ายจริง จำนวน {h_nights} วัน\tรวม {h_total} บาท'),
  RT('ค่าพาหนะ [{c_own}] ใช้รถส่วนตัวทะเบียน {plate} [{c_gov}] รถโรงเรียน (น้ำมันรถ)\tรวม {t_total} บาท'),
  RT('ค่าใช้จ่ายอื่น ๆ {o_desc}\tรวม {o_total} บาท'),
  RT('\tรวมเงินทั้งสิ้น {total} บาท'),
  P(r('จำนวนเงิน (ตัวอักษร) ({total_text})')),
  body(r('ข้าพเจ้าขอรับรองว่ารายการที่กล่าวมาข้างต้นเป็นความจริง และหลักฐานการจ่ายที่ส่งมาด้วย จำนวน {docs} ฉบับ รวมทั้งจำนวนเงินที่ขอเบิกถูกต้องตามกฎหมายทุกประการ'), { indent: { firstLine: cm(1.5) } }),
  sig('ลงชื่อ..........................................ผู้ขอรับเงิน', { before: 240 }), sig('({req_name})'), sig('ตำแหน่ง {req_pos}'),
  P(r('เรียน    ผู้อำนวยการโรงเรียนกุดชุมวิทยาคม'), { before: 120 }),
  body(r('งานบริหารการเงิน กลุ่มบริหารงบประมาณ ได้ตรวจสอบเอกสารหลักฐานตามแนบแล้ว เอกสารหลักฐานมีความสมบูรณ์ ถูกต้องตามระเบียบปฏิบัติ เห็นควรพิจารณา ดังนี้'), { indent: { firstLine: cm(1.5) } }),
  P(r('1. อนุมัติให้เบิกเงินค่าใช้จ่ายในการเดินทางฯ ของ {req_name} จำนวน {total} บาท ({total_text})'), { indent: { left: cm(0.5) } }),
  P(r('2. ลงนามในแบบรายงานการเดินทาง รวม .......... ฉบับ'), { indent: { left: cm(0.5) } }),
  sig('ลงชื่อ..........................................เจ้าหน้าที่การเงิน', { before: 240 }), sig('({sig_finance})'),
  P(r('1. เห็นควรอนุมัติตามที่เสนอ'), { before: 160 }), P(r('2. ลงนามรับทราบบันทึกรายงานไปราชการ')),
  sig('ลงชื่อ..........................................', { before: 240 }), sig('({sig_vp_budget})'), sig('รองผู้อำนวยการกลุ่มบริหารงบประมาณ'),
  P(r('(  ) 1. อนุมัติ'), { indent: { left: cm(3) }, before: 160 }), P(r('(  ) 2. ลงนามแล้ว'), { indent: { left: cm(3) } }),
  sig('ลงชื่อ..........................................', { before: 240 }), sig('({sig_director})'), sig('{director_title}'),
];
const CW = [W / 2, W / 2];
const two = (a, b) => new Table({ width: { size: W, type: WidthType.DXA }, columnWidths: CW, borders: { top: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' }, bottom: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' }, left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' }, right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' }, insideHorizontal: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' }, insideVertical: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' } },
  rows: [new TableRow({ cantSplit: true, children: [a, b].map((ls, i) => new TableCell({ width: { size: CW[i], type: WidthType.DXA }, margins: { left: 0, right: 0 }, children: ls.map((t, j) => P(r(t), { align: j === 0 && t.startsWith('ได้') ? L : C, before: t.startsWith('ลงชื่อ') ? 240 : 0 })) })) })] });
const sep = () => P(r(''), { border: { bottom: { style: BorderStyle.DASHED, size: 6, color: '000000', space: 1 } }, before: 120, after: 120 });
const part1b = [
  sep(),
  two(['ได้ตรวจสอบหลักฐานการเบิกจ่ายเงินที่แนบถูกต้องแล้ว เห็นควรอนุมัติให้เบิกจ่ายได้', 'ลงชื่อ......................................', '({sig_vp_budget})', 'ตำแหน่ง รองผู้อำนวยการกลุ่มบริหารงบประมาณ', 'วันที่......................................'],
    ['อนุมัติให้จ่ายได้', 'ลงชื่อ......................................', '({sig_director})', 'ตำแหน่ง {director_title}', 'วันที่......................................']),
  sep(),
  body(r('ได้รับเงินค่าใช้จ่ายในการเดินทางไปราชการ จำนวน {total} บาท ({total_text}) ไว้เป็นการถูกต้องแล้ว'), { indent: { firstLine: cm(1.5) } }),
  two(['ลงชื่อ......................................ผู้รับเงิน', '({req_name})', 'ตำแหน่ง {req_pos}', 'วันที่......................................'],
    ['ลงชื่อ......................................ผู้จ่ายเงิน', '({sig_finance})', 'ตำแหน่ง เจ้าหน้าที่งานการเงิน', 'วันที่......................................']),
  P(r('จากเงินยืมตามสัญญาเลขที่ {loan_no} วันที่ {loan_date}'), { before: 120 }),
  P([r('หมายเหตุ', { u: true }), r(' {remark}')], { before: 60 }),
  P(r('คำชี้แจง', { bold: true, size: 14 }), { before: 120 }),
  ...['1. กรณีเดินทางเป็นหมู่คณะและจัดทำใบเบิกค่าใช้จ่ายรวมฉบับเดียวกัน หากระยะเวลาในการเริ่มต้นและสิ้นสุดการเดินทางของแต่ละบุคคลแตกต่างกัน ให้แสดงรายละเอียดของวันเวลาที่แตกต่างกันของบุคคลนั้นในช่องหมายเหตุ',
    '2. กรณียื่นขอเบิกค่าใช้จ่ายรายบุคคล ให้ผู้ขอรับเงินเป็นผู้ลงลายมือชื่อผู้รับเงินและวันเดือนปีที่รับเงิน กรณีที่มีการยืมเงินให้ระบุวันที่ที่ได้รับเงินยืม เลขที่สัญญายืมและวันที่อนุมัติเงินยืมด้วย',
    '3. กรณียื่นขอเบิกค่าใช้จ่ายรวมเป็นหมู่คณะ ผู้ขอรับเงินมิต้องลงลายมือชื่อในช่องผู้รับเงิน ทั้งนี้ให้ผู้มีสิทธิแต่ละคนลงลายมือชื่อผู้รับเงินในหลักฐานการจ่ายเงิน (ส่วนที่ 2)'].map(t => body(r(t, { size: 14 }), { indent: { left: cm(0.5) } })),
];

// ---------- ส่วนที่ 2 (แนวนอน 20 คน/หน้า) ----------
const c2 = [cm(1.3), cm(5), cm(3.6), cm(1.9), cm(1.9), cm(1.9), cm(1.9), cm(2.1), cm(2.6), cm(2), cm(2.4)];
const LW = c2.reduce((a, b) => a + b);
const tc = (t, w, o = {}) => new TableCell({ width: { size: w, type: WidthType.DXA }, borders: B, columnSpan: o.span, rowSpan: o.rows, verticalAlign: VerticalAlign.CENTER, margins: { left: 50, right: 50 }, children: [P(r(t, { size: o.size || 15, bold: o.bold }), { align: o.align || C })] });
const part2 = [
  P([...brk(), r('ส่วนที่ 2')], { align: R }), P(r('แบบ 8708'), { align: R }),
  P(r('หลักฐานการจ่ายเงินค่าใช้จ่ายในการเดินทางไปราชการ', { bold: true }), { align: C }),
  P(r('ส่วนราชการ โรงเรียนกุดชุมวิทยาคม อำเภอกุดชุม จังหวัดยโสธร'), { align: C }),
  P(r('ประกอบการเบิกค่าใช้จ่ายไปราชการของ {req_name} ลงวันที่ {day} เดือน{month} พ.ศ. {year}'), { align: C, after: 60 }),
  new Table({ width: { size: LW, type: WidthType.DXA }, columnWidths: c2, rows: [
    new TableRow({ tableHeader: true, children: [tc('ลำดับที่', c2[0], { rows: 2 }), tc('ชื่อ-สกุล', c2[1], { rows: 2 }), tc('ตำแหน่ง', c2[2], { rows: 2 }), tc('ค่าใช้จ่าย (บาท)', c2[3] + c2[4] + c2[5] + c2[6], { span: 4 }), tc('รวม (บาท)', c2[7], { rows: 2 }), tc('ลายมือชื่อผู้รับเงิน', c2[8], { rows: 2 }), tc('วัน เดือน ปี ที่รับเงิน', c2[9], { rows: 2 }), tc('หมายเหตุ', c2[10], { rows: 2 })] }),
    new TableRow({ tableHeader: true, children: [tc('ค่าเบี้ยเลี้ยง', c2[3]), tc('ค่าเช่าที่พัก', c2[4]), tc('ค่าพาหนะ', c2[5]), tc('ค่าใช้จ่ายอื่น', c2[6])] }),
    new TableRow({ cantSplit: true, height: { value: cm(0.72), rule: HeightRule.ATLEAST }, children: [tc('{#rows}{no}', c2[0]), tc('{name}', c2[1], { align: L }), tc('{position}', c2[2], { align: L }), tc('{a}', c2[3], { align: R }), tc('{h}', c2[4], { align: R }), tc('{t}', c2[5], { align: R }), tc('{o}', c2[6], { align: R }), tc('{sum}', c2[7], { align: R }), tc('', c2[8]), tc('', c2[9]), tc('{note}{/rows}', c2[10], { size: 13 })] }),
    new TableRow({ cantSplit: true, children: [tc('{#last}รวมเงิน', c2[0] + c2[1] + c2[2], { span: 3, bold: true }), tc('{ta}', c2[3], { align: R, bold: true }), tc('{th}', c2[4], { align: R, bold: true }), tc('{tt}', c2[5], { align: R, bold: true }), tc('{to}', c2[6], { align: R, bold: true }), tc('{total}', c2[7], { align: R, bold: true }), tc('ตามสัญญายืมที่ {loan_no} ลงวันที่ {loan_date}{/last}', c2[8] + c2[9] + c2[10], { span: 3, size: 14 })] }),
  ] }),
  P(r('{#last}'), {}),
  P(r('จำนวนเงินทั้งสิ้น (ตัวอักษร) ({total_text})'), { before: 100 }),
  P(r('ลงชื่อ..........................................ผู้จ่ายเงิน'), { align: C, indent: { left: cm(14) }, before: 160 }),
  P(r('({borrower})'), { align: C, indent: { left: cm(14) } }), P(r('ตำแหน่ง {borrower_pos}'), { align: C, indent: { left: cm(14) } }), P(r('วันที่..........................................'), { align: C, indent: { left: cm(14) } }),
  P(r('{/last}')),
];

// ---------- เอกสารแนบ 2 ใบสำคัญรับเงินนักเรียน (แนวนอน 20 คน/หน้า) ----------
const c3 = [cm(1.4), cm(6.2), cm(2.2), cm(2.4), cm(2.4), cm(2.4), cm(2.6), cm(3.4), cm(3.6)];
const SW = c3.reduce((a, b) => a + b);
const part3 = [
  P([r('{#has_students}'), r('{#st_pages}'), ...brk(), r('เอกสารแนบ 2')], { align: R }),
  P(r('แบบใบสำคัญรับเงินค่าใช้จ่ายในการจัดกิจกรรมสำหรับนักเรียน', { bold: true }), { align: C }),
  P(r('ส่วนราชการ ฝ่าย/งาน/กลุ่มสาระการเรียนรู้ {unit}'), { align: C }),
  P(r('โครงการ/หลักสูตร/กิจกรรม {activity_line}'), { align: C }),
  P(r('{date_line} จำนวนผู้เข้าร่วมกิจกรรม {st_count} คน'), { align: C }),
  P(r('ผู้เข้าร่วมกิจกรรมได้รับเงินจากโรงเรียนกุดชุมวิทยาคม สังกัดสำนักงานเขตพื้นที่การศึกษามัธยมศึกษาศรีสะเกษ ยโสธร ปรากฏรายละเอียดดังนี้'), { align: C, after: 60 }),
  new Table({ width: { size: SW, type: WidthType.DXA }, columnWidths: c3, rows: [
    new TableRow({ tableHeader: true, children: ['ลำดับที่', 'ชื่อ – สกุล', 'ระดับชั้น', 'ค่าอาหาร (บาท)', 'ค่าที่พัก (บาท)', 'ค่าพาหนะ (บาท)', 'รวมเป็นเงิน (บาท)', 'ลายมือชื่อ', 'วัน เดือน ปี ที่รับเงิน'].map((t, i) => tc(t, c3[i], { bold: true })) }),
    new TableRow({ cantSplit: true, height: { value: cm(0.72), rule: HeightRule.ATLEAST }, children: [tc('{#srows}{no}', c3[0]), tc('{name}', c3[1], { align: L }), tc('{cls}', c3[2]), tc('{f}', c3[3], { align: R }), tc('{hh}', c3[4], { align: R }), tc('{tt}', c3[5], { align: R }), tc('{sum}', c3[6], { align: R }), tc('', c3[7]), tc('{/srows}', c3[8])] }),
    new TableRow({ cantSplit: true, children: [tc('{#slast}รวมเป็นเงินทั้งสิ้น', c3[0] + c3[1] + c3[2], { span: 3, bold: true }), tc('{sf}', c3[3], { align: R, bold: true }), tc('-', c3[4]), tc('-', c3[5]), tc('{stotal}', c3[6], { align: R, bold: true }), tc('({stotal_text}){/slast}', c3[7] + c3[8], { span: 2, size: 14 })] }),
  ] }),
  P(r('{#slast}')),
  P(r('ลงชื่อ..........................................ผู้จ่ายเงิน'), { align: C, indent: { left: cm(14) }, before: 160 }),
  P(r('({borrower})'), { align: C, indent: { left: cm(14) } }), P(r('ตำแหน่ง {borrower_pos}'), { align: C, indent: { left: cm(14) } }),
  P(r('{/slast}')),
  P([r('{/st_pages}'), r('{/has_students}')]),
];

const doc = new Document({ styles, sections: [
  { properties: { page: A4P }, children: [...part1, ...part1b] },
  { properties: { page: A4L }, children: [P(r('{#pages}')), ...part2, P(r('{/pages}')), ...part3] },
] });
Packer.toBuffer(doc).then(b => fs.writeFileSync(process.argv[2] || 'report_raw.docx', b));
