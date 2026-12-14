/* ==========================================================================
   RELAY AX STUDIO · yaml.js
   relay.yaml 매니페스트용 YAML 서브셋 파서·직렬화기 (2-space, 블록 스칼라 지원)
   - 주석(#), 따옴표 문자열, 블록 스칼라(|, >), 인라인 배열/객체, 리스트 오브 맵
   - 실패는 조용히 넘기지 않는다: 줄 번호가 붙은 오류를 던진다 (fail-loud)
   ========================================================================== */
(function (global) {
  'use strict';
  var Relay = (global.Relay = global.Relay || {});

  function YamlError(message, line) {
    var e = new Error(message + (line ? ' (' + line + '번째 줄)' : ''));
    e.name = 'YamlError';
    e.line = line || 0;
    return e;
  }

  /* ------------------------------------------------------------- comments */
  function stripComment(line) {
    var inS = false, inD = false;
    for (var i = 0; i < line.length; i++) {
      var ch = line.charAt(i);
      if (inS) {
        if (ch === "'") inS = false;
      } else if (inD) {
        if (ch === '\\') i++;
        else if (ch === '"') inD = false;
      } else if (ch === "'") inS = true;
      else if (ch === '"') inD = true;
      else if (ch === '#' && (i === 0 || line.charAt(i - 1) === ' ' || line.charAt(i - 1) === '\t')) {
        return line.slice(0, i);
      }
    }
    return line;
  }

  /* --------------------------------------------------------------- scalar */
  function parseScalar(raw, line) {
    var v = String(raw).trim();
    if (v === '' || v === '~' || v === 'null' || v === 'Null' || v === 'NULL') return null;
    if (v === 'true' || v === 'True') return true;
    if (v === 'false' || v === 'False') return false;
    if (v === '[]') return [];
    if (v === '{}') return {};
    if (/^-?\d+$/.test(v)) {
      var n = Number(v);
      return Number.isSafeInteger(n) ? n : v;
    }
    if (/^-?\d+\.\d+$/.test(v)) return Number(v);
    if (v.charAt(0) === '"' && v.charAt(v.length - 1) === '"' && v.length > 1) {
      var body = v.slice(1, -1);
      return body.replace(/\\n/g, '\n').replace(/\\t/g, '\t').replace(/\\"/g, '"').replace(/\\\\/g, '\\');
    }
    if (v.charAt(0) === "'" && v.charAt(v.length - 1) === "'" && v.length > 1) {
      return v.slice(1, -1).replace(/''/g, "'");
    }
    if (v.charAt(0) === '[' && v.charAt(v.length - 1) === ']') {
      var inner = v.slice(1, -1).trim();
      if (!inner) return [];
      return splitTop(inner, ',').map(function (p) { return parseScalar(p, line); });
    }
    if (v.charAt(0) === '{' && v.charAt(v.length - 1) === '}') {
      var body2 = v.slice(1, -1).trim();
      var obj = {};
      if (!body2) return obj;
      splitTop(body2, ',').forEach(function (pair) {
        var idx = findColon(pair);
        if (idx < 0) throw YamlError('인라인 객체에 ":" 가 없습니다: ' + pair, line);
        obj[unquoteKey(pair.slice(0, idx))] = parseScalar(pair.slice(idx + 1), line);
      });
      return obj;
    }
    return v;
  }

  function splitTop(s, sep) {
    var out = [], buf = '', inS = false, inD = false, depth = 0;
    for (var i = 0; i < s.length; i++) {
      var ch = s.charAt(i);
      if (inS) { if (ch === "'") inS = false; buf += ch; continue; }
      if (inD) { if (ch === '\\') { buf += ch + s.charAt(++i); continue; } if (ch === '"') inD = false; buf += ch; continue; }
      if (ch === "'") { inS = true; buf += ch; continue; }
      if (ch === '"') { inD = true; buf += ch; continue; }
      if (ch === '[' || ch === '{') depth++;
      if (ch === ']' || ch === '}') depth--;
      if (ch === sep && depth === 0) { out.push(buf); buf = ''; continue; }
      buf += ch;
    }
    if (buf.trim() !== '' || out.length) out.push(buf);
    return out;
  }

  function findColon(s) {
    var inS = false, inD = false, depth = 0;
    for (var i = 0; i < s.length; i++) {
      var ch = s.charAt(i);
      if (inS) { if (ch === "'") inS = false; continue; }
      if (inD) { if (ch === '\\') { i++; continue; } if (ch === '"') inD = false; continue; }
      if (ch === "'") inS = true;
      else if (ch === '"') inD = true;
      else if (ch === '[' || ch === '{') depth++;
      else if (ch === ']' || ch === '}') depth--;
      else if (ch === ':' && depth === 0) {
        if (i === s.length - 1 || s.charAt(i + 1) === ' ') return i;
      }
    }
    return -1;
  }

  function unquoteKey(k) {
    k = String(k).trim();
    if ((k.charAt(0) === '"' && k.charAt(k.length - 1) === '"') || (k.charAt(0) === "'" && k.charAt(k.length - 1) === "'")) {
      return parseScalar(k, 0);
    }
    return k;
  }

  /* ---------------------------------------------------------------- parse */
  function parse(text) {
    var rawLines = String(text === null || text === undefined ? '' : text).replace(/\r\n/g, '\n').split('\n');
    var tokens = [];
    rawLines.forEach(function (line, idx) {
      var noComment = stripComment(line);
      if (noComment.trim() === '') return;
      var m = noComment.match(/^([ \t]*)/)[0];
      var indent = m.replace(/\t/g, '  ').length;
      tokens.push({ indent: indent, text: noComment.trim(), line: idx + 1, raw: noComment });
    });

    var pos = 0;

    function peek() { return tokens[pos]; }

    function parseBlock(indent) {
      var t = peek();
      if (!t) return null;
      if (t.text.slice(0, 2) === '- ') return parseList(indent);
      if (t.text === '-') return parseList(indent);
      return parseMap(indent);
    }

    function parseMap(indent) {
      var obj = {};
      while (pos < tokens.length) {
        var t = tokens[pos];
        if (t.indent < indent) break;
        if (t.indent > indent) throw YamlError('들여쓰기가 맞지 않습니다: "' + t.text + '"', t.line);
        if (t.text.slice(0, 2) === '- ') break;
        var idx = findColon(t.text);
        if (idx < 0) throw YamlError('"키: 값" 형태가 아닙니다: "' + t.text + '"', t.line);
        var key = unquoteKey(t.text.slice(0, idx));
        var rest = t.text.slice(idx + 1).trim();
        pos++;
        if (rest === '' || rest.charAt(0) === '|' || rest.charAt(0) === '>') {
          if (rest.charAt(0) === '|' || rest.charAt(0) === '>') {
            obj[key] = readBlockScalar(t, rest);
          } else {
            var next = peek();
            if (next && next.indent > indent) obj[key] = parseBlock(next.indent);
            else obj[key] = null;
          }
        } else {
          obj[key] = parseScalar(rest, t.line);
        }
      }
      return obj;
    }

    function readBlockScalar(headerToken, header) {
      var folded = header.charAt(0) === '>';
      var baseIndent = -1;
      var lines = [];
      while (pos < tokens.length && tokens[pos].indent > headerToken.indent) {
        var t = tokens[pos];
        if (baseIndent < 0) baseIndent = t.indent;
        // 블록 스칼라는 주석을 내용으로 취급하지 않도록 원본 라인을 쓴다
        lines.push(rawLines[t.line - 1].replace(/^\t/g, '  ').slice(baseIndent));
        pos++;
      }
      if (!lines.length) return '';
      return folded ? lines.join(' ').replace(/\s+/g, ' ').trim() : lines.join('\n');
    }

    function parseList(indent) {
      var arr = [];
      while (pos < tokens.length) {
        var t = tokens[pos];
        if (t.indent < indent) break;
        if (t.indent > indent) throw YamlError('목록 들여쓰기가 맞지 않습니다: "' + t.text + '"', t.line);
        if (!(t.text === '-' || t.text.slice(0, 2) === '- ')) break;
        var rest = t.text.slice(1).trim();
        if (rest === '') {
          pos++;
          var nx = peek();
          arr.push(nx && nx.indent > indent ? parseBlock(nx.indent) : null);
          continue;
        }
        var ci = findColon(rest);
        var isMapItem = ci > 0 && !/^['"{[]/.test(rest);
        if (isMapItem) {
          // "- key: value" + 이어지는 같은 깊이의 키들
          var itemIndent = indent + 2;
          var synthetic = { indent: itemIndent, text: rest, line: t.line };
          tokens.splice(pos, 1, synthetic);  // 현재 토큰을 map 첫 줄로 교체
          arr.push(parseMap(itemIndent));
          continue;
        }
        if (rest.charAt(0) === '|' || rest.charAt(0) === '>') {
          pos++;
          arr.push(readBlockScalar(t, rest));
          continue;
        }
        arr.push(parseScalar(rest, t.line));
        pos++;
      }
      return arr;
    }

    var first = peek();
    if (!first) return null;
    var value = parseBlock(first.indent);
    if (pos < tokens.length) {
      throw YamlError('해석하지 못한 줄이 남았습니다: "' + tokens[pos].text + '"', tokens[pos].line);
    }
    return value;
  }

  /* ------------------------------------------------------------ stringify */
  var RESERVED = /^(true|false|null|yes|no|on|off|~)$/i;

  function needsQuote(s) {
    if (s === '') return true;
    if (/^[\s\-?:,\[\]{}#&*!|>'"%@`]/.test(s)) return true;
    if (/\s$/.test(s)) return true;
    if (/:( |$)/.test(s)) return true;
    if (/\s#/.test(s)) return true;
    if (/^[-+]?\d+(\.\d+)?$/.test(s)) return true;
    if (RESERVED.test(s)) return true;
    if (/^[\d.]+e\d+$/i.test(s)) return true;
    if (/[{}\[\]]/.test(s) && /^[[{]/.test(s)) return true;
    return false;
  }

  function quote(s) {
    if (needsQuote(s)) return '"' + s.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n') + '"';
    return s;
  }

  function isPlainObject(v) {
    return v && typeof v === 'object' && !Array.isArray(v) && !(v instanceof Date);
  }

  function dumpScalarInList(v) {
    if (v === null || v === undefined) return '~';
    if (typeof v === 'number' || typeof v === 'boolean') return String(v);
    var s = String(v);
    if (s.indexOf('\n') >= 0) return null; // 블록 스칼라 필요
    return quote(s);
  }

  function emit(value, indent, out) {
    var pad = new Array(indent + 1).join(' ');
    if (Array.isArray(value)) {
      if (!value.length) { out.push(pad + '[]'); return; }
      value.forEach(function (item) {
        if (isPlainObject(item)) {
          var keys = Object.keys(item).filter(function (k) { return item[k] !== undefined; });
          if (!keys.length) { out.push(pad + '- {}'); return; }
          keys.forEach(function (k, i) {
            var prefix = i === 0 ? pad + '- ' : pad + '  ';
            emitKeyValue(k, item[k], indent + 2, prefix, out);
          });
        } else if (Array.isArray(item)) {
          out.push(pad + '-');
          emit(item, indent + 2, out);
        } else {
          var sc = dumpScalarInList(item);
          if (sc === null) {
            out.push(pad + '- |');
            String(item).split('\n').forEach(function (l) { out.push(pad + '  ' + l); });
          } else out.push(pad + '- ' + sc);
        }
      });
      return;
    }
    if (isPlainObject(value)) {
      var ks = Object.keys(value).filter(function (k) { return value[k] !== undefined; });
      if (!ks.length) { out.push(pad + '{}'); return; }
      ks.forEach(function (k) { emitKeyValue(k, value[k], indent, pad, out); });
      return;
    }
    out.push(pad + dumpScalarInList(value));
  }

  function emitKeyValue(key, val, indent, prefix, out) {
    var pad = new Array(indent + 1).join(' ');
    var k = needsQuote(key) ? quote(key) : key;
    if (val === null || val === undefined) { out.push(prefix + k + ': ~'); return; }
    if (Array.isArray(val)) {
      if (!val.length) { out.push(prefix + k + ': []'); return; }
      out.push(prefix + k + ':');
      emit(val, indent + 2, out);
      return;
    }
    if (isPlainObject(val)) {
      var ks = Object.keys(val).filter(function (x) { return val[x] !== undefined; });
      if (!ks.length) { out.push(prefix + k + ': {}'); return; }
      out.push(prefix + k + ':');
      emit(val, indent + 2, out);
      return;
    }
    if (typeof val === 'string' && val.indexOf('\n') >= 0) {
      out.push(prefix + k + ': |');
      val.split('\n').forEach(function (l) { out.push(pad + '  ' + l); });
      return;
    }
    out.push(prefix + k + ': ' + dumpScalarInList(val));
  }

  function stringify(value, opts) {
    opts = opts || {};
    var out = [];
    var header = [];
    if (opts.header) {
      String(opts.header).split('\n').forEach(function (l) { header.push(l === '' ? '#' : '# ' + l); });
      out = out.concat(header);
    }
    emit(value, 0, out);
    return out.join('\n') + '\n';
  }

  Relay.yaml = { parse: parse, stringify: stringify, YamlError: YamlError };
})(window);
