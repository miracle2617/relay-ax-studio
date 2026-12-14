/* ==========================================================================
   RELAY AX STUDIO · pptx.js
   의존성 없는 PowerPoint(.pptx) 빌더 — 16:9 와이드, 표·인사이트·실행계획 슬라이드
   ISO/IEC 29500 준수: algn="ctr", 6자리 srgbClr, 빈 텍스트상자의 a:p 보장
   ========================================================================== */
(function (global) {
  'use strict';
  var Relay = (global.Relay = global.Relay || {});
  var C = Relay.core;
  var esc = C.escXml;

  var EMU = 914400;
  var SW = 12192000;
  var SH = 6858000;
  function inch(v) { return Math.round(v * EMU); }

  var INK = '14181D';
  var BODY = '2C333A';
  var MUTED = '6B7480';
  var LINE = 'DFE4E8';
  var SOFT = 'F5F7F6';
  var ACCENT = '1F6F5C';
  var ACCENT_LIGHT = '8FBFB0';
  var PAPER = 'FFFFFF';

  function hex(v, fb) {
    var s = String(v === null || v === undefined ? '' : v).trim().replace(/^#/, '').toUpperCase();
    if (/^[0-9A-F]{8}$/.test(s)) s = s.slice(2);
    if (/^[0-9A-F]{3}$/.test(s)) s = s.split('').map(function (c) { return c + c; }).join('');
    return /^[0-9A-F]{6}$/.test(s) ? s : (fb || '000000');
  }
  function algnOf(v) {
    var s = String(v || '').toLowerCase();
    if (s === 'c' || s === 'center' || s === 'ctr') return 'ctr';
    if (s === 'r' || s === 'right') return 'r';
    if (s === 'just' || s === 'justify') return 'just';
    return 'l';
  }

  function run(text, o) {
    o = o || {};
    return '<a:r><a:rPr lang="ko-KR" sz="' + Math.round((o.size || 10) * 100) + '"' +
      (o.bold ? ' b="1"' : '') + ' dirty="0">' +
      '<a:solidFill><a:srgbClr val="' + hex(o.color, INK) + '"/></a:solidFill>' +
      (o.spacing ? '<a:latin typeface="Segoe UI"/><a:ea typeface="맑은 고딕"/>' : '<a:latin typeface="Segoe UI"/><a:ea typeface="맑은 고딕"/>') +
      '</a:rPr><a:t>' + esc(text) + '</a:t></a:r>';
  }

  function para(text, o) {
    o = o || {};
    var ppr = '<a:pPr algn="' + algnOf(o.align) + '">' +
      '<a:lnSpc><a:spcPct val="' + Math.round((o.line || 1.18) * 100000) + '"/></a:lnSpc>' +
      '<a:spcBef><a:spcPts val="' + Math.round((o.before || 0) * 100) + '"/></a:spcBef>' +
      '<a:spcAft><a:spcPts val="' + Math.round((o.after === undefined ? 2 : o.after) * 100) + '"/></a:spcAft>' +
      '<a:buNone/></a:pPr>';
    var inner = Array.isArray(text) ? text.map(function (piece) {
      return typeof piece === 'string' ? run(piece, o) : run(piece.text, Object.assign({}, o, piece));
    }).join('') : run(text, o);
    return '<a:p>' + ppr + inner + '</a:p>';
  }

  function textBox(id, x, y, w, h, paras, o) {
    o = o || {};
    var body = Array.isArray(paras) ? paras.join('') : para(paras, o);
    if (!body) body = '<a:p><a:endParaRPr lang="ko-KR"/></a:p>';
    return '<p:sp><p:nvSpPr><p:cNvPr id="' + id + '" name="TextBox ' + id + '"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr>' +
      '<p:spPr><a:xfrm><a:off x="' + x + '" y="' + y + '"/><a:ext cx="' + w + '" cy="' + h + '"/></a:xfrm>' +
      '<a:prstGeom prst="rect"><a:avLst/></a:prstGeom>' +
      (o.fill ? '<a:solidFill><a:srgbClr val="' + hex(o.fill) + '"/></a:solidFill>' : '<a:noFill/>') +
      '<a:ln>' + (o.line ? '<a:solidFill><a:srgbClr val="' + hex(o.line) + '"/></a:solidFill>' : '<a:noFill/>') + '</a:ln>' +
      '</p:spPr>' +
      '<p:txBody><a:bodyPr wrap="square" anchor="' + (o.anchor || 't') + '" lIns="0" tIns="0" rIns="0" bIns="0"><a:noAutofit/></a:bodyPr>' +
      '<a:lstStyle/>' + body + '</p:txBody></p:sp>';
  }

  function rect(id, x, y, w, h, fill, radius) {
    return '<p:sp><p:nvSpPr><p:cNvPr id="' + id + '" name="Rect ' + id + '"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr>' +
      '<p:spPr><a:xfrm><a:off x="' + x + '" y="' + y + '"/><a:ext cx="' + w + '" cy="' + h + '"/></a:xfrm>' +
      '<a:prstGeom prst="' + (radius ? 'roundRect' : 'rect') + '"><a:avLst>' +
      (radius ? '<a:gd name="adj" fmla="val ' + Math.round(radius * 100000) + '"/>' : '') + '</a:avLst></a:prstGeom>' +
      '<a:solidFill><a:srgbClr val="' + hex(fill) + '"/></a:solidFill>' +
      '<a:ln><a:noFill/></a:ln></p:spPr>' +
      '<p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:endParaRPr lang="ko-KR"/></a:p></p:txBody></p:sp>';
  }

  function line(id, x, y, w, h, color) {
    return '<p:sp><p:nvSpPr><p:cNvPr id="' + id + '" name="Line ' + id + '"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr>' +
      '<p:spPr><a:xfrm><a:off x="' + x + '" y="' + y + '"/><a:ext cx="' + w + '" cy="' + h + '"/></a:xfrm>' +
      '<a:prstGeom prst="rect"><a:avLst/></a:prstGeom>' +
      '<a:solidFill><a:srgbClr val="' + hex(color) + '"/></a:solidFill><a:ln><a:noFill/></a:ln></p:spPr>' +
      '<p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:endParaRPr lang="ko-KR"/></a:p></p:txBody></p:sp>';
  }

  function tableShape(id, x, y, w, rows, o) {
    o = o || {};
    var nCols = Math.max.apply(null, rows.map(function (r) { return r.length; }));
    var weights = o.weights && o.weights.length === nCols ? o.weights : new Array(nCols).fill(1);
    var sum = weights.reduce(function (a, b) { return a + b; }, 0);
    var cols = weights.map(function (wt) { return Math.round((wt / sum) * w); });
    var headH = inch(o.headH || 0.34);
    var rowH = inch(o.rowH || 0.3);
    var h = headH + rowH * Math.max(0, rows.length - 1);

    var trs = rows.map(function (row, ri) {
      var isHead = ri === 0 && o.header !== false;
      var cells = [];
      for (var ci = 0; ci < nCols; ci++) {
        var val = row[ci] === undefined || row[ci] === null ? '' : String(row[ci]);
        var align = isHead ? (ci === 0 ? 'l' : 'r') : (o.aligns && o.aligns[ci] ? o.aligns[ci] : (ci === 0 ? 'l' : 'r'));
        cells.push('<a:tc><a:txBody><a:bodyPr/><a:lstStyle/>' +
          '<a:p><a:pPr algn="' + algnOf(align) + '"><a:buNone/></a:pPr>' +
          run(val, { size: isHead ? (o.headSize || 8.5) : (o.size || 9), bold: isHead, color: isHead ? PAPER : INK }) + '</a:p></a:txBody>' +
          '<a:tcPr marL="' + inch(0.08) + '" marR="' + inch(0.08) + '" marT="' + inch(0.03) + '" marB="' + inch(0.03) + '" anchor="ctr">' +
          '<a:lnB w="6350"><a:solidFill><a:srgbClr val="' + (isHead ? ACCENT : LINE) + '"/></a:solidFill></a:lnB>' +
          '<a:solidFill><a:srgbClr val="' + (isHead ? ACCENT : (ri % 2 === 0 ? PAPER : SOFT)) + '"/></a:solidFill>' +
          '</a:tcPr></a:tc>');
      }
      return '<a:tr h="' + (isHead ? headH : rowH) + '">' + cells.join('') + '</a:tr>';
    }).join('');

    return '<p:graphicFrame><p:nvGraphicFramePr><p:cNvPr id="' + id + '" name="Table ' + id + '"/>' +
      '<p:cNvGraphicFramePr><a:graphicFrameLocks noGrp="1"/></p:cNvGraphicFramePr><p:nvPr/></p:nvGraphicFramePr>' +
      '<p:xfrm><a:off x="' + x + '" y="' + y + '"/><a:ext cx="' + w + '" cy="' + h + '"/></p:xfrm>' +
      '<a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/table">' +
      '<a:tbl><a:tblPr firstRow="1" bandRow="1"/><a:tblGrid>' +
      cols.map(function (cw) { return '<a:gridCol w="' + cw + '"/>'; }).join('') +
      '</a:tblGrid>' + trs + '</a:tbl></a:graphicData></a:graphic></p:graphicFrame>';
  }

  function slideXml(shapes, bg) {
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" ' +
      'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" ' +
      'xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">' +
      '<p:cSld>' + (bg ? '<p:bg><p:bgPr><a:solidFill><a:srgbClr val="' + hex(bg) + '"/></a:solidFill><a:effectLst/></p:bgPr></p:bg>' : '') +
      '<p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>' +
      '<p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>' +
      shapes.join('') + '</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>';
  }

  /* ------------------------------------------------------------ theme/part */
  var THEME = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="Relay AX">' +
    '<a:themeElements><a:clrScheme name="Relay AX">' +
    '<a:dk1><a:srgbClr val="14181D"/></a:dk1><a:lt1><a:srgbClr val="FFFFFF"/></a:lt1>' +
    '<a:dk2><a:srgbClr val="24303B"/></a:dk2><a:lt2><a:srgbClr val="F5F7F6"/></a:lt2>' +
    '<a:accent1><a:srgbClr val="1F6F5C"/></a:accent1><a:accent2><a:srgbClr val="8FBFB0"/></a:accent2>' +
    '<a:accent3><a:srgbClr val="2C333A"/></a:accent3><a:accent4><a:srgbClr val="D9DEE5"/></a:accent4>' +
    '<a:accent5><a:srgbClr val="B06A3B"/></a:accent5><a:accent6><a:srgbClr val="6B7480"/></a:accent6>' +
    '<a:hlink><a:srgbClr val="1F6F5C"/></a:hlink><a:folHlink><a:srgbClr val="6B7480"/></a:folHlink>' +
    '</a:clrScheme>' +
    '<a:fontScheme name="Relay AX"><a:majorFont><a:latin typeface="Segoe UI"/><a:ea typeface="맑은 고딕"/><a:cs typeface=""/></a:majorFont>' +
    '<a:minorFont><a:latin typeface="Segoe UI"/><a:ea typeface="맑은 고딕"/><a:cs typeface=""/></a:minorFont></a:fontScheme>' +
    '<a:fmtScheme name="Relay AX">' +
    '<a:fillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill>' +
    '<a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:fillStyleLst>' +
    '<a:lnStyleLst><a:ln w="6350"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln>' +
    '<a:ln w="12700"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln>' +
    '<a:ln w="19050"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln></a:lnStyleLst>' +
    '<a:effectStyleLst><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle>' +
    '<a:effectStyle><a:effectLst/></a:effectStyle></a:effectStyleLst>' +
    '<a:bgFillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill>' +
    '<a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:bgFillStyleLst></a:fmtScheme></a:themeElements>' +
    '<a:objectDefaults/><a:extraClrSchemeLst/></a:theme>';

  var MASTER = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<p:sldMaster xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" ' +
    'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" ' +
    'xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">' +
    '<p:cSld><p:bg><p:bgRef idx="1001"><a:schemeClr val="bg1"/></p:bgRef></p:bg><p:spTree>' +
    '<p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>' +
    '<p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>' +
    '</p:spTree></p:cSld>' +
    '<p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" ' +
    'accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/>' +
    '<p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst>' +
    '<p:txStyles><p:titleStyle><a:lvl1pPr algn="l"><a:defRPr sz="2800" b="1"/></a:lvl1pPr></p:titleStyle>' +
    '<p:bodyStyle><a:lvl1pPr algn="l"><a:defRPr sz="1400"/></a:lvl1pPr></p:bodyStyle>' +
    '<p:otherStyle><a:lvl1pPr algn="l"><a:defRPr sz="1200"/></a:lvl1pPr></p:otherStyle></p:txStyles></p:sldMaster>';

  var LAYOUT = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<p:sldLayout xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" ' +
    'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" ' +
    'xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" type="blank" preserve="1">' +
    '<p:cSld name="Blank"><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>' +
    '<p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>' +
    '</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>';

  var PRES_PROPS = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<p:presentationPr xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" ' +
    'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" ' +
    'xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"/>';

  var VIEW_PROPS = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<p:viewPr xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" ' +
    'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" ' +
    'xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">' +
    '<p:normalViewPr><p:restoredLeft sz="15620"/><p:restoredTop sz="94660"/></p:normalViewPr>' +
    '<p:gridSpacing cx="72008" cy="72008"/></p:viewPr>';

  /* ------------------------------------------------------------- slides */
  function coverSlide(deck, idStart) {
    var id = idStart;
    var s = [];
    s.push(rect(id++, 0, 0, SW, SH, INK));
    s.push(rect(id++, 0, 0, inch(0.14), SH, ACCENT));
    s.push(textBox(id++, inch(0.9), inch(0.75), inch(7), inch(0.3),
      [para('RELAY AX STUDIO · ' + (deck.typeLabel || '업무 자동화 산출물'), { size: 10, color: ACCENT_LIGHT, bold: true })], {}));
    s.push(textBox(id++, inch(0.9), inch(1.55), inch(9.4), inch(2.4),
      [para(deck.title || '업무 보고서', { size: 40, color: PAPER, bold: true, line: 1.08, after: 10 })], {}));
    s.push(rect(id++, inch(0.9), inch(3.95), inch(1.1), inch(0.06), ACCENT));
    s.push(textBox(id++, inch(0.9), inch(4.25), inch(8.6), inch(1.2),
      [para(deck.subtitle || '', { size: 14, color: 'C6CFCB', line: 1.45 })], {}));
    var meta = [['작성', (deck.meta && deck.meta.author) || '박영준'],
      ['일자', deck.date || C.fmtKoreanDate(new Date())],
      ['데이터', deck.sourceLabel || '스마트 엔진']];
    meta.forEach(function (m, i) {
      s.push(textBox(id++, inch(0.9 + i * 3.1), inch(6.15), inch(2.8), inch(0.26),
        [para(m[0], { size: 8, color: MUTED, bold: true })], {}));
      s.push(textBox(id++, inch(0.9 + i * 3.1), inch(6.42), inch(2.8), inch(0.34),
        [para(m[1], { size: 10.5, color: 'E8EDEA' })], {}));
    });
    s.push(textBox(id++, inch(10.2), inch(0.6), inch(2.3), inch(0.8),
      [para('01', { size: 40, color: '2A3B36', bold: true, align: 'r' })], {}));
    return s;
  }

  /** 긴 제목이 상자를 넘지 않도록 크기를 줄인다 */
  function titleSize(text) {
    var n = String(text || '').length;
    if (n > 46) return 18;
    if (n > 34) return 21;
    if (n > 24) return 23.5;
    return 26;
  }

  function headerShapes(id, eyebrow, title) {
    var s = [];
    s.push(rect(id++, 0, 0, SW, inch(0.08), ACCENT));
    s.push(textBox(id++, inch(0.9), inch(0.55), inch(9.5), inch(0.26),
      [para(eyebrow, { size: 9, color: ACCENT, bold: true })], {}));
    s.push(textBox(id++, inch(0.9), inch(0.85), inch(11.4), inch(0.75),
      [para(title, { size: titleSize(title), color: INK, bold: true, line: 1.12 })], {}));
    s.push(line(id++, inch(0.9), inch(1.66), inch(11.5), inch(0.012), LINE));
    return s;
  }

  function footerShapes(id, page, total) {
    return [
      textBox(id++, inch(0.9), inch(6.55), inch(6), inch(0.24),
        [para('RELAY AX STUDIO', { size: 8, color: MUTED })], {}),
      textBox(id++, inch(11.4), inch(6.55), inch(1), inch(0.24),
        [para(page + ' / ' + total, { size: 8, color: MUTED, align: 'r' })], {})
    ];
  }

  function summarySlide(deck, idStart, page, total) {
    var id = idStart, s = [];
    s.push(rect(id++, 0, 0, SW, inch(0.08), ACCENT));
    s = s.concat(headerShapes(id, 'SUMMARY · 결론', deck.summaryTitle || '한눈에 보는 결론'));
    id += 10;
    var lead = deck.lead || deck.subtitle || '';
    s.push(textBox(id++, inch(0.9), inch(1.95), inch(11.5), inch(1.15),
      [para(C.truncate(lead, 230), { size: lead.length > 150 ? 11.5 : 13, color: BODY, line: 1.5 })], {}));
    var kpis = (deck.kpis || []).slice(0, 4);
    var cw = kpis.length ? Math.min(inch(2.75), Math.floor(inch(11.5) / kpis.length) - inch(0.12)) : inch(2.75);
    kpis.forEach(function (k, i) {
      var x = inch(0.9) + i * (cw + inch(0.14));
      s.push(rect(id++, x, inch(3.35), cw, inch(1.55), SOFT, 0.06));
      s.push(rect(id++, x, inch(3.35), inch(0.05), inch(1.55), ACCENT));
      s.push(textBox(id++, x + inch(0.25), inch(3.55), cw - inch(0.4), inch(0.24),
        [para(k.label || '', { size: 9, color: MUTED, bold: true })], {}));
      s.push(textBox(id++, x + inch(0.25), inch(3.85), cw - inch(0.4), inch(0.5),
        [para(k.value || '', { size: 21, color: INK, bold: true })], {}));
      s.push(textBox(id++, x + inch(0.25), inch(4.4), cw - inch(0.4), inch(0.4),
        [para(k.note || '', { size: 8, color: MUTED })], {}));
    });
    var points = deck.summaryPoints || [];
    if (points.length) {
      s.push(textBox(id++, inch(0.9), inch(5.2), inch(11.5), inch(0.28),
        [para('이번 실행에서 확인한 것', { size: 9.5, color: ACCENT, bold: true })], {}));
      var txt = points.slice(0, 3).map(function (p) { return '— ' + p; }).join('\n');
      s.push(textBox(id++, inch(0.9), inch(5.55), inch(11.5), inch(0.8),
        [para(txt, { size: 10.5, color: BODY, line: 1.5 })], {}));
    }
    s = s.concat(footerShapes(id, page, total));
    return s;
  }

  function tableSlide(section, idStart, page, total, idx) {
    var id = idStart, s = [];
    s.push(rect(id++, 0, 0, SW, inch(0.08), ACCENT));
    s = s.concat(headerShapes(id, 'DATA · ' + (section.heading || '데이터'), C.truncate(section.takeaway || section.heading || '데이터 요약', 62)));
    id += 10;
    if (section.lead) {
      s.push(textBox(id++, inch(0.9), inch(1.9), inch(11.5), inch(0.5),
        [para(C.truncate(section.lead, 240), { size: 11, color: BODY, line: 1.4 })], {}));
    }
    var rows = [section.table.cols].concat(section.table.rows);
    var maxRows = 9;
    var cut = rows.length > maxRows;
    var shown = rows.slice(0, maxRows);
    s.push(tableShape(id++, inch(0.9), inch(2.5), inch(11.5), shown, {
      weights: section.table.weights, aligns: section.table.aligns, size: 9, headSize: 8.5
    }));
    if (cut) {
      s.push(textBox(id++, inch(0.9), inch(6.0), inch(11.5), inch(0.25),
        [para('전체 ' + (rows.length - 1) + '행 중 ' + (maxRows - 1) + '행 표시 · 전체 데이터는 Excel 산출물 참조', { size: 8, color: MUTED })], {}));
    }
    s = s.concat(footerShapes(id, page, total));
    return s;
  }

  function insightSlide(section, idStart, page, total, idx) {
    var id = idStart, s = [];
    s.push(rect(id++, 0, 0, SW, inch(0.08), ACCENT));
    s = s.concat(headerShapes(id, 'INSIGHT · ' + (section.heading || '해석'), C.truncate(section.takeaway || section.heading || '인사이트', 62)));
    id += 10;
    var bullets = (section.bullets || []).slice(0, 4);
    bullets.forEach(function (b, i) {
      var y = inch(2.0) + i * inch(1.02);
      s.push(rect(id++, inch(0.9), y, inch(0.42), inch(0.42), ACCENT, 0.2));
      s.push(textBox(id++, inch(0.9), y + inch(0.08), inch(0.42), inch(0.3),
        [para(String(i + 1), { size: 11, color: PAPER, bold: true, align: 'ctr' })], {}));
      s.push(textBox(id++, inch(1.55), y, inch(10.6), inch(0.85),
        [para(b, { size: 11.5, color: BODY, line: 1.4 })], {}));
    });
    if (section.note) {
      s.push(textBox(id++, inch(0.9), inch(6.0), inch(11.5), inch(0.3),
        [para(section.note, { size: 8.5, color: MUTED })], {}));
    }
    s = s.concat(footerShapes(id, page, total));
    return s;
  }

  function planSlide(actions, idStart, page, total) {
    var id = idStart, s = [];
    s.push(rect(id++, 0, 0, SW, inch(0.08), ACCENT));
    s = s.concat(headerShapes(id, 'NEXT · 실행 계획', '담당·기한이 지정된 실행 항목 ' + actions.length + '개'));
    id += 10;
    var rows = [['No', '할 일', '담당', '기한', '상태']].concat(actions.slice(0, 9).map(function (a, i) {
      return [String(i + 1), C.truncate(a.task, 60), a.owner || '—', a.due || '—', a.status || '대기'];
    }));
    s.push(tableShape(id++, inch(0.9), inch(2.1), inch(11.5), rows, {
      weights: [0.5, 6.4, 1.3, 1.4, 1.1], aligns: ['l', 'l', 'l', 'l', 'l'], size: 9.5, rowH: 0.36
    }));
    s.push(textBox(id++, inch(0.9), inch(6.0), inch(11.5), inch(0.3),
      [para('외부로 나가는 발송은 「먼저 묻기」 권한에서 승인 카드를 거칩니다.', { size: 8.5, color: MUTED })], {}));
    s = s.concat(footerShapes(id, page, total));
    return s;
  }

  function closingSlide(deck, idStart, page, total) {
    var id = idStart, s = [];
    s.push(rect(id++, 0, 0, SW, SH, INK));
    s.push(textBox(id++, inch(0.9), inch(2.2), inch(10), inch(0.3),
      [para('RELAY AX STUDIO', { size: 10, color: ACCENT_LIGHT, bold: true })], {}));
    s.push(textBox(id++, inch(0.9), inch(2.6), inch(10.5), inch(1.0),
      [para('다음 단계는 승인된 실행입니다.', { size: 30, color: PAPER, bold: true, line: 1.15 })], {}));
    s.push(textBox(id++, inch(0.9), inch(3.75), inch(9.8), inch(0.9),
      [para('이 문서는 초안이며, 외부 발송·API 호출은 담당자의 허락을 받은 뒤 실행됩니다.', { size: 12, color: 'C6CFCB', line: 1.45 })], {}));
    s.push(textBox(id++, inch(0.9), inch(5.4), inch(9), inch(0.3),
      [para(deck.footer || 'relayax.com · miracle2617.github.io/relay-ax-studio', { size: 9, color: MUTED })], {}));
    s = s.concat(footerShapes(id, page, total));
    return s;
  }

  function build(report) {
    var deck = {
      title: report.title,
      subtitle: report.subtitle,
      lead: report.lead,
      kpis: report.kpis || [],
      meta: report.meta || {},
      date: report.date,
      typeLabel: report.typeLabel,
      sourceLabel: report.sourceLabel,
      summaryTitle: report.summaryTitle,
      summaryPoints: report.summaryPoints || [],
      footer: report.footer
    };
    var slides = [];
    slides.push({ xml: function (p, t) { return coverSlide(deck, 2); }, size: 'cover' });

    var bodySections = (report.sections || []).filter(function (s) { return (s.table && s.table.rows && s.table.rows.length) || (s.bullets && s.bullets.length); });
    var total = 2 + Math.min(6, bodySections.length) + (report.actions && report.actions.length ? 1 : 0) + 1;

    slides.push({ xml: function (p, t) { return summarySlide(deck, 2, p, t); } });

    var page = 3;
    bodySections.slice(0, 6).forEach(function (sec, i) {
      if (sec.table && sec.table.rows && sec.table.rows.length) {
        slides.push({ xml: function (p, t) { return tableSlide(sec, 2, p, t, String(i + 1)); } });
      } else {
        slides.push({ xml: function (p, t) { return insightSlide(sec, 2, p, t, String(i + 1)); } });
      }
      page++;
    });

    if (report.actions && report.actions.length) {
      slides.push({ xml: function (p, t) { return planSlide(report.actions, 2, p, t); } });
    }
    slides.push({ xml: function (p, t) { return closingSlide(deck, 2, p, t); } });

    total = slides.length;

    var files = [
      { name: '[Content_Types].xml', data: contentTypes(slides.length) },
      { name: '_rels/.rels', data: rootRels() },
      { name: 'ppt/presentation.xml', data: presentationXml(slides.length) },
      { name: 'ppt/_rels/presentation.xml.rels', data: presentationRels(slides.length) },
      { name: 'ppt/theme/theme1.xml', data: THEME },
      { name: 'ppt/slideMasters/slideMaster1.xml', data: MASTER },
      { name: 'ppt/slideMasters/_rels/slideMaster1.xml.rels', data: masterRels() },
      { name: 'ppt/slideLayouts/slideLayout1.xml', data: LAYOUT },
      { name: 'ppt/slideLayouts/_rels/slideLayout1.xml.rels', data: layoutRels() },
      { name: 'ppt/presProps.xml', data: PRES_PROPS },
      { name: 'ppt/viewProps.xml', data: VIEW_PROPS },
      { name: 'docProps/core.xml', data: coreXml(report.title) },
      { name: 'docProps/app.xml', data: appXml(slides.length) }
    ];
    slides.forEach(function (sl, i) {
      files.push({ name: 'ppt/slides/slide' + (i + 1) + '.xml', data: slideXml(sl.xml(i + 1, total), null) });
      files.push({ name: 'ppt/slides/_rels/slide' + (i + 1) + '.xml.rels', data: slideRels() });
    });
    return Relay.zip.zip(files);
  }

  function presentationXml(count) {
    var ids = [];
    for (var i = 0; i < count; i++) {
      ids.push('<p:sldId id="' + (256 + i) + '" r:id="rId' + (i + 2) + '"/>');
    }
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<p:presentation xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" ' +
      'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" ' +
      'xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" saveSubsetFonts="1">' +
      '<p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst>' +
      '<p:sldIdLst>' + ids.join('') + '</p:sldIdLst>' +
      '<p:sldSz cx="' + SW + '" cy="' + SH + '"/>' +
      '<p:notesSz cx="6858000" cy="9144000"/>' +
      '<p:defaultTextStyle><a:defPPr><a:defRPr lang="ko-KR"/></a:defPPr></p:defaultTextStyle>' +
      '</p:presentation>';
  }

  function presentationRels(count) {
    var rels = '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="slideMasters/slideMaster1.xml"/>';
    for (var i = 0; i < count; i++) {
      rels += '<Relationship Id="rId' + (i + 2) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide' + (i + 1) + '.xml"/>';
    }
    var base = count + 2;
    rels += '<Relationship Id="rId' + base + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/presProps" Target="presProps.xml"/>' +
      '<Relationship Id="rId' + (base + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/viewProps" Target="viewProps.xml"/>' +
      '<Relationship Id="rId' + (base + 2) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="theme/theme1.xml"/>';
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + rels + '</Relationships>';
  }

  function masterRels() {
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>' +
      '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="../theme/theme1.xml"/>' +
      '</Relationships>';
  }

  function layoutRels() {
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="../slideMasters/slideMaster1.xml"/>' +
      '</Relationships>';
  }

  function slideRels() {
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>' +
      '</Relationships>';
  }

  function contentTypes(count) {
    var overrides = '';
    for (var i = 0; i < count; i++) {
      overrides += '<Override PartName="/ppt/slides/slide' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>';
    }
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
      '<Default Extension="xml" ContentType="application/xml"/>' +
      '<Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/>' +
      '<Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml"/>' +
      '<Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml"/>' +
      '<Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/>' +
      '<Override PartName="/ppt/presProps.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presProps+xml"/>' +
      '<Override PartName="/ppt/viewProps.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.viewProps+xml"/>' +
      overrides +
      '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>' +
      '<Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/>' +
      '</Types>';
  }

  function rootRels() {
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="ppt/presentation.xml"/>' +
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

  function appXml(n) {
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties" ' +
      'xmlns:vt="http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes">' +
      '<Application>RELAY AX STUDIO</Application><PresentationFormat>Widescreen</PresentationFormat>' +
      '<Slides>' + n + '</Slides><Company>Relay AX</Company><AppVersion>16.0000</AppVersion></Properties>';
  }

  Relay.pptx = { build: build, slideXml: slideXml, _internals: { coverSlide: coverSlide, summarySlide: summarySlide, tableSlide: tableSlide } };
})(window);
