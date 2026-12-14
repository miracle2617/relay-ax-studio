/* ==========================================================================
   RELAY AX STUDIO · app.js
   워크스페이스 UI · 실행 오케스트레이션 · 승인 게이트 · 인라인 편집 · 커넥터 허브
   ========================================================================== */
(function (global) {
  'use strict';
  var Relay = (global.Relay = global.Relay || {});
  var C = Relay.core;
  var esc = C.escHtml;
  var P = Relay.planner;
  var M = Relay.manifest;

  var LS = {
    theme: 'relayax.theme.v1',
    wf: 'relayax.workflow.v1',
    conns: 'relayax.connectors.v1',
    llm: 'relayax.llm.v1',
    vault: 'relayax.vault.v1'
  };

  var SAMPLE = {
    sales: {
      name: '샘플_주간매출_예시.csv',
      text: [
        '일자,지점,품목,수량,매출',
        '2026-11-03,강남,기본세트,42,1260000',
        '2026-11-05,송내,기본세트,31,930000',
        '2026-11-06,강남,프리미엄세트,18,1620000',
        '2026-11-10,부천,기본세트,27,810000',
        '2026-11-12,송내,프리미엄세트,22,1980000',
        '2026-11-17,강남,기본세트,48,1440000',
        '2026-11-19,부천,프리미엄세트,15,1350000',
        '2026-11-21,송내,기본세트,36,1080000',
        '2026-11-25,강남,액세서리,120,600000',
        '2026-11-28,부천,기본세트,29,870000',
        '2026-12-01,강남,기본세트,51,1530000',
        '2026-12-02,송내,프리미엄세트,26,2340000',
        '2026-12-04,부천,기본세트,33,990000',
        '2026-12-05,강남,프리미엄세트,24,2160000',
        '2026-12-08,송내,기본세트,39,1170000',
        '2026-12-09,부천,액세서리,140,700000',
        '2026-12-10,강남,기본세트,45,1350000',
        '2026-12-11,송내,액세서리,96,480000',
        '2026-12-12,부천,프리미엄세트,19,1710000',
        '2026-12-13,강남,기본세트,57,1710000'
      ].join('\n')
    },
    minutes: {
      name: '샘플_회의메모_예시.txt',
      text: [
        '참석자: 박영준, 김서영, 이도현, 정민재',
        '',
        '# 안건1 — 12월 프로모션 예산 배분',
        '김서영: 채널별 예산은 성과 기준으로 재배분하는 게 좋겠습니다.',
        '박영준: 12월 프로모션 예산은 성과 기준으로 재배분하기로 확정했습니다.',
        '이도현: 광고 소재는 12/18까지 3종 제작 완료하겠습니다.',
        '',
        '# 안건2 — 신규 거래처 온보딩',
        '정민재: 신규 거래처 계약서 검토는 12/19까지 마무리하겠습니다.',
        '박영준: 온보딩 체크리스트는 표준안으로 채택합니다.',
        '김서영: 온보딩 안내 메일 초안은 다음 주 수요일까지 공유하겠습니다.',
        '',
        '# 안건3 — 주간 보고 방식',
        '박영준: 주간 보고는 매주 금요일 오전, 슬랙 채널로 통일하기로 했습니다.',
        '이도현: 보고 양식은 기존 템플릿을 그대로 사용하겠습니다.'
      ].join('\n')
    },
    inbox: {
      name: '샘플_수신메일_예시.txt',
      text: [
        '제목: 12월 정기 발주 요청',
        '보낸 사람: purchase@hanul.co.kr',
        '안녕하세요, 12월 정기 발주 수량 확인 부탁드립니다. 단가와 납기 회신 주세요.',
        '',
        '제목: 세금계산서 발행 확인 요청',
        '보낸 사람: billing@daonworks.com',
        '11월분 세금계산서 발행 여부 확인 부탁드립니다. 입금 일정도 알려주세요.',
        '',
        '제목: [광고] 연말 프로모션 안내',
        '보낸 사람: promo@admail.kr',
        '연말 할인 프로모션 안내드립니다. 수신거부는 링크에서 가능합니다.',
        '',
        '제목: 시스템 정기 점검 공지',
        '보낸 사람: notice@service.kr',
        '12월 20일 02시부터 점검이 진행됩니다. 이용에 참고 바랍니다.'
      ].join('\n')
    },
    stock: {
      name: '샘플_재고_예시.csv',
      text: [
        '품목,현재고,안전재고,일평균판매',
        '기본세트,120,150,8',
        '프리미엄세트,42,60,4',
        '액세서리,310,200,12',
        '리필팩,18,80,6',
        '케이스,95,70,3'
      ].join('\n')
    },
    quote: {
      name: '샘플_견적비교_예시.csv',
      text: [
        '거래처,단가,수량,납기',
        '한울상사,12500,400,7',
        '다온웍스,11800,400,12',
        '서진물산,12900,400,4'
      ].join('\n')
    },
    api: {
      name: '샘플_API응답_예시.json',
      text: JSON.stringify([
        { id: 41, title: '주간 매출 집계 자동화', state: 'open', comments: 3, created_at: '2026-12-08' },
        { id: 42, title: '슬랙 승인 카드 문구 수정', state: 'open', comments: 1, created_at: '2026-12-09' },
        { id: 43, title: 'PPT 표 열 너비 조정', state: 'closed', comments: 5, created_at: '2026-12-10' },
        { id: 44, title: '커넥터 CORS 프록시 문서화', state: 'open', comments: 2, created_at: '2026-12-11' }
      ], null, 2)
    },
    report: {
      name: '샘플_업무메모_예시.txt',
      text: [
        '이번 주 완료: 12월 프로모션 예산 재배분 확정, 신규 거래처 2곳 계약 검토 착수',
        '진행 중: 온보딩 체크리스트 표준화, 주간 보고 양식 통일',
        '이슈: 광고 소재 제작 일정이 12/18로 밀림, 외주업체 회신 지연',
        '다음 주 계획: 프로모션 소재 3종 검수, 거래처 계약서 최종 확인'
      ].join('\n')
    },
    gov24: {
      name: '샘플_민원자료_예시.txt',
      text: [
        '신청인: 박영준',
        '민원: 사업자등록증명 발급 신청',
        '첨부: 신분증 사본, 사업장 임대차계약서',
        '제출기한: 12/22까지'
      ].join('\n')
    }
  };

  var state = {
    theme: 'dark',
    tab: 'flow',
    rtab: 'doc',
    pane: 'left',
    workflow: null,
    attachments: [],
    connectors: [],
    llm: { provider: 'smart', baseUrl: '', model: '', hasKey: false },
    vault: { llm: '', conns: {} },
    yamlDirty: false,
    doc: { report: null, format: 'docx', edited: false, sheet: 0, builtAt: null, sizes: {} },
    run: { status: 'idle', logs: [], stepStates: {}, outputs: {}, current: null, pending: null, report: null, ctx: null, abort: false, startedAt: null },
    sessionGrants: {},
    expanded: false
  };

  /* ------------------------------------------------------------ storage */
  function store(key, val) {
    try {
      if (val === undefined) {
        var raw = global.localStorage.getItem(key);
        return raw ? JSON.parse(raw) : null;
      }
      global.localStorage.setItem(key, JSON.stringify(val));
    } catch (e) { /* 사생활 보호 모드 등에서 저장 실패 — 조용히 무시 */ }
    return null;
  }

  function loadSettings() {
    var theme = store(LS.theme);
    if (theme === 'light' || theme === 'dark') state.theme = theme;
    else if (global.matchMedia && global.matchMedia('(prefers-color-scheme: light)').matches) state.theme = 'light';

    var vault = store(LS.vault) || { llm: '', conns: {} };
    state.vault = { llm: vault.llm || '', conns: vault.conns || {} };

    var llm = store(LS.llm) || {};
    state.llm = {
      provider: llm.provider || 'smart',
      baseUrl: llm.baseUrl || '',
      model: llm.model || '',
      hasKey: !!state.vault.llm
    };

    var conns = store(LS.conns);
    if (Array.isArray(conns)) {
      state.connectors = conns.map(function (c) {
        var sec = state.vault.conns[c.id] || {};
        return Object.assign({}, c, {
          auth: Object.assign({ type: 'none' }, c.auth || {}, {
            token: sec.token || '', username: sec.username || '', password: sec.password || ''
          })
        });
      });
    }

    var wf = store(LS.wf);
    if (wf && wf.steps && wf.steps.length) {
      // 이전 실행 흔적(output/status)은 지우고 복원
      wf.steps.forEach(function (s) { delete s.output; delete s.status; });
      state.workflow = wf;
    }
  }

  function saveWorkflow() {
    var copy = JSON.parse(JSON.stringify(state.workflow));
    copy.steps.forEach(function (s) { delete s.output; delete s.status; });
    store(LS.wf, copy);
  }

  function saveConnectors() {
    var safe = state.connectors.map(function (c) {
      var clone = JSON.parse(JSON.stringify(c));
      delete clone.auth.token; delete clone.auth.username; delete clone.auth.password;
      return clone;
    });
    store(LS.conns, safe);
    var vaultConns = {};
    state.connectors.forEach(function (c) {
      vaultConns[c.id] = { token: c.auth.token || '', username: c.auth.username || '', password: c.auth.password || '' };
    });
    store(LS.vault, { llm: state.vault.llm, conns: vaultConns });
  }

  function saveLlm() {
    store(LS.llm, { provider: state.llm.provider, baseUrl: state.llm.baseUrl, model: state.llm.model });
    store(LS.vault, { llm: state.vault.llm, conns: state.vault.conns });
  }

  /* --------------------------------------------------------------- utils */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  function toast(msg, kind) {
    var root = $('#toastRoot');
    if (!root) return;
    var el = document.createElement('div');
    el.className = 'toast ' + (kind || '');
    el.textContent = msg;
    root.appendChild(el);
    setTimeout(function () {
      el.style.opacity = '0';
      el.style.transition = 'opacity .2s';
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 220);
    }, 2600);
  }

  function icon(name, cls) {
    return '<svg class="ico ' + (cls || '') + '" aria-hidden="true"><use href="#i-' + name + '"></use></svg>';
  }

  function nowTime() { return C.fmtTime(new Date()); }

  function log(kind, msg, detail) {
    state.run.logs.push({ t: nowTime(), kind: kind || 'info', msg: msg, detail: detail || '' });
    if (state.run.logs.length > 500) state.run.logs.shift();
    renderLog();
    var count = $('#tabLogCount');
    if (count) count.textContent = state.run.logs.length;
  }

  var LOG_ICON = { info: 'play', ok: 'check', err: 'x', warn: 'alert', approve: 'gate', ai: 'ai', plug: 'plug', doc: 'doc' };

  /* ------------------------------------------------------------- theming */
  function applyTheme() {
    document.documentElement.setAttribute('data-theme', state.theme);
    var ic = $('#themeIcon');
    if (ic) ic.innerHTML = '<use href="#i-' + (state.theme === 'dark' ? 'sun' : 'moon') + '"></use>';
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', state.theme === 'dark' ? '#08090B' : '#F3F5F0');
    store(LS.theme, state.theme);
  }

  /* ---------------------------------------------------------- render: left */
  function renderTemplates() {
    var host = $('#templates');
    if (!host) return;
    var active = state.workflow && state.workflow.templateId;
    host.innerHTML = P.TEMPLATES.map(function (t) {
      return '<button class="tpl' + (t.id === active ? ' is-on' : '') + '" data-act="use-template" data-v="' + t.id + '" title="' + esc(t.blurb) + '">' +
        '<span class="tpl-top">' + icon(t.icon) + '<span class="tpl-name">' + esc(t.name) + '</span></span>' +
        '<span class="tpl-tag">' + esc(t.tag) + '</span></button>';
    }).join('');
    var cnt = $('#tplCount');
    if (cnt) cnt.textContent = String(P.TEMPLATES.length);
  }

  function renderFiles() {
    var host = $('#files');
    if (!host) return;
    host.innerHTML = state.attachments.map(function (f) {
      return '<li class="file">' +
        '<span class="file-ext">' + esc(f.ext) + '</span>' +
        '<span class="file-name" title="' + esc(f.name) + '">' + esc(f.name) + '</span>' +
        '<span class="file-size">' + esc(C.bytesToSize(f.size)) + '</span>' +
        '<button class="file-x" data-act="remove-file" data-v="' + esc(f.id) + '" aria-label="첨부 제거">×</button>' +
        '</li>';
    }).join('');
  }

  function renderPerm() {
    $all('[data-act="perm"]').forEach(function (b) {
      var on = b.getAttribute('data-v') === state.workflow.permission;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
    var pill = $('#permPill');
    if (pill) pill.textContent = state.workflow.permission === 'ask' ? '먼저 묻기' : '확인 없이 실행';
    var desc = $('#permDesc');
    if (desc) {
      desc.textContent = state.workflow.permission === 'ask'
        ? '메일 발송·메신저 전송·POST/DELETE 호출 전에 승인 카드가 뜹니다. 답이 없으면 실행되지 않습니다.'
        : '외부로 나가는 단계도 묻지 않고 진행합니다. 대신 실행 로그에 대상·시각이 그대로 남습니다.';
    }
  }

  function renderMeta() {
    var wf = state.workflow;
    var sum = M.summarize(wf);
    var host = $('#wfMeta');
    if (host) {
      host.innerHTML = '<span>' + esc(wf.package) + '</span><span>·</span><span>' + sum.steps + '단계</span>' +
        '<span>·</span><span>승인 ' + sum.approvals + '</span>' +
        (sum.documents.length ? '<span>·</span><b>' + esc(sum.documents.join(' / ').toUpperCase()) + '</b>' : '');
    }
    var c = $('#tabFlowCount');
    if (c) c.textContent = String((wf.steps || []).length);
  }

  function renderEngineChip() {
    var live = state.llm.provider !== 'smart';
    var chip = $('#engineChip');
    if (!chip) return;
    chip.classList.toggle('is-live', live);
    $('#engineLabel').textContent = live
      ? (state.llm.provider === 'anthropic' ? 'Live AI · Claude' : state.llm.provider === 'custom' ? 'Live AI · 커스텀' : 'Live AI · OpenAI')
      : '스마트 엔진';
    $('#engineDot').style.background = live ? 'var(--violet)' : 'var(--green)';
  }

  /* --------------------------------------------------------- render: flow */
  var TIER_ORDER = ['fast', 'balanced', 'deep'];

  function effectiveAccess(s) {
    if (s.access) return s.access;
    var inst = state.connectors.filter(function (c) { return c.catalogId === s.connector; })[0];
    return (inst && inst.access) || 'write';
  }

  function stepChips(s) {
    var chips = [];
    if (s.type === 'extract') {
      chips.push(['tag-b', s.source === 'api' ? 'API' : '첨부']);
      if (s.formats) chips.push(['', (s.formats || []).join(' · ').toUpperCase()]);
    } else if (s.type === 'ai') {
      chips.push(['tag-v', (s.model === 'live' ? 'Live AI' : '스마트 엔진')]);
    } else if (s.type === 'connector') {
      chips.push(['tag-a', s.connector + (s.action ? ' · ' + s.action : '')]);
      chips.push(['', s.method || 'POST']);
      if (effectiveAccess(s) === 'read') chips.push(['tag-g', '읽기 전용']);
    } else if (s.type === 'document') {
      chips.push(['tag-strong', (s.formats || []).join(' / ').toUpperCase()]);
    } else if (s.type === 'gate') {
      chips.push(['tag-r', '승인 없이는 진행 안 됨']);
    }
    if (s.when) {
      var of = s.onFalse === 'stop' ? '중단' : (s.onFalse && s.onFalse !== 'skip' ? '이동 ' + s.onFalse : '건너뜀');
      chips.push(['tag-v', '조건 ' + s.when.field + ' ' + (s.when.op || '==') + ' ' + s.when.value + ' · 불충족 ' + of]);
    }
    if (s.retry && s.retry.attempts > 1) chips.push(['tag-a', '재시도 ' + s.retry.attempts + '회']);
    if (s.fallback) chips.push(['tag-a', '대체 ' + (typeof s.fallback === 'string' ? s.fallback : (s.fallback.connector || '경로'))]);
    if (needsApproval(s)) chips.push(['tag-r', '승인 카드']);

    var html = chips.map(function (c) {
      return '<span class="tag ' + c[0] + '">' + esc(c[1]) + '</span>';
    }).join('');

    /* 단계별 실행 권한 토글 */
    if (s.type === 'connector' && P.isExternalStep(s)) {
      var eff = s.ask === 'auto' ? '확인 없이' : s.ask === 'ask' ? '먼저 묻기' : '전역 따름';
      html += '<button class="tag tag-btn ' + (s.ask === 'auto' ? 'tag-g' : 'tag-r') + '" data-act="step-ask" data-step="' +
        esc(s.id) + '" title="누를 때마다 전역 따름 → 먼저 묻기 → 확인 없이">권한: ' + esc(eff) + '</button>';
    }
    /* 모델 티어 (AI 단계) */
    if (s.type === 'ai') {
      html += '<button class="tag tag-btn tag-v" data-act="tier" data-step="' + esc(s.id) +
        '" title="모델 티어: 빠름 → 균형 → 정밀">티어: ' + esc((Relay.flow.TIERS[s.tier || 'balanced'] || {}).label || '균형') + '</button>';
    }
    return html;
  }

  function needsApproval(s) {
    if (state.workflow.permission === 'auto') return false;
    var key = grantKey(s);
    if (state.sessionGrants[key]) return false;
    if (s.type === 'gate') return true;
    if (s.type === 'connector' && P.isExternalStep(s)) return s.ask !== 'auto';
    return false;
  }

  function grantKey(s) {
    if (s.type === 'gate') return 'gate:' + s.id;
    if (s.type === 'connector') return 'conn:' + s.connector + ':' + s.action;
    return 'step:' + s.id;
  }

  var STATUS_TEXT = { idle: '대기', running: '실행 중', done: '완료', fail: '실패', wait: '승인 대기', skip: '건너뜀' };

  function renderTrigger(wf) {
    var t = wf.trigger || {};
    var type = t.type || 'manual';
    var kinds = [['manual', '수동'], ['webhook', '웹훅'], ['cron', '스케줄']];
    var html = '<div class="trigger">' +
      '<div class="trigger-top">' +
      '<span class="node-type">' + icon('play') + 'TRIGGER</span>' +
      '<div class="seg seg-xs" role="radiogroup" aria-label="트리거 유형">' +
      kinds.map(function (k) {
        return '<button class="seg-btn' + (type === k[0] ? ' is-on' : '') + '" data-act="trig" data-v="' + k[0] + '" role="radio" aria-checked="' + (type === k[0]) + '">' + k[1] + '</button>';
      }).join('') + '</div>' +
      '</div>';

    if (type === 'webhook') {
      var wh = t.webhook || {};
      var sample = wh.sample && Object.keys(wh.sample).length ? JSON.stringify(wh.sample, null, 2) : '{\n  "order_id": "A-1029",\n  "amount": 1250000\n}';
      html += '<div class="trigger-body">' +
        '<div class="trigger-row"><span class="tag tag-b">POST</span><code class="mono">' + esc(wh.path || '/hooks/relay-workflow') + '</code>' +
        '<span class="micro">수신 경로 · 실제 수신은 Pickle 예약/웹훅 릴레이가 담당합니다</span></div>' +
        '<label class="micro" for="whPayload">테스트 페이로드 (JSON)</label>' +
        '<textarea id="whPayload" class="trigger-input mono" rows="4" spellcheck="false">' + esc(sample) + '</textarea>' +
        '<div class="trigger-row"><button class="btn btn-ghost btn-sm" data-act="wh-validate">' + icon('check') + '페이로드 검증</button>' +
        '<span class="micro" id="whResult">실행하면 이 페이로드가 {{payload.field}} 로 바인딩됩니다.</span></div>' +
        '</div>';
    } else if (type === 'cron') {
      var expr = t.cron || '0 9 * * 1';
      var nexts = Relay.flow.cronNext(expr, 3);
      html += '<div class="trigger-body">' +
        '<div class="trigger-row"><label class="micro" for="cronExpr">cron (분 시 일 월 요일)</label>' +
        '<input id="cronExpr" class="trigger-input mono" type="text" value="' + esc(expr) + '" spellcheck="false">' +
        '<span class="pill">' + esc(Relay.flow.cronLabel(expr)) + '</span></div>' +
        '<div class="trigger-row micro">다음 실행: ' + (nexts.length ? nexts.map(function (d) {
          return C.fmtDate(d) + ' ' + C.pad2(d.getHours()) + ':' + C.pad2(d.getMinutes());
        }).join(' · ') : 'cron 형식을 확인하세요') + '</div>' +
        '<div class="trigger-note">브라우저는 닫혀 있으면 스스로 돌지 않습니다. 예약 실행은 Pickle 예약 작업(또는 서버 cron)으로 이 매니페스트를 호출하도록 연결하세요.</div>' +
        '</div>';
    } else {
      html += '<div class="trigger-text">' + esc(t.input || '') + '</div>' +
        '<div class="trigger-note">왼쪽 「업무 지시」를 고치면 이 트리거 입력이 바뀝니다.</div>';
    }

    var lim = Relay.flow.limitsOf(wf);
    html += '<div class="trigger-foot"><span class="micro">실행 상한 ' + lim.maxTasks + '회 · ' + lim.maxRuntimeSec + '초</span>' +
      '<span class="pill">' + (wf.permission === 'ask' ? '먼저 묻기' : '확인 없이 실행') + '</span></div>';
    html += '</div>';
    return html;
  }

  function renderNodes() {
    var host = $('#flow');
    if (!host) return;
    var wf = state.workflow;
    var html = renderTrigger(wf);

    (wf.steps || []).forEach(function (s, i) {
      var st = state.run.stepStates[s.id] || 'idle';
      var typeInfo = P.TYPES[s.type] || { label: s.type, icon: 'doc' };
      var last = i === (wf.steps.length - 1);
      html += '<div class="node is-' + st + (last ? ' is-last' : '') + '" data-step="' + esc(s.id) + '">' +
        '<div class="node-rail"><div class="node-num">' + (i + 1) + '</div><div class="node-line"></div></div>' +
        '<div class="node-card" data-act="inspect" data-step="' + esc(s.id) + '" tabindex="0" role="button" aria-label="' + esc(s.title) + ' 단계 데이터 보기">' +
        '<div class="node-head">' +
        '<div class="node-title-wrap"><span class="node-type">' + icon(typeInfo.icon) + esc(typeInfo.label) + '</span></div>' +
        '<span class="node-status"><span class="dot"></span>' + (STATUS_TEXT[st] || st) + '</span>' +
        '</div>' +
        '<div class="node-title">' + esc(s.title) + '</div>' +
        (s.detail ? '<div class="node-detail">' + esc(s.detail) + '</div>' : '') +
        '<div class="node-chips">' + stepChips(s) + '</div>' +
        (state.run.outputs[s.id] ? '<div class="node-out ' + (state.run.outputs[s.id].bad ? 'is-bad' : 'is-ok') + '">' +
          esc(state.run.outputs[s.id].text) + '</div>' : '') +
        '</div></div>';
    });

    host.innerHTML = html;
  }

  /* ------------------------------------------------------ render: reasoning */
  function renderContext() {
    var stats = Relay.flow.kbStats();
    var brain = Relay.flow.getBrain();
    var c = $('#kbCount');
    if (c) c.textContent = String(stats.docs);
    var ks = $('#kbSummary');
    if (ks) ks.textContent = stats.docs ? (stats.docs + '개 문서 · ' + stats.chunks + '조각') : '사내 규정 · 단가표를 등록';
    var bs = $('#brainSummary');
    if (bs) bs.textContent = [brain.company, brain.department, brain.author, brain.tone].filter(Boolean).join(' · ') || '회사 · 부서 · 서명 · 문체';
  }

  function renderReasoning() {
    var host = $('#reasonList');
    if (!host) return;
    var ids = Object.keys(state.run.records || {});
    if (!ids.length) {
      host.innerHTML = '<div class="empty small">' + icon('ai', 'empty-ico') +
        '<strong>아직 판단 기록이 없습니다</strong><p>실행하면 단계마다 <b>무엇을 왜 선택했는지</b>가 여기에 쌓입니다.</p></div>';
      return;
    }
    var cnt = $('#tabReasonCount');
    if (cnt) cnt.textContent = String(ids.length);
    host.innerHTML = ids.map(function (id) {
      var rec = state.run.records[id];
      var step = (state.workflow.steps || []).filter(function (x) { return x.id === id; })[0] || {};
      var r = rec.reasoning || {};
      return '<article class="reason-card">' +
        '<div class="reason-head"><span class="reason-num">' + esc(rec.no || '') + '</span>' +
        '<strong>' + esc(step.title || id) + '</strong>' +
        '<span class="reason-time">' + esc(rec.ms !== undefined ? rec.ms + 'ms' : '') + '</span></div>' +
        '<div class="reason-chose">' + icon('check-circle') + esc(r.chose || '실행') + '</div>' +
        '<ul class="reason-why">' + (r.why || []).map(function (w) { return '<li>' + esc(w) + '</li>'; }).join('') + '</ul>' +
        ((r.alternatives && r.alternatives.length) ? '<div class="reason-alt"><span class="micro">검토한 대안</span> ' +
          r.alternatives.map(function (a) { return '<span class="tag">' + esc(a) + '</span>'; }).join(' ') + '</div>' : '') +
        ((rec.attempts && rec.attempts.length > 1) ? '<div class="reason-alt"><span class="micro">시도</span> ' +
          rec.attempts.map(function (a) { return '<span class="tag tag-a">' + esc(a) + '</span>'; }).join(' ') + '</div>' : '') +
        '</article>';
    }).join('');
  }

  /* --------------------------------------------------------- render: yaml */
  function yamlText() {
    return M.toYaml(state.workflow);
  }

  function renderYaml(force) {
    var ed = $('#yamlEditor');
    if (!ed) return;
    if (force || !state.yamlDirty) {
      ed.value = yamlText();
      state.yamlDirty = false;
      hideYamlError();
    }
  }

  function showYamlError(errors, warnings) {
    var box = $('#yamlError');
    if (!box) return;
    var msg = '';
    if (errors && errors.length) msg += errors.map(function (e) { return '✕ ' + e; }).join('\n');
    if (warnings && warnings.length) msg += (msg ? '\n\n' : '') + warnings.map(function (w) { return '! ' + w; }).join('\n');
    box.textContent = msg;
    box.classList.toggle('is-hidden', !msg);
  }

  function hideYamlError() {
    var box = $('#yamlError');
    if (box) { box.classList.add('is-hidden'); box.textContent = ''; }
  }

  function applyYaml() {
    var ed = $('#yamlEditor');
    if (!ed) return;
    var res = M.parse(ed.value);
    if (!res.ok) {
      showYamlError(res.errors, res.warnings);
      toast('매니페스트에 오류가 있어 적용하지 않았습니다.', 'bad');
      log('err', 'relay.yaml 적용 실패', res.errors.join(' / '));
      return;
    }
    var prev = state.workflow;
    var next = M.applyToWorkflow(prev, res.workflow);
    next.id = prev.id;
    next.templateId = prev.templateId;
    state.workflow = next;
    state.yamlDirty = false;
    /* 매니페스트가 바뀌면 이전 실행 표시는 의미가 없다 — 단계 상태를 비운다 */
    state.run.stepStates = {};
    state.run.outputs = {};
    state.run.status = 'idle';
    showYamlError([], res.warnings);
    saveWorkflow();
    renderAll();
    log('ok', 'relay.yaml 적용 — ' + next.steps.length + '단계 반영');
    toast(res.warnings.length ? '적용했습니다 (경고 ' + res.warnings.length + '건)' : '매니페스트를 적용했습니다.', res.warnings.length ? '' : 'ok');
  }

  /* ---------------------------------------------------------- render: log */
  function renderLog() {
    var host = $('#log');
    if (!host) return;
    if (!state.run.logs.length) {
      host.innerHTML = '<li class="log-row"><span class="log-time">--:--:--</span><span class="log-ico">' + icon('play') + '</span>' +
        '<span class="log-msg">아직 실행 기록이 없습니다. 오른쪽 아래 <b>실행</b>을 누르면 단계별 기록이 쌓입니다.</span></li>';
      return;
    }
    host.innerHTML = state.run.logs.map(function (l) {
      return '<li class="log-row is-' + (l.kind === 'info' ? 'info' : l.kind) + '">' +
        '<span class="log-time">' + esc(l.t) + '</span>' +
        '<span class="log-ico">' + icon(LOG_ICON[l.kind] || 'play') + '</span>' +
        '<span class="log-msg">' + esc(l.msg) + (l.detail ? '<span class="log-detail">' + esc(l.detail) + '</span>' : '') + '</span></li>';
    }).join('');
    var count = $('#tabLogCount');
    if (count) count.textContent = state.run.logs.length;
  }

  /* -------------------------------------------------------- render: status */
  function setRunStatus(kind, text) {
    var host = $('#runStatus');
    if (!host) return;
    host.innerHTML = '<span class="dot dot-' + kind + '"></span><span id="runStatusText">' + esc(text) + '</span>';
  }

  function renderRunBar() {
    var running = state.run.status === 'running' || state.run.status === 'waiting';
    var btn = $('#runBtn');
    if (!btn) return;
    btn.innerHTML = running
      ? icon('stop') + '<span>중단</span>'
      : icon('play') + '<span>실행</span>';
    btn.dataset.mode = running ? 'stop' : 'run';
    btn.disabled = false;

    if (state.run.status === 'idle') setRunStatus('idle', '대기 중 · 실행하면 단계별로 진행합니다');
    else if (state.run.status === 'running') setRunStatus('run', state.run.currentTitle ? state.run.currentTitle + ' 실행 중…' : '실행 중…');
    else if (state.run.status === 'waiting') setRunStatus('wait', '승인 대기 · 카드에서 허락을 골라 주세요');
    else if (state.run.status === 'done') setRunStatus('ok', '완료 · 산출물을 확인하세요');
    else if (state.run.status === 'denied') setRunStatus('idle', '사용자가 거절해 중단했습니다');
    else if (state.run.status === 'failed') setRunStatus('err', '실패 · 실행 로그를 확인하세요');
  }

  /* --------------------------------------------------------- render: docs */
  function renderDocToolbar() {
    var host = $('#docToolbar');
    if (!host) return;
    var r = state.doc.report;
    if (!r) { host.innerHTML = ''; return; }
    var hasMinutes = !!(r.minutes && r.minutes.attendees);
    var tabs = [['docx', 'Word'], ['xlsx', 'Excel'], ['pptx', 'PPT']].concat(hasMinutes ? [['minutes', '회의록']] : []).concat(r.email ? [['email', '메일']] : []);
    host.innerHTML = '<div class="doc-tabs">' + tabs.map(function (t) {
      return '<button class="doc-tab' + (state.doc.format === t[0] ? ' is-on' : '') + '" data-act="doc-format" data-v="' + t[0] + '">' + t[1] + '</button>';
    }).join('') + '</div>' +
      '<span class="spacer"></span>' +
      (state.doc.edited ? '<span class="edit-hint">' + icon('edit') + '편집 반영됨</span>' : '') +
      '<button class="btn btn-primary btn-sm" data-act="download">' + icon('download') + '다운로드</button>';
  }

  function renderDocPreview(target) {
    var host = target || $('#docPreview');
    if (!host) return;
    var r = state.doc.report;
    if (!r) {
      host.innerHTML = '<div class="empty">' + icon('doc', 'empty-ico') +
        '<strong>아직 산출물이 없습니다</strong>' +
        '<p>워크플로우를 실행하면 Excel · Word · PowerPoint 문서가 여기에 나타나고, 바로 고쳐서 다시 받을 수 있습니다.</p></div>';
      return;
    }
    if (state.doc.format === 'email') host.innerHTML = renderEmailPreview(r);
    else if (state.doc.format === 'xlsx') host.innerHTML = renderXlsxPreview(r);
    else if (state.doc.format === 'pptx') host.innerHTML = target ? renderPptxPreview(r) : renderPptxCompact(r);
    else if (state.doc.format === 'minutes') host.innerHTML = renderMinutesPreview(r);
    else host.innerHTML = renderDocxPreview(r);
  }

  function ed(path, tag, cls, text, opts) {
    opts = opts || {};
    return '<' + tag + ' class="' + (cls || '') + '" contenteditable="true" spellcheck="false" data-path="' + esc(path) + '">' +
      esc(text === undefined || text === null ? '' : text) + '</' + tag + '>';
  }

  function renderDocxPreview(r) {
    var h = '<div class="paper" data-doc="docx">';
    h += '<div class="paper-head">';
    h += '<div class="paper-eyebrow">RELAY AX STUDIO · ' + esc(r.typeLabel || '업무 문서') + '</div>';
    h += ed('title', 'div', 'paper-title', r.title);
    h += ed('subtitle', 'div', 'paper-sub', r.subtitle);
    h += '</div>';
    h += '<div class="paper-meta">' +
      '<div><b>작성</b>' + ed('meta.author', 'span', '', (r.meta && r.meta.author) || '박영준') + '</div>' +
      '<div><b>일자</b><span>' + esc(r.date) + '</span></div>' +
      '<div><b>문서번호</b>' + ed('meta.docNo', 'span', '', (r.meta && r.meta.docNo) || '') + '</div>' +
      '<div><b>버전</b>' + ed('meta.version', 'span', '', (r.meta && r.meta.version) || 'v1.0') + '</div>' +
      '</div>';

    if (r.kpis && r.kpis.length) {
      h += '<div class="kpi-row">' + r.kpis.slice(0, 4).map(function (k, i) {
        return '<div class="kpi-box">' + ed('kpis.' + i + '.label', 'div', 'kpi-label', k.label) +
          ed('kpis.' + i + '.value', 'div', 'kpi-value', k.value) +
          ed('kpis.' + i + '.note', 'div', 'kpi-note', k.note) + '</div>';
      }).join('') + '</div>';
    }

    (r.sections || []).forEach(function (s, si) {
      h += '<div class="sec"><div class="sec-h"><span class="sec-n">' + C.pad2(si + 1) + '</span>' + ed('sections.' + si + '.heading', 'span', 'sec-t', s.heading) + '</div>';
      if (s.lead) h += ed('sections.' + si + '.lead', 'div', 'sec-lead', s.lead);
      if (s.bullets && s.bullets.length) {
        h += '<ul>' + s.bullets.map(function (b, bi) {
          return '<li>' + ed('sections.' + si + '.bullets.' + bi, 'span', '', b) + '</li>';
        }).join('') + '</ul>';
      }
      if (s.table && s.table.rows && s.table.rows.length) {
        h += '<table class="doc-table"><colgroup>' + (s.table.weights || s.table.cols.map(function () { return 1; })).map(function (w) {
          return '<col style="width:' + (w / (s.table.weights || s.table.cols.map(function () { return 1; })).reduce(function (a, b) { return a + b; }, 0) * 100) + '%">';
        }).join('') + '</colgroup><thead><tr>';
        s.table.cols.forEach(function (c, ci) {
          h += '<th class="' + (ci === 0 ? 'l' : '') + '">' + esc(c) + '</th>';
        });
        h += '</tr></thead><tbody>';
        s.table.rows.forEach(function (row, ri) {
          h += '<tr>' + row.map(function (cell, ci) {
            return '<td class="' + (ci === 0 ? 'l' : '') + '">' + ed('sections.' + si + '.table.rows.' + ri + '.' + ci, 'span', '', cell) + '</td>';
          }).join('') + '</tr>';
        });
        h += '</tbody></table>';
      }
      if (s.note) h += ed('sections.' + si + '.note', 'div', 'sec-note', s.note);
      h += '</div>';
    });

    if (r.actions && r.actions.length) {
      h += '<div class="sec"><div class="sec-h"><span class="sec-n">A</span><span class="sec-t">Action Items · 실행 항목</span></div>' +
        '<table class="doc-table"><thead><tr><th class="l">No</th><th class="l">할 일</th><th class="l">담당</th><th class="l">기한</th><th class="l">상태</th></tr></thead><tbody>';
      r.actions.forEach(function (a, ai) {
        h += '<tr><td class="l">' + (ai + 1) + '</td>' +
          '<td class="l">' + ed('actions.' + ai + '.task', 'span', '', a.task) + '</td>' +
          '<td class="l">' + ed('actions.' + ai + '.owner', 'span', '', a.owner) + '</td>' +
          '<td class="l">' + ed('actions.' + ai + '.due', 'span', '', a.due) + '</td>' +
          '<td class="l">' + ed('actions.' + ai + '.status', 'span', '', a.status) + '</td></tr>';
      });
      h += '</tbody></table></div>';
    }
    h += '<div class="doc-foot">이 문서는 RELAY AX STUDIO 가 작성한 초안이며, 외부 발송 전 담당자의 검토를 거칩니다.'
      + (r.sources && r.sources.length ? '<br>출처: ' + esc(r.sources.join(' · ')) : '') + '</div>';
    h += '</div>';
    return h;
  }

  function renderPptxPreview(r) {
    var slides = [];
    slides.push('<div class="slide is-dark"><div class="slide-index">01</div>' +
      '<div class="slide-eyebrow">RELAY AX STUDIO · ' + esc(r.typeLabel || '업무 자동화') + '</div>' +
      '<div class="slide-title" contenteditable="true" spellcheck="false" data-path="title">' + esc(r.title) + '</div>' +
      '<div class="slide-rule"></div>' +
      '<div class="slide-sub" contenteditable="true" spellcheck="false" data-path="subtitle">' + esc(r.subtitle) + '</div>' +
      '<div class="slide-foot"><span>' + esc((r.meta && r.meta.author) || '박영준') + '</span><span>' + esc(r.date) + '</span></div>' +
      '</div>');

    slides.push('<div class="slide"><div class="slide-eyebrow">SUMMARY · 핵심 요약</div>' +
      '<div style="font-size:4.2cqw;font-weight:800;letter-spacing:-.02em;margin-top:1.4cqw">한눈에 보는 결론</div>' +
      '<div class="slide-sub" style="margin-top:1.4cqw" contenteditable="true" spellcheck="false" data-path="subtitle">' + esc(r.lead || r.subtitle) + '</div>' +
      '<div class="slide-kpis">' + (r.kpis || []).slice(0, 4).map(function (k, i) {
        return '<div class="slide-kpi"><b contenteditable="true" spellcheck="false" data-path="kpis.' + i + '.value">' + esc(k.value) + '</b>' +
          '<span contenteditable="true" spellcheck="false" data-path="kpis.' + i + '.label">' + esc(k.label) + '</span>' +
          '<em>' + esc(k.note || '') + '</em></div>';
      }).join('') + '</div></div>');

    (r.sections || []).forEach(function (s, si) {
      if (s.table && s.table.rows && s.table.rows.length) {
        var rows = s.table.rows.slice(0, 8);
        slides.push('<div class="slide"><div class="slide-eyebrow">DATA · ' + esc(C.truncate(s.heading, 24)) + '</div>' +
          '<div style="font-size:3.2cqw;font-weight:800;margin-top:1cqw;line-height:1.2" contenteditable="true" data-path="sections.' + si + '.takeaway">' + esc(C.truncate(s.takeaway || s.heading, 60)) + '</div>' +
          '<table class="slide-table"><thead><tr>' + s.table.cols.map(function (c) { return '<th>' + esc(c) + '</th>'; }).join('') + '</tr></thead><tbody>' +
          rows.map(function (row) {
            return '<tr>' + row.map(function (cell, ci) {
              return '<td' + (ci === 0 ? ' style="text-align:left"' : '') + '>' + esc(cell) + '</td>';
            }).join('') + '</tr>';
          }).join('') + '</tbody></table>' +
          '<div class="slide-foot"><span>RELAY AX STUDIO</span><span>' + (slides.length + 1) + '</span></div></div>');
      } else if (s.bullets && s.bullets.length) {
        slides.push('<div class="slide"><div class="slide-eyebrow">INSIGHT · ' + esc(C.truncate(s.heading, 26)) + '</div>' +
          '<div style="font-size:3.2cqw;font-weight:800;margin-top:1cqw;line-height:1.2">' + esc(C.truncate(s.takeaway || s.heading, 62)) + '</div>' +
          '<div class="slide-bullets">' + s.bullets.slice(0, 4).map(function (b, bi) {
            return '<div class="slide-bullet"><i>' + (bi + 1) + '</i><span>' + esc(b) + '</span></div>';
          }).join('') + '</div>' +
          '<div class="slide-foot"><span>RELAY AX STUDIO</span><span>' + (slides.length + 1) + '</span></div></div>');
      }
    });

    if (r.actions && r.actions.length) {
      slides.push('<div class="slide"><div class="slide-eyebrow">NEXT · 실행 계획</div>' +
        '<div style="font-size:3.6cqw;font-weight:800;margin-top:1cqw">Action Items</div>' +
        '<table class="slide-table"><thead><tr><th>할 일</th><th>담당</th><th>기한</th><th>상태</th></tr></thead><tbody>' +
        r.actions.slice(0, 7).map(function (a) {
          return '<tr><td style="text-align:left">' + esc(C.truncate(a.task, 70)) + '</td><td>' + esc(a.owner) + '</td><td>' + esc(a.due) + '</td><td>' + esc(a.status) + '</td></tr>';
        }).join('') + '</tbody></table>' +
        '<div class="slide-foot"><span>RELAY AX STUDIO</span><span>' + (slides.length + 1) + '</span></div></div>');
    }
    return '<div class="slides">' + slides.join('') + '</div>';
  }

  var SLIDE_MARK = { gmail: 'M', naver: 'N', sheets: 'S', drive: 'D', slack: 'S', teams: 'T', outlook: 'O', notion: 'N', github: 'G', kakao: 'K', gov24: '24', custom: '+' };

  function renderPptxCompact(r) {
    var cards = [];
    cards.push('<div class="slide-card"><div class="slide-card-top"><span class="slide-card-num">01</span><span class="slide-card-key">COVER</span></div>' +
      '<div class="slide-card-title">' + esc(r.title) + '</div>' +
      '<div class="slide-card-sub">' + esc(C.truncate(r.subtitle || '', 120)) + '</div></div>');
    cards.push('<div class="slide-card"><div class="slide-card-top"><span class="slide-card-num">02</span><span class="slide-card-key">SUMMARY</span></div>' +
      '<div class="slide-card-title">한눈에 보는 결과</div>' +
      '<div class="slide-card-kpis">' + (r.kpis || []).slice(0, 4).map(function (k) {
        return '<div class="slide-card-kpi"><b>' + esc(k.value) + '</b><span>' + esc(k.label) + '</span></div>';
      }).join('') + '</div></div>');

    (r.sections || []).forEach(function (s) {
      var no = cards.length + 1;
      if (s.table && s.table.rows && s.table.rows.length) {
        var max = 5;
        cards.push('<div class="slide-card"><div class="slide-card-top"><span class="slide-card-num">' + C.pad2(no) + '</span><span class="slide-card-key">DATA</span></div>' +
          '<div class="slide-card-title">' + esc(C.truncate(s.takeaway || s.heading, 70)) + '</div>' +
          '<div class="slide-card-rows">' + s.table.rows.slice(0, max).map(function (row) {
            return '<div class="slide-card-row"><span>' + esc(row[0]) + '</span><b>' + esc(row[1] !== undefined ? row[1] : '') + '</b></div>';
          }).join('') + '</div>' +
          (s.table.rows.length > max ? '<p class="slide-list-note">외 ' + (s.table.rows.length - max) + '행 · 전체는 PowerPoint 파일에 있습니다</p>' : '') +
          '</div>');
      } else if (s.bullets && s.bullets.length) {
        cards.push('<div class="slide-card"><div class="slide-card-top"><span class="slide-card-num">' + C.pad2(no) + '</span><span class="slide-card-key">INSIGHT</span></div>' +
          '<div class="slide-card-title">' + esc(C.truncate(s.takeaway || s.heading, 70)) + '</div>' +
          '<ul class="slide-card-bullets">' + s.bullets.slice(0, 3).map(function (b, bi) {
            return '<li><i>' + (bi + 1) + '</i><span>' + esc(C.truncate(b, 110)) + '</span></li>';
          }).join('') + '</ul></div>');
      }
    });

    if (r.actions && r.actions.length) {
      cards.push('<div class="slide-card"><div class="slide-card-top"><span class="slide-card-num">' + C.pad2(cards.length + 1) + '</span><span class="slide-card-key">NEXT</span></div>' +
        '<div class="slide-card-title">Action Items</div>' +
        '<div class="slide-card-rows">' + r.actions.slice(0, 4).map(function (a) {
          return '<div class="slide-card-row"><span>' + esc(C.truncate(a.task, 40)) + '</span><b>' + esc(a.owner) + '</b></div>';
        }).join('') + '</div></div>');
    }
    return '<div class="slides">' + cards.join('') + '</div>' +
      '<p class="slide-list-note">슬라이드 ' + cards.length + '장 · 16:9 · 우측 상단 확장 버튼에서 실제 슬라이드로 봅니다.</p>';
  }

  function renderXlsxPreview(r) {
    var sheets = r.sheets || [];
    if (!sheets.length) return '<div class="empty"><strong>시트가 없습니다</strong></div>';
    var idx = Math.min(state.doc.sheet || 0, sheets.length - 1);
    var sheet = sheets[idx];
    var h = '<div class="sheet-tabs">' + sheets.map(function (s, i) {
      return '<button class="sheet-tab' + (i === idx ? ' is-on' : '') + '" data-act="sheet" data-v="' + i + '">' + esc(s.name) + '</button>';
    }).join('') + '</div>';
    h += '<div class="sheet-wrap"><table class="grid"><thead><tr>' + (sheet.cols || []).map(function (c) {
      return '<th>' + esc(c.label) + '</th>';
    }).join('') + '</tr></thead><tbody>';
    (sheet.rows || []).slice(0, 60).forEach(function (row, ri) {
      h += '<tr>' + (sheet.cols || []).map(function (c, ci) {
        var v = row[ci];
        var isNum = c.type === 'number' || c.type === 'decimal' || c.type === 'percent';
        var display = v === undefined || v === null ? '' : (isNum && C.toNumber(v) !== null ? C.fmtNum(C.toNumber(v)) : String(v));
        return '<td class="' + (isNum ? 'num' : '') + '" contenteditable="true" spellcheck="false" data-path="sheets.' + idx + '.rows.' + ri + '.' + ci + '">' + esc(display) + '</td>';
      }).join('') + '</tr>';
    });
    h += '</tbody></table></div>';
    h += '<p class="sheet-note">' + esc(sheet.title || sheet.name) + ' · ' + (sheet.rows || []).length + '행' +
      (sheet.totals === false ? '' : ' + 합계 행(실제 수식)') +
      ' · 미리보기에서는 ' + Math.min(60, (sheet.rows || []).length) + '행까지 보입니다.</p>';
    return h;
  }

  function renderMinutesPreview(r) {
    var m = r.minutes || {};
    var h = '<div class="minutes-block"><div class="minutes-h"><strong>참석자</strong><span class="micro">' + (m.attendees || []).length + '명</span></div>' +
      '<div>' + ((m.attendees || []).length ? m.attendees.map(function (a) { return '<span class="chip-person">' + esc(a) + '</span>'; }).join(' ') : '<span class="micro">미기재</span>') + '</div></div>';
    h += '<div class="minutes-block"><div class="minutes-h"><strong>안건</strong><span class="micro">' + (m.agenda || []).length + '건</span></div>' +
      '<ol class="minutes-list">' + (m.agenda || []).map(function (a, i) {
        return '<li><i>' + C.pad2(i + 1) + '</i><span>' + ed('minutes.agenda.' + i, 'span', '', a) + '</span></li>';
      }).join('') + '</ol></div>';
    h += '<div class="minutes-block"><div class="minutes-h"><strong>결정사항</strong><span class="micro">' + (m.decisions || []).length + '건</span></div>' +
      '<ul class="minutes-list">' + (m.decisions || []).map(function (d, i) {
        return '<li><i>✓</i><span>' + ed('minutes.decisions.' + i, 'span', '', d) + '</span></li>';
      }).join('') + '</ul></div>';
    h += '<div class="minutes-block"><div class="minutes-h"><strong>Action Items</strong><span class="micro">' + (r.actions || []).length + '건</span></div>' +
      '<table class="minutes-actions"><thead><tr><th>할 일</th><th>담당</th><th>기한</th><th>상태</th></tr></thead><tbody>' +
      (r.actions || []).map(function (a, i) {
        return '<tr><td>' + ed('actions.' + i + '.task', 'span', '', a.task) + '</td>' +
          '<td>' + ed('actions.' + i + '.owner', 'span', '', a.owner) + '</td>' +
          '<td>' + ed('actions.' + i + '.due', 'span', '', a.due) + '</td>' +
          '<td>' + ed('actions.' + i + '.status', 'span', '', a.status) + '</td></tr>';
      }).join('') + '</tbody></table></div>';
    h += '<div class="minutes-block"><div class="minutes-h"><strong>내보내기</strong></div><div class="conn-acts">' +
      '<button class="btn btn-ghost btn-sm" data-act="download-md">Markdown</button>' +
      '<button class="btn btn-ghost btn-sm" data-act="download-html">HTML</button>' +
      '<button class="btn btn-ghost btn-sm" data-act="download">Word</button></div></div>';
    return h;
  }

  /* ------------------------------------------------------ render: connector */
  function renderConnectors() {
    var host = $('#connList');
    if (!host) return;
    var conns = Relay.connectors.connections();
    var groups = {};
    conns.forEach(function (c) { (groups[c.group] = groups[c.group] || []).push(c); });

    var html = '';
    Object.keys(groups).forEach(function (g) {
      html += '<div class="conn-group">' + esc(g) + '</div>';
      groups[g].forEach(function (c) {
        var inst = state.connectors.filter(function (x) { return x.catalogId === c.id; })[0];
        var corsBadge = c.cors === 'allowed' ? '<span class="badge badge-ok">CORS 가능</span>'
          : c.cors === 'blocked' ? '<span class="badge badge-bad">CORS 차단</span>'
            : '<span class="badge badge-warn">CORS 확인 필요</span>';
        html += '<div class="conn">' +
          '<div class="conn-top"><span class="conn-mark" style="background:' + esc(c.accent) + '">' + esc(SLIDE_MARK[c.id] || c.name.slice(0, 1)) + '</span>' +
          '<span class="conn-name">' + esc(c.name) + '</span>' +
          '<span class="conn-actions">' +
          (inst
            ? '<button class="btn btn-ghost btn-sm" data-act="test-conn" data-v="' + esc(inst.id) + '">테스트</button>' +
              '<button class="icon-btn" data-act="edit-conn" data-v="' + esc(inst.id) + '" aria-label="편집">' + icon('edit') + '</button>' +
              '<button class="icon-btn" data-act="del-conn" data-v="' + esc(inst.id) + '" aria-label="삭제">' + icon('trash') + '</button>'
            : '<button class="btn btn-ghost btn-sm" data-act="add-conn" data-v="' + esc(c.id) + '">' + icon('plus') + '연결</button>') +
          '</span></div>' +
          '<div class="conn-badges">' + corsBadge +
          '<span class="badge">' + esc(c.auth === 'none' ? '인증 없음' : c.auth === 'bearer' ? 'Bearer' : c.auth === 'apikey' ? 'API Key' : 'Basic') + '</span>' +
          '<span class="badge">액션 ' + c.actions.length + '</span>' +
          (inst ? '<span class="badge badge-ok">' + esc(inst.mode === 'dry' ? '드라이런' : 'Live') + '</span>' : '') +
          (inst ? '<span class="badge ' + (inst.access === 'read' ? 'badge-warn' : '') + '">' + (inst.access === 'read' ? '읽기 전용' : '읽기+쓰기') + '</span>' : '') +
          '</div>' +
          '<div class="conn-note">' + esc(c.summary) + (c.note ? ' — ' + esc(c.note) : '') + '</div>' +
          '<div class="conn-acts">' + c.actions.map(function (a) {
            return '<span class="conn-act"><b>' + esc(a.method) + '</b> ' + esc(a.label) + (a.external ? ' · 외부' : '') + '</span>';
          }).join('') + '</div>' +
          '</div>';
      });
    });
    host.innerHTML = html;
    var cnt = $('#connCount');
    if (cnt) cnt.textContent = String(conns.length + state.connectors.length);
  }

  /* ------------------------------------------------------------- renderAll */
  function renderAll() {
    renderTemplates();
    renderFiles();
    renderPerm();
    renderMeta();
    renderNodes();
    renderYaml(false);
    renderLog();
    renderReasoning();
    renderContext();
    renderRunBar();
    renderDocToolbar();
    renderDocPreview();
    renderConnectors();
    renderEngineChip();
    if (state.expanded) refreshExpanded();
  }

  /* ------------------------------------------------------------ attachments */
  function addFile(file) {
    var ext = (file.name.split('.').pop() || '').toLowerCase();
    if (['csv', 'tsv', 'txt', 'md', 'json', 'xlsx'].indexOf(ext) < 0) {
      toast('지원하지 않는 형식입니다: .' + ext + ' (xlsx·csv·tsv·txt·md·json)', 'bad');
      return;
    }
    if (file.size > (ext === 'xlsx' ? 12 : 5) * 1024 * 1024) {
      toast((ext === 'xlsx' ? '12MB' : '5MB') + ' 이하 파일만 첨부할 수 있습니다.', 'bad');
      return;
    }
    if (ext === 'xlsx') {
      var xr = new FileReader();
      xr.onload = function () {
        Relay.xlsxRead.readXlsx(xr.result).then(function (tables) {
          var rows = tables.reduce(function (a, t) { return a + t.rows.length; }, 0);
          state.attachments.push({
            id: 'f-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
            name: file.name, ext: ext, size: file.size,
            text: Relay.xlsxRead.tableToTsv(tables[0]), preTables: tables
          });
          renderFiles();
          log('ok', '엑셀 첨부 — ' + file.name + ' · 시트 ' + tables.length + '개 · ' + C.fmtNum(rows) + '행 파싱');
          toast('엑셀에서 ' + C.fmtNum(rows) + '행을 읽었습니다.', 'ok');
        }).catch(function (e) {
          toast('엑셀을 읽지 못했습니다: ' + e.message, 'bad');
          log('err', '엑셀 파싱 실패 — ' + file.name, e.message);
        });
      };
      xr.onerror = function () { toast('파일을 읽지 못했습니다.', 'bad'); };
      xr.readAsArrayBuffer(file);
      return;
    }
    var reader = new FileReader();
    reader.onload = function () {
      state.attachments.push({
        id: 'f-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
        name: file.name, ext: ext, size: file.size, text: String(reader.result || '')
      });
      renderFiles();
      log('info', '첨부 추가 — ' + file.name + ' (' + C.bytesToSize(file.size) + ')');
    };
    reader.onerror = function () { toast('파일을 읽지 못했습니다.', 'bad'); };
    reader.readAsText(file, 'utf-8');
  }

  function loadSampleData() {
    var kind = state.workflow.kind || 'sales';
    var sample = SAMPLE[kind] || SAMPLE.sales;
    if (state.attachments.some(function (f) { return f.name === sample.name; })) {
      toast('이미 첨부되어 있습니다.');
      return;
    }
    state.attachments.push({
      id: 'f-' + Date.now().toString(36),
      name: sample.name, ext: sample.name.split('.').pop(), size: sample.text.length, text: sample.text, sample: true
    });
    renderFiles();
    toast('예시 데이터를 첨부했습니다.', 'ok');
    log('info', '예시 데이터 첨부 — ' + sample.name + ' (실제 업무 데이터가 아닙니다)');
  }

  /* --------------------------------------------------------------- compose */
  function compose() {
    var prompt = $('#prompt').value.trim();
    if (!prompt) {
      toast('업무 지시를 먼저 적어 주세요.', 'bad');
      $('#prompt').focus();
      return;
    }
    var wf = P.fromPrompt(prompt, { permission: state.workflow ? state.workflow.permission : 'ask' });
    state.workflow = wf;
    resetRun(true);
    state.yamlDirty = false;
    saveWorkflow();
    renderAll();
    log('ok', '워크플로우 생성 — ' + wf.title + ' · ' + wf.steps.length + '단계');
    toast('워크플로우 ' + wf.steps.length + '단계를 만들었습니다.', 'ok');
  }

  function useTemplate(id) {
    var t = P.templateById(id);
    if (!t) return;
    var promptEl = $('#prompt');
    promptEl.value = t.seed;
    state.workflow = P.fromPrompt(t.seed, { kind: id, permission: state.workflow.permission });
    resetRun(true);
    state.yamlDirty = false;
    saveWorkflow();
    renderAll();
    log('ok', '템플릿 적용 — ' + t.name + ' (' + t.tag + ')');
  }

  /* ------------------------------------------------------------------ run */
  function resetRun(quiet) {
    state.run = {
      status: 'idle', logs: quiet ? [] : state.run.logs, stepStates: {}, outputs: {}, records: {},
      current: null, pending: null, report: null, ctx: null, abort: false, startedAt: null, tasks: 0
    };
    state.sessionGrants = {};
    renderNodes();
    renderRunBar();
    renderReasoning();
    if (quiet) { renderLog(); var c = $('#tabLogCount'); if (c) c.textContent = '0'; }
  }

  function hasCredentials(inst) {
    if (!inst || !inst.auth) return false;
    if (inst.auth.type === 'none') return true;
    return !!(inst.auth.token || inst.auth.username || inst.auth.password);
  }

  function findConnector(step) {
    var inst = state.connectors.filter(function (c) { return c.catalogId === step.connector; })[0];
    if (!inst) {
      inst = Relay.connectors.instanceFrom(step.connector, step.action);
      inst.id = 'tmp-' + step.connector;
      inst.name = (Relay.connectors.catalogById(step.connector) || {}).name || step.connector;
      inst.temporary = true;
    } else if (step.method) {
      inst = Object.assign({}, inst, { method: step.method });
    }
    if (step.access) inst = Object.assign({}, inst, { access: step.access });
    return inst;
  }

  function stepOutput(stepId, text, bad) {
    state.run.outputs[stepId] = { text: text, bad: !!bad };
    renderNodes();
  }

  function ctxVars(ctx) {
    var wf = ctx.workflow;
    var v = {
      input: (wf.trigger && wf.trigger.input) || '',
      prompt: (wf.trigger && wf.trigger.input) || '',
      today: C.fmtDate(new Date()),
      title: wf.title,
      owner: wf.owner,
      payload: ctx.payload || {},
      brain: ctx.brain || {},
      kb: { count: (ctx.kbHits || []).length, docs: (ctx.kbHits || []).map(function (h) { return h.doc; }) },
      metrics: (ctx.report && ctx.report.metrics) || {},
      steps: ctx.steps || {},
      document: { summary: (ctx.report && (ctx.report.lead || ctx.report.title)) || '' }
    };
    (wf.steps || []).forEach(function (st, idx) {
      var rec = (ctx.steps || {})[st.id];
      if (rec) {
        v['step' + (idx + 1)] = rec;
        if (!v[st.id]) v[st.id] = rec;
      }
    });
    return v;
  }

  function reason(stepId, o) {
    var rec = state.run.records[stepId] || (state.run.records[stepId] = {});
    rec.reasoning = Relay.flow.makeReasoning(o);
    renderReasoning();
  }

  function safeJson(v) {
    try {
      return JSON.parse(JSON.stringify(v, function (k, val) {
        if (typeof val === 'string' && val.length > 1200) return C.truncate(val, 1200);
        return val;
      }));
    } catch (e) { return { error: '직렬화 실패' }; }
  }

  async function execStep(s, ctx, index, total) {
    var started = Date.now();
    var rec = state.run.records[s.id] || (state.run.records[s.id] = {});
    rec.no = (index + 1) + '/' + total;
    rec.input = safeJson(ctxVars(ctx));

    state.run.stepStates[s.id] = 'running';
    state.run.current = s.id;
    state.run.currentTitle = s.title;
    renderNodes();
    renderRunBar();
    await sleep(180);

    try {
      var out = await execStepInner(s, ctx, index, total, rec);
      rec.ms = Date.now() - started;
      return out;
    } catch (e) {
      rec.ms = Date.now() - started;
      state.run.stepStates[s.id] = 'fail';
      log('err', s.title + ' — 예외: ' + (e && e.message ? e.message : e));
      if (global.console && console.error) console.error(e);
      return { halt: 'failed' };
    }
  }

  async function execStepInner(s, ctx, index, total, rec) {
    if (s.type === 'extract') {
      var files = ctx.files;
      if (!files.length) {
        state.run.stepStates[s.id] = 'done';
        stepOutput(s.id, '첨부 없음 — 수치 계산을 건너뜁니다. (스마트 엔진은 없는 숫자를 만들지 않습니다)');
        log('warn', '데이터 추출 — 첨부 파일이 없습니다');
        reason(s.id, {
          chose: '첨부 없이 구조만 생성',
          why: ['첨부 파일 0개 — 계산할 표가 없습니다.', '없는 숫자를 만들지 않는 규칙에 따라 수치 없이 진행합니다.'],
          alternatives: ['파일 첨부 후 다시 실행', 'API 조회 단계로 교체']
        });
        ctx.steps[s.id] = { output: '', rows: 0, tables: 0 };
        return;
      }
      var tableCount = files.filter(function (f) { return f.table; }).length;
      var rowCount = files.reduce(function (a, f) { return a + (f.table ? f.table.rows.length : 0); }, 0);
      var sheetCount = files.reduce(function (a, f) { return a + ((f.tables && f.tables.length) || 1); }, 0);
      state.run.stepStates[s.id] = 'done';
      stepOutput(s.id, files.map(function (f) {
        var sheetInfo = f.tables && f.tables.length > 1 ? ' (시트 ' + f.tables.length + '개)' : '';
        return '· ' + f.name + (f.table ? sheetInfo + ' — ' + f.table.rows.length + '행 × ' + f.table.headers.length + '열' : ' — 텍스트 ' + f.notes.length + '줄');
      }).join('\n'));
      log('ok', '데이터 추출 — 파일 ' + files.length + '개, 표 ' + tableCount + '개, ' + C.fmtNum(rowCount) + '행 파싱');
      ctx.steps[s.id] = { output: 'files:' + files.length + ' rows:' + rowCount, rows: rowCount, tables: tableCount, sheets: sheetCount };
      reason(s.id, {
        chose: '첨부 ' + files.length + '개 · 표 ' + tableCount + '개 · ' + C.fmtNum(rowCount) + '행 사용',
        why: [
          files.map(function (f) { return f.name; }).join(', ') + ' 를 읽었습니다.',
          '숫자 열이 있는 표 ' + tableCount + '개를 찾았고, 행이 가장 많은 표를 기준으로 분석합니다.',
          fs_sheetNote(files)
        ],
        alternatives: ['텍스트 메모만 사용', 'API 조회로 대체']
      });
      return;
    }

    if (s.type === 'ai') {
      var tier = Relay.flow.tierOf(s);
      var useLive = state.llm.provider !== 'smart' && state.llm.hasKey;
      ctx.tier = s.tier || 'balanced';
      state.run.tasks += 1;
      if (!ctx.report) ctx.report = Relay.engine.build(state.workflow.kind, ctx);
      if (useLive) {
        log('ai', 'Live AI 호출 — ' + state.llm.provider + ' / ' + (state.llm.model || tier[state.llm.provider] || '기본 모델'));
        var enriched = await Relay.engine.llmEnrich(ctx, ctx.report, {
          provider: state.llm.provider, baseUrl: state.llm.baseUrl, model: state.llm.model || tier[state.llm.provider], key: state.vault.llm
        });
        if (enriched.ok) {
          ctx.report = enriched.report;
          log('ok', 'Live AI 응답 반영 — HTTP ' + (enriched.report.llm && enriched.report.llm.status) + ' · ' + (enriched.report.llm && enriched.report.llm.ms) + 'ms');
        } else {
          log('err', 'Live AI 실패 — 스마트 엔진 결과로 계속합니다', (enriched.error && (enriched.error.message || '')) + (enriched.error && enriched.error.hint ? '\n힌트: ' + enriched.error.hint : ''));
        }
      }
      state.run.report = ctx.report;
      state.doc.report = ctx.report;
      state.run.stepStates[s.id] = 'done';
      if (!state.run.outputs[s.id]) {
        stepOutput(s.id, '섹션 ' + ctx.report.sections.length + '개 · KPI ' + ctx.report.kpis.length + '개 · 티어 ' + tier.label + '\n' +
          ctx.report.kpis.map(function (k) { return '· ' + k.label + ' ' + k.value; }).join('\n'));
      }
      log('ok', '분석 완료 — 섹션 ' + ctx.report.sections.length + ' · KPI ' + ctx.report.kpis.length + ' · 티어 ' + tier.label);
      ctx.steps[s.id] = {
        output: ctx.report.lead || ctx.report.title,
        kpis: ctx.report.kpis,
        sections: ctx.report.sections.length,
        tier: s.tier || 'balanced'
      };
      reason(s.id, {
        chose: (useLive ? 'Live AI(' + state.llm.provider + ')' : '스마트 내장 엔진') + ' · 티어 ' + tier.label,
        why: [
          useLive ? (state.llm.model || tier[state.llm.provider] || '기본 모델') + ' 로 문장을 다듬고, 수치는 스마트 엔진 계산값을 유지합니다.' : tier.desc + ' — 키 없이 로컬에서 계산합니다.',
          '첨부 표에서 ' + ((ctx.files || []).length ? '실제 수치를 계산해' : '데이터가 없어 수치 없이') + ' ' + ctx.report.sections.length + '개 섹션을 구성했습니다.',
          (ctx.kbHits && ctx.kbHits.length) ? '지식베이스 ' + ctx.kbHits.length + '조각(' + (function () {
            var names = [];
            ctx.kbHits.forEach(function (h) { if (names.indexOf(h.doc) < 0) names.push(h.doc); });
            return names.join(', ');
          })() + ')을 인용했습니다.' : '지식베이스 인용 없음(등록 문서 0건 또는 관련도 낮음).'
        ],
        alternatives: ['Live AI 전환', '티어 변경(빠름/정밀)', '지식베이스 문서 추가']
      });
      return;
    }

    if (s.type === 'gate') {
      if (!needsApproval(s)) {
        state.run.stepStates[s.id] = 'done';
        stepOutput(s.id, '확인 없이 실행 설정 → 게이트 통과 (로그에 기록됨)');
        log('warn', '승인 게이트 — 「확인 없이 실행」 설정으로 통과: ' + s.title);
        reason(s.id, { chose: '게이트 자동 통과', why: ['실행 권한이 「확인 없이 실행」입니다.'], alternatives: ['먼저 묻기로 전환'] });
        return;
      }
      var g = await askApproval({
        kind: 'gate', step: s,
        title: s.title,
        target: [['게이트', s.title], ['워크플로우', state.workflow.title]],
        payload: (ctx.report ? (ctx.report.title + '\n' + (ctx.report.lead || '') + '\n\n' +
          (ctx.report.sections || []).slice(0, 3).map(function (x) { return '· ' + x.heading; }).join('\n')) : '산출물 초안'),
        note: s.detail || '승인하면 다음 단계로 진행합니다.'
      });
      if (g === 'deny') {
        state.run.stepStates[s.id] = 'fail';
        stepOutput(s.id, '거절됨 — 실행을 중단합니다.', true);
        log('err', '승인 거절 — ' + s.title);
        return { halt: 'denied' };
      }
      if (g === 'session') state.sessionGrants[grantKey(s)] = true;
      state.run.stepStates[s.id] = 'done';
      stepOutput(s.id, '승인됨 · ' + C.fmtDateTime(new Date()) + (g === 'session' ? ' (이 세션 동안 허락)' : ''));
      log('approve', '승인 — ' + s.title + (g === 'session' ? ' · 세션 동안 허락' : ''));
      reason(s.id, { chose: '사용자 승인 후 진행', why: ['외부로 나가는 단계라 「먼저 묻기」가 적용됐습니다.', g === 'session' ? '이번 세션 동안 같은 단계는 다시 묻지 않습니다.' : '이번 1회만 허락받았습니다.'], alternatives: ['거절'] });
      return;
    }

    if (s.type === 'connector') {
      var inst = findConnector(s);
      var vars = ctxVars(ctx);
      var prev = state.run.outputs[state.workflow.steps[index - 1] ? state.workflow.steps[index - 1].id : ''];
      vars.prev = { output: (prev && prev.text) || (ctx.report && ctx.report.title) || state.workflow.title };
      vars.document = { summary: (ctx.report && (ctx.report.lead || ctx.report.title)) || '' };
      vars.text = (prev && prev.text) || (ctx.report && ctx.report.title) || state.workflow.title;
      vars.body = (ctx.report && ctx.report.lead) || state.workflow.description;
      vars.subject = state.workflow.title;
      vars.owner_repo = 'miracle2617';
      vars.repo = 'relay-ax-studio';
      Object.keys(s.payload || {}).forEach(function (k) {
        vars[k] = Relay.connectors.tplRender(String(s.payload[k]), vars).text;
      });
      if (s.connector === 'gmail' && s.action === 'messages.send') {
        vars.raw = Relay.connectors.buildRawEmail({
          to: vars.to || '', subject: vars.subject || state.workflow.title, body: vars.body || vars.text || ''
        });
      }

      /* ── 가드레일 ── */
      var gr = Relay.flow.guardrail(inst, s.method || inst.method);
      if (!gr.allowed) {
        state.run.stepStates[s.id] = 'fail';
        stepOutput(s.id, gr.reason, true);
        log('err', '가드레일 차단 — ' + inst.name, gr.reason);
        reason(s.id, {
          chose: '쓰기 차단',
          why: [gr.reason, '커넥터 권한을 「읽기+쓰기」로 바꾸면 실행할 수 있습니다.'],
          alternatives: ['커넥터 권한 변경', '드라이런으로 요청만 확인']
        });
        return { halt: 'blocked' };
      }

      var req = Relay.connectors.buildRequest(inst, vars);
      var external = P.isExternalStep(s);
      var mode = !hasCredentials(inst) ? 'dry' : (inst.mode || 'live');
      var attempts = (s.retry && s.retry.attempts) || 1;
      var fbLabel = s.fallback ? (typeof s.fallback === 'string' ? s.fallback : s.fallback.connector) : '';

      if (external && needsApproval(s)) {
        var verdict = await askApproval({
          kind: 'connector', step: s,
          title: s.title,
          connector: inst,
          target: [
            ['대상', inst.name + ' · ' + (s.action || '')],
            ['방식', (s.method || 'POST') + ' ' + hostOf(req.url)],
            ['수신', vars.channel || vars.to || vars.webhookUrl || '(템플릿 참조)'],
            ['모드', mode === 'dry' ? '드라이런 (전송 안 됨)' : '실제 전송'],
            ['가드레일', gr.reason],
            ['재시도', attempts > 1 ? attempts + '회 (실패 시 ' + (fbLabel || '중단') + ')' : '없음']
          ],
          payload: req.body || req.url,
          missing: req.missing,
          note: mode === 'dry'
            ? '자격증명이 없어 실제 전송은 하지 않습니다. 요청을 조립해 보여주는 드라이런으로 실행합니다.'
            : '허락하면 위 요청이 실제로 전송됩니다. 되돌릴 수 없습니다.'
        });
        if (verdict === 'deny') {
          state.run.stepStates[s.id] = 'fail';
          stepOutput(s.id, '거절됨 — 전송하지 않았습니다.', true);
          log('err', '전송 거절 — ' + inst.name + ' · ' + s.action);
          return { halt: 'denied' };
        }
        if (verdict === 'session') state.sessionGrants[grantKey(s)] = true;
        log('approve', '승인 — ' + inst.name + ' · ' + (s.action || '') + (verdict === 'session' ? ' · 세션 동안 허락' : ''));
      }

      /* ── 재시도 + 대체 경로 ── */
      var res = null;
      var tries = [];
      for (var a = 1; a <= attempts; a++) {
        state.run.tasks += 1;
        if (state.run.tasks > Relay.flow.limitsOf(state.workflow).maxTasks) {
          var cap = Relay.flow.limitsOf(state.workflow).maxTasks;
          res = { ok: false, kind: 'limit', message: '실행 상한(' + cap + '회)을 넘었습니다.' };
          log('err', '실행 상한 초과 — 태스크 ' + state.run.tasks + '회 / 상한 ' + cap + '회. 실행을 중단합니다.');
          break;
        }
        try {
          res = await Relay.connectors.execute(inst, vars, { mode: mode });
        } catch (e) {
          res = { kind: 'error', ok: false, sent: false, message: '실행 예외: ' + (e && e.message) };
        }
        tries.push(a + '회차 ' + (res.status ? 'HTTP ' + res.status : res.kind));
        var retriable = res.kind === 'timeout' || res.kind === 'blocked' || res.kind === 'api-error' || res.status === 429 || (res.status >= 500);
        if (res.ok || res.kind === 'dry' || !retriable || a === attempts) break;
        log('warn', '재시도 ' + (a + 1) + '/' + attempts + ' — ' + inst.name, res.message);
        await sleep((s.retry && s.retry.delay_ms) || 400);
      }

      if (!res.ok && res.kind !== 'dry' && s.fallback) {
        if (s.fallback === 'skip') {
          state.run.stepStates[s.id] = 'skip';
          stepOutput(s.id, '실패 → 대체 경로(skip): 건너뜁니다.\n' + res.message, true);
          log('warn', '대체 경로 — skip (' + inst.name + ')');
        } else if (s.fallback === 'stop' || s.fallback === 'draft') {
          state.run.stepStates[s.id] = 'fail';
          stepOutput(s.id, '실패 → ' + (s.fallback === 'draft' ? '초안만 남기고 중단' : '중단') + '.\n' + res.message, true);
          log(s.fallback === 'draft' ? 'warn' : 'err', '대체 경로 — ' + s.fallback + ' (' + inst.name + ')');
          if (s.fallback === 'draft') return { halt: 'draft' };
          return { halt: 'failed' };
        } else {
          var fbInst = Relay.flow.getPath({ 'x': null }, 'x') ? null : null;
          var fbCatalog = s.fallback.connector;
          var fbAction = s.fallback.action || '';
          var fb = state.connectors.filter(function (c) { return c.catalogId === fbCatalog; })[0] ||
            Relay.connectors.instanceFrom(fbCatalog, fbAction || undefined);
          log('warn', '대체 경로 실행 — ' + (fb.name || fbCatalog) + ' · ' + (fb.actionId || fbAction), res.message);
          state.run.tasks += 1;
          try {
            res = await Relay.connectors.execute(fb, vars, { mode: hasCredentials(fb) ? (fb.mode || 'live') : 'dry' });
            tries.push('대체 ' + (fb.name || fbCatalog) + ' ' + (res.status ? 'HTTP ' + res.status : res.kind));
          } catch (e2) {
            res = { ok: false, kind: 'error', message: '대체 경로 실패: ' + e2.message };
          }
        }
      }

      state.run.stepStates[s.id] = res.ok ? 'done' : (res.kind === 'dry' ? 'done' : 'fail');
      var lines = [];
      lines.push((res.sent ? '전송됨 · ' : '전송 안 됨 · ') + (res.status ? 'HTTP ' + res.status : res.kind));
      if (res.ms) lines.push('응답 ' + res.ms + 'ms');
      lines.push(res.message);
      if (res.missing && res.missing.length) lines.push('미바인딩 변수: ' + res.missing.join(', '));
      stepOutput(s.id, lines.join('\n'), !res.ok && res.kind !== 'dry');
      log(res.ok ? (res.kind === 'dry' ? 'warn' : 'ok') : 'err',
        (res.kind === 'dry' ? '드라이런' : res.sent ? '전송' : '전송 안 됨') + ' — ' + inst.name + ' · ' + (s.action || ''),
        res.message + (res.request ? '\n' + res.request.method + ' ' + res.request.url : ''));

      ctx.steps[s.id] = { output: res.message, status: res.status || null, kind: res.kind, sent: !!res.sent };
      rec.attempts = tries;
      reason(s.id, {
        chose: (res.kind === 'dry' ? '드라이런' : res.ok ? '전송/호출 성공' : '실패 처리') + ' — ' + inst.name + ' · ' + (s.action || ''),
        why: [
          '워크플로우가 이 단계에 ' + inst.name + ' 커넥터를 지정했습니다(' + (s.method || 'POST') + ' ' + hostOf(req.url) + ').',
          mode === 'dry' ? '자격증명이 없어 실제 전송 없이 요청만 조립했습니다.' : '자격증명이 있어 실제로 호출했습니다.',
          gr.reason,
          attempts > 1 ? '실패에 대비해 최대 ' + attempts + '회 재시도' + (fbLabel ? ' 후 ' + fbLabel + ' 로 대체' : '') + '하도록 설정돼 있습니다.' : '재시도 설정 없음.'
        ],
        alternatives: ['커넥터 권한 변경', '드라이런으로 확인', '대체 경로 지정']
      });
      if (res.kind === 'limit') return { halt: 'failed' };
      return;
    }

    if (s.type === 'document') {
      if (!ctx.report) ctx.report = Relay.engine.build(state.workflow.kind, ctx);
      state.doc.report = ctx.report;
      state.doc.edited = false;
      var fmts = s.formats || ['docx'];
      state.doc.format = preferFormat(fmts, ctx.report);
      buildSizes(ctx.report, fmts);
      state.run.stepStates[s.id] = 'done';
      stepOutput(s.id, fmts.map(function (f) {
        return '· ' + f.toUpperCase() + (state.doc.sizes[f] ? ' — ' + C.bytesToSize(state.doc.sizes[f]) : '');
      }).join('\n'));
      renderDocToolbar();
      renderDocPreview();
      switchRightTab('doc');
      log('doc', '문서 생성 — ' + fmts.join(' · ') + ' (' + (state.doc.sizes[fmts[0]] ? C.bytesToSize(state.doc.sizes[fmts[0]]) : '생성 완료') + ')');
      ctx.steps[s.id] = { output: fmts.join(','), formats: fmts };
      reason(s.id, {
        chose: fmts.map(function (f) { return f.toUpperCase(); }).join(' · ') + ' 생성',
        why: ['워크플로우가 요구한 산출물 형식입니다.', '표·수치는 앞 단계에서 계산한 값을 그대로 사용합니다.', '미리보기에서 고친 내용은 다운로드 파일에 그대로 반영됩니다.'],
        alternatives: ['다른 형식으로 추가 내보내기']
      });
      return;
    }
  }

  function fs_sheetNote(files) {
    var multi = files.filter(function (f) { return f.tables && f.tables.length > 1; });
    if (!multi.length) return '시트가 하나뿐이라 그 표를 그대로 사용합니다.';
    return multi.map(function (f) { return f.name + ' 은 시트 ' + f.tables.length + '개'; }).join(', ') + ' — 숫자 열이 가장 많은 시트를 기준으로 분석합니다.';
  }

  function hostOf(url) {
    try { return new URL(url).host; } catch (e) { return C.truncate(url, 40); }
  }

  /* 화면에 먼저 보여줄 형식: 문서(Word) → Excel → PPT → 메일 → 회의록 */
  function preferFormat(fmts, report) {
    var order = ['docx', 'xlsx', 'pptx', 'email', 'minutes'];
    for (var i = 0; i < order.length; i++) {
      if (fmts.indexOf(order[i]) >= 0 && !(order[i] === 'minutes' && !(report && report.minutes))) return order[i];
    }
    return fmts[0] || 'docx';
  }

  function buildSizes(report, fmts) {
    var sizes = {};
    (fmts || []).forEach(function (f) {
      try {
        if (f === 'xlsx') sizes.xlsx = Relay.xlsx.build({ title: report.title, sheets: report.sheets }).length;
        else if (f === 'docx') sizes.docx = Relay.docx.build(report).length;
        else if (f === 'pptx') sizes.pptx = Relay.pptx.build(report).length;
        else if (f === 'minutes') sizes.minutes = minutesMarkdown(report).length;
        else if (f === 'email') sizes.email = (report.email ? report.email.body.length : 0);
      } catch (e) {
        sizes[f] = 0;
        log('err', f.toUpperCase() + ' 생성 실패', e && e.message);
      }
    });
    state.doc.sizes = sizes;
  }

  function triggerPayload() {
    var t = state.workflow.trigger || {};
    if (t.type !== 'webhook') return {};
    var parsed = Relay.flow.parsePayload(JSON.stringify((t.webhook && t.webhook.sample) || {}));
    return parsed.ok ? parsed.value : {};
  }

  function tierOfWorkflow(wf) {
    var ai = (wf.steps || []).filter(function (s) { return s.type === 'ai'; })[0];
    return (ai && ai.tier) || 'balanced';
  }

  async function runWorkflow() {
    if (state.run.status === 'running' || state.run.status === 'waiting') {
      state.run.abort = true;
      log('warn', '중단 요청 — 현재 단계가 끝나면 멈춥니다.');
      return;
    }
    var wf = state.workflow;
    if (!wf || !wf.steps.length) { toast('워크플로우가 비어 있습니다.', 'bad'); return; }

    resetRun(true);
    state.run.status = 'running';
    state.run.startedAt = new Date();
    state.run.tasks = 0;
    renderRunBar();
    renderNodes();
    var lim = Relay.flow.limitsOf(wf);
    log('info', '실행 시작 — ' + wf.title + ' · ' + wf.steps.length + '단계 · 권한 ' +
      (wf.permission === 'ask' ? '먼저 묻기' : '확인 없이 실행') + ' · 트리거 ' + (wf.trigger.type || 'manual') +
      ' · 상한 ' + lim.maxTasks + '회/' + lim.maxRuntimeSec + '초');

    var ctx = Relay.engine.prepareContext(wf, state.attachments);
    ctx.brain = Relay.flow.getBrain();
    ctx.payload = triggerPayload();
    ctx.steps = {};
    ctx.tier = tierOfWorkflow(wf);
    var kbQuery = [wf.trigger.input, wf.title, state.attachments.map(function (f) { return f.name; }).join(' ')].join(' ');
    ctx.kbHits = Relay.flow.kbSearch(kbQuery, 3);
    state.run.ctx = ctx;
    if (ctx.kbHits.length) log('kb', '지식베이스 검색 — ' + ctx.kbHits.length + '조각 인용 (' + ctx.kbHits.map(function (h) { return h.doc; }).join(', ') + ')');

    try {
      var idx = 0;
      var hops = 0;
      while (idx < wf.steps.length) {
        hops += 1;
        if (hops > lim.maxSteps) { state.run.status = 'failed'; log('err', '단계 이동 상한(' + lim.maxSteps + ')을 넘어 중단했습니다.'); break; }
        if (state.run.abort) { state.run.status = 'idle'; log('warn', '사용자가 중단했습니다.'); break; }
        var elapsed = (Date.now() - state.run.startedAt.getTime()) / 1000;
        if (elapsed > lim.maxRuntimeSec) { state.run.status = 'failed'; log('err', '실행 시간 상한(' + lim.maxRuntimeSec + '초)을 넘어 중단했습니다.'); break; }
        if (state.run.tasks > lim.maxTasks) { state.run.status = 'failed'; log('err', '실행 상한(' + lim.maxTasks + '회)을 넘어 중단했습니다.'); break; }

        var s = wf.steps[idx];

        /* ── 조건 분기(Router) ── */
        if (s.when) {
          var ev = Relay.flow.evalWhen(s.when, ctxVars(ctx));
          var recW = state.run.records[s.id] || (state.run.records[s.id] = {});
          recW.no = (idx + 1) + '/' + wf.steps.length;
          recW.reasoning = Relay.flow.makeReasoning({
            chose: ev.ok ? '조건 충족 → 실행' : '조건 불충족 → ' + (s.onFalse === 'stop' ? '중단' : (s.onFalse !== 'skip' ? s.onFalse + ' 로 이동' : '건너뜀')),
            why: [
              '조건식: ' + s.when.field + ' ' + (s.when.op || '==') + ' ' + s.when.value,
              '실제 값: ' + (ev.left === undefined ? '(없음)' : JSON.stringify(ev.left)),
              ev.missing ? '값을 찾지 못해 거짓으로 판정했습니다.' : '판정 결과: ' + (ev.ok ? '참' : '거짓')
            ],
            alternatives: ['조건식 변경은 relay.yaml 에서']
          });
          log(ev.ok ? 'ok' : 'warn', '조건 분기 — ' + s.title + ' · ' + s.when.field + ' ' + (s.when.op || '==') + ' ' + s.when.value + ' → ' + (ev.ok ? '실행' : '불충족'));
          renderReasoning();
          if (!ev.ok) {
            state.run.stepStates[s.id] = 'skip';
            stepOutput(s.id, '조건 불충족 — ' + ev.label, true);
            if (s.onFalse === 'stop') { log('warn', '조건 불충족 → 실행 중단'); state.run.status = 'idle'; break; }
            if (s.onFalse && ['skip', 'stop'].indexOf(s.onFalse) < 0) {
              var target = -1;
              wf.steps.forEach(function (x, xi) { if (x.id === s.onFalse) target = xi; });
              if (target > idx) { log('warn', '조건 불충족 → ' + target + '번 단계로 이동'); idx = target; continue; }
              log('warn', '조건 불충족 → 이동 대상이 뒤에 없어 건너뜁니다.');
            }
            idx += 1;
            continue;
          }
        }

        var out = await execStep(s, ctx, idx, wf.steps.length);
        if (out && out.halt) {
          if (out.halt === 'draft') {
            state.run.status = 'idle';
            log('warn', '초안 단계에서 멈췄습니다 — 산출물은 생성되지 않았습니다.');
          } else {
            state.run.status = out.halt === 'denied' ? 'denied' : 'failed';
          }
          renderRunBar();
          return;
        }
        idx += 1;
      }
      if (!state.run.abort && state.run.status === 'running') {
        state.run.status = 'done';
        state.run.current = null;
        state.run.currentTitle = '';
        log('ok', '실행 완료 — ' + C.fmtDateTime(new Date()) + ' · 태스크 ' + state.run.tasks + '회 · 산출물 ' +
          Object.keys(state.doc.sizes).filter(function (k) { return k !== 'minutes'; }).map(function (k) { return k.toUpperCase(); }).join('/'));
        toast('산출물이 준비되었습니다.', 'ok');
      }
    } catch (e) {
      state.run.status = 'failed';
      log('err', '실행 예외 — ' + (e && e.message ? e.message : '알 수 없는 오류'));
      toast('실행 중 오류가 발생했습니다.', 'bad');
      if (global.console && console.error) console.error(e);
    } finally {
      state.run.abort = false;
      renderRunBar();
      renderNodes();
      renderReasoning();
    }
  }

  /* ------------------------------------------------------------ approval */
  function askApproval(info) {
    return new Promise(function (resolve) {
      state.run.status = 'waiting';
      state.run.pending = { info: info, resolve: resolve };
      renderRunBar();
      renderNodes();
      openApprovalModal(info);
    });
  }

  function openApprovalModal(info) {
    var rows = (info.target || []).map(function (r) {
      return '<div class="row"><b>' + esc(r[0]) + '</b><span>' + esc(r[1]) + '</span></div>';
    }).join('');
    var missing = (info.missing && info.missing.length)
      ? '<div class="approve-warn">' + icon('alert') + '<span>바인딩되지 않은 변수: ' + esc(info.missing.join(', ')) + ' — 요청에 {{…}} 그대로 남습니다.</span></div>'
      : '';
    var html = '<div class="backdrop" data-act="approve-backdrop">' +
      '<div class="modal" role="dialog" aria-modal="true" aria-labelledby="apTitle">' +
      '<div class="modal-head"><div><h2 id="apTitle">승인 카드 · ' + esc(info.kind === 'gate' ? '게이트' : '외부 실행') + '</h2>' +
      '<p class="micro">답이 없으면 실행되지 않습니다. 내용을 확인하고 골라 주세요.</p></div>' +
      '<button class="icon-btn" data-act="approve-deny" aria-label="닫기">' + icon('x') + '</button></div>' +
      '<div class="modal-body">' +
      '<div class="approve-title">' + icon(info.kind === 'gate' ? 'gate' : 'plug') + esc(info.title) + '</div>' +
      '<div class="approve-target">' + rows + '</div>' +
      '<div class="approve-payload">' + esc(C.truncate(info.payload || '', 1400)) + '</div>' +
      missing +
      '<p class="approve-note">' + esc(info.note || '') + '</p>' +
      '</div>' +
      '<div class="modal-foot">' +
      '<span class="left micro">' + esc(state.workflow.permission === 'ask' ? '실행 권한: 먼저 묻기' : '실행 권한: 확인 없이 실행') + '</span>' +
      '<button class="btn btn-ghost" data-act="approve-deny">거절</button>' +
      '<button class="btn btn-ghost" data-act="approve-session">이 세션 동안 허락</button>' +
      '<button class="btn btn-primary" data-act="approve-allow">' + icon('check') + '허락</button>' +
      '</div></div></div>';
    renderModal(html, true);
    var allow = $('[data-act="approve-allow"]');
    if (allow) allow.focus();
  }

  function resolveApproval(kind) {
    var pending = state.run.pending;
    if (!pending) { closeModal(); return; }
    state.run.pending = null;
    state.run.status = 'running';
    closeModal();
    renderRunBar();
    pending.resolve(kind);
  }

  /* -------------------------------------------------------------- modals */
  function renderModal(html, sticky) {
    var root = $('#modalRoot');
    if (!root) return;
    root.innerHTML = html;
    root.dataset.sticky = sticky ? '1' : '';
    document.body.style.overflow = 'hidden';
  }

  function closeModal() {
    var root = $('#modalRoot');
    if (root) { root.innerHTML = ''; root.dataset.sticky = ''; }
    document.body.style.overflow = '';
  }

  function openEngineModal() {
    var p = state.llm.provider;
    var html = '<div class="backdrop"><div class="modal" role="dialog" aria-modal="true" aria-labelledby="enTitle">' +
      '<div class="modal-head"><div><h2 id="enTitle">실행 엔진</h2>' +
      '<p class="micro">스마트 엔진은 키 없이 계산만 합니다. Live AI 는 내 키(BYOK)로 문장을 씁니다.</p></div>' +
      '<button class="icon-btn" data-act="close-modal" aria-label="닫기">' + icon('x') + '</button></div>' +
      '<div class="modal-body">' +
      '<div class="field"><label for="llmProvider">엔진</label>' +
      '<select id="llmProvider">' +
      '<option value="smart"' + (p === 'smart' ? ' selected' : '') + '>스마트 내장 엔진 (API 키 불필요)</option>' +
      '<option value="openai"' + (p === 'openai' ? ' selected' : '') + '>OpenAI (BYOK)</option>' +
      '<option value="anthropic"' + (p === 'anthropic' ? ' selected' : '') + '>Anthropic Claude (BYOK)</option>' +
      '<option value="custom"' + (p === 'custom' ? ' selected' : '') + '>커스텀 OpenAI 호환 API</option>' +
      '</select><p class="field-help">Live AI 를 켜면 ① 분석 단계에서 실제 LLM 을 호출하고, 실패하면 스마트 결과로 자동 대체합니다.</p></div>' +
      '<div id="llmLiveFields" class="' + (p === 'smart' ? 'is-hidden' : '') + '">' +
      '<div class="field-row">' +
      '<div class="field"><label for="llmBase">Base URL</label><input id="llmBase" type="text" placeholder="' + (p === 'anthropic' ? 'https://api.anthropic.com' : 'https://api.openai.com/v1') + '" value="' + esc(state.llm.baseUrl) + '"></div>' +
      '<div class="field"><label for="llmModel">모델</label><input id="llmModel" type="text" placeholder="' + (p === 'anthropic' ? 'claude-sonnet-4-20250514' : 'gpt-4o-mini') + '" value="' + esc(state.llm.model) + '"></div>' +
      '</div>' +
      '<div class="field"><label for="llmKey">API 키</label>' +
      '<input id="llmKey" type="password" autocomplete="off" placeholder="' + (state.llm.hasKey ? '저장됨 (' + esc(maskKey(state.vault.llm)) + ')' : 'sk-… / sk-ant-…') + '">' +
      '<p class="field-help">키는 이 브라우저의 저장소에만 들어가고, 화면·매니페스트·코드에는 남기지 않습니다.</p></div>' +
      '<div class="conn-acts" style="margin-top:4px">' +
      '<button class="btn btn-ghost btn-sm" data-act="llm-test">' + icon('plug') + '연결 테스트</button>' +
      '<button class="btn btn-danger btn-sm" data-act="llm-clear">저장된 키 삭제</button></div>' +
      '<div id="llmTestOut"></div>' +
      '</div>' +
      '<p class="kv-note" style="margin-top:12px">스마트 엔진은 첨부 파일의 숫자를 직접 계산합니다. 계산하지 않은 값은 만들지 않습니다.</p>' +
      '</div>' +
      '<div class="modal-foot"><button class="btn btn-ghost" data-act="close-modal">닫기</button>' +
      '<button class="btn btn-primary" data-act="llm-save">저장</button></div>' +
      '</div></div>';
    renderModal(html);
    var sel = $('#llmProvider');
    if (sel) {
      sel.addEventListener('change', function () {
        var box = $('#llmLiveFields');
        if (box) box.classList.toggle('is-hidden', sel.value === 'smart');
      });
    }
  }

  function maskKey(k) {
    if (!k) return '';
    return k.length <= 8 ? '••••' : k.slice(0, 3) + '••••' + k.slice(-4);
  }

  function saveLlmFromModal() {
    var provider = ($('#llmProvider') || {}).value || 'smart';
    var base = ($('#llmBase') || {}).value || '';
    var model = ($('#llmModel') || {}).value || '';
    var keyEl = $('#llmKey');
    var key = keyEl && keyEl.value ? keyEl.value.trim() : '';
    state.llm = { provider: provider, baseUrl: base.trim(), model: model.trim(), hasKey: !!(key || state.vault.llm) };
    if (provider === 'smart') state.llm.hasKey = !!state.vault.llm;
    if (key) state.vault.llm = key;
    saveLlm();
    renderEngineChip();
    closeModal();
    toast(provider === 'smart' ? '스마트 엔진으로 실행합니다.' : 'Live AI 설정을 저장했습니다.', 'ok');
    log('info', '엔진 설정 — ' + (provider === 'smart' ? '스마트 엔진' : provider + (model ? ' / ' + model : '')));
  }

  async function testLlm() {
    var out = $('#llmTestOut');
    var provider = ($('#llmProvider') || {}).value || 'smart';
    var base = ($('#llmBase') || {}).value || '';
    var model = ($('#llmModel') || {}).value || '';
    var keyEl = $('#llmKey');
    var key = keyEl && keyEl.value ? keyEl.value.trim() : state.vault.llm;
    if (provider === 'smart') {
      if (out) out.innerHTML = '<div class="test-out ok">스마트 엔진은 네트워크 없이 동작합니다. 테스트가 필요 없습니다.</div>';
      return;
    }
    if (!key) {
      if (out) out.innerHTML = '<div class="test-out bad">API 키가 없습니다.</div>';
      return;
    }
    if (out) out.innerHTML = '<div class="test-out warn">호출 중…</div>';
    var res = await Relay.engine.callLLM({ provider: provider, baseUrl: base, model: model, key: key }, {
      system: '너는 연결 테스트 응답기다.', prompt: '정확히 "pong" 이라고만 답해라.', maxTokens: 16
    });
    if (!out) return;
    if (res.ok) {
      out.innerHTML = '<div class="test-out ok">연결됨 — HTTP ' + res.status + ' · ' + res.ms + 'ms · 모델 ' + esc(res.model || model) +
        '\n응답: ' + esc(C.truncate((res.text || '').trim(), 80)) + '</div>';
    } else {
      out.innerHTML = '<div class="test-out bad">실패 — ' + (res.status ? 'HTTP ' + res.status + ' · ' : '') + esc(res.message || '') +
        (res.hint ? '\n힌트: ' + esc(res.hint) : '') + '</div>';
    }
  }

  function openConnectorModal(catalogId, instanceId) {
    var inst = instanceId ? state.connectors.filter(function (c) { return c.id === instanceId; })[0] : null;
    if (!inst) {
      var cat = Relay.connectors.catalogById(catalogId) || Relay.connectors.catalogById('custom');
      inst = Relay.connectors.instanceFrom(cat.id);
      inst.name = cat.name;
      inst.id = 'c-' + cat.id + '-' + Date.now().toString(36);
      inst._new = true;
    }
    inst = JSON.parse(JSON.stringify(inst));
    var cat = Relay.connectors.catalogById(inst.catalogId) || {};
    var html = '<div class="backdrop"><div class="modal" role="dialog" aria-modal="true" aria-labelledby="cnTitle">' +
      '<div class="modal-head"><div><h2 id="cnTitle">' + (inst._new ? '커넥터 연결' : '커넥터 편집') + ' · ' + esc(cat.name || inst.name) + '</h2>' +
      '<p class="micro">어떤 웹사이트·REST API든 등록할 수 있습니다. {{prev.output}} 같은 변수는 실행 시점에 채워집니다.</p></div>' +
      '<button class="icon-btn" data-act="close-modal" aria-label="닫기">' + icon('x') + '</button></div>' +
      '<div class="modal-body">' +
      '<div class="field-row">' +
      '<div class="field"><label for="cnName">이름</label><input id="cnName" type="text" value="' + esc(inst.name) + '"></div>' +
      '<div class="field"><label for="cnMode">실행 모드</label><select id="cnMode">' +
      '<option value="live"' + (inst.mode !== 'dry' ? ' selected' : '') + '>Live — 실제 전송</option>' +
      '<option value="dry"' + (inst.mode === 'dry' ? ' selected' : '') + '>드라이런 — 요청만 조립</option>' +
      '</select></div></div>' +
      '<div class="field"><label for="cnAccess">가드레일</label><select id="cnAccess">' +
      '<option value="write"' + ((inst.access || 'write') !== 'read' ? ' selected' : '') + '>읽기 + 쓰기 — 조회와 발송 모두 허용</option>' +
      '<option value="read"' + (inst.access === 'read' ? ' selected' : '') + '>읽기 전용 — 쓰기/발송 시도 시 자동 차단</option>' +
      '</select><p class="field-help">읽기 전용으로 두면 이 커넥터로 POST/PUT/PATCH/DELETE 를 보내는 단계가 실행 전에 차단됩니다.</p></div>' +
      '<div class="field-row">' +
      '<div class="field"><label for="cnMethod">Method</label><select id="cnMethod">' +
      ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].map(function (m) {
        return '<option value="' + m + '"' + ((inst.method || 'POST') === m ? ' selected' : '') + '>' + m + '</option>';
      }).join('') + '</select></div>' +
      '<div class="field"><label for="cnAuth">인증</label><select id="cnAuth">' +
      [['none', '없음'], ['bearer', 'Bearer 토큰'], ['apikey', 'API Key 헤더'], ['basic', 'Basic']].map(function (a) {
        return '<option value="' + a[0] + '"' + ((inst.auth && inst.auth.type) === a[0] ? ' selected' : '') + '>' + a[1] + '</option>';
      }).join('') + '</select></div></div>' +
      '<div class="field"><label for="cnUrl">Endpoint URL</label>' +
      '<input id="cnUrl" type="text" spellcheck="false" value="' + esc(inst.url) + '" placeholder="https://api.example.com/v1/items">' +
      '<p class="field-help">예: https://slack.com/api/chat.postMessage · 변수 사용 가능: {{channel}} {{text}} {{prev.output}}</p></div>' +
      '<div class="field"><label for="cnHeaders">Headers (JSON)</label>' +
      '<textarea id="cnHeaders" spellcheck="false">' + esc(JSON.stringify(inst.headers || {}, null, 2)) + '</textarea></div>' +
      '<div class="field"><label for="cnBody">Body 템플릿</label>' +
      '<textarea id="cnBody" spellcheck="false" placeholder="{&quot;text&quot;: &quot;{{prev.output}}&quot;}">' + esc(inst.body || '') + '</textarea>' +
      '<p class="field-help">GET/DELETE 는 본문을 보내지 않습니다.</p></div>' +
      '<div class="field"><label for="cnToken">' + (cat.tokenLabel || '자격증명 (토큰/키)') + '</label>' +
      '<input id="cnToken" type="password" autocomplete="off" placeholder="' + (inst.auth && inst.auth.token ? esc(maskKey(inst.auth.token)) : '저장하면 브라우저에만 보관됩니다') + '">' +
      '<p class="field-help">자격증명은 localStorage vault 에만 저장되고 화면·매니페스트·코드에는 남지 않습니다.</p></div>' +
      '<div class="field"><label for="cnProxy">프록시 URL (선택)</label>' +
      '<input id="cnProxy" type="text" spellcheck="false" value="' + esc(inst.proxyTemplate || '') + '" placeholder="https://my-proxy.workers.dev/?url={url}">' +
      '<p class="field-help">CORS 로 막히는 API 는 프록시를 거쳐 호출합니다. {url} 자리에 인코딩된 원본 URL 이 들어갑니다.</p></div>' +
      '<div class="conn-acts"><button class="btn btn-ghost btn-sm" data-act="conn-test">' + icon('plug') + '연결 테스트</button>' +
      (inst.auth && inst.auth.type === 'apikey' ? '<span class="micro">헤더 이름: ' + esc(inst.auth.keyName || 'X-API-Key') + '</span>' : '') + '</div>' +
      '<div id="connTestOut"></div>' +
      '</div>' +
      '<div class="modal-foot"><button class="btn btn-ghost" data-act="close-modal">취소</button>' +
      '<button class="btn btn-primary" data-act="conn-save" data-v="' + esc(inst.id) + '">저장</button></div>' +
      '</div></div>';
    renderModal(html);
    $('#modalRoot')._draft = inst;
  }

  function readConnectorModal() {
    var draft = $('#modalRoot')._draft || {};
    var headers = {};
    try {
      headers = JSON.parse(($('#cnHeaders') || {}).value || '{}');
    } catch (e) {
      toast('Headers JSON 을 해석할 수 없습니다.', 'bad');
      return null;
    }
    var keyVal = (($('#cnToken') || {}).value || '').trim();
    var prevAuth = draft.auth || {};
    return Object.assign({}, draft, {
      name: ($('#cnName') || {}).value || draft.name,
      mode: ($('#cnMode') || {}).value || 'live',
      access: ($('#cnAccess') || {}).value || 'write',
      method: ($('#cnMethod') || {}).value || 'POST',
      url: (($('#cnUrl') || {}).value || '').trim(),
      headers: headers,
      body: ($('#cnBody') || {}).value || '',
      proxyTemplate: (($('#cnProxy') || {}).value || '').trim(),
      auth: {
        type: ($('#cnAuth') || {}).value || 'none',
        keyName: prevAuth.keyName || 'X-API-Key',
        keyPrefix: prevAuth.keyPrefix || '',
        token: keyVal || prevAuth.token || '',
        username: prevAuth.username || '',
        password: prevAuth.password || ''
      }
    });
  }

  async function testConnectorDraft() {
    var inst = readConnectorModal();
    if (!inst) return;
    var out = $('#connTestOut');
    if (out) out.innerHTML = '<div class="test-out warn">요청 중…</div>';
    var vars = {
      prev: { output: '연결 테스트' }, input: '연결 테스트', prompt: '연결 테스트',
      today: C.fmtDate(new Date()), text: 'RELAY AX STUDIO 연결 테스트', body: '연결 테스트',
      channel: '#general', to: 'test@example.com', subject: '연결 테스트', title: '연결 테스트',
      owner: 'miracle2617', repo: 'relay-ax-studio', case: 'TEST-001',
      gateway: 'https://example.com', webhookUrl: 'https://example.com/webhook'
    };
    var res = await Relay.connectors.execute(inst, vars, { mode: hasCredentials(inst) ? 'live' : 'dry' });
    if (!out) return;
    var cls = res.kind === 'live' ? 'ok' : res.kind === 'dry' ? 'warn' : 'bad';
    out.innerHTML = '<div class="test-out ' + cls + '">' +
      '[' + res.kind + '] ' + esc(res.message) +
      (res.status ? '\nHTTP ' + res.status + ' · ' + res.ms + 'ms' : '') +
      '\n' + esc(res.request.method + ' ' + res.request.url) +
      (res.response ? '\n응답: ' + esc(C.truncate(res.response.text, 400)) : '') +
      '</div>';
    log(res.ok ? 'ok' : 'warn', '커넥터 테스트 — ' + inst.name + ' [' + res.kind + ']', res.message);
  }

  function saveConnectorFromModal(id) {
    var inst = readConnectorModal();
    if (!inst) return;
    inst._new = undefined;
    var idx = -1;
    state.connectors.forEach(function (c, i) { if (c.id === id) idx = i; });
    if (idx >= 0) state.connectors[idx] = inst;
    else state.connectors.push(inst);
    saveConnectors();
    renderConnectors();
    closeModal();
    toast('커넥터를 저장했습니다.', 'ok');
    log('ok', '커넥터 저장 — ' + inst.name + ' · ' + inst.method + ' ' + C.truncate(inst.url, 60));
  }

  /* --------------------------------------------------------- inspector */
  function openInspector(stepId) {
    var step = (state.workflow.steps || []).filter(function (x) { return x.id === stepId; })[0];
    if (!step) return;
    var rec = state.run.records[stepId] || null;
    var out = state.run.outputs[stepId] || null;
    var idx = state.workflow.steps.indexOf(step) + 1;
    var r = (rec && rec.reasoning) || null;
    var inputJson = rec && rec.input ? JSON.stringify(rec.input, null, 2) : '{\n  "안내:": "아직 실행하지 않아 입력 데이터가 없습니다."\n}';
    var ctxStep = (state.run.ctx && state.run.ctx.steps && state.run.ctx.steps[stepId]) || null;
    var outputJson = ctxStep ? JSON.stringify(ctxStep, null, 2) : '{\n  "안내:": "실행 후 이 단계의 출력이 여기에 표시됩니다."\n}';

    var html = '<div class="backdrop"><div class="modal is-wide" role="dialog" aria-modal="true" aria-labelledby="insTitle">' +
      '<div class="modal-head"><div><h2 id="insTitle">' + esc(idx + '. ' + step.title) + '</h2>' +
      '<p class="micro">' + esc((P.TYPES[step.type] || {}).label || step.type) + ' · 변수 바인딩 <code class="mono">{{step' + idx + '.output}}</code> · <code class="mono">{{step' + idx + '.status}}</code></p></div>' +
      '<button class="icon-btn" data-act="close-modal" aria-label="닫기">' + icon('x') + '</button></div>' +
      '<div class="modal-body">' +
      '<div class="ins-tabs" role="tablist">' +
      '<button class="doc-tab is-on" data-act="ins-tab" data-v="in">입력 데이터</button>' +
      '<button class="doc-tab" data-act="ins-tab" data-v="out">출력 데이터</button>' +
      '<button class="doc-tab" data-act="ins-tab" data-v="why">판단 근거</button>' +
      '</div>' +
      '<div class="ins-panel" data-panel="in"><pre class="ins-pre">' + esc(C.truncate(inputJson, 6000)) + '</pre></div>' +
      '<div class="ins-panel is-hidden" data-panel="out"><pre class="ins-pre">' + esc(C.truncate(outputJson, 6000)) + '</pre>' +
      (out ? '<div class="ins-out">' + esc(out.text) + '</div>' : '') +
      ((rec && rec.attempts && rec.attempts.length) ? '<p class="micro">시도: ' + esc(rec.attempts.join(' · ')) + '</p>' : '') + '</div>' +
      '<div class="ins-panel is-hidden" data-panel="why">' +
      (r ? '<div class="reason-chose">' + icon('check-circle') + esc(r.chose || '') + '</div><ul class="reason-why">' +
        (r.why || []).map(function (w) { return '<li>' + esc(w) + '</li>'; }).join('') + '</ul>' +
        ((r.alternatives && r.alternatives.length) ? '<div class="reason-alt"><span class="micro">대안</span> ' +
          r.alternatives.map(function (a) { return '<span class="tag">' + esc(a) + '</span>'; }).join(' ') + '</div>' : '')
        : '<p class="micro">아직 실행 전입니다. 실행하면 왜 이 경로를 골랐는지 기록됩니다.</p>') +
      '</div>' +
      '</div>' +
      '<div class="modal-foot"><span class="left micro">' + esc(step.when ? '조건: ' + step.when.field + ' ' + step.when.op + ' ' + step.when.value : '') + '</span>' +
      '<button class="btn btn-ghost" data-act="close-modal">닫기</button></div>' +
      '</div></div>';
    renderModal(html);
  }

  /* ------------------------------------------------------- knowledge base */
  function openKbModal() {
    var stats = Relay.flow.kbStats();
    var docs = Relay.flow.loadKb();
    var html = '<div class="backdrop"><div class="modal" role="dialog" aria-modal="true" aria-labelledby="kbTitle">' +
      '<div class="modal-head"><div><h2 id="kbTitle">지식베이스</h2>' +
      '<p class="micro">사내 규정·단가표·양식을 올려 두면 실행할 때 관련 내용을 찾아 문서에 인용합니다.</p></div>' +
      '<button class="icon-btn" data-act="close-modal" aria-label="닫기">' + icon('x') + '</button></div>' +
      '<div class="modal-body">' +
      '<div class="kb-stats">문서 <b>' + stats.docs + '</b> · 조각 <b>' + stats.chunks + '</b> · <b>' + C.fmtNum(stats.chars) + '</b>자</div>' +
      '<label class="drop drop-sm"><input type="file" id="kbFile" accept=".txt,.md,.csv,.xlsx" hidden multiple>' +
      icon('plus') + '<span><strong>문서 추가</strong> (.txt · .md · .csv · .xlsx)</span></label>' +
      '<ul class="kb-list">' + (docs.length ? docs.map(function (d) {
        return '<li class="kb-item"><span class="file-ext">' + esc(d.ext) + '</span>' +
          '<span class="kb-name">' + esc(d.name) + '<em>' + d.chunks.length + '조각 · ' + C.fmtNum(d.chars) + '자</em></span>' +
          '<button class="file-x" data-act="kb-remove" data-v="' + esc(d.id) + '" aria-label="삭제">×</button></li>';
      }).join('') : '<li class="micro" style="padding:8px 2px">아직 등록된 문서가 없습니다. 예: 「단가표.md」, 「보고서_양식.txt」</li>') + '</ul>' +
      '<div class="field"><label for="kbQuery">검색 테스트</label>' +
      '<div class="row-flex"><input id="kbQuery" type="text" placeholder="예: 납기 조건, 단가, 회신 기한">' +
      '<button class="btn btn-ghost btn-sm" data-act="kb-search">검색</button></div>' +
      '<p class="field-help">실행 시에는 지시문·파일명·제목으로 자동 검색해 상위 3조각을 인용합니다.</p></div>' +
      '<div id="kbHits"></div>' +
      '</div>' +
      '<div class="modal-foot"><span class="left micro">문서는 이 브라우저에만 저장됩니다(최대 60만 자).</span>' +
      '<button class="btn btn-primary" data-act="close-modal">닫기</button></div>' +
      '</div></div>';
    renderModal(html);
    var input = $('#kbFile');
    if (input) {
      input.addEventListener('change', function () {
        Array.prototype.forEach.call(input.files || [], function (f) {
          var ext = (f.name.split('.').pop() || '').toLowerCase();
          if (['txt', 'md', 'csv'].indexOf(ext) >= 0) {
            var r = new FileReader();
            r.onload = function () {
              var res = Relay.flow.addKbDoc({ name: f.name, ext: ext, size: f.size, text: String(r.result || '') });
              if (!res.ok) { toast(res.message, 'bad'); return; }
              toast('지식베이스에 추가 — ' + f.name, 'ok');
              renderContext();
              openKbModal();
            };
            r.readAsText(f, 'utf-8');
          } else if (ext === 'xlsx') {
            var xr = new FileReader();
            xr.onload = function () {
              Relay.xlsxRead.readXlsx(xr.result).then(function (tables) {
                var text = tables.map(function (t) { return '# ' + t.name + '\n' + Relay.xlsxRead.tableToTsv(t); }).join('\n\n');
                var res = Relay.flow.addKbDoc({ name: f.name, ext: ext, size: f.size, text: text });
                if (!res.ok) { toast(res.message, 'bad'); return; }
                toast('지식베이스에 추가 — ' + f.name + ' (' + tables.length + '시트)', 'ok');
                renderContext();
                openKbModal();
              }).catch(function (e) { toast('엑셀을 읽지 못했습니다: ' + e.message, 'bad'); });
            };
            xr.readAsArrayBuffer(f);
          } else {
            toast('지원하지 않는 형식입니다: .' + ext, 'bad');
          }
        });
        input.value = '';
      });
    }
  }

  function runKbSearch() {
    var q = ($('#kbQuery') || {}).value || '';
    var box = $('#kbHits');
    if (!box) return;
    if (!q.trim()) { box.innerHTML = '<p class="micro">검색어를 입력하세요.</p>'; return; }
    var hits = Relay.flow.kbSearch(q, 5);
    box.innerHTML = hits.length
      ? '<div class="kb-hits">' + hits.map(function (h) {
        return '<div class="kb-hit"><div class="kb-hit-head">' + esc(h.doc) + (h.heading ? ' · ' + esc(h.heading) : '') +
          '<span class="badge">' + h.score + '</span></div><p>' + esc(C.truncate(h.text, 180)) + '</p></div>';
      }).join('') + '</div>'
      : '<p class="micro">일치하는 조각이 없습니다. 다른 단어로 시도해 보세요.</p>';
  }

  /* ------------------------------------------------------------- brain */
  function openBrainModal() {
    var b = Relay.flow.getBrain();
    var lim = Relay.flow.limitsOf(state.workflow);
    var tones = ['정중', '간결', '격식', '친근'];
    var html = '<div class="backdrop"><div class="modal" role="dialog" aria-modal="true" aria-labelledby="brTitle">' +
      '<div class="modal-head"><div><h2 id="brTitle">Brain · 실행 설정</h2>' +
      '<p class="micro">회사·부서·서명·문체는 모든 문서와 메일 초안에 자동으로 들어갑니다.</p></div>' +
      '<button class="icon-btn" data-act="close-modal" aria-label="닫기">' + icon('x') + '</button></div>' +
      '<div class="modal-body">' +
      '<div class="field-row">' +
      '<div class="field"><label for="brCompany">회사·조직명</label><input id="brCompany" type="text" value="' + esc(b.company) + '" placeholder="예: 한울상사"></div>' +
      '<div class="field"><label for="brDept">부서</label><input id="brDept" type="text" value="' + esc(b.department) + '" placeholder="예: 영업2팀"></div>' +
      '</div>' +
      '<div class="field-row">' +
      '<div class="field"><label for="brAuthor">작성자</label><input id="brAuthor" type="text" value="' + esc(b.author) + '"></div>' +
      '<div class="field"><label for="brTone">문체</label><select id="brTone">' + tones.map(function (t) {
        return '<option value="' + t + '"' + (b.tone === t ? ' selected' : '') + '>' + t + ' — ' + Relay.flow.toneHint(t) + '</option>';
      }).join('') + '</select></div>' +
      '</div>' +
      '<div class="field"><label for="brSignature">서명</label><input id="brSignature" type="text" value="' + esc(b.signature) + '"></div>' +
      '<div class="field"><label for="brChannel">기본 공유 채널</label><input id="brChannel" type="text" value="' + esc(b.channel) + '" placeholder="#업무-공유"></div>' +
      '<div class="field"><label for="brNotes">기본 맥락 메모 (선택)</label><textarea id="brNotes" rows="3" placeholder="예: 거래처 회신은 2영업일 이내, 금액은 항상 원 단위로 표기">' + esc(b.notes) + '</textarea></div>' +
      '<div class="field-row">' +
      '<div class="field"><label for="brMaxTasks">실행 상한 (태스크)</label><input id="brMaxTasks" type="number" min="1" max="200" value="' + lim.maxTasks + '"></div>' +
      '<div class="field"><label for="brMaxRuntime">실행 시간 상한 (초)</label><input id="brMaxRuntime" type="number" min="10" max="1800" value="' + lim.maxRuntimeSec + '"></div>' +
      '</div>' +
      '<p class="kv-note">실행 상한은 무한 반복·과금 사고를 막습니다. 초과하면 실행이 즉시 멈추고 로그에 남습니다.</p>' +
      '<div class="field" style="margin-top:12px"><label>미리보기</label><div class="brain-preview" id="brPreview">' + esc(brainPreview(b)) + '</div></div>' +
      '</div>' +
      '<div class="modal-foot"><button class="btn btn-ghost" data-act="close-modal">취소</button>' +
      '<button class="btn btn-primary" data-act="brain-save">저장</button></div>' +
      '</div></div>';
    renderModal(html);
    ['brCompany', 'brDept', 'brAuthor', 'brSignature', 'brTone'].forEach(function (id) {
      var el = $('#' + id);
      if (el) el.addEventListener('input', function () {
        var pv = $('#brPreview');
        if (pv) pv.textContent = brainPreview(readBrainModal());
      });
    });
  }

  function readBrainModal() {
    function val(id) { var el = $('#' + id); return el ? el.value : ''; }
    return {
      company: val('brCompany').trim(),
      department: val('brDept').trim(),
      author: val('brAuthor').trim() || '박영준',
      signature: val('brSignature').trim(),
      tone: val('brTone') || '정중',
      channel: val('brChannel').trim(),
      notes: val('brNotes').trim()
    };
  }

  function brainPreview(b) {
    var sig = b.signature || (b.author + ' 드림');
    return '안녕하세요. ' + (b.company ? b.company + ' ' : '') + (b.department ? b.department + ' ' : '') + b.author + '입니다.\n' +
      '「주간 매출 보고」 결과를 공유드립니다.\n…\n감사합니다.\n' + sig;
  }

  function saveBrainModal() {
    var b = readBrainModal();
    Relay.flow.setBrain(b);
    var mt = Number((($('#brMaxTasks') || {}).value) || 30);
    var mr = Number((($('#brMaxRuntime') || {}).value) || 180);
    state.workflow.limits = { maxTasks: Math.max(1, mt), maxRuntimeSec: Math.max(10, mr) };
    saveWorkflow();
    renderContext();
    renderNodes();
    renderYaml(true);
    closeModal();
    toast('Brain · 실행 설정을 저장했습니다.', 'ok');
    log('info', 'Brain 저장 — ' + [b.company, b.department, b.author, b.tone].filter(Boolean).join(' · '));
  }

  /* -------------------------------------------------------------- email */
  function emailParts() {
    var r = state.doc.report;
    if (!r || !r.email) return null;
    return r.email;
  }

  function copyEmail() {
    var e = emailParts();
    if (!e) return;
    var text = '제목: ' + e.subject + '\n\n' + e.body;
    if (global.navigator && navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { toast('메일 초안을 복사했습니다.', 'ok'); })
        .catch(function () { toast('복사 권한이 없습니다. 본문을 직접 선택해 복사하세요.', 'bad'); });
    } else {
      toast('이 브라우저는 클립보드 API 를 지원하지 않습니다.', 'bad');
    }
  }

  function openGmailCompose() {
    var e = emailParts();
    if (!e) return;
    var url = 'https://mail.google.com/mail/?view=cm&fs=1' +
      (e.to ? '&to=' + encodeURIComponent(e.to) : '') +
      '&su=' + encodeURIComponent(e.subject) +
      '&body=' + encodeURIComponent(C.truncate(e.body, 1800));
    global.open(url, '_blank', 'noopener');
    log('doc', 'Gmail 작성 창 열기 — ' + e.subject);
  }

  function openMailto() {
    var e = emailParts();
    if (!e) return;
    global.location.href = 'mailto:' + encodeURIComponent(e.to || '') +
      '?subject=' + encodeURIComponent(e.subject) +
      '&body=' + encodeURIComponent(C.truncate(e.body, 1800));
  }

  function renderEmailPreview(r) {
    var e = r.email;
    if (!e) return '<div class="empty"><strong>메일 초안이 없습니다</strong><p>실행하면 문서와 함께 발송용 메일 초안이 만들어집니다.</p></div>';
    return '<div class="mail">' +
      '<div class="mail-head">' +
      '<div class="mail-row"><b>받는 사람</b><span contenteditable="true" spellcheck="false" data-path="email.to">' + esc(e.to || '(받는 사람을 입력하세요)') + '</span></div>' +
      '<div class="mail-row"><b>제목</b><span contenteditable="true" spellcheck="false" data-path="email.subject">' + esc(e.subject) + '</span></div>' +
      '<div class="mail-row"><b>문체</b><span>' + esc(e.tone) + ' · 회신 기한 ' + esc(e.due) + '</span></div>' +
      '</div>' +
      '<pre class="mail-body" contenteditable="true" spellcheck="false" data-path="email.body">' + esc(e.body) + '</pre>' +
      '<div class="mail-actions">' +
      '<button class="btn btn-ghost btn-sm" data-act="email-copy">' + icon('doc') + '복사</button>' +
      '<button class="btn btn-ghost btn-sm" data-act="email-gmail">Gmail 작성</button>' +
      '<button class="btn btn-ghost btn-sm" data-act="email-mailto">메일 앱</button>' +
      '</div>' +
      '<p class="micro mail-note">자동 발송은 커넥터(Gmail·Outlook·네이버 브릿지) 단계에서 승인 카드를 거쳐 실행됩니다.</p>' +
      '</div>';
  }

  /* ----------------------------------------------------------- downloads */
  function downloadDoc(format) {
    var r = state.doc.report;
    if (!r) { toast('먼저 워크플로우를 실행하세요.', 'bad'); return; }
    var f = format || state.doc.format;
    var base = C.slug(r.title) + '-' + C.fmtDate(new Date()).replace(/-/g, '');
    try {
      if (f === 'xlsx') {
        var bytes = Relay.xlsx.build({ title: r.title, sheets: r.sheets });
        C.download(base + '.xlsx', bytes, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      } else if (f === 'pptx') {
        C.download(base + '.pptx', Relay.pptx.build(r), 'application/vnd.openxmlformats-officedocument.presentationml.presentation');
      } else if (f === 'email') {
        var em = r.email || { subject: r.title, body: '' };
        C.download(base + '-메일초안.txt', '제목: ' + em.subject + '\n\n' + em.body, 'text/plain;charset=utf-8');
      } else if (f === 'minutes') {
        C.download(base + '-회의록.md', minutesMarkdown(r), 'text/markdown;charset=utf-8');
      } else {
        C.download(base + '.docx', Relay.docx.build(r), 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
      }
      log('doc', '다운로드 — ' + f.toUpperCase() + ' (' + base + ')');
      toast(f.toUpperCase() + ' 파일을 내려받았습니다.', 'ok');
    } catch (e) {
      toast('파일 생성 실패: ' + (e && e.message), 'bad');
      log('err', f.toUpperCase() + ' 생성 실패', e && e.message);
      if (global.console && console.error) console.error(e);
    }
  }

  function minutesMarkdown(r) {
    var m = r.minutes || {};
    var out = ['# ' + r.title, '', '> ' + r.date + ' · RELAY AX STUDIO', ''];
    if ((m.attendees || []).length) out.push('**참석자**: ' + m.attendees.join(', '), '');
    out.push('## 안건');
    (m.agenda || []).forEach(function (a, i) { out.push((i + 1) + '. ' + a); });
    out.push('', '## 결정사항');
    (m.decisions || []).forEach(function (d) { out.push('- ' + d); });
    out.push('', '## Action Items', '', '| No | 할 일 | 담당 | 기한 | 상태 |', '| --- | --- | --- | --- | --- |');
    (r.actions || []).forEach(function (a, i) {
      out.push('| ' + (i + 1) + ' | ' + a.task.replace(/\|/g, '/') + ' | ' + a.owner + ' | ' + a.due + ' | ' + a.status + ' |');
    });
    if ((r.sources || []).length) out.push('', '---', '출처: ' + r.sources.join(', '));
    return out.join('\n') + '\n';
  }

  function minutesHtml(r) {
    var m = r.minutes || {};
    var body = '<article style="font-family:Pretendard,Malgun Gothic,sans-serif;max-width:820px;margin:40px auto;padding:0 24px;color:#14181D;line-height:1.65">' +
      '<p style="font-size:11px;letter-spacing:.18em;color:#5A7F6E;font-weight:700">RELAY AX STUDIO · MEETING MINUTES</p>' +
      '<h1 style="font-size:28px;margin:8px 0 4px">' + esc(r.title) + '</h1>' +
      '<p style="color:#5B646E;font-size:13px">' + esc(r.date) + (m.attendees && m.attendees.length ? ' · 참석 ' + esc(m.attendees.join(', ')) : '') + '</p><hr style="border:0;border-top:1px solid #E2E6EA;margin:20px 0">' +
      '<h2 style="font-size:16px">안건</h2><ol>' + (m.agenda || []).map(function (a) { return '<li>' + esc(a) + '</li>'; }).join('') + '</ol>' +
      '<h2 style="font-size:16px">결정사항</h2><ul>' + (m.decisions || []).map(function (d) { return '<li>' + esc(d) + '</li>'; }).join('') + '</ul>' +
      '<h2 style="font-size:16px">Action Items</h2><table style="width:100%;border-collapse:collapse;font-size:13px">' +
      '<thead><tr style="background:#14181D;color:#fff"><th style="text-align:left;padding:6px">할 일</th><th style="text-align:left;padding:6px">담당</th><th style="text-align:left;padding:6px">기한</th><th style="text-align:left;padding:6px">상태</th></tr></thead><tbody>' +
      (r.actions || []).map(function (a) {
        return '<tr><td style="padding:6px;border-bottom:1px solid #E8EBEE">' + esc(a.task) + '</td><td style="padding:6px;border-bottom:1px solid #E8EBEE">' + esc(a.owner) + '</td><td style="padding:6px;border-bottom:1px solid #E8EBEE">' + esc(a.due) + '</td><td style="padding:6px;border-bottom:1px solid #E8EBEE">' + esc(a.status) + '</td></tr>';
      }).join('') + '</tbody></table>' +
      '<p style="margin-top:28px;font-size:11px;color:#98A1AA">출처: ' + esc((r.sources || []).join(', ')) + ' · RELAY AX STUDIO 초안</p></article>';
    return '<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><title>' + esc(r.title) + '</title></head><body style="margin:0">' + body + '</body></html>';
  }

  /* -------------------------------------------------------------- editing */
  function setPath(obj, path, value) {
    var parts = path.split('.');
    var cur = obj;
    for (var i = 0; i < parts.length - 1; i++) {
      var k = parts[i];
      if (cur[k] === undefined || cur[k] === null) cur[k] = /^\d+$/.test(parts[i + 1]) ? [] : {};
      cur = cur[k];
    }
    var last = parts[parts.length - 1];
    cur[last] = value;
  }

  var onEdit = C.debounce(function (path, value) {
    if (!state.doc.report) return;
    setPath(state.doc.report, path, value);
    state.doc.edited = true;
    renderDocToolbar();
  }, 320);

  /* ------------------------------------------------------------ expanded */
  function openExpanded() {
    if (!state.doc.report) { toast('산출물을 먼저 만들어 주세요.', 'bad'); return; }
    state.expanded = true;
    var html = '<div class="backdrop"><div class="modal is-wide" role="dialog" aria-modal="true" aria-labelledby="exTitle">' +
      '<div class="modal-head"><div><h2 id="exTitle">문서 미리보기 · 크게 보기</h2>' +
      '<p class="micro">글자를 눌러 바로 고치면 다운로드 파일에도 반영됩니다.</p></div>' +
      '<div class="conn-acts"><button class="btn btn-ghost btn-sm" data-act="download">' + icon('download') + '다운로드</button>' +
      '<button class="icon-btn" data-act="close-modal" aria-label="닫기">' + icon('x') + '</button></div></div>' +
      '<div class="modal-body" id="expandedBody" style="background:var(--panel-2)"></div>' +
      '</div></div>';
    renderModal(html);
    refreshExpanded();
  }

  function refreshExpanded() {
    var host = $('#expandedBody');
    if (host) renderDocPreview(host);
  }

  /* ---------------------------------------------------------------- tabs */
  function switchTab(tab) {
    state.tab = tab;
    $all('[data-act="tab"]').forEach(function (b) {
      b.classList.toggle('is-on', b.getAttribute('data-v') === tab);
      b.setAttribute('aria-selected', b.getAttribute('data-v') === tab ? 'true' : 'false');
    });
    $('#view-flow').classList.toggle('is-hidden', tab !== 'flow');
    $('#view-yaml').classList.toggle('is-hidden', tab !== 'yaml');
    $('#view-log').classList.toggle('is-hidden', tab !== 'log');
    $('#view-reason').classList.toggle('is-hidden', tab !== 'reason');
    if (tab === 'yaml') renderYaml(false);
    if (tab === 'log') renderLog();
    if (tab === 'reason') renderReasoning();
  }

  function switchRightTab(tab) {
    state.rtab = tab;
    $all('[data-act="rtab"]').forEach(function (b) {
      b.classList.toggle('is-on', b.getAttribute('data-v') === tab);
      b.setAttribute('aria-selected', b.getAttribute('data-v') === tab ? 'true' : 'false');
    });
    $('#view-doc').classList.toggle('is-hidden', tab !== 'doc');
    $('#view-conn').classList.toggle('is-hidden', tab !== 'conn');
  }

  function switchPane(pane) {
    state.pane = pane;
    $all('[data-pane]').forEach(function (el) {
      el.classList.toggle('is-active', el.getAttribute('data-pane') === pane);
    });
    $all('[data-act="pane"]').forEach(function (b) {
      b.classList.toggle('is-on', b.getAttribute('data-v') === pane);
    });
    if (global.innerWidth <= 1023) global.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* -------------------------------------------------------------- events */
  function bindEvents() {
    document.addEventListener('click', function (e) {
      var el = e.target.closest('[data-act]');
      if (!el) return;
      var act = el.getAttribute('data-act');
      var v = el.getAttribute('data-v');
      switch (act) {
        case 'toggle-theme':
          state.theme = state.theme === 'dark' ? 'light' : 'dark';
          applyTheme();
          break;
        case 'compose': compose(); break;
        case 'sample-prompt': {
          var t = P.TEMPLATES[Math.floor(Math.random() * P.TEMPLATES.length)];
          $('#prompt').value = t.seed;
          toast('예시 지시문을 넣었습니다: ' + t.name);
          break;
        }
        case 'use-template': useTemplate(v); break;
        case 'sample-data': loadSampleData(); break;
        case 'remove-file':
          state.attachments = state.attachments.filter(function (f) { return f.id !== v; });
          renderFiles();
          break;
        case 'perm':
          state.workflow.permission = v;
          saveWorkflow();
          renderPerm();
          renderNodes();
          renderMeta();
          log('info', '실행 권한 변경 — ' + (v === 'ask' ? '먼저 묻기' : '확인 없이 실행'));
          break;
        case 'tab': switchTab(v); break;
        case 'rtab': switchRightTab(v); break;
        case 'pane': switchPane(v); break;
        case 'run':
          if (el.dataset.mode === 'stop') { state.run.abort = true; log('warn', '중단 요청'); }
          else runWorkflow();
          break;
        case 'reset-run':
          resetRun(true);
          log('info', '실행 상태를 초기화했습니다.');
          break;
        case 'clear-log':
          state.run.logs = [];
          renderLog();
          break;
        case 'yaml-apply': applyYaml(); break;
        case 'yaml-reset':
          state.yamlDirty = false;
          renderYaml(true);
          toast('매니페스트를 현재 워크플로우로 되돌렸습니다.');
          break;
        case 'approve-allow': resolveApproval('allow'); break;
        case 'approve-session': resolveApproval('session'); break;
        case 'approve-deny': resolveApproval('deny'); break;
        case 'close-modal':
          if (state.run.pending) resolveApproval('deny');
          else { closeModal(); state.expanded = false; }
          break;
        case 'open-engine': openEngineModal(); break;
        case 'llm-save': saveLlmFromModal(); break;
        case 'llm-test': testLlm(); break;
        case 'llm-clear':
          state.vault.llm = '';
          state.llm.hasKey = false;
          state.llm.provider = 'smart';
          saveLlm();
          renderEngineChip();
          toast('저장된 키를 삭제했습니다.', 'ok');
          closeModal();
          break;
        case 'add-conn': openConnectorModal(v); break;
        case 'new-connector': openConnectorModal('custom'); break;
        case 'edit-conn': openConnectorModal(null, v); break;
        case 'del-conn': {
          state.connectors = state.connectors.filter(function (c) { return c.id !== v; });
          saveConnectors();
          renderConnectors();
          toast('커넥터를 삭제했습니다.');
          break;
        }
        case 'test-conn': {
          var inst = state.connectors.filter(function (c) { return c.id === v; })[0];
          if (!inst) break;
          openConnectorModal(null, v);
          setTimeout(testConnectorDraft, 60);
          break;
        }
        case 'conn-test': testConnectorDraft(); break;
        case 'conn-save': saveConnectorFromModal(v); break;
        case 'trig': {
          var t = state.workflow.trigger || (state.workflow.trigger = {});
          t.type = v;
          if (v === 'webhook' && !t.webhook) t.webhook = { path: '/hooks/relay-workflow', method: 'POST', sample: { order_id: 'A-1029', amount: 1250000 } };
          if (v === 'cron' && !t.cron) t.cron = '0 9 * * 1';
          saveWorkflow();
          state.yamlDirty = false;
          renderAll();
          log('info', '트리거 변경 — ' + v);
          break;
        }
        case 'wh-validate': {
          var el2 = $('#whPayload');
          var parsed = Relay.flow.parsePayload(el2 ? el2.value : '');
          var box = $('#whResult');
          if (parsed.ok) {
            state.workflow.trigger.webhook.sample = parsed.value;
            saveWorkflow();
            state.yamlDirty = false;
            if (box) box.innerHTML = '<span class="ok-text">JSON 정상 · 키 ' + Object.keys(parsed.value).length + '개</span>';
            renderYaml(true);
            toast('페이로드 JSON 정상입니다.', 'ok');
          } else {
            if (box) box.innerHTML = '<span class="bad-text">' + esc(parsed.message) + '</span>';
            toast(parsed.message, 'bad');
          }
          break;
        }
        case 'tier': {
          var tid = el.getAttribute('data-step');
          var ts = state.workflow.steps.filter(function (x) { return x.id === tid; })[0];
          if (!ts) break;
          var cur = TIER_ORDER.indexOf(ts.tier || 'balanced');
          ts.tier = TIER_ORDER[(cur + 1) % TIER_ORDER.length];
          saveWorkflow();
          renderNodes();
          renderYaml(true);
          toast('모델 티어: ' + Relay.flow.TIERS[ts.tier].label + ' — ' + Relay.flow.TIERS[ts.tier].desc);
          break;
        }
        case 'inspect': openInspector(el.getAttribute('data-step')); break;
        case 'ins-tab': {
          $all('[data-act="ins-tab"]').forEach(function (b) { b.classList.toggle('is-on', b.getAttribute('data-v') === v); });
          $all('[data-panel]').forEach(function (pn) { pn.classList.toggle('is-hidden', pn.getAttribute('data-panel') !== v); });
          break;
        }
        case 'kb-open': openKbModal(); break;
        case 'brain-open': openBrainModal(); break;
        case 'kb-remove': {
          Relay.flow.removeKbDoc(v);
          renderContext();
          openKbModal();
          toast('문서를 지웠습니다.');
          break;
        }
        case 'kb-search': runKbSearch(); break;
        case 'brain-save': saveBrainModal(); break;
        case 'email-copy': copyEmail(); break;
        case 'email-gmail': openGmailCompose(); break;
        case 'email-mailto': openMailto(); break;
        case 'step-ask': {
          var sid = el.getAttribute('data-step');
          var st = state.workflow.steps.filter(function (x) { return x.id === sid; })[0];
          if (!st) break;
          st.ask = st.ask === 'ask' ? 'auto' : st.ask === 'auto' ? 'inherit' : 'ask';
          saveWorkflow();
          renderNodes();
          renderYaml(true);
          renderMeta();
          toast('단계 권한: ' + (st.ask === 'auto' ? '확인 없이 실행' : st.ask === 'ask' ? '먼저 묻기' : '전역 설정 따름'));
          log('info', '단계 권한 변경 — ' + st.title + ' → ' + st.ask);
          break;
        }
        case 'doc-format':
          state.doc.format = v;
          renderDocToolbar();
          renderDocPreview();
          if (state.expanded) refreshExpanded();
          break;
        case 'sheet':
          state.doc.sheet = Number(v);
          renderDocPreview();
          if (state.expanded) refreshExpanded();
          break;
        case 'download': downloadDoc(); break;
        case 'download-md':
          if (state.doc.report) C.download(C.slug(state.doc.report.title) + '-회의록.md', minutesMarkdown(state.doc.report), 'text/markdown;charset=utf-8');
          break;
        case 'download-html':
          if (state.doc.report) C.download(C.slug(state.doc.report.title) + '-회의록.html', minutesHtml(state.doc.report), 'text/html;charset=utf-8');
          break;
        case 'expand-doc': openExpanded(); break;
        case 'approve-backdrop': break;
        default: break;
      }
    });

    document.addEventListener('click', function (e) {
      if (e.target.classList && e.target.classList.contains('backdrop')) {
        if (state.run.pending) return; // 승인은 반드시 버튼으로
        closeModal();
        state.expanded = false;
      }
    });

    document.addEventListener('input', function (e) {
      var el = e.target.closest('[data-path]');
      if (el) {
        onEdit(el.getAttribute('data-path'), el.textContent);
        return;
      }
      if (e.target.id === 'yamlEditor') {
        state.yamlDirty = true;
        hideYamlError();
      }
    });

    var drop = $('#dropzone');
    var input = $('#fileInput');
    if (input) {
      input.addEventListener('change', function () {
        Array.prototype.forEach.call(input.files || [], addFile);
        input.value = '';
      });
    }
    if (drop) {
      ['dragenter', 'dragover'].forEach(function (ev) {
        drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add('is-over'); });
      });
      ['dragleave', 'drop'].forEach(function (ev) {
        drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.remove('is-over'); });
      });
      drop.addEventListener('drop', function (e) {
        var dt = e.dataTransfer;
        if (!dt) return;
        Array.prototype.forEach.call(dt.files || [], addFile);
      });
    }

    document.addEventListener('change', function (e) {
      if (e.target.id === 'cronExpr') {
        var val = String(e.target.value || '').trim();
        if (!Relay.flow.cronValid(val)) {
          toast('cron 형식이 올바르지 않습니다. 예: 0 9 * * 1', 'bad');
          renderNodes();
          return;
        }
        state.workflow.trigger.cron = val;
        saveWorkflow();
        state.yamlDirty = false;
        renderNodes();
        renderYaml(true);
        log('info', '스케줄 변경 — ' + val + ' (' + Relay.flow.cronLabel(val) + ')');
      }
    });

    document.addEventListener('input', function (e) {
      if (e.target.id === 'whPayload') {
        var parsed = Relay.flow.parsePayload(e.target.value);
        var box = $('#whResult');
        if (parsed.ok) {
          state.workflow.trigger.webhook.sample = parsed.value;
          state.yamlDirty = true;
          if (box) box.innerHTML = '<span class="ok-text">JSON 정상 · 실행 시 {{payload.*}} 로 바인딩</span>';
        } else if (box) {
          box.innerHTML = '<span class="bad-text">' + esc(parsed.message) + '</span>';
        }
      }
    });

    var prompt = $('#prompt');
    if (prompt) {
      prompt.addEventListener('keydown', function (e) {
        if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') { e.preventDefault(); compose(); }
      });
    }

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        if (state.run.pending) { resolveApproval('deny'); return; }
        if ($('#modalRoot') && $('#modalRoot').innerHTML) { closeModal(); state.expanded = false; }
      }
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && document.activeElement !== $('#prompt')) {
        e.preventDefault();
        runWorkflow();
      }
    });

    global.addEventListener('resize', C.debounce(function () {
      if (state.expanded) refreshExpanded();
    }, 200));
  }

  /* ----------------------------------------------------------------- init */
  function init() {
    loadSettings();
    applyTheme();

    if (!state.workflow) {
      var seed = P.templateById('sales').seed;
      state.workflow = P.fromPrompt(seed, { kind: 'sales', permission: 'ask' });
      var el = $('#prompt');
      if (el) el.value = seed;
    } else {
      var p = $('#prompt');
      if (p) p.value = (state.workflow.trigger && state.workflow.trigger.input) || '';
    }

    bindEvents();
    renderAll();
    renderEngineChip();

    if (global.innerWidth <= 1023) switchPane('center');
    if (global.console && console.info) {
      console.info('%cRELAY AX STUDIO', 'color:#C9F24F;font-weight:700', '— 스마트 엔진 대기 중 · 커넥터 ' + Relay.connectors.CATALOG.length + '종');
    }
  }

  document.addEventListener('DOMContentLoaded', init);

  /* -------------------------------------------------------------- QA hooks */
  global.RELAY_APP = {
    state: state,
    run: runWorkflow,
    reset: function () { resetRun(true); },
    compose: compose,
    useTemplate: useTemplate,
    setPrompt: function (v) { var el = $('#prompt'); if (el) el.value = v; },
    addText: function (name, text) {
      var ext = (name.split('.').pop() || 'txt').toLowerCase();
      state.attachments.push({ id: 'f-qa-' + state.attachments.length, name: name, ext: ext, size: text.length, text: text });
      renderFiles();
    },
    yaml: function () { return yamlText(); },
    applyYaml: applyYaml,
    approve: resolveApproval,
    buildAll: function () {
      var ctx = Relay.engine.prepareContext(state.workflow, state.attachments);
      var report = Relay.engine.build(state.workflow.kind, ctx);
      state.doc.report = report;
      state.doc.edited = false;
      state.doc.format = preferFormat(['docx', 'xlsx', 'pptx', 'email'], report);
      renderDocToolbar();
      renderDocPreview();
      switchRightTab('doc');
      return report;
    },
    exportBase64: function (fmt) {
      var r = state.doc.report || global.RELAY_APP.buildAll();
      var bytes;
      if (fmt === 'xlsx') bytes = Relay.xlsx.build({ title: r.title, sheets: r.sheets });
      else if (fmt === 'pptx') bytes = Relay.pptx.build(r);
      else if (fmt === 'docx') bytes = Relay.docx.build(r);
      else if (fmt === 'md') bytes = Relay.zip.utf8(minutesMarkdown(r));
      else if (fmt === 'html') bytes = Relay.zip.utf8(minutesHtml(r));
      return { name: C.slug(r.title) + '.' + fmt, b64: Relay.zip.base64(bytes), size: bytes.length };
    },
    reportJson: function () {
      var r = state.doc.report || global.RELAY_APP.buildAll();
      return JSON.parse(JSON.stringify(r));
    },
    setLlm: function (cfg) {
      state.llm = { provider: cfg.provider, baseUrl: cfg.baseUrl || '', model: cfg.model || '', hasKey: !!cfg.key };
      if (cfg.key) state.vault.llm = cfg.key;
      renderEngineChip();
      return true;
    },
    switchTab: switchTab,
    switchRightTab: switchRightTab,
    /* ── QA/자동화용 훅 ── */
    refresh: function () { renderAll(); },
    clearFiles: function () { state.attachments = []; renderFiles(); return true; },
    setStepWhen: function (i, when, onFalse) {
      var st = state.workflow.steps[i];
      if (!st) return false;
      st.when = when;
      if (onFalse) st.onFalse = onFalse;
      saveWorkflow(); renderAll(); return true;
    },
    setStep: function (i, patch) {
      var st = state.workflow.steps[i];
      if (!st) return false;
      Object.assign(st, patch);
      saveWorkflow(); renderAll(); return true;
    },
    setLimits: function (maxTasks, sec) {
      state.workflow.limits = { maxTasks: maxTasks, maxRuntimeSec: sec || 180 };
      saveWorkflow(); renderNodes(); return true;
    },
    addConnector: function (obj) {
      state.connectors.push(obj);
      saveConnectors(); renderConnectors(); return obj.id;
    },
    kbStats: function () { return Relay.flow.kbStats(); },
    kbAdd: function (doc) { var r = Relay.flow.addKbDoc(doc); renderContext(); return r.ok; },
    brainSet: function (b) { Relay.flow.setBrain(b); renderContext(); return true; },
    report: function () { return state.doc.report; },
    records: function () { return state.run.records; },
    logs: function () { return state.run.logs.map(function (l) { return l.kind + ': ' + l.msg; }); }
  };
})(window);
