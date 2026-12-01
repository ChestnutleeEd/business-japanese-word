from pathlib import Path
import json, base64
ROOT=Path(__file__).resolve().parents[1]
words=json.loads((ROOT/'dist/vocab.json').read_text(encoding='utf-8'))
assert len({w['id'] for w in words})==len(words), 'Duplicate word IDs'
data=json.dumps(words,ensure_ascii=False).replace('</','<\\/')
s=(ROOT/'source/index.template.html').read_text(encoding='utf-8').replace('__VOCABULARY__',data)
(ROOT/'dist/index.html').write_text(s,encoding='utf-8')
pdf=base64.b64encode((ROOT/'dist/source.pdf').read_bytes()).decode('ascii')
standalone=s.replace('<script>\n',f'<script id="embedded-source" type="application/octet-stream">{pdf}</script>\n<script>\n',1)
code="const SOURCE_PDF=URL.createObjectURL(new Blob([Uint8Array.from(atob(document.getElementById('embedded-source').textContent),c=>c.charCodeAt(0))],{type:'application/pdf'}));\n"
standalone=standalone.replace("'use strict';\n","'use strict';\n"+code,1).replace('`source.pdf#page=${w.page-223}`','`${SOURCE_PDF}#page=${w.page-223}`').replace('href="source.pdf#page=${w.page-223}"','href="${SOURCE_PDF}#page=${w.page-223}"')
(ROOT/'standalone').mkdir(exist_ok=True)
(ROOT/'standalone/BJT单词听写笔记本.html').write_text(standalone,encoding='utf-8')
print(f'Built {len(words)} vocabulary entries; dist/index.html and standalone HTML updated.')
