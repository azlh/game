// 第一章进度：哪些节已过、哪些失败过（1.1 注定失败，但可以重刷）、下一节能进哪一节
// 存在 localStorage 的 nz_chapter 里，与队伍/解锁分开，方便读档
const KEY = 'nz_chapter';

const EMPTY = { cleared: {}, failed: {} };

export function loadChapter() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (raw && typeof raw === 'object') {
      return { cleared: { ...(raw.cleared || {}) }, failed: { ...(raw.failed || {}) } };
    }
  } catch { /* 忽略 */ }
  return { ...EMPTY, cleared: {}, failed: {} };
}

export function saveChapter(state) {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* 忽略 */ }
}

export function secState(id) {
  const s = loadChapter();
  return { cleared: !!s.cleared[id], failed: !!s.failed[id] };
}

export function markCleared(id) {
  const s = loadChapter();
  s.cleared[id] = true;
  delete s.failed[id];
  saveChapter(s);
}

export function markFailed(id) {
  const s = loadChapter();
  if (!s.cleared[id]) s.failed[id] = true;
  saveChapter(s);
}

export function resetChapter() {
  saveChapter({ cleared: {}, failed: {} });
}

/** 一节能不能进：第一节随便；后面的要上一节「有结果」（打赢，或 1.1 的剧情失败） */
export function isUnlocked(sections, id) {
  const i = sections.findIndex((s) => s.id === id);
  if (i <= 0) return i === 0;
  const prev = sections[i - 1];
  const st = secState(prev.id);
  return st.cleared || st.failed;
}

/** 下一节：第一个「已解锁且没打过」的节 */
export function nextSection(sections) {
  return sections.find((s) => {
    const st = secState(s.id);
    if (st.cleared) return false;
    return isUnlocked(sections, s.id);
  }) || null;
}

export function chapterCounts(sections) {
  const cleared = sections.filter((s) => secState(s.id).cleared).length;
  return { cleared, total: sections.length };
}
