import base64
import csv
import hashlib
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / 'dist'


def integrity(content):
    return 'sha256-' + base64.b64encode(hashlib.sha256(content).digest()).decode('ascii')


words = json.loads((ROOT / 'dist/vocab.json').read_text(encoding='utf-8'))
assert len({word['id'] for word in words}) == len(words), 'Duplicate word IDs'
data = json.dumps(words, ensure_ascii=False).replace('</', '<\\/')
words_by_id = {word['id']: word for word in words}
study = {}
with (ROOT / 'source/study-content.tsv').open(encoding='utf-8', newline='') as source:
    for row in csv.DictReader(source, delimiter='\t'):
        word_id = row.pop('id')
        assert word_id in words_by_id and word_id not in study, f'Invalid or repeated study ID {word_id}'
        assert all(row[field].strip() for field in ('scene', 'collocation', 'ja', 'zh')), word_id
        printed_page = row.pop('printedPage')
        if printed_page:
            assert int(printed_page) == words_by_id[word_id]['page'] - 8, word_id
            row['printedPage'] = int(printed_page)
        study[word_id] = row

legacy = (ROOT / 'source/index.template.html').read_text(encoding='utf-8')
app = (ROOT / 'source/app.template.html').read_text(encoding='utf-8')
for part in ('icons', 'list', 'dialogs', 'logic'):
    start, end = f'<!-- shared-{part} -->', f'<!-- /shared-{part} -->'
    _, section_start, section = legacy.partition(start)
    content, section_end, _ = section.partition(end)
    assert section_start and section_end, f'Missing shared dictation {part}'
    app = app.replace(f'__DICTATION_{part.upper()}__', content.rstrip())
app = app.replace('__VOCABULARY__', data).replace('__STUDY_CONTENT__', json.dumps(study, ensure_ascii=False).replace('</', '<\\/'))

manifest = (ROOT / 'source/manifest.webmanifest').read_bytes()
pwa_script = (ROOT / 'source/pwa.js').read_text(encoding='utf-8')
sw_template = (ROOT / 'source/sw.template.js').read_text(encoding='utf-8')
icons = {f'assets/{path.name}': path.read_bytes() for path in sorted((ROOT / 'source/icons').glob('*.png'))}
assert set(icons) == {f'assets/{name}.png' for name in ('icon-192', 'icon-512', 'icon-maskable-512', 'apple-touch-icon')}
art = {name: (DIST / name).read_bytes() for name in ('assets/learning-desk.webp', 'assets/review-flashcards.webp')}
art_urls = {name: f'{name}?v={hashlib.sha256(content).hexdigest()[:16]}' for name, content in art.items()}
pwa_head = '''<link rel="manifest" href="manifest.webmanifest">
<link rel="apple-touch-icon" href="assets/apple-touch-icon.png">
<link rel="icon" href="assets/icon-192.png" type="image/png">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
<meta name="apple-mobile-web-app-title" content="BJT 商务日语">'''

for output, asset_prefix in (('index.html', 'dist/'), ('dist/index.html', '')):
    rendered = app.replace('__SOURCE_PDF__', asset_prefix + 'source.pdf')
    for token, name in zip(('__STUDY_ART__', '__REVIEW_ART__'), art):
        rendered = rendered.replace(token, asset_prefix + name if asset_prefix else art_urls[name])
    if asset_prefix:
        (ROOT / output).write_bytes(rendered.replace('__PWA_HEAD__', '').replace('__PWA_SCRIPT__', '').encode('utf-8'))
    else:
        web = rendered.replace('__PWA_HEAD__', pwa_head).replace(
            '__PWA_SCRIPT__', f'<script id="pwa-script" data-release="__RELEASE__">\n{pwa_script}</script>'
        )

# Keep the previous entry points available for existing links and file-based browser data.
legacy = re.sub(r'<!-- /?shared-\w+ -->', '', legacy).replace('__VOCABULARY__', data)
pdf_bytes = (DIST / 'source.pdf').read_bytes()
pdf_hash = hashlib.sha256(pdf_bytes).hexdigest()
pdf = base64.b64encode(pdf_bytes).decode('ascii')
embedded = f'<script id="embedded-source" type="application/octet-stream">{pdf}</script>'
standalone = legacy.replace('<script>\n', f'{embedded}\n<script>\n', 1)
embedded_pdf_code = (
    "const EMBEDDED_PDF=URL.createObjectURL(new Blob([Uint8Array.from(atob("
    "document.getElementById('embedded-source').textContent),c=>c.charCodeAt(0))],{type:'application/pdf'}));\n"
)
standalone = standalone.replace("'use strict';\n", "'use strict';\n" + embedded_pdf_code, 1)
standalone_path = ROOT / 'standalone/BJT单词听写笔记本.html'
standalone_path.parent.mkdir(exist_ok=True)
standalone_path.write_bytes(standalone.encode('utf-8'))

core = {
    'index.html': web.encode('utf-8'),
    'dictation.html': legacy.encode('utf-8'),
    'manifest.webmanifest': manifest,
    **icons,
    **{art_urls[name]: content for name, content in art.items()},
}
# Include the worker and optional PDF in the release identity, while only precaching the shell.
release = hashlib.sha256(json.dumps({
    **{path: integrity(content) for path, content in core.items()},
    'sw.js': integrity(sw_template.encode('utf-8')),
    'source.pdf': integrity(pdf_bytes),
}, sort_keys=True).encode('utf-8')).hexdigest()[:24]
core['index.html'] = web.replace('__RELEASE__', release).encode('utf-8')
for path in ('index.html', 'dictation.html', 'manifest.webmanifest', *icons):
    (DIST / path).write_bytes(core[path])
worker = sw_template.replace('__RELEASE__', release).replace('__PDF_HASH__', pdf_hash)
worker = worker.replace('__PDF_INTEGRITY__', integrity(pdf_bytes)).replace(
    '__PRECACHE__', json.dumps({path: integrity(content) for path, content in core.items()}, indent=2)
)
(DIST / 'sw.js').write_bytes(worker.encode('utf-8'))

print(f'Built PWA {release} and both previous dictation entry points with {len(words)} vocabulary entries.')
