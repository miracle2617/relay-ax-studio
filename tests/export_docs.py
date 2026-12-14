#!/usr/bin/env python3
"""RELAY AX STUDIO — 브라우저에서 실제 생성한 Office 파일을 꺼내 tests/out/docs 에 저장.

Playwright 로 앱을 열고, 업무 템플릿별로 예시 데이터를 붙인 뒤
RELAY_APP.exportBase64() 로 .xlsx/.docx/.pptx 를 받아 디스크에 쓴다.
이 파일들을 tests/qa_ooxml.py 로 XSD 검증한다.

사용: python3 tests/export_docs.py
"""
import base64
import functools
import http.server
import json
import os
import socketserver
import sys
import threading
import time

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'tests', 'out', 'docs')
PORT = 8124


class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        '.js': 'text/javascript',
        '.woff2': 'font/woff2',
    }

    def log_message(self, *args):
        pass


def serve():
    handler = functools.partial(Handler, directory=ROOT)
    socketserver.TCPServer.allow_reuse_address = True
    httpd = socketserver.ThreadingTCPServer(('127.0.0.1', PORT), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd


KINDS = ['sales', 'minutes', 'inbox', 'api', 'quote', 'stock', 'gov24', 'report']


def main():
    os.makedirs(OUT, exist_ok=True)
    httpd = serve()
    from playwright.sync_api import sync_playwright

    written = []
    errors = []
    with sync_playwright() as p:
        browser = p.chromium.launch()
        ctx = browser.new_context(viewport={'width': 1440, 'height': 900}, accept_downloads=True)
        page = ctx.new_page()
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto(f'http://127.0.0.1:{PORT}/', wait_until='networkidle')
        page.wait_for_selector('.node')

        for kind in KINDS:
            page.click(f'[data-act="use-template"][data-v="{kind}"]')
            time.sleep(0.15)
            page.click('[data-act="sample-data"]')
            time.sleep(0.2)
            page.evaluate('() => RELAY_APP.buildAll()')
            report = page.evaluate('() => RELAY_APP.reportJson()')
            for fmt in ('xlsx', 'docx', 'pptx'):
                try:
                    data = page.evaluate(f'() => RELAY_APP.exportBase64("{fmt}")')
                    path = os.path.join(OUT, f'{kind}.{fmt}')
                    with open(path, 'wb') as f:
                        f.write(base64.b64decode(data['b64']))
                    written.append((path, data['size'], kind, len(report.get('sections', []))))
                except Exception as e:
                    errors.append(f'{kind}.{fmt}: {e}')
            if kind == 'minutes':
                for fmt, ext in (('md', 'md'), ('html', 'html')):
                    data = page.evaluate(f'() => RELAY_APP.exportBase64("{fmt}")')
                    with open(os.path.join(OUT, f'{kind}.{ext}'), 'wb') as f:
                        f.write(base64.b64decode(data['b64']))
            # 인라인 편집 → 다운로드 반영 확인
            if kind == 'sales':
                page.click('[data-act="rtab"][data-v="doc"]')
                page.click('[data-act="doc-format"][data-v="docx"]')
                time.sleep(0.2)
                page.evaluate("""() => {
                  const el = document.querySelector('[data-path="title"]');
                  if (el) { el.textContent = '12월 2주차 매출 보고 (편집본)'; el.dispatchEvent(new Event('input', {bubbles:true})); }
                }""")
                time.sleep(0.5)
                with page.expect_download() as dl:
                    page.click('[data-act="download"]')
                d = dl.value
                p2 = os.path.join(OUT, 'edited-sales.docx')
                d.save_as(p2)
                written.append((p2, os.path.getsize(p2), 'sales-edited', 0))

        browser.close()
    httpd.shutdown()

    for path, size, kind, secs in written:
        print(f'{os.path.relpath(path, ROOT):48s} {size/1024:8.1f} KB  ({kind}, 섹션 {secs})')
    if errors:
        print('\n오류:')
        for e in errors:
            print(' -', e)
        return 1
    print(f'\n{len(written)}개 파일 생성 완료')
    return 0


if __name__ == '__main__':
    sys.exit(main())
