# 不是 Git 仓库的文件夹只查一次

> 2026-12-28 加，基于上游 `bb0a47ca9`。

## 问题

pane 所在的文件夹不在 Git 仓库里时，浏览器的网络面板里会不停出现 `GET /v1/panes/<pane>/changes` 的 404。

- 404 本身是上游有意的：服务端用 `404 no_repository` 表示「这个文件夹不在 Git 仓库里」（`next/server/changes.ts`），客户端有对应的文案，菜单里不显示修改数量。功能上没有问题。
- 但 `next/client/box/use-changes.ts` 不区分「这个文件夹就不是仓库」和「暂时出错」，会一直重复问：
  - 显示 pane 时问一次；
  - agent 的状态每变一次（工作中 ↔ 空闲 ↔ 等待）再问一次；
  - agent 工作时每 15 秒问一次。
- 还有三处各问各的：「更多」菜单里的修改数量（`screens/pane.tsx`）、文件夹面板里的修改标记（`box/folder.tsx`）、「修改」面板（`box/changes.tsx`）。

每次服务端只跑一下 `git rev-parse`，开销很小。红色的 404 行是 Chrome 自己记的，网页没法隐藏，只能不发请求。

## 改法

`next/client/local/no-repo.ts` 记住哪些文件夹回过 `no_repository`，按「PC 地址 + 文件夹」记，只记在当前页面里：

- 第一次收到 `no_repository` 时，当场停下：不再排下一次 15 秒轮询。
- 之后同一个文件夹再要修改数据时，不再发请求，直接当作「不是 Git 仓库」，三处都一样。
- 只记 `no_repository`。`no_commit`、`not_found` 也是 404，但不记；断线、超时之类也不记。
- 重新检查：在「修改」面板或文件夹面板里点刷新，就会再问一次；刷新整个页面会全部重来。如果那时已经是仓库了（有修改数据回来），就清掉这个标记。
- 效果：每个文件夹在每次打开页面时只有一个 404。页面加载时如果「更多」菜单和文件夹面板同时在问，第一个回答回来之前可能各发一个，所以最多两个。
- 代价：在这个文件夹里执行 `git init` 之后，修改数量要等点刷新或刷新页面才会出现。

不改上游、在 fork 自己的文件里拦截 `fetch` 也能做，但那一层只知道 pane id，不知道 pane 当前在哪个文件夹，pane `cd` 进一个仓库后就会判断错，所以没有那样做。

## 对上游文件的改动（合并时重点检查）

```
git grep -n "local extensions" -- next/client/box/use-changes.ts
```

| 文件 | 改动 | 合并冲突时 |
|---|---|---|
| `next/client/box/use-changes.ts` | import 区加一行 `import { heard, isOutside, OUTSIDE, useAskedAgain } from "../local/no-repo.ts";`。`useChanges` 里有三处：<br>① `useState` 后面加 `const again = useAskedAgain(reads);`<br>② effect 开头加 `const pressed = again(reads);`，以及「`!pressed && isOutside(...)` 时 `setFound({ of, changes: OUTSIDE })` 并 return」<br>③ `look()` 里请求回来、`if (closed) return;` 之后加「`heard(...)` 为真时 `clearTimeout(timer)`、`setFound({ of, changes: OUTSIDE })` 并 return」 | 重新加上。注意两点：<br>- `again(reads)` 要在 `if (!pc \|\| !pane) return;` **之前**调用，而且每次 effect 都要调，才能分清「点了刷新」和「状态变了」。<br>- ③ 的 return 必须在 `later()` **之前**。`later()` 会直接调用 `look()`，不经过 effect 开头的检查；只做 ② 的话，agent 一直工作时还是每 15 秒问一次（第一版就漏了这一处，`no-repo-hook.test.ts` 专门测这个） |

上游这个文件改得不多（2026-11-28 到 12-28 共 6 次）。

fork 自己的文件：

| 文件 | 内容 |
|---|---|
| `next/client/local/no-repo.ts` | 记录、查询、清除，和区分「点了刷新」的 `askedAgain` |
| `next/client/local/no-repo.test.ts` | 纯函数的单元测试 |
| `next/client/local/no-repo-hook.test.ts` | 真的渲染 `useChanges` 的测试：替换 `fetch` 计数请求，记录 15 秒的轮询定时器。检查非仓库文件夹只问一次、不轮询，点刷新只多问一次；仓库文件夹照常轮询 |

`no-repo-hook.test.ts` 的两个细节：
- 上游的 `next/client/settings.test.ts` 在模块顶层往全局放了假的 `window` 和 `document`，之后一直不清理。react-dom 加载时会判断自己是否在浏览器里，所以这个测试在加载 page fixture（连带 react-dom）时，会先暂时拿掉全局的 `window` 和 `document`。
- 它补上了 `matchMedia`、`localStorage`、`location`、`CSS` 这几个全局变量，因为 `use-changes.ts` 背后的 `settings.ts` 加载时就要用。

另外，「修改」面板里的分支比较表单（`box/changes.tsx` 的 `Base`）每次打开时还会请求一次 `?branches`，这个没有拦。它只在你操作时发一次，不在轮询里。

## 验证状态

- 2026-12-28：
  - 单元测试和 hook 测试都通过。用修了一半的代码（只有 ②、没有 ③）跑，hook 测试会失败。
  - 类型检查、oxlint、构建都通过。
  - `next/client` 全部测试和不带这次改动时相比，失败的是同一批用例。
- **还没有在浏览器里看过网络面板**。需要确认：在不是仓库的文件夹里，agent 工作一分钟，`/changes` 只出现一个 404（页面加载时最多两个）；在「修改」面板点刷新只多一个，之后也不会再开始轮询。
