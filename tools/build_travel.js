const fs = require('fs');
const { Document, Packer, Paragraph, TextRun, ImageRun, Table, TableRow, TableCell, WidthType, AlignmentType, BorderStyle, TabStopType, VerticalAlign } = require('docx');
const F = 'TH SarabunPSK';
const cm = c => Math.round(c * 567);
const r = (text, o = {}) => new TextRun({ text, font: { ascii: F, hAnsi: F, eastAsia: F, cs: F }, size: (o.size || 16) * 2, sizeComplexScript: (o.size || 16) * 2, bold: o.bold, boldComplexScript: o.bold, underline: o.u ? {} : undefined });
const P = (runs, o = {}) => new Paragraph({ children: Array.isArray(runs) ? runs : [runs], alignment: o.align, indent: o.indent, pageBreakBefore: o.pbb, spacing: { before: o.before || 0, after: o.after || 0 }, tabStops: o.tabs, border: o.border });
const body = (runs, o = {}) => P(runs, { align: AlignmentType.THAI_DISTRIBUTE, ...o });
const W = cm(16), C = AlignmentType.CENTER;
const line = { style: BorderStyle.SINGLE, size: 6, color: '000000' };
const B = { top: line, bottom: line, left: line, right: line };
const garuda = new ImageRun({ type: 'png', data: fs.readFileSync(__dirname + '/garuda.png'), transformation: { width: 57, height: 57 } });

const page1 = [
  P([garuda, r('\t'), r('บันทึกข้อความ', { size: 29, bold: true })], { tabs: [{ type: TabStopType.CENTER, position: W / 2 }] }),
  P([r('ส่วนราชการ', { size: 18, bold: true }), r('  โรงเรียนกุดชุมวิทยาคม  อำเภอกุดชุม  จังหวัดยโสธร')]),
  P([r('ที่', { size: 18, bold: true }), r('  {doc_no}'), r('\t'), r('วันที่ {day} เดือน {month} พ.ศ. {year}')], { tabs: [{ type: TabStopType.LEFT, position: cm(7) }] }),
  P([r('เรื่อง', { size: 18, bold: true }), r('  ขออนุญาตไปราชการ')], { border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: '000000', space: 2 } }, after: 60 }),
  P([r('เรียน', { size: 18, bold: true }), r('  ผู้อำนวยการโรงเรียนกุดชุมวิทยาคม')], { before: 60 }),
  body(r('ข้าพเจ้า {req_name} ตำแหน่ง {req_pos} กลุ่มงาน/กลุ่มสาระ {req_group} โรงเรียนกุดชุมวิทยาคม สังกัดสำนักงานเขตพื้นที่การศึกษามัธยมศึกษาศรีสะเกษ ยโสธร พร้อมด้วยบุคลากร จำนวน {companions} คน ตามรายชื่อแนบท้ายเอกสารนี้ (โปรดระบุด้านหลัง){students_text}'), { indent: { firstLine: cm(2.5) }, before: 60 }),
  body(r('มีความประสงค์จะขออนุญาตไปราชการ เรื่อง {subject} ณ {place} ตามหนังสือ/คำสั่งที่ {ref_no} ลงวันที่ {ref_date} ตั้งแต่วันที่ {trip_dates} รวมไปราชการครั้งนี้ {days} วัน'), { indent: { firstLine: cm(2.5) } }),
  P([r('*หมายเหตุ ', { bold: true }), r('หากเดินทางมากกว่า 1 คน โปรดเขียนชื่อแนบท้ายด้านหลังเอกสารนี้ด้วยทุกครั้ง', { bold: true, u: true })]),
  P(r('โดยข้าพเจ้า [{c_nofee}] ไม่ขอเบิกค่าใช้จ่าย'), { indent: { left: cm(1.5) }, before: 60 }),
  body(r('[{c_fee}] ขอเบิกค่าใช้จ่ายตามสิทธิจากเงินงบประมาณ หรือนอกงบประมาณ (ค่าพาหนะเดินทาง, ค่าเบี้ยเลี้ยง, ค่าที่พัก) ตามระเบียบกระทรวงการคลังว่าด้วยค่าใช้จ่ายในการเดินทางราชการ'), { indent: { firstLine: cm(3.3) } }),
  P(r('- ขอเบิกเฉพาะค่าใช้จ่าย ({c_trans}) ค่าพาหนะเดินทาง ({c_fuel}) ค่าน้ำมัน ({c_allow}) ค่าเบี้ยเลี้ยง'), { indent: { left: cm(3.3) } }),
  P(r('({c_hotel}) ค่าที่พัก ({c_food}) ค่าอาหารนักเรียน ({c_reg}) ค่าลงทะเบียน'), { indent: { left: cm(0) } }),
  P(r('- ไปราชการด้วย ({c_govcar}) รถยนต์ราชการ ({c_owncar}) รถยนต์ส่วนตัว หมายเลขทะเบียน {plate}'), { indent: { left: cm(3.3) } }),
  P(r('[{c_other}] อื่นๆ {other}'), { indent: { left: cm(3.3) } }),
  P(r('จึงเรียนมาเพื่อโปรดทราบและพิจารณาอนุญาต'), { indent: { firstLine: cm(2.5) }, before: 60 }),
  P(r('ลงชื่อ..........................................ผู้ขอ'), { align: AlignmentType.CENTER, indent: { left: cm(6) }, before: 160 }),
  P(r('({req_name})'), { align: AlignmentType.CENTER, indent: { left: cm(6) } }),
  P(r('ตำแหน่ง {req_pos}'), { align: AlignmentType.CENTER, indent: { left: cm(6) }, after: 100 }),
];
const cw = [cm(5.33), cm(5.33), W - 2 * cm(5.33)];
const box = (lines, w, i) => new TableCell({ width: { size: w, type: WidthType.DXA }, borders: B, verticalAlign: VerticalAlign.TOP,
  children: lines.map((t, j) => P(r(t.text ?? t, { bold: typeof t === 'object' && !!t.bold }), { align: t.left ? AlignmentType.LEFT : C, before: j === 0 ? 60 : 0 })) });
const approve = new Table({ width: { size: W, type: WidthType.DXA }, columnWidths: cw, rows: [new TableRow({ cantSplit: true, children: [
  box([{ text: 'ความเห็นหัวหน้า' }, { text: 'กลุ่มงานบริหารงานบุคคล' }, '..................................', 'ลงชื่อ...........................', '({sig_hr_head})', 'หัวหน้ากลุ่มบริหารงานบุคคล'], cw[0]),
  box([{ text: 'ความเห็นรองผู้อำนวยการ' }, { text: 'กลุ่มบริหารงานบุคคล' }, '..................................', 'ลงชื่อ...........................', '({sig_hr_vp})', 'รองผู้อำนวยการโรงเรียนกุดชุมวิทยาคม'], cw[1]),
  box([{ text: 'ความเห็นผู้อำนวยการโรงเรียนกุดชุมวิทยาคม' }, { text: '☐ อนุญาต', left: true }, { text: '☐ ไม่อนุญาต เนื่องจาก...............', left: true }, 'ลงชื่อ...........................', '({sig_director})', '{director_title}'], cw[2]),
] })] });

const pcol = [cm(1.4), cm(6.6), cm(4.6), cm(3.4)];
const cell = (t, w, o = {}) => new TableCell({ width: { size: w, type: WidthType.DXA }, borders: B, verticalAlign: VerticalAlign.CENTER, children: [P(r(t, { bold: o.bold }), { align: o.align || AlignmentType.LEFT })] });
const people = new Table({ width: { size: pcol.reduce((a, b) => a + b), type: WidthType.DXA }, columnWidths: pcol, rows: [
  new TableRow({ tableHeader: true, children: [cell('ที่', pcol[0], { bold: true, align: C }), cell('ชื่อ - สกุล', pcol[1], { bold: true, align: C }), cell('ตำแหน่ง', pcol[2], { bold: true, align: C }), cell('หมายเหตุ', pcol[3], { bold: true, align: C })] }),
  new TableRow({ children: [cell('{#people}{no}', pcol[0], { align: C }), cell('{name}', pcol[1]), cell('{position}', pcol[2]), cell('{note}{/people}', pcol[3])] }),
] });
const page2 = [
  P(r('รายชื่อผู้ขออนุญาตไปราชการ', { bold: true, size: 18 }), { align: C, pbb: true }),
  P([r('โครงการ ', { bold: true }), r('{project}')]),
  P([r('กิจกรรม ', { bold: true }), r('{activity}')]),
  P([r('ณ ', { bold: true }), r('{place}')]),
  P([r('วันที่ ', { bold: true }), r('{trip_dates}')], { after: 120 }),
  people,
];
const doc = new Document({
  styles: { default: { document: { run: { font: F, size: 32, language: { value: 'en-US', eastAsia: 'en-US', bidirectional: 'th-TH' } } } } },
  sections: [{ properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: cm(1.5), bottom: cm(1.5), left: cm(3), right: cm(2) } } }, children: [...page1, approve, ...page2, ...require('./student_list')({ docx: require('docx'), F, cm, W })] }],
});
Packer.toBuffer(doc).then(b => fs.writeFileSync(process.argv[2] || 'travel_raw.docx', b));
