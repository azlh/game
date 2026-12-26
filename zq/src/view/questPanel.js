// 任务面板：一条任务一张卡，分点逐条打勾
import { MenuWindow } from './ui.js?v=52';
import { listQuests, KIND_NAME } from '../data/quests.js?v=52';

let win = null;

const card = (q) => {
  const steps = q.steps
    .map((s) => `<li class="${s.done ? 'on' : ''}"><i class="qbox">${s.done ? '✓' : ''}</i><span>${s.text}</span></li>`)
    .join('');
  const n = q.steps.filter((s) => s.done).length;
  return `<div class="q-card ${q.done ? 'q-done' : ''}">` +
    `<div class="q-hd"><span class="q-kind k-${q.kind}">${KIND_NAME[q.kind] || ''}</span>` +
    `<span class="q-name">${q.name}</span>` +
    `<span class="q-state">${q.done ? '已完成' : `${n} / ${q.steps.length}`}</span></div>` +
    (q.intro ? `<div class="q-intro">${q.intro}</div>` : '') +
    `<ul class="q-steps">${steps}</ul>` +
    '</div>';
};

function body(tab) {
  const all = listQuests();
  const list = tab === 'all' ? all : all.filter((q) => q.kind === tab);
  if (!list.length) {
    return '<div class="q-empty">还没有接到任务。<br><span>去庭院里走走，跟龙马、神龟说说话。</span></div>';
  }
  return `<div class="q-list">${list.map(card).join('')}</div>`;
}

export function openQuestPanel(tabId) {
  if (!win) {
    win = new MenuWindow({
      title: '任务',
      tabs: [
        { id: 'all', label: '全部' },
        { id: 'main', label: '主线' },
        { id: 'side', label: '支线' },
      ],
      rows: () => [],
      body: (tab) => body(tab),
      footer: () => `${keyHint()}  Q / E 切换 · Esc 返回`,
    });
  }
  win.show(tabId || 'all');
}

function keyHint() {
  return '分点任务：✓ 已完成 · 空白＝待办';
}

export const questPanelOpen = () => !!win?.open;
