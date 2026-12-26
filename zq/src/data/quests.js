// 任务：主线 / 支线，一条任务可以拆成若干个「分点」，逐点打勾
// 存档键 nz_quests：{ [questId]: { [stepId]: true } }
//
// 归属：
//   龙马 = 所有主线（六章 + 灵山巡视）
//   神龟 = 所有支线（修缮住房、洛书之钥）
const KEY = 'nz_quests';

export const QUEST_DEFS = [
  // ---------------- 主线（龙马） ----------------
  {
    id: 'main_errors',
    kind: 'main',
    giver: 'lm',
    name: '第一章 · 找到时空错误点',
    intro: '河图会指出有时空错误的节点，第一处在灵山。',
    steps: [
      { id: 'hall', text: '随龙马进入正堂，看河图' },
      { id: 'peak', text: '出大门，登上灵山仙顶' },
      { id: 'foot', text: '沿下山通道抵达灵山脚' },
    ],
  },
  {
    id: 'main_patrol',
    kind: 'main',
    giver: 'lm',
    name: '灵山巡视',
    intro: '神龟答应陪你走一趟，但它只在旁边看着。',
    steps: [{ id: 'go', text: '在灵山仙顶打赢一场' }],
  },
  {
    id: 'main_ch2',
    kind: 'main',
    giver: 'lm',
    name: '第二章 · 待启',
    intro: '河图上的下一处节点还没有显形。',
    steps: [{ id: 'open', text: '等河图显出第二章的节点' }],
  },
  {
    id: 'main_ch3',
    kind: 'main',
    giver: 'lm',
    name: '第三章 · 待启',
    intro: '河图上的下一处节点还没有显形。',
    steps: [{ id: 'open', text: '等河图显出第三章的节点' }],
  },
  {
    id: 'main_ch4',
    kind: 'main',
    giver: 'lm',
    name: '第四章 · 待启',
    intro: '河图上的下一处节点还没有显形。',
    steps: [{ id: 'open', text: '等河图显出第四章的节点' }],
  },
  {
    id: 'main_ch5',
    kind: 'main',
    giver: 'lm',
    name: '第五章 · 待启',
    intro: '河图上的下一处节点还没有显形。',
    steps: [{ id: 'open', text: '等河图显出第五章的节点' }],
  },
  {
    id: 'main_ch6',
    kind: 'main',
    giver: 'lm',
    name: '第六章 · 待启',
    intro: '河图上的最后一处节点还没有显形。',
    steps: [{ id: 'open', text: '等河图显出第六章的节点' }],
  },

  // ---------------- 支线（神龟） ----------------
  {
    id: 'side_repair',
    kind: 'side',
    giver: 'sg',
    name: '修缮住房',
    intro: '宅子年久失修，木头都酥了。',
    steps: [
      { id: 'ask', text: '也许可以问问龙马神龟他们' },
      { id: 'beast', text: '在灵山找到懂得建筑的神兽' },
    ],
  },
  {
    id: 'side_luoshu',
    kind: 'side',
    giver: 'sg',
    name: '洛书之钥',
    intro: '神龟管着洛书，要先给它找一样材料。',
    steps: [
      { id: 'ask', text: '问神龟洛书的事' },
      { id: 'material', text: '在灵山仙顶取得玄龟甲片' },
    ],
  },
];

const defOf = (id) => QUEST_DEFS.find((q) => q.id === id);

function readAll() {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '{}') || {};
  } catch {
    return {};
  }
}

function writeAll(all) {
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    /* 忽略 */
  }
}

/** 已接的任务：{ id, def, steps: [{ id, text, done }], done } */
export function listQuests() {
  const all = readAll();
  return QUEST_DEFS.filter((q) => all[q.id]).map((q) => decorate(q, all[q.id] || {}));
}

function decorate(def, marks) {
  const steps = def.steps.map((s) => ({ ...s, done: !!marks[s.id] }));
  return {
    id: def.id,
    kind: def.kind,
    giver: def.giver,
    name: def.name,
    intro: def.intro,
    steps,
    done: steps.every((s) => s.done),
  };
}

export function getQuest(id) {
  const all = readAll();
  if (!all[id]) return null;
  return decorate(defOf(id), all[id]);
}

export const hasQuest = (id) => !!readAll()[id];

export const questsOf = (kind) => QUEST_DEFS.filter((q) => q.kind === kind);

/** 接任务；返回 true 表示这次才接上 */
export function acceptQuest(id) {
  if (!defOf(id)) return false;
  const all = readAll();
  if (all[id]) return false;
  all[id] = {};
  writeAll(all);
  return true;
}

/** 一次接完某一类的全部任务（龙马发主线 / 神龟发支线）；返回这次新接上的名字 */
export function acceptAll(kind) {
  const all = readAll();
  const got = [];
  for (const q of QUEST_DEFS) {
    if (q.kind !== kind || all[q.id]) continue;
    all[q.id] = {};
    got.push(q.name);
  }
  if (got.length) writeAll(all);
  return got;
}

export function stepDone(id, stepId) {
  const all = readAll();
  if (!all[id]) return false;
  return !!all[id][stepId];
}

/** 打勾；返回 true 表示这次才打上 */
export function doneStep(id, stepId) {
  const all = readAll();
  if (!all[id]) return false;
  if (all[id][stepId]) return false;
  if (!defOf(id).steps.some((s) => s.id === stepId)) return false;
  all[id][stepId] = true;
  writeAll(all);
  return true;
}

/** 已接任务里还有未完成的（用于首页 / 任务的角标） */
export function activeCount() {
  return listQuests().filter((q) => !q.done).length;
}

export function resetQuests() {
  writeAll({});
}

export const KIND_NAME = { main: '主线', side: '支线' };
