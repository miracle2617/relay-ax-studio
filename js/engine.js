/* ==========================================================================
   RELAY AX STUDIO · engine.js
   듀얼 실행 엔진
   ① 스마트 내장 엔진(키 불필요) — 첨부 파일 실제 파싱·계산·구조화
   ② Live AI(BYOK) — OpenAI / Anthropic / OpenAI 호환, 오류는 상태·원인까지 표면화
   ========================================================================== */
(function (global) {
  'use strict';
  var Relay = (global.Relay = global.Relay || {});
  var C = Relay.core;

  /* --------------------------------------------------------------- files */
  function parseAttachment(file) {
    var ext = String(file.ext || '').toLowerCase().replace('.', '');
    var text = String(file.text || '');
    var out = { name: file.name, ext: ext, size: file.size || text.length, text: text, table: null, notes: [] };
    if (file.preTables && file.preTables.length) {
      out.tables = file.preTables.slice();
      out.table = file.preTables.slice().sort(function (a, b) { return b.rows.length - a.rows.length; })[0];
      return out;
    }

    if (ext === 'csv' || ext === 'tsv' || ext === 'txt' || ext === 'md') {
      var looksTabular = ext === 'csv' || ext === 'tsv';
      if (!looksTabular && text) {
        var firstLines = text.split('\n').slice(0, 5).join('\n');
        var delim = C.detectDelimiter(firstLines);
        var counts = firstLines.split('\n').slice(0, 4).map(function (l) { return l.split(delim).length; });
        looksTabular = counts.length >= 2 && counts[0] >= 3 && counts.every(function (c) { return c === counts[0]; });
      }
      if (looksTabular) {
        var rows = C.parseDelimited(text, C.detectDelimiter(text));
        if (rows.length >= 2) {
          out.table = { name: file.name, headers: rows[0].map(function (h, i) { return String(h).trim() || ('열' + (i + 1)); }), rows: rows.slice(1) };
        }
      }
      if (!out.table) {
        out.notes = text.split(/\n+/).map(function (l) { return l.trim(); }).filter(Boolean);
      }
    } else if (ext === 'json') {
      try {
        var data = JSON.parse(text);
        var arr = Array.isArray(data) ? data : (Array.isArray(data.items) ? data.items : (Array.isArray(data.data) ? data.data : null));
        if (arr && arr.length && typeof arr[0] === 'object') {
          var keys = [];
          arr.slice(0, 50).forEach(function (o) {
            Object.keys(o || {}).forEach(function (k) { if (keys.indexOf(k) < 0 && keys.length < 14) keys.push(k); });
          });
          out.table = {
            name: file.name,
            headers: keys,
            rows: arr.map(function (o) {
              return keys.map(function (k) {
                var v = o ? o[k] : '';
                if (v && typeof v === 'object') return JSON.stringify(v).slice(0, 120);
                return v === null || v === undefined ? '' : String(v);
              });
            })
          };
        } else {
          out.notes = [JSON.stringify(data, null, 2)];
        }
      } catch (e) {
        out.notes = text.split(/\n+/).filter(Boolean);
      }
    }
    return out;
  }

  function profileTable(table) {
    var rows = table.rows || [];
    var headers = table.headers || [];
    var cols = headers.map(function (h, ci) {
      var values = rows.map(function (r) { return r[ci]; });
      var nonEmpty = values.filter(function (v) { return v !== '' && v !== null && v !== undefined; });
      var nums = nonEmpty.map(C.toNumber).filter(function (v) { return v !== null; });
      var dates = nonEmpty.filter(C.isDateLike);
      var unique = {};
      nonEmpty.forEach(function (v) { unique[String(v).trim()] = 1; });
      var type = 'text';
      if (nonEmpty.length && nums.length / nonEmpty.length >= 0.7) type = 'number';
      else if (nonEmpty.length && dates.length / nonEmpty.length >= 0.7) type = 'date';
      var stats = null;
      if (type === 'number' && nums.length) {
        var sum = nums.reduce(function (a, b) { return a + b; }, 0);
        stats = {
          count: nums.length, sum: sum, avg: sum / nums.length,
          min: Math.min.apply(null, nums), max: Math.max.apply(null, nums)
        };
      }
      return { index: ci, label: String(h), type: type, unique: Object.keys(unique).length, stats: stats, missing: values.length - nonEmpty.length };
    });
    return { cols: cols, rowCount: rows.length, numeric: cols.filter(function (c) { return c.type === 'number'; }), dateCol: cols.filter(function (c) { return c.type === 'date'; })[0] || null, textCols: cols.filter(function (c) { return c.type === 'text'; }) };
  }

  function groupBy(table, keyIdx, valueIdx) {
    var map = {};
    (table.rows || []).forEach(function (r) {
      var k = String(r[keyIdx] === undefined || r[keyIdx] === '' ? '(미지정)' : r[keyIdx]).trim();
      var v = C.toNumber(r[valueIdx]);
      if (!map[k]) map[k] = { key: k, sum: 0, count: 0 };
      map[k].sum += v || 0;
      map[k].count += 1;
    });
    return Object.keys(map).map(function (k) { return map[k]; }).sort(function (a, b) { return b.sum - a.sum; });
  }

  function monthlySeries(table, dateIdx, valueIdx) {
    var map = {};
    (table.rows || []).forEach(function (r) {
      var mk = C.monthKey(r[dateIdx]);
      if (!mk) return;
      var v = C.toNumber(r[valueIdx]) || 0;
      map[mk] = (map[mk] || 0) + v;
    });
    return Object.keys(map).sort().map(function (k) { return { month: k, value: map[k] }; });
  }

  function detectValueCol(table, profile) {
    var best = null;
    profile.numeric.forEach(function (c) {
      var label = c.label.toLowerCase();
      var bonus = /매출|금액|총액|합계|판매|수량|비용|단가|재고|amount|total|price|qty|revenue|sales/.test(label) ? 1e12 : 0;
      var score = bonus + Math.abs(c.stats.sum);
      if (!best || score > best.score) best = { col: c, score: score };
    });
    return best ? best.col : null;
  }

  function won(v) {
    if (v === null || v === undefined || isNaN(v)) return '—';
    return C.fmtNum(Math.round(v)) + '원';
  }

  /* ------------------------------------------------------------- actions */
  function suggestedActions(wf) {
    var out = [];
    (wf.steps || []).forEach(function (s) {
      if (s.type === 'connector' && (s.external || String(s.method).toUpperCase() !== 'GET')) {
        out.push({ task: s.title + ' — 발송 내용 확인 후 허락', owner: '박영준', due: '오늘', status: '승인 대기' });
      } else if (s.type === 'gate') {
        out.push({ task: s.title + ' — 승인 카드 검토', owner: '박영준', due: '오늘', status: '승인 대기' });
      } else if (s.type === 'document') {
        out.push({ task: '산출물(' + (s.formats || []).join('·').toUpperCase() + ') 수치 검토', owner: '박영준', due: '오늘', status: '대기' });
      }
    });
    return out.slice(0, 8);
  }

  /* ---------------------------------------------------------- smart: data */
  function buildDataReport(ctx) {
    var wf = ctx.workflow;
    var files = ctx.files || [];
    var tables = files.filter(function (f) { return f.table; });
    var notes = files.filter(function (f) { return !f.table && f.notes.length; });
    var today = new Date();

    var sourceLabel = tables.length ? tables.map(function (t) { return t.name; }).join(', ') : (files.length ? files.map(function (f) { return f.name; }).join(', ') : '첨부 없음(워크플로우 메타데이터만)');

    var report = {
      typeLabel: '업무 자동화 산출물',
      title: wf.title || '업무 보고서',
      subtitle: wf.description || '첨부 데이터를 실제로 계산한 결과입니다.',
      date: C.fmtKoreanDate(today),
      meta: { author: wf.owner || '박영준', department: '', docNo: 'RELAY-' + C.fmtDate(today).replace(/-/g, '') + '-01', version: 'v1.0', distribute: '내부' },
      sourceLabel: sourceLabel,
      kpis: [],
      sections: [],
      actions: [],
      sheets: [],
      sources: [],
      summaryPoints: []
    };

    if (!tables.length) {
      return buildEmptyDataReport(ctx, report, notes);
    }

    /* 파일 → 표 평탄화 (엑셀은 시트마다 표 하나) */
    var entries = [];
    files.forEach(function (f) {
      var list = f.tables && f.tables.length ? f.tables : (f.table ? [f.table] : []);
      list.forEach(function (t) { entries.push({ file: f, table: t, profile: profileTable(t) }); });
    });
    var withNumbers = entries.filter(function (e) { return e.profile.numeric.length > 0; });
    var primaryEntry = (withNumbers.length ? withNumbers : entries).slice().sort(function (a, b) {
      var sa = a.profile.numeric.length * 1000 + a.table.rows.length + (a.file.ext === 'xlsx' ? 1 : 0);
      var sb = b.profile.numeric.length * 1000 + b.table.rows.length + (b.file.ext === 'xlsx' ? 1 : 0);
      return sb - sa;
    })[0];
    var primaryFile = primaryEntry.file;
    var primary = primaryEntry.table;
    var profile = primaryEntry.profile;
    var valueCol = detectValueCol(primary, profile);
    var categoryCol = profile.textCols.filter(function (c) { return c.unique >= 2 && c.unique <= 25; })[0] || null;
    var dateCol = profile.dateCol;

    var stats = valueCol ? valueCol.stats : null;
    var groups = categoryCol && valueCol ? groupBy(primary, categoryCol.index, valueCol.index) : [];
    var monthly = dateCol && valueCol ? monthlySeries(primary, dateCol.index, valueCol.index) : [];
    var growth = null;
    if (monthly.length >= 2) {
      var last = monthly[monthly.length - 1].value, prev = monthly[monthly.length - 2].value;
      if (prev) growth = (last - prev) / Math.abs(prev);
    }

    report.subtitle = primaryFile.name + ' · ' + C.fmtNum(primary.rows.length) + '행 × ' + C.fmtNum(primary.headers.length) + '열' +
      (stats ? ' · ' + valueCol.label + ' 합계 ' + won(stats.sum) : '');
    var leadBits = [];
    if (stats) leadBits.push(valueCol.label + ' 합계는 ' + won(stats.sum) + '(' + C.fmtNum(stats.count) + '건)');
    if (groups.length) leadBits.push('가장 큰 ' + categoryCol.label + '은 ' + groups[0].key + '으로 전체의 ' + C.fmtPct(groups[0].sum / (groups.reduce(function (a, g) { return a + g.sum; }, 0) || 1)));
    if (growth !== null) leadBits.push('직전 구간 대비 ' + (growth >= 0 ? '+' : '') + C.fmtPct(growth) + ' 변동');
    report.lead = leadBits.length
      ? leadBits.join('. ') + '. 모든 수치는 첨부 데이터에서 직접 계산했습니다.'
      : '첨부 데이터에서 숫자 열을 찾지 못해 정성적 정리만 수행했습니다.';

    report.kpis = [
      { label: valueCol ? '총 ' + valueCol.label : '데이터 행', value: stats ? won(stats.sum) : C.fmtNum(primary.rows.length) + '행', note: stats ? C.fmtNum(stats.count) + '건 합계' : '숫자 열 없음' },
      { label: '평균', value: stats ? won(stats.avg) : '—', note: stats ? '건당 평균' : '' },
      { label: '최대 ' + (valueCol ? valueCol.label : '값'), value: stats ? won(stats.max) : '—', note: stats ? '단일 최대' : '' },
      { label: '기간 성장률', value: growth === null ? '—' : (growth >= 0 ? '+' : '') + C.fmtPct(growth), note: monthly.length >= 2 ? monthly[monthly.length - 1].month + ' vs ' + monthly[monthly.length - 2].month : '날짜 열 없음' }
    ];

    /* 01 데이터 개요 */
    report.sections.push({
      heading: '데이터 개요',
      lead: files.length + '개 파일을 읽었습니다. ' + (primaryFile.name || '표') + ' 기준 ' + C.fmtNum(primary.rows.length) + '행 × ' +
        C.fmtNum(primary.headers.length) + '열, 숫자 열 ' + profile.numeric.length + '개를 확인했습니다.',
      bullets: [
        '숫자 열: ' + (profile.numeric.length ? profile.numeric.map(function (c) { return c.label; }).join(', ') : '없음'),
        '기준 열: ' + (categoryCol ? categoryCol.label + ' (' + categoryCol.unique + '종)' : '없음') + (dateCol ? ' · 날짜 열: ' + dateCol.label : ''),
        '빈 값: ' + C.fmtNum(profile.cols.reduce(function (a, c) { return a + c.missing; }, 0)) + '칸 (수치 계산에서 제외)'
      ],
      table: {
        cols: ['파일', '형식', '행', '열', '숫자 열'],
        rows: files.map(function (f) {
          var p = f.table ? profileTable(f.table) : null;
          var label = f.name + (f.tables && f.tables.length > 1 ? ' (시트 ' + f.tables.length + ')' : '');
          return [label, '.' + f.ext, p ? C.fmtNum(p.rowCount) : '—', p ? C.fmtNum(p.cols.length) : '—', p ? C.fmtNum(p.numeric.length) : '—'];
        }),
        weights: [4, 1.2, 1, 1, 1.4],
        aligns: ['l', 'l', 'r', 'r', 'r']
      }
    });

    /* 02 핵심 수치 */
    if (stats) {
      report.sections.push({
        heading: '핵심 수치',
        lead: valueCol.label + ' 열을 기준으로 계산했습니다. 모든 값은 첨부 데이터에서 직접 집계한 결과입니다.',
        table: {
          cols: ['지표', '값', '산출식'],
          rows: [
            ['합계', won(stats.sum), 'SUM(' + valueCol.label + ')'],
            ['평균', won(stats.avg), 'AVERAGE(' + valueCol.label + ')'],
            ['최소', won(stats.min), 'MIN(' + valueCol.label + ')'],
            ['최대', won(stats.max), 'MAX(' + valueCol.label + ')'],
            ['건수', C.fmtNum(stats.count) + '건', 'COUNT(' + valueCol.label + ')']
          ],
          weights: [2, 3, 4],
          aligns: ['l', 'r', 'l']
        },
        note: 'Excel 산출물의 합계 행은 같은 범위를 참조하는 실제 수식으로 들어 있습니다.'
      });
    }

    /* 03 항목별 집계 */
    if (groups.length) {
      var total = groups.reduce(function (a, g) { return a + g.sum; }, 0);
      report.sections.push({
        heading: categoryCol.label + '별 집계',
        lead: '상위 ' + Math.min(8, groups.length) + '개 항목이 전체의 ' +
          C.fmtPct(groups.slice(0, Math.min(8, groups.length)).reduce(function (a, g) { return a + g.sum; }, 0) / (total || 1)) + '를 차지합니다.',
        table: {
          cols: [categoryCol.label, '합계', '비중', '건수'],
          rows: groups.slice(0, 12).map(function (g) {
            return [g.key, won(g.sum), C.fmtPct(g.sum / (total || 1)), C.fmtNum(g.count) + '건'];
          }).concat([['합계', won(total), '100.0%', C.fmtNum(groups.reduce(function (a, g) { return a + g.count; }, 0)) + '건']]),
          weights: [3, 2.4, 1.4, 1.2],
          aligns: ['l', 'r', 'r', 'r']
        }
      });
    }

    /* 04 추이 */
    if (monthly.length) {
      report.sections.push({
        heading: '기간 추이',
        lead: monthly.length + '개 구간의 합계입니다' + (growth === null ? '.' : '. 직전 구간 대비 ' + (growth >= 0 ? '+' : '') + C.fmtPct(growth) + ' 변동했습니다.'),
        table: {
          cols: ['기간', valueCol.label + ' 합계', '전기 대비'],
          rows: monthly.map(function (m, i) {
            var prev = i > 0 ? monthly[i - 1].value : null;
            var chg = prev ? (m.value - prev) / Math.abs(prev) : null;
            return [m.month, won(m.value), chg === null ? '—' : (chg >= 0 ? '+' : '') + C.fmtPct(chg)];
          }),
          weights: [2, 3, 2],
          aligns: ['l', 'r', 'r']
        }
      });
    }

    /* 05 인사이트 (계산된 사실만) */
    var insights = [];
    if (groups.length) {
      insights.push('가장 큰 ' + categoryCol.label + '은(는) ' + groups[0].key + '으로 ' + won(groups[0].sum) + ', 전체의 ' + C.fmtPct(groups[0].sum / (total || 1)) + '입니다.');
      if (groups.length > 1) insights.push('2위 ' + groups[1].key + '(' + won(groups[1].sum) + ')와는 ' + won(groups[0].sum - groups[1].sum) + ' 차이입니다.');
    }
    if (growth !== null) insights.push('직전 구간 대비 ' + (growth >= 0 ? '증가' : '감소') + '폭은 ' + C.fmtPct(Math.abs(growth)) + '입니다.');
    if (stats) insights.push('건당 평균은 ' + won(stats.avg) + '이고, 최대 건은 평균의 ' + (stats.avg ? (stats.max / stats.avg).toFixed(1) : '—') + '배입니다.');
    if (!insights.length) insights.push('수치를 계산할 숫자 열이 없어 정성적 정리만 수행했습니다.');
    report.sections.push({ heading: '인사이트', lead: '아래 문장은 모두 위 계산값에서 바로 나온 사실입니다.', bullets: insights.slice(0, 5) });
    report.summaryPoints = insights.slice(0, 3);

    /* 실행 계획 */
    report.actions = suggestedActions(wf);

    /* 시트 */
    var dataCols = primary.headers.map(function (h, i) {
      var col = profile.cols[i];
      return {
        label: h,
        type: col.type === 'number' ? 'number' : col.type === 'date' ? 'date' : 'text',
        width: Math.min(28, Math.max(10, String(h).length * 2 + 4))
      };
    });
    report.sheets.push({
      name: '데이터',
      title: wf.title + ' · 원본 데이터',
      subtitle: primaryFile.name + ' · ' + C.fmtNum(primary.rows.length) + '행',
      note: '아래 합계 행은 SUM/AVERAGE 실제 수식입니다.',
      cols: dataCols,
      rows: primary.rows.slice(0, 3000).map(function (r) {
        return dataCols.map(function (c, i) {
          var v = r[i];
          if (c.type === 'number') { var n = C.toNumber(v); return n === null ? v : n; }
          if (c.type === 'date') { var d = C.parseDate(v); return d ? C.fmtDate(d) : v; }
          return v === undefined || v === null ? '' : v;
        });
      })
    });
    /* 원본 파일의 '집계/월별' 같은 파생 시트는 우리가 새로 만들므로 중복을 피한다 */
    var OWN_SHEETS = { '집계': 1, '항목별': 1, '월별': 1, '액션': 1, '요약': 1, '데이터': 1, '실행계획': 1, '회의록': 1, '액션아이템': 1 };
    var extras = entries.filter(function (e) {
      return e.table !== primary && !OWN_SHEETS[String(e.table.name || '').trim()];
    }).slice(0, 3);
    extras.forEach(function (e) {
      var pr = e.profile;
      var cols = e.table.headers.map(function (h, i) {
        var col = pr.cols[i];
        return {
          label: h,
          type: col.type === 'number' ? 'number' : col.type === 'date' ? 'date' : 'text',
          width: Math.min(26, Math.max(10, String(h).length * 2 + 4))
        };
      });
      report.sheets.push({
        name: (e.table.name || '시트'),
        title: primaryFile.name + ' · ' + (e.table.name || '시트'),
        subtitle: C.fmtNum(e.table.rows.length) + '행',
        cols: cols,
        rows: e.table.rows.slice(0, 3000).map(function (r) {
          return cols.map(function (c, i) {
            var v = r[i];
            if (c.type === 'number') { var n = C.toNumber(v); return n === null ? v : n; }
            if (c.type === 'date') { var d = C.parseDate(v); return d ? C.fmtDate(d) : v; }
            return v === undefined || v === null ? '' : v;
          });
        })
      });
    });
    report.sheets.push({
      name: '집계',
      title: '지표 요약',
      subtitle: '첨부 데이터에서 직접 계산',
      cols: [{ label: '구분', type: 'text', width: 18 }, { label: '값', type: 'number', width: 18 }, { label: '비고', type: 'text', width: 30 }],
      rows: (stats ? [
        ['합계', Math.round(stats.sum), valueCol.label],
        ['평균', Math.round(stats.avg), valueCol.label],
        ['최소', Math.round(stats.min), valueCol.label],
        ['최대', Math.round(stats.max), valueCol.label]
      ] : []).concat(groups.slice(0, 20).map(function (g) { return [categoryCol.label + ' · ' + g.key, Math.round(g.sum), C.fmtNum(g.count) + '건']; })),
      totals: false
    });
    if (groups.length) {
      report.sheets.push({
        name: '항목별',
        title: categoryCol.label + '별 집계',
        cols: [{ label: categoryCol.label, type: 'text', width: 22 }, { label: '합계', type: 'number', width: 16 }, { label: '건수', type: 'number', width: 10 }],
        rows: groups.map(function (g) { return [g.key, Math.round(g.sum), g.count]; })
      });
    }
    if (monthly.length) {
      report.sheets.push({
        name: '월별',
        title: '기간별 합계',
        cols: [{ label: '기간', type: 'text', width: 14 }, { label: valueCol.label, type: 'number', width: 18 }],
        rows: monthly.map(function (m) { return [m.month, Math.round(m.value)]; })
      });
    }
    report.sheets.push({
      name: '액션',
      title: '실행 항목',
      cols: [{ label: 'No', type: 'text', width: 6 }, { label: '할 일', type: 'text', width: 46 }, { label: '담당', type: 'text', width: 12 }, { label: '기한', type: 'text', width: 12 }, { label: '상태', type: 'text', width: 12 }],
      rows: report.actions.map(function (a, i) { return [String(i + 1), a.task, a.owner, a.due, a.status]; })
    });

    report.sources = files.map(function (f) {
      return f.name + (f.tables && f.tables.length > 1 ? ' (' + f.tables.length + '시트)' : '') + ' (' + C.bytesToSize(f.size) + ')';
    });
    return report;
  }

  function buildEmptyDataReport(ctx, report, notes) {
    var wf = ctx.workflow;
    var today = new Date();
    report.sections.push({
      heading: '실행 조건',
      lead: '수치를 계산할 표 데이터가 첨부되지 않았습니다. 스마트 엔진은 없는 숫자를 만들지 않습니다.',
      bullets: [
        '첨부 가능 형식: .csv · .tsv · .txt · .md · .json',
        '파일을 올리면 합계·평균·성장률·항목 비중을 실제로 계산합니다.',
        '또는 커넥터 허브에서 API/메일을 조회해 데이터를 가져오도록 단계를 바꿀 수 있습니다.'
      ],
      note: '이 문서는 워크플로우 구조만 담은 초안입니다.'
    });
    if (notes.length) {
      var lines = [];
      notes.forEach(function (f) { f.notes.slice(0, 30).forEach(function (l) { lines.push(l); }); });
      report.sections.push({
        heading: '첨부 메모 정리',
        lead: notes.map(function (f) { return f.name; }).join(', ') + ' 에서 ' + lines.length + '줄을 읽었습니다.',
        bullets: lines.slice(0, 8).map(function (l) { return C.truncate(l, 160); })
      });
    }
    report.kpis = [
      { label: '워크플로우 단계', value: C.fmtNum((wf.steps || []).length) + '단계', note: 'relay.yaml 기준' },
      { label: '승인 필요', value: C.fmtNum((wf.steps || []).filter(function (s) { return s.type === 'gate' || (s.type === 'connector' && s.ask === 'ask'); }).length) + '개', note: '먼저 묻기 기준' },
      { label: '첨부 파일', value: C.fmtNum((ctx.files || []).length) + '개', note: '표 데이터 없음' },
      { label: '엔진', value: '스마트', note: 'API 키 불필요' }
    ];
    report.actions = suggestedActions(wf);
    report.sheets.push({
      name: '실행계획',
      title: '실행 항목',
      cols: [{ label: 'No', type: 'text', width: 6 }, { label: '할 일', type: 'text', width: 46 }, { label: '담당', type: 'text', width: 12 }, { label: '기한', type: 'text', width: 12 }, { label: '상태', type: 'text', width: 12 }],
      rows: report.actions.map(function (a, i) { return [String(i + 1), a.task, a.owner, a.due, a.status]; })
    });
    return report;
  }

  /* ------------------------------------------------------ smart: minutes */
  var ACTION_HINT = /(하기로|할 것|액션|action|까지|담당|준비|진행|확인 필요|공유 예정|요청)/i;
  var DECISION_HINT = /(결정|확정|합의|승인|채택|보류|반려|로 한다|로 확정)/;

  function dueFrom(text) {
    var m = text.match(/(\d{4}[-./]\d{1,2}[-./]\d{1,2})/);
    if (m) return C.fmtDate(C.parseDate(m[1]));
    m = text.match(/(\d{1,2})\s*[/월]\s*(\d{1,2})\s*일?/);
    if (m) return (new Date().getFullYear()) + '-' + C.pad2(Number(m[1])) + '-' + C.pad2(Number(m[2]));
    if (/다음\s*주|차주/.test(text)) {
      var d = new Date(); d.setDate(d.getDate() + 7);
      return C.fmtDate(d) + ' (차주)';
    }
    if (/이번\s*주|금주/.test(text)) return C.fmtDate(new Date()) + ' (금주)';
    if (/오늘|당일/.test(text)) return C.fmtDate(new Date());
    if (/내일/.test(text)) { var t = new Date(); t.setDate(t.getDate() + 1); return C.fmtDate(t); }
    return '—';
  }

  function ownerFrom(text, attendees) {
    var m = text.match(/@([가-힣A-Za-z]{2,10})/);
    if (m) return m[1];
    m = text.match(/(?:담당|owner)\s*[:：]?\s*([가-힣]{2,4})/i);
    if (m) return m[1];
    m = text.match(/^([가-힣]{2,4})\s*[:：]/);
    if (m) return m[1];
    for (var i = 0; i < attendees.length; i++) {
      if (text.indexOf(attendees[i]) >= 0) return attendees[i];
    }
    return '—';
  }

  function buildMinutesReport(ctx) {
    var wf = ctx.workflow;
    var files = ctx.files || [];
    var text = files.map(function (f) { return f.text; }).join('\n') || wf.trigger.input || '';
    var lines = text.split(/\n+/).map(function (l) { return l.trim(); }).filter(Boolean);
    var today = new Date();

    var attendees = [];
    lines.forEach(function (l) {
      if (/참석|참여|attend|배석/i.test(l) && l.length < 200) {
        var body = l.replace(/^.*?(참석자?|참여자?|attendees?)\s*[:：]?/i, '');
        body.split(/[,·、\/]| 그리고 /).forEach(function (n) {
          var name = n.replace(/\(.*?\)/g, '').replace(/(님|씨|과장|대리|차장|부장|팀장|매니저|PM|pm)/g, '').trim();
          if (name && name.length >= 2 && name.length <= 12 && attendees.indexOf(name) < 0) attendees.push(name);
        });
      }
    });

    var decisions = [];
    var actions = [];
    var agenda = [];
    var bodyBullets = [];

    lines.forEach(function (l) {
      var hasDecision = DECISION_HINT.test(l);
      var hasAction = ACTION_HINT.test(l) && /(까지|하기로|할 것|담당|액션|준비|진행|공유)/.test(l);
      if (/^#+\s*/.test(l) || /^(안건|아젠다|agenda)\s*[:：]?/i.test(l)) {
        var clean = l.replace(/^#+\s*/, '').replace(/^(안건|아젠다|agenda)\s*[:：]?\s*/i, '');
        if (clean) agenda.push(clean);
        return;
      }
      var strongDecision = /(확정|결정|합의|승인|채택|보류|반려)/.test(l) && !/(까지|담당|@)/.test(l);
      if (strongDecision && l.length > 6) {
        decisions.push(l.replace(/^[-*•\d.\s]+/, '').slice(0, 160));
        return;
      }
      if (hasAction && l.length > 6) {
        actions.push({
          task: l.replace(/^[-*•\d.\s]+/, '').replace(/^@\S+\s*/, '').slice(0, 120),
          owner: ownerFrom(l, attendees),
          due: dueFrom(l),
          status: '대기'
        });
        return;
      }
      if (hasDecision && l.length > 6) {
        decisions.push(l.replace(/^[-*•\d.\s]+/, '').slice(0, 160));
        return;
      }
      if (l.length > 8) bodyBullets.push(l.replace(/^[-*•\d.\s]+/, '').slice(0, 160));
    });

    if (!agenda.length) {
      agenda = bodyBullets.slice(0, 3).map(function (l) { return C.truncate(l, 40); });
    }
    if (!decisions.length) decisions = bodyBullets.slice(0, 2);
    if (!actions.length && bodyBullets.length) {
      actions.push({ task: '회의 내용 검토 후 후속 일정 확정', owner: attendees[0] || '박영준', due: '—', status: '검토' });
    }

    var report = {
      typeLabel: '회의록',
      title: wf.title || '회의록',
      subtitle: (files.length ? files.map(function (f) { return f.name; }).join(', ') : '회의 메모') + ' 에서 정리했습니다.',
      date: C.fmtKoreanDate(today),
      meta: { author: wf.owner || '박영준', department: '', docNo: 'MIN-' + C.fmtDate(today).replace(/-/g, '') + '-01', version: 'v1.0', distribute: '참석자' },
      kpis: [
        { label: '참석자', value: C.fmtNum(attendees.length) + '명', note: attendees.slice(0, 3).join(' · ') || '미기재' },
        { label: '안건', value: C.fmtNum(agenda.length) + '건', note: '' },
        { label: '결정사항', value: C.fmtNum(decisions.length) + '건', note: '' },
        { label: 'Action Item', value: C.fmtNum(actions.length) + '건', note: '담당·기한 포함' }
      ],
      sections: [],
      actions: actions,
      sheets: [],
      sources: files.map(function (f) { return f.name; }),
      summaryPoints: decisions.slice(0, 3),
      minutes: { attendees: attendees, agenda: agenda, decisions: decisions }
    };
    report.lead = '참석 ' + (attendees.length ? attendees.length + '명' : '미기재') + ' · 안건 ' + agenda.length + '건 · 결정 ' + decisions.length + '건 · Action Item ' + actions.length + '건으로 정리했습니다.';

    report.sections.push({
      heading: '회의 개요',
      lead: '참석 ' + (attendees.length ? attendees.join(', ') : '미기재') + ' · 안건 ' + agenda.length + '건 · 결정 ' + decisions.length + '건 · 할 일 ' + actions.length + '건으로 정리했습니다.',
      table: {
        cols: ['구분', '내용'],
        rows: [
          ['일시', C.fmtKoreanDate(today)],
          ['참석자', attendees.join(', ') || '미기재'],
          ['기록', (wf.owner || 'RELAY AX STUDIO')],
          ['원문', files.length ? files.map(function (f) { return f.name; }).join(', ') : '직접 입력']
        ],
        weights: [1.2, 6],
        aligns: ['l', 'l']
      }
    });
    report.sections.push({
      heading: '안건',
      bullets: agenda.slice(0, 8).map(function (a) { return a; })
    });
    report.sections.push({
      heading: '결정사항',
      bullets: decisions.slice(0, 8).map(function (d) { return d; }),
      note: decisions.length ? '' : '명시적 결정 문장이 없어 핵심 발화를 그대로 옮겼습니다.'
    });

    report.sheets.push({
      name: '회의록',
      title: report.title,
      subtitle: '참석 · 안건 · 결정 · Action Item',
      cols: [{ label: '구분', type: 'text', width: 16 }, { label: '내용', type: 'text', width: 70 }],
      rows: [['일시', C.fmtKoreanDate(today)], ['참석자', attendees.join(', ') || '미기재']]
        .concat(agenda.map(function (a) { return ['안건', a]; }))
        .concat(decisions.map(function (d) { return ['결정', d]; })),
      totals: false
    });
    report.sheets.push({
      name: '액션아이템',
      title: 'Action Items',
      cols: [{ label: 'No', type: 'text', width: 6 }, { label: '할 일', type: 'text', width: 48 }, { label: '담당', type: 'text', width: 12 }, { label: '기한', type: 'text', width: 16 }, { label: '상태', type: 'text', width: 12 }],
      rows: actions.map(function (a, i) { return [String(i + 1), a.task, a.owner, a.due, a.status]; }),
      totals: false
    });
    return report;
  }

  /* --------------------------------------------------------- smart: mail */
  var MAIL_RULES = [
    { type: '계약·발주', words: ['계약', '견적', '발주', '단가', '납기', '구매'] },
    { type: '청구·정산', words: ['청구', '세금계산서', '입금', '결제', '정산', 'invoice'] },
    { type: '문의', words: ['문의', '궁금', '가능한가', '가능할까', '알려주', '어떻게'] },
    { type: '요청', words: ['요청', '부탁', '해주세요', '회신', '확인 부탁', '자료'] },
    { type: '광고·스팸', words: ['광고', '프로모션', '할인', '수신거부', 'unsubscribe', '이벤트'] },
    { type: '공지', words: ['공지', '안내', '변경', '점검'] }
  ];

  function classifyMail(text) {
    var t = String(text || '').toLowerCase();
    var best = { type: '일반', score: 0 };
    MAIL_RULES.forEach(function (r) {
      var s = 0;
      r.words.forEach(function (w) { if (t.indexOf(w.toLowerCase()) >= 0) s += 1; });
      if (s > best.score) best = { type: r.type, score: s };
    });
    return best.type;
  }

  function replyDraft(type, subject) {
    var head = '안녕하세요, 박영준입니다.\n';
    var map = {
      '계약·발주': '보내주신 조건 확인했습니다. 단가·납기 기준으로 검토 후 오늘 안에 회신드리겠습니다.\n추가로 확인이 필요한 항목이 있으면 아래에 정리해 두었습니다.\n',
      '청구·정산': '청구 내역 확인했습니다. 금액·계좌 정보 대조 후 처리 일정을 회신드리겠습니다.\n',
      '문의': '문의 주신 내용 확인했습니다. 확인 후 담당자와 함께 정확한 안내를 드리겠습니다.\n',
      '요청': '요청하신 건 접수했습니다. 진행 상황은 완료되는 대로 공유드리겠습니다.\n',
      '광고·스팸': '수신 거부 요청드립니다. 이후 발송 목록에서 제외해 주세요.\n',
      '공지': '안내 확인했습니다. 적용 일정에 맞춰 준비하겠습니다.\n',
      '일반': '메일 잘 받았습니다. 확인 후 회신드리겠습니다.\n'
    };
    return head + (map[type] || map['일반']) + '\n감사합니다.\n박영준 드림' + (subject ? '\n\n[원문 제목] ' + subject : '');
  }

  function buildMailReport(ctx) {
    var wf = ctx.workflow;
    var files = ctx.files || [];
    var text = files.map(function (f) { return f.text; }).join('\n') || wf.trigger.input || '';
    var blocks = text.split(/\n\s*\n/).map(function (b) { return b.trim(); }).filter(Boolean);
    if (blocks.length < 2) blocks = text.split(/\n/).map(function (l) { return l.trim(); }).filter(function (l) { return l.length > 4; });

    var rows = blocks.slice(0, 30).map(function (b) {
      var subject = (b.match(/(?:제목|subject)\s*[:：]\s*(.+)/i) || [])[1] || C.truncate(b.split('\n')[0], 60);
      var from = (b.match(/(?:보낸 사람|발신|from)\s*[:：]\s*([^\n]+)/i) || [])[1] || '—';
      var type = classifyMail(b);
      return { subject: subject, from: from.trim(), type: type, body: b };
    });

    var counts = {};
    rows.forEach(function (r) { counts[r.type] = (counts[r.type] || 0) + 1; });
    var today = new Date();

    var report = {
      typeLabel: '수신함 분류 · 답장 초안',
      title: wf.title || '수신함 분류',
      subtitle: (files.length ? files.map(function (f) { return f.name; }).join(', ') : '입력 문안') + ' 기준 ' + rows.length + '건을 분류했습니다.',
      date: C.fmtKoreanDate(today),
      meta: { author: wf.owner || '박영준', docNo: 'MAIL-' + C.fmtDate(today).replace(/-/g, '') + '-01', version: 'v1.0', distribute: '내부' },
      kpis: [
        { label: '분류한 메일', value: C.fmtNum(rows.length) + '건', note: '원문 기준' },
        { label: '답장 필요', value: C.fmtNum(rows.filter(function (r) { return r.type !== '광고·스팸' && r.type !== '공지'; }).length) + '건', note: '초안 생성 대상' },
        { label: '계약·청구', value: C.fmtNum((counts['계약·발주'] || 0) + (counts['청구·정산'] || 0)) + '건', note: '금액 확인 필요' },
        { label: '광고·공지', value: C.fmtNum((counts['광고·스팸'] || 0) + (counts['공지'] || 0)) + '건', note: '회신 불필요' }
      ],
      sections: [],
      actions: [],
      sheets: [],
      sources: files.map(function (f) { return f.name; }),
      summaryPoints: Object.keys(counts).map(function (k) { return k + ' ' + counts[k] + '건'; }).slice(0, 3)
    };
    report.lead = rows.length + '건을 5개 유형으로 나눴습니다. 답장 초안은 ' +
      rows.filter(function (r) { return r.type !== '광고·스팸'; }).length + '건이며, 발송 전 승인 카드에서 수신자·본문을 확인합니다.';

    report.sections.push({
      heading: '분류 결과',
      lead: '문장 신호(키워드)로 유형을 나눴습니다. 애매한 메일은 "일반"으로 두고 답장 초안만 준비했습니다.',
      table: {
        cols: ['유형', '제목/요약', '발신', '답장'],
        rows: rows.slice(0, 12).map(function (r) {
          return [r.type, C.truncate(r.subject, 44), C.truncate(r.from, 22), r.type === '광고·스팸' ? '불필요' : '초안 생성'];
        }),
        weights: [1.6, 5, 2.2, 1.4],
        aligns: ['l', 'l', 'l', 'l']
      }
    });

    var types = Object.keys(counts);
    report.sections.push({
      heading: '답장 초안',
      lead: '유형별 기본 문안입니다. 발송 전 승인 카드에서 수신자·제목·본문을 그대로 확인합니다.',
      bullets: types.filter(function (t) { return t !== '광고·스팸'; }).map(function (t) {
        return t + ' (' + counts[t] + '건) → ' + C.truncate(replyDraft(t, '').split('\n')[1] || '', 90);
      })
    });

    report.actions = rows.filter(function (r) { return r.type !== '광고·스팸'; }).slice(0, 6).map(function (r) {
      return { task: '「' + C.truncate(r.subject, 40) + '」 답장 검토·발송', owner: '박영준', due: '오늘', status: '승인 대기' };
    }).concat(suggestedActions(wf)).slice(0, 8);

    report.sheets.push({
      name: '분류',
      title: '수신함 분류 결과',
      cols: [{ label: '유형', type: 'text', width: 16 }, { label: '제목', type: 'text', width: 50 }, { label: '발신', type: 'text', width: 24 }, { label: '답장', type: 'text', width: 14 }],
      rows: rows.map(function (r) { return [r.type, r.subject, r.from, r.type === '광고·스팸' ? '불필요' : '초안']; }),
      totals: false
    });
    report.sheets.push({
      name: '답장초안',
      title: '답장 초안 모음',
      cols: [{ label: '유형', type: 'text', width: 16 }, { label: '초안', type: 'text', width: 90 }],
      rows: types.map(function (t) { return [t, replyDraft(t, '')]; }),
      totals: false
    });
    return report;
  }

  /* ------------------------------------------------------ smart: generic */
  function buildGenericReport(ctx) {
    var wf = ctx.workflow;
    var files = ctx.files || [];
    var text = files.map(function (f) { return f.text; }).join('\n') || wf.trigger.input || '';
    var lines = text.split(/\n+/).map(function (l) { return l.trim(); }).filter(Boolean);
    if (files.some(function (f) { return f.table; })) return buildDataReport(ctx);

    var today = new Date();
    var report = {
      typeLabel: '업무 보고서',
      title: wf.title || '업무 보고서',
      subtitle: wf.description || '입력한 지시와 메모를 구조화한 초안입니다.',
      date: C.fmtKoreanDate(today),
      meta: { author: wf.owner || '박영준', docNo: 'REP-' + C.fmtDate(today).replace(/-/g, '') + '-01', version: 'v1.0', distribute: '내부' },
      kpis: [
        { label: '워크플로우', value: C.fmtNum((wf.steps || []).length) + '단계', note: 'relay.yaml' },
        { label: '입력 줄', value: C.fmtNum(lines.length) + '줄', note: files.length ? '첨부 기준' : '지시문 기준' },
        { label: '승인 필요', value: C.fmtNum((wf.steps || []).filter(function (s) { return s.type === 'gate' || s.ask === 'ask' || s.type === 'connector'; }).length) + '개', note: '먼저 묻기' },
        { label: '산출물', value: C.fmtNum((Relay.manifest.summarize(wf).documents || []).length) + '종', note: (Relay.manifest.summarize(wf).documents || []).join('·').toUpperCase() }
      ],
      sections: [
        {
          heading: '요약',
          lead: wf.trigger.input ? '「' + C.truncate(wf.trigger.input, 120) + '」 지시로 만든 초안입니다.' : '지시문이 비어 있어 구조만 만들었습니다.',
          bullets: lines.slice(0, 4).map(function (l) { return C.truncate(l, 160); })
        },
        {
          heading: '주요 내용',
          bullets: lines.slice(0, 10).map(function (l) { return C.truncate(l, 160); }),
          note: lines.length ? '' : '첨부나 지시문을 추가하면 내용이 채워집니다.'
        }
      ],
      actions: suggestedActions(wf),
      sheets: [],
      sources: files.map(function (f) { return f.name; }),
      summaryPoints: []
    };
    report.sheets.push({
      name: '개요',
      title: report.title,
      subtitle: C.fmtKoreanDate(today),
      cols: [{ label: '구분', type: 'text', width: 18 }, { label: '내용', type: 'text', width: 80 }],
      rows: [['지시', wf.trigger.input || '—'], ['작성', wf.owner || '박영준'], ['단계', (wf.steps || []).map(function (s, i) { return (i + 1) + '. ' + s.title; }).join(' / ')]],
      totals: false
    });
    return report;
  }

  /* --------------------------------------------------------------- LLM */
  var DEFAULT_BASE = {
    openai: 'https://api.openai.com/v1',
    anthropic: 'https://api.anthropic.com',
    custom: ''
  };

  async function callLLM(cfg, req) {
    var provider = cfg.provider || 'openai';
    var base = (cfg.baseUrl || DEFAULT_BASE[provider] || '').replace(/\/+$/, '');
    if (!cfg.key) return { ok: false, status: 0, message: 'API 키가 없습니다. 설정에서 키를 저장하세요.' };
    if (!base) return { ok: false, status: 0, message: 'Base URL 이 없습니다.' };

    var url, headers, body;
    if (provider === 'anthropic') {
      url = base + '/v1/messages';
      headers = {
        'Content-Type': 'application/json',
        'x-api-key': cfg.key,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true'
      };
      body = {
        model: cfg.model || 'claude-sonnet-4-20250514',
        max_tokens: req.maxTokens || 4000,
        system: req.system || '',
        messages: [{ role: 'user', content: req.prompt }]
      };
    } else {
      url = base + '/chat/completions';
      headers = { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + cfg.key };
      body = {
        model: cfg.model || 'gpt-4o-mini',
        temperature: 0.2,
        messages: [{ role: 'system', content: req.system || '' }, { role: 'user', content: req.prompt }]
      };
      if (req.json) body.response_format = { type: 'json_object' };
    }

    var started = Date.now();
    try {
      var res = await new Promise(function (resolve, reject) {
        var controller = new AbortController();
        var timer = setTimeout(function () { controller.abort(); reject(new Error('timeout')); }, 90000);
        fetch(url, { method: 'POST', headers: headers, body: JSON.stringify(body), signal: controller.signal })
          .then(function (r) { clearTimeout(timer); resolve(r); })
          .catch(function (e) { clearTimeout(timer); reject(e); });
      });
      var raw = await res.text();
      var parsed = null;
      try { parsed = JSON.parse(raw); } catch (e) { parsed = null; }

      if (!res.ok) {
        var apiMsg = (parsed && parsed.error && (parsed.error.message || parsed.error.type)) || C.truncate(raw, 300);
        var hint = '';
        if (res.status === 401) hint = '키가 올바르지 않거나 만료되었습니다.';
        else if (res.status === 403) hint = '이 키로는 해당 모델을 쓸 수 없거나 리전이 막혀 있습니다.';
        else if (res.status === 404) hint = '모델 이름 또는 Base URL 을 확인하세요.';
        else if (res.status === 429) hint = '요청 한도(quota)를 넘었습니다. 잠시 뒤 다시 시도하세요.';
        else if (res.status >= 500) hint = '제공자 서버 오류입니다. 잠시 뒤 다시 시도하세요.';
        return { ok: false, status: res.status, message: apiMsg, hint: hint, ms: Date.now() - started, raw: raw };
      }

      var text = '';
      if (provider === 'anthropic') {
        text = (parsed && parsed.content && parsed.content.map(function (c) { return c.text || ''; }).join('')) || '';
      } else {
        text = (parsed && parsed.choices && parsed.choices[0] && parsed.choices[0].message && parsed.choices[0].message.content) || '';
      }
      return { ok: true, status: res.status, text: text, ms: Date.now() - started, model: body.model };
    } catch (e) {
      var isTimeout = e && e.message === 'timeout';
      return {
        ok: false, status: 0,
        message: isTimeout ? '응답 시간이 초과되었습니다(90초).' : '브라우저에서 요청이 차단되었습니다(CORS 또는 네트워크). Base URL 과 제공자 정책을 확인하세요.',
        hint: isTimeout ? '모델을 더 작게 지정하거나 다시 시도하세요.' : 'Anthropic 은 브라우저 직접 호출 헤더가 필요합니다(자동 포함). OpenAI 호환 프록시를 쓰면 해결되는 경우가 많습니다.',
        ms: Date.now() - started
      };
    }
  }

  function extractJson(text) {
    if (!text) return null;
    var t = String(text).trim().replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
    try { return JSON.parse(t); } catch (e) { /* fallthrough */ }
    var start = t.indexOf('{');
    var end = t.lastIndexOf('}');
    if (start >= 0 && end > start) {
      try { return JSON.parse(t.slice(start, end + 1)); } catch (e2) { return null; }
    }
    return null;
  }

  function reportSchemaPrompt(ctx, base) {
    var factTable = base.sections.map(function (s) {
      if (s.table) return '## ' + s.heading + '\n' + [s.table.cols.join(' | ')].concat(s.table.rows.slice(0, 20).map(function (r) { return r.join(' | '); })).join('\n');
      if (s.bullets && s.bullets.length) return '## ' + s.heading + '\n' + s.bullets.join('\n');
      return '## ' + s.heading + '\n' + (s.lead || '');
    }).join('\n\n');

    return '너는 한국 기업에서 쓰는 업무 자동화 보고서 작성자다.\n' +
      '아래 [사실] 에 있는 숫자만 사용한다. 없는 수치를 만들면 안 된다.\n' +
      '지시: ' + (ctx.workflow.trigger.input || ctx.workflow.title) + '\n\n' +
      '[사실]\n' + C.truncate(factTable, 6000) + '\n\n' +
      '다음 JSON 스키마로만 답한다:\n' +
      '{"title":"...","subtitle":"...","lead":"2~3문장 요약","kpis":[{"label":"","value":"","note":""}],' +
      '"summaryPoints":["",""],"sections":[{"heading":"","lead":"","bullets":["",""]}],' +
      '"actions":[{"task":"","owner":"","due":"","status":""}]}\n' +
      '한국어로, 간결하고 실무적인 문체로 쓴다. 숫자는 [사실]과 정확히 일치해야 한다.';
  }

  async function llmEnrich(ctx, base, cfg) {
    var res = await callLLM(cfg, {
      system: '너는 사실만 사용하는 한국어 업무 보고서 작성자다. JSON 만 출력한다.',
      prompt: reportSchemaPrompt(ctx, base),
      json: true,
      maxTokens: 4000
    });
    if (!res.ok) return { ok: false, error: res, report: base };
    var data = extractJson(res.text);
    if (!data || typeof data !== 'object') {
      return { ok: false, error: { message: '모델 응답을 JSON 으로 해석하지 못했습니다.', raw: C.truncate(res.text, 400) }, report: base };
    }
    var merged = Object.assign({}, base);
    if (data.title) merged.title = String(data.title).slice(0, 120);
    if (data.subtitle) merged.subtitle = String(data.subtitle).slice(0, 240);
    if (data.lead) merged.lead = String(data.lead).slice(0, 600);
    if (Array.isArray(data.kpis) && data.kpis.length) {
      merged.kpis = data.kpis.slice(0, 4).map(function (k) {
        return { label: String(k.label || ''), value: String(k.value || ''), note: String(k.note || '') };
      });
    }
    if (Array.isArray(data.summaryPoints) && data.summaryPoints.length) {
      merged.summaryPoints = data.summaryPoints.slice(0, 3).map(String);
    }
    if (Array.isArray(data.sections) && data.sections.length) {
      var extra = data.sections.slice(0, 2).map(function (s) {
        return {
          heading: String(s.heading || 'AI 정리'),
          lead: s.lead ? String(s.lead) : '',
          bullets: Array.isArray(s.bullets) ? s.bullets.slice(0, 6).map(String) : []
        };
      });
      // 계산된 표 섹션은 유지하고, AI 서술은 인사이트 섹션으로 덧붙인다
      merged.sections = base.sections.concat(extra);
    }
    if (Array.isArray(data.actions) && data.actions.length) {
      merged.actions = data.actions.slice(0, 8).map(function (a) {
        return { task: String(a.task || ''), owner: String(a.owner || '박영준'), due: String(a.due || '—'), status: String(a.status || '대기') };
      });
    }
    merged.llm = { model: res.model || cfg.model, ms: res.ms, status: res.status };
    return { ok: true, report: merged, raw: res.text };
  }

  /* ------------------------------------------------------------ dispatch */
  function build(kind, ctx) {
    if (kind === 'minutes') return buildMinutesReport(ctx);
    if (kind === 'inbox') return buildMailReport(ctx);
    if (kind === 'sales' || kind === 'quote' || kind === 'stock' || kind === 'api') return buildDataReport(ctx);
    return buildGenericReport(ctx);
  }

  function prepareContext(workflow, attachments) {
    var files = (attachments || []).map(parseAttachment);
    return { workflow: workflow, files: files };
  }

  Relay.engine = {
    parseAttachment: parseAttachment,
    profileTable: profileTable,
    build: build,
    prepareContext: prepareContext,
    callLLM: callLLM,
    llmEnrich: llmEnrich,
    extractJson: extractJson,
    classifyMail: classifyMail,
    replyDraft: replyDraft,
    suggestedActions: suggestedActions
  };
})(window);
