# 临时笔记（scratch notes）

> 2026-12-28 从旧界面移植到新界面（`next/client`），基于上游 `bb0a47ca9`。
> 旧界面的版本保存在分支 `archive/custom-old-ui`：代码在 `apps/web/src/ext/notes/`，说明在 `custom-docs/extensions.md` 第五节。

一个记事本：先在这里把要发给 Agent 的话写好、整理好，再复制过去。它**只负责复制**，不会往任何 pane 发送内容。

## 入口和功能

- 入口：pane 页面最右上角的「更多」菜单（「⋯」，在文件夹图标右边）→「临时笔记」。只要当前开着一个 pane 就有这个菜单；打开首页时应用会自动跳到上次看的 pane，所以平时总能找到。herdr 里一个 pane 都没有时没有入口。
- 电脑上是右侧的浮动抽屉，不加遮罩，下面的终端照常可以操作，尺寸也不变。拖动左边缘可以调整宽度，宽度会记住。手机上（≤768px）全屏显示。
- 支持多条笔记：
  - 标题栏的下拉框用来切换，标题取第一行有文字的内容。
  - 「+」新建。已经有空白笔记时，直接切换到那一条。
  - 垃圾桶删除。有内容的笔记要在 3 秒内连点两次才删；删掉最后一条时会留下一条空白笔记。
- 每打一个字就保存。底部显示「已保存在此浏览器 · N 字」；存储被禁用或已满时显示「未保存」。
- 复制按钮：有选中文字时复制选中的部分，否则复制全部。剪贴板不能用时（例如局域网 HTTP 访问），会在编辑框里选中要复制的内容，提示按 Ctrl+C。
- 同一个浏览器的多个标签页之间通过 `storage` 事件同步。两边同时改同一条笔记时，后保存的覆盖先保存的。
- 焦点在抽屉里、并且上面没有别的模态对话框时，按 Escape 关闭抽屉。
- 内容只存在当前浏览器的 localStorage 里，不经过服务器。换设备或换浏览器看不到，清除浏览器数据后会丢失。

### 存储（和旧界面相同）

| localStorage key | 内容 |
|---|---|
| `ovis:ext:notes:notes` | 笔记数组 `[{ id, text, updated }]` |
| `ovis:ext:notes:active` | 当前显示的笔记 id |
| `ovis:ext:notes:width` | 抽屉宽度（px） |

localStorage 按地址（协议、主机、端口）分开存。用和以前相同的地址打开，按代码来说旧界面写的笔记应该还在，但还没有在浏览器里确认过。

2026-12-28 查过 `next/client` 和 `next/bridge` 里所有删除 localStorage 的地方：
- 只有几处，都针对特定前缀：`ovis:view:`、`ovis:composer-*`、`ovis:terminal-*`、`ovis:pending:`、`ovis:queue:` 等，还有几个固定的 key。
- 没有完整清空的代码，也没有会碰到 `ovis:ext:notes:*` 的地方。
- 上游合并后如果新加了清理逻辑，要重新检查：`git grep -n -E "localStorage\.clear|\.removeItem\(|remember\([^)]*, null\)" -- next`。

## 层级和键盘（为什么这样挂载）

- 抽屉第一次打开时，才在 `body` 上建一个自己的 React 根节点（`#ovis-local-notes`），上游不用为它加挂载点。
- `#root` 自成一个层叠上下文（`style.css` 里的 `isolation: isolate`），所以抽屉盖在整个页面上面。
- 抽屉**不设 z-index**。Base UI 的菜单、设置和新建工作的对话框都是打开时才挂到 `body` 上，排在抽屉后面，所以会盖在抽屉上面。以后如果给抽屉加 z-index，「更多」菜单就会被它挡住。
- 抽屉是 `role="dialog" aria-modal="false"`：
  - 在里面打字时，上游的快捷键不生效（`keys.ts` 的 `isUnder`）。
  - 终端不会把焦点抢回去（`terminal/face.tsx` 的 `isBusy`、`follow-focus.ts` 的 `busy`）。
  - 不能改成 `aria-modal="true"`，否则整个页面的快捷键都会失效。

## 对上游文件的改动（合并时重点检查）

```
git grep -n "local extensions" -- next/client/screens/pane.tsx
```

| 文件 | 改动 | 合并冲突时 |
|---|---|---|
| `next/client/screens/pane.tsx` | import 区末尾加 `import { notesChoice } from "../local/notes/entry.ts";`；「更多」菜单（`const more = …` 的 `choices`）里「复制链接」那一项后面加 `notesChoice(),` | 重新加上这两行。这个菜单上游改得很频繁（两周三十多次），冲突时把这一行放回菜单的选项列表就行，位置不重要 |

fork 自己的文件：

| 文件 | 内容 |
|---|---|
| `next/client/local/notes/entry.ts` | 菜单项（图标、文字、点击时按需加载抽屉）。进主包，很小 |
| `next/client/local/notes/drawer.tsx` | 抽屉界面和挂载。单独打包（约 7 kB），第一次打开时才下载 |
| `next/client/local/notes/store.ts` | 开关状态、笔记的增删改、localStorage 读写、跨标签页同步 |
| `next/client/local/notes/notes.ts` | 纯函数：校验存储的数据、生成标题、生成 id |
| `next/client/local/notes/notes.test.ts` | `notes.ts` 的单元测试 |
| `next/client/local/notes/words.ts` | 英、韩、日、中四种语言的文字。`words-languages.test.ts` 会扫描它，按上游的规则检查日文和中文 |

合并上游之后：

```
HERDR_TEST_MODE=unit bun test next/client/local next/client/words-languages.test.ts
node_modules/.bin/tsc -b next/tsconfig.web.json   # Bun 1.5 上可以用 bun run typecheck
bun run build
```

`words-languages.test.ts` 的「finds the words of every part」在 Windows 上本来就失败（测试里写死了 `/` 分隔的路径），和这个扩展无关。

## 验证状态

- 2026-12-28：类型检查、oxlint、单元测试、构建都通过。`next/client` 全部测试和不带这次改动时相比，失败的是同一批用例（都是原来就有的）。
- **还没有在浏览器里实际操作验证**。需要确认：
  - 第一次打开（要下载抽屉的代码），以及用 X 关掉后再打开：两种情况下光标都落在编辑框里，打的字不会进终端。
  - 抽屉开着时，「更多」菜单和设置都显示在抽屉上面。「更多」菜单正好从抽屉的右上角往下展开，层级不对的话会被挡住。如果真的被挡住，退路是把抽屉改成挂在 pane 页面里面（`pane.tsx` 要多加一行）。
  - 旧界面写的笔记还在。
