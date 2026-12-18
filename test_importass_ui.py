from pathlib import Path
import json
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).parent
pages=json.loads(Path('/mnt/data/agrodias_browser/testdata/importass_pages.json').read_text())
# Make a PDF.js-like extraction stream: one text item per baseline; the app groups by y.
encoded=json.dumps(pages,ensure_ascii=False)
script=f'''window.__IMPORTASS_PAGES={encoded};window.pdfjsLib={{GlobalWorkerOptions:{{}},getDocument:()=>({{promise:Promise.resolve({{numPages:window.__IMPORTASS_PAGES.length,getPage:async(n)=>({{getTextContent:async()=>({{items:window.__IMPORTASS_PAGES[n-1].map((str,i)=>({{str,transform:[1,0,0,1,40,800-i*12]}}))}})}}),destroy:async()=>{{}}}})}})}};'''
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True,executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage'])
    page=browser.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
    errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.add_init_script(script)
    page.goto('http://127.0.0.1:8765/index.html',wait_until='domcontentloaded')
    page.locator('#pdfFile').set_input_files({'name':'importass.pdf','mimeType':'application/pdf','buffer':b'%PDF fixture'})
    
    try: page.wait_for_function("document.querySelector('#pdfCandidates').innerText.includes('Resumen extraído de Importass')",timeout=10000)
    except Exception:
        print('DEBUG status=',page.locator('#pdfStatus').inner_text())
        print('DEBUG candidates=',page.locator('#pdfCandidates').inner_text()[:3000])
        print('DEBUG errors=',errors)
        raise
    body=page.locator('#pdfCandidates').inner_text()
    assert 'IMAN TEMPORING E.T.T. S.L.' in body
    assert 'GOROFRES S.A.T.' in body
    assert 'TEMPRA BERRIES SL' in body
    assert 'SATA AGROMEDINA,S.L.' in body
    assert '231' in body and '14' in body
    assert page.locator('[data-use-importass]').count()==14
    # A row action pre-fills the official value and source, but never saves a record.
    page.locator('[data-use-importass="0"]').click()
    assert page.locator('#company').input_value()=='IMAN TEMPORING E.T.T. S.L.'
    assert page.locator('#month').input_value()=='2025-01'
    assert page.locator('#official').input_value()=='1'
    assert page.locator('#worked').input_value()==''
    assert not errors,errors
    page.screenshot(path='/mnt/data/agrodias_browser/v213_importass_preview.png',full_page=True)
    dims=page.evaluate('({client:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth})')
    assert dims['client']==dims['scroll'],dims
    print('PASS: auto-classification and Importass preview rendered on upload')
    print('PASS: 14 monthly rows; 231 days; all four companies identified')
    print('PASS: row review pre-fills form but does not save or invent worker days')
    print('PASS: mobile viewport no horizontal overflow; JS errors:',errors)
    browser.close()
