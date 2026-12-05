# Apply thai-official-docs steps A-C + spell-check hiding to a .docx (static text only; {placeholders} untouched)
import re, sys, zipfile, shutil
from pythainlp.tokenize import word_tokenize
from pythainlp.corpus.common import thai_words
from pythainlp.util import dict_trie
TERMS = ['กุดชุม','วิทยาคม','ห้องเรียน','พิเศษ','ผู้อำนวยการ','รองผู้อำนวยการ','งบประมาณ','ปีการศึกษา','ภาคเรียน','นโยบาย','ประมาณการ','ชุดเบิก','เจ้าหน้าที่พัสดุ']
TRIE = dict_trie(set(thai_words()) | set(TERMS))
MARKS = set(chr(c) for c in [0x0E31, 0x0E33] + list(range(0x0E34, 0x0E3B)) + list(range(0x0E47, 0x0E4F)))
ZWJ, ZWNJ = '‍', '‌'
def clusters(w):
    out = []
    for ch in w:
        if out and ch in MARKS: out[-1] += ch
        else: out.append(ch)
    return out
def wrap(chunk):
    toks = word_tokenize(chunk, custom_dict=TRIE, engine='newmm', keep_whitespace=True)
    return ZWNJ.join(ZWJ.join(clusters(t)) for t in toks)
def fix_text(t):
    t = t.replace(ZWJ, '').replace(ZWNJ, '')
    # ช่องว่างไม่ตัดบรรทัดหน้าตัวเลข/ช่องกรอก เช่น "พ.ศ. {year}", "วันที่ {day}"
    t = re.sub(r'(พ\.ศ\.|วันที่|เดือน|จำนวน|ที่|ละ|เป็นเงิน) (?=[\d{])', '\\1\u00a0', t)
    t = re.sub(r'[฀-๿]+', lambda m: wrap(m.group(0)), t)
    # เส้นจุดยาว: จุดตัดบรรทัดทุก 6 จุด
    return re.sub(r'\.{12,}', lambda m: ZWNJ.join(re.findall(r'.{1,6}', m.group(0))), t)
def fix_xml(x):
    # mark runs containing Thai with <w:cs/>
    def run(m):
        rx = m.group(0)
        if not re.search(r'[฀-๿]', rx) or '<w:cs/>' in rx: return rx
        if '<w:rPr>' in rx:
            return re.sub(r'(<w:rPr>.*?)(<w:lang|</w:rPr>)', lambda k: k.group(1) + '<w:cs/>' + k.group(2), rx, count=1, flags=re.S)
        return re.sub(r'(<w:r(?: [^>]*)?>)', r'\1<w:rPr><w:cs/></w:rPr>', rx, count=1)
    x = re.sub(r'<w:r(?: [^>]*)?>.*?</w:r>', run, x, flags=re.S)
    return re.sub(r'(<w:t(?: [^>]*)?>)(.*?)(</w:t>)', lambda m: m.group(1) + fix_text(m.group(2)) + m.group(3), x, flags=re.S)
src, dst = sys.argv[1], sys.argv[2]
zi = zipfile.ZipFile(src); zo = zipfile.ZipFile(dst + '.tmp', 'w', zipfile.ZIP_DEFLATED)
for n in [x for x in zi.namelist() if not x.endswith('/')]:
    d = zi.read(n)
    if re.match(r'word/(document|header\d*|footer\d*)\.xml$', n): d = fix_xml(d.decode()).encode()
    if n == 'word/settings.xml':
        s = d.decode()
        if 'hideSpellingErrors' not in s:
            # ลำดับตาม schema: หลัง displayBackgroundShape/zoom ก่อน evenAndOddHeaders/defaultTabStop/compat
            if '<w:displayBackgroundShape/>' in s:
                s = s.replace('<w:displayBackgroundShape/>', '<w:displayBackgroundShape/><w:hideSpellingErrors/><w:hideGrammaticalErrors/>', 1)
            elif re.search(r'<w:zoom[^>]*/>', s):
                s = re.sub(r'(<w:zoom[^>]*/>)', r'\1<w:hideSpellingErrors/><w:hideGrammaticalErrors/>', s, count=1)
            else:
                s = re.sub(r'(<w:settings[^>]*>)', r'\1<w:hideSpellingErrors/><w:hideGrammaticalErrors/>', s, count=1)
        d = s.encode()
    zo.writestr(n, d)
zo.close(); shutil.move(dst + '.tmp', dst)
