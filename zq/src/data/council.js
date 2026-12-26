// 议事堂 · 河图：六章进度（天数 = 世界线离结局还有多远）
// 第一章「战国」有六节主线战役；后面的章节还没铺开。
import { SECTIONS } from './chapter1.js';
import { secState, chapterCounts, nextSection } from './chapterState.js';

export const CHAPTERS = [
  { id: 'ch1', no: 1, name: '第一章', title: '战国', sections: SECTIONS },
  { id: 'ch2', no: 2, name: '第二章', title: '待河图显形', sections: [] },
  { id: 'ch3', no: 3, name: '第三章', title: '待河图显形', sections: [] },
  { id: 'ch4', no: 4, name: '第四章', title: '待河图显形', sections: [] },
  { id: 'ch5', no: 5, name: '第五章', title: '待河图显形', sections: [] },
  { id: 'ch6', no: 6, name: '第六章', title: '待河图显形', sections: [] },
];

export const TOTAL_CHAPTERS = CHAPTERS.length;

export function chapterDone(ch) {
  if (!ch.sections.length) return false;
  return ch.sections.every((s) => secState(s.id).cleared);
}

/** 当前进度：{ done, total, pct, next, chapter, list } */
export function daysInfo() {
  const list = CHAPTERS.map((ch) => ({
    ...ch,
    counts: ch.sections.length ? chapterCounts(ch.sections) : { cleared: 0, total: 0 },
    done: chapterDone(ch),
  }));
  const done = list.filter((ch) => ch.done).length;
  const chapter = list.find((ch) => !ch.done) || null;
  const next = chapter && chapter.sections.length ? nextSection(chapter.sections) : null;
  return {
    done,
    total: list.length,
    pct: Math.round((done / list.length) * 100),
    next,
    chapter,
    list,
  };
}

/** 天数说明：大河图上的刻度，走到头就是这条世界线的终点 */
export const DAYS_NOTE = '天数是这条世界线走到结局的刻度：走完第六章最后一节，才是 100%。';
