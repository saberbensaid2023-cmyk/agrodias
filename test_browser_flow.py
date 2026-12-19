from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).parent
HTML = (ROOT / 'index.html').read_text(encoding='utf-8')
ARTIFACTS = ROOT / 'artifacts'
ARTIFACTS.mkdir(exist_ok=True)

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True, args=['--no-sandbox','--disable-dev-shm-usage'])
    page = browser.new_page(viewport={'width':390,'height':844}, device_scale_factor=1, is_mobile=True, has_touch=True)
    errors=[]
    page.on('pageerror', lambda e: errors.append(str(e.stack or e)))
    page.set_content(HTML, wait_until='domcontentloaded')
    page.wait_for_function("document.documentElement.lang === 'es'", timeout=10000)
    page.locator('[data-lang="ar"]').click()
    try:
        page.wait_for_function("document.documentElement.dir === 'rtl'", timeout=3000)
    except Exception:
        print('DEBUG language:', page.locator('#language').input_value())
        print('DEBUG html lang/dir:', page.locator('html').evaluate("(e)=>({lang:e.lang,dir:e.dir})"))
        print('DEBUG JS errors:', errors)
        raise
    assert page.locator('[data-lang="ar"]').get_attribute('aria-pressed') == 'true'
    assert page.locator('[data-i18n="headline"]').inner_text() == 'أيام عملك ووثائقك بصورة أوضح.'
    page.locator('[data-lang="en"]').click()
    page.wait_for_function("document.documentElement.lang === 'en' && document.documentElement.dir === 'ltr'")
    assert page.locator('[data-lang="en"]').get_attribute('aria-pressed') == 'true'
    assert page.locator('[data-i18n="headline"]').inner_text() == 'Your workdays, your documents, more clarity.'
    page.locator('[data-lang="fr"]').click()
    page.wait_for_function("document.documentElement.lang === 'fr' && document.documentElement.dir === 'ltr'")
    assert page.locator('[data-lang="fr"]').get_attribute('aria-pressed') == 'true'
    assert page.locator('[data-i18n="headline"]').inner_text() == 'Vos journées de travail, vos documents, plus de clarté.'
    page.locator('[data-lang="es"]').click()
    page.wait_for_function("document.documentElement.lang === 'es' && document.documentElement.dir === 'ltr'")
    assert page.locator('[data-i18n="headline"]').inner_text() == 'Tus jornadas, tus documentos, más claridad.'
    page.evaluate("""window.pdfjsLib = {GlobalWorkerOptions:{},getDocument:({data})=>({promise:Promise.resolve({numPages:1,getPage:async()=>({getTextContent:async()=>({items:[{str:'INFORME DE VIDA LABORAL',transform:[1,0,0,1,40,760]},{str:'C. JORNADAS REALES TEST AGRARIA',transform:[1,0,0,1,40,700]},{str:'DÍAS 52',transform:[1,0,0,1,40,680]}]})}),destroy:async()=>{}})})};""")
    page.locator('#pdfFile').set_input_files({'name':'test.pdf','mimeType':'application/pdf','buffer':b'%PDF-1.4 test fixture'})
    try:
        page.wait_for_function("document.querySelector('#pdfText').value.includes('INFORME DE VIDA LABORAL')", timeout=5000)
    except Exception:
        print('DEBUG status:', page.locator('#pdfStatus').inner_text())
        print('DEBUG errors:', errors)
        print('DEBUG text:', page.locator('#pdfText').input_value())
        raise
    assert 'Página 1' in page.locator('#pdfText').input_value()
    assert '52' in page.locator('#pdfText').input_value()
    assert page.locator('#copyPdfText').is_enabled()
    dims=page.evaluate('({client:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth})')
    assert dims['client']==dims['scroll'], dims
    assert not errors, errors
    page.screenshot(path=str(ARTIFACTS / 'agrodias_mobile_mock.png'), full_page=True)
    print('PASS: Chromium mobile viewport 390x844')
    print('PASS: Arabic RTL switch via visible language button')
    print('PASS: PDF selection and extraction pipeline with mocked PDF.js')
    print('PASS: extracted text appears, copy enabled, no horizontal overflow')
    print('JS errors:', errors)
    print('Dimensions:', dims)
    browser.close()
