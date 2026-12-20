# FrameLog · 0.3.0

**Can you drop a credit after replacing the bridge shot?**　[简体中文](README.md)

[Try three cuts of a 12-second film](https://shizhen-yi.github.io/shizhen-yi/framelog/credits.html) · [Open the studio](https://shizhen-yi.github.io/shizhen-yi/framelog/studio.html?lang=en) · [Download the offline kit](https://github.com/shizhen-yi/framelog/releases/tag/v0.3.0)

The new bridge removes B’s credit. Choose **Reuse in S03**. The landing now uses the old bridge reference, so both B and C belong in the end credits. The film and its contributors are fictional.

![Three river shots and their credit lines](docs/river-cuts.png)

## Check your own edit

1. When the editor receives a cut, open **Handoff → Save baseline**. In the sample, do this before changing S02.
2. Select Take B on S02, give a reason and open **Handoff** again. Expand **Still needed** to see the water reference in S01 and S02. On a fresh sample, **Added**, **Removed** and **Still needed** show 1, 1 and 2.
3. Choose **Save credit check JSON**. Open the file before sharing. It includes real source and credit text. Shot numbers follow the current order. Files such as `S02-B.ref` are aliases. The check excludes filenames, prompts, media, private notes and unrelated takes.
4. For a second check, extract [Cut Credits](https://github.com/shizhen-yi/agent-field-checks/releases/download/v1.5.0/cut-credits.zip) and place `cut-credits.json` beside `SKILL.md`. Run `python3 scripts/check.py cut-credits.json`. Compare `credit_delta` with the studio.

Without a complete, shareable baseline, the checker file is `current-credits.json`. Run the command with that filename. It checks the current cut and returns a null delta. The editor’s per-shot history may still show changes. The private project backup is a different file. [How the two formats work](docs/RUN.md#credit-check).

FrameLog keeps rejected takes and private notes in the creator's browser. An editor receives one offline page with approved filenames, cut times, reasons for changes and exact credit lines. Video files are sent separately. The English walkthrough lets you compare both cuts.

[Watch the bilingual demo](https://shizhen-yi.github.io/shizhen-yi/framelog/watch.html) · [Make the edit in Chinese](https://shizhen-yi.github.io/shizhen-yi/framelog/edit.html) · [Download ZIP](https://github.com/shizhen-yi/framelog/archive/refs/heads/main.zip) · [Run and test](docs/RUN.md)

## Start with the editor’s view

Download [river-handoff-en.html](examples/river-handoff-en.html) and open it directly. You can move this single file to another computer. It uses no scripts, network, local storage or neighboring files. Send the actual footage separately.

In the synthetic example, keep **01a.mp4** and **03a.mp4**. Switch **02a.mp4** to **02b.mp4** for 00:04–00:09. Both cuts use A’s water reference. The bridge image changes from B to C. D stays on the third shot. The full boat enters the frame in B, making the next cut smoother. The 12-second timings come from the plan, without inspecting source media.

## Open the creator’s desk

Keep the entire project folder. Open [index.html](index.html) and choose **English** for a quick look. For consistent storage and browser hashing, serve the folder on loopback and open [the English desk](http://127.0.0.1:8717/?lang=en). Stop with Ctrl+C. Keep private media and backups outside the served folder.

```sh
python3 -m http.server 8717 --bind 127.0.0.1
```

No app dependencies, accounts, API keys or generation services are required. Use the same host, port and browser to resume work. This release uses its own IndexedDB database. Bring earlier work across via JSON.

**Opening a local file directly?** FrameLog groups projects by folder path in this browser. Back up JSON before moving or renaming a folder. This helps keep copies apart. It provides no access control. Browser support for saving local files varies.

If the update opened a fresh example, choose **Recover earlier saves → Review earlier saves** on your own device. The earlier list can include projects from other folders. Download the private JSON you want, close the dialog and choose **Import**. Relink media after importing. Earlier saves stay in place. When serving the app, projects still follow the browser origin. Use a different port for a separate workspace.

On a first visit, `?lang=en` opens **A River Day**. Returning visitors see their saved project. For a fresh example, choose **Projects → Open sample copy**. Switching languages leaves your titles, files, prompts, notes, reasons and credits intact.

![The English desk with Take A selected, Take B available and the credit change underneath](docs/workspace-en.png)

1. **Pick a baseline.** In **Handoff**, select **Save baseline** once the editor has received the current batch. This records the chosen versions, order, titles and timings for later comparisons. Without a baseline, each shot is compared against its last different pick.
2. **Switch takes.** Select S02, choose **Select Take B** and enter a reason. Use Alt / Option + left or right for navigation and Alt / Option + 1–9 to locate a take or open the confirmation. Narrow layouts have a quick switcher. Changes still need confirmation.
3. **Trace sources.** **Sources** lists historical and active uses. The old bridge reference still occurs in 02A and 03B but neither is selected. Shared sources keep their credit until their last active use is removed.
4. **Send the handoff.** Download HTML, CSV or Markdown. The HTML handoff initially follows the interface language. Switch it independently in the dialog. English changes the labels while preserving project names, shot names, filenames, reasons, sources, credits, and other user-entered fields verbatim. Only approved prompts and negatives can be included, by explicit choice. Check the visible text, filenames and permissions. The HTML includes only example artwork, never your local media. Keep the private JSON backup yourself.

Open the standalone [English read-only sample](examples/river-handoff-en.html) directly in a browser, print it, or save it as PDF. This is a separately localized showcase built from fictional input values, so names, shot titles, reasons, sources and credits in that sample are not translations of a user's project. Newly generated English handoffs use the same system-copy dictionary and privacy whitelist as the editor export.

## Build a project and preview local media

Choose **New project**, paste one shot per line and specify the total in whole seconds. The preview distributes remaining seconds from the first shot. Two independently editable drafts are created per shot. The optional checkbox declares all references self-made and free of credit requirements. Otherwise register the source, credit requirements and review status first.

Under **Shot plan**, edit the objective, camera, sound and prompt for future takes. For each draft, enter the public file alias, actual tool, instructions and references. **Select** selects and locks a take. **Lock take** locks it without selection. Create a new revision to change locked results. Use unique file aliases for replacements.

Choose **Link media** on a take or source. Try the synthetic [PNG](examples/bridge.png), [alternate frame](examples/dusk.png), [MP4](examples/bridge.mp4) and [WebM](examples/bridge.webm). Both videos are two-second still-frame decoder fixtures.

- By default the preview lasts for this window only. Explicitly opt in to cache a private copy in this local project. Releasing it removes the copy and keeps its fingerprint.
- The backup records the target, SHA-256, size and media type. Reconnect the original after moving the project. A renamed identical file passes. Different bytes under the same name fail. For changed content, create a new take or source revision.
- PNG, JPEG, WebP, MP4, WebM and MOV are accepted up to 48 MiB each where decodable by the browser. A missing preview does not block a metadata handoff. Verify filenames, file contents and rights separately.

[New project](docs/new.png) · [Local media](docs/media.png) · [Mobile desk](docs/mobile.png) · [Mobile handoff](docs/reader-small.png)

## Recovery and limits

Wait for **Saved locally** before closing. Input is coalesced for about 180 ms. Unsaved dialog fields, sudden exits and browser data clearing may lose work. **Projects → Previous snapshot** opens the previous committed snapshot as a copy. On conflicting writes, first download an emergency backup, then fork or reload. Do not overwrite another window’s work.

Private JSON is plain text and includes drafts, notes, selection history and private references. It contains no media bytes. Import creates a separate local copy. [Version 1](examples/river.json) remains readable. Media links or a pinned baseline upgrade the format to v2. The [legacy six-shot example](examples/legacy-six.json) requires review and re-selection. Retain the old file.

Limits per project are 4 MiB of metadata, 120 shots, 60 versions per shot, 500 sources, 1,200 media links and 2,500 decisions. Browser storage quotas are separate. There is no remote generation, cloud sync or timeline renderer.

## Verification

```sh
node --test tests/unit.cjs tests/locale.cjs tests/credits.cjs
node tests/browser.cjs chromium
node tests/browser.cjs webkit
```

See [the runbook](docs/RUN.md) for prerequisites, export verification and failure cases. The sample artwork is drawn locally by `src/art.js`. This preview has no designated open-source license. Check usage rights and attribution before redistributing code or examples.
