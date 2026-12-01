import base64
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
words = json.loads((ROOT / 'dist/vocab.json').read_text(encoding='utf-8'))
assert len({word['id'] for word in words}) == len(words), 'Duplicate word IDs'
data = json.dumps(words, ensure_ascii=False).replace('</', '<\\/')

legacy = (ROOT / 'source/index.template.html').read_text(encoding='utf-8')
app = (ROOT / 'source/app.template.html').read_text(encoding='utf-8')
for part in ('icons', 'list', 'dialogs', 'logic'):
    start, end = f'<!-- shared-{part} -->', f'<!-- /shared-{part} -->'
    _, section_start, section = legacy.partition(start)
    content, section_end, _ = section.partition(end)
    assert section_start and section_end, f'Missing shared dictation {part}'
    app = app.replace(f'__DICTATION_{part.upper()}__', content.rstrip())
app = app.replace('__VOCABULARY__', data)

for output, source_pdf in (('index.html', 'dist/source.pdf'), ('dist/index.html', 'source.pdf')):
    (ROOT / output).write_text(app.replace('__SOURCE_PDF__', source_pdf), encoding='utf-8')

# Keep the previous entry points available for existing links and file-based browser data.
legacy = re.sub(r'<!-- /?shared-\w+ -->', '', legacy).replace('__VOCABULARY__', data)
(ROOT / 'dist/dictation.html').write_text(legacy, encoding='utf-8')
pdf = base64.b64encode((ROOT / 'dist/source.pdf').read_bytes()).decode('ascii')
embedded = f'<script id="embedded-source" type="application/octet-stream">{pdf}</script>'
standalone = legacy.replace('<script>\n', f'{embedded}\n<script>\n', 1)
embedded_pdf_code = (
    "const EMBEDDED_PDF=URL.createObjectURL(new Blob([Uint8Array.from(atob("
    "document.getElementById('embedded-source').textContent),c=>c.charCodeAt(0))],{type:'application/pdf'}));\n"
)
standalone = standalone.replace("'use strict';\n", "'use strict';\n" + embedded_pdf_code, 1)
standalone_path = ROOT / 'standalone/BJT单词听写笔记本.html'
standalone_path.parent.mkdir(exist_ok=True)
standalone_path.write_text(standalone, encoding='utf-8')

print(f'Built the combined app and both previous dictation entry points with {len(words)} vocabulary entries.')
