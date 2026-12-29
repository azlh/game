# 妖灵纪元 · 云溪镇（iauu v0.7 像素重制）

一个《星露谷物语》式的中式修仙小镇像素世界：无缝大地图、可进出的建筑、分层可换装角色。
纯前端、无依赖、`file://` 双击即玩。

## 怎么跑

双击 `启动游戏.bat`（或直接双击 `index.html`）。
不需要服务器、不需要安装——所有素材与数据都打包成 `*.js` 里的全局变量，正是为了让 `file://` 下不被 CORS 拦住。

## 现在能玩到的

| 环节 | 说明 |
|---|---|
| 封面 | 640×360 像素主视觉（黄昏云溪镇），随窗口等比缩放，不固定分辨率 |
| 捏人 | 肤色 6 · 发型 6 · 发色 8 · 上衣 4 · 衣色 8 · 袖 2 · 下装 3 · 裤色 8，左侧实时走动预览 |
| 大地图 | 120×96 格（1920×1536 px）无缝连续地图，只渲染视口范围，镜头平滑跟随 |
| 室内 | 6 张不同小地图：家（两层）、符店、云溪观、学堂、谷仓；门口踩一下就换图 |
| 交互 | 走近 NPC / 门前 / 道具，底部出现「空格 交谈 / 进门 / 查看」提示 |
| 对话 | 打字机效果，空格先补全再翻页 |
| 遮挡 | 走到树、房屋、货箱背后时，遮挡物自动降到 40% 透明度 |
| 昼夜 | 1 秒 = 2 游戏分钟，视线随时间泛黄转蓝，夜里灯笼有暖光 |
| 存档 | 20 秒自动写 `localStorage: iauu_v1`，封面「继续上次旅程」可续 |

**操作**：方向键 / WASD 走，Shift 跑，空格 / E / 回车 交谈·进门·查看，Esc 菜单，1~6 快捷。

## 对标星露谷的三条硬规范

1. **角色 16×32 像素**——一格宽、两格高；行走帧表 9 帧打包在 `144×32` 里（1 帧站立 + 8 帧行走），
   三个朝向（下 / 上 / 侧），朝左用运行时水平镜像，四向只画三向。
2. **分层合成换装**——`身体基底 → 裤 → 上衣 → 手臂 → 袖子 → 头发 → 帽子`，七张灰阶 sprite 叠在一起，
   运行时按调色板上色（`multiply` 混合后再按底色明度反算提亮，避免上色发白）。帽子与皮肤不参与上色。
3. **地图是「多层拼图」不是一张图**——底地形（autotile 自动拼接）→ 道路水系 → 建筑 → 道具植物 → 角色，
   按 `baseY`（脚下那条线）统一排序绘制，所以人和树、房子是真正按前后关系穿插的。

## 目录

```
index.html            入口（封面 / 捏人 / HUD / 对话 / 菜单 / 说明）
css/style.css         全部样式（暖纸 + 木质按钮）
js/core.js            工具函数、素材加载、键盘输入
js/sprites.js         分层合成与上色缓存、调色板
js/map.js             地图烘焙（底色 + 分层覆盖）、深度排序、遮挡淡出、水面动画、灯光
js/entity.js          玩家与 NPC（脚下方盒碰撞 + 拐角修正）
js/ui.js              界面、捏人面板、HUD、对话框
js/game.js            主循环、相机、换图、交互判定、昼夜、存档
assets/               真 PNG 素材 + assets.json / assets.js
data/world.json       大地图与 6 张室内（world.js 是它的 js 包装）
tools/art/            美术生成脚本（Python + PIL）
tools/build_data.py   json → window.*.js 打包
legacy/               v0.6 旧版单文件备份
docs/                 截图
```

## 素材是怎么生成的

不是手绘也不是 AI 生图，是脚本逐像素画的，所以风格可以整体调参：

```bash
python tools/art/gen.py                          # 全部重生成（terrain chars props buildings ui cover）
python tools/art/gen.py chars props              # 只重生成某几类
python tools/art/make_world.py --preview         # 重排世界，并输出 _world.png / _world_crop.png 校对图
python tools/build_data.py                       # 把 json 打包成 assets.js / world.js
```

改完素材或地图，**必须**重跑 `build_data.py`，否则浏览器里读到的还是旧 `*.js`。

- 地形 autotile：8 邻位掩码（N1 E2 S4 W8 NE16 SE32 SW64 NW128）→ `assets.json.materials.<名>.mask`，
  边界用「边带侵蚀 + 圆角」的模型，草地 3 变体、水 3 帧动画。
- 角色：每层一张 `144×96` 图集（3 行朝向 × 9 列帧）。
- 道具 68 个、建筑 6 栋，都带 `ax/ay` 锚点与 `solid` 碰撞格，与 Stardew 的写法一致。

## 数据格式（`data/world.json`）

- `world.ground`：每行一个字符串，一个字符一格，`world.legend` 负责字符 → 材质名。
- `world.blocked`：`'1'/'0'` 同行同列。
- `world.props`：`{s: 素材名, tx, ty}`，`flat:1` 表示贴地层（如室内门框，永远画在人物后面）。
- `world.buildings`：`{s, tx, ty, interior, label}`；`world.doors`：`{x, y, to}`，踩上去换图。
- `interiors.<id>`：同样的 ground/blocked/props，另有 `doors`（含 `spawn` 落点）与 `spawn`。

## 已知限制 / 下一步

- 旧版的妖物战斗、24 只妖物、37 个招式、封印系统**没有迁移**，只保留了世界与角色这一层；
  要接回来，`js/game.js` 里换图与交互的入口就是挂载点。
- 农田目前是纯装饰，还不能种、不能收。
- `barn` 的屋顶与 `tree_a/b` 的树冠还可以再改（现在是「棕盒子 + 红平板」「西兰花」观感）。
- 主路清障规则（土路及两侧一格内不放实心道具）写在 `make_world.py` 末尾，加新装饰时注意别堵死唯一的路。
