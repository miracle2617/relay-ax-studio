#!/usr/bin/env python3
"""RELAY AX STUDIO — 브라우저 안에서 .xlsx 를 실제로 읽는지 검증.

앱이 만든 sales.xlsx(5시트)를 첨부해 파싱 → 분석 → 문서 생성까지 확인한다.
(DecompressionStream 기반 ZIP 해제 + 시트 XML 파싱 경로 검증)

사용: python3 tests/qa_xlsx_read.py
"""
import functools
import http.server
import json
import os
import socketserver
import sys
import threading
import time

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT = 8127


class H(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, '.js': 'text/javascript', '.woff2': 'font/woff2'}

    def log_message(self, *a):
        pass


def main():
    sample = os.path.join(ROOT, 'tests', 'out', 'docs', 'sales.xlsx')
    if not os.path.exists(sample):
        print('sales.xlsx 가 없습니다. 먼저 tests/export_docs.py 를 실행하세요.')
        return 2

    socketserver.TCPServer.allow_reuse_address = True
    httpd = socketserver.ThreadingTCPServer(('127.0.0.1', PORT), functools.partial(H, directory=ROOT))
    threading.Thread(target=httpd.serve_forever, daemon=True).start()

    from playwright.sync_api import sync_playwright
    errors = []
    out = {}
    with sync_playwright() as p:
        b = p.chromium.launch()
        c = b.new_context(viewport={'width': 1440, 'height': 900})
        pg = c.new_page()
        pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
        pg.goto(f'http://127.0.0.1:{PORT}/', wait_until='networkidle')
        pg.wait_for_selector('.node')
        pg.set_input_files('#fileInput', sample)
        pg.wait_for_selector('.file', timeout=15000)
        time.sleep(1.2)
        out['files'] = pg.evaluate("() => [...document.querySelectorAll('.file-name')].map(e=>e.textContent)")
        out['attach_log'] = pg.evaluate("() => (RELAY_APP.state.run.logs.slice(-1)[0]||{}).msg || ''")
        rep = pg.evaluate("() => { const r = RELAY_APP.buildAll(); return {kpis: r.kpis, sections: r.sections.map(s=>({h:s.heading, rows:(s.table?s.table.rows.length:0)})), sheets: r.sheets.map(s => [s.name, (s.rows ? s.rows.length : (s.blocks||[]).reduce((a,b)=>a+(b.rows?b.rows.length:0),0))]), lead: r.lead}; }")
        out['kpis'] = rep['kpis']
        out['sections'] = rep['sections']
        out['sheets'] = rep['sheets']
        out['lead'] = rep['lead']
        # xlsx 로 다시 내보내기(왕복) — 예외 없이 생성되는지
        out['roundtrip_size'] = pg.evaluate("() => RELAY_APP.exportBase64('xlsx').size")
        pg.screenshot(path=os.path.join(ROOT, 'tests', 'out', '20-desktop-xlsx-read.png'))
        b.close()
    httpd.shutdown()

    print(json.dumps(out, ensure_ascii=False, indent=2))
    ok = (out.get('kpis') and any('원' in str(k.get('value')) for k in out['kpis'])
          and len(out.get('sheets', [])) >= 3 and not errors)
    print('\n통과' if ok else '\n실패')
    if errors:
        for e in errors[:5]:
            print(' -', e[:200])
    return 0 if ok else 1


if __name__ == '__main__':
    sys.exit(main())
