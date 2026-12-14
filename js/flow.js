/* ==========================================================================
   RELAY AX STUDIO · flow.js
   고도화 레이어 — 조건 분기(Router) · 재시도/대체 경로 · 판단 근거 ·
   지식베이스(RAG) · Brain(회사 컨텍스트) · 커넥터 가드레일 · 실행 상한 · 스케줄
   ========================================================================== */
(function (global) {
  'use strict';
  var Relay = (global.Relay = global.Relay || {});

  var LS = {
    brain: 'relayax.brain.v1',
    kb: 'relayax.kb.v1'
  };

  function store(key, val) {
    try {
      if (val === undefined) {
        var raw = global.localStorage.getItem(key);
        return raw ? JSON.parse(raw) : null;
      }
      global.localStorage.setItem(key, JSON.stringify(val));
    } catch (e) { /* 저장 실패는 치명적이지 않다 */ }
    return null;
  }

  function getPath(obj, path) {
    if (!path) return undefined;
    var parts = String(path).replace(/^\$\.?/, '').split('.');
    var cur = obj;
    for (var i = 0; i < parts.length; i++) {
      if (cur === null || cur === undefined) return undefined;
      cur = cur[parts[i]];
    }
    return cur;
  }

  /* ------------------------------------------------------- 조건 분기 */
  var OPS = {
    '==': function (a, b) { return String(a) === String(b); },
    '!=': function (a, b) { return String(a) !== String(b); },
    '>': function (a, b) { return Number(a) > Number(b); },
    '>=': function (a, b) { return Number(a) >= Number(b); },
    '<': function (a, b) { return Number(a) < Number(b); },
    '<=': function (a, b) { return Number(a) <= Number(b); },
    'contains': function (a, b) { return String(a || '').indexOf(String(b)) >= 0; },
    'not_contains': function (a, b) { return String(a || '').indexOf(String(b)) < 0; },
    'empty': function (a) { return a === undefined || a === null || String(a).trim() === ''; },
    'not_empty': function (a) { return !(a === undefined || a === null || String(a).trim() === ''); }
  };

  /** when: {field, op, value} → {ok, left, op, right, label, missing} */
  function evalWhen(when, ctx) {
    if (!when || !when.field) return { ok: true, label: '조건 없음', missing: true };
    var left = getPath(ctx, when.field);
    var op = String(when.op || '==').toLowerCase().replace(/\s+/g, '');
    if (op === 'notcontains') op = 'not_contains';
    if (op === 'notempty') op = 'not_empty';
    var fn = OPS[op];
    if (!fn) return { ok: false, label: '알 수 없는 연산자 ' + when.op, missing: true, error: true };
    var right = when.value;
    var ok = fn(left, right);
    var showLeft = left === undefined ? '(없음)' : (typeof left === 'number' ? Relay.core.fmtNum(left, 2) : String(left));
    return {
      ok: ok,
      left: left,
      op: when.op,
      right: right,
      label: when.field + ' ' + (when.op || '==') + ' ' + (right === undefined ? '' : right) + ' → ' + (ok ? '참' : '거짓') + ' (' + showLeft + ')',
      missing: left === undefined
    };
  }

  /* ----------------------------------------------------------- cron */
  function expandField(field, min, max) {
    var out = {};
    String(field).split(',').forEach(function (part) {
      part = part.trim();
      if (!part) return;
      var m = part.match(/^(\*|\d+)(?:-(\d+))?(?:\/(\d+))?$/);
      if (!m) throw new Error('cron 필드 해석 실패: ' + part);
      var step = m[3] ? Number(m[3]) : 1;
      var start = m[1] === '*' ? min : Number(m[1]);
      var end = m[2] ? Number(m[2]) : (m[1] === '*' ? max : start);
      for (var v = start; v <= end; v += step) {
        if (v < min || v > max) throw new Error('cron 범위를 벗어났습니다: ' + v);
        out[v] = 1;
      }
    });
    return out;
  }

  function parseCron(expr) {
    var parts = String(expr || '').trim().split(/\s+/);
    if (parts.length !== 5) throw new Error('cron 은 5개 필드(분 시 일 월 요일)여야 합니다.');
    return {
      minute: expandField(parts[0], 0, 59),
      hour: expandField(parts[1], 0, 23),
      dom: expandField(parts[2], 1, 31),
      month: expandField(parts[3], 1, 12),
      dow: expandField(parts[4], 0, 6),
      domStar: parts[2] === '*',
      dowStar: parts[4] === '*'
    };
  }

  function cronValid(expr) {
    try { parseCron(expr); return true; } catch (e) { return false; }
  }

  /** 다음 실행 시각 count개 (최대 1년 앞까지 탐색) */
  function cronNext(expr, count, from) {
    var c;
    try { c = parseCron(expr); } catch (e) { return []; }
    count = count || 3;
    var d = new Date(from || Date.now());
    d.setSeconds(0, 0);
    d.setMinutes(d.getMinutes() + 1);
    var out = [];
    var limit = 366 * 24 * 60;
    for (var i = 0; i < limit && out.length < count; i++) {
      var okMin = c.minute[d.getMinutes()];
      var okHour = c.hour[d.getHours()];
      var okDom = c.dom[d.getDate()];
      var okMonth = c.month[d.getMonth() + 1];
      var okDow = c.dow[d.getDay()];
      /* 표준 cron: 일/요일 둘 다 지정 시 OR */
      var dayOk = (c.domStar || c.dowStar) ? (okDom && okDow) : (okDom || okDow);
      if (okMin && okHour && okMonth && dayOk) out.push(new Date(d.getTime()));
      d.setMinutes(d.getMinutes() + 1);
    }
    return out;
  }

  function cronLabel(expr) {
    var parts = String(expr || '').trim().split(/\s+/);
    if (parts.length !== 5) return '형식 오류';
    var wd = ['일', '월', '화', '수', '목', '금', '토'];
    var min = parts[0];
    var hour = parts[1];
    var when = '';
    if (parts[4] !== '*') {
      var days = parts[4].split(',').map(function (v) { return wd[Number(v)] || v; }).join('·');
      when = '매주 ' + days + '요일 ';
    } else if (parts[2] !== '*') {
      when = '매월 ' + parts[2] + '일 ';
    } else when = '매일 ';
    return when + (hour.indexOf('*') >= 0 ? '매시 ' : Relay.core.pad2(Number(hour)) + '시 ') +
      (min.indexOf('*') >= 0 ? '매분' : Relay.core.pad2(Number(min)) + '분');
  }

  /* ------------------------------------------------------- 지식베이스 */
  function loadKb() {
    var list = store(LS.kb);
    return Array.isArray(list) ? list : [];
  }

  function saveKb(list) {
    store(LS.kb, list);
  }

  function chunkText(name, text) {
    var chunks = [];
    var lines = String(text || '').split(/\r?\n/);
    var heading = '';
    var buf = [];
    function flush() {
      if (!buf.length) return;
      var body = buf.join('\n').trim();
      if (body) {
        /* 너무 긴 문단은 400자 단위로 자른다 */
        for (var i = 0; i < body.length; i += 420) {
          chunks.push({ h: heading, t: body.slice(i, i + 420) });
        }
      }
      buf = [];
    }
    lines.forEach(function (line) {
      var h = line.match(/^#{1,4}\s*(.+)$/);
      if (h) { flush(); heading = h[1].trim(); return; }
      if (!line.trim()) { flush(); return; }
      buf.push(line);
    });
    flush();
    if (!chunks.length) chunks.push({ h: '', t: String(text).slice(0, 420) });
    return chunks.slice(0, 400);
  }

  function addKbDoc(doc) {
    var list = loadKb();
    var existing = list.filter(function (d) { return d.name === doc.name; })[0];
    var entry = {
      id: existing ? existing.id : 'kb-' + Date.now().toString(36),
      name: doc.name,
      ext: doc.ext,
      size: doc.size || String(doc.text || '').length,
      addedAt: new Date().toISOString(),
      chars: String(doc.text || '').length,
      chunks: chunkText(doc.name, doc.text)
    };
    if (existing) list[list.indexOf(existing)] = entry;
    else list.unshift(entry);
    var total = list.reduce(function (a, d) { return a + d.chars; }, 0);
    if (total > 600000) return { ok: false, message: '지식베이스 용량(60만 자)을 넘습니다. 오래된 문서를 지워 주세요.' };
    saveKb(list);
    return { ok: true, entry: entry, total: total };
  }

  function removeKbDoc(id) {
    saveKb(loadKb().filter(function (d) { return d.id !== id; }));
  }

  function kbStats() {
    var list = loadKb();
    return {
      docs: list.length,
      chunks: list.reduce(function (a, d) { return a + d.chunks.length; }, 0),
      chars: list.reduce(function (a, d) { return a + d.chars; }, 0)
    };
  }

  var STOP = { '그리고': 1, '그러나': 1, '있는': 1, '있습니다': 1, '합니다': 1, '해서': 1, '으로': 1, '에서': 1, '까지': 1, '부터': 1, '대한': 1, '위한': 1, 'the': 1, 'and': 1, 'for': 1, 'with': 1, 'this': 1 };

  function terms(text) {
    var out = {};
    String(text || '').toLowerCase().split(/[^0-9a-z가-힣]+/).forEach(function (w) {
      if (w.length < 2 || STOP[w]) return;
      out[w] = 1;
      /* 한글은 2-gram 보조 색인 (조사 변화 대응) */
      if (/[가-힣]/.test(w) && w.length >= 3) {
        for (var i = 0; i + 2 <= w.length; i++) out[w.slice(i, i + 2)] = 1;
      }
    });
    return Object.keys(out);
  }

  /** 질의 → 상위 근거 조각 [{doc, heading, text, score}] */
  function kbSearch(query, topN) {
    var list = loadKb();
    if (!list.length) return [];
    var qs = terms(query);
    if (!qs.length) return [];
    var all = [];
    list.forEach(function (doc) {
      doc.chunks.forEach(function (ch) {
        all.push({ doc: doc, ch: ch });
      });
    });
    var df = {};
    all.forEach(function (item) {
      var t = (item.ch.t + ' ' + (item.ch.h || '')).toLowerCase();
      qs.forEach(function (q) { if (t.indexOf(q) >= 0) df[q] = (df[q] || 0) + 1; });
    });
    var N = all.length;
    var scored = all.map(function (item) {
      var body = (item.ch.t || '').toLowerCase();
      var head = (item.ch.h || '').toLowerCase();
      var score = 0;
      qs.forEach(function (q) {
        var w = Math.log(1 + N / (1 + (df[q] || 0)));
        if (head.indexOf(q) >= 0) score += 2.2 * w;
        var idx = body.indexOf(q);
        var hits = 0;
        while (idx >= 0 && hits < 6) { hits++; idx = body.indexOf(q, idx + q.length); }
        score += hits * w;
      });
      return { doc: item.doc, heading: item.ch.h, text: item.ch.t, score: score };
    }).filter(function (x) { return x.score > 0; })
      .sort(function (a, b) { return b.score - a.score; });
    return scored.slice(0, topN || 3).map(function (x) {
      return {
        doc: x.doc.name, heading: x.heading, text: x.text, score: Math.round(x.score * 10) / 10
      };
    });
  }

  function isKbDocName(name) {
    return loadKb().some(function (d) { return d.name === name; });
  }

  /* ------------------------------------------------------------ Brain */
  var DEFAULT_BRAIN = {
    company: '',
    department: '',
    author: '박영준',
    signature: '박영준 드림',
    tone: '정중',
    channel: '#업무-공유',
    notes: ''
  };

  function getBrain() {
    return Object.assign({}, DEFAULT_BRAIN, store(LS.brain) || {});
  }
  function setBrain(b) {
    var next = Object.assign({}, DEFAULT_BRAIN, b || {});
    store(LS.brain, next);
    return next;
  }

  var TONE_HINT = {
    '정중': '정중하고 명확한 존댓말로 씁니다.',
    '간결': '짧은 문장으로 핵심만 씁니다. 인사말은 한 줄로 줄입니다.',
    '격식': '격식 있는 보고 문체로 씁니다. 감탄·구어 표현을 쓰지 않습니다.',
    '친근': '부드럽고 친근한 존댓말로 씁니다.'
  };

  function toneHint(tone) {
    return TONE_HINT[tone] || TONE_HINT['정중'];
  }

  /* ------------------------------------------------------- 가드레일 */
  var READ_METHODS = { GET: 1, HEAD: 1, OPTIONS: 1 };

  /** 인스턴스의 access('read'|'write') 와 요청 method 로 허용 여부 판단 */
  function guardrail(inst, method) {
    var access = (inst && inst.access) || 'write';
    var m = String(method || 'POST').toUpperCase();
    var isWrite = !READ_METHODS[m];
    if (access === 'read' && isWrite) {
      return {
        allowed: false,
        reason: '가드레일: 「' + (inst.name || inst.id) + '」 커넥터는 읽기 전용입니다. ' + m + ' 쓰기/발송이 차단되었습니다.',
        code: 'read_only'
      };
    }
    return { allowed: true, reason: '가드레일 통과 (' + (access === 'read' ? '읽기 전용' : '읽기+쓰기') + ' · ' + m + ')' };
  }

  /* ------------------------------------------------------- 실행 상한 */
  function limitsOf(wf) {
    var l = (wf && wf.limits) || {};
    return {
      maxTasks: Number(l.max_tasks || l.maxTasks || 30),
      maxRuntimeSec: Number(l.max_runtime_sec || l.maxRuntimeSec || 180),
      maxSteps: Number(l.max_steps || l.maxSteps || 40)
    };
  }

  /* ------------------------------------------------------ 판단 근거 */
  function makeReasoning(o) {
    return {
      ts: o.ts || new Date().toISOString(),
      title: o.title || '',
      chose: o.chose || '',
      why: (o.why || []).filter(Boolean),
      alternatives: o.alternatives || [],
      facts: o.facts || null
    };
  }

  function reasoningLines(r) {
    if (!r) return [];
    return [].concat(r.why || []);
  }

  /* -------------------------------------------------------- 웹훅 페이로드 */
  function parsePayload(text) {
    var t = String(text || '').trim();
    if (!t) return { ok: true, value: {} };
    try {
      return { ok: true, value: JSON.parse(t) };
    } catch (e) {
      return { ok: false, message: 'JSON 을 해석할 수 없습니다: ' + e.message, value: null };
    }
  }

  /* ---------------------------------------------------- 모델 티어 */
  var TIERS = {
    fast: { label: '빠름', desc: '핵심만 · 저비용', openai: 'gpt-4o-mini', anthropic: 'claude-3-5-haiku-latest', bullets: 3, sections: 4 },
    balanced: { label: '균형', desc: '기본값 · 품질/비용 균형', openai: 'gpt-4o-mini', anthropic: 'claude-sonnet-4-20250514', bullets: 5, sections: 6 },
    deep: { label: '정밀', desc: '긴 문맥 · 상세 분석', openai: 'gpt-4o', anthropic: 'claude-sonnet-4-20250514', bullets: 8, sections: 8 }
  };

  function tierOf(step) {
    return TIERS[(step && step.tier) || 'balanced'] || TIERS.balanced;
  }

  Relay.flow = {
    getPath: getPath,
    evalWhen: evalWhen,
    OPS: OPS,
    parseCron: parseCron,
    cronValid: cronValid,
    cronNext: cronNext,
    cronLabel: cronLabel,
    loadKb: loadKb,
    addKbDoc: addKbDoc,
    removeKbDoc: removeKbDoc,
    kbStats: kbStats,
    kbSearch: kbSearch,
    chunkText: chunkText,
    isKbDocName: isKbDocName,
    getBrain: getBrain,
    setBrain: setBrain,
    toneHint: toneHint,
    guardrail: guardrail,
    limitsOf: limitsOf,
    makeReasoning: makeReasoning,
    reasoningLines: reasoningLines,
    parsePayload: parsePayload,
    TIERS: TIERS,
    tierOf: tierOf
  };
})(window);
