// ตัวช่วยภาษาไทยสำหรับเอกสารราชการ (เลขอารบิกทั้งหมด)
(function (g) {
  const MONTHS = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
    'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];

  // แปลงเลขไทยเป็นอารบิก
  function arabic(s) {
    return String(s ?? '').replace(/[๐-๙]/g, d => '๐๑๒๓๔๕๖๗๘๙'.indexOf(d));
  }

  // 28800 -> "28,800" ; 1234.5 -> "1,234.50"
  function money(n) {
    const x = Number(n) || 0;
    return x.toLocaleString('en-US', { minimumFractionDigits: x % 1 ? 2 : 0, maximumFractionDigits: 2 });
  }

  // จำนวนเงินเป็นตัวอักษร เช่น 28800 -> "สองหมื่นแปดพันแปดร้อยบาทถ้วน"
  function bahtText(n) {
    const num = ['ศูนย์', 'หนึ่ง', 'สอง', 'สาม', 'สี่', 'ห้า', 'หก', 'เจ็ด', 'แปด', 'เก้า'];
    const pos = ['', 'สิบ', 'ร้อย', 'พัน', 'หมื่น', 'แสน'];
    function read(str, hi) {
      let out = '';
      const len = str.length;
      for (let i = 0; i < len; i++) {
        const d = +str[i], p = len - i - 1;
        if (d === 0) continue;
        if (p === 1 && d === 1) out += 'สิบ';
        else if (p === 1 && d === 2) out += 'ยี่สิบ';
        else if (p === 0 && d === 1 && (len > 1 || hi)) out += 'เอ็ด';
        else out += num[d] + pos[p];
      }
      return out;
    }
    function readBig(str) {
      if (str.length > 6) return readBig(str.slice(0, -6)) + 'ล้าน' + read(str.slice(-6).replace(/^0+/, '') || '', true);
      return read(str.replace(/^0+/, ''));
    }
    const x = Math.round((Number(n) || 0) * 100);
    const baht = Math.floor(x / 100), satang = x % 100;
    let s = (baht ? readBig(String(baht)) : (satang ? '' : 'ศูนย์')) + (baht || !satang ? 'บาท' : '');
    s += satang ? read(String(satang)) + 'สตางค์' : 'ถ้วน';
    return s;
  }

  // Date -> {day, month, year} แบบพุทธศักราช
  function thDate(d) {
    const x = d instanceof Date ? d : new Date(d);
    return { day: String(x.getDate()), month: MONTHS[x.getMonth()], year: String(x.getFullYear() + 543) };
  }

  // แทรกตัวแบ่งคำที่มองไม่เห็น (U+200C) ระหว่างคำไทย ให้ Word ตัดบรรทัดถูกคำ
  const seg = g.Intl && Intl.Segmenter ? new Intl.Segmenter('th', { granularity: 'word' }) : null;
  function breakThai(s) {
    s = String(s ?? '').replace(/[‌‍]/g, '');
    if (!seg) return s;
    return s.replace(/[฀-๿]+/g, run => {
      const parts = Array.from(seg.segment(run), x => x.segment);
      return parts.join('‌');
    });
  }

  g.Thai = { MONTHS, arabic, money, bahtText, thDate, breakThai };
})(window);
