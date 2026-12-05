// ส่วนแนบท้าย "บัญชีรายชื่อนักเรียน" (แสดงเมื่อ has_students เป็นจริง) ใช้ร่วมกันในหลายแม่แบบ
module.exports = (d) => {
  const { Paragraph, TextRun, Table, TableRow, TableCell, WidthType, AlignmentType, BorderStyle, VerticalAlign, PageBreak } = d.docx;
  const { F, cm, W } = d;
  const r = (t, o = {}) => new TextRun({ text: t, font: { ascii: F, hAnsi: F, eastAsia: F, cs: F }, size: 32, sizeComplexScript: 32, bold: !!o.bold, boldComplexScript: !!o.bold });
  const line = { style: BorderStyle.SINGLE, size: 6, color: '000000' };
  const B = { top: line, bottom: line, left: line, right: line };
  const col = [cm(1.2), cm(2.6), cm(8.2), W - cm(12)];
  const cell = (t, w, o = {}) => new TableCell({ width: { size: w, type: WidthType.DXA }, borders: B, verticalAlign: VerticalAlign.CENTER, children: [new Paragraph({ alignment: o.align || AlignmentType.CENTER, children: [r(t, o)] })] });
  return [
    new Paragraph({ alignment: AlignmentType.CENTER, children: [r('{#has_students}'), new PageBreak(), r('{st_title}', { bold: true })] }),
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 120 }, children: [r('{st_sub}')] }),
    new Table({ width: { size: W, type: WidthType.DXA }, columnWidths: col, rows: [
      new TableRow({ tableHeader: true, children: [cell('ที่', col[0], { bold: true }), cell('รหัสประจำตัว', col[1], { bold: true }), cell('ชื่อ - สกุล', col[2], { bold: true }), cell('ชั้น', col[3], { bold: true })] }),
      new TableRow({ cantSplit: true, children: [cell('{#students}{no}', col[0]), cell('{sid}', col[1]), cell('{name}', col[2], { align: AlignmentType.LEFT }), cell('{cls}{/students}', col[3])] }),
    ] }),
    new Paragraph({ children: [r('{/has_students}')] }),
  ];
};
