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
    } else if (s.type === 'document') {
      chips.push(['tag-strong', (s.formats || []).join(' / ').toUpperCase()]);
    } else if (s.type === 'gate') {
      chips.push(['tag-r', '승인 없이는 진행 안 됨']);
    }
    var needApproval = needsApproval(s);
    if (needApproval) chips.push([s.type === 'gate' ? 'tag-r' : 'tag-a', '승인 카드']);
    var html = chips.map(function (c) {
      return '<span class="tag ' + c[0] + '">' + esc(c[1]) + '</span>';
    }).join('');
    /* 단계별 실행 권한 토글 — connector 단계는 전역과 별개로 정할 수 있다 */
    if (s.type === 'connector' && P.isExternalStep(s)) {
      var eff = s.ask === 'auto' ? '확인 없이' : s.ask === 'ask' ? '먼저 묻기' : '전역 따름';
      html += '<button class="tag tag-btn ' + (s.ask === 'auto' ? 'tag-g' : 'tag-r') + '" data-act="step-ask" data-step="' +
        esc(s.id) + '" title="누를 때마다 전역 따름 → 먼저 묻기 → 확인 없이 순서로 바뀝니다">권한: ' + esc(eff) + '</button>';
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

  function renderNodes() {
    var host = $('#flow');
    if (!host) return;
    var wf = state.workflow;
    var html = '';
    html += '<div class="trigger">' +
      '<div class="trigger-top"><span class="node-type">' + icon('play') + 'TRIGGER · 수동 실행</span>' +
      '<span class="pill">' + (wf.permission === 'ask' ? '먼저 묻기' : '확인 없이 실행') + '</span></div>' +
      '<div class="trigger-text">' + esc(wf.trigger && wf.trigger.input || '') + '</div>' +
      '</div>';

    (wf.steps || []).forEach(function (s, i) {
      var st = state.run.stepStates[s.id] || 'idle';
      var typeInfo = P.TYPES[s.type] || { label: s.type, icon: 'doc' };
      var last = i === (wf.steps.length - 1);
      html += '<div class="node is-' + st + (last ? ' is-last' : '') + '" data-step="' + esc(s.id) + '">' +
        '<div class="node-rail"><div class="node-num">' + (i + 1) + '</div><div class="node-line"></div></div>' +
        '<div class="node-card">' +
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
    var tabs = [['docx', 'Word'], ['xlsx', 'Excel'], ['pptx', 'PPT']].concat(hasMinutes ? [['minutes', '회의록']] : []);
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
    if (state.doc.format === 'xlsx') host.innerHTML = renderXlsxPreview(r);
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
      '<div style="font-size:4.2cqw;font-weight:800;letter-spacing:-.02em;margin-top:1.4cqw">한눈에 보는 결과</div>' +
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
          '<div style="font-size:3.4cqw;font-weight:800;margin-top:1cqw" contenteditable="true" data-path="sections.' + si + '.heading">' + esc(s.heading) + '</div>' +
          '<table class="slide-table"><thead><tr>' + s.table.cols.map(function (c) { return '<th>' + esc(c) + '</th>'; }).join('') + '</tr></thead><tbody>' +
          rows.map(function (row) {
            return '<tr>' + row.map(function (cell, ci) {
              return '<td' + (ci === 0 ? ' style="text-align:left"' : '') + '>' + esc(cell) + '</td>';
            }).join('') + '</tr>';
          }).join('') + '</tbody></table>' +
          '<div class="slide-foot"><span>RELAY AX STUDIO</span><span>' + (slides.length + 1) + '</span></div></div>');
      } else if (s.bullets && s.bullets.length) {
        slides.push('<div class="slide"><div class="slide-eyebrow">INSIGHT · 해석</div>' +
          '<div style="font-size:3.4cqw;font-weight:800;margin-top:1cqw">' + esc(s.heading) + '</div>' +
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
          '<div class="slide-card-title">' + esc(s.heading) + '</div>' +
          '<div class="slide-card-rows">' + s.table.rows.slice(0, max).map(function (row) {
            return '<div class="slide-card-row"><span>' + esc(row[0]) + '</span><b>' + esc(row[1] !== undefined ? row[1] : '') + '</b></div>';
          }).join('') + '</div>' +
          (s.table.rows.length > max ? '<p class="slide-list-note">외 ' + (s.table.rows.length - max) + '행 · 전체는 PowerPoint 파일에 있습니다</p>' : '') +
          '</div>');
      } else if (s.bullets && s.bullets.length) {
        cards.push('<div class="slide-card"><div class="slide-card-top"><span class="slide-card-num">' + C.pad2(no) + '</span><span class="slide-card-key">INSIGHT</span></div>' +
          '<div class="slide-card-title">' + esc(s.heading) + '</div>' +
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
      status: 'idle', logs: quiet ? [] : state.run.logs, stepStates: {}, outputs: {},
      current: null, pending: null, report: null, ctx: null, abort: false, startedAt: null
    };
    state.sessionGrants = {};
    renderNodes();
    renderRunBar();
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
    return inst;
  }

  function stepOutput(stepId, text, bad) {
    state.run.outputs[stepId] = { text: text, bad: !!bad };
    renderNodes();
  }

  async function execStep(s, ctx, index, total) {
    state.run.stepStates[s.id] = 'running';
    state.run.current = s.id;
    state.run.currentTitle = s.title;
    renderNodes();
    renderRunBar();
    await sleep(220);

    if (s.type === 'extract') {
      var files = ctx.files;
      if (!files.length) {
        state.run.stepStates[s.id] = 'done';
        stepOutput(s.id, '첨부 없음 — 수치 계산을 건너뜁니다. (스마트 엔진은 없는 숫자를 만들지 않습니다)');
        log('warn', '데이터 추출 — 첨부 파일이 없습니다');
        return;
      }
      var tableCount = files.filter(function (f) { return f.table; }).length;
      var rowCount = files.reduce(function (a, f) { return a + (f.table ? f.table.rows.length : 0); }, 0);
      state.run.stepStates[s.id] = 'done';
      stepOutput(s.id, files.map(function (f) {
        var sheetInfo = f.tables && f.tables.length > 1 ? ' (시트 ' + f.tables.length + '개)' : '';
        return '· ' + f.name + (f.table ? sheetInfo + ' — ' + f.table.rows.length + '행 × ' + f.table.headers.length + '열' : ' — 텍스트 ' + f.notes.length + '줄');
      }).join('\n'));
      log('ok', '데이터 추출 — 파일 ' + files.length + '개, 표 ' + tableCount + '개, ' + C.fmtNum(rowCount) + '행 파싱');
      return;
    }

    if (s.type === 'ai') {
      if (!ctx.report) ctx.report = Relay.engine.build(state.workflow.kind, ctx);
      var useLive = state.llm.provider !== 'smart' && state.llm.hasKey;
      if (useLive) {
        log('ai', 'Live AI 호출 — ' + state.llm.provider + ' / ' + (state.llm.model || '기본 모델'));
        var enriched = await Relay.engine.llmEnrich(ctx, ctx.report, {
          provider: state.llm.provider, baseUrl: state.llm.baseUrl, model: state.llm.model, key: state.vault.llm
        });
        if (enriched.ok) {
          ctx.report = enriched.report;
          log('ok', 'Live AI 응답 반영 — HTTP ' + (enriched.report.llm && enriched.report.llm.status) + ' · ' + (enriched.report.llm && enriched.report.llm.ms) + 'ms');
        } else {
          log('err', 'Live AI 실패 — 스마트 엔진 결과로 계속합니다', (enriched.error && (enriched.error.message || '')) + (enriched.error && enriched.error.hint ? '\n힌트: ' + enriched.error.hint : ''));
          stepOutput(s.id, 'Live AI 호출 실패: ' + ((enriched.error && enriched.error.message) || '알 수 없는 오류') + '\n스마트 엔진 결과로 대체했습니다.', true);
        }
      }
      state.run.report = ctx.report;
      state.doc.report = ctx.report;
      state.run.stepStates[s.id] = 'done';
      if (!state.run.outputs[s.id]) {
        stepOutput(s.id, '섹션 ' + ctx.report.sections.length + '개 · KPI ' + ctx.report.kpis.length + '개\n' +
          ctx.report.kpis.map(function (k) { return '· ' + k.label + ' ' + k.value; }).join('\n'));
      }
      log('ok', '분석 완료 — 섹션 ' + ctx.report.sections.length + ' · KPI ' + ctx.report.kpis.length);
      return;
    }

    if (s.type === 'gate') {
      if (!needsApproval(s)) {
        state.run.stepStates[s.id] = 'done';
        stepOutput(s.id, '확인 없이 실행 설정 → 게이트 통과 (로그에 기록됨)');
        log('warn', '승인 게이트 — 「확인 없이 실행」 설정으로 통과: ' + s.title);
        return;
      }
      var g = await askApproval({
        kind: 'gate', step: s,
        title: s.title,
        target: [['게이트', s.title], ['워크플로우', state.workflow.title]],
        payload: (ctx.report ? (ctx.report.title + '\n' + (ctx.report.lead || ctx.report.subtitle || '') + '\n\n' +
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
      return;
    }

    if (s.type === 'connector') {
      var inst = findConnector(s);
      var prev = state.run.outputs[state.workflow.steps[index - 1] ? state.workflow.steps[index - 1].id : ''] ;
      var vars = {
        prev: { output: (prev && prev.text) || (state.run.report && state.run.report.title) || state.workflow.title },
        input: state.workflow.trigger.input,
        prompt: state.workflow.trigger.input,
        today: C.fmtDate(new Date()),
        document: { summary: (state.run.report && (state.run.report.lead || state.run.report.title)) || '' },
        title: state.workflow.title,
        body: (state.run.report && state.run.report.lead) || state.workflow.description,
        text: (prev && prev.text) || (state.run.report && state.run.report.title) || state.workflow.title,
        owner: state.workflow.owner,
        repo: 'relay-ax-studio', owner_repo: 'miracle2617'
      };
      // payload 의 값도 변수로 노출 (channel, to, subject …) — 템플릿은 먼저 렌더해서 넣는다
      Object.keys(s.payload || {}).forEach(function (k) {
        vars[k] = Relay.connectors.tplRender(String(s.payload[k]), vars).text;
      });
      if (s.payload && s.payload.subject === undefined && vars.subject === undefined) vars.subject = state.workflow.title;
      if (s.payload && s.payload.to && String(s.payload.to).indexOf('{{') === 0) {
        vars.to = vars.to || '';
      }
      if (s.connector === 'gmail' && s.action === 'messages.send') {
        vars.raw = Relay.connectors.buildRawEmail({
          to: vars.to || '', subject: vars.subject || state.workflow.title, body: vars.body || vars.text || ''
        });
      }

      var req = Relay.connectors.buildRequest(inst, vars);
      var external = P.isExternalStep(s);
      var mode = !hasCredentials(inst) ? 'dry' : (inst.mode || 'live');

      if (external && needsApproval(s)) {
        var verdict = await askApproval({
          kind: 'connector', step: s,
          title: s.title,
          connector: inst,
          target: [
            ['대상', inst.name + ' · ' + (s.action || '')],
            ['방식', (s.method || 'POST') + ' ' + hostOf(req.url)],
            ['수신', vars.channel || vars.to || vars.webhookUrl || '(템플릿 참조)'],
            ['모드', mode === 'dry' ? '드라이런 (전송 안 됨)' : '실제 전송']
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

      var res;
      try {
        res = await Relay.connectors.execute(inst, vars, { mode: mode });
      } catch (e) {
        res = { kind: 'error', ok: false, sent: false, message: '실행 중 예외: ' + (e && e.message) };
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
      return;
    }

    if (s.type === 'document') {
      if (!ctx.report) ctx.report = Relay.engine.build(state.workflow.kind, ctx);
      state.doc.report = ctx.report;
      state.doc.edited = false;
      var fmts = s.formats || ['docx'];
      state.doc.format = fmts.indexOf('minutes') >= 0 && ctx.report.minutes ? 'minutes' : fmts[0];
      buildSizes(ctx.report, fmts);
      state.run.stepStates[s.id] = 'done';
      stepOutput(s.id, fmts.map(function (f) {
        return '· ' + f.toUpperCase() + (state.doc.sizes[f] ? ' — ' + C.bytesToSize(state.doc.sizes[f]) : '');
      }).join('\n'));
      renderDocToolbar();
      renderDocPreview();
      switchRightTab('doc');
      log('doc', '문서 생성 — ' + fmts.join(' · ') + ' (' + (state.doc.sizes[fmts[0]] ? C.bytesToSize(state.doc.sizes[fmts[0]]) : '생성 완료') + ')');
      return;
    }
  }

  function hostOf(url) {
    try { return new URL(url).host; } catch (e) { return C.truncate(url, 40); }
  }

  function buildSizes(report, fmts) {
    var sizes = {};
    (fmts || []).forEach(function (f) {
      try {
        if (f === 'xlsx') sizes.xlsx = Relay.xlsx.build({ title: report.title, sheets: report.sheets }).length;
        else if (f === 'docx') sizes.docx = Relay.docx.build(report).length;
        else if (f === 'pptx') sizes.pptx = Relay.pptx.build(report).length;
        else if (f === 'minutes') sizes.minutes = minutesMarkdown(report).length;
      } catch (e) {
        sizes[f] = 0;
        log('err', f.toUpperCase() + ' 생성 실패', e && e.message);
      }
    });
    state.doc.sizes = sizes;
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
    state.run.stepStates = {};
    renderRunBar();
    renderNodes();
    log('info', '실행 시작 — ' + wf.title + ' · ' + wf.steps.length + '단계 · 권한 ' + (wf.permission === 'ask' ? '먼저 묻기' : '확인 없이 실행'));

    var ctx = Relay.engine.prepareContext(wf, state.attachments);
    state.run.ctx = ctx;

    try {
      for (var i = 0; i < wf.steps.length; i++) {
        if (state.run.abort) {
          state.run.status = 'idle';
          log('warn', '사용자가 중단했습니다.');
          break;
        }
        var s = wf.steps[i];
        var out = await execStep(s, ctx, i, wf.steps.length);
        if (out && out.halt) {
          state.run.status = out.halt === 'denied' ? 'denied' : 'failed';
          renderRunBar();
          return;
        }
      }
      if (!state.run.abort && state.run.status === 'running') {
        state.run.status = 'done';
        state.run.current = null;
        state.run.currentTitle = '';
        log('ok', '실행 완료 — ' + C.fmtDateTime(new Date()) + ' · 산출물 ' + Object.keys(state.doc.sizes).map(function (k) { return k.toUpperCase(); }).join('/'));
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
      if (state.run.status === 'idle') renderRunBar();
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
    if (tab === 'yaml') renderYaml(false);
    if (tab === 'log') renderLog();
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
      state.doc.format = report.minutes ? 'minutes' : 'docx';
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
    switchRightTab: switchRightTab
  };
})(window);
