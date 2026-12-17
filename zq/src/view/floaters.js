/** 把一次战斗结算的事件翻成画布飘字（玩家侧与 AI 侧共用） */
export function playCombatEvents(renderer, res) {
  if (!res || !res.events) return;
  for (const ev of res.events) {
    const to = ev.to;
    if (!to) continue;
    switch (ev.type) {
      case 'hit':
        renderer.pushFloater(to.x, to.y, `-${ev.damage}`, '#ff9070');
        break;
      case 'crit':
        renderer.pushFloater(to.x, to.y, `暴击 -${ev.damage}`, '#ffd166');
        break;
      case 'combo':
        renderer.pushFloater(to.x, to.y, `连击 -${ev.damage}`, '#ffb347');
        break;
      case 'miss':
        renderer.pushFloater(to.x, to.y, '闪避', '#cfc7b4');
        break;
      case 'riposte':
        renderer.pushFloater(to.x, to.y, `回击 -${ev.damage}`, '#9ec1ff');
        break;
      case 'kill':
        renderer.pushFloater(to.x, to.y, '溃败', '#ff6b6b');
        break;
      default:
        break;
    }
  }
}