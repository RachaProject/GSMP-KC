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

  // กันคำฉีกตามสกิลเอกสารราชการไทย:
  //  U+200C (No-Width Optional Break) ระหว่างคำ, U+200D (No-Width Non Break) ระหว่างกลุ่มอักษรภายในคำ
  //  และช่องว่างไม่ตัดบรรทัด (U+00A0) ในจุดที่ต้องอยู่ติดกัน เช่น "พ.ศ. 2569", "8 คน"
  const seg = g.Intl && Intl.Segmenter ? new Intl.Segmenter('th', { granularity: 'word' }) : null;
  const ZWNJ = '‌', ZWJ = '‍', NBSP = ' ';
  const MARK = /[ัำิ-ฺ็-๎]/;
  // คำที่ตัวตัดคำของเบราว์เซอร์มักแยกผิด
  // | = จุดที่ตัดบรรทัดได้ภายในคำยาว (ไม่ผูกทั้งก้อน เพื่อไม่ให้บรรทัดก่อนหน้าถูกยืด)
  const TERMS = ['นิติ|วิทยาศาสตร์', 'วิทยาศาสตร์', 'คณิตศาสตร์', 'ห้องเรียน|พิเศษ', 'กุดชุม|วิทยาคม', 'กุดชุม', 'ยโสธร', 'ศรีสะเกษ',
    'นคร|ราชสีมา', 'ปากช่อง', 'สมุทรสาคร', 'ภูวิว', 'รีสอร์ท', 'รีสอร์ต', 'ปัจฉิม|นิเทศ', 'ปฐม|นิเทศ', 'เบี้ยเลี้ยง', 'เชื้อเพลิง',
    'ยานพาหนะ', 'ผู้อำนวยการ', 'รอง|ผู้อำนวยการ', 'สัมปันโณ', 'แจ่มศรี', 'ภาระเวช', 'มาสขาว', 'ผันอากาศ', 'น้ำทอง', 'กำหอม', 'พลเยี่ยม',
    'ทับแสงแสง', 'องอาจ', 'ชินป่า', 'ไตยพันธ์', 'ภาคแก้ว', 'ทานะเวช', 'พันธ์เลิศ', 'จันทร์สม', 'นางาม', 'คำทวี', 'ใยวัน', 'ดรุณตรี',
    'พรรณธิดา', 'กฤษฎากรณ์', 'ภาพตะวัน', 'ผดุงศักดิ์', 'พัฒนากร', 'ธนาพงษ์', 'สายันต์', 'สุกัญญา', 'ผ่องรวี', 'จิราวัฒน์'];
  const clusters = w => Array.from(w).reduce((o, ch) => (o.length && MARK.test(ch) ? o[o.length - 1] += ch : o.push(ch), o), []);
  const glue = w => w.split('|').map(p => clusters(p).join(ZWJ)).join(ZWNJ);
  const esc = t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const TERM_RE = TERMS.slice().sort((x, y) => y.length - x.length).map(t => [new RegExp(Array.from(t.replace(/\|/g, '')).map(esc).join('[‌‍]?'), 'g'), glue(t)]);
  function breakThai(s) {
    s = String(s ?? '').replace(/[‌‍]/g, '');
    // ช่องว่างที่ไม่ควรตัดบรรทัด
    s = s.replace(/(พ\.ศ\.|ค\.ศ\.|วันที่|เดือน|จำนวน|ที่|เลขที่|ข้อ|ละ|รวม|เป็นเงิน|อัตรา|ม\.) (?=[\d๐-๙])/g, '$1' + NBSP)
         .replace(/([\d๐-๙][\d๐-๙,./–-]*) (?=(คน|วัน|คืน|ห้อง|บาท|กม\.|คัน|น\.|ชุด|ตัว|เล่ม|ครั้ง|รายการ|ชั่วโมง)(?![฀-๿]))/g, '$1' + NBSP)
         .replace(/(นาย|นาง|นางสาว|ว่าที่ร้อยตรี)([฀-๿]+) (?=[฀-๿])/g, '$1$2' + NBSP);
    if (!seg) return s;
    // ชื่อ-สกุลเป็นก้อนเดียว ห้ามตัดกลางชื่อ; ส่วนอื่นตัดตามคำ
    const NAME = /(?:นาย|นางสาว|นาง|ว่าที่ร้อยตรี)[฀-๿]+ [฀-๿]+/g;
    const words = t => t.replace(/[฀-๿]+/g, run => Array.from(seg.segment(run), x => glue(x.segment)).join(ZWNJ));
    let out = '', last = 0;
    for (const m of s.matchAll(NAME)) {
      out += words(s.slice(last, m.index)) + m[0].split(NBSP).map(glue).join(NBSP);
      last = m.index + m[0].length;
    }
    s = out + words(s.slice(last));
    for (const [re, rep] of TERM_RE) s = s.replace(re, rep);
    // เส้นจุดยาว: ใส่จุดตัดบรรทัดทุก 6 จุด ให้ Word ตัดกลางเส้นจุดได้
    s = s.replace(/\.{12,}/g, d => d.match(/.{1,6}/g).join(ZWNJ));
    return s;
  }

  g.Thai = { MONTHS, arabic, money, bahtText, thDate, breakThai };
})(window);
