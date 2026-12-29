# custom-docs/

本 fork（`custom` 分支）独有的文档，上游 herdr-web-ui / Ovis 没有这些文件。
全部放在这个目录里，这样 rebase 或合并上游时不会和上游的 `docs/` 冲突。

| 文件 | 内容 |
|---|---|
| [eink-theme.md](eink-theme.md) | 本地主题 `eink_custom`（彩色墨水屏）：改了哪些上游文件、配色、合并后怎么检查 |
| [scratch-notes.md](scratch-notes.md) | 临时笔记：右上角「更多」菜单里的记事本，只存在浏览器里，只负责复制 |
| [no-repo.md](no-repo.md) | 不是 Git 仓库的文件夹，每次打开页面只查一次修改，不再反复出现 404 |

fork 自己的代码放在 `next/client/local/`。对上游文件的改动都带 `local theme` 或 `local extensions` 注释，可以这样列出：

```
git grep -n -E "local (theme|extensions)" -- next
```

2026-12-28 起 `custom` 基于上游的新界面（`next/client`）。旧界面（`apps/web`）的扩展、主题和文档都保存在分支 `archive/custom-old-ui`，移植时以它为参考。
