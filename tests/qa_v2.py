#!/usr/bin/env python3
"""RELAY AX STUDIO v2 — 고도화 기능 실제 동작 검증.

  1. Router(조건 분기): 조건 불충족 시 단계 건너뜀/이동
  2. Retry/Fallback: 도달 불가 엔드포인트 → 재시도 → 대체 경로
  3. Reasoning: 단계별 판단 근거 기록 + 판단 근거 탭/인스펙터
  4. n8n: 단계 입출력 인스펙터 · `{{stepN.field}}` 바인딩 · 웹훅/스케줄 트리거
  5. Dify KB: 지식베이스 등록 → 실행 시 인용 섹션
  6. Gumloop Brain + 가드레일: 읽기 전용 커넥터 쓰기 차단
  7. Zapier 상한: 태스크 상한 초과 시 중단 · 단계별 승인 토글 · 모델 티어
  8. 메일 초안(Brain 서명/문체) 실물 확인

사용: python3 tests/qa_v2.py [--url ...]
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
PORT = 8128


class H(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, '.js': 'text/javascript', '.woff2': 'font/woff2'}

    def log_message(self, *a):
        pass


def serve():
    socketserver.TCPServer.allow_reuse_address = True
    httpd = socketserver.ThreadingTCPServer(('127.0.0.1', PORT), functools.partial(H, directory=ROOT))
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd


def wait_status(page, pattern, timeout_ms=40000, quiet=False):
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
        raise RuntimeError(f'상태 대기 실패: {last!r}')
    return last


def finish_run(page, approve='session', timeout_ms=40000):
    """승인 카드가 뜨면 처리하고 완료/실패까지 기다린다."""
    deadline = time.time() + timeout_ms / 1000.0
    handled = 0
    while time.time() < deadline:
        if page.locator('[data-act="approve-allow"]').count():
            if approve == 'deny':
                page.click('[data-act="approve-deny"]')
            elif approve == 'session':
                page.click('[data-act="approve-session"]')
            else:
                page.click('[data-act="approve-allow"]')
            handled += 1
            time.sleep(0.4)
            continue
        txt = page.evaluate("() => (document.querySelector('#runStatusText')||{}).textContent || ''")
        if re.search(r'완료|중단|실패|거절', txt):
            return {'status': txt, 'approvals': handled}
        time.sleep(0.25)
    return {'status': 'timeout', 'approvals': handled}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--url', default=None)
    args = ap.parse_args()
    httpd = None if args.url else serve()
    base = args.url or f'http://127.0.0.1:{PORT}/'
    os.makedirs(OUT, exist_ok=True)

    from playwright.sync_api import sync_playwright

    DEAD_URL = 'https://localhost:49152/relay' if args.url else 'http://127.0.0.1:49152/relay'
    res = {}
    fails = []
    errors = []
    ph = {'v': 'main'}

    with sync_playwright() as p:
        b = p.chromium.launch()
        ctx = b.new_context(viewport={'width': 1440, 'height': 900}, accept_downloads=True, locale='ko-KR')
        page = ctx.new_page()
        def on_console(m):
            if m.type == 'error':
                errors.append({'text': m.text, 'phase': ph['v']})
        page.on('console', on_console)
        page.on('pageerror', lambda e: errors.append({'text': str(e), 'phase': ph['v']}))
        page.goto(base, wait_until='networkidle')
        page.wait_for_selector('.node')

        # ── 5) 지식베이스 등록 + 6) Brain
        page.evaluate("""() => {
          localStorage.removeItem('relayax.kb.v1');
          RELAY_APP.kbAdd({name:'단가표_납기규정.md', ext:'md', text:'# 납기 조건\\n기본 납기는 7영업일이며 500개 이상 주문 시 10% 할인이 적용됩니다.\\n# 회신 기한\\n거래처 견적 회신은 2영업일 이내로 회신합니다.'});
          RELAY_APP.brainSet({company:'한울상사', department:'영업2팀', author:'박영준', signature:'박영준 / 영업2팀', tone:'정중'});
        }""")
        time.sleep(0.3)
        res['kb'] = page.evaluate("() => RELAY_APP.kbStats()")
        res['kb_search'] = page.evaluate("() => Relay.flow.kbSearch('납기 조건 할인', 3).map(h => h.doc + ':' + h.heading)")
        if res['kb']['docs'] != 1:
            fails.append('지식베이스 등록 실패')

        # KB/Brain 모달 스크린샷
        page.click('[data-act="kb-open"]')
        page.wait_for_selector('#kbQuery')
        page.fill('#kbQuery', '납기 할인')
        page.click('[data-act="kb-search"]')
        time.sleep(0.4)
        res['kb_modal_hits'] = page.locator('.kb-hit').count()
        page.screenshot(path=os.path.join(OUT, '21-desktop-kb.png'))
        page.click('[data-act="close-modal"]')
        time.sleep(0.2)

        # ── 1) 매출 실행 (KB 인용 + 메일 초안 + Reasoning)
        page.evaluate('() => RELAY_APP.clearFiles()')
        page.click('[data-act="use-template"][data-v="sales"]')
        time.sleep(0.2)
        page.click('[data-act="sample-data"]')
        time.sleep(0.2)
        page.click('#runBtn')
        res['sales_run'] = finish_run(page)
        time.sleep(0.5)
        rep = page.evaluate("() => { const r = RELAY_APP.report(); return {sections: r.sections.map(s=>s.heading), email: r.email, kb: !!r.kbHits, lead: r.lead}; }")
        res['sales_sections'] = rep['sections']
        res['kb_cited'] = '지식베이스 근거' in rep['sections']
        res['email_subject'] = rep['email']['subject']
        res['email_has_brain'] = ('한울상사' in rep['email']['body']) and ('박영준 / 영업2팀' in rep['email']['body'])
        res['email_body'] = rep['email']['body'][:400]
        if not res['kb_cited']:
            fails.append('지식베이스 인용 섹션이 없습니다')
        if not res['email_has_brain']:
            fails.append('메일 초안에 Brain 값이 반영되지 않았습니다')

        # 메일 탭 + 스크린샷
        page.click('[data-act="doc-format"][data-v="email"]')
        time.sleep(0.4)
        res['email_rendered'] = page.evaluate("() => !!document.querySelector('.mail-body')")
        page.screenshot(path=os.path.join(OUT, '22-desktop-email.png'))

        # 판단 근거 탭
        page.click('[data-act="tab"][data-v="reason"]')
        time.sleep(0.4)
        res['reason_cards'] = page.locator('.reason-card').count()
        page.screenshot(path=os.path.join(OUT, '23-desktop-reasoning.png'))
        if res['reason_cards'] < 3:
            fails.append('판단 근거 카드가 부족합니다')

        # 인스펙터
        page.click('[data-act="tab"][data-v="flow"]')
        time.sleep(0.2)
        page.click('.node:nth-of-type(2) .node-card')
        time.sleep(0.4)
        res['inspector_open'] = page.locator('.ins-pre').count() > 0
        page.click('[data-act="ins-tab"][data-v="why"]')
        time.sleep(0.2)
        res['inspector_why'] = page.evaluate('() => (document.querySelector("[data-panel=why]")||{}).textContent.slice(0,80) || ""')
        page.screenshot(path=os.path.join(OUT, '24-desktop-inspector.png'))
        page.click('[data-act="close-modal"]')
        time.sleep(0.2)

        # ── 4) 트리거: 웹훅 / 스케줄
        page.click('[data-act="trig"][data-v="webhook"]')
        time.sleep(0.3)
        page.fill('#whPayload', '{"order_id": "A-2099", "amount": 990000}')
        time.sleep(0.3)
        res['webhook_sample'] = page.evaluate("() => JSON.stringify(RELAY_APP.state.workflow.trigger.webhook.sample)")
        page.click('[data-act="wh-validate"]')
        time.sleep(0.2)
        res['webhook_ok'] = 'JSON 정상' in (page.evaluate("() => (document.querySelector('#whResult')||{}).textContent || ''"))
        page.screenshot(path=os.path.join(OUT, '25-desktop-webhook.png'))
        page.fill('#whPayload', '{bad json')
        time.sleep(0.2)
        res['webhook_bad_detected'] = 'bad-text' in page.evaluate("() => (document.querySelector('#whResult')||{}).innerHTML || ''")
        if not (res['webhook_ok'] and res['webhook_bad_detected']):
            fails.append('웹훅 페이로드 검증이 동작하지 않습니다')

        page.click('[data-act="trig"][data-v="cron"]')
        time.sleep(0.3)
        page.fill('#cronExpr', '0 9 * * 1')
        page.dispatch_event('#cronExpr', 'change')
        time.sleep(0.3)
        res['cron_state'] = page.evaluate("() => RELAY_APP.state.workflow.trigger.cron")
        res['cron_next'] = page.evaluate("() => Relay.flow.cronNext('0 9 * * 1', 2).map(d => d.toISOString())")
        res['cron_label'] = page.evaluate("() => Relay.flow.cronLabel('0 9 * * 1')")
        page.screenshot(path=os.path.join(OUT, '26-desktop-cron.png'))
        if not res['cron_next']:
            fails.append('cron 다음 실행 계산 실패')
        page.click('[data-act="trig"][data-v="manual"]')
        time.sleep(0.2)

        # ── 1) Router: 조건 불충족 → 건너뜀
        page.evaluate("""() => {
          RELAY_APP.setStep(0, {}); // no-op
          const idx = RELAY_APP.state.workflow.steps.findIndex(s => s.type === 'connector');
          RELAY_APP.setStepWhen(idx, {field:'metrics.growth', op:'>=', value:0.99}, 'skip');
        }""")
        time.sleep(0.2)
        page.click('[data-act="tab"][data-v="flow"]')
        page.click('#runBtn')
        res['router_run'] = finish_run(page)
        res['router_logs'] = page.evaluate("() => RELAY_APP.logs().filter(l => l.indexOf('조건') >= 0 || l.indexOf('건너') >= 0)")
        res['router_skipped'] = page.evaluate("() => { const st = RELAY_APP.state.run.stepStates; return Object.keys(st).some(k => st[k] === 'skip'); }")
        page.screenshot(path=os.path.join(OUT, '27-desktop-router.png'))
        if not res['router_skipped']:
            fails.append('라우터가 조건 불충족 단계를 건너뛰지 않았습니다')

        # ── 2) Retry/Fallback: 도달 불가 엔드포인트
        ph['v'] = 'retry-test'
        conn_id = page.evaluate("""(deadUrl) => RELAY_APP.addConnector({
          id: 'c-qa-dead', catalogId: 'custom', name: 'QA 죽은 엔드포인트', method: 'GET',
          url: deadUrl, headers: {'Content-Type':'application/json'},
          auth: {type:'none', token:'', keyName:'X-API-Key'}, body: '', proxyTemplate: '', mode: 'live', access: 'write'
        })""", DEAD_URL)
        page.evaluate("""() => {
          const wf = RELAY_APP.state.workflow;
          const idx = wf.steps.findIndex(s => s.type === 'connector');
          RELAY_APP.setStep(idx, {connector: 'custom', action: 'request', method: 'GET', ask: 'auto',
            retry: {attempts: 2, delay_ms: 120}, fallback: 'skip', when: null});
        }""")
        time.sleep(0.3)
        page.click('#runBtn')
        res['retry_run'] = finish_run(page)
        res['retry_logs'] = page.evaluate("() => RELAY_APP.logs().filter(l => l.indexOf('재시도') >= 0 || l.indexOf('대체') >= 0)")
        res['retry_attempts'] = page.evaluate("() => Object.values(RELAY_APP.records()).map(r => r.attempts || []).flat()")
        if not any('재시도' in l for l in res['retry_logs']):
            fails.append('재시도가 실행되지 않았습니다')

        # ── 6) 가드레일: 읽기 전용 커넥터로 쓰기 시도
        ph['v'] = 'guard-test'
        page.evaluate("""() => {
          const c = RELAY_APP.state.connectors.find(x => x.id === 'c-qa-dead');
          c.access = 'read'; c.method = 'POST';
          const idx = RELAY_APP.state.workflow.steps.findIndex(s => s.type === 'connector');
          RELAY_APP.setStep(idx, {method: 'POST', ask: 'auto'});
          RELAY_APP.refresh();
        }""")
        time.sleep(0.3)
        page.click('#runBtn')
        res['guard_run'] = finish_run(page)
        res['guard_logs'] = page.evaluate("() => RELAY_APP.logs().filter(l => l.indexOf('가드레일') >= 0)")
        if not res['guard_logs']:
            fails.append('가드레일이 쓰기를 차단하지 않았습니다')

        # ── 7) 실행 상한 (깨끗한 템플릿에서)
        ph['v'] = 'limit-test'
        page.evaluate('() => RELAY_APP.clearFiles()')
        page.click('[data-act="use-template"][data-v="sales"]')
        time.sleep(0.3)
        page.click('[data-act="sample-data"]')
        time.sleep(0.2)
        page.evaluate("""() => { RELAY_APP.setLimits(1, 60); }""")
        time.sleep(0.2)
        page.click('#runBtn')
        res['limit_run'] = finish_run(page)
        res['limit_logs'] = page.evaluate("() => RELAY_APP.logs().filter(l => l.indexOf('상한') >= 0)")
        if not res['limit_logs']:
            fails.append('실행 상한이 동작하지 않았습니다')
        page.evaluate("""() => { RELAY_APP.setLimits(30, 180); }""")

        # ── 7) 단계별 승인 토글 + 모델 티어
        page.evaluate("""() => { RELAY_APP.refresh(); }""")
        time.sleep(0.2)
        page.click('[data-act="use-template"][data-v="sales"]')
        time.sleep(0.3)
        tier_before = page.evaluate("() => (RELAY_APP.state.workflow.steps.find(s=>s.type==='ai')||{}).tier")
        page.click('[data-act="tier"]')
        time.sleep(0.2)
        tier_after = page.evaluate("() => (RELAY_APP.state.workflow.steps.find(s=>s.type==='ai')||{}).tier")
        res['tier'] = [tier_before, tier_after]
        page.click('[data-act="step-ask"]')
        time.sleep(0.2)
        res['step_ask'] = page.evaluate("() => (RELAY_APP.state.workflow.steps.find(s=>s.type==='connector')||{}).ask")
        if tier_before == tier_after:
            fails.append('모델 티어 토글이 동작하지 않습니다')

        page.screenshot(path=os.path.join(OUT, '28-desktop-v2-flow.png'))
        b.close()

    httpd and httpd.shutdown()
    expected = [e for e in errors if e['phase'] in ('retry-test', 'guard-test') and 'Failed to load resource' in e['text']]
    real = [e for e in errors if e not in expected]
    res['console_errors'] = real
    res['expected_console_noise'] = expected
    res['failures'] = fails
    res['pass'] = not fails and not real
    with open(os.path.join(OUT, 'checks_v2.json'), 'w', encoding='utf-8') as f:
        json.dump(res, f, ensure_ascii=False, indent=2)
    print(json.dumps(res, ensure_ascii=False, indent=2)[:6000])
    print('\n통과' if res['pass'] else '\n실패: ' + ' / '.join(fails + [e['text'] for e in real])[:600])
    return 0 if res['pass'] else 1


if __name__ == '__main__':
    try:
        sys.exit(main())
    except Exception:
        traceback.print_exc()
        sys.exit(2)
