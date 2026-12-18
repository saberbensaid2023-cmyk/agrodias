"""Browser integration test using text extracted from the user's real Importass PDF.
PDF.js is simulated at the browser boundary; parser input comes from the real PDF bytes.
This does not certify the local PDF.js or OCR binaries.
Usage: python test_importass_real_ui.py /path/to/Importass.pdf
"""
import json, sys
from pathlib import Path
import fitz
from playwright.sync_api import sync_playwright

if len(sys.argv) != 2:
    raise SystemExit('Usage: python test_importass_real_ui.py /path/to/Importass.pdf')
source = Path(sys.argv[1])
doc = fitz.open(source)
pages = [[line.strip() for line in page.get_text().splitlines() if line.strip()] for page in doc]
html = (Path(__file__).parent / 'index.html').read_text(encoding='utf-8')
encoded = json.dumps(pages, ensure_ascii=False)
mock = f'''window.pdfjsLib={{GlobalWorkerOptions:{{}},getDocument:()=>({{promise:Promise.resolve({{numPages:window.__AGRO_PAGES.length,getPage:async(n)=>({{getTextContent:async()=>({{items:window.__AGRO_PAGES[n-1].map((str,i)=>({{str,transform:[1,0,0,1,40,800-i*12]}}))}})}}),destroy:async()=>{{}}}})}})}};window.__AGRO_PAGES={encoded};'''

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True, executable_path='/usr/bin/chromium', args=['--no-sandbox','--disable-dev-shm-usage'])
    page = browser.new_page(viewport={'width':390,'height':844}, is_mobile=True, has_touch=True)
    errors=[]
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.set_content(html, wait_until='domcontentloaded')
    page.evaluate(mock)
    page.locator('#pdfFile').set_input_files({'name':'real-importass-test.pdf','mimeType':'application/pdf','buffer':source.read_bytes()})
    page.wait_for_function("document.querySelector('#pdfCandidates')?.innerText.includes('Resumen extraído de Importass')", timeout=15000)
    body=page.locator('#pdfCandidates').inner_text()
    for company in ['IMAN TEMPORING E.T.T. S.L.','GOROFRES S.A.T.','TEMPRA BERRIES SL','SATA AGROMEDINA,S.L.']:
        assert company in body, company
    assert '231' in body and '14' in body
    assert page.locator('[data-use-importass]').count()==14
    page.locator('[data-use-importass="0"]').click()
    assert page.locator('#company').input_value()=='IMAN TEMPORING E.T.T. S.L.'
    assert page.locator('#month').input_value()=='2025-01'
    assert page.locator('#official').input_value()=='1'
    assert page.locator('#worked').input_value()==''
    assert not errors, errors
    dims=page.evaluate('({client:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth})')
    assert dims['client']==dims['scroll'],dims
    print('PASS: real Importass PDF text drives browser UI through mocked PDF.js boundary')
    print('PASS: 14 monthly rows / 231 days / 4 companies')
    print('PASS: selecting a row pre-fills company, month, official count and leaves worker count blank')
    print('PASS: no JavaScript errors or horizontal overflow; dimensions:',dims)
    browser.close()
