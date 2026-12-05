// แม่แบบ: บันทึกข้อความ ขอใช้งบประมาณเพื่อไปราชการ (งานการเงิน) ตามแบบฟอร์มโรงเรียน
const fs = require('fs');
const { Document, Packer, Paragraph, TextRun, ImageRun, Table, TableRow, TableCell, WidthType, AlignmentType, BorderStyle, TabStopType } = require('docx');
const F = 'TH SarabunPSK';
const cm = c => Math.round(c * 567);
const r = (text, o = {}) => new TextRun({ text, font: { ascii: F, hAnsi: F, eastAsia: F, cs: F }, size: (o.size || 16) * 2, sizeComplexScript: (o.size || 16) * 2, bold: o.bold, boldComplexScript: o.bold });
const P = (runs, o = {}) => new Paragraph({ children: Array.isArray(runs) ? runs : [runs], alignment: o.align, indent: o.indent, spacing: { before: o.before || 0, after: o.after || 0 }, tabStops: o.tabs, border: o.border });
const body = (runs, o = {}) => P(runs, { align: AlignmentType.THAI_DISTRIBUTE, ...o });
const W = cm(16), C = AlignmentType.CENTER;
const NB = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
const noB = { top: NB, bottom: NB, left: NB, right: NB, insideHorizontal: NB, insideVertical: NB };
const garuda = new ImageRun({ type: 'png', data: fs.readFileSync(__dirname + '/garuda.png'), transformation: { width: 57, height: 57 } });
const CW = [W / 2, W / 2];
const two = (a, b) => new Table({ width: { size: W, type: WidthType.DXA }, columnWidths: CW, borders: noB, rows: [new TableRow({ cantSplit: true, children: [a, b].map((c, i) => new TableCell({ width: { size: CW[i], type: WidthType.DXA }, borders: noB, margins: { left: 0, right: 0 }, children: c.map(t => P(r(t), { align: C })) })) })] });

const kids = [
  P([garuda, r('\t'), r('บันทึกข้อความ', { size: 29, bold: true })], { tabs: [{ type: TabStopType.CENTER, position: W / 2 }] }),
  P([r('ส่วนราชการ', { size: 18, bold: true }), r('  โรงเรียนกุดชุมวิทยาคม กลุ่มบริหารงานงบประมาณ งานการเงิน')]),
  P([r('ที่', { size: 18, bold: true }), r('  {doc_no}/{doc_year}'), r('\t'), r('วันที่ {day} เดือน {month} พ.ศ. {year}')], { tabs: [{ type: TabStopType.LEFT, position: cm(7) }] }),
  P([r('เรื่อง', { size: 18, bold: true }), r('  ขอใช้งบประมาณเพื่อไปราชการ{subject}')], { border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: '000000', space: 2 } }, after: 60 }),
  P([r('เรียน', { size: 18, bold: true }), r('  ผู้อำนวยการโรงเรียนกุดชุมวิทยาคม')], { before: 60 }),
  body(r('ด้วยข้าพเจ้า {req_name} ตำแหน่ง {req_pos} ได้รับคำสั่งให้ไปปฏิบัติราชการ{subject} ณ {place} พร้อมด้วย{party} ในระหว่างวันที่ {start_text} ถึงวันที่ {end_text} และขอใช้งบประมาณดังนี้'), { indent: { firstLine: cm(2.5) }, before: 60 }),
  P(r('1. ค่าเบี้ยเลี้ยงครู จำนวน {a_n} คน จำนวน {a_days} วัน ๆ ละ {a_rate} บาท รวมเป็นเงิน {a_total} บาท')),
  P(r('2. ค่าพาหนะ {t_desc} เป็นเงิน {t_total} บาท')),
  P(r('3. ค่าที่พัก {h_nights} คืน ๆ ละ {h_rate} บาท จำนวน {h_rooms} ห้อง รวมเป็นเงินจำนวน {h_total} บาท')),
  P(r('4. ค่าอาหารนักเรียน จำนวน {f_n} คน ๆ ละ {f_rate} บาท เป็นจำนวนเงิน {f_total} บาท')),
  P(r('5. ค่าลงทะเบียน จำนวน {r_total} บาท')),
  P(r('รวมจำนวนเงิน {total} บาท ({total_text})'), { before: 60 }),
  P(r('รายละเอียดตามเอกสารที่เกี่ยวข้องดังแนบ')),
  P(r('จึงเรียนมาเพื่อโปรดทราบและพิจารณาอนุมัติ'), { indent: { firstLine: cm(2.5) }, before: 60 }),
  P(r('ลงชื่อ..........................................ผู้ขอ'), { align: C, indent: { left: cm(6) }, before: 120 }),
  P(r('({req_name})'), { align: C, indent: { left: cm(6) }, after: 200 }),
  body(r('งานการเงินได้ตรวจสอบเอกสารหลักฐานถูกต้อง มีงบประมาณเพียงพอและไม่มีเงินยืมค้างชำระ'), { indent: { firstLine: cm(1.25) } }),
  P(r('จึงเห็นควร อนุมัติให้ไปราชการและใช้งบประมาณตามที่ขอเป็นจำนวนเงิน..............................บาท'), { after: 240 }),
  two(['ลงชื่อ...................................หัวหน้าเจ้าหน้าที่การเงิน', '({sig_finance})'], ['ลงชื่อ...................................', '({sig_vp_budget})', 'รองผู้อำนวยการกลุ่มบริหารงบประมาณ']),
  P(r('☐ ทราบ'), { indent: { left: cm(5) }, before: 120 }),
  P(r('☐ อนุมัติ'), { indent: { left: cm(5) } }),
  P(r('ลงชื่อ...................................'), { align: C, before: 120 }),
  P(r('({sig_director})'), { align: C }),
  P(r('{director_title}'), { align: C }),
];
const doc = new Document({
  styles: { default: { document: { run: { font: F, size: 32, language: { value: 'en-US', eastAsia: 'en-US', bidirectional: 'th-TH' } } } } },
  sections: [{ properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: cm(1.5), bottom: cm(1.5), left: cm(3), right: cm(2) } } }, children: [...kids, ...require('./student_list')({ docx: require('docx'), F, cm, W })] }],
});
Packer.toBuffer(doc).then(b => fs.writeFileSync(process.argv[2] || 'finance_raw.docx', b));
