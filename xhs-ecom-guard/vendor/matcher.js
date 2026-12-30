/*
 * 词盾 EcomGuard - High-level compliance scanner, obfuscation normalizer,
 * safe-context suppression, non-destructive replacement & CSV export.
 */
(function (root, factory) {
  const ac =
    typeof module === 'object' && module.exports
      ? require('./aho-corasick.js')
      : root.EcomGuardAC;
  const api = factory(ac);
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.EcomGuardMatcher = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (acModule) {
  'use strict';

  const { AhoCorasick } = acModule;

  // Characters ignored only during obfuscated-variant matching (e.g. "第.一", "V*信", "最 佳").
  const SEPARATOR_RE = /[\s\u200B-\u200D\uFEFF.*·•\-_~|\\/+,，、。！!？?]/;

  function toHalfWidthLower(ch) {
    const code = ch.charCodeAt(0);
    if (code >= 0xff01 && code <= 0xff5e) {
      return String.fromCharCode(code - 0xfee0).toLowerCase();
    }
    if (code === 0x3000) return ' ';
    return ch.toLowerCase();
  }

  /**
   * Build normalized string + index map back to original string positions.
   * mode='direct': preserves separators, normalizes fullwidth & case.
   * mode='compact': strips inline obfuscation separators so "最·佳" -> "最佳".
   */
  function normalizeText(text, stripSeparators) {
    let norm = '';
    const map = [];
    for (let i = 0; i < text.length; i++) {
      const ch = toHalfWidthLower(text[i]);
      if (stripSeparators && SEPARATOR_RE.test(ch)) {
        continue;
      }
      norm += ch;
      map.push(i);
    }
    return { norm, map };
  }

  function normalizeKey(word, stripSeparators) {
    let out = '';
    for (let i = 0; i < word.length; i++) {
      const ch = toHalfWidthLower(word[i]);
      if (stripSeparators && SEPARATOR_RE.test(ch)) continue;
      out += ch;
    }
    return out;
  }

  const MAX_OBFUSCATED_SPAN_RATIO = 2; // prevent matching across unrelated sentences

  function isLikelyObfuscatedSpan(originalSlice) {
    // Allow short punctuation/spaces between characters, block newlines.
    return !/[\r\n]/.test(originalSlice);
  }

  function isSingleCharAsciiRisky(normKey) {
    return /^[a-z0-9]{1,2}$/.test(normKey);
  }

  function isAsciiWordChar(ch) {
    return !!ch && /[a-z0-9]/i.test(ch);
  }

  function checkAsciiBoundaries(text, start, end, normKey) {
    if (!/^[a-z0-9]+$/i.test(normKey)) return true;
    const prev = start > 0 ? toHalfWidthLower(text[start - 1]) : '';
    const next = end < text.length ? toHalfWidthLower(text[end]) : '';
    return !isAsciiWordChar(prev) && !isAsciiWordChar(next);
  }

  // Common false-positive neutral contexts aligned with SAMR《广告绝对化用语执法指南》.
  const DEFAULT_SAFE_CONTEXTS = [
    '最大码', '最小码', '最大号', '最小号', '最大容量', '最新款', '最新上市', '最新版',
    '最新版本', '最高气温', '最低气温', '最低温度', '最高温度', '最终解释', '最终结果',
    '最后一步', '最后一天', '最初', '最近', '最好是', '最好先', '最好用温水', '最好配合',
    '第一位同学', '第一步', '第一次', '第一天', '第一个', '第一种', '第一层', '第一眼',
    '第一感觉', '第一时间', '第一反应', '一流水准', '唯一区别', '唯一不足', '唯一缺点',
    '唯一需要', '最高兴', '最重要的一点', '最重要的事', '最有意思', '最常见', '最适合自己',
    '最难忘', '最喜欢', '最容易', '最担心', '最怕', '最关心', '最好提前'
  ];

  function buildSafeRanges(text, customSafeContexts) {
    const safeList = customSafeContexts
      ? DEFAULT_SAFE_CONTEXTS.concat(customSafeContexts)
      : DEFAULT_SAFE_CONTEXTS;
    const ranges = [];
    for (const phrase of safeList) {
      if (!phrase) continue;
      let idx = 0;
      while ((idx = text.indexOf(phrase, idx)) !== -1) {
        ranges.push([idx, idx + phrase.length]);
        idx += phrase.length;
      }
    }
    return ranges;
  }

  function isInsideSafeRange(start, end, safeRanges, rule) {
    if (rule && Array.isArray(rule.safeContexts)) {
      // checked separately below if provided
    }
    for (let i = 0; i < safeRanges.length; i++) {
      const [s, e] = safeRanges[i];
      if (start >= s && end <= e) return true;
    }
    return false;
  }

  function isInsideRuleSafeContext(text, start, end, rule) {
    if (!rule || !Array.isArray(rule.safeContexts) || rule.safeContexts.length === 0) {
      return false;
    }
    for (const ctx of rule.safeContexts) {
      if (!ctx) continue;
      const winStart = Math.max(0, start - ctx.length);
      const winEnd = Math.min(text.length, end + ctx.length);
      const windowText = text.slice(winStart, winEnd);
      const rel = windowText.indexOf(ctx);
      if (rel !== -1) {
        const absStart = winStart + rel;
        const absEnd = absStart + ctx.length;
        if (start >= absStart && end <= absEnd) return true;
      }
    }
    return false;
  }

  function dedupeRules(rules) {
    const seen = new Map();
    for (const rule of rules) {
      if (!rule || typeof rule.word !== 'string' || !rule.word.trim()) continue;
      const word = rule.word.trim();
      const key = normalizeKey(word, false);
      if (!key) continue;
      const normalized = {
        word,
        level: rule.level === 'orange' ? 'orange' : 'red',
        category: rule.category || '通用违规',
        pack: rule.pack || 'general',
        basis: rule.basis || '广告法/平台合规风控提示',
        replacements: Array.isArray(rule.replacements) && rule.replacements.length > 0
          ? rule.replacements.filter((r) => typeof r === 'string' && r.trim())
          : ['【请人工复核】'],
        note: rule.note || '',
        allowCompact: rule.allowCompact !== false,
        safeContexts: Array.isArray(rule.safeContexts) ? rule.safeContexts : []
      };
      const existing = seen.get(key);
      // Prefer red over orange if both exist
      if (!existing || (existing.level === 'orange' && normalized.level === 'red')) {
        seen.set(key, normalized);
      }
    }
    return Array.from(seen.values());
  }

  function compileRules(rules) {
    const cleanRules = dedupeRules(rules);
    const directPatterns = [];
    const compactPatterns = [];

    for (const rule of cleanRules) {
      const dKey = normalizeKey(rule.word, false);
      if (dKey) directPatterns.push({ key: dKey, meta: rule });

      const cKey = normalizeKey(rule.word, true);
      // Compact matching only for multi-char patterns with length >= 2 (avoid noisy single char / pure ASCII abbreviations)
      if (rule.allowCompact && cKey.length >= 2 && !isSingleCharAsciiRisky(cKey) && !/^[a-z0-9]+$/.test(cKey)) {
        compactPatterns.push({ key: cKey, meta: rule });
      }
    }

    return {
      rules: cleanRules,
      directAC: new AhoCorasick(directPatterns),
      compactAC: new AhoCorasick(compactPatterns)
    };
  }

  function resolveOverlaps(candidates) {
    // Sort by: start asc, longer match first, red over orange
    candidates.sort((a, b) => {
      if (a.start !== b.start) return a.start - b.start;
      const lenDiff = (b.end - b.start) - (a.end - a.start);
      if (lenDiff !== 0) return lenDiff;
      if (a.level !== b.level) return a.level === 'red' ? -1 : 1;
      return 0;
    });

    const selected = [];
    let cursor = -1;
    for (const item of candidates) {
      if (item.start < cursor) continue;
      selected.push(item);
      cursor = item.end;
    }
    return selected;
  }

  function buildSnippet(text, start, end, radius) {
    const r = radius || 16;
    const s = Math.max(0, start - r);
    const e = Math.min(text.length, end + r);
    return (s > 0 ? '…' : '') + text.slice(s, e).replace(/\n/g, ' ') + (e < text.length ? '…' : '');
  }

  function scanText(text, rulesOrCompiled, options) {
    const opts = options || {};
    if (typeof text !== 'string' || text.length === 0) {
      return {
        matches: [],
        counts: { total: 0, red: 0, orange: 0, uniqueWords: 0 },
        score: 100
      };
    }

    const compiled =
      rulesOrCompiled && rulesOrCompiled.directAC
        ? rulesOrCompiled
        : compileRules(Array.isArray(rulesOrCompiled) ? rulesOrCompiled : []);

    const safeRanges = opts.ignoreSafeContexts ? [] : buildSafeRanges(text, opts.safeContexts);
    const candidates = [];

    // 1. Direct normalized pass
    const direct = normalizeText(text, false);
    const directHits = compiled.directAC.search(direct.norm);
    for (const hit of directHits) {
      const start = direct.map[hit.start];
      const end = direct.map[hit.end - 1] + 1;
      if (!checkAsciiBoundaries(text, start, end, hit.key)) continue;
      if (!opts.ignoreSafeContexts) {
        if (isInsideSafeRange(start, end, safeRanges, hit.meta)) continue;
        if (isInsideRuleSafeContext(text, start, end, hit.meta)) continue;
      }
      candidates.push({
        start,
        end,
        matched: text.slice(start, end),
        word: hit.meta.word,
        level: hit.meta.level,
        category: hit.meta.category,
        pack: hit.meta.pack,
        basis: hit.meta.basis,
        replacements: hit.meta.replacements,
        note: hit.meta.note,
        obfuscated: false
      });
    }

    // 2. Compact separator-stripping pass (detects "第.一", "微*信", "V 信")
    if (opts.detectObfuscated !== false) {
      const compact = normalizeText(text, true);
      const compactHits = compiled.compactAC.search(compact.norm);
      for (const hit of compactHits) {
        const start = compact.map[hit.start];
        const end = compact.map[hit.end - 1] + 1;
        const rawSlice = text.slice(start, end);
        // Only record as obfuscated if it actually contained separators and span isn't huge
        if (rawSlice.length === hit.key.length) continue;
        const maxSpan = hit.key.length * MAX_OBFUSCATED_SPAN_RATIO + 2;
        if (rawSlice.length > maxSpan) continue;
        if (!isLikelyObfuscatedSpan(rawSlice)) continue;
        if (!opts.ignoreSafeContexts) {
          if (isInsideSafeRange(start, end, safeRanges, hit.meta)) continue;
          if (isInsideRuleSafeContext(text, start, end, hit.meta)) continue;
        }
        candidates.push({
          start,
          end,
          matched: rawSlice,
          word: hit.meta.word,
          level: hit.meta.level,
          category: hit.meta.category,
          pack: hit.meta.pack,
          basis: hit.meta.basis,
          replacements: hit.meta.replacements,
          note: (hit.meta.note ? hit.meta.note + ' ' : '') + '检测到符号/空格变形规避写法，平台机审权重更高。',
          obfuscated: true
        });
      }
    }

    const matches = resolveOverlaps(candidates).map((m, idx) => ({
      ...m,
      index: idx,
      snippet: buildSnippet(text, m.start, m.end, 16)
    }));

    let red = 0;
    let orange = 0;
    const unique = new Set();
    for (const m of matches) {
      if (m.level === 'red') red++;
      else orange++;
      unique.add(m.word);
    }

    const penalty = red * 15 + orange * 6;
    const score = Math.max(0, 100 - penalty);

    return {
      matches,
      counts: {
        total: matches.length,
        red,
        orange,
        uniqueWords: unique.size
      },
      score
    };
  }

  /**
   * Replace a single match by exact [start, end] offsets while preserving all surrounding text.
   */
  function applySingleReplace(text, match, replacement) {
    if (!match || typeof match.start !== 'number' || typeof match.end !== 'number') {
      return text;
    }
    if (match.start < 0 || match.end > text.length || match.start > match.end) {
      return text;
    }
    const target = typeof replacement === 'string' && replacement.length > 0
      ? replacement
      : (match.replacements && match.replacements[0]) || match.matched;
    return text.slice(0, match.start) + target + text.slice(match.end);
  }

  /**
   * Replace all matches in reverse offset order so earlier indices never shift.
   * Optional customMap: { [matchIndex]: replacementString }
   */
  function applyAllReplacements(text, matches, customMap) {
    if (!Array.isArray(matches) || matches.length === 0) return text;
    const sorted = matches.slice().sort((a, b) => b.start - a.start);
    let out = text;
    for (const m of sorted) {
      const chosen = customMap && typeof customMap[m.index] === 'string'
        ? customMap[m.index]
        : (m.replacements && m.replacements[0]);
      if (!chosen || chosen === '【请人工复核】' || chosen === '【建议删除】') {
        if (chosen === '【建议删除】') {
          out = out.slice(0, m.start) + out.slice(m.end);
        }
        continue;
      }
      out = out.slice(0, m.start) + chosen + out.slice(m.end);
    }
    return out;
  }

  function escapeCsvCell(val) {
    const str = String(val == null ? '' : val);
    // Neutralize CSV formula injection (CWE-1236)
    const safe = /^[=+\-@\t\r]/.test(str) ? "'" + str : str;
    return '"' + safe.replace(/"/g, '""') + '"';
  }

  function exportAuditCsv(matches, meta) {
    const info = meta || {};
    const rows = [
      ['序号', '风险等级', '命中词', '规范词条', '变形规避', '分类', '词库包', '法规/风控依据', '建议平替词', '上下文片段', '来源页面', '检测时间']
    ];
    const now = info.checkedAt || new Date().toISOString().replace('T', ' ').slice(0, 19);
    const source = info.source || '弹窗粘贴检测';

    for (let i = 0; i < matches.length; i++) {
      const m = matches[i];
      rows.push([
        i + 1,
        m.level === 'red' ? '红·法规/严重违规' : '橙·平台易限流',
        m.matched,
        m.word,
        m.obfuscated ? '是' : '否',
        m.category,
        m.pack,
        m.basis,
        (m.replacements || []).join(' / '),
        m.snippet || '',
        source,
        now
      ]);
    }
    // Prepend UTF-8 BOM for clean display in Excel on macOS/Windows.
    return '\uFEFF' + rows.map((r) => r.map(escapeCsvCell).join(',')).join('\r\n');
  }

  function validateCustomRulesJson(raw) {
    let parsed;
    if (typeof raw === 'string') {
      try {
        parsed = JSON.parse(raw);
      } catch (err) {
        return { ok: false, error: 'JSON 格式解析失败：' + err.message, rules: [] };
      }
    } else {
      parsed = raw;
    }

    const list = Array.isArray(parsed)
      ? parsed
      : (parsed && Array.isArray(parsed.rules) ? parsed.rules : null);

    if (!list) {
      return {
        ok: false,
        error: '格式需为规则数组 [...] 或包含 { "rules": [...] } 的对象',
        rules: []
      };
    }

    const valid = [];
    const errors = [];
    for (let i = 0; i < list.length; i++) {
      const item = list[i];
      if (!item || typeof item.word !== 'string' || !item.word.trim()) {
        errors.push(`第 ${i + 1} 条缺少非空 word 字段`);
        continue;
      }
      const level = item.level === 'orange' ? 'orange' : 'red';
      const replacements = Array.isArray(item.replacements)
        ? item.replacements.filter((r) => typeof r === 'string' && r.trim()).slice(0, 5)
        : (typeof item.replacement === 'string' && item.replacement.trim()
            ? [item.replacement.trim()]
            : ['【请人工复核】']);
      valid.push({
        word: item.word.trim().slice(0, 60),
        level,
        category: typeof item.category === 'string' && item.category.trim() ? item.category.trim().slice(0, 30) : '自定义禁用词',
        pack: 'custom',
        basis: typeof item.basis === 'string' && item.basis.trim() ? item.basis.trim().slice(0, 80) : '团队/品牌自定义合规规则',
        replacements,
        note: typeof item.note === 'string' ? item.note.slice(0, 120) : '',
        allowCompact: item.allowCompact !== false,
        safeContexts: Array.isArray(item.safeContexts) ? item.safeContexts.slice(0, 10) : []
      });
    }

    if (valid.length === 0) {
      return {
        ok: false,
        error: errors.length > 0 ? errors[0] : '未找到有效词条',
        rules: []
      };
    }

    return { ok: true, rules: dedupeRules(valid), skipped: errors.length, errors };
  }

  return {
    compileRules,
    scanText,
    applySingleReplace,
    applyAllReplacements,
    exportAuditCsv,
    validateCustomRulesJson,
    normalizeText,
    dedupeRules,
    DEFAULT_SAFE_CONTEXTS
  };
});
