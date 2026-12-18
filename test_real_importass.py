"""Run the official TGSS Importass parser against a user-supplied real PDF.
Usage: python test_real_importass.py /path/to/Justificante-jornadas-reales.pdf
The PDF is read locally and is not copied into the release archive.
"""
import json, subprocess, sys, tempfile
from pathlib import Path
import fitz

if len(sys.argv) != 2:
    raise SystemExit('Usage: python test_real_importass.py /path/to/Importass.pdf')
pdf = Path(sys.argv[1])
if not pdf.is_file():
    raise SystemExit(f'PDF not found: {pdf}')
doc = fitz.open(pdf)
pages = [[line.strip() for line in page.get_text().splitlines() if line.strip()] for page in doc]
with tempfile.TemporaryDirectory() as td:
    payload = Path(td) / 'pages.json'
    payload.write_text(json.dumps(pages, ensure_ascii=False), encoding='utf-8')
    script = Path(__file__).with_name('test_real_importass.js')
    result = subprocess.run(['node', str(script), str(payload), str(Path(__file__).with_name('index.html'))], text=True, capture_output=True)
    print(result.stdout)
    if result.returncode:
        print(result.stderr, file=sys.stderr)
        raise SystemExit(result.returncode)
