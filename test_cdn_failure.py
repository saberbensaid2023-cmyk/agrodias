from pathlib import Path
from playwright.sync_api import sync_playwright
html=(Path(__file__).parent/'index.html').resolve().as_uri()
with sync_playwright() as p:
 b=p.chromium.launch(headless=True,executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage'])
 page=b.new_page(viewport={'width':390,'height':844},is_mobile=True)
 requests=[]
 def fail_cdn(route):
  requests.append(route.request.url)
  route.abort()
 page.route('https://cdnjs.cloudflare.com/**',fail_cdn)
 page.route('https://cdn.jsdelivr.net/**',fail_cdn)
 page.route('https://unpkg.com/**',fail_cdn)
 page.goto(html,wait_until='domcontentloaded')
 page.locator('#pdfFile').set_input_files({'name':'test.pdf','mimeType':'application/pdf','buffer':b'%PDF-test'})
 page.wait_for_function("document.querySelector('#pdfStatus').textContent.includes('servidores disponibles')",timeout=35000)
 assert len(requests)>=3,requests
 assert 'servidores disponibles' in page.locator('#pdfStatus').inner_text()
 print('PASS: all three CDN origins attempted:',requests)
 print('PASS: explicit network/dependency failure shown to user')
 b.close()
