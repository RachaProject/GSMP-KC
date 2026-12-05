// รวมไฟล์ .docx หลายไฟล์เป็นไฟล์เดียว (แต่ละไฟล์ขึ้นหน้าใหม่ คงการตั้งหน้า/หัวกระดาษของตัวเอง)
// ใช้ PizZip ในเบราว์เซอร์ · รองรับรูปภาพ (ครุฑ) และหัวกระดาษ (เลขหน้า) ที่แม่แบบของระบบใช้
(function (g) {
  const REL_KEEP = /\/(image|header|footer)$/;
  const CT = {
    header: 'application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml',
    footer: 'application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml',
  };
  const splitBody = xml => {
    const a = xml.indexOf('<w:body>') + 8, b = xml.lastIndexOf('</w:body>');
    const inner = xml.slice(a, b);
    const k = inner.lastIndexOf('<w:sectPr');
    return { head: xml.slice(0, a), tail: xml.slice(b), body: inner.slice(0, k), sect: inner.slice(k) };
  };
  // ส่วนที่ไม่มีหัวกระดาษของตัวเอง ให้ใช้หัวกระดาษว่าง (ไม่รับเลขหน้าต่อจากเอกสารฉบับก่อน)
  const EMPTY_HDR = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:hdr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><w:p/></w:hdr>';
  const HREF = '<w:headerReference w:type="default" r:id="rIdMHEmpty"/>';
  const blankHdr = x => x
    .replace(/<w:sectPr\b([^>]*?)\/>/g, (m, a) => `<w:sectPr${a}>${HREF}</w:sectPr>`)
    .replace(/<w:sectPr\b([^>]*)>([\s\S]*?)<\/w:sectPr>/g, (m, a, inner) => /<w:headerReference/.test(inner) ? m : `<w:sectPr${a}>${HREF}${inner}</w:sectPr>`);
  async function mergeDocx(blobs) {
    const zips = await Promise.all(blobs.map(async b => new PizZip(await b.arrayBuffer())));
    const base = zips[0];
    const first = splitBody(base.file('word/document.xml').asText());
    let body = first.body, sect = first.sect;
    let rels = base.file('word/_rels/document.xml.rels').asText();
    let types = base.file('[Content_Types].xml').asText();
    if (!/Extension="png"/.test(types)) types = types.replace('<Types ', '<Types ').replace(/(<Types[^>]*>)/, '$1<Default Extension="png" ContentType="image/png"/>');
    for (let i = 1; i < zips.length; i++) {
      const z = zips[i], tag = 'm' + i + '_';
      const part = splitBody(z.file('word/document.xml').asText());
      const map = {};
      const zr = z.file('word/_rels/document.xml.rels').asText();
      zr.replace(/<Relationship ([^>]*)\/>/g, (m, attrs) => {
        const id = (attrs.match(/Id="([^"]+)"/) || [])[1], type = (attrs.match(/Type="([^"]+)"/) || [])[1], target = (attrs.match(/Target="([^"]+)"/) || [])[1];
        if (!REL_KEEP.test(type)) return m;
        const nid = 'rId' + tag + id, ntarget = target.replace(/([^/]+)$/, tag + '$1');
        map[id] = nid;
        const src = 'word/' + target, dst = 'word/' + ntarget;
        const f = z.file(src); if (f) base.file(dst, f.asUint8Array());
        const kind = (type.match(/\/(header|footer)$/) || [])[1];
        if (kind) {
          types = types.replace('</Types>', `<Override PartName="/${dst}" ContentType="${CT[kind]}"/></Types>`);
          const hr = z.file(src.replace(/([^/]+)$/, '_rels/$1.rels')); if (hr) base.file(dst.replace(/([^/]+)$/, '_rels/$1.rels'), hr.asText());
        }
        rels = rels.replace('</Relationships>', `<Relationship Id="${nid}" Type="${type}" Target="${ntarget}"/></Relationships>`);
        return m;
      });
      const remap = s => s.replace(/(r:(?:embed|id))="([^"]+)"/g, (m, a, id) => map[id] ? `${a}="${map[id]}"` : m);
      // ปิดส่วนก่อนหน้า: ย้าย sectPr เดิมไปไว้ในย่อหน้าตัดส่วน (ขึ้นหน้าใหม่)
      body += `<w:p><w:pPr>${sect}</w:pPr></w:p>` + remap(part.body);
      sect = remap(part.sect);
    }
    base.file('word/mh_empty.xml', EMPTY_HDR);
    types = types.replace('</Types>', `<Override PartName="/word/mh_empty.xml" ContentType="${CT.header}"/></Types>`);
    rels = rels.replace('</Relationships>', '<Relationship Id="rIdMHEmpty" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/header" Target="mh_empty.xml"/></Relationships>');
    body = blankHdr(body); sect = blankHdr(sect);
    let n = 0;
    body = body.replace(/<wp:docPr id="\d+"/g, () => `<wp:docPr id="${++n}"`);
    base.file('word/document.xml', first.head + body + sect + first.tail);
    base.file('word/_rels/document.xml.rels', rels);
    base.file('[Content_Types].xml', types);
    return base.generate({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
  }
  g.mergeDocx = mergeDocx;
})(window);
