# FrameLog · 0.2.0

**Swap the bridge shot. Who leaves the credits?**　[简体中文](README.md)

In a fictional 12-second film, switch **Previous · 02a** to **Final · 02b**. The water reference stays. The bridge changes from contributor B to C. Contributor D is still on shot 3.

**[Compare the two cuts in the English handoff →](https://shizhen-yi.github.io/shizhen-yi/framelog/en.html)**

![The changed shot and its credit handoff](docs/cut-credits-en.png)

FrameLog keeps rejected takes and private notes in the creator's browser. An editor receives one offline page with approved filenames, cut times, reasons for changes and exact credit lines. Video files are sent separately. The English walkthrough lets you compare both cuts.

[Watch the bilingual demo](https://shizhen-yi.github.io/shizhen-yi/framelog/watch.html) · [Make the edit in Chinese](https://shizhen-yi.github.io/shizhen-yi/framelog/edit.html) · [Download ZIP](https://github.com/shizhen-yi/framelog/archive/refs/heads/main.zip) · [Run and test](docs/RUN.md)

## Start with the editor’s view

Download [river-handoff.html](examples/river-handoff.html) and open it directly. You can move this single file to another computer. It uses no scripts, network, local storage or neighboring files. Send the actual footage separately.

In the synthetic example, keep **01a.mp4** and **03a.mp4**. Switch **02a.mp4** to **02b.mp4** for 00:04–00:09. Both cuts use A’s water reference. The bridge image changes from B to C. D stays on the third shot. The full boat enters the frame in B, making the next cut smoother. The 12-second timings come from the plan, without inspecting source media.

## Open the creator’s desk

Keep the entire project folder. Open [index.html](index.html) for a quick look. For consistent storage and browser hashing, serve the folder on loopback and open [the local desk](http://127.0.0.1:8717/). Stop with Ctrl+C. Keep private media and backups outside the served folder.

```sh
python3 -m http.server 8717 --bind 127.0.0.1
```

No app dependencies, accounts, API keys or generation services are required. Use the same host, port and browser to resume work. This release uses its own IndexedDB database. Bring earlier work across via JSON.

![Creator desk with two bridge takes](docs/workspace.png)

1. **Pick a baseline.** In 交接清单 (handoff), select 设为下次交接基线 once the editor has received the current batch. This records the chosen versions, order, titles and timings for later comparisons. Without a baseline, each shot is compared against its last different pick.
2. **Switch takes.** Select S02, choose 采用 B 版 and enter a reason. Use Alt / Option + left or right for navigation and Alt / Option + 1–9 to locate a take or open the confirmation. Narrow layouts have a quick switcher. Changes still need confirmation.
3. **Trace sources.** 素材追溯 lists historical and active uses. The old bridge reference still occurs in 02A and 03B but neither is selected. Shared sources keep their credit until their last active use is removed.
4. **Send the handoff.** Download HTML, CSV or Markdown. The handoff dialog has a `中文 / English` selector. English translates the handoff chrome while preserving project names, shot names, filenames, reasons, sources, credits, and other user-entered fields verbatim. Only approved prompts and negatives can be included, by explicit choice. Check the visible text, filenames and permissions. The HTML includes only example artwork, never your local media. Keep the private JSON backup yourself.

Open the standalone [English read-only sample](examples/river-handoff-en.html) directly in a browser, print it, or save it as PDF. This is a separately localized showcase built from fictional input values, so names, shot titles, reasons, sources and credits in that sample are not translations of a user's project. Newly generated English handoffs use the same system-copy dictionary and privacy whitelist as the editor export.

## Build a project and preview local media

Choose 新建项目, paste one shot per line and specify the total in whole seconds. The preview distributes remaining seconds from the first shot. Two independently editable drafts are created per shot. The optional checkbox declares all references self-made and free of credit requirements. Otherwise register the source, credit requirements and review status first.

Under 镜头计划, edit the objective, camera, sound and prompt for future takes. For each draft, enter the public file alias, actual tool, instructions and references. 采用 selects and locks a take. 存为候选 locks it without selection. Create a new revision to change locked results. Use unique file aliases for replacements.

Choose 关联媒体 on a take or source. Try the synthetic [PNG](examples/bridge.png), [alternate frame](examples/dusk.png), [MP4](examples/bridge.mp4) and [WebM](examples/bridge.webm). Both videos are two-second still-frame decoder fixtures.

- By default the preview lasts for this window only. Explicitly opt in to cache a private copy in this local project. Releasing it removes the copy and keeps its fingerprint.
- The backup records the target, SHA-256, size and media type. Reconnect the original after moving the project. A renamed identical file passes. Different bytes under the same name fail. For changed content, create a new take or source revision.
- PNG, JPEG, WebP, MP4, WebM and MOV are accepted up to 48 MiB each where decodable by the browser. A missing preview does not block a metadata handoff. Verify filenames, file contents and rights separately.

[New project](docs/new.png) · [Local media](docs/media.png) · [Mobile desk](docs/mobile.png) · [Mobile handoff](docs/reader-small.png)

## Recovery and limits

Wait for 已存本机 before closing. Input is coalesced for about 180 ms. Unsaved dialog fields, sudden exits and browser data clearing may lose work. 项目 → 上一快照 opens the previous committed snapshot as a copy. On conflicting writes, first download an emergency backup, then fork or reload. Do not overwrite another window’s work.

Private JSON is plain text and includes drafts, notes, selection history and private references. It contains no media bytes. Import creates a separate local copy. [Version 1](examples/river.json) remains readable. Media links or a pinned baseline upgrade the format to v2. The [legacy six-shot example](examples/legacy-six.json) requires review and re-selection. Retain the old file.

Limits per project are 4 MiB of metadata, 120 shots, 60 versions per shot, 500 sources, 1,200 media links and 2,500 decisions. Browser storage quotas are separate. There is no remote generation, cloud sync or timeline renderer.

## Verification

```sh
node --test tests/unit.cjs
node tests/browser.cjs chromium
node tests/browser.cjs webkit
```

See [the runbook](docs/RUN.md) for prerequisites, export verification and failure cases. The sample artwork is drawn locally by `src/art.js`. This preview has no designated open-source license. Check usage rights and attribution before redistributing code or examples.
