# 运行与复测 · Run and verify

[中文说明](../README.md) · [English](../README.en.md)

## 启动 / Start

在项目根目录执行。Run from the directory containing `index.html`. Only bind to loopback. No build step.

```sh
python3 -m http.server 8717 --bind 127.0.0.1
```

打开 [127.0.0.1:8717](http://127.0.0.1:8717/)。Open [the English studio](http://127.0.0.1:8717/?lang=en) or use the language button. Ctrl+C stops the server. For an isolated read-only demo, open [river-handoff.html](../examples/river-handoff.html) directly in a browser with JavaScript disabled.

## 复测 / Reproduce

The handoff dialog exposes a `中文 / English` selector. Switching it rebuilds the same privacy-filtered handoff from the same positive whitelist. User-entered project, shot, file, reason, source, credit, and optional prompt fields are not machine-translated.

单元测试仅需 Node.js 22+ 内置模块。浏览器用例需本机可解析的 Playwright 及已装浏览器。环境变量 `NODE_PATH` 可指定模块目录，`PW_CHROMIUM` 和 `PW_WEBKIT` 可分别指定对应的浏览器可执行文件。测试不安装依赖。

Use Node.js 22+ for unit tests. Browser tests expect an existing Playwright installation with its engines. Set `NODE_PATH` to the directory containing the Playwright module if needed. Optional `PW_CHROMIUM` and `PW_WEBKIT` point to compatible executable files. Tested with Playwright 1.62.1. The test harness starts an ephemeral loopback-only server, uses fresh browser contexts, rejects nonlocal page requests and shuts down the server.

```sh
node --test tests/unit.cjs tests/locale.cjs tests/credits.cjs
node tests/folders.cjs
mkdir -p ../work/qa
FRAMELOG_EVIDENCE=../work/qa node tests/browser.cjs chromium
FRAMELOG_EVIDENCE=../work/qa node tests/browser.cjs webkit
python3 tests/check_exports.py ../work/qa
```

在 Chromium 空白环境中，`tests/folders.cjs` 用两份本地文件测试目录分组、同目录跨标签冲突提醒和旧存档找回。它建立一份虚构的早期存档，确认查看后才出现旧项目名，下载的 JSON 必须与原记录一致。

The Chromium folder test uses a new context with two local copies. It checks folder separation, same-folder tab conflicts, the empty legacy list, and a fictional earlier save. The earlier title must stay hidden until confirmation, and the private backup must match the original record.

Use a fresh evidence directory. The browser suites exercise project creation, backup, imports, storage failures, two-window conflicts and the reader. They verify actual video playback with VP9 WebM in Chromium and H.264 MP4 in WebKit. An engine without those decoders can fail the playback test. Python 3 independently checks CSV and Markdown exports. Exported HTML is reopened directly with JavaScript disabled in a separate offline context.

## 失败反例 / Negative cases

| 操作 / Action | 应见结果 / Expected |
|---|---|
| 将 S02 B 关联至 `bridge.png`，再把 `dusk.png` 的副本改为同名并尝试重连 | Reject different bytes. A renamed copy of the original works. |
| 不勾选保留副本，刷新页面 | Show missing media. Selection, source records and fingerprints remain. |
| 导入 v1 样例，设置基线后修改一个镜头，另开窗口 | The second window can load the latest revision. Concurrent edits must not silently overwrite. |
| 导入截断 JSON、未知版本、错误指纹或指向其他镜头的基线 | Reject without changing the current project. |
| 新建项目，把测试文字分别放入私有引用、未选草稿和指令 | HTML with prompt disclosure off must exclude all three. |
| 在工作页按 Alt / Option + 方向键切镜，刷新同一标签页 | Restore the last shot in this tab if session storage is available. |

`tests/baseline.cjs` is an optional historical check. It accepts a separately preserved original HTML file with an exact matching SHA-256. It is not part of normal startup. `tests/fixtures.cjs` regenerates the two synthetic JSON fixtures if run explicitly.

## 数据位置 / Data boundaries

`src/core.js` handles project validation and the positive field list for handoff. `src/reader.js` builds a static, escaped document with embedded styling. `src/media.js` validates and decodes local media. `src/storage.js` stores snapshots and opt-in bytes under a separate local slot. No files are automatically uploaded. Clear a project from 项目 → 删除 after exporting a backup. Downloaded files must be managed separately.


## Credit check

Run `python3 scripts/check.py cut-credits.json` inside the extracted [Cut Credits Skill](https://github.com/shizhen-yi/agent-field-checks/tree/v1.5.0/skills/cut-credits) with the saved JSON next to `SKILL.md`. To reproduce the exercise offline, download [River Credits](../examples/credits.html) and open it in a browser. Change the cut and replace the JSON between runs.

| Cut | Added | Removed | Retained |
| --- | --- | --- | --- |
| Original | — | — | A, B, D |
| Swap S02 | C | B | A, D |
| Reuse in S03 | C | — | A, B, D |

The export uses a new set of aliases within each file. `S01` means the first shot in the current order. Take letters and positive revision numbers follow candidate order. The `.ref` names refer to these aliases, not playable files. Compare selected versions and optional baseline versions within one export. Identical source and credit pairs appear once even when multiple asset IDs use them.

If no baseline was saved, the shot sets differ, or a baseline source is missing, unreviewed or unsuitable for sharing, FrameLog exports only the current selection. A current source still under review stops the whole handoff. Exact placeholders such as `source pending` and `credit pending` also stop it. The text checks are limited. Review every public line yourself. The export does not establish ownership, inspect the actual edit, or determine permission to distribute it.

`current-credits.json` 和 `cut-credits.json` 都只能核对署名。每份文件单独编号，镜号以当前顺序为准，候选序号从 1 开始，后缀 `.ref` 表示代号。不同素材的来源和署名完全相同时合并为一项。旧版来源无法分享时只核对当前版。当前来源写着「来源待确认」或「署名待补」等明确占位文字，即使勾选了已核对也会暂停交接。文字检查覆盖有限，分享前仍需人工复核。
