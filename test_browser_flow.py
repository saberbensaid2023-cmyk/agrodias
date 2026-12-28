from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import base64
import json
import os
import re
import urllib.error
import urllib.request
import urllib.parse
import threading
import zlib
from playwright.sync_api import sync_playwright
from urllib.parse import parse_qs, urlparse

ROOT = Path(__file__).parent
ARTIFACTS = ROOT / 'artifacts'
ARTIFACTS.mkdir(exist_ok=True)

# Serve the real local assets over HTTP so Chromium exercises the same module
# and worker URLs used by the deployed static site.
class AgroHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)
    def translate_path(self, path):
        clean = urlparse(path).path
        public_routes = (
            '/sw.js', '/worker-guide-assistant.js', '/worker-guide-assistant.css', '/worker-money.js', '/salary-math.js', '/daily-work-assistant.js', '/job-radar-alerts.js', '/qr-generator.js', '/manifest.webmanifest', '/favicon.svg', '/icon-192.png', '/icon-512.png',
            '/registro-jornadas-trabajo/', '/registro-jornadas-trabajo-agricola/',
            '/comparar-dias-importass/', '/entender-documentos-laborales/',
            '/ofertas-empleo-espana/', '/formacion-profesional-espana/',
            '/buscar-trabajo-sin-experiencia-espana/', '/calcular-salario-dia-hora-caja-kilo/',
            '/calcular-horas-extra-no-pagadas-espana/',
            '/reclamar-horas-extra-no-pagadas-paso-a-paso/',
            '/revisar-nomina-y-convenio-espana/',
            '/centro-ayuda-trabajadores-espana/',
            '/preguntas-vida-laboral-seguridad-social/', '/preguntas-jornada-horas-extra-espana/',
            '/preguntas-nomina-salarios-espana/', '/preguntas-contratos-vacaciones-espana/',
            '/preguntas-trabajo-agricola-jornadas-reales/',
            '/que-hacer-si-me-despiden-en-espana/',
            '/ar/que-hacer-si-me-despiden-en-espana/',
            '/fr/que-faire-apres-un-licenciement-en-espagne/',
            '/worker-money.js', '/community.js', '/community.css'
        )
        if clean in public_routes:
            path = '/public' + clean
        return super().translate_path(path)
    def log_message(self, format, *args):
        pass

server = ThreadingHTTPServer(('127.0.0.1', 0), AgroHandler)
threading.Thread(target=server.serve_forever, daemon=True).start()
origin = f'http://127.0.0.1:{server.server_address[1]}'

def probe_lanbide_public_api():
    base = 'https://www.lanbide.euskadi.eus'
    search_page = base + '/weblan01-empleo/es/empleo/buscar-empleo'
    script_url = base + '/scripts/lanbide-custom/user/weblan01-personas.js'
    api_key = ''
    try:
        script_request = urllib.request.Request(script_url, headers={
            'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/131 Safari/537.36',
            'Referer': search_page,
            'Accept': 'application/javascript,text/javascript,*/*'
        })
        with urllib.request.urlopen(script_request, timeout=15) as response:
            script_text = response.read().decode('utf-8', 'replace')
        match = re.search(r"\bvar\s+API_KEY\s*=\s*['\"]([^'\"]+)['\"]", script_text, re.I)
        api_key = match.group(1) if match else ''
        if not api_key:
            print('LANBIDE_API_PROBE', {'script_status': 200, 'key_found': False})
            return
        results = []
        for page_size in (10, 20, 50, 100):
            query = urllib.parse.urlencode({'codIdioma': 'C', 'numRegistros': str(page_size), 'registroInicial': '1'})
            body = json.dumps({'tipoOferta': 1, 'lstActividad': []}).encode('utf-8')
            api_request = urllib.request.Request(
                base + '/lanbide-api/ofertasempleo/consultaOfertasEmpleo?' + query,
                data=body,
                headers={
                    'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/131 Safari/537.36',
                    'Referer': search_page,
                    'Accept': 'application/json',
                    'Accept-Language': 'es',
                    'Content-Type': 'application/json',
                    'API_KEY': api_key,
                    'X-Origin': 'WEB'
                },
                method='POST'
            )
            try:
                with urllib.request.urlopen(api_request, timeout=20) as response:
                    payload = json.loads(response.read().decode('utf-8', 'replace'))
                    rows = payload.get('lstOfertasEmpleo') or []
                    first = rows[0] if rows else {}
                    results.append({
                        'page_size': page_size,
                        'api_status': response.status,
                        'list_count': len(rows),
                        'num_ofertas_lanbide': payload.get('numOfertasLanbide'),
                        'first_code': first.get('codigo'),
                        'last_code': rows[-1].get('codigo') if rows else None,
                        'first_offer_sample': {key: first.get(key) for key in ('descEmpleo','descProvincia','descMunicipio','fechaPublicacion','fechaPublicacion_ISO','urlAmigable','tipoOferta')},
                        'first_fields': sorted(first.keys())
                    })
            except urllib.error.HTTPError as error:
                results.append({'page_size': page_size, 'api_status': error.code})
        page_query = urllib.parse.urlencode({'codIdioma': 'C', 'numRegistros': '100', 'registroInicial': '101'})
        page_request = urllib.request.Request(
            base + '/lanbide-api/ofertasempleo/consultaOfertasEmpleo?' + page_query,
            data=json.dumps({'tipoOferta': 1, 'lstActividad': []}).encode('utf-8'),
            headers={
                'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/131 Safari/537.36',
                'Referer': search_page, 'Accept': 'application/json', 'Accept-Language': 'es',
                'Content-Type': 'application/json', 'API_KEY': api_key, 'X-Origin': 'WEB'
            },
            method='POST'
        )
        with urllib.request.urlopen(page_request, timeout=20) as response:
            page_payload = json.loads(response.read().decode('utf-8', 'replace'))
            page_rows = page_payload.get('lstOfertasEmpleo') or []
            results.append({'page_start': 101, 'api_status': response.status, 'list_count': len(page_rows), 'first_code': page_rows[0].get('codigo') if page_rows else None, 'last_code': page_rows[-1].get('codigo') if page_rows else None})
        print('LANBIDE_API_PROBE', {'script_status': 200, 'key_found': True, 'results': results})

    except urllib.error.HTTPError as error:
        print('LANBIDE_API_PROBE', {'key_found': bool(api_key), 'api_status': error.code, 'error': 'HTTPError'})
    except Exception as error:
        print('LANBIDE_API_PROBE', {'key_found': bool(api_key), 'error': type(error).__name__, 'detail': str(error)[:180]})


    detail_url = 'https://web.lanbide.eus/apps/OF_DETALLE_OFERTA_TRABAJO?LG=C&ML=OFEMEN1&CTRG=1&IDRG=162026014147'
    try:
        detail_request = urllib.request.Request(detail_url, headers={
            'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/131 Safari/537.36',
            'Referer': search_page,
            'Accept': 'text/html,application/xhtml+xml'
        })
        with urllib.request.urlopen(detail_request, timeout=15) as response:
            detail_html = response.read(50000).decode('utf-8', 'replace')
            title_match = re.search(r'<title[^>]*>(.*?)</title>', detail_html, re.I | re.S)
            print('LANBIDE_DETAIL_PROBE', {'status': response.status, 'final_url': response.geturl(), 'title': re.sub(r'\s+', ' ', title_match.group(1)).strip()[:140] if title_match else 'no title', 'bytes_sampled': len(detail_html)})
    except Exception as error:
        print('LANBIDE_DETAIL_PROBE', {'error': type(error).__name__, 'detail': str(error)[:180]})


if os.environ.get('AGRODIAS_LIVE_PORTAL_PROBES') == '1':
    probe_lanbide_public_api()
else:
    print('SKIP: live Lanbide probe (set AGRODIAS_LIVE_PORTAL_PROBES=1 to run separately)')


def navigate(page, name):
    current = page.evaluate("(() => { const el=document.querySelector('.agro-page:not([hidden])'); return el ? el.id.replace(/^agroPage/,'').toLowerCase() : 'home'; })()")
    canonical = 'worker' if name in ('daily', 'benefits') else name
    def select_worker_tab():
        tab = {'daily':'days','benefits':'benefits'}.get(name)
        if tab:
            page.evaluate('(tab) => setWorkerTab(tab)', tab)
    if current == canonical:
        select_worker_tab()
        return
    # Route legacy daily/benefits links into the matching tab in the unified worker hub.
    page.evaluate('(name) => showAgroPage(name)', name)
    page.wait_for_function('(name) => { const page = document.querySelector("#agroPage" + name[0].toUpperCase() + name.slice(1)); return page && !page.hidden; }', arg=canonical, timeout=8000)
    select_worker_tab()


def switch_language(page, lang):
    # Language controls live on the home screen; preserve the current section after changing language.
    current = page.evaluate("(() => { const el=document.querySelector('.agro-page:not([hidden])'); return el ? el.id.replace(/^agroPage/,'').toLowerCase() : 'home'; })()")
    back = page.locator('#agroBackButton')
    if back.is_visible():
        back.click()
        page.wait_for_function("!document.querySelector('#agroPageHome').hidden")
    language = page.locator(f'.language-switch [data-lang="{lang}"]')
    language.wait_for(state='visible', timeout=8000)
    language.click(timeout=8000)
    if current != 'home':
        navigate(page, current)

# Build a tiny valid PDF with one text line for the real PDF.js worker check.
stream = b'BT /F1 12 Tf 10 100 Td (AgroDias PDF prueba. Presentar antes del 31/12/2026.) Tj 0 -20 Td (Total 125,50 EUR.) Tj ET'
objects = [
    b'<< /Type /Catalog /Pages 2 0 R >>',
    b'<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    b'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 144] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    b'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    b'<< /Length ' + str(len(stream)).encode() + b' >>\nstream\n' + stream + b'\nendstream',
]
pdf = b'%PDF-1.4\n'
offsets = [0]
for number, obj in enumerate(objects, start=1):
    offsets.append(len(pdf))
    pdf += str(number).encode() + b' 0 obj\n' + obj + b'\nendobj\n'
xref_offset = len(pdf)
pdf += b'xref\n0 6\n0000000000 65535 f \n'
for offset in offsets[1:]:
    pdf += f'{offset:010d} 00000 n \n'.encode()
pdf += f'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n{xref_offset}\n%%EOF\n'.encode()
pdf_b64 = base64.b64encode(pdf).decode('ascii')


# Additional one-document fixtures: Importass actual workdays and a payslip.
def make_text_pdf(lines):
    commands = ['BT /F1 10 Tf 10 155 Td']
    for index, line in enumerate(lines):
        safe_line = line.replace(chr(92), chr(92) * 2).replace('(', chr(92) + '(').replace(')', chr(92) + ')')
        if index:
            commands.append('0 -14 Td')
        commands.append('(' + safe_line + ') Tj')
    stream = ' '.join(commands + ['ET']).encode('ascii')
    nl = bytes([10])
    objects = [
        b'<< /Type /Catalog /Pages 2 0 R >>',
        b'<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
        b'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 500 220] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
        b'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
        b'<< /Length ' + str(len(stream)).encode() + b' >>' + nl + b'stream' + nl + stream + nl + b'endstream',
    ]
    pdf_bytes = b'%PDF-1.4' + nl
    offsets = [0]
    for number, obj in enumerate(objects, start=1):
        offsets.append(len(pdf_bytes))
        pdf_bytes += str(number).encode() + b' 0 obj' + nl + obj + nl + b'endobj' + nl
    xref_offset = len(pdf_bytes)
    pdf_bytes += b'xref' + nl + b'0 6' + nl + b'0000000000 65535 f ' + nl
    for offset in offsets[1:]:
        pdf_bytes += f'{offset:010d} 00000 n '.encode() + nl
    pdf_bytes += b'trailer' + nl + b'<< /Size 6 /Root 1 0 R >>' + nl
    pdf_bytes += b'startxref' + nl + str(xref_offset).encode() + nl + b'%%EOF' + nl
    return pdf_bytes

jornadas_pdf = make_text_pdf([
    'JUSTIFICANTE DE JORNADAS REALES',
    'RAZON SOCIAL: FINCA PRUEBA SL',
    '2026',
    'enero',
    '1 2 3 4',
])
payslip_pdf = make_text_pdf([
    'RECIBO DE SALARIOS NOMINA',
    'TOTAL DEVENGADO: 1234.56 EUR',
    'LIQUIDO A PERCIBIR: 1100.00 EUR',
])

# A valid, minimal one-page PDF fixture for the single-source journey.
# Newline bytes are explicit so the generated PDF has a valid xref and stream.
NL = bytes([10])
vida_stream = b'BT /F1 10 Tf 10 125 Td (INFORME DE VIDA LABORAL) Tj 0 -14 Td (SITUACION ACTUAL DEL TRABAJADOR) Tj 0 -14 Td (GENERAL 12345678 EMPRESA DEMO 01/01/2026 01/01/2026 31/01/2026 15) Tj ET'
vida_objects = [
    b'<< /Type /Catalog /Pages 2 0 R >>',
    b'<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    b'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 500 180] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    b'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    b'<< /Length ' + str(len(vida_stream)).encode() + b' >>' + NL + b'stream' + NL + vida_stream + NL + b'endstream',
]
vida_pdf = b'%PDF-1.4' + NL
vida_offsets = [0]
for number, obj in enumerate(vida_objects, start=1):
    vida_offsets.append(len(vida_pdf))
    vida_pdf += str(number).encode() + b' 0 obj' + NL + obj + NL + b'endobj' + NL
vida_xref = len(vida_pdf)
vida_pdf += b'xref' + NL + b'0 6' + NL + b'0000000000 65535 f ' + NL
for offset in vida_offsets[1:]:
    vida_pdf += f'{offset:010d} 00000 n '.encode() + NL
vida_pdf += b'trailer' + NL + b'<< /Size 6 /Root 1 0 R >>' + NL
vida_pdf += b'startxref' + NL + str(vida_xref).encode() + NL + b'%%EOF' + NL

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True, args=['--no-sandbox','--disable-dev-shm-usage'])
    try:
        # Block the app service worker in this deterministic browser harness so Playwright route mocks (including external translation) always intercept network requests. PWA behavior is covered by dedicated static checks.
        context = browser.new_context(viewport={'width':390,'height':844}, device_scale_factor=1, is_mobile=True, has_touch=True, service_workers='block', reduced_motion='no-preference')
        page = context.new_page()
        errors=[]
        page.on('pageerror', lambda e: errors.append(str(e.stack or e)))
        # Mock the public news feed and translation endpoint so the news UI is
        # tested deterministically without depending on third-party availability.
        def mock_news_feed(route):
            if "agricultura" in route.request.url:
                body='{"status":"ok","items":[{"title":"Noticia agraria de prueba","description":"La agricultura en España recibe una nueva medida de apoyo.","link":"https://example.com/noticia-agraria","author":"Agro Noticias","pubDate":"2026-12-20 10:00:00"}]}'
            else:
                body='{"status":"ok","items":[{"title":"España aprueba una nueva medida para trabajadores agrícolas","description":"El Gobierno anuncia una nueva medida para el empleo agrícola en España.","link":"https://example.com/noticia-agricola","author":"Agro Noticias","pubDate":"2026-12-20 10:00:00"}]}'
            route.fulfill(status=200, content_type="application/json", body=body)
        page.route("https://api.rss2json.com/**", mock_news_feed)
        def mock_news_translation(route):
            request_url = route.request.url
            params = parse_qs(urlparse(request_url).query)
            target = params.get("tl", ["es"])[0]
            query = params.get("q", [""])[0]
            if target == "ar":
                headline, summary = "عنوان عربي تجريبي", "ملخص عربي تجريبي"
                job_title, job_description = "عامل زراعي تجريبي", "عرض عمل زراعي في هويلفا."
            elif target == "en":
                headline, summary = "English test headline", "English test summary"
                job_title, job_description = "Test agricultural worker", "Agricultural job offer in Huelva."
            else:
                headline, summary = "Titre français de test", "Résumé français de test"
                job_title, job_description = "Ouvrier agricole de test", "Offre d’emploi agricole à Huelva."
            if "AgroDias PDF prueba" in query:
                translated = "وثيقة تجريبية"
            elif "Peón agrícola de prueba" in query:
                translated = job_title
            elif "Oferta de trabajo agrícola" in query:
                translated = job_description
            else:
                is_summary = "Gobierno" in query or "empleo" in query
                translated = summary if is_summary else headline
            route.fulfill(status=200, content_type="application/json",
                          headers={"Access-Control-Allow-Origin": "*"},
                          body='[[["' + translated + '","texto",null,null]],null,"es"]')
        page.route("https://translate.googleapis.com/**", mock_news_translation)
        weather_requests=[]
        def mock_weather(route):
            weather_requests.append(route.request.url)
            route.fulfill(status=200, content_type="application/json", body='{"current":{"time":"2026-12-20T12:00","temperature_2m":32.2,"apparent_temperature":36.4,"precipitation":0,"weather_code":1,"wind_speed_10m":18},"daily":{"temperature_2m_max":[38],"precipitation_probability_max":[10],"uv_index_max":[9]}}')
        page.route("https://api.open-meteo.com/v1/forecast**", mock_weather)
        page.route("https://geocoding-api.open-meteo.com/v1/search**", lambda route: route.fulfill(status=200, content_type="application/json", body='{"results":[{"name":"Madrid","admin1":"Comunidad de Madrid","country":"España","latitude":40.4168,"longitude":-3.7038}]}'))
        jobs_cache='{"updated_at":"2026-12-20T18:57:51+00:00","source_count":45,"successful_sources":20,"failed_source_count":1,"failed_source_names":["RSS: Construcción"],"failed_source_timeout_count":1,"skipped_source_count":2,"skipped_source_names":["SNE regional portal · Canarias","SNE regional portal · Andalucía"],"today_job_count":1,"jobs":[{"t":"Peón agrícola de prueba","d":"Oferta de trabajo agrícola en Huelva para recolección y campo.","u":"https://europa.eu/eures/portal/jv-se/jv-details/test?lang=es","s":"EURES — Andalucía","p":["Huelva"],"city":"Isla Cristina","municipality":"Isla Cristina","location":"Isla Cristina, Huelva","date":"2026-12-20T10:00:00+00:00","src":"EURES"},{"t":"Operario en Ayamonte","d":"Oferta de trabajo en Ayamonte, Huelva.","u":"https://europa.eu/eures/portal/jv-se/jv-details/ayamonte-test?lang=es","s":"EURES — Andalucía","p":["Huelva"],"city":"Ayamonte","municipality":"Ayamonte","location":"Ayamonte, Huelva","date":"2026-12-15T10:00:00+00:00","src":"EURES"},{"t":"Operario de almacén sin municipio","d":"Oferta de almacén en la provincia de Huelva.","u":"https://europa.eu/eures/portal/jv-se/jv-details/warehouse-test?lang=es","s":"EURES — Andalucía","p":["Huelva"],"date":"2026-12-19T10:00:00+00:00","src":"EURES"},{"t":"Peón provincial sin localidad","d":"Oferta agrícola en Huelva sin municipio específico.","u":"https://europa.eu/eures/portal/jv-se/jv-details/province-test?lang=es","s":"EURES — Andalucía","p":["Huelva"],"location":"Huelva","date":"2026-12-18T10:00:00+00:00","src":"EURES"},{"t":"Operario en Lepe","d":"Oferta de almacén en Lepe, Huelva.","u":"https://europa.eu/eures/portal/jv-se/jv-details/lepe-test?lang=es","s":"EURES — Andalucía","p":["Huelva"],"city":"Lepe","municipality":"Lepe","location":"Lepe, Huelva","date":"2026-12-18T12:00:00+00:00","src":"EURES"},{"t":"Operario en Huelva capital","d":"Oferta de almacén en Huelva capital.","u":"https://europa.eu/eures/portal/jv-se/jv-details/huelva-city-test?lang=es","s":"EURES — Andalucía","p":["Huelva"],"city":"Huelva","municipality":"Huelva","location":"Huelva, Huelva","date":"2026-12-20T13:00:00+00:00","src":"EURES"},{"t":"Peón agrícola en Sevilla","d":"Oferta cercana fuera de Huelva.","u":"https://europa.eu/eures/portal/jv-se/jv-details/sevilla-test?lang=es","s":"EURES — Andalucía","p":["Sevilla"],"city":"Sevilla","municipality":"Sevilla","location":"Sevilla","date":"2026-12-17T10:00:00+00:00","src":"EURES"},{"t":"Operario en Madrid","d":"Oferta de trabajo en Madrid.","u":"https://europa.eu/eures/portal/jv-se/jv-details/madrid-test?lang=es","s":"EURES — Madrid","p":["Madrid"],"city":"Madrid","municipality":"Madrid","location":"Madrid","date":"2026-12-19T10:00:00+00:00","src":"EURES"},{"t":"Operario en Barcelona","d":"Oferta lejana fuera de Andalucía.","u":"https://europa.eu/eures/portal/jv-se/jv-details/barcelona-test?lang=es","s":"EURES — Cataluña","p":["Barcelona"],"city":"Barcelona","municipality":"Barcelona","location":"Barcelona","date":"2026-12-16T10:00:00+00:00","src":"EURES"},{"t":"Operario en Valencia","d":"Oferta de trabajo en Valencia.","u":"https://europa.eu/eures/portal/jv-se/jv-details/national-0?lang=es","s":"EURES — Valencia","p":["Valencia"],"city":"Valencia","municipality":"Valencia","location":"Valencia, Valencia","date":"2026-12-15T10:00:00+00:00","src":"EURES"},{"t":"Operario en Zaragoza","d":"Oferta de trabajo en Zaragoza.","u":"https://europa.eu/eures/portal/jv-se/jv-details/national-1?lang=es","s":"EURES — Zaragoza","p":["Zaragoza"],"city":"Zaragoza","municipality":"Zaragoza","location":"Zaragoza, Zaragoza","date":"2026-12-15T10:00:00+00:00","src":"EURES"},{"t":"Operario en Bilbao","d":"Oferta de trabajo en Bilbao.","u":"https://europa.eu/eures/portal/jv-se/jv-details/national-2?lang=es","s":"EURES — Bizkaia","p":["Bizkaia"],"city":"Bilbao","municipality":"Bilbao","location":"Bilbao, Bizkaia","date":"2026-12-15T10:00:00+00:00","src":"EURES"},{"t":"Operario en Palma","d":"Oferta de trabajo en Palma.","u":"https://europa.eu/eures/portal/jv-se/jv-details/national-3?lang=es","s":"EURES — Illes Balears","p":["Illes Balears"],"city":"Palma","municipality":"Palma","location":"Palma, Illes Balears","date":"2026-12-15T10:00:00+00:00","src":"EURES"},{"t":"Operario en A Coruña","d":"Oferta de trabajo en A Coruña.","u":"https://europa.eu/eures/portal/jv-se/jv-details/national-4?lang=es","s":"EURES — A Coruña","p":["A Coruña"],"city":"A Coruña","municipality":"A Coruña","location":"A Coruña, A Coruña","date":"2026-12-15T10:00:00+00:00","src":"EURES"},{"t":"Operario en Granada","d":"Oferta de trabajo en Granada.","u":"https://europa.eu/eures/portal/jv-se/jv-details/national-5?lang=es","s":"EURES — Granada","p":["Granada"],"city":"Granada","municipality":"Granada","location":"Granada, Granada","date":"2026-12-15T10:00:00+00:00","src":"EURES"},{"t":"Operario en Santa Cruz de Tenerife","d":"Oferta de trabajo en Santa Cruz de Tenerife.","u":"https://europa.eu/eures/portal/jv-se/jv-details/national-6?lang=es","s":"EURES — Santa Cruz de Tenerife","p":["Santa Cruz de Tenerife"],"city":"Santa Cruz de Tenerife","municipality":"Santa Cruz de Tenerife","location":"Santa Cruz de Tenerife, Santa Cruz de Tenerife","date":"2026-12-15T10:00:00+00:00","src":"EURES"},{"t":"Operario en Las Palmas de Gran Canaria","d":"Oferta de trabajo en Las Palmas de Gran Canaria.","u":"https://europa.eu/eures/portal/jv-se/jv-details/national-7?lang=es","s":"EURES — Las Palmas","p":["Las Palmas"],"city":"Las Palmas de Gran Canaria","municipality":"Las Palmas de Gran Canaria","location":"Las Palmas de Gran Canaria, Las Palmas","date":"2026-12-15T10:00:00+00:00","src":"EURES"},{"t":"Operario en Ceuta","d":"Oferta de trabajo en Ceuta.","u":"https://europa.eu/eures/portal/jv-se/jv-details/national-8?lang=es","s":"EURES — Ceuta","p":["Ceuta"],"city":"Ceuta","municipality":"Ceuta","location":"Ceuta, Ceuta","date":"2026-12-15T10:00:00+00:00","src":"EURES"},{"t":"Operario en Melilla","d":"Oferta de trabajo en Melilla.","u":"https://europa.eu/eures/portal/jv-se/jv-details/national-9?lang=es","s":"EURES — Melilla","p":["Melilla"],"city":"Melilla","municipality":"Melilla","location":"Melilla, Melilla","date":"2026-12-15T10:00:00+00:00","src":"EURES"}]}'
        page.route("https://raw.githubusercontent.com/saberbensaid2023-cmyk/agrodias/**",
                   lambda route: route.fulfill(status=200, content_type="application/json", body=jobs_cache))
        page.add_init_script("window.__geoCalls=0; Object.defineProperty(navigator, 'geolocation', {configurable:true, value: {getCurrentPosition: (success) => {window.__geoCalls++; success({coords: {latitude: 37.2005, longitude: -7.3233}})}}})")
        page.add_init_script("""(() => { window.__agroLayoutShifts=[]; try { const observer=new PerformanceObserver(list => { for (const entry of list.getEntries()) { if (!entry.hadRecentInput) window.__agroLayoutShifts.push({value:entry.value,startTime:Math.round(entry.startTime),sources:(entry.sources||[]).map(source=>({node:source.node?.outerHTML?.slice(0,180)||'',previousRect:source.previousRect,currentRect:source.currentRect}))}); } }); observer.observe({type:'layout-shift',buffered:true}); } catch (error) { window.__agroLayoutShiftObserverError=String(error); } })(); """)
        # Keep the primary account-entry test deterministic and independent of jsDelivr CORS.
        # This page only verifies the guest sign-in/sign-up UI; auth network behavior is
        # covered separately by the recovery test below.
        guest_supabase = """
            export function createClient() {
              return { auth: {
                onAuthStateChange() { return { data: { subscription: { unsubscribe() {} } } }; },
                getSession: async () => ({ data: { session: null }, error: null }),
                signInWithPassword: async () => ({ data: {}, error: new Error('not exercised in guest UI test') }),
                signUp: async () => ({ data: {}, error: new Error('not exercised in guest UI test') }),
                signOut: async () => ({ error: null })
              } };
            }
        """
        page.route(
            "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.121.0/+esm",
            lambda route: route.fulfill(status=200, content_type="application/javascript",
                headers={"Access-Control-Allow-Origin": "*"}, body=guest_supabase)
        )
        page.on('pageerror', lambda error: print('BROWSER PAGE ERROR:', error))
        page.on('console', lambda message: print('BROWSER CONSOLE ERROR:', message.text) if message.type == 'error' else None)
        page.goto(origin + '/index.html', wait_until='domcontentloaded')
        page.wait_for_timeout(3000)

        # Exercise the password-recovery race with a deterministic Supabase stub:
        # PASSWORD_RECOVERY arrives, then getSession rejects. The recovery form
        # must remain visible and editable instead of falling back to the account screen.
        recovery_context = browser.new_context(viewport={'width':390,'height':844}, device_scale_factor=1, is_mobile=True, has_touch=True, service_workers='block')
        try:
            recovery_page = recovery_context.new_page()
            fake_supabase = """
                export function createClient() {
                  const user = { id: 'recovery-test-user', email: 'recovery@example.test', user_metadata: {} };
                  const session = { user, access_token: 'test-access-token' };
                  return {
                    auth: {
                      onAuthStateChange(callback) {
                        setTimeout(() => callback('PASSWORD_RECOVERY', session), 80);
                        return { data: { subscription: { unsubscribe() {} } } };
                      },
                      getSession() {
                        return new Promise((resolve, reject) => setTimeout(() => reject(new Error('simulated transient session read failure')), 350));
                      },
                      updateUser: async (payload) => {
                        window.__updatedPassword = payload.password;
                        return { data: { user }, error: null };
                      },
                      signOut: async () => ({ error: null })
                    },
                    from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null, error: null }) }) }) })
                  };
                }
            """
            recovery_page.route(
                "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.121.0/+esm",
                lambda route: route.fulfill(status=200, content_type="application/javascript",
                    headers={"Access-Control-Allow-Origin": "*"}, body=fake_supabase)
            )
            recovery_page.goto(origin + '/?auth=recovery', wait_until='domcontentloaded')
            recovery_page.locator('#communityNewPassword').wait_for(state='visible', timeout=10000)
            recovery_page.wait_for_timeout(700)
            assert recovery_page.locator('#communityNewPassword').is_visible(), 'session-read error must not close the recovery form'
            assert recovery_page.locator('#communityConfirmPassword').is_visible(), 'password confirmation must remain visible during recovery'
            assert recovery_page.locator('.community-profile-line').count() == 0, 'recovery must not navigate into the signed-in dashboard'
            recovery_page.locator('#communityNewPassword').fill('Recovery-Test-Password-2026!')
            recovery_page.locator('#communityConfirmPassword').fill('Recovery-Test-Password-2026!')
            assert recovery_page.locator('#communityNewPassword').input_value() == 'Recovery-Test-Password-2026!'
            recovery_page.locator('#communityAuthForm button[type="submit"]').click()
            recovery_page.wait_for_function("window.__updatedPassword === 'Recovery-Test-Password-2026!'")
            recovery_page.wait_for_function("!new URL(location.href).searchParams.has('auth')")
            assert recovery_page.evaluate("window.__updatedPassword") == 'Recovery-Test-Password-2026!'
            print('PASS: password recovery survives session-read failure, updates password, and clears recovery URL')
        finally:
            recovery_context.close()

        # Exercise the signed-in document vault with a deterministic Storage mock.
        # This covers the worker's real upload/list/delete UI without touching live documents.
        vault_context = browser.new_context(viewport={'width':390,'height':844}, device_scale_factor=1, is_mobile=True, has_touch=True, service_workers='block')
        try:
            vault_page = vault_context.new_page()
            vault_supabase = """
                export function createClient() {
                  const user = { id: 'vault-test-user', email: 'vault@example.test', user_metadata: {} };
                  const profile = { id: user.id, display_name: 'Trabajador de prueba', account_type: 'worker', profession: 'Agricultura', province_code: 'ES-H', municipality: 'Isla Cristina', is_public: false };
                  const files = [];
                  const query = (table) => {
                    const result = table === 'community_profiles' ? { data: profile, error: null } : { data: [], error: null };
                    const chain = { select() { return this; }, eq() { return this; }, order() { return this; }, limit() { return this; }, in() { return this; }, maybeSingle: async () => result, then(resolve, reject) { return Promise.resolve(result).then(resolve, reject); } };
                    return chain;
                  };
                  return {
                    auth: {
                      onAuthStateChange() { return { data: { subscription: { unsubscribe() {} } } }; },
                      getSession: async () => ({ data: { session: { user, access_token: 'vault-test-token' } }, error: null }),
                      signOut: async () => ({ error: null })
                    },
                    from: query,
                    storage: { from(bucket) { return {
                      list: async (folder) => ({ data: files.filter(file => file.name.startsWith(folder + '/')).map(file => ({ id: file.id, name: file.name.slice(folder.length + 1), metadata: file.metadata })), error: null }),
                      upload: async (path, file) => { files.push({ id: String(files.length + 1), name: path, metadata: { size: file.size } }); window.__vaultUploaded = (window.__vaultUploaded || 0) + 1; return { data: { path }, error: null }; },
                      remove: async (paths) => { for (const path of paths) { const index = files.findIndex(file => file.name === path); if (index >= 0) files.splice(index, 1); } window.__vaultRemoved = (window.__vaultRemoved || 0) + paths.length; return { data: paths, error: null }; },
                      download: async () => ({ data: new Blob(['%PDF-test']), error: null })
                    }; } }
                  };
                }
            """
            vault_page.route(
                "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.121.0/+esm",
                lambda route: route.fulfill(status=200, content_type="application/javascript",
                    headers={"Access-Control-Allow-Origin": "*"}, body=vault_supabase)
            )
            vault_page.add_init_script("window.confirm = () => true;")
            vault_page.goto(origin + '/', wait_until='domcontentloaded')
            vault_page.evaluate("showAgroPage('community', false)")
            vault_page.locator('#communityDocumentVault').wait_for(state='visible', timeout=10000)
            vault_page.locator('#communityVaultFiles').set_input_files({ 'name':'vida-laboral.pdf', 'mimeType':'application/pdf', 'buffer':b'%PDF-1.4 test document' })
            vault_page.locator('#communityVaultUpload').click()
            vault_page.wait_for_function("window.__vaultUploaded === 1")
            vault_page.locator('.community-vault-file').wait_for(state='visible', timeout=10000)
            assert 'vida-laboral.pdf' in vault_page.locator('.community-vault-list').inner_text()
            # The in-account home shortcut must return to the public homepage without signing out.
            home_button = vault_page.locator('#communityAccountHome')
            home_button.wait_for(state='visible', timeout=10000)
            home_button.click()
            vault_page.wait_for_function("!document.querySelector('#agroPageHome').hidden")
            assert not vault_page.locator('#communityAccountHome').is_visible(), 'account-only shortcut must not cover the public homepage'
            assert vault_page.evaluate("document.querySelector('#communityApp') !== null")
            vault_page.evaluate("showAgroPage('community', false)")
            vault_page.wait_for_function("!document.querySelector('#agroPageCommunity').hidden")
            vault_page.locator('#communityAccountHome').wait_for(state='visible', timeout=10000)
            assert vault_page.locator('#communitySignout').is_visible(), 'signed-in dashboard must remain available after returning home'
            assert vault_page.locator('#communityProfileForm').count() == 0, 'returning home must not replace the signed-in dashboard with profile setup'
            print('PASS: account home shortcut returns to homepage and the signed-in account remains accessible')
            assert '1' in vault_page.locator('#communityVaultCount').inner_text()
            vault_page.locator('.community-vault-file .btn.warn').click()
            vault_page.wait_for_function("window.__vaultRemoved === 1")
            vault_page.wait_for_function("document.querySelectorAll('.community-vault-file').length === 0")
            assert '1' not in vault_page.locator('#communityVaultCount').inner_text()
            print('PASS: signed-in document vault uploads, lists, and deletes a private PDF on mobile')
        finally:
            vault_context.close()

        # Verify the forgot-password entry sends the user to the dedicated recovery route.
        reset_context = browser.new_context(viewport={'width':390,'height':844}, device_scale_factor=1, is_mobile=True, has_touch=True, service_workers='block')
        try:
            reset_page = reset_context.new_page()
            reset_supabase = """
                export function createClient() {
                  return { auth: {
                    onAuthStateChange() { return { data: { subscription: { unsubscribe() {} } } }; },
                    getSession: async () => ({ data: { session: null }, error: null }),
                    resetPasswordForEmail: async (email, options) => {
                      window.__resetRequest = { email, redirectTo: options.redirectTo };
                      return { error: null };
                    }
                  } };
                }
            """
            reset_page.route(
                "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.121.0/+esm",
                lambda route: route.fulfill(status=200, content_type="application/javascript",
                    headers={"Access-Control-Allow-Origin": "*"}, body=reset_supabase)
            )
            reset_page.goto(origin + '/', wait_until='domcontentloaded')
            reset_page.locator('#communityEntryForgot').wait_for(state='visible', timeout=10000)
            reset_page.locator('#communityEntryForgot').click()
            reset_page.locator('#communityEmail').wait_for(state='visible', timeout=10000)
            reset_page.locator('#communityEmail').fill('worker@example.test')
            reset_page.locator('#communityAuthForm button[type="submit"]').click()
            reset_page.wait_for_function("window.__resetRequest && window.__resetRequest.email === 'worker@example.test'")
            reset_request = reset_page.evaluate('window.__resetRequest')
            assert reset_request['redirectTo'] == 'https://agrodias.es/?auth=recovery', 'reset email must return through the dedicated recovery route'
            print('PASS: forgot-password request sends the exact AgroDías recovery redirect')
        finally:
            reset_context.close()

        # Signup confirmation returns through a query parameter so Supabase's
        # access-token fragment cannot overwrite the app's internal page route.
        signup_context = browser.new_context(viewport={'width':390,'height':844}, device_scale_factor=1, is_mobile=True, has_touch=True, service_workers='block')
        try:
            signup_page = signup_context.new_page()
            signup_page.route(
                "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.121.0/+esm",
                lambda route: route.fulfill(status=200, content_type="application/javascript",
                    headers={"Access-Control-Allow-Origin": "*"}, body=guest_supabase)
            )
            community_source = signup_page.request.get(origin + '/community.js').text()
            assert "emailRedirectTo:window.location.origin+'/?auth=signup'" in community_source, 'signup confirmation must use a query route, not a hash route'
            assert '/#agroPageCommunity' not in community_source, 'no signup flow may keep the conflicting hash-based redirect'
            signup_page.goto(origin + '/?auth=signup', wait_until='domcontentloaded')
            signup_page.locator('#agroPageHome').wait_for(state='visible', timeout=10000)
            signup_page.locator('#communityEntryForm').wait_for(state='visible', timeout=10000)
            print('PASS: signup confirmation return opens the homepage account form without relying on the URL hash')
        finally:
            signup_context.close()

        # The account form must be visible on the home page, without blocking guest browsing.
        page.locator('#communityEntryForm').wait_for(state='visible', timeout=15000)
        assert page.locator('#communityEntryEmail').is_visible()
        assert page.locator('#communityEntryPassword').is_visible()
        assert 'تصفح' not in page.locator('#communityEntry').inner_text() or 'يمكنك أيضاً مواصلة التصفح دون إنشاء حساب' in page.locator('#communityEntry').inner_text()
        page.locator('[data-entry-view="signup"]').click()
        assert page.locator('#communityEntryName').is_visible(), 'signup must ask for the display name'
        assert page.locator('#communityEntryEmail').is_visible() and page.locator('#communityEntryPassword').is_visible()
        page.locator('[data-entry-view="login"]').click()
        switch_language(page, 'ar')
        assert 'يمكنك أيضاً مواصلة التصفح دون إنشاء حساب' in page.locator('#communityEntry').inner_text(), 'home account entry must be translated into Arabic'
        switch_language(page, 'es')
        assert 'seguir navegando sin registrarte' in page.locator('#communityEntry').inner_text().lower(), 'home account entry must return to Spanish'
        print('LAYOUT_SHIFT_AUDIT', json.dumps({'entries': page.evaluate('window.__agroLayoutShifts || []'), 'observer_error': page.evaluate('window.__agroLayoutShiftObserverError || null')}))
        # Exercise the published overtime calculator as a real mobile page.
        overtime_page = browser.new_page(viewport={'width':390,'height':844}, device_scale_factor=1, is_mobile=True, has_touch=True)
        try:
            overtime_response = overtime_page.goto(origin + '/calcular-horas-extra-no-pagadas-espana/', wait_until='domcontentloaded')
            assert overtime_response and overtime_response.ok, 'overtime calculator page did not load'
            assert 'horas extra no pagadas' in overtime_page.title().lower()
            assert overtime_page.locator('h1').count() == 1
            assert overtime_page.locator('#ot-multiplier').input_value() == '1', 'default multiplier must be the legal minimum reference, not a presumed premium'
            overtime_page.locator('#ot-salary').fill('22400')
            overtime_page.locator('#ot-annual-hours').fill('1780')
            overtime_page.locator('#ot-unpaid-hours').fill('12')
            overtime_page.locator('#ot-multiplier').fill('1.25')
            overtime_page.get_by_role('button', name='Calcular importe orientativo').click()
            overtime_page.locator('#ot-result').wait_for(state='visible')
            assert '188,76' in overtime_page.locator('#ot-total').inner_text(), overtime_page.locator('#ot-total').inner_text()
            assert 'no confirma una deuda legal' in overtime_page.locator('#ot-result').inner_text().lower()
            dimensions = overtime_page.evaluate('({client:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth})')
            assert dimensions['client'] == dimensions['scroll'], dimensions
            overtime_page.get_by_role('button', name='Borrar datos').click()
            assert not overtime_page.locator('#ot-result').is_visible()
            print('PASS: overtime calculator loads and calculates correctly on a 390px mobile viewport')
        finally:
            overtime_page.close()

        # The current salary tracker is inside the unified worker hub's pay tab.
        # The four-mode UI is tested directly here without bypassing the real navigation.
        navigate(page, 'worker')
        page.evaluate("setWorkerTab('pay')")
        page.wait_for_function("document.querySelector('#salaryMethod') && document.querySelector('#salaryMethod').options.length === 4", timeout=10000)
        # Configure the new simple profile first; temporarily reveal the underlying
        # advanced controls here to retain regression coverage for hourly and kg math.
        page.locator('input[name="workProfileMethod"][value="day"]').check()
        page.locator('#workProfileCompany').fill('Test Farm')
        page.locator('#workProfileDailyRate').fill('62')
        page.locator('#workProfileHours').fill('7')
        page.locator('#workProfileCycle').select_option('month')
        page.locator('#workProfileSave').click()
        page.evaluate("""() => {
            ['salaryCycle','salaryMethod','salaryCompany'].forEach(id => { const el=document.getElementById(id); if(el?.closest('.field'))el.closest('.field').hidden=false; });
            const rateRow=document.getElementById('salaryBase')?.closest('.formgrid'); if(rateRow)rateRow.hidden=false;
            ['salaryBase','salaryStandardHours','salaryRate'].forEach(id => { const el=document.getElementById(id); if(el?.closest('.field'))el.closest('.field').hidden=false; });
        }""")
        salary_modes = {
            'day': {'salaryBaseWrap': True, 'salaryStandardWrap': True, 'salaryRateWrap': False, 'salaryHoursWrap': True, 'salaryQtyWrap': False, 'salaryOvertimeRateWrap': False, 'salaryOvertimeWrap': True, 'salaryOvertimeFactorWrap': True},
            'hour': {'salaryBaseWrap': False, 'salaryStandardWrap': False, 'salaryRateWrap': True, 'salaryHoursWrap': True, 'salaryQtyWrap': False, 'salaryOvertimeRateWrap': False, 'salaryOvertimeWrap': True, 'salaryOvertimeFactorWrap': True},
            'box': {'salaryBaseWrap': False, 'salaryStandardWrap': False, 'salaryRateWrap': True, 'salaryHoursWrap': False, 'salaryQtyWrap': True, 'salaryOvertimeRateWrap': True, 'salaryOvertimeWrap': True, 'salaryOvertimeFactorWrap': True},
            'kg': {'salaryBaseWrap': False, 'salaryStandardWrap': False, 'salaryRateWrap': True, 'salaryHoursWrap': False, 'salaryQtyWrap': True, 'salaryOvertimeRateWrap': False, 'salaryOvertimeWrap': False, 'salaryOvertimeFactorWrap': False},
        }
        for mode, expected in salary_modes.items():
            page.locator('#salaryMethod').select_option(mode)
            for field_id, visible in expected.items():
                actual = page.locator('#' + field_id).is_visible()
                assert actual == visible, f'{mode}: {field_id} visible={actual}, expected={visible}'
        expected_labels = {
            'es': ('Precio por caja (€)', 'Precio por kilogramo (€)', 'Número de cajas', 'Cantidad en kilogramos'),
            'ar': ('السعر لكل صندوق (€)', 'السعر لكل كيلوغرام (€)', 'عدد الصناديق', 'الكمية بالكيلوغرام'),
            'en': ('Price per box (€)', 'Price per kilogram (€)', 'Number of boxes', 'Quantity in kilograms'),
            'fr': ('Prix par caisse (€)', 'Prix par kilogramme (€)', 'Nombre de caisses', 'Quantité en kilogrammes'),
        }
        for language, labels in expected_labels.items():
            switch_language(page, language)
            page.locator('#salaryMethod').select_option('box')
            assert page.locator('label[for="salaryRate"]').inner_text() == labels[0], language
            assert page.locator('label[for="salaryQty"]').inner_text() == labels[2], language
            page.locator('#salaryMethod').select_option('kg')
            assert page.locator('label[for="salaryRate"]').inner_text() == labels[1], language
            assert page.locator('label[for="salaryQty"]').inner_text() == labels[3], language
        switch_language(page, 'es')
        page.locator('#salaryCycle').select_option('month')
        page.locator('#salaryPeriodDate').fill('2026-12-01')
        page.locator('#salaryCompany').fill('Test Farm')
        page.locator('#salaryMethod').select_option('day')
        page.locator('#salaryBase').fill('62')
        page.locator('#salaryStandardHours').fill('7')
        page.locator('#salaryDate').fill('2026-12-01')
        page.locator('#salaryHours').fill('3.5')
        page.locator('#salaryOvertime').fill('0')
        page.locator('#salaryAddDay').click()
        assert '31,00' in page.locator('#salaryEarned').inner_text(), 'A partial day must be prorated from the daily rate and standard hours'
        page.locator('#salaryDate').fill('2026-12-05')
        page.locator('#salaryHours').fill('0')
        page.locator('#salaryOvertime').fill('0')
        page.locator('#salaryAddDay').click()
        assert page.locator('#salaryDays').inner_text() == '1', 'A zero-hour day without overtime must not be saved'
        page.locator('#salaryMethod').select_option('hour')
        page.locator('#salaryRate').fill('10')
        page.locator('#salaryHours').fill('8')
        page.locator('#salaryOvertime').fill('2')
        page.locator('#salaryOvertimeFactor').select_option('1.5')
        page.locator('#salaryDate').fill('2026-12-02')
        page.locator('#salaryAddDay').click()
        assert '141,00' in page.locator('#salaryEarned').inner_text(), page.locator('#salaryEarned').inner_text()
        page.locator('#salaryMethod').select_option('box')
        page.locator('#salaryRate').fill('1.43')
        page.locator('#salaryQty').fill('40')
        page.locator('#salaryOvertime').fill('0')
        page.locator('#salaryDate').fill('2026-12-03')
        page.locator('#salaryAddDay').click()
        assert '198,20' in page.locator('#salaryEarned').inner_text(), page.locator('#salaryEarned').inner_text()
        page.locator('#salaryMethod').select_option('kg')
        page.locator('#salaryRate').fill('2.5')
        page.locator('#salaryQty').fill('20')
        page.locator('#salaryDate').fill('2026-12-04')
        page.locator('#salaryAddDay').click()
        assert '248,20' in page.locator('#salaryEarned').inner_text(), page.locator('#salaryEarned').inner_text()
        page.locator('#salaryPaymentDate').fill('2026-12-24')
        page.locator('#salaryPaymentAmount').fill('200')
        page.locator('#salaryAddPayment').click()
        assert '200,00' in page.locator('#salaryReceived').inner_text()
        assert '48,20' in page.locator('#salaryDifference').inner_text()
        assert page.locator('#workerBudget').is_visible()
        page.wait_for_function("document.querySelector('#budgetReceived')?.textContent.includes('200,00')", timeout=3000)
        assert '200,00' in page.locator('#budgetReceived').inner_text()
        page.locator('#budgetRent').fill('50')
        assert '150,00' in page.locator('#budgetLeft').inner_text()
        saved = page.evaluate("JSON.parse(localStorage.getItem('agrodias_salary_tracker_v1'))")
        assert len(saved['days']) == 4 and len(saved['payments']) == 1, saved
        page.reload(wait_until='domcontentloaded')
        page.wait_for_function("document.querySelector('#salaryMethod') && document.querySelector('#salaryMethod').options.length === 4", timeout=10000)
        saved = page.evaluate("JSON.parse(localStorage.getItem('agrodias_salary_tracker_v1'))")
        assert len(saved['days']) == 4 and len(saved['payments']) == 1, 'Salary records must survive reload'
        assert saved['days'][-1]['method'] == 'kg', 'The saved work record must retain its kilogram pay mode'
        print('PASS: all four pay modes, conditional fields, four-language labels, overtime, payments and local persistence')
        navigate(page, 'home')
        page.wait_for_function("document.documentElement.lang === 'es'", timeout=10000)
        page.wait_for_function("document.querySelector('#agroClock')?.textContent && document.querySelector('#agroClock').textContent !== '--:--'", timeout=10000)
        mobile_nav = page.locator('#mainNavigation')
        page.wait_for_function("document.querySelector('#mobileNavToggle')?.getAttribute('aria-expanded') === 'false' && (window.innerWidth > 760 || document.querySelector('#mainNavigation')?.hasAttribute('aria-hidden'))", timeout=10000)
        if page.evaluate('window.innerWidth <= 760'):
            assert mobile_nav.evaluate('(el) => el.inert') is True
            assert mobile_nav.get_attribute('aria-hidden') == 'true'
        assert page.locator('#mobileNavToggle').inner_text() == 'Secciones'
        page.locator('#mobileNavToggle').click()
        page.wait_for_function("document.body.classList.contains('nav-open') && document.querySelector('#mobileNavToggle')?.getAttribute('aria-expanded') === 'true'", timeout=10000)
        if page.evaluate('window.innerWidth <= 760'):
            assert mobile_nav.evaluate('(el) => el.inert') is False
            assert mobile_nav.get_attribute('aria-hidden') == 'false'
        page.locator('#mobileNavClose').click()
        page.wait_for_function("!document.body.classList.contains('nav-open') && document.querySelector('#mobileNavToggle')?.getAttribute('aria-expanded') === 'false'", timeout=10000)
        if page.evaluate('window.innerWidth <= 760'):
            assert mobile_nav.evaluate('(el) => el.inert') is True
            assert mobile_nav.get_attribute('aria-hidden') == 'true'
        page.locator('#mobileNavToggle').click()
        assert page.locator('#mobileNavClose').evaluate('(el) => el === document.activeElement')
        page.set_viewport_size({'width': 1024, 'height': 768})
        page.wait_for_function("""() => {
            const nav = document.querySelector('#mainNavigation');
            return nav && !nav.inert && !nav.hasAttribute('aria-hidden');
        }""", timeout=3000)
        assert page.locator('#mainNavigation a[data-nav]').first.evaluate('(el) => el === document.activeElement')
        page.set_viewport_size({'width': 390, 'height': 844})
        page.wait_for_function("""() => {
            const nav = document.querySelector('#mainNavigation');
            return nav && nav.inert && nav.getAttribute('aria-hidden') === 'true';
        }""", timeout=3000)
        assert page.locator('#mobileNavToggle').evaluate('(el) => el === document.activeElement')
        print('PASS: closed mobile navigation is inaccessible, and responsive resize preserves visible keyboard focus')

        page.wait_for_function("document.querySelector('#publishedJobsTodayNumber')?.textContent.trim() === '1'", timeout=10000)
        clock_text = page.locator('#agroClock').inner_text().strip()
        date_text = page.locator('#agroToday').inner_text().strip()
        assert ':' in clock_text and len(clock_text) >= 4, clock_text
        assert date_text and date_text != '--', date_text
        print('PASS: local clock and current date are visible')
        assert page.locator('#weatherLocate').is_visible()
        page.locator('#weatherLocate').click()
        page.wait_for_function("document.querySelector('#weatherTemperature')?.textContent.trim() !== '—°'", timeout=5000)
        assert '32' in page.locator('#weatherTemperature').inner_text()
        print('PASS: compact weather bar loads conditions from the visitor location')
        assert not page.locator('#publishedJobsDiagnostics').evaluate('(el) => el.open')
        navigate(page, 'jobs')
        assert page.locator('#homeHero').is_hidden()
        assert page.locator('#agroNewsTicker').is_hidden()
        assert page.locator('#mainNavigation').is_hidden()
        assert page.locator('#agroInnerTopbar').is_visible()
        assert page.locator('#agroBackButton').is_visible()
        assert page.locator('#agroWeather').is_hidden()
        print('PASS: internal page removes repeated home elements and leaves only the return control')
        page.locator('#agroBackButton').click()
        assert page.locator('#homeHero').is_visible()
        navigate(page, 'jobs')
        page.route("https://nominatim.openstreetmap.org/reverse?**",
                   lambda route: route.fulfill(status=200, content_type="application/json", body='{"address":{"town":"Isla Cristina","province":"Huelva"}}'))
        def mock_photon(route):
            params = parse_qs(urlparse(route.request.url).query)
            query = params.get('q', [''])[0].lower()
            if 'madrid' in query:
                route.fulfill(status=503, body='Photon temporarily unavailable')
                return
            if 'isla cristina' in query:
                name, coords = 'Isla Cristina', [-7.3233, 37.2005]
            elif 'ayamonte' in query:
                name, coords = 'Ayamonte', [-7.402, 37.214]
            elif 'lepe' in query:
                name, coords = 'Lepe', [-7.204, 37.254]
            elif 'sevilla' in query:
                name, coords = 'Sevilla', [-5.9845, 37.3891]
            else:
                name, coords = 'Huelva', [-6.9447, 37.2614]
            county = 'Huelva'
            if 'madrid' in query:
                name, coords, county = 'Madrid', [-3.7038, 40.4168], 'Madrid'
            elif 'barcelona' in query:
                name, coords, county = 'Barcelona', [2.1734, 41.3851], 'Barcelona'
            elif 'valencia' in query:
                name, coords, county = 'Valencia', [-0.376, 39.469], 'Valencia'
            elif 'zaragoza' in query:
                name, coords, county = 'Zaragoza', [-0.889, 41.648], 'Zaragoza'
            elif 'bilbao' in query:
                name, coords, county = 'Bilbao', [-2.935, 43.263], 'Bizkaia'
            elif 'palma' in query and 'las palmas' not in query:
                name, coords, county = 'Palma', [2.650, 39.570], 'Illes Balears'
            elif 'a coruna' in query or 'a coruña' in query:
                name, coords, county = 'A Coruña', [-8.410, 43.360], 'A Coruña'
            elif 'granada' in query:
                name, coords, county = 'Granada', [-3.598, 37.177], 'Granada'
            elif 'santa cruz de tenerife' in query:
                name, coords, county = 'Santa Cruz de Tenerife', [-16.251, 28.463], 'Santa Cruz de Tenerife'
            elif 'las palmas' in query:
                name, coords, county = 'Las Palmas de Gran Canaria', [-15.436, 28.124], 'Las Palmas'
            elif 'ceuta' in query:
                name, coords, county = 'Ceuta', [-5.316, 35.889], 'Ceuta'
            elif 'melilla' in query:
                name, coords, county = 'Melilla', [-2.938, 35.292], 'Melilla'
            elif 'isla cristina' in query:
                county = 'Huelva'
            elif 'ayamonte' in query:
                county = 'Huelva'
            elif 'lepe' in query:
                county = 'Huelva'
            elif 'sevilla' in query:
                county = 'Sevilla'
            features = [] if 'melilla' in query else [{'type':'Feature','geometry':{'type':'Point','coordinates':coords},'properties':{'name':name,'county':county,'country':'Spain'}}]
            body = {'type':'FeatureCollection','features':features}
            route.fulfill(status=200, content_type='application/json', body=__import__('json').dumps(body))
        def mock_nominatim(route):
            query = parse_qs(urlparse(route.request.url).query).get('q', [''])[0].lower()
            if 'melilla' in query:
                results = [{"name":"Melilla","lat":"35.292","lon":"-2.938","country_code":"es","address":{"city":"Melilla","province":"Melilla"}}]
            elif 'madrid' in query:
                results = [{"name":"Madrid","lat":"40.4168","lon":"-3.7038","country_code":"es","address":{"city":"Madrid","province":"Madrid"}}]
            else:
                results = []
            route.fulfill(status=200, content_type="application/json", body=__import__('json').dumps(results))
        page.route("https://nominatim.openstreetmap.org/search?**", mock_nominatim)
        page.route("https://photon.komoot.io/api/**", mock_photon)
        official_sne = page.locator('#nationalJobsButtonLink')
        page.locator('#publishedJobsAdvancedFilters > summary').click()
        page.locator('#publishedJobsProvince').select_option(label='Huelva')
        assert 'CA=01' in official_sne.get_attribute('href'), 'Huelva must open the official Andalusia SNE listings'
        page.locator('#publishedJobsProvince').select_option(label='Barcelona')
        assert 'CA=09' in official_sne.get_attribute('href'), 'Barcelona must open the official Catalonia SNE listings'
        page.locator('#publishedJobsProvince').select_option('all')
        assert official_sne.get_attribute('href').endswith('?modo=inicio'), 'All-Spain selection must keep the national SNE portal'
        page.locator('#publishedJobsLocate').click()
        page.wait_for_function("document.querySelector('#publishedJobsLocationStatus')?.textContent.includes('Isla Cristina, Huelva')", timeout=10000)
        assert page.locator('#publishedJobsProvince').input_value() == 'all'
        assert page.locator('#publishedJobsMunicipality').input_value() == ''
        assert 'Isla Cristina, Huelva' in page.locator('#publishedJobsLocationStatus').inner_text()
        assert page.locator('#publishedJobsResults article').count() == 6
        assert 'Ofertas con ubicación precisa que coinciden con tus filtros: 4' in page.locator('#publishedJobsResultSummary').inner_text()
        assert page.locator('#publishedJobsResults .job-unknown-section').count() == 1
        assert '2 sin municipio, al final' in page.locator('#publishedJobsResultSummary').inner_text()
        assert page.locator('#publishedJobsResults .job-unknown-section').evaluate('(el) => el.nextElementSibling?.textContent.includes("Operario de almacén sin municipio")')
        assert 'Barcelona' not in page.locator('#publishedJobsResults').inner_text()
        # A 25 km radius from Isla Cristina includes Ayamonte and Lepe; unknown-town Huelva offers stay below, while Huelva city and Sevilla are excluded.
        page.locator('#publishedJobsRadius').select_option('25')
        page.wait_for_function("document.querySelector('#publishedJobsLocationStatus')?.textContent.includes('Ofertas cercanas a tu ubicación')", timeout=15000)
        page.wait_for_function("document.querySelector('#publishedJobsResultSummary')?.textContent.includes('Ofertas con ubicación precisa que coinciden con tus filtros: 3')", timeout=15000)
        assert page.locator('#publishedJobsResults article').count() == 5
        assert page.locator('#publishedJobsResults .job-unknown-section').count() == 1
        assert page.locator('#publishedJobsResults .job-unknown-section').evaluate('(el) => el.nextElementSibling?.textContent.includes("Operario de almacén sin municipio")')
        assert 'Isla Cristina' in page.locator('#publishedJobsResults').inner_text()
        assert 'Ayamonte' in page.locator('#publishedJobsResults').inner_text()
        assert 'Lepe' in page.locator('#publishedJobsResults').inner_text()
        assert 'Huelva capital' not in page.locator('#publishedJobsResults').inner_text()
        assert 'Sevilla' not in page.locator('#publishedJobsResults').inner_text()
        assert 'Barcelona' not in page.locator('#publishedJobsResults').inner_text()
        assert 'sin municipio específico' in page.locator('#publishedJobsResults').inner_text()
        # The map only pins precise town centres and keeps unknown-location listings off-map.
        page.route('https://tile.openstreetmap.org/**', lambda route: route.fulfill(status=200, content_type='image/png', body=base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/r9sAAAAASUVORK5CYII=')))
        page.locator('#publishedJobsMapToggle').click()
        page.wait_for_function("document.querySelector('#publishedJobsMapWrap') && !document.querySelector('#publishedJobsMapWrap').hidden && document.querySelectorAll('#publishedJobsMap .agro-map-marker').length === 3", timeout=15000)
        assert page.locator('#publishedJobsMapStatus').inner_text().find('centro aproximado') >= 0
        assert page.locator('#publishedJobsMap .agro-map-marker').count() == 3
        print('PASS: interactive map pins only precise municipality centres and omits unknown-town listings')
        # At 100 km, Huelva city is included (~34 km straight-line), but Sevilla (~120 km) is still excluded.
        page.locator('#publishedJobsRadius').select_option('100')
        page.wait_for_function("document.querySelector('#publishedJobsResultSummary')?.textContent.includes('Ofertas con ubicación precisa que coinciden con tus filtros: 4')", timeout=15000)
        assert page.locator('#publishedJobsResults article').count() == 6
        assert page.locator('#publishedJobsResults .job-unknown-section').count() == 1
        assert 'Huelva capital' in page.locator('#publishedJobsResults').inner_text()
        ordered_locations = page.locator('#publishedJobsResults article h4').all_inner_texts()
        assert ordered_locations[:4] == ['Peón agrícola de prueba', 'Operario en Ayamonte', 'Operario en Lepe', 'Operario en Huelva capital'], 'Radius results must be ordered by actual distance, not publication date: ' + str(ordered_locations)
        assert page.locator('#publishedJobsRadiusStatus').inner_text() == '', 'Internal geocoding diagnostics must not be shown to workers'
        assert 'Sevilla' not in page.locator('#publishedJobsResults').inner_text()
        assert 'Barcelona' not in page.locator('#publishedJobsResults').inner_text()
        print('PASS: radius results are sorted by distance; unknown-location offers stay below and technical diagnostics stay hidden')
        page.locator('#publishedJobsReset').click()
        page.wait_for_function("document.querySelector('#publishedJobsResultSummary')?.textContent.includes('Ofertas con ubicación precisa que coinciden con tus filtros: 19')", timeout=10000)
        assert page.locator('#publishedJobsRadius').input_value() == ''
        assert page.locator('#publishedJobsRadiusStatus').inner_text() == ''
        assert page.locator('#publishedJobsLocationStatus').inner_text() == ''
        assert 'Barcelona' in page.locator('#publishedJobsResults').inner_text()
        assert 'Madrid' in page.locator('#publishedJobsResults').inner_text()
        gps_calls_before_manual_search = page.evaluate('window.__geoCalls')
        page.locator('#publishedJobsMunicipality').fill('Madrid')
        page.locator('#publishedJobsCitySearch').click()
        page.wait_for_function("!document.querySelector('#publishedJobsCitySearch')?.disabled && document.querySelector('#publishedJobsLocationStatus')?.textContent.includes('Buscando ofertas en Madrid')", timeout=10000)
        page.wait_for_function("document.querySelector('#publishedJobsResults')?.innerText.includes('Operario en Madrid')", timeout=10000)
        assert page.locator('#publishedJobsProvince').input_value() == 'Madrid'
        assert page.locator('#publishedJobsRadius').input_value() == '', 'Manual city search must not require GPS or a radius'
        assert page.evaluate('window.__geoCalls') == gps_calls_before_manual_search, 'Manual city search must not request GPS permission'
        assert page.locator('#publishedJobsResults').inner_text().count('Operario en Madrid') == 1
        assert 'Barcelona' not in page.locator('#publishedJobsResults').inner_text()
        page.locator('#publishedJobsRadius').select_option('25')
        page.wait_for_function("document.querySelector('#publishedJobsLocationStatus')?.textContent.includes('Ofertas cercanas a tu ubicación')", timeout=10000)
        page.wait_for_function("document.querySelector('#publishedJobsResults')?.innerText.includes('Operario en Madrid')", timeout=10000)
        assert page.locator('#publishedJobsResults article').count() == 1, 'A 25 km radius from manually selected Madrid must not include other provinces'
        assert page.evaluate('window.__geoCalls') == gps_calls_before_manual_search, 'Manual-city radius must not request GPS permission'
        page.locator('#publishedJobsReset').click()
        page.wait_for_function("document.querySelector('#publishedJobsResultSummary')?.textContent.includes('Ofertas con ubicación precisa que coinciden con tus filtros: 19')", timeout=10000)
        print('PASS: manual Madrid search and 25 km radius work without GPS')

        # Saved job radar stores the chosen filters locally and detects newly matching listings.
        page.evaluate("window.Notification.requestPermission = () => Promise.resolve('denied')")
        page.locator('#publishedJobsMunicipality').fill('Madrid')
        page.locator('#publishedJobsCitySearch').click()
        page.wait_for_function("document.querySelector('#publishedJobsProvince')?.value === 'Madrid' && document.querySelector('#publishedJobsResults')?.innerText.includes('Operario en Madrid')", timeout=10000)
        page.locator('#jobRadarSaveButton').click()
        page.wait_for_function("JSON.parse(localStorage.getItem('agrodias_job_radar_v1') || 'null')?.filters?.publishedJobsMunicipality === 'Madrid'", timeout=5000)
        saved_radar = page.evaluate("JSON.parse(localStorage.getItem('agrodias_job_radar_v1'))")
        assert saved_radar['filters']['publishedJobsProvince'] == 'Madrid' and saved_radar['filters']['publishedJobsSector'] == 'all', saved_radar
        page.evaluate("""() => window.dispatchEvent(new CustomEvent('agro:job-radar-results', {
            detail: { jobs: [{ id: 'https://jobs.example.test/new-madrid-offer', title: 'Nueva oferta de prueba', url: 'https://jobs.example.test/new-madrid-offer' }] }
        }))""")
        page.wait_for_function("document.querySelector('#jobRadarSavedStatus')?.textContent.includes('1 oferta nueva')", timeout=5000)
        page.locator('#jobRadarRemoveButton').click()
        assert page.evaluate("localStorage.getItem('agrodias_job_radar_v1')") is None
        print('PASS: saved job radar stores filters, detects new matches and can be removed')

        nationwide_cities = [
            ('Madrid', 'Madrid'), ('Barcelona', 'Barcelona'), ('Valencia', 'Valencia'),
            ('Zaragoza', 'Zaragoza'), ('Bilbao', 'Bizkaia'), ('Palma', 'Illes Balears'),
            ('A Coruña', 'A Coruña'), ('Granada', 'Granada'),
            ('Santa Cruz de Tenerife', 'Santa Cruz de Tenerife'),
            ('Las Palmas de Gran Canaria', 'Las Palmas'), ('Ceuta', 'Ceuta'), ('Melilla', 'Melilla')
        ]
        for city, province in nationwide_cities:
            print(f'TESTING NATIONAL CITY: {city} / {province}', flush=True)
            page.locator('#publishedJobsMunicipality').fill(city)
            page.locator('#publishedJobsCitySearch').click()
            try:
                page.wait_for_function(
                    "(city) => !document.querySelector('#publishedJobsCitySearch')?.disabled && document.querySelector('#publishedJobsLocationStatus')?.textContent.includes('Buscando ofertas en ' + city)",
                    arg=city, timeout=10000
                )
                page.wait_for_function(
                    "([city, province]) => document.querySelector('#publishedJobsMunicipality')?.value === city && document.querySelector('#publishedJobsProvince')?.value === province",
                    arg=[city, province], timeout=10000
                )
            except Exception:
                print('CITY LOOKUP FAILURE:', city, 'province=', page.locator('#publishedJobsProvince').input_value(), 'input=', page.locator('#publishedJobsMunicipality').input_value(), 'status=', page.locator('#publishedJobsLocationStatus').inner_text(), flush=True)
                raise
            result_text = page.locator('#publishedJobsResults').inner_text()
            page.wait_for_function('(city) => document.querySelector("#publishedJobsResults")?.innerText.includes("Operario en " + city)', arg=city, timeout=10000)
            result_text = page.locator('#publishedJobsResults').inner_text()
            assert f'Operario en {city}' in result_text, f'{city}: local offers should appear'
            assert 'Operario en Madrid' not in result_text or city == 'Madrid', f'{city}: Madrid must not leak into another city search'
        print('PASS: manual city search and province resolution work across mainland, islands, Ceuta and Melilla without GPS')
        print('PASS: resetting job filters clears the previous GPS radius and restores all-Spain results')
        # Reload to clear successful translations cached on the in-memory job objects;
        # otherwise this failure-path test could reuse a prior Arabic translation.
        switch_language(page, 'es')
        page.reload(wait_until='domcontentloaded')
        page.wait_for_function("Array.from(document.querySelectorAll('#publishedJobsResults article h4')).some(el => el.textContent === 'Peón agrícola de prueba')", timeout=10000)
        def block_job_translation(route):
            query = parse_qs(urlparse(route.request.url).query).get('q', [''])[0]
            if 'Peón agrícola de prueba' in query or 'Oferta de trabajo agrícola en Huelva' in query:
                route.abort()
            else:
                route.fulfill(status=200, content_type='application/json', body='[[["Texto de prueba","texto",null,null]],null,"es"]')
        page.route("https://translate.googleapis.com/**", block_job_translation)
        switch_language(page, 'ar')
        page.wait_for_function("document.querySelector('#publishedJobsResults')?.textContent.includes('Peón agrícola de prueba')", timeout=3000)
        page.wait_for_function("document.querySelector('#publishedJobsResults')?.textContent.includes('تعذرت الترجمة')", timeout=8000)
        assert 'Peón agrícola de prueba' in page.locator('#publishedJobsResults').inner_text()
        print('PASS: job listings remain visible in Arabic when translation requests fail')
        page.unroute("https://translate.googleapis.com/**", block_job_translation)
        switch_language(page, 'es')
        # GPS failures must explain the actual browser error and allow another attempt.
        page.evaluate("""() => Object.defineProperty(navigator, 'geolocation', {configurable:true, value:{
            getCurrentPosition: (_ok, fail) => fail({code:1})
        }})""")
        page.locator('#publishedJobsLocate').click()
        page.wait_for_function("document.querySelector('#publishedJobsLocationStatus')?.textContent.includes('Has bloqueado')", timeout=3000)
        assert not page.locator('#publishedJobsLocate').is_disabled()
        page.evaluate("""() => Object.defineProperty(navigator, 'geolocation', {configurable:true, value:{
            getCurrentPosition: (_ok, fail) => fail({code:2})
        }})""")
        page.locator('#publishedJobsLocate').click()
        page.wait_for_function("document.querySelector('#publishedJobsLocationStatus')?.textContent.includes('No se pudo obtener una señal')", timeout=3000)
        page.evaluate("""() => Object.defineProperty(navigator, 'geolocation', {configurable:true, value:{
            getCurrentPosition: (_ok, fail) => fail({code:3})
        }})""")
        page.locator('#publishedJobsLocate').click()
        page.wait_for_function("document.querySelector('#publishedJobsLocationStatus')?.textContent.includes('tardó demasiado')", timeout=3000)
        print('PASS: location permission denial, unavailable signal and timeout show distinct messages and keep retry available')
        # Side-business viability must distinguish cash margin from the value of the worker's time.
        navigate(page, 'training')
        # The financial conversation must follow the selected language, including
        # messages already shown in the chat history.
        page.locator('#futureChatAnswer').fill('1400')
        page.locator('#futureChatNext').click()
        assert '¿Cuánto pagas por vivienda?' in page.locator('#futureChatQuestion').inner_text()
        switch_language(page, 'ar')
        navigate(page, 'training')
        assert page.locator('#futureChatTitle').inner_text() == 'لنرتب ميزانيتك'
        assert 'كم يبلغ دخلك الصافي الشهري؟' in page.locator('#futureChatHistory').inner_text()
        assert 'كم تدفع للسكن شهرياً؟' in page.locator('#futureChatQuestion').inner_text()
        assert page.locator('#futureChatHistory .future-chat-message.answer').count() == 1
        print('PASS: financial conversation and previous messages switch to Arabic while preserving entered values')
        switch_language(page, 'es')
        page.evaluate("localStorage.removeItem('agrodias_salary_tracker_v1')")
        page.reload(wait_until='domcontentloaded')
        page.wait_for_function("document.querySelector('#salaryMethod')?.options.length === 4", timeout=10000)
        navigate(page, 'daily')
        page.evaluate("setWorkerTab('pay')")
        page.locator('#salaryTracker').scroll_into_view_if_needed()
        assert page.locator('#salaryTracker h2').inner_text() == 'Mi salario y mis pagos'
        switch_language(page, 'ar')
        navigate(page, 'daily')
        page.evaluate("setWorkerTab('pay')")
        assert page.locator('#salaryTracker h2').inner_text() == 'حساب أجري ومستحقاتي'
        assert page.locator('#salaryMethod').locator('option').count() == 4
        switch_language(page, 'es')
        print('PASS: the four-mode salary tracker remains integrated and localized after navigation/reload')
        # Configure a day-paid profile once and record a normal day from the reminder.
        page.evaluate("localStorage.removeItem('agrodias_work_profile_v1'); localStorage.removeItem('agrodias_daily_attendance_v1'); localStorage.removeItem('agrodias_salary_tracker_v1')")
        page.reload(wait_until='domcontentloaded')
        page.wait_for_selector('#dailyWorkProfile', state='attached', timeout=10000)
        assert page.locator('#workProfileReminderTime').input_value() == '20:00', 'Daily reminder default must be 20:00'
        navigate(page, 'daily')
        page.evaluate("setWorkerTab('pay')")
        if page.locator('#workProfileForm').is_hidden():
            page.locator('#workProfileEdit').click()
        page.locator('input[name="workProfileMethod"][value="day"]').check()
        page.locator('#workProfileCompany').fill('Finca de prueba')
        page.locator('#workProfileDailyRate').fill('45')
        page.locator('#workProfileHours').fill('7.5')
        page.locator('#workProfileCycle').select_option('fortnight')
        page.locator('#workProfileSave').click()
        assert page.locator('#salaryReminderBox').is_hidden(), 'Only one reminder control should be shown'
        assert page.evaluate("JSON.parse(localStorage.getItem('agrodias_work_profile_v1')).cycle") == 'fortnight'
        page.evaluate("window.dispatchEvent(new CustomEvent('agro:daily-reminder'))")
        page.locator('#dailyWorkPrompt').wait_for(state='visible')
        page.locator('#dailyWorkPromptBody button').filter(has_text='Sí, he trabajado').click()
        page.locator('#dailyWorkPromptBody button').filter(has_text='jornada habitual').click()
        page.wait_for_function("JSON.parse(localStorage.getItem('agrodias_salary_tracker_v1')).days.length === 1")
        day_record = page.evaluate("JSON.parse(localStorage.getItem('agrodias_salary_tracker_v1')).days[0]")
        assert day_record['method'] == 'day' and day_record['total'] == 45 and day_record['hours'] == 7.5, day_record
        page.wait_for_function("JSON.parse(localStorage.getItem('agrodias_daily_log_v1')).some(x => x.date === new Date().toLocaleDateString('en-CA') && x.worked === true && x.amount === 45)")
        print('PASS: daily reminder records a full day with saved pay and hours')
        # Reconfigure the same tracker for piece-rate work without creating a separate log.
        page.evaluate("localStorage.removeItem('agrodias_salary_tracker_v1'); localStorage.removeItem('agrodias_daily_attendance_v1')")
        page.reload(wait_until='domcontentloaded')
        page.wait_for_selector('#dailyWorkProfile', state='attached', timeout=10000)
        navigate(page, 'daily')
        page.evaluate("setWorkerTab('pay')")
        page.locator('#workProfileEdit').click()
        page.locator('input[name="workProfileMethod"][value="box"]').check()
        page.locator('#workProfileBoxRate').fill('1.2')
        page.locator('#workProfileCycle').select_option('month')
        page.locator('#workProfileSave').click()
        page.evaluate("window.dispatchEvent(new CustomEvent('agro:daily-reminder'))")
        page.locator('#dailyWorkPrompt').wait_for(state='visible')
        page.locator('#dailyWorkPromptBody button').filter(has_text='Sí, he trabajado').click()
        page.locator('#dailyWorkBoxes').fill('35')
        page.locator('#dailyWorkPromptBody button').filter(has_text='Guardar cajas').click()
        page.wait_for_function("JSON.parse(localStorage.getItem('agrodias_salary_tracker_v1')).days.length === 1")
        box_record = page.evaluate("JSON.parse(localStorage.getItem('agrodias_salary_tracker_v1')).days[0]")
        assert box_record['method'] == 'box' and box_record['quantity'] == 35 and box_record['total'] == 42, box_record
        assert box_record['hours'] == 0, box_record
        page.wait_for_function("JSON.parse(localStorage.getItem('agrodias_daily_log_v1')).some(x => x.date === new Date().toLocaleDateString('en-CA') && x.worked === true && x.amount === 42 && x.note.includes('35'))")
        assert page.evaluate("JSON.parse(localStorage.getItem('agrodias_daily_log_v1')).find(x => x.date === new Date().toLocaleDateString('en-CA')).hours") == '', 'Box work must not invent hours'
        assert page.evaluate("JSON.parse(localStorage.getItem('agrodias_work_profile_v1')).cycle") == 'month'
        assert page.locator('#salaryOvertimeWrap').is_hidden() and page.locator('#salaryOvertimeFactorWrap').is_hidden()
        print('PASS: box reminder records quantity multiplied by the saved unit rate and syncs the daily work log')
        # A no-work answer updates attendance history without adding wages or work hours.
        page.evaluate("localStorage.removeItem('agrodias_salary_tracker_v1'); localStorage.removeItem('agrodias_daily_log_v1'); localStorage.removeItem('agrodias_daily_attendance_v1')")
        page.reload(wait_until='domcontentloaded')
        page.wait_for_selector('#dailyWorkProfile', state='attached', timeout=10000)
        navigate(page, 'daily')
        page.evaluate("setWorkerTab('pay')")
        page.evaluate("window.dispatchEvent(new CustomEvent('agro:daily-reminder'))")
        page.locator('#dailyWorkPrompt').wait_for(state='visible')
        page.locator('#dailyWorkPromptBody button').filter(has_text='No he trabajado').click()
        page.wait_for_function("JSON.parse(localStorage.getItem('agrodias_daily_log_v1')).some(x => x.date === new Date().toLocaleDateString('en-CA') && x.worked === false && x.amount === '')")
        print('PASS: no-work reminder records attendance without counting wages or workdays')
        navigate(page, 'training')
        # Advanced legacy tools are intentionally collapsed; open them before
        # testing their calculator fields. open them before
        # testing their calculator fields.
        page.locator('#futureAdvanced').evaluate('(el) => el.open = true')
        page.locator('#futureStartupCost').fill('60')
        page.locator('#futureCharge').fill('25')
        page.locator('#futureVariableCost').fill('5')
        page.locator('#futureHoursPerService').fill('')
        page.locator('#futureHourlyValue').fill('')
        page.locator('#futureCheckViability').click()
        unvalued = page.locator('#futureViabilityResult').inner_text()
        assert 'Aún no has indicado el valor de tu tiempo' in unvalued and 'Añade las horas y el valor de tu hora para calcular este dato' in unvalued, unvalued
        assert page.evaluate("JSON.parse(localStorage.getItem('agrodias_future_plan_v1')).timeValued") is False
        assert 'Siguiente paso' in unvalued and 'El servicio deja margen en efectivo' in unvalued, unvalued
        page.locator('#futureHoursPerService').fill('2')
        page.locator('#futureHourlyValue').fill('10')
        page.locator('#futureAsked').fill('5')
        page.locator('#futureInterested').fill('2')
        page.locator('#futureCheckViability').click()
        viability = page.locator('#futureViabilityResult').inner_text()
        assert __import__('re').search(r'20[,.]00\s*€', viability) and __import__('re').search(r'0[,.]00\s*€', viability), viability
        assert '3' in viability and 'Siguiente paso' in viability and 'El servicio deja margen en efectivo' in viability, viability
        assert page.evaluate("JSON.parse(localStorage.getItem('agrodias_future_plan_v1')).hoursPerService") == 2
        assert page.evaluate("JSON.parse(localStorage.getItem('agrodias_future_plan_v1')).timeValued") is True
        print('PASS: side-business calculator separates cash break-even from economic margin after valuing time')
        # Open the worker's daily-log page before interacting with its form.
        navigate(page, 'daily')
        page.locator('#dailyWorkLog').scroll_into_view_if_needed()
        # Daily log now summarizes both entries and recorded hours for the current week.
        pending_style = page.locator('#dailyPendingAmount').evaluate("el => ({color:getComputedStyle(el).color,weight:getComputedStyle(el).fontWeight,size:parseFloat(getComputedStyle(el).fontSize),background:getComputedStyle(el.parentElement).backgroundColor})")
        assert pending_style['color'] == 'rgb(7, 91, 61)' and pending_style['weight'] == '900' and pending_style['size'] >= 27, pending_style
        assert pending_style['background'] == 'rgb(237, 244, 239)', pending_style
        print('PASS: pending payment estimate is visually prominent and high-contrast')
        page.locator('#dailyCompany').fill('Finca de prueba')
        page.locator('#dailyHours').fill('7.5')
        page.locator('#dailyLogForm').locator('button[type="submit"]').click()
        assert '7,5 horas anotadas' in page.locator('#dailyWeekCount').inner_text(), page.locator('#dailyWeekCount').inner_text()
        assert '1 registro esta semana' in page.locator('#dailyWeekCount').inner_text(), page.locator('#dailyWeekCount').inner_text()
        page.locator('#dailyLogList button').filter(has_text='Editar').click()
        assert page.locator('#dailyHours').input_value() == '7.5'
        page.locator('#dailyHours').fill('8')
        page.locator('#dailyLogForm').locator('button[type="submit"]').click()
        assert page.evaluate('dailyEntries.length') == 1, 'Editing must update the existing entry, not create a duplicate'
        assert '8 horas anotadas' in page.locator('#dailyWeekCount').inner_text(), page.locator('#dailyWeekCount').inner_text()
        page.locator('#dailyLogList button').filter(has_text='Editar').click()
        page.locator('#dailyLogList button').filter(has_text='Eliminar').click()
        assert page.evaluate('dailyEntries.length') == 0, 'Deleting the edited entry must remove it'
        assert page.evaluate('dailyEditingId') is None, 'Deleting the edited entry must exit edit mode'
        assert page.locator('#dailyCompany').input_value() == '', 'Deleting the edited entry must clear stale form data'
        assert 'se eliminó' in page.locator('#dailyLogStatus').inner_text()
        print('PASS: deleting the entry currently being edited clears the form and edit state')
        # The monthly-entry form remains an optional details panel inside My records.
        assert page.locator('#workerTabDays #workJourney').count() == 1
        assert page.locator('#workerTabCompanies #workRecordsDetails').count() == 1
        assert page.locator('#workerTabDays #auditHistory').count() == 1
        page.locator('#openMonthlyRecord').click()
        assert page.locator('#workerTabButtonCompanies').get_attribute('aria-selected') == 'true'
        assert page.locator('#workRecordsDetails').evaluate('(el) => el.open')
        assert page.locator('#entryForm').is_visible()
        assert page.locator('#company').evaluate('(el) => document.activeElement === el')
        page.locator('#workRecordsDetails > summary').click()
        print('PASS: monthly records, guided journey and audit history are grouped in My records')
        print('PASS: daily work log can edit an existing entry without creating a duplicate')
        print('PASS: jobs location button detects Isla Cristina and selects Huelva automatically')
        print('PASS: nationwide jobs published today are prominent and source diagnostics are collapsed')
        # Guided work journey is part of the records view and opens the actual document reader.
        navigate(page, 'daily')
        page.locator('#agroBackButton').click()
        journey_titles = {
            'es':'Mi historia laboral, paso a paso',
            'ar':'قصتي المهنية خطوة بخطوة',
            'en':'My work story, step by step',
            'fr':'Mon parcours professionnel, étape par étape'
        }
        for lang, expected_title in journey_titles.items():
            if lang != 'es':
                switch_language(page, lang)
            page.wait_for_function('(expected) => document.querySelector("#workJourneyTitle")?.textContent === expected', arg=expected_title, timeout=8000)
        switch_language(page, 'es')
        page.wait_for_function('document.querySelector("#workJourneyTitle")?.textContent === "Mi historia laboral, paso a paso"', timeout=8000)
        navigate(page, 'daily')
        page.locator('[data-journey-target="understandDocument"]').click()
        assert page.locator('#agroPageDocuments').evaluate('(el) => !el.hidden')
        page.wait_for_function("document.querySelector('#pdfReaderDetails')?.open === true && !document.querySelector('#agroPageDocuments')?.hidden", timeout=3000)
        assert page.locator('#pdfReader').is_visible()
        assert page.locator('#understandDocument').is_visible()
        # Active navigation tab stays visible when a later destination is selected on mobile.
        navigate(page, 'training')
        assert page.locator('#agroPageTraining').evaluate('(el) => !el.hidden')
        assert page.locator('[data-nav="training"]').get_attribute('aria-current') == 'page'
        page.wait_for_function("(() => { const el=document.querySelector('[data-nav=training]'); if(!el)return false; const s=getComputedStyle(el); return s.backgroundColor==='rgb(23, 62, 50)' && s.color==='rgb(255, 255, 255)'; })()", timeout=3000)
        active_nav_colors = page.locator('[data-nav="training"]').evaluate('(el) => ({bg:getComputedStyle(el).backgroundColor, color:getComputedStyle(el).color})')
        assert active_nav_colors['bg'] == 'rgb(23, 62, 50)' and active_nav_colors['color'] == 'rgb(255, 255, 255)', active_nav_colors
        nav_visibility = page.locator('[data-nav="training"]').evaluate("""el => {
            const nav = el.closest('nav');
            const item = el.getBoundingClientRect();
            const bar = nav.getBoundingClientRect();
            return item.left >= bar.left - 1 && item.right <= bar.right + 1;
        }""")
        assert nav_visibility, 'Selected navigation tab should scroll into the visible horizontal area'
        navigate(page, 'training')
        # Future plan lives in the future/training workspace.
        navigate(page, 'training')
        assert page.locator('#futurePlan').is_visible()
        # Calculate a savings target, record a contribution and persist locally.
        page.locator('#futureGoalAmount').fill('200')
        page.locator('#futureGoalMonths').select_option('6')
        page.locator('#futureSavedAmount').fill('0')
        page.locator('#futureMonthlySave').fill('40')
        page.locator('#futureSavePlan').click()
        assert '33.33 €' in page.locator('#futurePlanResult').inner_text()
        assert '40.00 €' in page.locator('#futurePlanResult').inner_text()
        assert '5 meses' in page.locator('#futurePlanResult').inner_text()
        assert 'Meses que quedan: 6' in page.locator('#futurePlanResult').inner_text()
        page.locator('#futureAddSavings').click()
        assert '40.00 €' in page.locator('#futurePlanResult').inner_text()
        assert '4 meses' in page.locator('#futurePlanResult').inner_text()
        assert 'Meses que quedan: 6' in page.locator('#futurePlanResult').inner_text()
        page.locator('#futureAddSavings').click()
        assert '40.00 €' in page.locator('#futurePlanResult').inner_text()
        page.locator('#futureSkill').select_option('clean')
        page.locator('#futureTime').select_option('3')
        page.locator('#futureProjectBudget').select_option('150')
        page.locator('#futureSavePlan').click()
        assert 'Limpieza básica de interiores' in page.locator('#futureIdeas').inner_text()
        evidence = page.locator('#futureMarketEvidence')
        assert evidence.is_visible()
        assert 'Lavadero Ronda Norte' in evidence.inner_text()
        assert '85' in evidence.inner_text() and '110' in evidence.inner_text()
        assert evidence.locator('a[href="https://saboritcb.es/lavadero-ronda-norte/"]').count() == 1
        page.locator('#futureTime').select_option('1')
        page.locator('#futureSavePlan').click()
        assert 'Venta de objetos propios usados' in page.locator('#futureIdeas').inner_text()
        assert 'Limpieza básica de interiores' not in page.locator('#futureIdeas').inner_text()
        for field in ['futureStartupCost','futureCharge','futureVariableCost','futureHoursPerService','futureHourlyValue','futureAsked','futureInterested']:
            page.locator('#' + field).fill('')
        page.locator('#futureCheckViability').click()
        page.wait_for_function("document.querySelector('#toast')?.textContent.includes('Completa el coste inicial')", timeout=3000)
        page.locator('#futureStartupCost').fill('60')
        page.locator('#futureCharge').fill('25')
        page.locator('#futureVariableCost').fill('5')
        page.locator('#futureHoursPerService').fill('2')
        page.locator('#futureCheckViability').click()
        page.wait_for_function("document.querySelector('#toast')?.textContent.includes('Si indicas horas')", timeout=3000)
        page.locator('#futureHourlyValue').fill('10')
        page.locator('#futureHoursPerService').fill('')
        page.locator('#futureCheckViability').click()
        page.wait_for_function("document.querySelector('#toast')?.textContent.includes('indica también el valor de tu hora')", timeout=3000)
        page.locator('#futureHoursPerService').fill('2')
        page.locator('#futureAsked').fill('5')
        page.locator('#futureCheckViability').click()
        page.wait_for_function("document.querySelector('#toast')?.textContent.includes('completa las dos cantidades')", timeout=3000)
        page.locator('#futureInterested').fill('2')
        page.locator('#futureCheckViability').click()
        viability = page.locator('#futureViabilityResult').inner_text()
        assert '20.00 €' in viability, viability
        assert '3' in viability and '2/5' in viability, viability
        assert page.locator('#futureViabilityResult .compare-grid .compare-item').count() == 6
        assert 'Valor de tu tiempo por servicio' in viability
        assert '20.00 €' in page.locator('#futureViabilityResult .compare-item').nth(2).inner_text()
        assert '0.00 €' in page.locator('#futureViabilityResult .compare-item').nth(3).inner_text()
        assert 'No has incluido el valor de tu tiempo' not in viability
        page.locator('#futureMarketLocation').fill('Isla Cristina, Huelva')
        page.evaluate("window.open = (url) => { window.__marketSearchUrl = url; return null; }")
        page.locator('#futureSearchLocal').click()
        assert 'google.com/maps/search' in page.evaluate('window.__marketSearchUrl')
        assert 'Isla%20Cristina' in page.evaluate('window.__marketSearchUrl')
        page.locator('#futureSearchPrices').click()
        assert 'google.com/search?q=' in page.evaluate('window.__marketSearchUrl')
        page.reload(wait_until='domcontentloaded')
        page.wait_for_function("document.querySelector('#futureViabilityResult')?.textContent.includes('20.00 €')", timeout=8000)
        # After reload the app may retain an inner route; inspect persisted DOM values
        # without requiring their containing card to be visible on that route.
        restored_viability = page.locator('#futureViabilityResult').text_content() or ''
        assert '20.00 €' in restored_viability, 'Saved viability result did not restore: ' + restored_viability
        assert page.locator('#futureMarketLocation').input_value() == 'Isla Cristina, Huelva'
        page.reload(wait_until='domcontentloaded')
        page.wait_for_function("document.querySelector('#futureSavedAmount')?.value === '40'")
        restored_plan = page.locator('#futurePlanResult').text_content() or ''
        assert '40.00 €' in restored_plan, 'Saved future plan did not restore: ' + restored_plan
        page.locator('#agroBackButton').click()
        switch_language(page, 'ar')
        assert page.locator('#futurePlanTitle').inner_text() == 'مستقبلي: خطوات صغيرة وأهداف كبيرة'
        switch_language(page, 'es')
        # Return to the worker workspace for document reading.
        navigate(page, 'documents')
        # One optional source must still produce a useful, cautious report.
        page.locator('#compareVidaFile').set_input_files({
            'name': 'vida-laboral-demo.pdf',
            'mimeType': 'application/pdf',
            'buffer': vida_pdf
        })
        page.locator('#runDocumentComparison').click()
        page.wait_for_function(
            "document.querySelector('#comparisonResults')?.innerText.trim().length > 0 || (document.querySelector('#comparisonStatus')?.innerText.trim().length > 0 && !document.querySelector('#comparisonStatus').innerText.includes('Leyendo'))",
            timeout=10000
        )
        single_report = page.locator('#comparisonResults').inner_text()
        assert 'EMPRESA DEMO' in single_report and '15' in single_report, single_report
        assert 'Días computados en esta situación' in single_report, single_report
        assert 'Has subido un documento' in single_report, single_report
        assert 'no demuestra por sí sola jornadas agrícolas' in single_report, single_report
        page.locator('#clearDocumentComparison').click()
        # A Jornadas Reales PDF alone must expose its month/day evidence without
        # pretending that a Vida Laboral or payslip was supplied.
        page.locator('#compareJornadasFile').set_input_files({
            'name': 'jornadas-reales-demo.pdf',
            'mimeType': 'application/pdf',
            'buffer': jornadas_pdf
        })
        page.locator('#runDocumentComparison').click()
        page.wait_for_function("document.querySelector('#comparisonResults')?.innerText.includes('enero')")
        jornadas_report = page.locator('#comparisonResults').inner_text()
        assert 'FINCA PRUEBA SL' in jornadas_report and '1, 2, 3, 4' in jornadas_report, jornadas_report
        assert 'Has subido un documento' in jornadas_report, jornadas_report
        assert 'Jornadas Reales' in jornadas_report, jornadas_report
        assert page.locator('#saveJornadasToHistory').is_visible(), jornadas_report
        assert 'Vida Laboral' not in jornadas_report, jornadas_report
        page.locator('#clearDocumentComparison').click()
        # A payslip alone must show candidate financial values, not invent days
        # or offer to save an Importass monthly statement.
        page.locator('#compareNominaFile').set_input_files({
            'name': 'nomina-demo.pdf',
            'mimeType': 'application/pdf',
            'buffer': payslip_pdf
        })
        page.locator('#runDocumentComparison').click()
        try:
            page.wait_for_function(
                "document.querySelector('#comparisonStatus')?.innerText.includes('Análisis terminado') || document.querySelector('#comparisonStatus')?.innerText.includes('No se pudo analizar')",
                timeout=15000
            )
        except Exception:
            print('PAYSLIP DEBUG status:', page.locator('#comparisonStatus').inner_text())
            print('PAYSLIP DEBUG results:', page.locator('#comparisonResults').inner_text())
            raise
        payroll_report = page.locator('#comparisonResults').inner_text()
        assert '1234.56' in payroll_report, 'Payslip values missing: ' + payroll_report
        assert '1100.00' in payroll_report and 'Datos económicos de nómina' in payroll_report, payroll_report
        assert 'Has subido un documento' in payroll_report, payroll_report
        assert 'Guardar días en mi historial' not in payroll_report, payroll_report
        assert 'Vida Laboral' not in payroll_report and 'Jornadas Reales' not in payroll_report, payroll_report
        page.locator('#clearDocumentComparison').click()
        # Understand-a-document: PDF text extraction is local; translation requires explicit consent.
        page.locator('#startDocumentAnalysis').click()
        page.locator('#understandRun').wait_for(state='visible', timeout=10000)
        page.locator('#understandFile').set_input_files({
            'name': 'understand.pdf',
            'mimeType': 'application/pdf',
            "buffer": base64.b64decode(pdf_b64)
        })
        page.locator('#understandRun').click()
        try:
            page.wait_for_function("document.querySelector('#understandSummaryText')?.textContent.includes('AgroDias PDF prueba')", timeout=10000)
        except Exception:
            print('UNDERSTAND DEBUG status:', page.locator('#understandStatus').inner_text())
            print('UNDERSTAND DEBUG summary:', page.locator('#understandSummaryText').inner_text())
            print('UNDERSTAND DEBUG errors:', errors)
            print('UNDERSTAND DEBUG exception:', page.evaluate('window.__agroUnderstandError || null'))
            raise
        assert page.locator('#understandSummary').is_visible()
        findings = page.locator('#understandFindingsText').inner_text()
        assert '31/12/2026' in findings, findings
        assert '125,50 EUR' in findings, findings
        assert 'Presentar antes' in findings, findings
        page.locator('#understandQuestion').fill('¿Qué debo hacer?')
        page.locator('#understandAskButton').click()
        assert 'Presentar antes' in page.locator('#understandAnswer').inner_text()
        page.locator('#understandQuestion').fill('¿Quién me envió este documento?')
        page.locator('#understandAskButton').click()
        assert 'No encuentro una respuesta explícita' in page.locator('#understandAnswer').inner_text()

        page.locator('#understandConsent').check()
        switch_language(page, 'ar')
        page.wait_for_function("document.querySelector('#understandSummaryText')?.textContent.includes('وثيقة تجريبية')", timeout=10000)
        assert 'افهم وثيقتك' in page.locator('#understandTitle').inner_text()
        switch_language(page, 'es')
        page.wait_for_function("document.documentElement.lang === 'es'")

        print('LAYOUT_SHIFT_AUDIT_FULL', json.dumps(page.evaluate("""() => ({entries:window.__agroLayoutShifts||[],total:(window.__agroLayoutShifts||[]).reduce((sum,item)=>sum+item.value,0),observer_error:window.__agroLayoutShiftObserverError||null})""")))
        # Verify the real service worker installs, controls a page, and serves
        # a precached public guide after the browser goes offline.
        pwa_context = browser.new_context(viewport={'width':390,'height':844}, service_workers='allow')
        try:
            pwa_page = pwa_context.new_page()
            pwa_page.goto(origin + '/index.html', wait_until='domcontentloaded')
            # Wait for the worker to finish activation, not merely to acquire an active/activating slot.
            pwa_page.wait_for_function("navigator.serviceWorker.getRegistrations().then(items => items.some(item => item.active && item.active.state === 'activated'))", timeout=15000)
            pwa_page.reload(wait_until='domcontentloaded')
            print('PWA_DIAGNOSTIC', json.dumps(pwa_page.evaluate("""async () => ({url:location.href,controller:!!navigator.serviceWorker.controller,controllerScript:navigator.serviceWorker.controller?.scriptURL||null,registrations:await navigator.serviceWorker.getRegistrations().then(items=>items.map(reg=>({scope:reg.scope,active:reg.active?.state||null,activeScript:reg.active?.scriptURL||null,waiting:reg.waiting?.state||null,installing:reg.installing?.state||null}))),swFetch:await fetch('/sw.js').then(r=>({status:r.status,type:r.headers.get('content-type')})).catch(e=>({error:String(e)}))})""")))
            pwa_page.wait_for_function("!!navigator.serviceWorker.controller", timeout=15000)
            # Simulate a later service-worker controller replacement (not first install).
            assert pwa_page.locator('#appUpdateNotice').count() == 0
            # The real first controllerchange has already occurred by the time
            # wait_for_function sees a controller; one synthetic event now models replacement.
            pwa_page.evaluate("navigator.serviceWorker.dispatchEvent(new Event('controllerchange'))")
            notice = pwa_page.locator('#appUpdateNotice')
            notice.wait_for(state='visible', timeout=3000)
            assert 'Hay una nueva versión de AgroDías lista.' in notice.inner_text()
            update_button = notice.get_by_role('button', name='Actualizar')
            assert update_button.is_visible()
            update_button.click()
            pwa_page.wait_for_load_state('domcontentloaded', timeout=10000)
            assert pwa_page.locator('#appUpdateNotice').count() == 0, 'notice should clear after reload'
            print('PASS: update notice stays hidden on first install, appears after controller replacement, and reloads')
            pwa_context.set_offline(True)
            offline_page = pwa_context.new_page()
            offline_response = offline_page.goto(origin + '/registro-jornadas-trabajo/', wait_until='domcontentloaded', timeout=10000)
            assert offline_response and offline_response.ok, 'cached guide did not load offline'
            assert 'jornada' in offline_page.title().lower() or 'trabajo' in offline_page.locator('body').inner_text().lower()
            overtime_offline = offline_page.goto(origin + '/calcular-horas-extra-no-pagadas-espana/', wait_until='domcontentloaded', timeout=10000)
            assert overtime_offline and overtime_offline.ok, 'overtime calculator was not precached for offline use'
            assert 'horas extra' in offline_page.title().lower()
            print('PASS: service worker controls the app and a precached work guide opens offline')
        finally:
            pwa_context.set_offline(False)
            pwa_context.close()

        navigate(page, 'jobs')
        page.wait_for_function("Array.from(document.querySelectorAll('#publishedJobsResults article h4')).some(el => el.textContent === 'Peón agrícola de prueba')", timeout=10000)
        assert not page.locator('#publishedJobsAdvancedFilters').evaluate('(el) => el.open')
        assert page.locator('#publishedJobsQuery').is_visible()
        assert page.locator('#publishedJobsMunicipality').is_visible()
        assert page.locator('#publishedJobsProvince option').count() == 53
        assert page.locator('#publishedJobsProvince option').filter(has_text='Madrid').count() == 1
        assert page.locator('#publishedJobsProvince option').filter(has_text='Barcelona').count() == 1
        if not page.locator('#publishedJobsAdvancedFilters').evaluate('(el) => el.open'):
            page.locator('#publishedJobsAdvancedFilters > summary').click()
        page.locator('#publishedJobsSector').select_option('agri')
        page.locator('#publishedJobsProvince').select_option(label='Huelva')
        page.locator('#publishedJobsApply').click()
        assert page.locator('#publishedJobsResults article h4').count() == 1
        assert 'Ofertas con ubicación precisa que coinciden con tus filtros: 1' in page.locator('#publishedJobsResultSummary').inner_text()
        page.locator('#publishedJobsQuery').fill('Isla Cristina')
        page.locator('#publishedJobsApply').click()
        assert page.locator('#publishedJobsResults article h4').count() == 1
        assert 'Ofertas con ubicación precisa que coinciden con tus filtros: 1' in page.locator('#publishedJobsResultSummary').inner_text()
        page.locator('#publishedJobsQuery').fill('Moguer')
        page.locator('#publishedJobsApply').click()
        assert page.locator('#publishedJobsResults article h4').count() == 0
        assert 'Ofertas con ubicación precisa que coinciden con tus filtros: 0' in page.locator('#publishedJobsResultSummary').inner_text()
        page.locator('#publishedJobsQuery').fill('')
        page.locator('#publishedJobsApply').click()
        assert 'Ofertas con ubicación precisa:' in page.locator('#publishedJobsStatus').text_content()
        assert 'Fuentes omitidas o no disponibles: 2' in page.locator('#publishedJobsStatus').text_content()
        page.locator('#publishedJobsDiagnostics > summary').click()
        page.locator('#publishedJobsFailureDetails > summary').click()
        assert 'Varias categorías RSS pueden compartir un mismo servidor' in page.locator('#publishedJobsFailureNote').inner_text()
        page.locator('#publishedJobsSkippedDetails > summary').click()
        skipped_text = page.locator('#publishedJobsSkippedList').inner_text()
        assert 'SNE regional portal · Canarias' in skipped_text and 'SNE regional portal · Andalucía' in skipped_text
        switch_language(page, 'ar')
        assert 'مصادر تم تجاوزها أو تعذر الوصول إليها: 2' in page.locator('#publishedJobsStatus').text_content()
        assert 'عرض المصادر التي تم تجاوزها (2)' in page.locator('#publishedJobsSkippedSummary').inner_text()
        assert 'قد تشترك عدة فئات RSS في خادم واحد' in page.locator('#publishedJobsFailureNote').inner_text()
        page.wait_for_function("document.querySelector('#publishedJobsResults article h4')?.textContent === 'عامل زراعي تجريبي'", timeout=10000)
        assert page.locator('#publishedJobsResults article .job-description').inner_text() == "عرض عمل زراعي في هويلفا."
        switch_language(page, 'en')
        page.wait_for_function("document.querySelector('#publishedJobsResults article h4')?.textContent === 'Test agricultural worker'", timeout=10000)
        assert page.locator('#publishedJobsResults article .job-description').inner_text() == "Agricultural job offer in Huelva."
        switch_language(page, 'fr')
        page.wait_for_function("document.querySelector('#publishedJobsResults article h4')?.textContent === 'Ouvrier agricole de test'", timeout=10000)
        assert page.locator('#publishedJobsResults article .job-description').inner_text() == "Offre d’emploi agricole à Huelva."
        switch_language(page, 'ar')
        try:
            page.wait_for_function("document.documentElement.dir === 'rtl'", timeout=3000)
        except Exception:
            print('DEBUG language:', page.locator('#language').input_value())
            print('DEBUG html lang/dir:', page.locator('html').evaluate("(e)=>({lang:e.lang,dir:e.dir})"))
            print('DEBUG JS errors:', errors)
            raise
        assert page.locator('#agroInnerTopbar [data-lang="ar"]').get_attribute('aria-pressed') == 'true'
        page.locator('#agroBackButton').click()
        assert 'أيام عملك ووثائقك بوضوح أكبر.' in page.locator('body').inner_text()
        nav_labels = [page.locator(f'[data-nav="{key}"] span').text_content().strip() for key in ['home','worker','documents','jobs','training']]
        assert nav_labels == ['الرئيسية','عملي وأجري','الوثائق والمستندات','العمل والوظائف','التكوين والتدريب'], ('Arabic navigation labels', nav_labels, page.locator('#language').input_value(), page.locator('html').evaluate('(e)=>({lang:e.lang,dir:e.dir})'), errors, page.evaluate("({render:typeof renderAgroNavigation,page:typeof applyAgroPageLanguage,nav:document.querySelector('#mainNavigation')?.innerText,labels:[...document.querySelectorAll('#mainNavigation [data-nav] span')].map(e=>e.innerText)})"))
        assert page.locator('#mainNavigation').get_attribute('aria-label') == 'التنقل الرئيسي'
        assert 'أربع لغات' in page.locator('[data-i18n="trust3"]').inner_text()
        arabic_dims = page.evaluate('({client:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth})')
        assert arabic_dims['client'] == arabic_dims['scroll'], arabic_dims
        page.reload(wait_until='domcontentloaded')
        page.wait_for_function("document.documentElement.lang === 'ar' && document.documentElement.dir === 'rtl'")
        assert page.locator('[data-nav="home"] span').inner_text() == 'الرئيسية'
        switch_language(page, 'en')
        page.wait_for_function("document.documentElement.lang === 'en' && document.documentElement.dir === 'ltr'")
        assert page.locator('.language-switch [data-lang="en"]').get_attribute('aria-pressed') == 'true'
        language_button_rows = page.locator('.hero-controls .language-switch [data-lang]').evaluate_all("(items) => items.map(el => Math.round(el.getBoundingClientRect().top))")
        assert len(language_button_rows) == 4 and max(language_button_rows) - min(language_button_rows) <= 2, language_button_rows
        assert 'Your workdays and documents, made clearer.' in page.locator('body').inner_text()
        assert [page.locator(f'[data-nav="{key}"] span').inner_text() for key in ['home','worker','documents','jobs','training']] == ['Home','My work','My documents','Jobs','My career']
        assert page.locator('#mainNavigation').get_attribute('aria-label') == 'Main navigation'
        assert 'Four languages' in page.locator('[data-i18n="trust3"]').inner_text()
        switch_language(page, 'fr')
        page.wait_for_function("document.documentElement.lang === 'fr' && document.documentElement.dir === 'ltr'")
        assert page.locator('.language-switch [data-lang="fr"]').get_attribute('aria-pressed') == 'true'
        assert 'Vos journées et vos documents, en toute clarté.' in page.locator('body').inner_text()
        assert [page.locator(f'[data-nav="{key}"] span').inner_text() for key in ['home','worker','documents','jobs','training']] == ['Accueil','Mon travail','Mes documents','Emploi','Mon avenir professionnel']
        assert page.locator('#mainNavigation').get_attribute('aria-label') == 'Navigation principale'
        assert 'Quatre langues' in page.locator('[data-i18n="trust3"]').inner_text()
        switch_language(page, 'es')
        page.wait_for_function("document.documentElement.lang === 'es' && document.documentElement.dir === 'ltr'")
        assert 'Tus jornadas, tus documentos, más claridad.' in page.locator('body').inner_text()
        assert [page.locator(f'[data-nav="{key}"] span').inner_text() for key in ['home','worker','documents','jobs','training']] == ['Inicio','Mi trabajo','Mis documentos','Empleo','Mi futuro laboral']
        assert page.locator('#mainNavigation').get_attribute('aria-label') == 'Navegación principal'
        assert 'Cuatro idiomas' in page.locator('[data-i18n="trust3"]').inner_text()

        # Verify that the main content inside every section changes language,
        # not only the navigation labels and home headline.
        page_labels = {
            'es': {'daily':'Mi registro de hoy','worker':'Calculadora de pago por producción','documents':'Comparar mis documentos','benefits':'Orientador de ayudas agrarias','jobs':'Ofertas de empleo en España: publicadas y sin fecha indicada','training':'Busca formación profesional en toda España'},
            'ar': {'daily':'سجلّي اليومي','worker':'حاسبة الأجر حسب الإنتاج','documents':'قارن وثائقي','benefits':'موجّه الإعانات الزراعية','jobs':'عروض العمل في إسبانيا: بتاريخ نشر أو دون تاريخ','training':'ابحث عن التكوين المهني في جميع أنحاء إسبانيا'},
            'en': {'daily':'My daily work log','worker':'Production-based pay calculator','documents':'Compare my documents','benefits':'Agricultural benefits','jobs':'Jobs in Spain: dated and undated listings','training':'Find vocational training across Spain'},
            'fr': {'daily':'Mon journal quotidien','worker':'Calculateur de rémunération à la production','documents':'Comparer mes documents','benefits':'Aides agricoles','jobs':'Offres d’emploi en Espagne : datées ou sans date indiquée','training':'Trouvez une formation professionnelle dans toute l’Espagne'},
        }
        page_selectors = {
            'daily':'#workerTabDays #dailyWorkLog h2',
            'worker':'#agroPageWorker #productionPayCalculator [data-i18n="productionTitle"]',
            'documents':'#agroPageDocuments #documentCompare [data-i18n="compare"]',
            'benefits':'#workerTabBenefits #benefitPrecheck [data-i18n="benefitTitle"]',
            'jobs':'#publishedJobsPanel #publishedJobsTitle',
            'training':'#agroPageTraining #trainingFinder [data-training="title"]',
        }
        for lang, labels in page_labels.items():
            switch_language(page, lang)
            page.wait_for_function('(lang) => document.documentElement.lang === lang', arg=lang)
            for section, expected in labels.items():
                navigate(page, section)
                assert (page.locator(page_selectors[section]).text_content() or '').strip() == expected, (lang, section, page.locator(page_selectors[section]).text_content())
            missing_translation_keys = page.evaluate("""(lang) => {
                const keys = new Set([...document.querySelectorAll('[data-i18n], [data-i18n-placeholder]')]
                    .map(el => el.dataset.i18n || el.dataset.i18nPlaceholder));
                return [...keys].filter(key => !Object.prototype.hasOwnProperty.call(words[lang] || {}, key));
            }""", lang)
            assert not missing_translation_keys, (lang, missing_translation_keys)

        # The unified worker hub keeps each existing tool in one tab and routes legacy entries correctly.
        navigate(page, 'daily')
        assert not page.locator('#workerTabDays').is_hidden()
        assert page.locator('#workerTabDays #dailyWorkLog').count() == 1
        assert page.locator('#workerTabDays #workRecordsDetails').count() == 0
        assert page.locator('#workerTabCompanies #workRecordsDetails').count() == 1
        page.locator('#workerTabButtonPay').click()
        assert not page.locator('#workerTabPay').is_hidden()
        assert page.locator('#workerTabPay #salaryTracker').count() == 1
        page.locator('#workerTabButtonCompanies').click()
        assert page.locator('#workerTabCompanies #professionalPassport').count() == 1
        page.locator('#workerTabButtonBenefits').click()
        assert page.locator('#workerTabBenefits #benefitPrecheck').count() == 1
        assert page.locator('#workerTabBenefits #workerRightsGuide').count() == 1
        navigate(page, 'benefits')
        assert page.locator('#workerTabButtonBenefits').get_attribute('aria-selected') == 'true'
        print('PASS: workdays, pay, employers and benefits are grouped in four accessible tabs without duplicating their existing tools')

        # Verify the training finder applies location, distance and finance filters to the official portal URL.
        switch_language(page, 'es')
        navigate(page, 'training')
        assert page.locator('#trainingCity').input_value() == ''
        page.locator('#trainingLocate').click()
        page.wait_for_function("document.querySelector('#trainingCity')?.value === 'Isla Cristina'", timeout=5000)
        assert page.locator('#trainingProvince').input_value() == 'Huelva'
        assert page.locator('#trainingCity').input_value() == 'Isla Cristina'
        assert 'Isla Cristina' in page.locator('#trainingLocationStatus').inner_text()
        print('PASS: training location button detects Isla Cristina and selects Huelva automatically')
        # Changing province must clear a city detected in the previous province.
        page.locator('#trainingProvince').select_option('Barcelona')
        assert page.locator('#trainingCity').input_value() == '', 'a municipality from Huelva must not remain selected in Barcelona'
        assert not page.locator('#trainingCity').is_disabled(), 'city search must remain available in every Spanish province'
        assert page.locator('#trainingRadius').is_disabled(), 'distance filter must remain disabled where no verified local centres are available'
        page.locator('#trainingCity').fill('Barcelona')
        page.evaluate("""(() => { const nativeFetch = window.fetch.bind(window); window.fetch = (url, options) => String(url).includes('photon.komoot.io') && String(url).includes('Barcelona') ? Promise.resolve(new Response(JSON.stringify({features:[{type:'Feature',properties:{name:'Barcelona',city:'Barcelona',county:'Barcelona',country:'Spain'},geometry:{type:'Point',coordinates:[2.1734,41.3851]}}]}),{status:200,headers:{'Content-Type':'application/json'}})) : nativeFetch(url, options); })()""")
        page.locator('#trainingCitySearch').click()
        page.wait_for_function("document.querySelector('#trainingLocationStatus')?.textContent.includes('Barcelona')", timeout=5000)
        assert 'Barcelona' in page.locator('#trainingLocationStatus').inner_text(), 'any Spanish city must be resolvable, not only Huelva towns'
        assert page.locator('#trainingRadius').is_disabled(), 'do not show Huelva-only distance results for another province'
        # Madrid now displays a verified sample of current courses from its official training portal.
        page.locator('#trainingProvince').select_option('Madrid')
        madrid_options = page.locator('#trainingCityOptions option').evaluate_all('(els) => els.map(el => el.value)')
        assert {'Madrid','Valdemoro','Paracuellos de Jarama','Alcobendas','Getafe'}.issubset(set(madrid_options)), madrid_options
        page.locator('#trainingCity').fill('Valdemoro')
        page.locator('#findTraining').click()
        assert 'Programación COBOL y DB2' in page.locator('#trainingResults').inner_text()
        assert '08/01/2027' in page.locator('#trainingResults').inner_text()
        assert 'CENTRO ESTUDIOS BUTARQUE' in page.locator('#trainingResults').inner_text()
        assert 'vialaboris.comunidad.madrid/Formacion' in page.locator('#officialCourses').get_attribute('href')
        page.locator('#trainingCity').fill('')
        page.locator('#findTraining').click()
        assert page.locator('#trainingResults .training-result').count() == 5
        page.locator('#trainingSupport').select_option('paidcourse')
        assert 'formación pública gratuita' in page.locator('#trainingResults').inner_text().lower()
        page.locator('#trainingSupport').select_option('all')
        page.locator('#trainingStatus').select_option('unemployed')
        assert 'colectivo destinatario' in page.locator('#trainingResults').inner_text()
        switch_language(page, 'ar')
        navigate(page, 'training')
        page.locator('#trainingProvince').select_option('Madrid')
        page.locator('#findTraining').click()
        assert 'تكوينات منشورة رسمياً' in page.locator('#trainingResults').inner_text()
        assert 'تحقق من البطاقة الرسمية' in page.locator('#trainingResults').inner_text()
        switch_language(page, 'es')
        # Aragón now shows in-site INAEM course records in several municipalities.
        page.locator('#trainingProvince').select_option('Zaragoza')
        zaragoza_options = page.locator('#trainingCityOptions option').evaluate_all('(els) => els.map(el => el.value)')
        assert {'Zaragoza','Caspe','Calanda'}.issubset(set(zaragoza_options)), zaragoza_options
        page.locator('#trainingCity').fill('Zaragoza')
        page.locator('#findTraining').click()
        zaragoza_text = page.locator('#trainingResults').inner_text()
        assert 'Instalación y mantenimiento de jardines y zonas verdes' in zaragoza_text
        assert '12/01/2027' in zaragoza_text and '400 h' in zaragoza_text
        assert 'Centro de Recursos Medioambientales' in zaragoza_text
        assert 'inaem.aragon.es/cursos-de-formacion' in page.locator('#officialCourses').get_attribute('href')
        page.locator('#trainingCity').fill('')
        page.locator('#findTraining').click()
        zaragoza_all_text = page.locator('#trainingResults').inner_text()
        assert page.locator('#trainingResults .training-result').count() == 3, zaragoza_all_text
        assert 'Caspe' in zaragoza_all_text and 'Jaca' not in zaragoza_all_text and 'Teruel' not in zaragoza_all_text and 'Huesca' not in zaragoza_all_text, zaragoza_all_text
        page.locator('#trainingProvince').select_option('Huesca')
        huesca_options = page.locator('#trainingCityOptions option').evaluate_all('(els) => els.map(el => el.value)')
        assert {'Huesca','Jaca'}.issubset(set(huesca_options)), huesca_options
        page.locator('#trainingCity').fill('')
        page.locator('#findTraining').click()
        huesca_all_text = page.locator('#trainingResults').inner_text()
        assert page.locator('#trainingResults .training-result').count() == 2, huesca_all_text
        assert 'Jaca' in huesca_all_text and 'Zaragoza' not in huesca_all_text and 'Teruel' not in huesca_all_text and 'Caspe' not in huesca_all_text, huesca_all_text
        page.locator('#trainingCity').fill('Jaca')
        page.locator('#findTraining').click()
        jaca_text = page.locator('#trainingResults').inner_text()
        assert 'Iniciación a la informática y en competencias digitales básicas' in jaca_text
        assert '40 h' in jaca_text and 'Sargantana Jaca' in jaca_text
        page.locator('#trainingProvince').select_option('Teruel')
        page.locator('#trainingCity').fill('Teruel')
        page.locator('#findTraining').click()
        assert 'Operaciones básicas de cocina' in page.locator('#trainingResults').inner_text()
        assert '25/01/2027' in page.locator('#trainingResults').inner_text()
        page.locator('#trainingProvince').select_option('Zaragoza')
        page.locator('#trainingCity').fill('')
        switch_language(page, 'ar')
        navigate(page, 'training')
        page.locator('#trainingProvince').select_option('Zaragoza')
        page.locator('#findTraining').click()
        assert 'تكوينات منشورة من معهد INAEM' in page.locator('#trainingResults').inner_text()
        assert 'البلدية' in page.locator('#trainingResults').inner_text()
        assert 'التكلفة' in page.locator('#trainingResults').inner_text()
        switch_language(page, 'es')
        # Catalonia and the Valencian Community expose their own official municipal course finders.
        page.locator('#trainingProvince').select_option('Barcelona')
        catalonia_options = page.locator('#trainingCityOptions option').evaluate_all('(els) => els.map(el => el.value)')
        assert {'Barcelona','Badalona','Terrassa','Sabadell'}.issubset(set(catalonia_options)), catalonia_options
        assert '2.668' in page.locator('#trainingResults').inner_text() and '561' in page.locator('#trainingResults').inner_text()
        assert 'municipio' in page.locator('#trainingResults').inner_text().lower()
        assert 'serveiocupacio.gencat.cat' in page.locator('#officialCourses').get_attribute('href')
        page.locator('#trainingProvince').select_option('Valencia')
        valencia_options = page.locator('#trainingCityOptions option').evaluate_all('(els) => els.map(el => el.value)')
        assert {'València','Gandia','Torrent','Paterna'}.issubset(set(valencia_options)), valencia_options
        assert 'LABORA' in page.locator('#trainingResults').inner_text()
        assert 'puntlabora.gva.es/puntlabora/formacion' in page.locator('#officialCourses').get_attribute('href')
        assert 'València Activa' in page.locator('#trainingResults').inner_text()
        page.locator('#trainingProvince').select_option('Huelva')
        assert page.locator('#trainingCity').input_value() == '', 'switching back must not restore a stale municipality'
        assert not page.locator('#trainingCity').is_disabled(), 'city search must remain available in Huelva'
        assert page.locator('#trainingRadius').is_disabled(), 'distance filter must remain disabled until a Huelva municipality is selected'
        # Explicitly choose Huelva and Isla Cristina for the local-centres test below.
        page.locator('#trainingCity').fill('Isla Cristina')
        page.locator('#trainingCitySearch').click()
        assert 'Isla Cristina' in page.locator('#trainingLocationStatus').inner_text()
        page.locator('#trainingSupport').select_option('free')
        official_url = page.locator('#officialCourses').get_attribute('href')
        assert 'provincias=57' in official_url and 'financiacion=gratuita' in official_url
        page.locator('#trainingRadius').select_option('50')
        page.locator('#findTraining').click()
        assert 'CEFO' in page.locator('#trainingResults').inner_text()

        # Outside Huelva, the finder must be explicit that its filters are not
        # carried into national portals, and the button only reveals official links.
        national_training_copy = {
            'es': ('lista local de centros', 'Ver buscadores oficiales'),
            'ar': ('قائمة المراكز المحلية', 'عرض محركات البحث الرسمية'),
            'en': ('verified local centre-distance list', 'View official search tools'),
            'fr': ('liste locale des centres', 'Voir les moteurs officiels'),
        }
        for lang, (notice, button_label) in national_training_copy.items():
            switch_language(page, lang)
            navigate(page, 'training')
            page.locator('#trainingProvince').select_option('Bizkaia')
            page.locator('#findTraining').click()
            assert notice in page.locator('#trainingResults').inner_text(), (lang, page.locator('#trainingResults').inner_text())
            assert page.locator('#findTraining').inner_text() == button_label
            assert 'sede.sepe.gob.es' in page.locator('#officialCourses').get_attribute('href')
        switch_language(page, 'es')
        navigate(page, 'jobs')
        print('PASS: national training search explains that filters must be reselected on official portals in all four languages')

        # Verify the published-jobs panel replaces the retired assistant in all four languages.
        published_jobs_titles = {
            'es':'Ofertas de empleo en España: publicadas y sin fecha indicada',
            'ar':'عروض العمل في إسبانيا: بتاريخ نشر أو دون تاريخ',
            'en':'Jobs in Spain: dated and undated listings',
            'fr':'Offres d’emploi en Espagne : datées ou sans date indiquée',
        }
        published_jobs_advanced_labels = {
            'es':'Filtros avanzados · sector y provincia',
            'ar':'فلاتر متقدمة · القطاع والمقاطعة',
            'en':'Advanced filters · sector and province',
            'fr':'Filtres avancés · secteur et province',
        }
        for lang, expected in published_jobs_titles.items():
            switch_language(page, lang)
            page.wait_for_function('(lang) => document.documentElement.lang === lang', arg=lang)
            navigate(page, 'jobs')
            assert page.locator('#publishedJobsPanel #publishedJobsTitle').inner_text() == expected
            assert page.locator('#publishedJobsAdvancedSummary').inner_text() == published_jobs_advanced_labels[lang]
            assert page.locator('#publishedJobsSector option').count() == 17
            assert page.locator('#publishedJobsProvince option').count() == 53
            assert page.locator('#jobSearchAssistant').count() == 0
            assert page.locator('#jobArea, #jobTown, #jobSector, #jobContract, #prepareJobSearch, #saveJobSearch').count() == 0
            assert page.evaluate("localStorage.getItem('agrodias_job_search_v1')") is None
        switch_language(page, 'es')
        page.wait_for_function("document.documentElement.lang === 'es'")
        navigate(page, 'jobs')
        if not page.locator('#publishedJobsAdvancedFilters').evaluate('(el) => el.open'):
            page.locator('#publishedJobsAdvancedFilters > summary').click()
        page.locator('#publishedJobsSector').select_option('agri')
        page.locator('#publishedJobsApply').click()
        assert page.locator('#publishedJobsResults article h4').count() == 1
        page.locator('#publishedJobsSector').select_option('commerce')
        page.locator('#publishedJobsApply').click()
        assert page.locator('#publishedJobsResults article h4').count() == 0
        print('PASS: published jobs title, 15 sectors, province filter, and complete removal of the legacy assistant')
                # Mock browser speech recognition and verify voice dictation fills the note
        # and a clearly stated hour count, without saving automatically.
        page.evaluate("""() => {
            window.__lastSpeechRecognition = null;
            window.SpeechRecognition = class {
                constructor(){ window.__lastSpeechRecognition = this; }
                start(){
                    this.onstart?.();
                    this.onresult?.({results:[[{transcript:'Trabajé 7 horas hoy'}]]});
                    this.onend?.();
                }
            };
        }""")
        for lang, locale, expected_status in [
            ('es','es-ES','Texto reconocido.'),
            ('ar','ar-SA','تم التعرّف على الكلام.'),
            ('en','en-US','Speech recognized.'),
            ('fr','fr-FR','Texte reconnu.'),
        ]:
            switch_language(page, lang)
            page.wait_for_function('(lang) => document.documentElement.lang === lang', arg=lang)
            navigate(page, 'daily')
            page.locator('#dailyNote').fill('')
            page.locator('#dailyHours').fill('')
            page.locator('#dailyVoiceInput').click()
            assert 'Trabajé 7 horas hoy' in page.locator('#dailyNote').input_value()
            assert page.locator('#dailyHours').input_value() == '7'
            assert page.evaluate('window.__lastSpeechRecognition.lang') == locale
            assert expected_status in page.locator('#dailyVoiceStatus').inner_text()
            assert page.locator('#dailyLogStatus').inner_text().startswith({
                'es':'Este registro es tu anotación personal',
                'ar':'هذا تسجيل شخصي منك',
                'en':'This is your personal note',
                'fr':'Cette note est personnelle'
            }[lang])
        print('PASS: multilingual voice dictation fills a reviewable note and hours without auto-saving')

        # Exercise the production-rate calculator: decimal commas, validation,
        # four-language labels, and explicit transfer into the daily log only.
        production_titles = {
            'es':'Calculadora de pago por producción',
            'ar':'حاسبة الأجر حسب الإنتاج',
            'en':'Production-based pay calculator',
            'fr':'Calculateur de rémunération à la production',
        }
        for lang, title in production_titles.items():
            switch_language(page, lang)
            page.wait_for_function('(lang) => document.documentElement.lang === lang', arg=lang)
            navigate(page, 'worker')
            assert page.locator('#productionPayCalculator [data-i18n="productionTitle"]').inner_text() == title
            page.evaluate("setWorkerTab('pay')")
            page.locator('#productionQuantity').fill('35')
            page.locator('#productionUnit').select_option('box')
            page.locator('#productionRate').fill('1,20')
            before_entries = page.evaluate('dailyEntries.length')
            page.locator('#calculateProductionPay').click()
            assert page.locator('#productionPayResult').get_attribute('data-amount') == '42.00'
            assert page.locator('#copyProductionPay').is_enabled()
            page.locator('#copyProductionPay').click()
            assert page.locator('#dailyAmount').input_value() == '42.00'
            assert page.evaluate('dailyEntries.length') == before_entries, 'Calculator must not save a daily entry automatically'
            page.locator('#productionRate').fill('0')
            page.locator('#calculateProductionPay').click()
            assert page.locator('#productionPayResult').get_attribute('data-amount') is None
            assert page.locator('#copyProductionPay').is_disabled()
        print('PASS: production-based pay calculator, decimal comma, validation, and no automatic saving')

        # Verify the plain-language workers' rights guide and its official sources.
        rights_titles = {
            'es':'Guía sencilla de derechos laborales',
            'ar':'دليل مبسط لحقوق العامل',
            'en':'Simple guide to workers’ rights',
            'fr':'Guide simple des droits des travailleurs',
        }
        for lang, title in rights_titles.items():
            switch_language(page, lang)
            page.wait_for_function('(lang) => document.documentElement.lang === lang', arg=lang)
            navigate(page, 'worker')
            assert page.locator('#workerRightsGuide [data-i18n="rightsTitle"]').inner_text() == title
            assert page.locator('#workerRightsGuide details').count() == 6
            assert page.locator('#workerRightsGuide a[data-i18n="rightsLawLink"]').get_attribute('href').startswith('https://www.boe.es/')
            assert 'regcon' in page.locator('#workerRightsGuide a[data-i18n="rightsAgreementLink"]').get_attribute('href')
            assert 'showTramites.action' in page.locator('#workerRightsGuide a[data-i18n="rightsComplaintLink"]').get_attribute('href')
        print('PASS: agricultural workers rights guide is translated and links to official sources')

        # Verify the compact weather strip uses the visitor's geolocation, shows only
        # temperature and a short condition, and supports a manual city fallback.
        navigate(page, 'home')
        switch_language(page, 'es')
        weather_requests.clear()
        assert not weather_requests, weather_requests
        assert page.locator('#weatherTemperature').inner_text() == '—°'
        page.locator('#weatherLocate').click()
        page.wait_for_function("document.querySelector('#weatherTemperature').textContent === '32°'", timeout=8000)
        page.wait_for_function("document.querySelector('#weatherLocation').textContent.trim().length > 0", timeout=5000)
        assert page.locator('#weatherCondition').inner_text() == 'Nubes pasajeras'
        weather_labels = {
            'es': 'Nubes pasajeras',
            'ar': 'سحب عابرة',
            'en': 'Passing clouds',
            'fr': 'Nuages passagers',
        }
        for lang, expected in weather_labels.items():
            switch_language(page, lang)
            page.wait_for_function('(lang) => document.documentElement.lang === lang', arg=lang)
            page.wait_for_function('(value) => document.querySelector("#weatherCondition")?.textContent === value', arg=expected, timeout=5000)
        assert len(weather_requests) == 1, weather_requests
        page.locator('.agro-weather-tools summary').click()
        page.locator('#weatherCity').fill('Madrid')
        page.locator('#weatherSearch').click()
        page.wait_for_function("document.querySelector('#weatherLocation').textContent.includes('Madrid')", timeout=5000)
        assert '32' in page.locator('#weatherTemperature').inner_text()
        assert any('latitude=37.2005' in url and 'longitude=-7.3233' in url for url in weather_requests), weather_requests
        assert page.locator('#weatherRisk').count() == 0
        print('PASS: compact weather strip uses device geolocation, translates the short condition, and supports city search')

        # Verify the encrypted local document vault: create, save, lock, reject a
        # wrong passphrase, unlock, download and delete without server upload.
        vault_titles = {
            'es':'Caja fuerte de documentos',
            'ar':'خزنة الوثائق المشفّرة',
            'en':'Encrypted document vault',
            'fr':'Coffre-fort de documents chiffrés',
        }
        for lang, title in vault_titles.items():
            switch_language(page, lang)
            page.wait_for_function('(lang) => document.documentElement.lang === lang', arg=lang)
            navigate(page, 'documents')
            if lang == 'es':
                page.locator('#legacyLocalVault > summary').click()
            assert page.locator('#documentVault [data-i18n="vaultTitle"]').inner_text() == title
        switch_language(page, 'en')
        page.wait_for_function("document.documentElement.lang === 'en'")
        page.locator('#vaultPassword').fill('StrongVaultPass123!')
        page.locator('#vaultUnlock').click()
        page.wait_for_function("!document.querySelector('#vaultPanel').classList.contains('hidden')", timeout=10000)
        assert page.locator('#vaultPassword').input_value() == ''
        page.locator('#vaultFiles').set_input_files({'name':'vault-test.pdf','mimeType':'application/pdf','buffer':pdf})
        page.locator('#vaultSave').click()
        page.wait_for_function("document.querySelector('#vaultList').innerText.includes('vault-test.pdf')", timeout=10000)
        page.locator('#vaultLock').click()
        page.wait_for_function("document.querySelector('#vaultPanel').classList.contains('hidden')")
        page.locator('#vaultPassword').fill('WrongVaultPass123!')
        page.locator('#vaultUnlock').click()
        page.wait_for_function("document.querySelector('#vaultStatus').textContent.includes('passphrase is incorrect')", timeout=10000)
        assert page.locator('#vaultPanel').is_hidden()
        page.locator('#vaultPassword').fill('StrongVaultPass123!')
        page.locator('#vaultUnlock').click()
        page.wait_for_function("!document.querySelector('#vaultPanel').classList.contains('hidden')", timeout=10000)
        page.wait_for_function("document.querySelector('#vaultList').innerText.includes('vault-test.pdf')", timeout=10000)
        with page.expect_download() as vault_download:
            page.locator('#vaultList button').first.click()
        assert vault_download.value.suggested_filename == 'vault-test.pdf'
        page.on('dialog', lambda dialog: dialog.accept())
        page.locator('#vaultList button').nth(1).click()
        page.wait_for_function("document.querySelector('#vaultList').innerText.includes('No documents saved yet.')", timeout=10000)
        page.locator('#vaultLock').click()
        print('PASS: encrypted local document vault, wrong-password rejection, download and delete')

        # Verify CV builder uses local work history, escapes user text, and exports
        # a self-contained printable HTML file without persisting personal form data.
        cv_titles = {
            'es':'Crea tu currículum',
            'ar':'أنشئ سيرتك الذاتية',
            'en':'Build your CV',
            'fr':'Créer votre CV',
        }
        for lang, title in cv_titles.items():
            switch_language(page, lang)
            page.wait_for_function('(lang) => document.documentElement.lang === lang', arg=lang)
            navigate(page, 'documents')
            assert page.locator('#cvBuilder [data-i18n="cvTitle"]').inner_text() == title
        switch_language(page, 'en')
        page.wait_for_function("document.documentElement.lang === 'en'")
        page.evaluate("records.push({id:'cv-test-record',company:'Finca CV Demo',month:'2026-01',worked:12,official:'',payroll:''})")
        page.locator('#cvFullName').fill('Alex Demo')
        page.locator('#cvRole').fill('Farm worker')
        page.locator('#cvContact').fill('alex@example.test')
        page.locator('#cvLocation').fill('Huelva')
        page.locator('#cvSummary').fill('Experienced agricultural worker.')
        page.locator('#cvSkills').fill('Harvesting' + chr(10) + 'Packing' + chr(10) + 'Teamwork')
        page.locator('#cvLanguages').fill('Spanish, Arabic')
        page.locator('#generateCv').click()
        cv_text = page.locator('#cvPreview').inner_text()
        assert 'Alex Demo' in cv_text and 'Finca CV Demo' in cv_text and 'January 2026' in cv_text, cv_text
        assert '12 recorded days' in cv_text, cv_text
        assert page.locator('#downloadCv').is_enabled()
        page.locator('#cvFullName').fill('<img src=x onerror=alert(1)>')
        page.locator('#generateCv').click()
        assert page.locator('#cvPreview img').count() == 0, 'CV preview must escape user-provided HTML'
        page.locator('#cvFullName').fill('Alex Demo')
        page.locator('#generateCv').click()
        with page.expect_download() as cv_download:
            page.locator('#downloadCv').click()
        cv_file = cv_download.value
        assert cv_file.suggested_filename == 'AgroDias-CV.html'
        exported_cv = Path(cv_file.path()).read_text(encoding='utf-8')
        assert 'window.print()' in exported_cv and 'Print / Save as PDF' in exported_cv
        assert 'Alex Demo' not in page.evaluate('JSON.stringify(localStorage)')
        print('PASS: multilingual CV builder, work-history import, HTML escaping and printable export')

        # The legacy tailored job-search assistant was deliberately removed; the published jobs panel remains.
        navigate(page, 'jobs')
        assert page.locator('#publishedJobsPanel').count() == 1
        assert page.locator('#publishedJobsProvince').count() == 1
        assert page.locator('#jobArea').count() == 0
        assert page.locator('#prepareJobSearch').count() == 0
        print('PASS: legacy job-search assistant absent; published jobs panel and province filter retained')

        # Verify the payslip reader extracts common candidate amounts without
        # declaring the payroll correct or comparing it directly with Importass.
        navigate(page, 'documents')
        page.locator('#pdfReader').evaluate("(el) => { const d=el.closest('details'); if(d)d.open=true; }")
        sample_payslip = chr(10).join(['NOMINA','TOTAL DEVENGADO 1.250,00 €','TOTAL DEDUCCIONES 190,00 €','LIQUIDO TOTAL A PERCIBIR 1.060,00 €','IRPF 75,00 €','CONTINGENCIAS COMUNES 58,00 €'])
        page.evaluate("(text) => { document.querySelector('#pdfText').value=text; document.querySelector('#analyzePayslip').disabled=false; }", sample_payslip)
        payslip_expectations = {
            'es': {'title':'Lectura orientativa de nómina','gross':'Total devengado (antes de descuentos)','net':'Líquido a percibir'},
            'ar': {'title':'قراءة إرشادية لكشف الراتب','gross':'إجمالي المستحقات قبل الاقتطاعات','net':'صافي المبلغ المستحق'},
            'en': {'title':'Payslip reading guide','gross':'Total earnings before deductions','net':'Net amount to receive'},
            'fr': {'title':'Lecture indicative de la fiche de paie','gross':'Total brut avant retenues','net':'Net à payer'},
        }
        for lang, expected in payslip_expectations.items():
            switch_language(page, lang)
            page.wait_for_function('(lang) => document.documentElement.lang === lang', arg=lang)
            page.locator('#analyzePayslip').click()
            candidate_text = page.locator('#pdfCandidates').inner_text()
            assert expected['title'] in candidate_text and expected['gross'] in candidate_text and expected['net'] in candidate_text, (lang, candidate_text)
            for amount in ['1.250,00','190,00','1.060,00','75,00','58,00']:
                assert amount in candidate_text, (lang, amount, candidate_text)
        switch_language(page, 'es')
        page.wait_for_function("document.documentElement.lang === 'es'")
        page.evaluate("() => { document.querySelector('#pdfText').value='Documento sin conceptos de nómina'; }")
        page.locator('#analyzePayslip').click()
        assert 'No se detectaron conceptos habituales' in page.locator('#pdfCandidates').inner_text()
        page.evaluate("() => { document.querySelector('#pdfText').value='CONTINGENCIAS COMUNES 4,70%'; }")
        page.locator('#analyzePayslip').click()
        assert 'No se detectaron conceptos habituales' in page.locator('#pdfCandidates').inner_text(), 'A percentage must not be presented as a euro amount'
        page.locator('#clearPdfText').click()
        print('PASS: payslip candidate extraction, four-language explanations and cautious disclaimer')

        # Exercise the replacement vocational-training finder and benefit guidance in all four languages.
        dynamic_expectations = {
            'es': {'training':'Busca formación profesional en toda España', 'catalonia':'Buscador oficial de cursos de Cataluña (SOC)', 'valencia':'LABORA · Formación para el empleo en la Comunitat Valenciana', 'centers':'Buscador nacional de centros acreditados (SEPE)', 'download':'Registro estatal de centros de FP', 'program':'Programas Empleo y Formación (Andalucía)', 'sub':'Subsidio agrario:', 'renta':'Renta agraria:', 'empty':'Completa los datos para ver qué requisitos faltan.'},
            'ar': {'training':'ابحث عن التكوين المهني في جميع أنحاء إسبانيا', 'catalonia':'محرك التكوين الرسمي في كتالونيا (SOC)', 'valencia':'LABORA · التكوين من أجل العمل في إقليم فالنسيا', 'centers':'محرك SEPE الوطني للبحث عن مراكز معتمدة', 'download':'السجل الوطني لمراكز التكوين المهني', 'program':'برامج التكوين والتشغيل (الأندلس)', 'sub':'إعانة الفلاحين:', 'renta':'الدخل الزراعي:', 'empty':'أكمل البيانات لمعرفة الشروط الناقصة.'},
            'en': {'training':'Find vocational training across Spain', 'catalonia':'Catalonia official course finder (SOC)', 'valencia':'LABORA · Employment training in the Valencian Community', 'centers':'National SEPE search for accredited centres', 'download':'National VET centre register', 'program':'Employment and Training programmes (Andalusia)', 'sub':'Agricultural subsidy:', 'renta':'Agricultural income support:', 'empty':'Complete the questions to view the guidance.'},
            'fr': {'training':'Trouvez une formation professionnelle dans toute l’Espagne', 'catalonia':'Moteur officiel des formations en Catalogne (SOC)', 'valencia':'LABORA · Formation pour l’emploi dans la Communauté valencienne', 'centers':'Moteur national SEPE des centres agréés', 'download':'Registre national des centres de FP', 'program':'Programmes Emploi et Formation (Andalousie)', 'sub':'Subvention agricole:', 'renta':'Aide au revenu agricole:', 'empty':'Répondez aux questions pour afficher les informations.'},
        }
        for lang, expected in dynamic_expectations.items():
            switch_language(page, lang)
            page.wait_for_function('(lang) => document.documentElement.lang === lang', arg=lang)
            navigate(page, 'training')
            assert expected['training'] in page.locator('#trainingFinder [data-training="title"]').inner_text()
            province_values = page.locator('#trainingProvince option').evaluate_all('(els) => els.map(el => el.value).filter(Boolean)')
            assert len(province_values) == 52 and len(set(province_values)) == 52, province_values
            assert {'Ceuta', 'Melilla', 'Huelva', 'Barcelona', 'Madrid'}.issubset(set(province_values)), province_values
            page.locator('#trainingProvince').select_option('Barcelona')
            assert expected['catalonia'] in page.locator('#trainingResults').inner_text(), (lang, page.locator('#trainingResults').inner_text())
            assert 'undefined' not in page.locator('#trainingResults').inner_text(), (lang, page.locator('#trainingResults').inner_text())
            assert 'undefined' not in page.locator('#findTraining').inner_text() and 'undefined' not in page.locator('#officialCourses').inner_text(), lang
            assert not page.locator('#trainingCity').is_disabled() and page.locator('#trainingRadius').is_disabled(), 'city search must stay enabled nationwide while local distance results remain limited to verified centres'
            assert 'serveiocupacio.gencat.cat' in page.locator('#officialCourses').get_attribute('href')
            page.locator('#trainingProvince').select_option('Valencia')
            assert expected['valencia'] in page.locator('#trainingResults').inner_text(), (lang, page.locator('#trainingResults').inner_text())
            assert 'puntlabora.gva.es/puntlabora/formacion' in page.locator('#officialCourses').get_attribute('href')
            valencia_options = page.locator('#trainingCityOptions option').evaluate_all('(els) => els.map(el => el.value)')
            assert {'València','Torrent','Paterna'}.issubset(set(valencia_options)), valencia_options
            page.locator('#trainingProvince').select_option('Huelva')
            assert not page.locator('#trainingCity').is_disabled() and page.locator('#trainingRadius').is_disabled(), 'distance filter must stay disabled until a municipality is selected'
            assert 'provincias=57' in page.locator('#officialCourses').get_attribute('href')
            page.locator('#trainingCity').fill('Isla Cristina')
            page.locator('#trainingCitySearch').click()
            page.wait_for_function("document.querySelector('#trainingLocationStatus')?.textContent.includes('Isla Cristina')", timeout=5000)
            assert not page.locator('#trainingRadius').is_disabled(), 'distance filter must activate after resolving a Huelva municipality'
            assert expected['centers'] in page.locator('#officialCenters').inner_text()
            assert page.locator('#officialCenters').get_attribute('href') == 'https://sede.sepe.gob.es/especialidadesformativas/RXBuscadorEFRED/EntradaBuscadorCentros.do'
            assert page.locator('#nationalFpRegister').get_attribute('href') == 'https://registrosfp.educacion.gob.es/registroestatalentidadesformacion/buscarPublico'
            assert expected['download'] in page.locator('#downloadOfficialCenters').inner_text()
            assert page.locator('#downloadOfficialCenters').get_attribute('href').endswith('catalogos-registros-sistema-fp.html')
            assert expected['program'] in page.locator('[data-training="programLink"]').inner_text()
            assert page.locator('[data-training="programLink"]').get_attribute('href').endswith('acciones-formativas.html')
            navigate(page, 'benefits')
            page.locator('#benefitPrecheck').scroll_into_view_if_needed()
            for _ in range(24):
                if not page.locator('#benefitChatNext').is_visible():
                    break
                active = page.locator('#benefitChatActive input, #benefitChatActive select')
                if active.count():
                    control = active.first
                    if control.evaluate("(el) => el.tagName === 'SELECT'"):
                        control.select_option('unknown')
                    else:
                        control.fill('0')
                page.locator('#benefitChatNext').click()
            benefit_message = page.locator('#benefitPrecheckResult').inner_text()
            assert expected['sub'] in benefit_message and expected['renta'] in benefit_message, (lang, benefit_message)
            next_lang = {'es':'ar','ar':'en','en':'fr','fr':'es'}[lang]
            switch_language(page, next_lang)
            page.wait_for_function('(lang) => document.documentElement.lang === lang', arg=next_lang)
            switched_message = page.locator('#benefitPrecheckResult').inner_text()
            assert dynamic_expectations[next_lang]['sub'] in switched_message, (next_lang, switched_message)
            switch_language(page, lang)
            page.wait_for_function('(lang) => document.documentElement.lang === lang', arg=lang)
            page.locator('#benefitChatReset').click()
            cleared_message = page.locator('#benefitPrecheckResult').inner_text()
            assert cleared_message == expected['empty'], (lang, cleared_message)
            assert '<span' not in cleared_message, (lang, cleared_message)

        # Verify PDF/OCR/history strings are translated as complete single-language messages.
        pdf_ui_expectations = {
            'es': {'ocr':'Preparando OCR local', 'history':'Todavía no has revisado documentos', 'copy':'Copiar cifra', 'csv':'Valor candidato', 'save':'No se pudo guardar.'},
            'ar': {'ocr':'جارٍ إعداد التعرّف الضوئي محلياً', 'history':'لم تراجع أي وثيقة بعد', 'copy':'نسخ الرقم', 'csv':'القيمة المرشحة', 'save':'تعذّر الحفظ.'},
            'en': {'ocr':'Preparing local OCR', 'history':'You have not reviewed any documents', 'copy':'Copy figure', 'csv':'Candidate value', 'save':'Could not save.'},
            'fr': {'ocr':'Préparation de l’OCR local', 'history':'Vous n’avez encore consulté aucun document', 'copy':'Copier le chiffre', 'csv':'Valeur candidate', 'save':'Impossible d’enregistrer.'},
        }
        for lang, expected in pdf_ui_expectations.items():
            switch_language(page, lang)
            page.wait_for_function('(lang) => document.documentElement.lang === lang', arg=lang)
            messages = page.evaluate("() => ({ocr:pdfText('ocrPreparing'),history:pdfText('historyEmpty'),copy:pdfText('copyFigure'),csv:pdfText('csvCandidateValue'),save:(dailyWords[document.querySelector('#language').value]||dailyWords.es).saveFailed})")
            for key, fragment in expected.items():
                assert fragment in messages[key], (lang, key, messages[key])
            assert not (' / ' in messages['ocr'] or ' / ' in messages['history']), (lang, messages)

        actual = page.evaluate("""async (b64) => {
          const lib = await window.__agroLoadPdfJs();
          const bytes = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
          const doc = await lib.getDocument({data: bytes, isEvalSupported: false}).promise;
          const pdfPage = await doc.getPage(1);
          const content = await pdfPage.getTextContent();
          const text = content.items.map(item => item.str).join(' ');
          await doc.destroy();
          return {version: lib.version, worker: lib.GlobalWorkerOptions.workerSrc, text};
        }""", pdf_b64)
        assert actual['version'] == '4.2.67', actual
        assert actual['worker'].endswith('pdf.worker.min.mjs'), actual
        assert 'AgroDias PDF prueba' in actual['text'], actual
        print('PASS: real PDF.js 4.2.67 module and local worker extract a PDF')

        # Exercise the actual app upload path with a valid PDF and the real
        # local PDF.js worker (not the mocked parser used by later parser tests).
        navigate(page, 'documents')
        page.locator('#pdfFile').set_input_files({
            'name': 'real-pdf-upload.pdf',
            'mimeType': 'application/pdf',
            'buffer': pdf
        })
        try:
            page.wait_for_function(
                "document.querySelector('#pdfText').value.includes('AgroDias PDF prueba')",
                timeout=10000
            )
        except Exception:
            print('REAL PDF UPLOAD DEBUG errors:', errors)
            print('REAL PDF UPLOAD DEBUG status:', page.locator('#pdfStatus').inner_text())
            print('REAL PDF UPLOAD DEBUG text:', page.locator('#pdfText').input_value())
            raise
        real_upload_text = page.locator('#pdfText').input_value()
        assert 'Página 1' in real_upload_text, real_upload_text
        assert 'AgroDias PDF prueba' in real_upload_text, real_upload_text
        assert page.locator('#copyPdfText').is_enabled()
        print('PASS: real PDF upload through the app UI and local PDF.js worker')

        # Build a genuinely scanned, image-only PDF in-browser. It contains no
        # selectable PDF text; only the real local Tesseract worker can read it.
        switch_language(page, 'es')
        page.wait_for_function("document.documentElement.lang === 'es'")
        image_payload = page.evaluate("""() => {
          const width=1600,height=620,canvas=document.createElement('canvas');
          canvas.width=width;canvas.height=height;
          const ctx=canvas.getContext('2d',{willReadFrequently:true});
          ctx.fillStyle='#fff';ctx.fillRect(0,0,width,height);
          ctx.fillStyle='#111';ctx.font='bold 58px Arial';ctx.textBaseline='top';
          const lines=[
            'JUSTIFICANTE DE JORNADAS REALES',
            'RAZON SOCIAL: FINCA PRUEBA',
            '2026',
            'enero',
            '1 2 3',
            'NUMERO TOTAL DE JORNADAS PRESTADAS AL EMPRESARIO: 3'
          ];
          lines.forEach((line,i)=>ctx.fillText(line,55,35+i*92));
          const rgba=ctx.getImageData(0,0,width,height).data;
          const rgb=new Uint8Array(width*height*3);
          for(let src=0,dst=0;src<rgba.length;src+=4){rgb[dst++]=rgba[src];rgb[dst++]=rgba[src+1];rgb[dst++]=rgba[src+2];}
          let binary='';
          for(let i=0;i<rgb.length;i+=0x8000)binary+=String.fromCharCode(...rgb.subarray(i,Math.min(i+0x8000,rgb.length)));
          return {width,height,rgb:btoa(binary)};
        }""")
        raw_rgb = base64.b64decode(image_payload['rgb'])
        assert len(raw_rgb) == image_payload['width'] * image_payload['height'] * 3
        image_stream = zlib.compress(raw_rgb, 9)
        image_object = (b'<< /Type /XObject /Subtype /Image /Width ' +
                        str(image_payload['width']).encode() + b' /Height ' +
                        str(image_payload['height']).encode() +
                        b' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /FlateDecode /Length ' +
                        str(len(image_stream)).encode() + b' >>\nstream\n' +
                        image_stream + b'\nendstream')
        page_stream = b'q 800 0 0 310 0 0 cm /Im0 Do Q'
        objects = [
            b'<< /Type /Catalog /Pages 2 0 R >>',
            b'<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
            b'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 800 310] /Resources << /XObject << /Im0 5 0 R >> >> /Contents 6 0 R >>',
            b'<< /Producer (AgroDias synthetic scanned-PDF test) >>',
            image_object,
            b'<< /Length ' + str(len(page_stream)).encode() + b' >>\nstream\n' + page_stream + b'\nendstream',
        ]
        scanned_pdf = b'%PDF-1.4\n'
        offsets = [0]
        for number, obj in enumerate(objects, start=1):
            offsets.append(len(scanned_pdf))
            scanned_pdf += str(number).encode() + b' 0 obj\n' + obj + b'\nendobj\n'
        xref_offset = len(scanned_pdf)
        scanned_pdf += b'xref\n0 7\n0000000000 65535 f \n'
        for offset in offsets[1:]:
            scanned_pdf += f'{offset:010d} 00000 n \n'.encode()
        scanned_pdf += f'trailer\n<< /Size 7 /Root 1 0 R >>\nstartxref\n{xref_offset}\n%%EOF\n'.encode()

        page.locator('#pdfFile').set_input_files({
            'name': 'synthetic-scanned-importass.pdf',
            'mimeType': 'application/pdf',
            'buffer': scanned_pdf
        })
        page.wait_for_function(
            "document.querySelector('#pdfStatus').innerText.includes('Lectura terminada')",
            timeout=15000
        )
        # The PDF.js text layer must be empty: this is not a text-based fixture.
        assert 'JUSTIFICANTE' not in page.locator('#pdfText').input_value()
        assert page.locator('#runOcr').is_enabled()
        # Explicitly choose Importass before OCR; OCR must refresh this analysis.
        page.locator('#analyzeImportass').click()
        page.locator('#runOcr').click()
        try:
            page.wait_for_function(
                "document.querySelector('#pdfStatus').innerText.includes('OCR terminado')",
                timeout=90000
            )
        except Exception:
            print('SCANNED OCR DEBUG status:', page.locator('#pdfStatus').inner_text())
            print('SCANNED OCR DEBUG text:', page.locator('#pdfText').input_value())
            print('SCANNED OCR DEBUG candidates:', page.locator('#pdfCandidates').inner_text())
            print('SCANNED OCR DEBUG JS errors:', errors)
            raise
        recognized_text = page.locator('#pdfText').input_value()
        assert 'JORNADAS REALES' in recognized_text.upper(), recognized_text
        assert 'FINCA PRUEBA' in recognized_text.upper(), recognized_text
        assert 'ENERO' in recognized_text.upper(), recognized_text
        # OCR-derived candidates must remain marked for original-document review.
        page.wait_for_function(
            "document.querySelector('#pdfCandidates').innerText.includes('Revisa cada dato en el PDF original.')",
            timeout=5000
        )
        scanned_candidates = page.locator('#pdfCandidates').inner_text()
        assert 'OCR' in scanned_candidates.upper() or 'Revisa cada dato en el PDF original.' in scanned_candidates
        print('PASS: real Tesseract OCR on an image-only Importass PDF; OCR candidates are marked for manual review')


        # Separately verify the app's multi-step upload/extraction UI using a
        # deterministic mock so the UI test does not depend on parser output.
        navigate(page, 'documents')
        page.evaluate("""window.pdfjsLib = {GlobalWorkerOptions:{},getDocument:({data})=>({promise:Promise.resolve({numPages:1,getPage:async()=>({getTextContent:async()=>({items:[{str:'INFORME DE VIDA LABORAL',transform:[1,0,0,1,40,760]},{str:'C. JORNADAS REALES TEST AGRARIA',transform:[1,0,0,1,40,700]},{str:'DÍAS 52',transform:[1,0,0,1,40,680]}]})}),destroy:async()=>{}})})};""")
        page.locator('#pdfFile').set_input_files({'name':'test.pdf','mimeType':'application/pdf','buffer':b'%PDF-1.4 test fixture'})
        try:
            page.wait_for_function("document.querySelector('#pdfText').value.includes('INFORME DE VIDA LABORAL')", timeout=5000)
        except Exception:
            print('DEBUG errors:', errors)
            print('DEBUG text:', page.locator('#pdfText').input_value())
            raise
        assert 'Página 1' in page.locator('#pdfText').input_value()
        assert '52' in page.locator('#pdfText').input_value()
        assert page.locator('#copyPdfText').is_enabled()

        # Analyze a realistic monthly Importass fixture and verify that the
        # generated results are re-rendered in all four languages.
        switch_language(page, 'es')
        page.wait_for_function("document.documentElement.lang === 'es'")
        page.evaluate("""window.pdfjsLib = {GlobalWorkerOptions:{},getDocument:({data})=>({promise:Promise.resolve({numPages:1,getPage:async()=>({getTextContent:async()=>({items:[
          {str:'JUSTIFICANTE DE JORNADAS REALES',transform:[1,0,0,1,40,760]},
          {str:'RAZON SOCIAL: TEST AGRARIA',transform:[1,0,0,1,40,740]},
          {str:'2026',transform:[1,0,0,1,40,700]},
          {str:'enero',transform:[1,0,0,1,40,680]},
          {str:'1 2 3',transform:[1,0,0,1,40,660]}
        ]})}),destroy:async()=>{}})})};""")
        navigate(page, 'documents')
        page.locator('#pdfFile').set_input_files({'name':'importass-test.pdf','mimeType':'application/pdf','buffer':b'%PDF-1.4 importass fixture'})
        page.wait_for_function("document.querySelector('#pdfText').value.includes('JUSTIFICANTE DE JORNADAS REALES')", timeout=5000)
        page.locator('#analyzeImportass').click()
        page.wait_for_timeout(500)
        page.wait_for_function("document.querySelector('#pdfCandidates').innerText.includes('Resumen extraído de Importass')", timeout=3000)
        importass_expectations = {
            'es': {'summary':'Resumen extraído de Importass','employer':'Empresa','month':'enero','status':'Lectura terminada: 1 documento.'},
            'ar': {'summary':'ملخص مستخرج من Importass','employer':'الشركة','month':'يناير','status':'اكتملت القراءة: 1 وثيقة.'},
            'en': {'summary':'Summary extracted from Importass','employer':'Employer','month':'January','status':'Reading complete: 1 document.'},
            'fr': {'summary':'Résumé extrait d’Importass','employer':'Employeur','month':'janvier','status':'Lecture terminée: 1 document.'},
        }
        for lang, expected in importass_expectations.items():
            switch_language(page, lang)
            page.wait_for_function('(lang) => document.documentElement.lang === lang', arg=lang)
            result_text = page.locator('#pdfCandidates').inner_text()
            assert expected['summary'] in result_text, (lang, result_text)
            assert expected['employer'] in result_text, (lang, result_text)
            assert expected['month'] in result_text, (lang, result_text)
            status_text = page.locator('#pdfStatus').inner_text()
            assert expected['status'] in status_text, (lang, status_text)
        # Verify live-news ticker, translated titles/summaries, and the in-app article page.
        switch_language(page, 'es')
        navigate(page, 'home')
        page.wait_for_function("document.querySelector('#agroNewsTrack a')?.textContent.includes('España aprueba')", timeout=8000)
        assert page.locator('#agroNewsLabel').inner_text() == 'ÚLTIMA HORA'
        page.locator('#agroNewsTrack a').first.evaluate('(el) => el.click()')
        page.wait_for_function("!document.querySelector('#agroPageNews').hidden && !document.querySelector('#agroNewsArticle').hidden")
        assert 'España aprueba' in page.locator('#agroNewsArticleTitle').inner_text()
        assert page.locator('#agroNewsSourceLink').get_attribute('href') == 'https://example.com/noticia-agricola'
        page.wait_for_function("document.querySelector('#agroNewsArticleSummary').textContent.includes('Gobierno anuncia')", timeout=5000)
        assert 'Gobierno anuncia' in page.locator('#agroNewsArticleSummary').inner_text()
        assert page.locator('#agroNewsSave').inner_text() == 'Guardar noticia'
        page.locator('#agroNewsSave').click()
        assert page.locator('#agroNewsSave').inner_text() == 'Quitar de guardadas'
        if page.locator('#agroNewsArticle').is_visible():
            page.locator('#agroNewsBackList').evaluate('(el) => el.click()')
        page.locator('[data-news-category="saved"]').click()
        page.wait_for_function("document.querySelector('#agroNewsTrack a')?.textContent.includes('España aprueba')", timeout=8000)
        assert page.locator('[data-news-category="saved"]').get_attribute('aria-pressed') == 'true'
        page.locator('#agroNewsTrack a').first.evaluate('(el) => el.click()')
        assert page.locator('#agroNewsSave').inner_text() == 'Quitar de guardadas'
        page.locator('#agroNewsSave').click()
        assert page.locator('#agroNewsSave').inner_text() == 'Guardar noticia'
        if page.locator('#agroNewsArticle').is_visible():
            page.locator('#agroNewsBackList').evaluate('(el) => el.click()')
        page.locator('[data-news-category="all"]').click()
        page.wait_for_function("document.querySelector('#agroNewsTrack a')?.textContent.includes('España aprueba')", timeout=8000)
        if page.locator('#agroNewsArticle').is_visible():
            page.locator('#agroNewsBackList').evaluate('(el) => el.click()')
        page.locator('[data-news-category="agriculture"]').click()
        page.wait_for_function("document.querySelector('#agroNewsTrack a')?.textContent === 'Noticia agraria de prueba'", timeout=8000)
        assert page.locator('[data-news-category="agriculture"]').get_attribute('aria-pressed') == 'true'
        page.locator('[data-news-category="all"]').click()
        page.wait_for_function("document.querySelector('#agroNewsTrack a')?.textContent.includes('España aprueba')", timeout=8000)
        # The ticker animation test requires a user preference that permits motion.
        page.emulate_media(reduced_motion='no-preference')
        for lang, headline, summary, label in [
            ('ar','عنوان عربي تجريبي','ملخص عربي تجريبي','آخر الأخبار'),
            ('es','España aprueba una nueva medida para trabajadores agrícolas','El Gobierno anuncia una nueva medida para el empleo agrícola en España.','ÚLTIMA HORA'),
            ('en','English test headline','English test summary','BREAKING NEWS'),
            ('fr','Titre français de test','Résumé français de test','DERNIÈRES INFOS')
        ]:
            if page.locator('#agroNewsArticle').is_visible():
                page.locator('#agroNewsBackList').evaluate('(el) => el.click()')
            switch_language(page, lang)
            page.wait_for_function('(expected) => document.querySelector("#agroNewsTrack a")?.textContent === expected', arg=headline, timeout=8000)
            assert page.locator('#agroNewsLabel').inner_text() == label
            navigate(page, 'home')
            page.wait_for_function("!document.querySelector('#agroNewsTicker').hidden")
            page.wait_for_function("document.querySelector('#agroNewsTrack a')?.getBoundingClientRect().width > 0", timeout=8000)
            page.wait_for_function("document.querySelector('#agroNewsTrack')?.getAnimations().length > 0", timeout=5000)
            ticker = page.locator('#agroNewsTrack')
            state = ticker.evaluate("""async el => {
                const anchors = Array.from(el.querySelectorAll('a'));
                const viewport = el.parentElement.getBoundingClientRect();
                const first = anchors[0];
                const style = getComputedStyle(el);
                const x1 = new DOMMatrixReadOnly(style.transform).m41;
                await new Promise(resolve => setTimeout(resolve, 1000));
                const x2 = new DOMMatrixReadOnly(getComputedStyle(el).transform).m41;
                const visible = anchors.map(a => ({text:a.textContent,rect:a.getBoundingClientRect()})).filter(a => a.rect.right > viewport.left && a.rect.left < viewport.right);
                return {
                    direction:el.parentElement.parentElement.dataset.newsDirection,
                    viewportDirection:getComputedStyle(el.parentElement).direction,
                    viewportJustify:getComputedStyle(el.parentElement).justifyContent,
                    anchorDirection:first?.dir,
                    whiteSpace:first ? getComputedStyle(first).whiteSpace : '',
                    text:first?.textContent,
                    animationName:style.animationName,
                    keyframes:el.getAnimations()[0]?.effect?.getKeyframes().map(frame=>frame.transform)||[],
                    duplicateCount:anchors.length,
                    firstTitle:first?.textContent,
                    secondSequenceTitle:anchors[Math.floor(anchors.length/2)]?.textContent,
                    viewport:{left:viewport.left,right:viewport.right},
                    visibleStart:visible[0]?{text:visible[0].text,left:visible[0].rect.left,right:visible[0].rect.right}:null,
                    delta:x2-x1
                };
            }""")
            assert state['direction'] == ('rtl' if lang == 'ar' else 'ltr'), (lang, state)
            assert state['anchorDirection'] == ('rtl' if lang == 'ar' else 'ltr'), (lang, state)
            assert state['whiteSpace'] == 'nowrap' and state['text'], (lang, state)
            assert state['viewportDirection'] == ('rtl' if lang == 'ar' else 'ltr'), (lang, state)
            assert state['viewportJustify'] in ('flex-start','flow-start','start'), (lang, state)
            assert len(state['keyframes']) == 2, (lang, state)
            assert (state['keyframes'][0].startswith('translateX(0') and state['keyframes'][1].startswith('translateX(-')) if lang == 'ar' else (state['keyframes'][0].startswith('translateX(-') and state['keyframes'][1].startswith('translateX(0')), (lang, state)
            assert state['duplicateCount'] >= 2 and state['firstTitle'] == state['secondSequenceTitle'], (lang, state)
            assert (state['delta'] < -0.5 if lang == 'ar' else state['delta'] > 0.5), (lang, state)
            assert state['visibleStart'] and state['visibleStart']['text'] == headline, (lang, state)
            if lang == 'ar':
                assert state['visibleStart']['right'] >= state['viewport']['right'] - 110, (lang, state)
            else:
                assert state['visibleStart']['left'] <= state['viewport']['left'] + 110, (lang, state)
            expected_category = {'ar':'الزراعة','es':'Agricultura','en':'Agriculture','fr':'Agriculture'}[lang]
            assert page.locator('[data-news-category="agriculture"]').inner_text() == expected_category
            ticker.locator('a').first.evaluate('(el) => el.click()')
            page.wait_for_function('(expected) => document.querySelector("#agroNewsArticleSummary")?.textContent === expected', arg=summary, timeout=8000)
            assert page.locator('#agroNewsArticleTitle').inner_text() == headline
            assert page.locator('html').get_attribute('dir') == ('rtl' if lang == 'ar' else 'ltr')
        # Switching language while an article is open must translate the detail too.
        switch_language(page, 'ar')
        page.wait_for_function("document.querySelector('#agroNewsArticleTitle').textContent === 'عنوان عربي تجريبي' && document.querySelector('#agroNewsArticleSummary').textContent === 'ملخص عربي تجريبي'", timeout=8000)
        assert page.locator('html').get_attribute('dir') == 'rtl'
        page.locator('#agroBackButton').click()
        page.wait_for_function("!document.querySelector('#agroPageHome').hidden")
        print('PASS: Spain news ticker, four-language translation, and in-app article details')
        # End-to-end encrypted vault transfer: create, encrypt, export, import on a
        # separate browser profile, unlock with the original passphrase, and recover bytes.
        vault_context_a = browser.new_context(viewport={'width':390,'height':844})
        vault_context_b = browser.new_context(viewport={'width':390,'height':844})
        try:
            vault_page_a = vault_context_a.new_page()
            vault_page_a.goto(origin + '/index.html', wait_until='domcontentloaded')
            navigate(vault_page_a, 'documents')
            vault_page_a.locator('#documentVault').scroll_into_view_if_needed()
            toggle = vault_page_a.locator('#vaultTogglePassword')
            toggle.click()
            assert vault_page_a.locator('#vaultPassword').get_attribute('type') == 'text'
            assert toggle.get_attribute('aria-pressed') == 'true'
            vault_page_a.locator('#vaultPassword').fill('Prueba segura 2026!')
            toggle.click()
            assert vault_page_a.locator('#vaultPassword').get_attribute('type') == 'password'
            assert toggle.get_attribute('aria-pressed') == 'false'
            vault_page_a.locator('#vaultUnlock').click()
            vault_page_a.wait_for_function("document.querySelector('#vaultPanel') && !document.querySelector('#vaultPanel').classList.contains('hidden')", timeout=10000)
            original_bytes = base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l2cAAAAASUVORK5CYII=')
            vault_page_a.locator('#vaultFiles').set_input_files({'name':'documento-prueba.png','mimeType':'image/png','buffer':original_bytes})
            vault_page_a.locator('#vaultSave').click()
            vault_page_a.get_by_text('documento-prueba.png', exact=True).wait_for(timeout=10000)
            with vault_page_a.expect_download() as exported:
                vault_page_a.locator('#vaultExport').click()
            archive_path = ARTIFACTS / 'vault-transfer-test.agrovault'
            exported.value.save_as(str(archive_path))
            assert archive_path.stat().st_size > 100
            vault_page_a.locator('#vaultLock').click()

            vault_page_b = vault_context_b.new_page()
            vault_page_b.goto(origin + '/index.html', wait_until='domcontentloaded')
            navigate(vault_page_b, 'documents')
            vault_page_b.locator('#documentVault').scroll_into_view_if_needed()
            vault_page_b.locator('#vaultImportFile').set_input_files(str(archive_path))
            vault_page_b.on('dialog', lambda dialog: dialog.accept())
            vault_page_b.locator('#vaultImport').click()
            vault_page_b.wait_for_function("document.querySelector('#vaultStatus')?.textContent.includes('importada') || document.querySelector('#vaultStatus')?.textContent.includes('imported') || document.querySelector('#vaultStatus')?.textContent.includes('importée')", timeout=10000)
            vault_page_b.locator('#vaultPassword').fill('Prueba segura 2026!')
            vault_page_b.locator('#vaultUnlock').click()
            vault_page_b.get_by_text('documento-prueba.png', exact=True).wait_for(timeout=10000)
            with vault_page_b.expect_download() as recovered:
                vault_page_b.locator('#vaultList').get_by_role('button').filter(has_text='Descargar').click()
            recovered_path = ARTIFACTS / 'vault-recovered.png'
            recovered.value.save_as(str(recovered_path))
            assert recovered_path.read_bytes() == original_bytes, 'Imported encrypted document must decrypt to the exact original bytes'
            print('PASS: encrypted vault backup exports, imports into a separate profile, unlocks, and restores original document bytes')
        finally:
            vault_context_a.close()
            vault_context_b.close()

        # Exercise the new step-by-step claim guide and its client-side letter builder on a real mobile viewport.
        claim_page = context.new_page()
        claim_external_requests = []
        claim_page.on('request', lambda request: claim_external_requests.append(request.url) if not request.url.startswith(origin) else None)
        try:
            claim_response = claim_page.goto(origin + '/reclamar-horas-extra-no-pagadas-paso-a-paso/', wait_until='domcontentloaded', timeout=12000)
            assert claim_response and claim_response.status == 200, 'Overtime claim guide must load successfully'
            assert 'Cómo reclamar horas extra no pagadas' in claim_page.title()
            claim_page.get_by_role('heading', name='Cómo reclamar horas extra no pagadas paso a paso en España').wait_for()
            claim_page.locator('#claim-worker').fill('Trabajador de prueba')
            claim_page.locator('#claim-company').fill('Empresa de prueba')
            claim_page.locator('#claim-period').fill('octubre de 2026')
            claim_page.locator('#claim-hours').fill('8')
            claim_page.locator('#claim-amount').fill('120 EUR')
            claim_page.locator('#claim-generate').click()
            draft = claim_page.locator('#claim-letter').input_value()
            assert 'Trabajador de prueba' in draft and 'Empresa de prueba' in draft and '8 horas' in draft, 'Letter builder must insert the worker inputs'
            context.grant_permissions(['clipboard-read', 'clipboard-write'], origin=origin)
            claim_page.locator('#claim-copy').click()
            claim_page.wait_for_function("async () => (await navigator.clipboard.readText()).includes('Trabajador de prueba')", timeout=5000)
            claim_dims = claim_page.evaluate('({client:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth})')
            assert claim_dims['client'] == claim_dims['scroll'], claim_dims
            assert not claim_external_requests, 'The guide and its letter builder must not send entered data to external services'
            print('PASS: overtime claim guide loads on mobile, generates and copies a local letter draft, and has no horizontal overflow or external data requests')
        finally:
            claim_page.close()


        # Verify the Spanish, Arabic RTL and French dismissal guides on the mobile viewport.
        for dismissal_path, expected_lang, expected_direction, expected_text in [
            ('/que-hacer-si-me-despiden-en-espana/', 'es', 'ltr', '20 días hábiles'),
            ('/ar/que-hacer-si-me-despiden-en-espana/', 'ar', 'rtl', '20 يوم عمل'),
            ('/fr/que-faire-apres-un-licenciement-en-espagne/', 'fr', 'ltr', '20 jours ouvrables'),
        ]:
            guide_page = context.new_page()
            guide_requests = []
            guide_page.on('request', lambda request: guide_requests.append(request.url) if not request.url.startswith(origin) else None)
            try:
                guide_response = guide_page.goto(origin + dismissal_path, wait_until='domcontentloaded', timeout=12000)
                assert guide_response and guide_response.status == 200, f'Dismissal guide must load: {dismissal_path}'
                assert guide_page.locator('html').get_attribute('lang') == expected_lang, f'Wrong language: {dismissal_path}'
                actual_dir = guide_page.locator('html').get_attribute('dir') or 'ltr'
                assert actual_dir == expected_direction, f'Wrong text direction: {dismissal_path}: {actual_dir}'
                guide_page.locator('h1').wait_for()
                assert expected_text in guide_page.locator('body').inner_text(), f'Dismissal deadline missing: {dismissal_path}'
                assert guide_page.locator('input[type=checkbox]').count() == 6, f'Checklist must expose six steps: {dismissal_path}'
                guide_dims = guide_page.evaluate('({client:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth})')
                assert guide_dims['client'] == guide_dims['scroll'], f'Horizontal overflow: {dismissal_path}: {guide_dims}'
                assert not guide_requests, f'Dismissal guide must not send requests to external services: {dismissal_path}'
            finally:
                guide_page.close()
        print('PASS: Spanish, Arabic RTL and French dismissal guides load on mobile with correct language, deadline, six-step checklist and no overflow or external requests')

        # Check the new local-only payslip review calculator on a real mobile viewport.
        payroll_page = context.new_page()
        payroll_external_requests = []
        payroll_page.on('request', lambda request: payroll_external_requests.append(request.url) if not request.url.startswith(origin) else None)
        try:
            payroll_response = payroll_page.goto(origin + '/revisar-nomina-y-convenio-espana/', wait_until='domcontentloaded', timeout=12000)
            assert payroll_response and payroll_response.status == 200, 'Payroll review page must load successfully'
            assert 'Cómo revisar una nómina' in payroll_page.title()
            payroll_page.locator('#gross').fill('1500')
            payroll_page.locator('#deductions').fill('300')
            payroll_page.locator('#net').fill('1200')
            payroll_page.locator('#bank').fill('1150')
            payroll_page.locator('#expected').fill('1500')
            payroll_page.locator('#payroll-days').fill('20')
            payroll_page.locator('#own-days').fill('18')
            payroll_page.locator('#payroll-review-form button[type=submit]').click()
            payroll_page.locator('#review-result').wait_for(state='visible')
            assert 'El ingreso bancario y el neto de la nómina son distintos.' in payroll_page.locator('#review-rows').inner_text()
            payroll_page.locator('#language').select_option('ar')
            assert payroll_page.locator('html').get_attribute('dir') == 'rtl'
            assert payroll_page.locator('h1').inner_text() == 'راجع كشف راتبك وتحقق من الاتفاقية الجماعية'
            dims = payroll_page.evaluate('({client:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth})')
            assert dims['client'] == dims['scroll'], dims
            assert not payroll_external_requests, 'Payslip values must not trigger external requests'
            print('PASS: payslip review loads on mobile, compares amounts and days, switches to Arabic RTL, and sends no external requests')
        finally:
            payroll_page.close()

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
        if os.environ.get('AGRODIAS_LIVE_PORTAL_PROBES') == '1':
            # Inspect the public SCE offers page's API calls without recording authorization values.
            sce_probe_page = browser.new_page(viewport={'width': 1280, 'height': 900})
            sce_requests = []
            sce_responses = []

            def capture_sce_request(request):
                if request.resource_type in ('xhr', 'fetch') or 'serele-inter' in request.url.lower() or 'authtoken' in request.url.lower() or 'ofertas' in request.url.lower():
                    headers = request.headers
                    authorization = headers.get('authorization', '')
                    sce_requests.append({'method': request.method, 'url': request.url.split('?')[0], 'query_present': '?' in request.url, 'resource_type': request.resource_type, 'header_names': sorted(headers.keys()), 'authorization_present': bool(authorization), 'authorization_scheme': authorization.split(' ')[0] if authorization else '', 'authorization_length': len(authorization)})

            def capture_sce_response(response):
                if response.request.resource_type in ('xhr', 'fetch') or 'serele-inter' in response.url.lower() or 'authtoken' in response.url.lower() or 'ofertas' in response.url.lower():
                    sce_responses.append(response)

            try:
                sce_probe_page.on('request', capture_sce_request)
                sce_probe_page.on('response', capture_sce_response)
                sce_probe_page.goto('https://www.gobiernodecanarias.org/empleo/sce/principal/componentes/buscadores_angular/index_ofertas_empleo.jsp', wait_until='domcontentloaded', timeout=30000)
                sce_probe_page.wait_for_timeout(8000)
                print('SCE_BROWSER_REQUESTS', sce_requests[:60])
                sce_response_summaries = []
                for response in sce_responses[:60]:
                    item = {'url': response.url.split('?')[0], 'status': response.status, 'content_type': response.headers.get('content-type', '')}
                    if 'json' in item['content_type'].lower():
                        try:
                            payload = response.json()
                            if isinstance(payload, list):
                                item['count'] = len(payload)
                                if payload and isinstance(payload[0], dict):
                                    item['first_item_keys'] = list(payload[0].keys())[:40]
                            elif isinstance(payload, dict):
                                item['top_keys'] = list(payload.keys())[:40]
                                for key, value in payload.items():
                                    if isinstance(value, list):
                                        item['list_key'] = key
                                        item['list_count'] = len(value)
                                        if value and isinstance(value[0], dict):
                                            item['first_item_keys'] = list(value[0].keys())[:40]
                                        break
                        except Exception:
                            pass
                    sce_response_summaries.append(item)
                print('SCE_BROWSER_RESPONSES', sce_response_summaries)
                try:
                    storage_info = sce_probe_page.evaluate("""() => {
                        const inspect = store => Object.keys(store).map(key => ({key, value_length: (store.getItem(key) || '').length}));
                        return {
                            local_storage: inspect(localStorage),
                            session_storage: inspect(sessionStorage),
                            cookie_names: document.cookie.split(';').map(item => item.trim().split('=')[0]).filter(Boolean),
                            window_auth_keys: Object.keys(window).filter(key => /token|auth/i.test(key)).slice(0, 40)
                        };
                    }""")
                    print('SCE_BROWSER_STORAGE', storage_info)
                except Exception as error:
                    print('SCE_BROWSER_STORAGE_ERROR', str(error)[:200])
            except Exception as error:
                print('SCE_BROWSER_PROBE_ERROR', str(error)[:300])
            finally:
                sce_probe_page.close()

            # Diagnose official public employment portals before attempting a scraper.
            # Log endpoint paths and response shapes only; never log auth values or personal data.
            for portal_name, portal_url in [
                ('SAE', 'https://saempleo.es/ags/candidaturas/lista-ofertas-publicas/lista'),
                ('CAMARA_CEUTA', 'https://camaradeceuta.es/ofertas-de-empleo-2026/'),
            ]:
                probe = browser.new_page(viewport={'width': 1280, 'height': 900})
                portal_requests = []
                portal_responses = []

                def capture_portal_request(request):
                    url = request.url
                    lower = url.lower()
                    if request.resource_type in ('xhr', 'fetch') or any(token in lower for token in ('api', 'oferta', 'empleo', 'candidatura')):
                        from urllib.parse import urlparse, parse_qs
                        parsed = urlparse(url)
                        portal_requests.append({
                            'method': request.method,
                            'host': parsed.netloc,
                            'path': parsed.path,
                            'query_keys': sorted(parse_qs(parsed.query).keys()),
                            'query_preview': {key: parse_qs(parsed.query).get(key, [''])[0] for key in ('codIdioma', 'numRegistros', 'registroInicial') if key in parse_qs(parsed.query)},
                            'resource_type': request.resource_type,
                            'header_names': sorted(request.headers.keys()),
                            'api_key_length': len(request.header_value('api_key') or ''),
                            'authorization_present': bool(request.headers.get('authorization')),
                            'post_data_preview': (request.post_data or '')[:2500] if request.method == 'POST' and ('ofertaspublicadas' in parsed.path.lower() or 'trabajaceuta' in parsed.netloc.lower() or 'lanbide-api/ofertasempleo/consultaofertasempleo' in parsed.path.lower()) else ''
                        })

                def capture_portal_response(response):
                    request = response.request
                    if request.resource_type in ('xhr', 'fetch') or any(token in response.url.lower() for token in ('api', 'oferta', 'empleo', 'candidatura')):
                        portal_responses.append(response)

                try:
                    probe.on('request', capture_portal_request)
                    probe.on('response', capture_portal_response)
                    probe.goto(portal_url, wait_until='domcontentloaded', timeout=30000)
                    probe.wait_for_timeout(7000)
                    page_summary = probe.evaluate("""() => ({
                        title: document.title,
                        url: location.href,
                        body_length: document.body?.innerText?.length || 0,
                        body_preview: (document.body?.innerText || '').slice(0, 900),
                        scripts: Array.from(document.scripts).map(s => s.src).filter(Boolean).slice(0, 30),
                        forms: Array.from(document.forms).map(f => ({action: f.action, method: f.method})).slice(0, 20),
                        links: Array.from(document.querySelectorAll('a[href]')).map(a => ({text: (a.innerText || '').trim().slice(0, 100), href: a.href})).filter(a => /oferta|empleo|trabajo/i.test(a.text + ' ' + a.href)).slice(0, 40)
                    })""")
                    response_summaries = []
                    for response in portal_responses[:80]:
                        item = {
                            'url': response.url.split('?')[0],
                            'status': response.status,
                            'content_type': response.headers.get('content-type', '')
                        }
                        if 'json' in item['content_type'].lower():
                            try:
                                payload = response.json()
                                sample_fields = ['codigo','tipoOferta','referencia','fechaInicio','fechaFin','fechaPublicacion','fechaModificacion','descEmpleo','descPuesto','codPais','descPais','descProvincia','codMunicipio','descMunicipio','modalidadContratacion','discapacidad','numPlazas','medio','urlAmigable','fechaPublicacion_ISO','fechaInicio_ISO','fechaModificacion_ISO','idOferta','denominacionPuesto','pais','provincia','municipio','tipoContrato','salarioMensualBrutoMinimo','jornadaLaboral']
                                if isinstance(payload, list):
                                    item['count'] = len(payload)
                                    if payload and isinstance(payload[0], dict):
                                        item['first_item_keys'] = list(payload[0].keys())[:50]
                                        item['first_item_sample'] = {key: payload[0].get(key) for key in sample_fields if key in payload[0]}
                                elif isinstance(payload, dict):
                                    item['top_keys'] = list(payload.keys())[:50]
                                    for key, value in payload.items():
                                        if isinstance(value, list):
                                            item['list_key'] = key
                                            item['list_count'] = len(value)
                                            if value and isinstance(value[0], dict):
                                                item['first_item_keys'] = list(value[0].keys())[:50]
                                                item['first_item_sample'] = {field: value[0].get(field) for field in sample_fields if field in value[0]}
                                            break
                            except Exception:
                                pass
                        response_summaries.append(item)
                    if portal_name == 'CAMARA_CEUTA':
                        ceuta_text = probe.locator('body').inner_text()
                        assert 'Comercial de Desarrollo de Negocio' in ceuta_text and '23/12/2026' in ceuta_text, 'Ceuta Chamber current job listing is missing'
                        assert 'Selección finalizada' in ceuta_text, 'Ceuta Chamber closed selections are not clearly marked'
                        assert 'Publicado hace 5 años' not in ceuta_text, 'Stale Trabaja Ceuta listings detected in replacement portal'
                        print('PASS: Ceuta Chamber portal shows current listings and marks closed selections')
                    print(portal_name + '_BROWSER_PAGE', page_summary)
                    print(portal_name + '_BROWSER_REQUESTS', portal_requests[:100])
                    print(portal_name + '_BROWSER_RESPONSES', response_summaries)
                except Exception as error:
                    print(portal_name + '_BROWSER_PROBE_ERROR', str(error)[:300])
                finally:
                    probe.close()



        else:
            print('SKIP: live SCE/SAE/Ceuta portal probes (set AGRODIAS_LIVE_PORTAL_PROBES=1 to run separately)')

        # Measure visual stability on the deployed production URL as well as the local mock.
        live_context = browser.new_context(viewport={'width':390,'height':844}, device_scale_factor=1, is_mobile=True, has_touch=True, service_workers='block')
        try:
            live_page = live_context.new_page()
            live_page.add_init_script("""(() => { window.__agroLiveShifts=[]; try { const observer=new PerformanceObserver(list => { for (const entry of list.getEntries()) { if (!entry.hadRecentInput) window.__agroLiveShifts.push({value:entry.value,startTime:Math.round(entry.startTime),sources:(entry.sources||[]).map(source=>({node:source.node?.outerHTML?.slice(0,180)||'',previousRect:source.previousRect,currentRect:source.currentRect}))}); } }); observer.observe({type:'layout-shift',buffered:true}); } catch (error) { window.__agroLiveShiftError=String(error); } })(); """)
            live_page.goto('https://agrodias.es/', wait_until='domcontentloaded', timeout=45000)
            live_page.wait_for_timeout(8000)
            print('LIVE_LAYOUT_SHIFT_AUDIT', json.dumps(live_page.evaluate("""async () => { const [robotsResponse,sitemapResponse,swResponse,homeResponse]=await Promise.all([fetch('/robots.txt'),fetch('/sitemap.xml'),fetch('/sw.js'),fetch('/',{cache:'no-store'})]); const [robotsText,sitemapText]=await Promise.all([robotsResponse.text(),sitemapResponse.text()]); const urls=Array.from(sitemapText.matchAll(/<loc>(.*?)<\/loc>/g),match=>match[1]); return {url:location.href,title:document.title,viewport:{width:innerWidth,height:innerHeight},dimensions:{client:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth},entries:window.__agroLiveShifts||[],total:(window.__agroLiveShifts||[]).reduce((sum,item)=>sum+item.value,0),observer_error:window.__agroLiveShiftError||null,canonical:document.querySelector('link[rel=canonical]')?.href||null,robotsMeta:document.querySelector('meta[name=robots]')?.content||null,robots:{status:robotsResponse.status,allowAll:/User-agent:\s*\*\s*Allow:\s*\//i.test(robotsText),sitemapReference:robotsText.includes('https://agrodias.es/sitemap.xml')},sitemap:{status:sitemapResponse.status,urlCount:urls.length,uniqueCount:new Set(urls).size,includesHome:urls.includes('https://agrodias.es/')},serviceWorker:{status:swResponse.status,contentType:swResponse.headers.get('content-type')},securityHeaders:Object.fromEntries(['strict-transport-security','x-frame-options','x-content-type-options','referrer-policy','permissions-policy','content-security-policy'].map(name=>[name,homeResponse.headers.get(name)]))}; }""")))
        except Exception as error:
            print('LIVE_LAYOUT_SHIFT_AUDIT_SKIPPED', str(error)[:300])
        finally:
            live_context.close()

    finally:
        browser.close()
        server.shutdown()
        server.server_close()