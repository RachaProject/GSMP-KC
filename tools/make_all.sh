#!/bin/sh
# สร้างแม่แบบทั้งหมดใหม่: node build_*.js -> thai_fix.py -> ../templates/
set -e
cd "$(dirname "$0")"
export NODE_PATH=${NODE_PATH:-/tmp/tpl/node_modules:$(npm root -g)}
T=$(mktemp -d)
node build_approval.js $T/a.docx && python3 thai_fix.py $T/a.docx ../templates/approval.docx
node build_travel.js $T/t.docx && python3 thai_fix.py $T/t.docx ../templates/travel_request.docx
node build_finance.js $T/f.docx && python3 thai_fix.py $T/f.docx ../templates/travel_budget.docx
node build_tp03.js $T/p.docx && python3 thai_fix.py $T/p.docx ../templates/tp03.docx
node build_loan.js $T/l.docx && python3 thai_fix.py $T/l.docx ../templates/loan.docx
node build_report.js $T/r.docx && python3 thai_fix.py $T/r.docx ../templates/report.docx
node build_report_st.js $T/s.docx && python3 thai_fix.py $T/s.docx ../templates/report_st.docx
node build_student.js $T && for n in order parent register; do python3 thai_fix.py $T/${n}_raw.docx ../templates/$n.docx; done
echo "built templates"
node build_more.js $T && for n in food tp01 repay; do python3 thai_fix.py $T/${n}_raw.docx ../templates/$n.docx; done
echo "built extra templates"
