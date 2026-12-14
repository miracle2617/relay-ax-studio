/* ==========================================================================
   RELAY AX STUDIO · planner.js
   자연어 지시 → 결정론적 다단계 워크플로우 (+ 원클릭 업무 템플릿 8종)
   Trigger → Extract → AI → Connector → Approval Gate → Document
   ========================================================================== */
(function (global) {
  'use strict';
  var Relay = (global.Relay = global.Relay || {});
  var C = Relay.core;
  var uid = C.uid;

  function step(type, title, extra) {
    return Object.assign({
      id: uid('s'),
      type: type,
      title: title,
      detail: '',
      ask: 'inherit'
    }, extra || {});
  }

  /* --------------------------------------------------------------- types */
  var TYPES = {
    extract: { label: '데이터 추출', icon: 'extract', color: 'blue' },
    ai: { label: 'AI 분석', icon: 'ai', color: 'violet' },
    connector: { label: '연결 실행', icon: 'plug', color: 'amber' },
    gate: { label: '승인 게이트', icon: 'gate', color: 'red' },
    document: { label: '문서 산출', icon: 'doc', color: 'green' }
  };

  var EXTERNAL_METHODS = { POST: 1, PUT: 1, PATCH: 1, DELETE: 1 };

  function isExternalStep(s) {
    if (s.type === 'gate') return true;
    if (s.type !== 'connector') return false;
    var m = String(s.method || 'POST').toUpperCase();
    if (EXTERNAL_METHODS[m]) return true;
    return !!(s.external === true);
  }

  /* ------------------------------------------------------------ templates */
  var TEMPLATES = [
    {
      id: 'sales', name: '주간 매출 집계', tag: 'Excel · Slack · PPT',
      icon: 'chart', seed: '첨부한 이번 주 매출 엑셀을 집계해서 슬랙 #영업-일일보고에 보고하고, 주간 보고 PPT와 Excel 파일을 만들어줘.',
      blurb: '매출 파일을 읽어 합계·성장률을 계산하고, 채널 공유 후 보고서를 만듭니다.',
      build: function () {
        return [
          step('extract', '매출 데이터 읽기', {
            source: 'attachment', formats: ['csv', 'tsv', 'xlsx', 'json'],
            detail: '첨부 파일의 헤더·행·숫자 열을 실제로 파싱합니다. 파일이 없으면 수치를 만들지 않습니다.'
          }),
          step('ai', '지표 계산 · 인사이트', {
            model: 'smart', tier: 'balanced',
            detail: '합계·평균·최대·성장률·상위 항목 비중을 계산해 문장으로 정리합니다.',
            prompt: '매출 합계와 성장률, 상위 항목 비중을 계산하고 3문장 요약을 만든다.'
          }),
          step('connector', '슬랙 채널 공유', {
            connector: 'slack', action: 'chat.postMessage', method: 'POST', ask: 'inherit', external: true,
            payload: { channel: '#영업-일일보고', text: '{{prev.output}}' },
            retry: { attempts: 3, delay_ms: 300 }, fallback: 'skip',
            detail: '채널·본문은 승인 카드에서 그대로 확인한 뒤 전송됩니다. 실패하면 3회까지 재시도하고, 그래도 안 되면 공유만 건너뜁니다.'
          }),
          step('document', '주간 보고서 산출', { formats: ['xlsx', 'pptx', 'docx', 'email'], detail: 'Excel(대시보드+상세) · PPT(액션 타이틀) · Word · 메일 초안을 함께 만듭니다.' })
        ];
      }
    },
    {
      id: 'minutes', name: '회의록 정리', tag: 'Word · Slack',
      icon: 'note', seed: '첨부한 회의 메모를 정리해서 참석자·안건·결정사항·담당자별 할 일을 뽑고 회의록 Word로 만들어줘.',
      blurb: '메모에서 안건·결정·액션아이템을 구조화하고 회의록 문서를 만듭니다.',
      build: function () {
        return [
          step('extract', '회의 메모 읽기', {
            source: 'attachment', formats: ['txt', 'md', 'csv'],
            detail: '메모·녹취 텍스트를 줄 단위로 읽어 발화 구조를 해석합니다.'
          }),
          step('ai', '안건 · 결정 · 액션 추출', {
            model: 'smart', tier: 'fast',
            detail: '결정 문장과 담당자·기한이 붙은 할 일을 분리해 표로 만듭니다.',
            prompt: '참석자, 안건, 결정사항, 담당자별 Action Item(기한 포함)을 구조화한다.'
          }),
          step('document', '회의록 문서 생성', { formats: ['docx', 'minutes', 'email'], detail: '회의록 Word + Action Item Excel + Markdown/HTML + 참석자 공유 메일 초안.' }),
          step('connector', '슬랙 공유', {
            connector: 'slack', action: 'chat.postMessage', method: 'POST', ask: 'inherit', external: true,
            payload: { channel: '#회의-공유', text: '{{prev.output}}' }
          })
        ];
      }
    },
    {
      id: 'inbox', name: '수신함 분류 · 답장', tag: 'Gmail · 네이버메일',
      icon: 'mail', seed: '첨부한 메일 원문을 분류하고 답장 초안을 만들어줘. 발송은 내가 허락할 때만.',
      blurb: '메일을 유형별로 나누고 답장 초안을 만든 뒤, 허락을 받아 발송합니다.',
      build: function () {
        return [
          step('extract', '수신함 읽기', {
            source: 'attachment', formats: ['txt', 'md', 'csv', 'json'],
            detail: '메일 원문(제목·발신·본문)을 읽습니다. Gmail 연결 시 messages.list 로 가져옵니다.'
          }),
          step('ai', '유형 분류 · 답장 초안', {
            model: 'smart',
            detail: '문의·요청·계약·청구·광고로 나누고, 유형별 답장 초안을 씁니다.',
            prompt: '메일을 5개 유형으로 분류하고 각 유형의 답장 초안을 작성한다.'
          }),
          step('connector', '답장 발송', {
            connector: 'gmail', action: 'messages.send', method: 'POST', ask: 'inherit', external: true,
            payload: { to: '{{reply.to}}', subject: '{{reply.subject}}', body: '{{reply.body}}' },
            retry: { attempts: 2, delay_ms: 500 }, fallback: 'draft',
            detail: '수신자·제목·본문 전체가 승인 카드에 표시됩니다. 전송이 실패하면 초안만 남기고 멈춥니다.'
          }),
          step('document', '분류 결과표', { formats: ['xlsx', 'docx', 'email'], detail: '분류표 Excel + 답장 초안 Word + 담당자 보고 메일 초안.' })
        ];
      }
    },
    {
      id: 'api', name: 'REST API · 웹 조회', tag: 'HTTP · Excel',
      icon: 'api', seed: 'https://api.github.com/repos/miracle2617/relay-ax-studio 에서 이슈 목록을 조회해서 엑셀로 정리하고 주간 보고에 넣어줘.',
      blurb: '어떤 REST API든 조회해 표로 정리하고 문서에 붙입니다.',
      build: function () {
        return [
          step('extract', 'API 응답 수집', {
            source: 'api', detail: '커넥터 허브의 GET 액션으로 실제 HTTP 응답을 받아 JSON/CSV 를 표로 폅니다.',
            connector: 'github', action: 'issues.list', method: 'GET'
          }),
          step('ai', '정리 · 요약', { model: 'smart', detail: '응답 필드를 표준 열로 정리하고 변화·특이점을 요약합니다.' }),
          step('document', '조회 결과 문서', { formats: ['xlsx', 'docx', 'email'], detail: '원본 표 Excel + 요약 Word + 공유 메일 초안.' })
        ];
      }
    },
    {
      id: 'quote', name: '견적 비교 · 발주', tag: 'Excel · Word · 승인',
      icon: 'compare', seed: '첨부한 거래처 견적 3건을 비교해서 최저가를 뽑고, 팀장 승인 후 발주 요청 메일을 보내줘.',
      blurb: '견적을 비교해 추천안을 만들고, 승인 게이트를 거쳐 발주합니다.',
      build: function () {
        return [
          step('extract', '견적 데이터 읽기', { source: 'attachment', formats: ['csv', 'xlsx'], detail: '거래처·단가·수량·납기 열을 읽습니다.' }),
          step('ai', '비교 · 추천', { model: 'smart', tier: 'deep', detail: '총액 기준 비교와 납기·조건을 함께 반영해 추천안을 만듭니다.' }),
          step('gate', '팀장 승인', {
            detail: '견적 격차가 5% 이상이면 승인 카드가 뜹니다. 5% 미만이면 자동으로 진행합니다.',
            ask: 'ask', when: { field: 'metrics.spread', op: '>=', value: 0.05 }, onFalse: 'skip'
          }),
          step('connector', '발주 메일 발송', {
            connector: 'outlook', action: 'sendMail', method: 'POST', ask: 'auto', external: true,
            payload: { to: '{{vendor.email}}', subject: '발주 요청', body: '{{document.summary}}' },
            detail: '승인 게이트를 통과한 뒤에만 전송됩니다.'
          }),
          step('document', '비교표 · 발주서', { formats: ['xlsx', 'docx', 'email'], detail: '비교표 Excel + 발주서 Word + 거래처 발주 메일 초안.' })
        ];
      }
    },
    {
      id: 'stock', name: '재고 부족 점검', tag: 'Excel · Teams',
      icon: 'box', seed: '첨부한 재고 파일에서 안전재고 아래로 떨어진 품목을 찾아 발주 수량을 계산하고 팀즈로 알려줘.',
      blurb: '안전재고 미달 품목을 찾아 발주 수량을 계산하고 알립니다.',
      build: function () {
        return [
          step('extract', '재고 파일 읽기', { source: 'attachment', formats: ['csv', 'xlsx'], detail: '품목·현재고·안전재고·일평균 판매량 열을 읽습니다.' }),
          step('ai', '부족 판정 · 발주량', { model: 'smart', detail: '안전재고 대비 부족분과 리드타임을 반영한 발주 수량을 계산합니다.' }),
          step('connector', '팀즈 채널 알림', {
            connector: 'teams', action: 'webhook.post', method: 'POST', ask: 'inherit', external: true,
            payload: { text: '{{prev.output}}' },
            when: { field: 'metrics.shortage', op: '>', value: 0 }, onFalse: 'skip',
            retry: { attempts: 2, delay_ms: 300 },
            detail: '안전재고 미달 품목이 1개 이상일 때만 알립니다. 없으면 이 단계는 건너뜁니다.'
          }),
          step('document', '발주 후보표', { formats: ['xlsx', 'docx'], detail: '품목별 발주 후보 Excel + 사유 Word.' })
        ];
      }
    },
    {
      id: 'gov24', name: '정부24 민원 준비', tag: 'Word · 승인 · 제출',
      icon: 'seal', seed: '민원 서류를 정리해서 제출 전 확인서를 만들고, 내가 허락하면 제출 웹훅을 호출해줘.',
      blurb: '민원 서류를 준비하고, 제출은 승인 카드로 확인한 뒤 호출합니다.',
      build: function () {
        return [
          step('extract', '민원 자료 정리', { source: 'attachment', formats: ['txt', 'md', 'csv', 'json'], detail: '신청인·민원 내용·첨부 서류 목록을 읽습니다.' }),
          step('ai', '서류 체크리스트', { model: 'smart', detail: '필요 서류와 빠진 항목을 정리하고 제출 문안을 만듭니다.' }),
          step('document', '제출 확인서', { formats: ['docx'], detail: '제출 전 대조용 확인서 Word.' }),
          step('gate', '제출 승인', { detail: '제출 대상·문안을 확인해야 호출됩니다. 정부24는 공식 API 가 없어 브릿지가 필요합니다.' }),
          step('connector', '제출 브릿지 호출', {
            connector: 'gov24', action: 'submit', method: 'POST', ask: 'auto', external: true,
            payload: { case: '{{case.no}}', body: '{{document.summary}}' }
          })
        ];
      }
    },
    {
      id: 'report', name: '주간 업무 보고', tag: 'Word · Slack',
      icon: 'report', seed: '첨부한 이번 주 업무 메모로 주간 업무 보고서를 만들고 워드 파일과 슬랙 공유까지 해줘.',
      blurb: '메모를 주간 보고서 구조로 정리하고 문서·공유까지 한 번에.',
      build: function () {
        return [
          step('extract', '업무 메모 읽기', { source: 'attachment', formats: ['txt', 'md', 'csv'], detail: '이번 주 업무 메모를 읽습니다.' }),
          step('ai', '보고서 구조화', { model: 'smart', detail: '진행·완료·이슈·다음 주 계획으로 재구성합니다.' }),
          step('document', '주간 보고서', { formats: ['docx', 'pptx', 'email'], detail: 'Word 보고서 + 요약 PPT + 공유 메일 초안.' }),
          step('connector', '슬랙 공유', {
            connector: 'slack', action: 'chat.postMessage', method: 'POST', ask: 'inherit', external: true,
            payload: { channel: '#주간-보고', text: '{{prev.output}}' }
          })
        ];
      }
    }
  ];

  /* ------------------------------------------------------------- intent */
  var INTENT_RULES = [
    { kind: 'minutes', words: ['회의', '회의록', '미팅', '녹취', '스탠드업', '참석'] },
    { kind: 'inbox', words: ['메일', '메일함', '수신함', '답장', 'gmail', '지메일', '네이버메일', '문의메일'] },
    { kind: 'quote', words: ['견적', '발주', '거래처', '단가', '구매', '최저가'] },
    { kind: 'stock', words: ['재고', '안전재고', '발주량', '품목', '입출고'] },
    { kind: 'gov24', words: ['정부24', '민원', '서류 제출', '신청서'] },
    { kind: 'api', words: ['api', 'rest', '웹훅', 'webhook', '엔드포인트', '조회해서', 'http'] },
    { kind: 'sales', words: ['매출', '집계', '엑셀', '정리', '합계', '실적', '판매'] },
    { kind: 'report', words: ['보고서', '주간', '업무 보고', '보고', '기안', '요약'] }
  ];

  function detect(prompt) {
    var p = String(prompt || '').toLowerCase();
    var scores = INTENT_RULES.map(function (rule) {
      var score = 0;
      rule.words.forEach(function (w) { if (p.indexOf(w.toLowerCase()) >= 0) score += w.length > 2 ? 2 : 1; });
      return { kind: rule.kind, score: score };
    }).sort(function (a, b) { return b.score - a.score; });
    var best = scores[0];
    return { kind: best && best.score > 0 ? best.kind : 'report', scores: scores, matched: best && best.score > 0 };
  }

  function templateById(id) {
    for (var i = 0; i < TEMPLATES.length; i++) if (TEMPLATES[i].id === id) return TEMPLATES[i];
    return null;
  }

  function titleFor(kind, prompt) {
    var map = {
      sales: '매출 집계 · 보고 자동화',
      minutes: '회의록 정리 · 공유',
      inbox: '수신함 분류 · 답장 초안',
      api: '외부 데이터 수집 · 정리',
      quote: '견적 비교 · 발주',
      stock: '재고 부족 점검 · 알림',
      gov24: '민원 서류 준비 · 제출',
      report: '업무 보고서 작성 · 공유'
    };
    return map[kind] || '업무 자동화';
  }

  function slugFor(kind) {
    var map = {
      sales: 'weekly-sales-report', minutes: 'meeting-minutes', inbox: 'inbox-triage-reply',
      api: 'api-collect-report', quote: 'quote-compare-order', stock: 'stock-shortage-alert',
      gov24: 'gov24-document-submit', report: 'weekly-work-report'
    };
    return map[kind] || 'relay-workflow';
  }

  function fromPrompt(prompt, options) {
    options = options || {};
    var text = String(prompt || '').trim();
    var det = options.kind ? { kind: options.kind, matched: true } : detect(text);
    var tpl = templateById(det.kind) || templateById('report');
    var steps = tpl.build();
    // 지시문에 채널/수신자가 적혀 있으면 payload 기본값을 바꾼다
    var channel = text.match(/#([\w가-힣_-]+)/);
    var email = text.match(/[\w.+-]+@[\w-]+\.[\w.]+/);
    steps.forEach(function (s) {
      if (s.payload && s.payload.channel && channel) s.payload.channel = '#' + channel[1];
      if (s.payload && s.payload.to && email) s.payload.to = email[0];
    });
    var wf = {
      id: uid('wf'),
      package: slugFor(det.kind),
      kind: det.kind,
      title: options.title || titleFor(det.kind, text),
      version: '0.1.0',
      owner: '박영준',
      description: text ? C.truncate(text, 160) : tpl.blurb,
      permission: options.permission || 'ask',
      trigger: { type: 'manual', input: text },
      steps: steps,
      templateId: tpl.id,
      createdAt: new Date().toISOString()
    };
    return wf;
  }

  function blankWorkflow() {
    return fromPrompt('', { kind: 'report', title: '새 워크플로우', permission: 'ask' });
  }

  Relay.planner = {
    TEMPLATES: TEMPLATES,
    TYPES: TYPES,
    detect: detect,
    fromPrompt: fromPrompt,
    templateById: templateById,
    isExternalStep: isExternalStep,
    titleFor: titleFor,
    slugFor: slugFor,
    blankWorkflow: blankWorkflow,
    step: step
  };
})(window);
