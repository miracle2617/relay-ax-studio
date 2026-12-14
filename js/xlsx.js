/* ==========================================================================
   RELAY AX STUDIO · xlsx.js
   의존성 없는 Excel(.xlsx) 빌더 — 실무자가 만든 것 같은 대시보드형 워크북
   · 블록(제목/부제/섹션/표/메모/여백) 조합으로 시트를 구성
   · 실제 수식(SUM/AVERAGE/비중), #,##0 · 0.0% 서식, 헤더 강조, 넉넉한 열 너비
   · 틀 고정 · 병합 셀 · 인쇄 여백
   ========================================================================== */
(function (global) {
  'use strict';
  var Relay = (global.Relay = global.Relay || {});
  var C = Relay.core;
  var esc = C.escXml;

  var INK = '14181D';
  var HEAD_BG = '14181D';
  var LINE = 'D9DEE5';
  var SOFT = 'F5F7F6';
  var ACCENT = '1F6F5C';
  var ACCENT_SOFT = 'EAF3EF';
  var MUTED = '6B7480';

  function colLetter(n) {
    var s = '';
    while (n > 0) {
      var m = (n - 1) % 26;
      s = String.fromCharCode(65 + m) + s;
      n = Math.floor((n - 1) / 26);
    }
    return s;
  }

  function sheetSafeName(name, used) {
    var base = String(name || 'Sheet').replace(/[\\\/\?\*\[\]:]/g, ' ').trim().slice(0, 31) || 'Sheet';
    var out = base;
    var i = 2;
    while (used[out]) { out = (base.slice(0, 26) + ' ' + i).slice(0, 31); i++; }
    used[out] = true;
    return out;
  }

  /* --------------------------------------------------------------- styles */
  var XF = {
    header: 1, text: 2, number: 3, pct: 4, date: 5, title: 6, sub: 7, heading: 8,
    totalLabel: 9, totalNumber: 10, kpiLabel: 11, kpiValue: 12, label: 13, decimal: 14, wrap: 15
  };

  function stylesXml() {
    var numFmts =
      '<numFmts count="5">' +
      '<numFmt numFmtId="164" formatCode="#,##0"/>' +
      '<numFmt numFmtId="165" formatCode="#,##0.0"/>' +
      '<numFmt numFmtId="166" formatCode="0.0%"/>' +
      '<numFmt numFmtId="167" formatCode="yyyy-mm-dd"/>' +
      '<numFmt numFmtId="168" formatCode="#,##0;[Red]-#,##0"/>' +
      '</numFmts>';

    var fonts =
      '<fonts count="7">' +
      '<font><sz val="10"/><color rgb="FF' + INK + '"/><name val="맑은 고딕"/><family val="2"/></font>' +
      '<font><sz val="9.5"/><b/><color rgb="FFFFFFFF"/><name val="맑은 고딕"/><family val="2"/></font>' +
      '<font><sz val="10"/><b/><color rgb="FF' + INK + '"/><name val="맑은 고딕"/><family val="2"/></font>' +
      '<font><sz val="9"/><color rgb="FF' + MUTED + '"/><name val="맑은 고딕"/><family val="2"/></font>' +
      '<font><sz val="15"/><b/><color rgb="FF' + INK + '"/><name val="맑은 고딕"/><family val="2"/></font>' +
      '<font><sz val="10.5"/><b/><color rgb="FF' + ACCENT + '"/><name val="맑은 고딕"/><family val="2"/></font>' +
      '<font><sz val="14"/><b/><color rgb="FF' + INK + '"/><name val="맑은 고딕"/><family val="2"/></font>' +
      '</fonts>';

    var fills =
      '<fills count="5">' +
      '<fill><patternFill patternType="none"/></fill>' +
      '<fill><patternFill patternType="gray125"/></fill>' +
      '<fill><patternFill patternType="solid"><fgColor rgb="FF' + HEAD_BG + '"/><bgColor indexed="64"/></patternFill></fill>' +
      '<fill><patternFill patternType="solid"><fgColor rgb="FF' + SOFT + '"/><bgColor indexed="64"/></patternFill></fill>' +
      '<fill><patternFill patternType="solid"><fgColor rgb="FF' + ACCENT_SOFT + '"/><bgColor indexed="64"/></patternFill></fill>' +
      '</fills>';

    var borders =
      '<borders count="3">' +
      '<border><left/><right/><top/><bottom/><diagonal/></border>' +
      '<border><left/><right/><top/><bottom style="thin"><color rgb="FF' + LINE + '"/></bottom><diagonal/></border>' +
      '<border><left style="thin"><color rgb="FF' + LINE + '"/></left><right style="thin"><color rgb="FF' + LINE + '"/></right>' +
      '<top style="thin"><color rgb="FF' + LINE + '"/></top><bottom style="thin"><color rgb="FF' + LINE + '"/></bottom><diagonal/></border>' +
      '</borders>';

    function xf(numFmtId, fontId, fillId, borderId, align) {
      var inner = align ? '<alignment ' + align + '/>' : '';
      var attrs = 'numFmtId="' + numFmtId + '" fontId="' + fontId + '" fillId="' + fillId + '" borderId="' + borderId + '" xfId="0"' +
        (numFmtId ? ' applyNumberFormat="1"' : '') +
        (fontId ? ' applyFont="1"' : '') +
        (fillId ? ' applyFill="1"' : '') +
        (borderId ? ' applyBorder="1"' : '') +
        (align ? ' applyAlignment="1"' : '');
      return '<xf ' + attrs + '>' + inner + '</xf>';
    }

    var cellXfs = '<cellXfs count="16">' +
      xf(0, 0, 0, 0, '') +                                                   // 0 default
      xf(0, 1, 2, 0, 'vertical="center" horizontal="center" wrapText="1"') +  // 1 header
      xf(0, 0, 0, 1, 'vertical="center"') +                                   // 2 text
      xf(164, 0, 0, 1, 'vertical="center" horizontal="right"') +              // 3 number
      xf(166, 0, 0, 1, 'vertical="center" horizontal="right"') +              // 4 pct
      xf(167, 0, 0, 1, 'vertical="center" horizontal="center"') +             // 5 date
      xf(0, 4, 0, 0, 'vertical="center"') +                                   // 6 title
      xf(0, 3, 0, 0, 'vertical="center" wrapText="1"') +                      // 7 sub/note
      xf(0, 5, 0, 0, 'vertical="center"') +                                   // 8 heading
      xf(0, 2, 3, 2, 'vertical="center"') +                                   // 9 total label
      xf(164, 2, 3, 2, 'vertical="center" horizontal="right"') +              // 10 total number
      xf(0, 3, 3, 2, 'vertical="center"') +                                   // 11 kpi label
      xf(0, 6, 3, 2, 'vertical="center" horizontal="left"') +                 // 12 kpi value
      xf(0, 2, 0, 0, 'vertical="center"') +                                   // 13 label (bold, no border)
      xf(165, 0, 0, 1, 'vertical="center" horizontal="right"') +              // 14 decimal
      xf(0, 0, 0, 1, 'vertical="top" wrapText="1"') +                         // 15 wrap text
      '</cellXfs>';

    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
      numFmts + fonts + fills + borders +
      '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
      cellXfs +
      '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>' +
      '</styleSheet>';
  }

  /* ------------------------------------------------------------ blocks */
  function normalizeSheet(sheet) {
    if (sheet.blocks && sheet.blocks.length) return sheet;
    /* 레거시(cols/rows) → 블록 */
    var blocks = [];
    if (sheet.title) blocks.push({ t: 'title', text: sheet.title });
    if (sheet.subtitle) blocks.push({ t: 'sub', text: sheet.subtitle });
    blocks.push({ t: 'space', h: 4 });
    blocks.push({ t: 'table', cols: sheet.cols || [{ label: '항목' }], rows: sheet.rows || [], totals: sheet.totals !== false, totalLabel: sheet.totalLabel || '합계' });
    if (sheet.note) blocks.push({ t: 'note', text: sheet.note });
    return Object.assign({}, sheet, { blocks: blocks });
  }

  function cellRef(colIdx, rowIdx) { return colLetter(colIdx + 1) + rowIdx; }

  function cellXml(ref, cell, styleOverride) {
    if (cell === null || cell === undefined || cell === '') return '<c r="' + ref + '"' + (styleOverride ? ' s="' + styleOverride + '"' : '') + '/>';
    if (typeof cell === 'object' && cell.f) {
      var cached = typeof cell.v === 'number' && isFinite(cell.v) ? '<v>' + cell.v + '</v>' : '';
      return '<c r="' + ref + '" s="' + (styleOverride || cell.s || XF.text) + '"><f>' + esc(cell.f) + '</f>' + cached + '</c>';
    }
    if (typeof cell === 'object') {
      var v = cell.v;
      var s = styleOverride || cell.s || XF.text;
      if (typeof v === 'number' && isFinite(v)) return '<c r="' + ref + '" s="' + s + '"><v>' + v + '</v></c>';
      return '<c r="' + ref + '" s="' + s + '" t="inlineStr"><is><t>' + esc(v === null || v === undefined ? '' : v) + '</t></is></c>';
    }
    if (typeof cell === 'number' && isFinite(cell)) {
      return '<c r="' + ref + '" s="' + (styleOverride || XF.number) + '"><v>' + cell + '</v></c>';
    }
    return '<c r="' + ref + '" s="' + (styleOverride || XF.text) + '" t="inlineStr"><is><t>' + esc(cell) + '</t></is></c>';
  }

  function styleFor(col) {
    if (col && col.wrap) return XF.wrap;
    var t = (col && col.type) || 'text';
    if (t === 'number') return XF.number;
    if (t === 'decimal') return XF.decimal;
    if (t === 'pct') return XF.pct;
    if (t === 'date') return XF.date;
    if (t === 'label') return XF.label;
    return XF.text;
  }

  function valueFor(v, col) {
    var t = (col && col.type) || 'text';
    if (t === 'number' || t === 'decimal' || t === 'pct') {
      var n = typeof v === 'number' ? v : C.toNumber(v);
      if (n === null || !isFinite(n)) return v === null || v === undefined ? '' : v;
      if (t === 'pct' && Math.abs(n) > 1) n = n / 100;
      return n;
    }
    if (t === 'date') {
      var d = C.parseDate(v);
      return d ? C.fmtDate(d) : v;
    }
    return v === undefined || v === null ? '' : v;
  }

  function sheetXml(sheet) {
    sheet = normalizeSheet(sheet);
    var blocks = sheet.blocks;
    var nCols = 3;
    blocks.forEach(function (b) {
      if (b.t === 'table') nCols = Math.max(nCols, (b.cols || []).length);
      if (b.t === 'kpi') nCols = Math.max(nCols, (b.items || []).length);
    });

    /* 열 너비: 같은 열을 쓰는 표들 중 가장 넓은 값 */
    var widths = new Array(nCols).fill(0);
    blocks.forEach(function (b) {
      if (b.t === 'table') {
        (b.cols || []).forEach(function (col, i) {
          widths[i] = Math.max(widths[i], col.width || (col.type === 'text' ? 16 : 14));
        });
      }
    });
    widths = widths.map(function (w) { return Math.min(46, Math.max(10, w || 14)); });

    var rowsXml = [];
    var merges = [];
    var r = 0;

    function row(cells, height) {
      r += 1;
      if (cells === null) { rowsXml.push('<row r="' + r + '"/>'); return r; }
      var xml = '<row r="' + r + '"' + (height ? ' ht="' + height + '" customHeight="1"' : '') + '>' + cells + '</row>';
      rowsXml.push(xml);
      return r;
    }

    blocks.forEach(function (b) {
      if (b.t === 'title') {
        var rr = row(cellXml(cellRef(0, r + 1), b.text, XF.title), 26);
        if (nCols > 1) merges.push(cellRef(0, rr) + ':' + cellRef(nCols - 1, rr));
        for (var i = 1; i < nCols; i++) rowsXml[rowsXml.length - 1] = rowsXml[rowsXml.length - 1].replace('</row>', '<c r="' + cellRef(i, rr) + '" s="' + XF.title + '"/></row>');
        return;
      }
      if (b.t === 'sub') {
        var rs = row(cellXml(cellRef(0, r + 1), b.text, XF.sub), 16);
        if (nCols > 1) merges.push(cellRef(0, rs) + ':' + cellRef(nCols - 1, rs));
        return;
      }
      if (b.t === 'heading') {
        var rh = row(cellXml(cellRef(0, r + 1), b.text, XF.heading), 22);
        if (nCols > 1) merges.push(cellRef(0, rh) + ':' + cellRef(nCols - 1, rh));
        return;
      }
      if (b.t === 'note') {
        var rn = row(cellXml(cellRef(0, r + 1), b.text, XF.sub), 15);
        if (nCols > 1) merges.push(cellRef(0, rn) + ':' + cellRef(nCols - 1, rn));
        return;
      }
      if (b.t === 'space') {
        for (var sp = 0; sp < (b.h || 1); sp++) row(null);
        return;
      }
      if (b.t === 'kpi') {
        var items = b.items || [];
        var kr = row(null);
        rowsXml.pop();
        r -= 1;
        var labelCells = '', valueCells = '';
        items.forEach(function (it, idx) {
          labelCells += '<c r="' + cellRef(idx, r + 1) + '" s="' + XF.kpiLabel + '" t="inlineStr"><is><t>' + esc(it.label || '') + '</t></is></c>';
          valueCells += '<c r="' + cellRef(idx, r + 2) + '" s="' + XF.kpiValue + '" t="inlineStr"><is><t>' + esc(it.value || '') + '</t></is></c>';
        });
        row(labelCells, 16);
        row(valueCells, 26);
        for (var k = items.length; k < nCols; k++) {
          rowsXml[rowsXml.length - 1] = rowsXml[rowsXml.length - 1].replace('</row>', '<c r="' + cellRef(k, r) + '" s="' + XF.kpiValue + '"/></row>');
          rowsXml[rowsXml.length - 2] = rowsXml[rowsXml.length - 2].replace('</row>', '<c r="' + cellRef(k, r - 1) + '" s="' + XF.kpiLabel + '"/></row>');
        }
        return;
      }
      if (b.t === 'table') {
        var cols = b.cols || [];
        var startRow = r + 1;
        if (b.header !== false) {
          var head = cols.map(function (col, i) { return cellXml(cellRef(i, r + 1), col.label || '', XF.header); }).join('');
          for (var hh = cols.length; hh < nCols; hh++) head += '<c r="' + cellRef(hh, r + 1) + '" s="' + XF.header + '"/>';
          row(head, 24);
        }
        var firstData = r + 1;
        var totalRowNum = firstData + (b.rows || []).length;   /* 합계 행 번호(수식 참조용) */
        var sumOf = {};
        cols.forEach(function (col, i) {
          if (col.shareOf !== undefined) {
            sumOf[i] = (b.rows || []).reduce(function (a, dr) {
              var n = typeof dr[col.shareOf] === 'number' ? dr[col.shareOf] : C.toNumber(dr[col.shareOf]);
              return a + (n || 0);
            }, 0);
          }
        });
        var anyWrap = cols.some(function (c) { return c.wrap; });
        var rowH = b.rowHeight || (anyWrap ? 34 : 19);
        (b.rows || []).forEach(function (dataRow, ri) {
          var cells = '';
          var rowNum = firstData + ri;
          cols.forEach(function (col, i) {
            var ref = cellRef(i, rowNum);
            if (col.shareOf !== undefined) {
              var base = cellRef(col.shareOf, rowNum);
              var tot = '$' + colLetter(col.shareOf + 1) + '$' + totalRowNum;
              var rawV = typeof dataRow[col.shareOf] === 'number' ? dataRow[col.shareOf] : C.toNumber(dataRow[col.shareOf]);
              var cached = sumOf[i] ? (rawV || 0) / sumOf[i] : 0;
              cells += '<c r="' + ref + '" s="' + XF.pct + '"><f>' + base + '/' + tot + '</f><v>' + (Math.round(cached * 10000) / 10000) + '</v></c>';
              return;
            }
            if (col.growthOf !== undefined) {
              if (ri === 0) {
                cells += '<c r="' + ref + '" s="' + XF.pct + '" t="inlineStr"><is><t>—</t></is></c>';
              } else {
                var cur = cellRef(col.growthOf, rowNum);
                var prevRef = cellRef(col.growthOf, rowNum - 1);
                var curV = typeof dataRow[col.growthOf] === 'number' ? dataRow[col.growthOf] : C.toNumber(dataRow[col.growthOf]);
                var prevRow = (b.rows || [])[ri - 1] || [];
                var prevV = typeof prevRow[col.growthOf] === 'number' ? prevRow[col.growthOf] : C.toNumber(prevRow[col.growthOf]);
                var g = prevV ? ((curV || 0) - prevV) / Math.abs(prevV) : 0;
                cells += '<c r="' + ref + '" s="' + XF.pct + '"><f>IF(' + prevRef + '=0,0,(' + cur + '-' + prevRef + ')/ABS(' + prevRef + '))</f><v>' + (Math.round(g * 10000) / 10000) + '</v></c>';
              }
              return;
            }
            var val = valueFor(dataRow[i], col);
            cells += cellXml(ref, val, styleFor(col));
          });
          row(cells, rowH);
        });
        var lastData = r;
        if (b.totals && (b.rows || []).length) {
          var totalLabel = b.totalLabel || '합계';
          var tcells = '';
          cols.forEach(function (col, i) {
            var ref = cellRef(i, r + 1);
            if (i === 0) {
              tcells += '<c r="' + ref + '" s="' + XF.totalLabel + '" t="inlineStr"><is><t>' + esc(totalLabel) + '</t></is></c>';
            } else if (col.growthOf !== undefined) {
              tcells += '<c r="' + ref + '" s="' + XF.totalLabel + '"/>';
            } else if (col.type === 'number' || col.type === 'decimal' || col.type === 'pct') {
              var fn = col.shareOf !== undefined ? 'SUM' : (col.type === 'pct' ? 'AVERAGE' : (b.totalFn || 'SUM'));
              var range = cellRef(i, firstData) + ':' + cellRef(i, lastData);
              tcells += '<c r="' + ref + '" s="' + (col.type === 'pct' ? XF.pct : XF.totalNumber) + '"><f>' + fn + '(' + range + ')</f></c>';
            } else {
              tcells += '<c r="' + ref + '" s="' + XF.totalLabel + '"/>';
            }
          });
          row(tcells, 22);
        }
        if (b.note) {
          var nb = row(cellXml(cellRef(0, r + 1), b.note, XF.sub), 15);
          if (nCols > 1) merges.push(cellRef(0, nb) + ':' + cellRef(nCols - 1, nb));
        }
        row(null);
        return;
      }
    });

    var colsXml = '<cols>' + widths.map(function (w, i) {
      return '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + w + '" customWidth="1"/>';
    }).join('') + '</cols>';

    var freeze = sheet.freeze || 0;
    var views = '<sheetViews><sheetView workbookViewId="0"' + (sheet.tabSelected ? ' tabSelected="1"' : '') + '>' +
      (freeze ? '<pane ySplit="' + freeze + '" topLeftCell="A' + (freeze + 1) + '" activePane="bottomLeft" state="frozen"/>' : '') +
      '<selection ' + (freeze ? 'pane="bottomLeft" ' : '') + 'activeCell="A1" sqref="A1"/></sheetView></sheetViews>';

    var dimension = 'A1:' + colLetter(nCols) + Math.max(1, r);

    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" ' +
      'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
      '<dimension ref="' + dimension + '"/>' +
      views +
      '<sheetFormatPr defaultRowHeight="19"/>' +
      colsXml +
      '<sheetData>' + rowsXml.join('') + '</sheetData>' +
      (merges.length ? '<mergeCells count="' + merges.length + '">' + merges.map(function (m) {
        return '<mergeCell ref="' + m + '"/>';
      }).join('') + '</mergeCells>' : '') +
      '<pageMargins left="0.4" right="0.4" top="0.6" bottom="0.6" header="0.3" footer="0.3"/>' +
      '<pageSetup orientation="landscape" fitToWidth="1" fitToHeight="0"/>' +
      '</worksheet>';
  }

  function workbookXml(sheets) {
    var sheetEls = sheets.map(function (s, i) {
      return '<sheet name="' + esc(s.name) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>';
    }).join('');
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" ' +
      'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
      '<workbookPr/>' +
      '<bookViews><workbookView xWindow="0" yWindow="0" windowWidth="24000" windowHeight="14000" activeTab="0"/></bookViews>' +
      '<sheets>' + sheetEls + '</sheets>' +
      '<calcPr calcId="191029" fullCalcOnLoad="1"/>' +
      '</workbook>';
  }

  function workbookRels(sheets) {
    var rels = sheets.map(function (s, i) {
      return '<Relationship Id="rId' + (i + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>';
    }).join('');
    rels += '<Relationship Id="rId' + (sheets.length + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>';
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + rels + '</Relationships>';
  }

  function contentTypes(sheets) {
    var overrides = sheets.map(function (s, i) {
      return '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>';
    }).join('');
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
      '<Default Extension="xml" ContentType="application/xml"/>' +
      '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
      overrides +
      '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
      '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>' +
      '<Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/>' +
      '</Types>';
  }

  function rootRels() {
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>' +
      '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>' +
      '<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/>' +
      '</Relationships>';
  }

  function coreXml(title) {
    var now = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" ' +
      'xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" ' +
      'xmlns:dcmitype="http://purl.org/dc/dcmitype/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">' +
      '<dc:title>' + esc(title || '') + '</dc:title><dc:creator>RELAY AX STUDIO</dc:creator>' +
      '<cp:lastModifiedBy>RELAY AX STUDIO</cp:lastModifiedBy>' +
      '<dcterms:created xsi:type="dcterms:W3CDTF">' + now + '</dcterms:created>' +
      '<dcterms:modified xsi:type="dcterms:W3CDTF">' + now + '</dcterms:modified>' +
      '</cp:coreProperties>';
  }

  function appXml() {
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties" ' +
      'xmlns:vt="http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes">' +
      '<Application>RELAY AX STUDIO</Application><DocSecurity>0</DocSecurity><ScaleCrop>false</ScaleCrop>' +
      '<Company>Relay AX</Company><AppVersion>16.0300</AppVersion></Properties>';
  }

  function build(workbook) {
    var used = {};
    var sheets = (workbook.sheets || []).map(function (s) {
      return Object.assign({}, s, { name: sheetSafeName(s.name || s.title, used) });
    });
    if (!sheets.length) {
      sheets = [{ name: '요약', blocks: [{ t: 'title', text: workbook.title || '데이터' }, { t: 'note', text: '내용이 없습니다.' }] }];
    }
    var files = [
      { name: '[Content_Types].xml', data: contentTypes(sheets) },
      { name: '_rels/.rels', data: rootRels() },
      { name: 'xl/workbook.xml', data: workbookXml(sheets) },
      { name: 'xl/_rels/workbook.xml.rels', data: workbookRels(sheets) },
      { name: 'xl/styles.xml', data: stylesXml() }
    ];
    sheets.forEach(function (s, i) {
      files.push({ name: 'xl/worksheets/sheet' + (i + 1) + '.xml', data: sheetXml(s) });
    });
    files.push({ name: 'docProps/core.xml', data: coreXml(workbook.title) });
    files.push({ name: 'docProps/app.xml', data: appXml() });
    return Relay.zip.zip(files);
  }

  Relay.xlsx = {
    build: build,
    sheetXml: sheetXml,
    stylesXml: stylesXml,
    colLetter: colLetter,
    XF: XF
  };
})(window);
