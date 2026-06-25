# Screenshot FAQ Ingest

This tool turns DingTalk group screenshots into reviewable FAQ drafts. The default flow does not change the current knowledge base or QMD index.

## Web Workbench

Start the local-only web UI:

```powershell
cd F:\AI智绘客服机器人\openclaw-local
powershell -NoProfile -ExecutionPolicy Bypass -File scripts\faq-ingest\start-web.ps1
```

Open:

```text
http://127.0.0.1:8899
```

To expose the workbench to other devices on the same LAN:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts\faq-ingest\start-web.ps1 -Lan
```

LAN mode listens on `0.0.0.0` and prints URLs such as `http://192.168.x.x:8899/`.
Only use it on a trusted private network because screenshot drafts may contain private chat context.

Use the page to upload screenshots, start extraction, review FAQ cards, scan for sensitive content, and save the draft Markdown. The first-stage web UI does not commit to the knowledge base.

Each extraction run gets a batch stamp like `RUN-20260605-143207`. The page can show all drafts, only the latest run, or one selected batch. Draft IDs are assigned by the script when writing the Markdown file, so repeated runs on the same day continue from the current maximum `DRAFT-YYYY-MM-DD-NNN` number instead of starting at `001` again.

`清空当天草稿` moves the current `YYYY-MM-DD.md` into `faq-drafts/_trash/` and creates a blank draft file. This only affects review drafts, not the knowledge base.

## What It Writes

- `state/workspace/inbox/ocr-cache/`: PaddleOCR JSON cache.
- `state/workspace/inbox/faq-drafts/YYYY-MM-DD.md`: review drafts.
- `state/workspace/inbox/screenshots/_done/`: processed screenshots, only after draft generation succeeds.

## One-Time Setup

```powershell
py -3.12 -m venv scripts\faq-ingest\venv
scripts\faq-ingest\venv\Scripts\pip install -r scripts\faq-ingest\requirements.txt
```

This project pins `paddlepaddle==3.2.2` because `3.3.1` hit a Windows CPU inference error in local testing.

## Command-Line Usage

Put screenshots into:

```text
state\workspace\inbox\screenshots\
```

Generate drafts:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts\faq-ingest\faq-ingest.ps1
```

Dry run without moving screenshots:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts\faq-ingest\faq-ingest.ps1 -DryRun
```

Review the draft:

```text
state\workspace\inbox\faq-drafts\YYYY-MM-DD.md
```

A draft is eligible for command-line commit only when all are true:

- `状态：通过`
- `归属文件：` is one of the numbered files in `state/workspace/v1_0_3/`
- `建议ID：` is replaced with a real `FAQ-...` or `UQ-...` ID
- `是否需要转人工：否`
- sensitive scan passes

Commit reviewed drafts from the command line only:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts\faq-ingest\faq-ingest.ps1 -Commit
```

The web UI intentionally does not expose this commit path.

`DRAFT-...` is only a temporary review ID. `建议ID：TODO-ID` is a placeholder for the future formal FAQ/UQ ID; any value containing `TODO` is blocked by the commit gate.

## Optional Known Sensitive Terms

Create this file when you have known group names or company names that should be redacted locally:

```text
scripts\faq-ingest\known-sensitive-terms.txt
```

One term per line. Lines starting with `#` are ignored.
