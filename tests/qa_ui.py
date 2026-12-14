#!/usr/bin/env python3
"""RELAY AX STUDIO — 로컬 UI/기능/콘솔 통합 검증.

파이썬 표준 라이브러리 HTTP 서버로 프로젝트를 서빙하고 Playwright(Chromium)로
데스크톱(1440×900) · 모바일(390×844)을 열어 다음을 확인한다.

  1. 콘솔 오류 0건 · 페이지 오류 0건 · 요청 실패 0건
  2. 3단 레이아웃 / 가로 스크롤 없음 (1440, 390)
  3. 워크플로우 실행 → 승인 카드(허락·세션 허락·거절) → 문서 산출
  4. Word/Excel/PPT 미리보기 · 확장 보기 · 인라인 편집
  5. relay.yaml 양방향(적용·오류 차단)
  6. XSS 주입 무력화
  7. 커넥터 실HTTP 테스트 결과 표시(정직한 구분)
  8. Live AI 오류 표면화(가짜 키 → HTTP 401 안내)
  9. 다크 테마 렌더링

사용: python3 tests/qa_ui.py [--url https://...] [--keep]
출력: tests/out/*.png, tests/out/console.json, tests/out/checks.json
종료코드 0 = 통과
"""
import argparse
import functools
import http.server
import json
import os
import re
import socketserver
import sys
import threading
import time
import traceback

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'tests', 'out')
PORT = 8123

XSS = "<img src=x onerror=\"window.__xss=1\">"


class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        '.js': 'text/javascript',
        '.woff2': 'font/woff2',
        '.svg': 'image/svg+xml',
        '.csv': 'text/plain; charset=utf-8',
    }

    def log_message(self, *args):
        pass

    def _mock(self):
        body = json.dumps({'error': {'message': 'Incorrect API key provided: sk-****', 'type': 'invalid_request_error'}}).encode()
        self.send_response(401)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Headers', '*')
        self.send_header('Access-Control-Allow-Methods', 'POST, GET, OPTIONS')
        self.send_header('Content-Type', 'application/json')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        if self.path.startswith('/__mock/'):
            self.send_response(204)
            self.send_header('Access-Control-Allow-Origin', '*')
            self.send_header('Access-Control-Allow-Headers', '*')
            self.send_header('Access-Control-Allow-Methods', 'POST, GET, OPTIONS')
            self.end_headers()
            return
        super().do_OPTIONS()

    def do_GET(self):
        if self.path.startswith('/__mock/'):
            return self._mock()
        return super().do_GET()

    def do_POST(self):
        if self.path.startswith('/__mock/'):
            return self._mock()
        return super().do_POST()


def serve():
    handler = functools.partial(Handler, directory=ROOT)
    socketserver.TCPServer.allow_reuse_address = True
    httpd = socketserver.ThreadingTCPServer(('127.0.0.1', PORT), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd


def wait_status(page, pattern, timeout_ms=30000, quiet=False):
    deadline = time.time() + timeout_ms / 1000.0
    last = ''
    while time.time() < deadline:
        try:
            last = page.evaluate("() => (document.querySelector('#runStatusText')||{}).textContent || ''")
        except Exception:
            last = ''
        if re.search(pattern, last or ''):
            return last
        time.sleep(0.2)
    if not quiet:
        raise RuntimeError(f'상태 대기 실패: {last!r} (기대 {pattern})')
    return last


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--url', default=None)
    ap.add_argument('--keep', action='store_true')
    args = ap.parse_args()

    os.makedirs(OUT, exist_ok=True)
    httpd = None if args.url else serve()
    base = args.url or f'http://127.0.0.1:{PORT}/'

    from playwright.sync_api import sync_playwright

    errors, warnings, logs = [], [], []
    ph = {'v': 'main'}  # 지금 어느 단계인지 — 의도적으로 유발한 오류를 구분하기 위해
    result = {'url': base, 'checks': {}}
    ck = result['checks']
    failures = []

    def shot(page, name, full=False):
        page.screenshot(path=os.path.join(OUT, name), full_page=full)

    with sync_playwright() as p:
        browser = p.chromium.launch()
        ctx = browser.new_context(viewport={'width': 1440, 'height': 900}, accept_downloads=True, locale='ko-KR')
        page = ctx.new_page()

        def on_console(msg):
            e = {'type': msg.type, 'text': msg.text, 'phase': ph['v']}
            logs.append(e)
            if msg.type == 'error':
                errors.append(e)
            elif msg.type == 'warning':
                warnings.append(e)

        page.on('console', on_console)
        page.on('pageerror', lambda e: errors.append({'type': 'pageerror', 'text': str(e), 'phase': ph['v']}))
        page.on('requestfailed', lambda r: errors.append({'type': 'requestfailed', 'text': f'{r.url} {r.failure}'}))

        page.goto(base, wait_until='networkidle')
        page.wait_for_selector('.node', timeout=15000)
        time.sleep(0.4)

        ck['title'] = page.title()
        ck['nodes'] = page.locator('.node').count()
        ck['templates'] = page.locator('.tpl').count()
        ck['connectors'] = page.evaluate("() => document.querySelectorAll('.conn').length")
        ck['scroll_1440'] = [page.evaluate("() => document.documentElement.scrollWidth"), 1440]
        ck['font_loaded'] = page.evaluate("() => document.fonts.check('12px RelaySans')")
        shot(page, '01-desktop-idle.png')

        # --- 데이터 첨부 + 실행 + 승인
        page.click('[data-act="sample-data"]')
        time.sleep(0.3)
        ck['files'] = page.locator('.file').count()

        page.click('#runBtn')
        try:
            page.wait_for_selector('[data-act="approve-allow"]', timeout=20000)
            ck['approval_card'] = True
            ck['approval_targets'] = page.evaluate("() => [...document.querySelectorAll('.approve-target .row')].map(r=>r.textContent.trim())")
            ck['approval_buttons'] = page.evaluate("() => [...document.querySelectorAll('.modal-foot .btn')].map(b=>b.textContent.trim())")
            shot(page, '02-desktop-approval.png')
            page.click('[data-act="approve-session"]')
        except Exception as e:
            ck['approval_card'] = f'실패: {e}'
            failures.append('승인 카드가 뜨지 않았습니다')

        wait_status(page, r'완료|중단|실패')
        time.sleep(0.5)
        ck['run_status'] = page.evaluate("() => document.querySelector('#runStatusText').textContent")
        ck['log_rows'] = page.locator('.log-row').count()
        shot(page, '03-desktop-done.png')

        # --- 문서 미리보기 3종
        ck['doc_formats'] = page.evaluate("() => [...document.querySelectorAll('.doc-tab')].map(b=>b.textContent.trim())")
        for fmt, name, sel in (('docx', '04-desktop-docx.png', '.paper'), ('pptx', '05-desktop-pptx.png', '.slides'), ('xlsx', '06-desktop-xlsx.png', '.sheet-wrap')):
            page.click(f'[data-act="doc-format"][data-v="{fmt}"]')
            time.sleep(0.35)
            ck[f'doc_{fmt}'] = page.evaluate(f"() => !!document.querySelector('{sel}')")
            if not ck[f'doc_{fmt}']:
                failures.append(f'{fmt} 미리보기가 렌더링되지 않았습니다')
            shot(page, name)

        # --- 확장 보기 (실제 슬라이드 비율)
        page.click('[data-act="doc-format"][data-v="pptx"]')
        time.sleep(0.2)
        page.click('[data-act="expand-doc"]')
        time.sleep(0.5)
        ck['expanded_slide_ratio'] = page.evaluate("""() => {
          const el = document.querySelector('#expandedBody .slide');
          if (!el) return 0;
          const r = el.getBoundingClientRect();
          return +(r.width / r.height).toFixed(2);
        }""")
        shot(page, '07-desktop-expanded-slides.png')
        page.keyboard.press('Escape')
        time.sleep(0.3)

        # --- 인라인 편집
        page.click('[data-act="doc-format"][data-v="docx"]')
        time.sleep(0.3)
        page.evaluate("""() => {
          const el = document.querySelector('[data-path="title"]');
          el.textContent = '12월 2주차 매출 보고 (편집본)';
          el.dispatchEvent(new Event('input', {bubbles:true}));
        }""")
        time.sleep(0.6)
        ck['inline_edit'] = page.evaluate("() => (RELAY_APP.state.doc.report.title || '').includes('편집본')")
        if not ck['inline_edit']:
            failures.append('인라인 편집이 모델에 반영되지 않았습니다')
        with page.expect_download(timeout=15000) as dl:
            page.click('[data-act="download"]')
        dl.value.save_as(os.path.join(OUT, 'edited-download.docx'))
        ck['download_size'] = os.path.getsize(os.path.join(OUT, 'edited-download.docx'))

        # --- relay.yaml 양방향
        page.click('[data-act="tab"][data-v="yaml"]')
        time.sleep(0.3)
        ck['yaml_len'] = page.evaluate("() => document.querySelector('#yamlEditor').value.length")
        original = page.evaluate("() => document.querySelector('#yamlEditor').value")
        page.fill('#yamlEditor', original.replace('title: 매출 집계 · 보고 자동화', 'title: 매출 집계 · 보고 자동화 (YAML 수정)'))
        page.click('[data-act="yaml-apply"]')
        time.sleep(0.4)
        ck['yaml_apply'] = page.evaluate("() => RELAY_APP.state.workflow.title")
        if 'YAML 수정' not in (ck['yaml_apply'] or ''):
            failures.append('relay.yaml 적용이 워크플로우에 반영되지 않았습니다')
        # 잘못된 YAML 은 적용되면 안 된다
        page.fill('#yamlEditor', 'package: broken\nsteps:\n  - id: s1\n    type: nonsense\n    title: 깨진 단계\n')
        page.click('[data-act="yaml-apply"]')
        time.sleep(0.3)
        ck['yaml_error_shown'] = page.evaluate("() => !document.querySelector('#yamlError').classList.contains('is-hidden')")
        ck['yaml_error_text'] = page.evaluate("() => document.querySelector('#yamlError').textContent.slice(0,120)")
        ck['yaml_unchanged'] = page.evaluate("() => RELAY_APP.state.workflow.steps.every(s => s.type !== 'nonsense')")
        shot(page, '08-desktop-yaml.png')
        if not (ck['yaml_error_shown'] and ck['yaml_unchanged']):
            failures.append('잘못된 YAML 이 차단되지 않았습니다')
        page.click('[data-act="yaml-reset"]')
        time.sleep(0.2)

        # --- 로그 탭
        page.click('[data-act="tab"][data-v="log"]')
        time.sleep(0.3)
        shot(page, '09-desktop-log.png')
        page.click('[data-act="tab"][data-v="flow"]')

        # --- XSS 주입
        page.fill('#prompt', XSS + ' 매출 집계해서 보고서 만들어줘')
        page.click('[data-act="compose"]')
        time.sleep(0.5)
        ck['xss_no_script'] = page.evaluate("() => !window.__xss")
        ck['xss_no_img'] = page.evaluate("() => document.querySelectorAll('.trigger-text img, .node img, .tpl img').length === 0")
        ck['xss_escaped'] = page.evaluate("() => (document.querySelector('.trigger-text').textContent || '').includes('onerror')")
        if not (ck['xss_no_script'] and ck['xss_no_img']):
            failures.append('XSS 주입이 실행되었습니다')

        # --- 커넥터 실HTTP 테스트 (공개 API)
        page.click('[data-act="rtab"][data-v="conn"]')
        time.sleep(0.2)
        page.click('[data-act="new-connector"]')
        page.wait_for_selector('#cnUrl')
        page.fill('#cnName', '연결 테스트 (GitHub rate_limit)')
        page.select_option('#cnMethod', 'GET')
        page.fill('#cnUrl', 'https://api.github.com/rate_limit')
        page.click('[data-act="conn-test"]')
        time.sleep(6)
        ck['conn_test'] = page.evaluate("() => (document.querySelector('#connTestOut .test-out')||{}).textContent || ''")
        shot(page, '10-desktop-connector-test.png')
        page.click('[data-act="close-modal"]')
        time.sleep(0.2)
        shot(page, '11-desktop-connectors.png')

        # --- 회의록 모드 (DOCX/MD/HTML)
        page.click('[data-act="use-template"][data-v="minutes"]')
        time.sleep(0.2)
        page.click('[data-act="sample-data"]')
        time.sleep(0.2)
        page.evaluate('() => RELAY_APP.buildAll()')
        time.sleep(0.3)
        page.click('[data-act="doc-format"][data-v="minutes"]')
        time.sleep(0.3)
        ck['minutes_mode'] = page.evaluate("() => !!document.querySelector('[data-act=\"download-md\"]') && !!RELAY_APP.state.doc.report.minutes")
        with page.expect_download(timeout=15000) as dl2:
            page.click('[data-act="download-md"]')
        ck['minutes_md'] = dl2.value.suggested_filename
        shot(page, '19-desktop-minutes.png')
        page.click('[data-act="use-template"][data-v="sales"]')
        time.sleep(0.2)
        page.click('[data-act="sample-data"]')
        time.sleep(0.2)

        # --- Live AI 오류 표면화 (가짜 키 → 401)
        ph['v'] = 'llm-error-test'
        page.click('[data-act="open-engine"]')
        page.wait_for_selector('#llmProvider')
        if args.url:
            ck['llm_error'] = '건너뜀 (라이브 검증에서는 목 엔드포인트가 없음)'
            page.click('[data-act="close-modal"]')
        else:
            page.select_option('#llmProvider', 'custom')
            time.sleep(0.2)
            page.fill('#llmBase', base.rstrip('/') + '/__mock/llm')
            page.fill('#llmModel', 'gpt-4o-mini')
            page.fill('#llmKey', 'sk-test-invalid-key-relay')
            page.click('[data-act="llm-test"]')
            time.sleep(12)
            ck['llm_error'] = page.evaluate("() => (document.querySelector('#llmTestOut .test-out')||{}).textContent || ''")
            shot(page, '12-desktop-engine.png')
            page.click('[data-act="llm-clear"]')
            time.sleep(0.3)
        ph['v'] = 'main'

        # --- 다크 테마
        page.click('[data-act="toggle-theme"]')
        time.sleep(0.4)
        ck['theme'] = page.evaluate("() => document.documentElement.getAttribute('data-theme')")
        page.click('[data-act="rtab"][data-v="doc"]')
        page.click('[data-act="doc-format"][data-v="docx"]')
        time.sleep(0.3)
        shot(page, '13-desktop-dark.png')
        page.click('[data-act="tab"][data-v="flow"]')
        shot(page, '14-desktop-dark-flow.png')

        # --- 모바일
        m = browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
        mp = m.new_page()
        mp.on('console', on_console)
        mp.on('pageerror', lambda e: errors.append({'type': 'pageerror-mobile', 'text': str(e)}))
        mp.goto(base, wait_until='networkidle')
        mp.wait_for_selector('.node', timeout=15000)
        time.sleep(0.4)
        ck['mobile_widths'] = [mp.evaluate("() => document.documentElement.scrollWidth"), mp.evaluate("() => window.innerWidth")]
        mp.click('[data-act="pane"][data-v="left"]')
        time.sleep(0.3)
        mp.click('[data-act="sample-data"]')
        time.sleep(0.25)
        shot(mp, '15-mobile-prompt.png')
        mp.click('[data-act="pane"][data-v="center"]')
        time.sleep(0.3)
        shot(mp, '16-mobile-flow.png')
        mp.click('#runBtn')
        try:
            mp.wait_for_selector('[data-act="approve-allow"]', timeout=20000)
            shot(mp, '17-mobile-approval.png')
            mp.click('[data-act="approve-session"]')
        except Exception:
            failures.append('모바일 승인 카드가 뜨지 않았습니다')
        wait_status(mp, r'완료', 30000, quiet=True)
        mp.click('[data-act="pane"][data-v="right"]')
        time.sleep(0.6)
        ck['mobile_doc'] = mp.evaluate("() => !!document.querySelector('#docPreview .paper, #docPreview .slides, #docPreview .sheet-wrap, #docPreview .mail')")
        shot(mp, '18-mobile-doc.png')
        ck['mobile_scroll_after'] = [mp.evaluate("() => document.documentElement.scrollWidth"), 390]

        browser.close()

    if httpd:
        httpd.shutdown()

    # 판정 — LLM 401 은 의도적으로 유발한 것이라 Chromium 이 남기는 'Failed to load resource' 만 제외
    expected = [e for e in errors if e.get('phase') == 'llm-error-test' and 'Failed to load resource' in e['text']]
    real_errors = [e for e in errors if e not in expected]
    result['console_errors'] = real_errors
    result['expected_console_noise'] = expected
    if real_errors:
        failures.append(f'콘솔/페이지 오류 {len(real_errors)}건')
    if ck['scroll_1440'][0] > ck['scroll_1440'][1]:
        failures.append('데스크톱 가로 스크롤 발생')
    if ck['mobile_widths'][0] > ck['mobile_widths'][1]:
        failures.append('모바일 가로 스크롤 발생')
    if ck.get('expanded_slide_ratio') and abs(ck['expanded_slide_ratio'] - 16 / 9) > 0.06:
        failures.append('확장 슬라이드 비율이 16:9 가 아닙니다')
    result['failures'] = failures
    result['pass'] = not failures

    with open(os.path.join(OUT, 'console.json'), 'w', encoding='utf-8') as f:
        json.dump({'errors': errors, 'warnings': warnings, 'logs': logs[-120:]}, f, ensure_ascii=False, indent=2)
    with open(os.path.join(OUT, 'checks.json'), 'w', encoding='utf-8') as f:
        json.dump(result, f, ensure_ascii=False, indent=2)

    print(json.dumps(result, ensure_ascii=False, indent=2))
    if real_errors:
        print('\n콘솔 오류:')
        for e in real_errors[:10]:
            print(' -', e['type'], ':', e['text'][:260])
    print('\n통과' if result['pass'] else '\n실패: ' + ' / '.join(failures))
    return 0 if result['pass'] else 1


if __name__ == '__main__':
    try:
        sys.exit(main())
    except Exception:
        traceback.print_exc()
        sys.exit(2)
