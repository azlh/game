// 数据自测：读 data/db.json → applyDb → 检查运行时注册表与战局是否都接上了
// 用法：node tools/dbcheck.mjs
//
// 注意：src 里的模块互相 import 都带 ?v=NN（给浏览器防缓存），node 会把
// 「同一文件 + 不同 query」当成两个模块，所以这里按 src 里现用的版本号动态 import，
// 保证拿到的是同一批实例。
import fs from 'node:fs';

const SRC = new URL('../src/', import.meta.url);
const V = (() => {
  const m = /\.js\?v=(\d+)/.exec(fs.readFileSync(new URL('data/db.js', SRC), 'utf8'));
  return m ? `?v=${m[1]}` : '';
})();

const { applyDb } = await import(new URL(`data/db.js${V}`, SRC));
const { MAPS, LINGSHAN_MAP, deployCells } = await import(new URL(`data/maps.js${V}`, SRC));
const { SHU_UNITS, WEI_UNITS } = await import(new URL(`data/roster.js${V}`, SRC));
const { canEnterTerrain } = await import(new URL(`engine/terrain.js${V}`, SRC));
const { Game } = await import(new URL(`engine/state.js${V}`, SRC));
const { TERRAIN } = await import(new URL(`config.js${V}`, SRC));

const db = JSON.parse(fs.readFileSync(new URL('../data/db.json', import.meta.url), 'utf8'));

let bad = 0;
const ok = (cond, msg) => {
  if (cond) console.log(`  ✓ ${msg}`);
  else {
    bad++;
    console.log(`  ✗ ${msg}`);
  }
};

console.log(`版本 ${V || '(无)'} —— 表`);
applyDb(db);
ok(SHU_UNITS.length === db.heroes.length, `武将 ${SHU_UNITS.length} 人全部进 roster`);
ok(WEI_UNITS.length === db.dj.length, `敌将 ${WEI_UNITS.length} 个全部进 roster`);
ok(db.heroes.every((h) => h.x === undefined && h.faction === undefined), '武将不再自带 x/y/faction');

console.log('—— 战局 ——');
ok(MAPS.length === db.maps.length, `db 里 ${db.maps.length} 张战局全部进 MAPS`);
ok(MAPS.includes(LINGSHAN_MAP), '灵山就在 MAPS 里，LINGSHAN_MAP 引用没断');
const ls = LINGSHAN_MAP;
const lz = db.maps.find((m) => m.key === 'lingshan');
ok(ls.rows.join('') === lz.rows.join(''), `灵山地形 ${ls.rows[0].length}×${ls.rows.length} 与档案一致`);
const wei = ls.sides.find((s) => s.faction === 'wei').units;
ok(wei.length === lz.spawns.wei.length, `灵山敌方 ${wei.length} 个单位按 spawns 生成`);
ok(lz.spawns.wei.every((s, i) => wei[i].x === s.x && wei[i].y === s.y), '敌将站位取自 spawns');
ok(wei.every((u) => canEnterTerrain(u.cls, TERRAIN[ls.rows[u.y][u.x]])), '敌将都站在能站的地形上');

const shuZone = deployCells(ls, 'shu');
ok(!!shuZone && shuZone.some((c) => c.x === 3 && c.y === 13),
  `灵山己方出生点区域 ${shuZone ? shuZone.length : 0} 格，含主角默认位 (3,13)`);
const weiZone = deployCells(ls, 'wei');
ok(!!weiZone && weiZone.length > 0, `灵山敌方出生点区域 ${weiZone ? weiZone.length : 0} 格`);
ok(deployCells(MAPS[0], 'shu') === null, '没画区域的战局 = 全图可摆（返回 null）');

console.log('—— 灵山仙顶 / 灵山脚 ——');
for (const key of ['lingshan_peak', 'lingshan_foot']) {
  const rec = db.maps.find((m) => m.key === key);
  const def = MAPS.find((m) => m.key === key);
  ok(!!rec && !!def, `${key} 已进 MAPS`);
  if (!rec || !def) continue;
  ok(def.rows.join('') === rec.rows.join(''), `${key} 地形 ${rec.rows[0].length}×${rec.rows.length} 与档案一致`);
  ok(rec.channels.length === 5, `${key} 五处山门通道`);
  ok(rec.channels.every((c) => TERRAIN[rec.rows[c.y][c.x]]?.key === 'trail'), `${key} 通道都站在山道上`);
  const keys = new Set(db.maps.map((m) => m.key));
  ok(rec.channels.every((c) => !c.to || keys.has(c.to)), `${key} 通道目标战局都存在`);
  ok(rec.channels.some((c) => c.to) && def.channels.length === 5, `${key} 通道元数据已进运行时`);
  ok(!!def.beasts && def.beasts.pool.length === 4, `${key} 妖兽池 4 种（${def.beasts?.pool.join('/')}）`);
  const shu = deployCells(def, 'shu');
  const weiZ = deployCells(def, 'wei');
  ok(shu.length >= 6 && weiZ.length >= 6, `${key} 出生区 己方 ${shu.length} / 敌方 ${weiZ.length} 格`);
  ok(shu.every((c) => canEnterTerrain('infantry', TERRAIN[def.rows[c.y][c.x]])), `${key} 己方出生区都能站步兵`);
}

console.log('—— 第一章 · 战国（六节战役）——');
const CH1 = ['ch1_yidu', 'ch1_lishan', 'ch1_linzi', 'ch1_duyou', 'ch1_handan', 'ch1_yangzhou'];
const clsKeys = new Set(db.classes.map((c) => c.key));
for (const key of CH1) {
  const rec = db.maps.find((m) => m.key === key);
  const def = MAPS.find((m) => m.key === key);
  ok(!!rec && !!def, `${key} 已进 MAPS`);
  if (!rec || !def) continue;
  ok(rec.chapter === 'ch1' && /^ch1s[1-6]$/.test(rec.section || ''), `${key} 归属第一章（${rec.section}）`);
  ok(def.rows.join('') === rec.rows.join(''), `${key} 地形 ${rec.rows[0].length}×${rec.rows.length} 与档案一致`);
  const shuZ = deployCells(def, 'shu');
  const weiZ = deployCells(def, 'wei');
  ok(!!shuZ && shuZ.length >= 6, `${key} 己方出生区 ${shuZ ? shuZ.length : 0} 格`);
  ok(shuZ.every((c) => canEnterTerrain('infantry', TERRAIN[def.rows[c.y][c.x]])), `${key} 己方出生区能站人`);
  const forces = def.forces || [];
  ok(forces.length >= 1, `${key} 敌将构成 ${forces.length} 队`);
  ok(forces.every((f) => clsKeys.has(f.cls)), `${key} 敌将兵种都在 classes 里`);
  ok(forces.filter((f) => f.leader).length === 1, `${key} 恰好一队主将`);
  const total = forces.reduce((s, f) => s + f.count, 0);
  ok(total <= (weiZ?.length || 0) || forces.every((f) => f.place.length >= f.count),
    `${key} 敌将 ${total} 人能站下（出生区 ${weiZ?.length || 0} 格）`);
  const spots = forces.flatMap((f) => f.place.slice(0, f.count));
  ok(spots.every((p) => TERRAIN[def.rows[p.y]?.[p.x]]), `${key} 指定出场格都在图内`);
  ok(spots.every((p) => canEnterTerrain('infantry', TERRAIN[def.rows[p.y][p.x]])), `${key} 指定出场格能站人`);
}

console.log('—— 开局 ——');
const g = new Game(ls);
ok(g.units.length === 1 + wei.length, `进灵山后场上 ${g.units.length} 个单位（主角 + ${wei.length} 灵兽）`);
ok(g.units.filter((u) => u.faction === 'wei').length === wei.length, '敌方阵营数对得上');

console.log(bad ? `\n${bad} 项没过` : '\n全部通过');
process.exit(bad ? 1 : 0);
