/* =====================================================================
   hanzi · 共用合成引擎（pz / zi 两个页面共用）
   - 合成：两个部件 code → 该格的字（可能是多个，供玩家选）
   - 拆分：合成方块 → 两个原部件
   - 部件识别：字/同件 → 部件 code
   ===================================================================== */
(function () {
  'use strict';
  const H = window.HANZI;
  if (!H) { console.error('hanzi-data.js 未加载'); return; }

  const PART = {};      // code → 部件对象
  const BY_CHAR = {};   // 部件字 → code
  H.parts.forEach((p) => {
    PART[p.code] = p;
    BY_CHAR[p.char] = p.code;
    // 同件里带括号、方括号的说明文字不算同件
    String(p.alias || '').replace(/[（(][^）)]*[）)]/g, '').replace(/\[[^\]]*\]/g, '')
      .split(/\s+/).forEach((s) => {
        [...s].forEach((ch) => { if (!BY_CHAR[ch]) BY_CHAR[ch] = p.code; });
      });
  });

  const key = (a, b) => String(a).padStart(3, '0') + String(b).padStart(3, '0');

  /* 去掉标注，只留字本身：'查[査]' → '查' */
  function plain(token) {
    return String(token).replace(/\[[^\]]*\]/g, '').replace(/[（(][^）)]*[）)]/g, '');
  }

  /* 两个部件合成：返回 { id, tokens, chars } 或 null */
  function merge(a, b) {
    const k = key(a, b);
    const toks = H.cells[k];
    if (!toks || !toks.length) return null;
    return { id: k, tokens: toks.slice(), chars: toks.map(plain), a: key(a, 0).slice(0, 3), b: key(0, b).slice(3) };
  }

  /* 合成方块 id（6 位）→ [部件A code, 部件B code] */
  function splitId(id) {
    const s = String(id);
    if (!/^\d{6}$/.test(s)) return null;
    return [s.slice(0, 3), s.slice(3)];
  }

  /* 字 → 该字在表里的所有拼法（每个元素是 [codeA, codeB]） */
  function recipesOf(token) {
    const ch = plain(token);
    const out = [];
    Object.keys(H.cells).forEach((k) => {
      if (H.cells[k].some((t) => plain(t) === ch)) out.push([k.slice(0, 3), k.slice(3)]);
    });
    return out;
  }

  window.HanziCore = {
    part: (code) => PART[String(code).padStart(3, '0')] || null,
    codeOf: (ch) => BY_CHAR[ch] || null,
    merge, splitId, recipesOf, plain,
    allRecipes: () => H.cells,
  };
})();
