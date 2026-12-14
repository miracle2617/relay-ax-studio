/* ==========================================================================
   RELAY AX STUDIO · xlsx.js
   의존성 없는 Excel(.xlsx) 빌더 — 다중 시트, 실제 수식, 숫자 서식, 열 너비, 틀 고정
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
    while (used[out]) { out = (base.slice(0, 28) + ' ' + i).slice(0, 31); i++; }
    used[out] = true;
    return out;
  }

  /* --------------------------------------------------------------- styles */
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
      '<fonts count="6">' +
      '<font><sz val="10"/><color rgb="FF' + INK + '"/><name val="맑은 고딕"/><family val="2"/></font>' +
      '<font><sz val="9.5"/><b/><color rgb="FFFFFFFF"/><name val="맑은 고딕"/><family val="2"/></font>' +
      '<font><sz val="10"/><b/><color rgb="FF' + INK + '"/><name val="맑은 고딕"/><family val="2"/></font>' +
      '<font><sz val="9"/><color rgb="FF' + MUTED + '"/><name val="맑은 고딕"/><family val="2"/></font>' +
      '<font><sz val="15"/><b/><color rgb="FF' + INK + '"/><name val="맑은 고딕"/><family val="2"/></font>' +
      '<font><sz val="8.5"/><b/><color rgb="FF5A7F6E"/><name val="맑은 고딕"/><family val="2"/></font>' +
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
      '<border><left/><right/><top style="thin"><color rgb="FF' + LINE + '"/></top>' +
      '<bottom style="thin"><color rgb="FF' + LINE + '"/></bottom><diagonal/></border>' +
      '</borders>';

    var xf = function (numFmtId, fontId, fillId, borderId, align) {
      var inner = align ? '<alignment ' + align + '/>' : '';
      var attrs = 'numFmtId="' + numFmtId + '" fontId="' + fontId + '" fillId="' + fillId + '" borderId="' + borderId + '" xfId="0"' +
        (numFmtId ? ' applyNumberFormat="1"' : '') +
        (fontId ? ' applyFont="1"' : '') +
        (fillId ? ' applyFill="1"' : '') +
        (borderId ? ' applyBorder="1"' : '') +
        (align ? ' applyAlignment="1"' : '');
      return '<xf ' + attrs + '>' + inner + '</xf>';
    };

    var cellXfs = '<cellXfs count="10">' +
      xf(0, 0, 0, 0, '') +
      xf(0, 1, 2, 0, 'vertical="center" horizontal="center" wrapText="1"') +   // 1 header
      xf(0, 0, 0, 1, 'vertical="center"') +                                    // 2 text cell
      xf(164, 0, 0, 1, 'vertical="center" horizontal="right"') +               // 3 number
      xf(166, 0, 0, 1, 'vertical="center" horizontal="right"') +               // 4 percent
      xf(167, 0, 0, 1, 'vertical="center" horizontal="center"') +              // 5 date
      xf(165, 0, 0, 1, 'vertical="center" horizontal="right"') +               // 6 decimal
      xf(0, 4, 0, 0, 'vertical="center"') +                                    // 7 title
      xf(0, 3, 0, 0, 'vertical="center"') +                                    // 8 subtitle
      xf(164, 2, 3, 2, 'vertical="center" horizontal="right"') +               // 9 total number
      '</cellXfs>';

    var cellStyleXfs = '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>';
    var cellStyles = '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>';

    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
      numFmts + fonts + fills + borders + cellStyleXfs + cellXfs + cellStyles + '</styleSheet>';
  }

  /* ---------------------------------------------------------------- sheets */
  function cellXml(ref, value, styleIdx) {
    if (value === null || value === undefined || value === '') return '';
    if (typeof value === 'number' && isFinite(value)) {
      return '<c r="' + ref + '" s="' + styleIdx + '"><v>' + value + '</v></c>';
    }
    if (value && typeof value === 'object' && value.formula) {
      var cached = typeof value.value === 'number' && isFinite(value.value) ? '<v>' + value.value + '</v>' : '';
      return '<c r="' + ref + '" s="' + styleIdx + '"><f>' + esc(value.formula) + '</f>' + cached + '</c>';
    }
    return '<c r="' + ref + '" s="' + styleIdx + '" t="inlineStr"><is><t>' + esc(value) + '</t></is></c>';
  }

  function sheetXml(sheet) {
    var rows = [];
    var maxCol = Math.max(1, sheet.cols.length);
    var title = sheet.title || sheet.name;
    var startRow = 1 + (sheet.subtitle ? 1 : 0) + 1; // 제목/부제 + 한 줄 여백

    // 제목
    rows.push('<row r="1" ht="26" customHeight="1">' + cellXml('A1', title, 7) +
      (maxCol > 1 ? '<c r="' + colLetter(maxCol) + '1" s="7"/>' : '') + '</row>');
    if (sheet.subtitle) {
      rows.push('<row r="2" ht="16" customHeight="1">' + cellXml('A2', sheet.subtitle, 8) + '</row>');
    }
    if (sheet.note) {
      rows.push('<row r="3" ht="16" customHeight="1">' + cellXml('A3', sheet.note, 8) + '</row>');
    }
    // 헤더
    var headRow = startRow;
    var headCells = sheet.cols.map(function (col, ci) {
      return cellXml(colLetter(ci + 1) + headRow, col.label || '', 1);
    }).join('');
    rows.push('<row r="' + headRow + '" ht="24" customHeight="1">' + headCells + '</row>');

    // 본문
    var firstData = headRow + 1;
    (sheet.rows || []).forEach(function (row, ri) {
      var r = firstData + ri;
      var cells = row.map(function (v, ci) {
        var col = sheet.cols[ci] || {};
        var style = col.type === 'number' ? 3 : col.type === 'percent' ? 4 : col.type === 'date' ? 5 : col.type === 'decimal' ? 6 : 2;
        var val = v;
        if (col.type === 'number' || col.type === 'decimal' || col.type === 'percent') {
          var n = typeof v === 'number' ? v : C.toNumber(v);
          if (n !== null && isFinite(n)) val = col.type === 'percent' && Math.abs(n) > 1 ? n / 100 : n;
          else val = v === null || v === undefined ? '' : v;
        }
        return cellXml(colLetter(ci + 1) + r, val, style);
      }).join('');
      rows.push('<row r="' + r + '" ht="19" customHeight="1">' + cells + '</row>');
    });

    var lastData = firstData + (sheet.rows || []).length - 1;

    // 합계/평균 행
    if (sheet.totals !== false && (sheet.rows || []).length) {
      var t = lastData + 1;
      var tCells = sheet.cols.map(function (col, ci) {
        var ref = colLetter(ci + 1);
        if (ci === 0) return '<c r="' + ref + t + '" s="2"><is><t>' + esc(sheet.totalLabel || '합계') + '</t></is></c>';
        if (col.type === 'number' || col.type === 'decimal' || col.type === 'percent') {
          var isPct = col.type === 'percent';
          return cellXml(ref + t, { formula: (isPct ? 'AVERAGE' : 'SUM') + '(' + ref + firstData + ':' + ref + lastData + ')', value: null }, 9);
        }
        if (col.type === 'date') return '';
        return '<c r="' + ref + t + '" s="2"><is><t></t></is></c>';
      }).join('');
      rows.push('<row r="' + t + '" ht="22" customHeight="1">' + tCells + '</row>');
    }

    var cols = '<cols>' + sheet.cols.map(function (col, ci) {
      return '<col min="' + (ci + 1) + '" max="' + (ci + 1) + '" width="' + (col.width || 14) + '" customWidth="1"/>';
    }).join('') + '</cols>';

    var dimension = 'A1:' + colLetter(maxCol) + Math.max(1, lastData + 1);

    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" ' +
      'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
      '<dimension ref="' + dimension + '"/>' +
      '<sheetViews><sheetView workbookViewId="0">' +
      '<pane ySplit="' + headRow + '" topLeftCell="A' + (headRow + 1) + '" activePane="bottomLeft" state="frozen"/>' +
      '<selection pane="bottomLeft" activeCell="A' + firstData + '" sqref="A' + firstData + '"/>' +
      '</sheetView></sheetViews>' +
      '<sheetFormatPr defaultRowHeight="19"/>' +
      cols +
      '<sheetData>' + rows.join('') + '</sheetData>' +
      '<pageMargins left="0.5" right="0.5" top="0.6" bottom="0.6" header="0.3" footer="0.3"/>' +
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
    if (!sheets.length) sheets = [{ name: 'Sheet1', title: workbook.title || '데이터', cols: [{ label: '항목' }], rows: [] }];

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

  Relay.xlsx = { build: build, sheetXml: sheetXml, stylesXml: stylesXml, colLetter: colLetter };
})(window);
