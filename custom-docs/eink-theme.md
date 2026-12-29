# 本地主题 eink_custom（彩色墨水屏）

> 2026-12-28 移植到新界面（`next/client`），基于上游 `bb0a47ca9`。
> 旧界面（`apps/web`）的版本和原始说明保存在分支 `archive/custom-old-ui` 的 `custom-docs/eink-theme.md`。

给彩色墨水屏（Kaleido 一类滤色片屏）用的**亮色**主题：白底黑字，用边框代替阴影。少数需要底色的地方用强调色和状态色的淡色（桃、粉、薄荷绿），不用灰色，也不用黄色。
配色来自真机色卡测试（见第二节）：每种用途选一种在屏上能和其他颜色区分开的颜色。

使用方法：设置 → 外观，「亮色主题」选「电子墨水（自定义）」，「主题」选「亮色」或跟随系统。
这个主题只有亮色（`one-sided.ts` 标为 light），所以它只出现在亮色一侧的列表前面。
主题 id 仍然是 `eink_custom`：新界面和旧界面读的是同一份设置，旧界面里选过这个主题的设备会直接沿用（还没在浏览器里验证）。

---

## 一、对上游文件的改动（合并时重点检查）

新界面的内置主题只能写在上游自己的主题表里，没有扩展点，所以只能加行。主题的每一处改动都带 `local theme` 注释，入口文件里的那一行带 `local extensions` 注释：

```
git grep -n -E "local (theme|extensions)" -- next
```

| 文件 | 改动 | 合并冲突时 |
|---|---|---|
| `next/client/palettes.css` | **文件末尾**追加三块：颜色块 `[data-theme="light"][data-palette="eink_custom"] { … }`、关动画规则、文字选区规则 | 保留这三块。颜色块的格式要和上游的块一致（`--名字: #十六进制;`），`themes.test.ts` 靠这个格式读颜色 |
| `next/client/one-sided.ts` | `ONE_SIDED` 增加 `"eink_custom": "light"` | 重新加上 |
| `next/client/settings-screen.tsx` | `THEMES` 增加 `"eink_custom"`；`PALETTES` 增加预览色块 `"eink_custom light"`（8 个颜色：bg panel raised line accent text dim primary） | 重新加上 |
| `next/client/terminal/settings.ts` | `COLORS` 增加 `"eink_custom light"`：背景、前景、光标、选区，然后是 16 个 ANSI 颜色 | 重新加上 |
| `next/client/words/settings/{en,ja,ko,zh}.ts` | `themes` 增加 `eink_custom` 的名字 | 重新加上（`SettingsWords` 的类型来自 `en.ts`，其他语言少了会类型报错） |
| `next/client/themes.test.ts` | `expect(themes).toHaveLength(10)` 改成 11 | 上游增减主题时，按上游的数字加 1 |
| `next/client/main.tsx` | 开头的副作用 import 后面加一行 `import "./local/eink-motion.ts";` | 重新加上。只要在页面第一次播放脚本动画之前加载就行，位置不重要 |

fork 自己的文件放在 `next/client/local/`，上游没有这个目录，不会冲突：

| 文件 | 内容 |
|---|---|
| `next/client/local/eink-motion.ts` | eink_custom 下停掉脚本动画（见第三节） |
| `next/client/local/eink-motion.test.ts` | 它的单元测试 |

不需要改的：
- 「运行中」的转圈图标：构建时 `next/client/turning.ts` 会给每个带 `--working: #…` 的 CSS 块生成一张动画图片，新块自动带上。关动画时用的是静态图标（见第三节）。
- 统计（`packages/protocol/telemetry.ts` 的 `TELEMETRY_THEME_IDS`）：没有加 `eink_custom`。上游统计不认识这个 id，选了它时统计里不报主题。旧界面当时必须加，否则类型检查不过；新界面不需要。

合并上游之后：

```
HERDR_TEST_MODE=unit bun test next/client/themes.test.ts next/client/settings.test.ts
bun run typecheck      # 要 Bun 1.5；Bun 1.4 上可以用 node_modules/.bin/tsc -b next/tsconfig.web.json 代替
bun run build
```

`themes.test.ts` 用对比度和色相检查每个主题（包括这个），是这个主题最重要的检查。

---

## 二、配色

### 依据：真机色卡测试（2026-10-23，`../doc/eink-swatches.html`）

白底上的文字颜色（「相近组」指在屏上分不开的颜色）：

| 在屏上看起来是同一种颜色 | 成员 |
|---|---|
| 黑 | `#000000` `#333333` `#444444` `#555555` `#777777`（所有灰色都和黑色分不开；`#999999` 看不清） |
| 暗色混成一团 | 绿 `#007a00` `#008a00` `#006b00` `#3d7a00`、棕 `#8a3a00`、土黄 `#7a5200` `#8a6a00`、紫 `#6a1b9a`、灰蓝 `#155a72` |
| 橙 / 暗红 | `#a84400` `#c05000` `#990000` |
| 红 | `#cc0000` `#e00000` |
| 青 | `#008080` `#007f7f` `#006b6b` `#008060` |

不属于任何组、而且评为「清楚」的：品红 `#a0007a` `#b8008a` `#8a008a`、蓝 `#0033aa` `#1565c0`、亮橙 `#d06000`、黄 `#9a7000` `#b08800`。

背景色：灰色背景（`#e0e0e0` 到 `#b0b0b0`）全都看不清；淡色背景都是「一般」。所以表面都用白色，少数需要底色的地方用淡桃、淡粉、薄荷绿。

可用的颜色家族：**黑、红、橙、绿、青、品红、蓝**。

### 新界面的变量

新界面的变量名和旧界面不同（`--panel`、`--raised`、`--hair`、`--working`、`--behind` 等），对应关系如下：

| 用途 | 变量 | 值 |
|---|---|---|
| 表面 | `bg` `chrome` `panel` `box` `input` `well` `frame` | 白 `#ffffff` |
| 聊天里的卡片、自己消息的气泡 | `raised` `bubble` | 桃 `#ffe8d8`（**新界面才需要**，见下） |
| 悬停 | `hover` `row-hover` `key` `pill`；开关轨道 `track` | 淡桃 `#fff4ec` |
| 选中的行、按下的标签 | `row` `tab` | 桃 `#ffe8d8` |
| 代码块、行内代码 | `code` `code-word` | 淡桃 `#fff4ec`（**新界面才需要**，见下） |
| 边框 | `hair` `line` `edge` `bubble-line` / `hair-strong` `line-strong` | `#555555` / `#000000` |
| 文字 | `text` `strong` / `dim` `name` / `faint` | `#000000` / `#333333` / `#555555` |
| 强调、提示 | `accent` `notice` | 橙 `#a84400` |
| 运行中 | `working` | 橙 `#a04c00`（**改过**，见下） |
| 后台工作 | `behind` | 蓝 `#0033aa`（新界面才有） |
| 阻塞 / 完成 / 已合并 | `blocked` / `done` / `merged` | 红 `#cc0000` / 绿 `#007a00` / 品红 `#a0007a` |
| 状态淡色 | `working-soft` `notice-soft` `accent-soft` / `blocked-soft` `merged-soft` / `done-soft` | 桃 `#ffe8d8` / 粉 `#ffe0e0` / 薄荷绿 `#e0f2e0` |
| 主按钮 | `primary` / `on-primary` | 黑 / 白 |
| 文件名 | `file` | 青 `#006b6b` |
| 标签 | `tag-0` … `tag-3` | 蓝 / 品红 / 绿 / 橙 |
| 弹窗遮罩 | `scrim` | 完全透明 `#00000000`。即使只暗 8%，墨水屏也会整屏刷新；透明时只刷新弹窗那一块 |
| 阴影 | `shadow-*` | 全部透明；菜单、抽屉、弹窗、控件改成 1px 描边 |
| 代码高亮 | `s-function` `s-keyword` `s-string` `s-number` `s-type` `s-variable` `s-meta` | 橙 / 品红 / 绿 / 红 / 青 `#006b6b` / 黑 / 蓝 |

### 移植时为了通过上游测试而改的颜色

2026-12-28 和用户确认过的：

| 变量 | 旧界面 | 现在 | 原因 |
|---|---|---|---|
| `working` | `#a84400` | `#a04c00` | `themes.test.ts` 要求「运行中」和「阻塞」的色相至少差 25°，`#a84400` 和 `#cc0000` 只差 23.7°。`#a04c00` 差 28.3°，白底对比度 5.95。**还没在真机上测过** |
| `raised` `bubble` | 白 | 桃 `#ffe8d8` | 这两种底色上的代码块用的是上游写死的 `#ffffff80`（`written.css`），底色是白时代码块和底色一样，测试要求对比度至少 1.05。`raised` 用得很广（约 50 处：聊天里的卡片和提示，也有弹出层、小徽章、横幅），这些地方现在都是桃色 |

移植时自己选的，还没和用户确认：

| 变量 | 旧界面 | 现在 | 原因 |
|---|---|---|---|
| `code` `code-word` | （旧界面没有） | 淡桃 `#fff4ec` | 页面上的代码块要和白色页面分开，测试要求对比度至少 1.05 |
| `s-type` | `#008080` | `#006b6b` | `#008080` 在淡桃代码底色上只有 4.41:1，不到 4.5 |
| `file` | （旧界面没有） | 青 `#006b6b` | 测试要求文件名在各种底色上都有 4.5:1 |
| `hair` | （旧界面只有一种边框 `border` `#555555`） | `#555555` | 新界面大部分边框（约 200 处）用 `hair`，上游亮色是很淡的半透明灰，墨水屏上看不见，所以和旧界面的边框一样用 `#555555`，整体线条会比上游重 |
| `behind` `merged` `tag-*` | （旧界面没有） | 蓝 / 品红 / 蓝、品红、绿、橙 | 新界面才有的状态和标签，从可用的颜色家族里选 |

在墨水屏上，这几种淡桃色多半看起来和白色差不多；卡片和气泡本来就有黑色边框，靠边框区分。

### 终端

| | 普通 | bright |
|---|---|---|
| black | `#000000` | `#555555`（在屏上和黑色分不开） |
| red | `#cc0000` | `#e00000` |
| green | `#007a00` | `#008a00` |
| yellow | 橙 `#a84400` | 橙 `#c05000` |
| blue | `#0033aa` | `#1565c0` |
| magenta | `#a0007a` | `#b8008a` |
| cyan | `#008080` | `#007f7f` |
| white | `#444444` | `#000000` |

背景白、前景黑、光标黑、选区 `#ffd0b0`。

**已知限制**：灰色都和黑色分不开，所以 `dim`、bright black（注释、shell 的自动补全提示）在屏上看起来和正文一样。

---

## 三、不做动画

动画每一帧都会让墨水屏刷新一次。`palettes.css` 里紧跟颜色块的规则照搬上游「减少动态效果」的写法（`style.css` 里的 `@media (prefers-reduced-motion: reduce)`），只是换成按主题生效：

- 所有 CSS 动画缩短到 1ms、只播一次，过渡全部关掉。这是照搬上游的写法（旧界面当时用的是 `animation: none`）：动画直接停在最后一帧。
- 「运行中」的转圈图标（`.turns`）是动画图片，CSS 停不住，所以换成上游的静态图标；后台工作的呼吸点（`.breathes`）换成纯色。
- 平滑滚动改为直接跳。

脚本动画由 `next/client/local/eink-motion.ts` 处理（2026-12-28 加）。它们用 `element.animate()` 播放，CSS 规则管不到，上游只在系统打开「减少动态效果」时跳过（`moves.ts`、`moving.ts`、`screens/lift.ts`、`box/browser-shows.tsx`）。
这个文件改写 `Element.prototype.animate`：页面是 eink_custom 时，动画创建后在一个微任务里 `finish()`，在浏览器画出任何一帧之前跳到最后一帧，等动画结束的代码照常往下走。
没有终点的动画（无限循环、速度为 0）不能 `finish()`，就 `pause()` 停在第一帧。调用方在这期间已经自己取消或结束的动画不再处理，免得把它重新启动。其他主题下原样不动。上游以后新加的脚本动画，只要用的是 `animate()`，也会被它管住。

**必须放在微任务里，不能在 `animate()` 里面直接 `finish()`**（2026-12-28 修过的 bug）：调用方要等 `animate()` 返回后才设置 `onfinish`，比如 `moving.ts` 在那里清理卡片移动时临时加的外边距、内边距和 `z-index`。而 Chrome 结束动画时，只通知当时已经有的监听者。
第一版直接 `finish()`，`onfinish` 永远不会被调用。点窗格的文件夹图标时，原来的窗格给新面板让位后一直盖着面板，要等窗口尺寸变化，ResizeObserver 才把它清理掉。上游在「减少动态效果」下根本不走这段卡片移动代码，所以上游没有这个问题。
选了这个主题就不需要再打开系统的「减少动态效果」。系统设置仍然更彻底：它对所有主题都有效，而且上游会直接跳过这些动画，不只是跳到结尾。

**终端光标**：新界面的终端由 libghostty 绘制，光标是单独的元素（`.ghostty-cursor`，`packages/terminal/terminal.css`），本身就有不透明度（块状 0.82），闪烁动画的最后一帧也是可见的。关掉动画后光标一直显示，不需要额外规则。旧界面那条 xterm 块状光标规则已经去掉。

**文字选区**：浏览器默认的选区是系统蓝，灰字在上面看不清，改成黑字配终端选区的桃色 `#ffd0b0`。

---

## 四、没有移植的

- **中文界面字体**（旧界面的 `ext/appearance`）：新界面默认字体是自带的 Ovis Sans（只有拉丁字母和韩文），中文由系统字体补上，可能还有中英文粗细不一致的问题。新界面在设置里可以自定义界面字体，例如填 `"Microsoft YaHei UI", "PingFang SC", "Noto Sans SC"`，不用改代码。还没确认效果。

## 五、和光标有关的已知情况（与主题无关）

- **Linux / macOS**：新界面用 Bun 自带的 PTY 运行 `herdr terminal attach`（`next/server/herdr-holds.ts`），不再需要 Rust PTY 主机。旧界面没有它时会退回屏幕镜像，看不到光标。
- **Claude Code 在亮色主题下的光标**：Claude Code 用反色格子画光标，`herdr terminal attach` 会把这个格子写死成白底白字。上游在新界面的服务端修了（#7942，`next/server/herdr-terminal.ts`）。旧版文档说「新版 Claude Code 不再画反色格子」，和 #7942 的说法矛盾，两者都还没验证。
- **Windows**：新界面改用 `herdr terminal session control`。上游没有在 Windows 本机上验证过，所以还不确定 Windows 上能不能看到光标。

以上都是按代码确认的，还没在真机上验证。
