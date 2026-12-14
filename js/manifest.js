/* ==========================================================================
   RELAY AX STUDIO · manifest.js
   워크플로우 ↔ relay.yaml 양방향 동기화 (선언이 곧 계약, 불일치는 fail-loud)
   ========================================================================== */
(function (global) {
  'use strict';
  var Relay = (global.Relay = global.Relay || {});
  var C = Relay.core;
  var Y = Relay.yaml;

  var HEADER = [
    'relay.yaml — RELAY AX STUDIO 워크플로우 매니페스트',
    '이 파일이 워크플로우의 정본(BOM)입니다. 화면에서 고치면 이 파일이,',
    '이 파일을 고치면 화면의 노드가 함께 바뀝니다.',
    '자격증명(API 키·토큰)은 여기에 쓰지 않습니다. 브라우저 저장소의 vault 에만 있습니다.'
  ].join('\n');

  var COMMON_KEYS = ['when', 'onFalse', 'retry', 'fallback'];
  var KNOWN_STEP_KEYS = {
    extract: ['id', 'type', 'title', 'detail', 'source', 'formats', 'connector', 'action'],
    ai: ['id', 'type', 'title', 'detail', 'model', 'prompt', 'tier'],
    connector: ['id', 'type', 'title', 'detail', 'connector', 'action', 'method', 'ask', 'external', 'payload', 'access'],
    gate: ['id', 'type', 'title', 'detail', 'ask'],
    document: ['id', 'type', 'title', 'detail', 'formats']
  };

  function toObject(wf) {
    var steps = (wf.steps || []).map(function (s) {
      var base = { id: s.id, type: s.type, title: s.title };
      if (s.detail) base.detail = s.detail;
      if (s.type === 'extract') {
        if (s.source) base.source = s.source;
        if (s.formats && s.formats.length) base.formats = s.formats.slice();
        if (s.connector) base.connector = s.connector;
        if (s.action) base.action = s.action;
      } else if (s.type === 'ai') {
        base.model = s.model || 'smart';
        if (s.prompt) base.prompt = s.prompt;
      } else if (s.type === 'connector') {
        if (s.connector) base.connector = s.connector;
        if (s.action) base.action = s.action;
        base.method = s.method || 'POST';
        if (s.ask && s.ask !== 'inherit') base.ask = s.ask;
        if (s.external) base.external = true;
        if (s.payload && Object.keys(s.payload).length) base.payload = JSON.parse(JSON.stringify(s.payload));
      } else if (s.type === 'gate') {
        base.ask = 'ask';
      } else if (s.type === 'document') {
        base.formats = (s.formats || ['docx']).slice();
      }
      /* ── 고도화 필드 (Router · Retry/Fallback · Guardrail · Tier) ── */
      if (s.when && s.when.field) {
        base.when = { field: s.when.field, op: s.when.op || '==', value: s.when.value === undefined ? '' : s.when.value };
        if (s.onFalse) base.onFalse = s.onFalse;
      }
      if (s.retry && s.retry.attempts > 1) {
        base.retry = { attempts: Number(s.retry.attempts), delay_ms: Number(s.retry.delay_ms || s.retry.delayMs || 500) };
      }
      if (s.fallback) {
        base.fallback = typeof s.fallback === 'string' ? s.fallback : JSON.parse(JSON.stringify(s.fallback));
      }
      if (s.type === 'ai' && s.tier) base.tier = s.tier;
      if (s.type === 'connector' && s.access) base.access = s.access;
      return base;
    });

    var outputs = [];
    steps.forEach(function (s) {
      if (s.type === 'document') (s.formats || []).forEach(function (f) { if (outputs.indexOf(f) < 0) outputs.push(f); });
    });

    var obj = {
      apiVersion: 'relay.ax/v1',
      package: wf.package || 'relay-workflow',
      title: wf.title || '업무 자동화',
      version: wf.version || '0.1.0',
      owner: wf.owner || '박영준',
      description: wf.description || '',
      permission: wf.permission || 'ask',
      policy: {
        default_permission: wf.permission || 'ask',
        require_approval_for: ['mail.send', 'message.post', 'api.delete', 'document.submit']
      },
      trigger: triggerObject(wf),
      limits: {
        max_tasks: Relay.flow.limitsOf(wf).maxTasks,
        max_runtime_sec: Relay.flow.limitsOf(wf).maxRuntimeSec
      },
      steps: steps,
      outputs: outputs
    };
    return obj;
  }

  function triggerObject(wf) {
    var t = wf.trigger || {};
    var out = { type: t.type || 'manual', input: t.input || '' };
    if (out.type === 'cron') {
      out.cron = t.cron || '0 9 * * 1';
    }
    if (out.type === 'webhook') {
      out.webhook = {
        path: (t.webhook && t.webhook.path) || '/hooks/relay-workflow',
        method: (t.webhook && t.webhook.method) || 'POST',
        sample: (t.webhook && t.webhook.sample) || { order_id: 'A-1029', amount: 1250000, memo: '긴급 발주 요청' }
      };
    }
    if (t.schedule_note) out.schedule_note = t.schedule_note;
    return out;
  }

  function toYaml(wf) {
    return Y.stringify(toObject(wf), { header: HEADER });
  }

  function normalizeStep(raw, index, errors, warnings) {
    var s = raw && typeof raw === 'object' ? raw : {};
    var type = String(s.type || '').trim();
    if (!Relay.planner.TYPES[type]) {
      errors.push((index + 1) + '번째 단계의 type "' + type + '" 은(는) 지원하지 않습니다. (extract·ai·connector·gate·document)');
      return null;
    }
    if (!s.title) errors.push((index + 1) + '번째 단계에 title 이 없습니다.');
    var known = (KNOWN_STEP_KEYS[type] || []).concat(COMMON_KEYS);
    Object.keys(s).forEach(function (k) {
      if (known.indexOf(k) < 0) warnings.push((index + 1) + '번째 단계(' + type + ')의 "' + k + '" 키는 알 수 없어 무시했습니다.');
    });

    var out = {
      id: s.id ? String(s.id) : 's' + (index + 1),
      type: type,
      title: String(s.title || ''),
      detail: s.detail ? String(s.detail) : '',
      ask: 'inherit'
    };
    if (type === 'extract') {
      out.source = s.source ? String(s.source) : 'attachment';
      out.formats = Array.isArray(s.formats) ? s.formats.map(String) : ['csv', 'txt', 'md', 'json'];
      if (s.connector) out.connector = String(s.connector);
      if (s.action) out.action = String(s.action);
    } else if (type === 'ai') {
      out.model = s.model ? String(s.model) : 'smart';
      out.prompt = s.prompt ? String(s.prompt) : '';
    } else if (type === 'connector') {
      if (!s.connector) errors.push((index + 1) + '번째 connector 단계에 connector 이름이 없습니다.');
      if (!s.action) errors.push((index + 1) + '번째 connector 단계에 action 이 없습니다.');
      out.connector = s.connector ? String(s.connector) : '';
      out.action = s.action ? String(s.action) : '';
      out.method = String(s.method || 'POST').toUpperCase();
      if (['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].indexOf(out.method) < 0) {
        errors.push((index + 1) + '번째 단계의 method "' + out.method + '" 은(는) 지원하지 않습니다.');
      }
      out.external = s.external === true || out.method !== 'GET';
      if (s.ask === 'ask' || s.ask === 'auto') out.ask = s.ask;
      out.payload = s.payload && typeof s.payload === 'object' ? s.payload : {};
    } else if (type === 'gate') {
      out.ask = 'ask';
    } else if (type === 'document') {
      var fmts = Array.isArray(s.formats) ? s.formats.map(String) : (s.format ? [String(s.format)] : ['docx']);
      out.formats = fmts.filter(function (f) { return ['xlsx', 'docx', 'pptx', 'minutes', 'md', 'html'].indexOf(f) >= 0; });
      if (!out.formats.length) errors.push((index + 1) + '번째 document 단계의 formats 가 비었습니다.');
    }

    /* ── 조건 분기 ── */
    if (s.when && s.when.field) {
      var allowedOps = Object.keys(Relay.flow.OPS);
      var op = String(s.when.op || '==');
      if (allowedOps.indexOf(op) < 0 && allowedOps.indexOf(op.toLowerCase()) < 0) {
        errors.push((index + 1) + '번째 단계의 조건 연산자 "' + op + '" 은(는) 지원하지 않습니다. (' + allowedOps.join('·') + ')');
      }
      out.when = { field: String(s.when.field), op: op, value: s.when.value === undefined ? '' : s.when.value };
      if (s.onFalse) {
        out.onFalse = String(s.onFalse);
        if (['skip', 'stop'].indexOf(out.onFalse) < 0) warnings.push((index + 1) + '번째 단계의 onFalse "' + out.onFalse + '" 는 단계 id 로 간주합니다.');
      } else out.onFalse = 'skip';
    }
    /* ── 재시도 / 대체 경로 ── */
    if (s.retry && typeof s.retry === 'object' && Number(s.retry.attempts) > 1) {
      out.retry = { attempts: Math.min(5, Math.max(1, Number(s.retry.attempts))), delay_ms: Number(s.retry.delay_ms || 500) };
    }
    if (s.fallback) {
      if (typeof s.fallback === 'string') {
        if (['skip', 'stop', 'draft'].indexOf(s.fallback) < 0) errors.push((index + 1) + '번째 단계의 fallback 문자열은 skip·stop·draft 중 하나여야 합니다.');
        out.fallback = s.fallback;
      } else if (typeof s.fallback === 'object' && s.fallback.connector) {
        out.fallback = { connector: String(s.fallback.connector), action: s.fallback.action ? String(s.fallback.action) : '' };
      } else {
        errors.push((index + 1) + '번째 단계의 fallback 형식이 올바르지 않습니다.');
      }
    }
    /* ── 모델 티어 · 커넥터 가드레일 ── */
    if (type === 'ai' && s.tier) {
      if (['fast', 'balanced', 'deep'].indexOf(String(s.tier)) < 0) errors.push((index + 1) + '번째 ai 단계의 tier 는 fast·balanced·deep 중 하나여야 합니다.');
      else out.tier = String(s.tier);
    }
    if (type === 'connector' && s.access) {
      if (['read', 'write'].indexOf(String(s.access)) < 0) errors.push((index + 1) + '번째 connector 단계의 access 는 read 또는 write 여야 합니다.');
      else out.access = String(s.access);
    }
    return out;
  }

  function validate(obj) {
    var errors = [];
    var warnings = [];
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
      return { ok: false, errors: ['매니페스트는 키·값 구조여야 합니다.'], warnings: warnings };
    }
    if (!obj.package) warnings.push('package 이름이 없어 "relay-workflow" 로 둡니다.');
    if (!obj.title) warnings.push('title 이 없어 "업무 자동화" 로 둡니다.');
    if (!Array.isArray(obj.steps) || !obj.steps.length) {
      errors.push('steps 는 1개 이상의 단계를 가진 목록이어야 합니다.');
    }
    var perm = String((obj.policy && obj.policy.default_permission) || obj.permission || 'ask');
    if (['ask', 'auto'].indexOf(perm) < 0) errors.push('permission 은 ask 또는 auto 여야 합니다.');

    var steps = [];
    if (Array.isArray(obj.steps)) {
      obj.steps.forEach(function (raw, i) {
        var s = normalizeStep(raw, i, errors, warnings);
        if (s) steps.push(s);
      });
    }
    var ids = {};
    steps.forEach(function (s) {
      if (ids[s.id]) errors.push('단계 id "' + s.id + '" 가 중복됩니다.');
      ids[s.id] = true;
    });
    /* onFalse 가 단계 id 를 가리키면 존재해야 한다 */
    steps.forEach(function (st) {
      if (st.onFalse && ['skip', 'stop'].indexOf(st.onFalse) < 0 && !ids[st.onFalse]) {
        errors.push('"' + st.id + '" 단계의 onFalse 가 가리키는 단계 "' + st.onFalse + '" 가 없습니다.');
      }
    });

    var trig = obj.trigger && typeof obj.trigger === 'object' ? obj.trigger : { type: 'manual', input: '' };
    var trigType = ['manual', 'webhook', 'cron'].indexOf(String(trig.type || 'manual')) >= 0 ? String(trig.type || 'manual') : 'manual';
    if (trigType === 'cron' && !Relay.flow.cronValid(trig.cron)) {
      errors.push('trigger.cron "' + (trig.cron || '') + '" 이 올바른 5필드 cron 이 아닙니다.');
    }
    var limits = obj.limits && typeof obj.limits === 'object' ? obj.limits : {};

    return {
      ok: errors.length === 0,
      errors: errors,
      warnings: warnings,
      workflow: {
        package: String(obj.package || 'relay-workflow'),
        title: String(obj.title || '업무 자동화'),
        version: String(obj.version || '0.1.0'),
        owner: String(obj.owner || '박영준'),
        description: obj.description ? String(obj.description) : '',
        permission: perm === 'auto' ? 'auto' : 'ask',
        trigger: {
          type: trigType,
          input: trig.input || '',
          cron: trig.cron || '0 9 * * 1',
          webhook: {
            path: (trig.webhook && trig.webhook.path) || '/hooks/relay-workflow',
            method: (trig.webhook && trig.webhook.method) || 'POST',
            sample: (trig.webhook && trig.webhook.sample) || {}
          }
        },
        limits: {
          maxTasks: Number(limits.max_tasks || 30),
          maxRuntimeSec: Number(limits.max_runtime_sec || 180)
        },
        steps: steps
      }
    };
  }

  /** text → {ok, workflow, errors, warnings} */
  function parse(text) {
    var obj;
    try {
      obj = Y.parse(text);
    } catch (e) {
      return { ok: false, errors: ['YAML 해석 실패: ' + e.message], warnings: [] };
    }
    var res = validate(obj);
    if (res.ok) {
      res.workflow.id = 'wf-' + Date.now().toString(36);
      res.workflow.createdAt = new Date().toISOString();
      res.workflow.kind = (function () {
        var det = Relay.planner.detect(res.workflow.description || res.workflow.title);
        return det.kind;
      })();
      res.object = obj;
    }
    return res;
  }

  function applyToWorkflow(wf, parsed) {
    var next = Object.assign({}, wf, parsed);
    next.steps = parsed.steps.map(function (s) { return Object.assign({}, s); });
    return next;
  }

  /** 워크플로우 → 실행 계획 요약 (사람이 읽는 계약서) */
  function summarize(wf) {
    var external = 0, docs = [], gates = 0;
    (wf.steps || []).forEach(function (s) {
      if (Relay.planner.isExternalStep(s) && (wf.permission === 'ask' || s.ask === 'ask')) external++;
      if (s.type === 'gate') gates++;
      if (s.type === 'document') (s.formats || []).forEach(function (f) { if (docs.indexOf(f) < 0) docs.push(f); });
    });
    return { steps: (wf.steps || []).length, approvals: gates + external, documents: docs };
  }

  Relay.manifest = {
    toObject: toObject,
    toYaml: toYaml,
    parse: parse,
    validate: validate,
    applyToWorkflow: applyToWorkflow,
    summarize: summarize,
    HEADER: HEADER
  };
})(window);
