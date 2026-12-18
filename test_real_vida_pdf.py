from pathlib import Path
import json, fitz
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).parent
import sys
if len(sys.argv)!=2:
    raise SystemExit('Usage: python test_real_vida_pdf.py /path/to/Vida-Laboral.pdf')
PDF=Path(sys.argv[1])
doc=fitz.open(PDF)
pages=[]
for page in doc:
    spans=[]
    data=page.get_text('dict')
    for block in data['blocks']:
        for line in block.get('lines',[]):
            parts=[z.get('text','').strip() for z in line.get('spans',[]) if z.get('text','').strip()]
            if parts:
                x0,y0,x1,y1=line['bbox']
                spans.append({'str':' '.join(parts),'transform':[1,0,0,1,x0,page.rect.height-y1]})
    pages.append(spans)
doc.close()

with sync_playwright() as p:
    browser=p.chromium.launch(headless=True,executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage'])
    page=browser.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    html=(ROOT/'index.html').read_text(encoding='utf-8')
    page.set_content(html,wait_until='domcontentloaded')
    page.evaluate("""(pages)=>{window.__realPdfPages=pages;window.pdfjsLib={GlobalWorkerOptions:{},getDocument:({data})=>({promise:Promise.resolve({numPages:window.__realPdfPages.length,getPage:async(n)=>({getTextContent:async()=>({items:window.__realPdfPages[n-1]})}),destroy:async()=>{}})})};}""", pages)
    page.locator('#pdfFile').set_input_files({'name':PDF.name,'mimeType':'application/pdf','buffer':PDF.read_bytes()})
    page.wait_for_function("document.querySelector('#pdfText').value.includes('INFORME DE VIDA LABORAL')",timeout=15000)
    txt=page.locator('#pdfText').input_value()
    if '279' not in txt:
        print('DEBUG PDF STATUS:',page.locator('#pdfStatus').inner_text())
        print('DEBUG TEXT:',txt[:5000])
        print('DEBUG ERRORS:',errors)
        raise AssertionError('279-day duration not extracted')
    assert 'AGROMEDINA' in txt and 'TEMPRA BERRIES' in txt and 'GOROFRES' in txt, 'company rows missing'
    
    intake=page.locator('#documentIntake').inner_text()
    entries=page.locator('#documentIntake .audit-entry').count()
    assert 'Tipo probable: Vida laboral' in intake, intake[:500]
    assert entries >= 6, f'Expected at least 6 extracted period/evidence entries, got {entries}'
    import re
    day_values=[int(x) for x in re.findall(r'Días de Vida Laboral: (\d+)', intake)]
    assert len(day_values)==6, f'Expected six parsed Vida Laboral periods, got {day_values}'
    assert sum(day_values)==279, f'Expected six period values to sum to 279, got {day_values} / {sum(day_values)}'
    assert page.locator('#analyzeImportass').is_enabled()
    page.locator('#analyzeImportass').click()
    page.wait_for_timeout(250)
    panel=page.locator('#pdfCandidates').inner_text()
    assert 'Vida laboral' in panel, panel[:1000]
    assert 'jornadas reales' in panel.lower(), panel[:1000]
    assert 'No conviene interpretar' in panel, 'Importass analysis gate did not block incorrect interpretation'
    dims=page.evaluate('({client:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth})')
    assert dims['client']==dims['scroll'],dims
    assert not errors,errors
    print('PASS: actual uploaded 4-page Vida Laboral PDF selected in Chromium')
    print('PASS: all 4 pages extracted from real PDF text layer (PyMuPDF adapter feeding app pipeline)')
    print('PASS: 279-day duration and company entries detected in extracted text')
    print('PASS: Vida Laboral classifier + period extraction rendered', entries, 'evidence rows')
    print('PASS: six extracted period day values sum to 279:', day_values)
    print('PASS: AgroDías classifies document as Vida laboral and blocks Importass monthly analysis')
    print('PASS: mobile viewport no horizontal overflow; JS errors:',errors)
    print('TEXT LENGTH:',len(txt),'PAGES:',len(pages))
    print('PERIOD EXTRACTION:',intake[:1800].replace('\n',' | '))
    print('ANALYSIS PANEL:',panel[:900].replace('\n',' | '))
    browser.close()
