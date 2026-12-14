/* ==========================================================================
   RELAY AX STUDIO · connectors.js
   유니버설 앱·웹사이트·REST API 커넥터 허브
   - 내장 12종 + 사용자 정의 HTTP 빌더
   - 실제 fetch 실행 / 드라이런 / CORS·타임아웃을 정직하게 구분
   - 자격증명은 localStorage vault 에만 (코드·매니페스트에 하드코딩 없음)
   ========================================================================== */
(function (global) {
  'use strict';
  var Relay = (global.Relay = global.Relay || {});
  var C = Relay.core;

  var MASK = '••••';

  var CATALOG = [
    {
      id: 'gmail', name: 'Gmail', group: '메일', accent: '#D93025', cors: 'allowed',
      summary: 'Gmail REST API v1 — 조회·발송', auth: 'bearer', tokenLabel: 'OAuth 액세스 토큰',
      doc: 'https://developers.google.com/gmail/api/reference/rest',
      note: 'OAuth 액세스 토큰이 필요합니다. 토큰은 브라우저에만 저장됩니다.',
      actions: [
        { id: 'messages.list', label: '수신함 조회', method: 'GET', url: 'https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=10&q={{query}}', external: false },
        { id: 'messages.send', label: '메일 발송', method: 'POST', url: 'https://gmail.googleapis.com/gmail/v1/users/me/messages/send', external: true, body: '{\n  "raw": "{{raw}}"\n}' }
      ]
    },
    {
      id: 'naver', name: '네이버 메일', group: '메일', accent: '#03C75A', cors: 'unknown',
      summary: 'IMAP/SMTP 브릿지 게이트웨이', auth: 'apikey', keyName: 'X-Bridge-Key',
      doc: 'https://mail.naver.com',
      note: '브라우저는 IMAP/SMTP에 직접 붙을 수 없습니다. 사내 게이트웨이(또는 서버리스 함수) 주소를 넣어야 실제 전송됩니다.',
      actions: [
        { id: 'send', label: '메일 발송(브릿지)', method: 'POST', url: '{{gateway}}/naver/send', external: true, body: '{\n  "to": "{{to}}",\n  "subject": "{{subject}}",\n  "body": "{{body}}"\n}' },
        { id: 'list', label: '수신함 조회(브릿지)', method: 'GET', url: '{{gateway}}/naver/messages?limit=20', external: false }
      ]
    },
    {
      id: 'sheets', name: 'Google Sheets', group: '오피스', accent: '#0F9D58', cors: 'allowed',
      summary: 'Sheets API v4 — 값 추가·조회', auth: 'bearer',
      doc: 'https://developers.google.com/sheets/api/reference/rest',
      actions: [
        { id: 'values.append', label: '행 추가', method: 'POST', url: 'https://sheets.googleapis.com/v4/spreadsheets/{{spreadsheetId}}/values/{{range}}:append?valueInputOption=USER_ENTERED', external: true, body: '{\n  "values": {{rows}}\n}' },
        { id: 'values.get', label: '범위 조회', method: 'GET', url: 'https://sheets.googleapis.com/v4/spreadsheets/{{spreadsheetId}}/values/{{range}}', external: false }
      ]
    },
    {
      id: 'drive', name: 'Google Drive', group: '오피스', accent: '#1FA463', cors: 'allowed',
      summary: 'Drive v3 — 파일 업로드', auth: 'bearer',
      doc: 'https://developers.google.com/drive/api/reference/rest/v3',
      actions: [
        { id: 'files.create', label: '파일 업로드', method: 'POST', url: 'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart', external: true }
      ]
    },
    {
      id: 'slack', name: 'Slack', group: '메신저', accent: '#611F69', cors: 'allowed',
      summary: 'Bot API · Incoming Webhook', auth: 'bearer',
      doc: 'https://api.slack.com/messaging/webhooks',
      actions: [
        { id: 'chat.postMessage', label: '채널 메시지', method: 'POST', url: 'https://slack.com/api/chat.postMessage', external: true, body: '{\n  "channel": "{{channel}}",\n  "text": "{{text}}"\n}' },
        { id: 'webhook.post', label: 'Incoming Webhook', method: 'POST', url: '{{webhookUrl}}', external: true, body: '{\n  "text": "{{text}}"\n}' }
      ]
    },
    {
      id: 'teams', name: 'Microsoft Teams', group: '메신저', accent: '#4B53BC', cors: 'allowed',
      summary: 'Incoming Webhook 커넥터', auth: 'none',
      doc: 'https://learn.microsoft.com/outlook/actionable-messages/',
      actions: [
        { id: 'webhook.post', label: '채널 알림', method: 'POST', url: '{{webhookUrl}}', external: true, body: '{\n  "text": "{{text}}"\n}' }
      ]
    },
    {
      id: 'outlook', name: 'Outlook · Microsoft 365', group: '메일', accent: '#0078D4', cors: 'allowed',
      summary: 'Microsoft Graph — 메일·일정', auth: 'bearer',
      doc: 'https://learn.microsoft.com/graph/api/user-sendmail',
      actions: [
        { id: 'sendMail', label: '메일 발송', method: 'POST', url: 'https://graph.microsoft.com/v1.0/me/sendMail', external: true, body: '{\n  "message": {\n    "subject": "{{subject}}",\n    "body": { "contentType": "Text", "content": "{{body}}" },\n    "toRecipients": [{ "emailAddress": { "address": "{{to}}" } }]\n  }\n}' },
        { id: 'calendar.events', label: '일정 만들기', method: 'POST', url: 'https://graph.microsoft.com/v1.0/me/events', external: true, body: '{\n  "subject": "{{subject}}",\n  "start": { "dateTime": "{{start}}", "timeZone": "Asia/Seoul" },\n  "end": { "dateTime": "{{end}}", "timeZone": "Asia/Seoul" }\n}' }
      ]
    },
    {
      id: 'notion', name: 'Notion', group: '오피스', accent: '#111111', cors: 'blocked',
      summary: 'Notion API — 페이지·데이터베이스', auth: 'apikey', keyName: 'Authorization', keyPrefix: 'Bearer ',
      doc: 'https://developers.notion.com/reference/post-page',
      note: 'Notion API 는 브라우저 CORS 를 허용하지 않습니다. 프록시 URL 을 지정해야 실제 호출됩니다.',
      actions: [
        { id: 'pages.create', label: '페이지 만들기', method: 'POST', url: 'https://api.notion.com/v1/pages', external: true, headers: { 'Notion-Version': '2022-06-28' }, body: '{\n  "parent": { "database_id": "{{databaseId}}" },\n  "properties": {}\n}' }
      ]
    },
    {
      id: 'github', name: 'GitHub', group: '개발', accent: '#24292F', cors: 'allowed',
      summary: 'REST API — 이슈·저장소', auth: 'bearer',
      doc: 'https://docs.github.com/rest',
      actions: [
        { id: 'issues.list', label: '이슈 목록', method: 'GET', url: 'https://api.github.com/repos/{{owner}}/{{repo}}/issues?state=open&per_page=20', external: false },
        { id: 'issues.create', label: '이슈 만들기', method: 'POST', url: 'https://api.github.com/repos/{{owner}}/{{repo}}/issues', external: true, body: '{\n  "title": "{{title}}",\n  "body": "{{body}}"\n}' }
      ]
    },
    {
      id: 'kakao', name: '카카오톡', group: '메신저', accent: '#FEE500', cors: 'blocked',
      summary: '카카오 메시지 API (나에게 보내기)', auth: 'bearer',
      doc: 'https://developers.kakao.com/docs/latest/ko/message/rest-api',
      note: '카카오 API 는 브라우저 CORS 를 허용하지 않습니다. 서버 브릿지가 필요합니다.',
      actions: [
        { id: 'memo.send', label: '나에게 보내기', method: 'POST', url: 'https://kapi.kakao.com/v2/api/talk/memo/default/send', external: true, body: '{\n  "template_object": { "object_type": "text", "text": "{{text}}", "link": { "web_url": "https://relayax.com" } }\n}' }
      ]
    },
    {
      id: 'gov24', name: '정부24', group: '공공', accent: '#0B4EA2', cors: 'unknown',
      summary: '민원 제출 웹훅 브릿지', auth: 'apikey', keyName: 'X-Bridge-Key',
      doc: 'https://www.gov.kr',
      note: '정부24는 공개 API 가 없습니다. 간편인증·제출은 사용자가 직접 하거나, 사내 브릿지/웹훅을 통해서만 호출됩니다.',
      actions: [
        { id: 'submit', label: '제출 브릿지 호출', method: 'POST', url: '{{gateway}}/gov24/submit', external: true, body: '{\n  "case": "{{case}}",\n  "body": "{{body}}"\n}' }
      ]
    },
    {
      id: 'custom', name: '커스텀 API · 웹사이트', group: '커스텀', accent: '#1F6F5C', cors: 'unknown',
      summary: '어떤 HTTP 엔드포인트든 직접 등록', auth: 'none',
      doc: '',
      actions: [
        { id: 'request', label: '직접 요청', method: 'POST', url: '{{baseUrl}}', external: true }
      ]
    }
  ];

  function catalogById(id) {
    for (var i = 0; i < CATALOG.length; i++) if (CATALOG[i].id === id) return CATALOG[i];
    return null;
  }

  function instanceFrom(catalogId, actionId) {
    var cat = catalogById(catalogId) || catalogById('custom');
    var action = null;
    (cat.actions || []).forEach(function (a) { if (a.id === actionId) action = a; });
    action = action || cat.actions[0];
    return {
      id: 'c-' + catalogId + '-' + Date.now().toString(36),
      catalogId: cat.id,
      name: cat.name,
      method: action.method,
      url: action.url,
      actionId: action.id,
      headers: Object.assign({ 'Content-Type': 'application/json' }, action.headers || {}),
      auth: { type: cat.auth || 'none', keyName: cat.keyName || 'X-API-Key', keyPrefix: cat.keyPrefix || '', token: '', username: '', password: '' },
      body: action.body || '',
      proxyTemplate: '',
      mode: 'live',
      external: action.external !== false,
      note: cat.note || ''
    };
  }

  /* -------------------------------------------------------------- render */
  function tplRender(text, vars) {
    var missing = [];
    var src = String(text === null || text === undefined ? '' : text);
    var out = src.replace(/\{\{\s*([\w.$-]+)\s*\}\}/g, function (m, key, offset, whole) {
      var val = getPath(vars, key);
      if (val === undefined || val === null || val === '') { missing.push(key); return m; }
      var s = typeof val === 'object' ? JSON.stringify(val) : String(val);
      /* JSON 문자열 안에 들어가는 자리라면 따옴표·줄바꿈을 이스케이프한다 */
      var before = whole.slice(0, offset).replace(/\s+$/, '').slice(-1);
      var after = whole.slice(offset + m.length).replace(/^\s+/, '').charAt(0);
      if (before === '"' && after === '"') s = JSON.stringify(s).slice(1, -1);
      return s;
    });
    return { text: out, missing: missing };
  }

  function getPath(obj, path) {
    var parts = String(path).split('.');
    var cur = obj;
    for (var i = 0; i < parts.length; i++) {
      if (cur === null || cur === undefined) return undefined;
      cur = cur[parts[i]];
    }
    return cur;
  }

  function maskedHeaders(headers, auth) {
    var h = Object.assign({}, headers || {});
    Object.keys(h).forEach(function (k) {
      if (/authorization|api-key|x-bridge-key|token/i.test(k)) h[k] = MASK;
    });
    if (auth && auth.type === 'basic' && h.Authorization) h.Authorization = 'Basic ' + MASK;
    return h;
  }

  /** 요청 미리보기 — 승인 카드·드라이런 공용 */
  function buildRequest(inst, vars) {
    var urlRes = tplRender(inst.url, vars);
    var bodyRes = inst.body ? tplRender(inst.body, vars) : { text: '', missing: [] };
    var headers = Object.assign({}, inst.headers || {});
    var missing = urlRes.missing.concat(bodyRes.missing);
    var auth = inst.auth || { type: 'none' };

    if (auth.type === 'bearer' && auth.token) headers.Authorization = 'Bearer ' + auth.token;
    if (auth.type === 'apikey' && auth.token) {
      if ((auth.keyName || '').toLowerCase() === 'authorization') headers.Authorization = (auth.keyPrefix || '') + auth.token;
      else headers[auth.keyName || 'X-API-Key'] = auth.token;
    }
    if (auth.type === 'basic' && (auth.username || auth.password)) {
      headers.Authorization = 'Basic ' + b64(auth.username + ':' + auth.password);
    }
    var url = urlRes.text;
    if (inst.proxyTemplate) {
      url = inst.proxyTemplate.indexOf('{url}') >= 0
        ? inst.proxyTemplate.replace('{url}', encodeURIComponent(urlRes.text))
        : inst.proxyTemplate + (inst.proxyTemplate.indexOf('?') >= 0 ? '&' : '?') + 'url=' + encodeURIComponent(urlRes.text);
    }
    var method = String(inst.method || 'POST').toUpperCase();
    if (method === 'GET' || method === 'DELETE') {
      // GET/DELETE 는 본문을 보내지 않는다
    }
    return {
      method: method,
      url: url,
      headers: headers,
      body: method === 'GET' ? '' : bodyRes.text,
      missing: missing.filter(function (v, i, a) { return a.indexOf(v) === i; }),
      proxied: !!inst.proxyTemplate
    };
  }

  function b64(s) {
    try { return global.btoa(unescape(encodeURIComponent(s))); } catch (e) { return ''; }
  }
  function b64url(s) {
    return b64(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function buildRawEmail(mail) {
    var lines = [
      'To: ' + (mail.to || ''),
      'Subject: =?UTF-8?B?' + b64(mail.subject || '') + '?=',
      'MIME-Version: 1.0',
      'Content-Type: text/plain; charset=UTF-8',
      'Content-Transfer-Encoding: base64',
      '',
      b64(mail.body || '')
    ];
    return b64url(lines.join('\r\n'));
  }

  /* --------------------------------------------------------------- fetch */
  function fetchWithTimeout(url, options, ms) {
    return new Promise(function (resolve, reject) {
      var controller = new AbortController();
      var timer = setTimeout(function () {
        controller.abort();
        var e = new Error('timeout');
        e.name = 'TimeoutError';
        reject(e);
      }, ms || 12000);
      fetch(url, Object.assign({}, options, { signal: controller.signal }))
        .then(function (r) { clearTimeout(timer); resolve(r); })
        .catch(function (e) { clearTimeout(timer); reject(e); });
    });
  }

  /**
   * 실제 호출. 결과는 정직하게 구분한다.
   * kind: 'live' | 'dry' | 'blocked' | 'timeout' | 'http' | 'error'
   */
  async function execute(inst, vars, opts) {
    opts = opts || {};
    var req = buildRequest(inst, vars);
    var started = Date.now();
    var mode = opts.mode || inst.mode || 'live';

    if (mode === 'dry') {
      return {
        kind: 'dry', ok: true, sent: false, status: null, ms: 0,
        request: { method: req.method, url: req.url, headers: maskedHeaders(req.headers, inst.auth), body: req.body },
        missing: req.missing,
        message: '드라이런 — 요청만 조립했고 전송하지 않았습니다.'
      };
    }
    if (!/^https?:\/\//i.test(req.url)) {
      return {
        kind: 'error', ok: false, sent: false, status: null, ms: 0,
        request: { method: req.method, url: req.url, headers: maskedHeaders(req.headers, inst.auth), body: req.body },
        missing: req.missing,
        message: 'URL 이 http(s) 주소가 아닙니다. 커넥터 설정에서 엔드포인트를 확인하세요.'
      };
    }

    try {
      var res = await fetchWithTimeout(req.url, {
        method: req.method,
        headers: req.headers,
        body: req.body && req.method !== 'GET' ? req.body : undefined,
        mode: 'cors',
        credentials: 'omit',
        cache: 'no-store'
      }, opts.timeout || 12000);
      var text = await res.text();
      var json = null;
      try { json = JSON.parse(text); } catch (e) { json = null; }
      /* HTTP 200 이어도 본문이 실패를 말하는 API(Slack 등)를 성공으로 속이지 않는다 */
      var providerError = json && json.ok === false ? (json.error || 'API 응답 오류') : null;
      if (res.ok && providerError) {
        return {
          kind: 'api-error', ok: false, sent: true, status: res.status, statusText: res.statusText,
          ms: Date.now() - started,
          request: { method: req.method, url: req.url, headers: maskedHeaders(req.headers, inst.auth), body: req.body },
          missing: req.missing,
          response: { text: C.truncate(text, 4000), json: json },
          message: 'HTTP 200 이지만 API 가 거부했습니다 — ' + providerError
        };
      }
      return {
        kind: res.ok ? 'live' : 'http',
        ok: res.ok,
        sent: true,
        status: res.status,
        statusText: res.statusText,
        ms: Date.now() - started,
        request: { method: req.method, url: req.url, headers: maskedHeaders(req.headers, inst.auth), body: req.body },
        missing: req.missing,
        response: { text: C.truncate(text, 4000), json: json },
        message: res.ok ? 'HTTP ' + res.status + ' 응답' : 'HTTP ' + res.status + ' — ' + C.truncate(text || res.statusText, 240)
      };
    } catch (e) {
      var timedOut = e && (e.name === 'TimeoutError' || e.name === 'AbortError');
      return {
        kind: timedOut ? 'timeout' : 'blocked',
        ok: false,
        sent: false,
        status: null,
        ms: Date.now() - started,
        request: { method: req.method, url: req.url, headers: maskedHeaders(req.headers, inst.auth), body: req.body },
        missing: req.missing,
        message: timedOut
          ? '응답 시간이 초과되었습니다(12초). 엔드포인트 상태를 확인하세요.'
          : '브라우저에서 요청이 차단되었습니다. 대부분 CORS 정책 때문이며, 전송되지 않았습니다. 프록시 URL 을 지정하거나 드라이런으로 확인하세요.'
      };
    }
  }

  function connections() {
    return CATALOG.map(function (c) {
      return {
        id: c.id, name: c.name, group: c.group, accent: c.accent, cors: c.cors,
        summary: c.summary, auth: c.auth, actions: (c.actions || []).map(function (a) {
          return { id: a.id, label: a.label, method: a.method, external: a.external !== false };
        }), note: c.note || '', doc: c.doc || ''
      };
    });
  }

  Relay.connectors = {
    CATALOG: CATALOG,
    catalogById: catalogById,
    instanceFrom: instanceFrom,
    execute: execute,
    buildRequest: buildRequest,
    maskedHeaders: maskedHeaders,
    tplRender: tplRender,
    buildRawEmail: buildRawEmail,
    connections: connections,
    MASK: MASK
  };
})(window);
