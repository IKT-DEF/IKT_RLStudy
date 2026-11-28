# 用 /tmp 里写好的新块替换课程源文件里的同名块。
# lesson / gloss / quiz / task / board 块整块替换；code 块只替换 task: 和 after: 两段，src 保持不变。
import re, sys
src_file, new_file = sys.argv[1], sys.argv[2]
s = open(src_file).read()
new = open(new_file).read()
blocks = re.split(r'^(?==== )', new, flags=re.M)
for b in blocks:
    if not b.strip():
        continue
    head = b.split('\n', 1)[0]
    m = re.search(r'^' + re.escape(head) + r'\n.*?(?=^=== |\Z)', s, re.S | re.M)
    assert m, 'not found: ' + head
    old = m.group(0)
    if head.startswith('=== code'):
        ta = re.search(r'^task:\n.*?(?=^src:\n)', old, re.S | re.M)
        nb = re.search(r'^task:\n.*', b, re.S | re.M).group(0).rstrip('\n') + '\n'
        rep = old[:ta.start()] + nb + old[ta.end():]
    else:
        rep = b.rstrip('\n') + '\n\n'
    s = s[:m.start()] + rep + s[m.end():]
open(src_file, 'w').write(s)
print('ok', len(blocks))
