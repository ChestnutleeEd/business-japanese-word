from pathlib import Path
import json, base64
ROOT=Path(__file__).resolve().parents[1]
words=json.loads((ROOT/'dist/vocab.json').read_text(encoding='utf-8'))
assert len({w['id'] for w in words})==len(words), 'Duplicate word IDs'
data=json.dumps(words,ensure_ascii=False).replace('</','<\\/')
s=(ROOT/'source/index.template.html').read_text(encoding='utf-8').replace('__VOCABULARY__',data)
(ROOT/'dist/dictation.html').write_text(s,encoding='utf-8')
pdf=base64.b64encode((ROOT/'dist/source.pdf').read_bytes()).decode('ascii')
standalone=s.replace('<script>\n',f'<script id="embedded-source" type="application/octet-stream">{pdf}</script>\n<script>\n',1)
code="const SOURCE_PDF=URL.createObjectURL(new Blob([Uint8Array.from(atob(document.getElementById('embedded-source').textContent),c=>c.charCodeAt(0))],{type:'application/pdf'}));\n"
standalone=standalone.replace("'use strict';\n","'use strict';\n"+code,1).replace('`source.pdf#page=${w.page-223}`','`${SOURCE_PDF}#page=${w.page-223}`').replace('href="source.pdf#page=${w.page-223}"','href="${SOURCE_PDF}#page=${w.page-223}"')
standalone_path = ROOT/'standalone/BJT单词听写笔记本.html'
standalone_path.parent.mkdir(exist_ok=True)
if not standalone_path.exists() or standalone_path.read_text(encoding='utf-8') != standalone:
    standalone_path.write_text(standalone, encoding='utf-8')

recognition = (ROOT/'source/recognition.template.html').read_text(encoding='utf-8')
recognition = recognition.replace('__VOCABULARY__', data)
for output, dictation_url in (
    ('index.html', 'standalone/BJT单词听写笔记本.html'),
    ('dist/index.html', 'dictation.html'),
):
    (ROOT/output).write_text(recognition.replace('__DICTATION_URL__', dictation_url), encoding='utf-8')

print(f'Built recognition and dictation HTML with {len(words)} vocabulary entries.')
