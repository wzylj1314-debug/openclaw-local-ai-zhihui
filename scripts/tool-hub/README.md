# AI Zhihui Tool Hub

Unified entry page for internal tools.

## Start

Start only the hub:

```powershell
cd F:\AI智绘客服机器人\openclaw-local
.\scripts\tool-hub\start-web.ps1
```

Start the hub, FAQ workbench, and conversation analysis together:

```powershell
cd F:\AI智绘客服机器人\openclaw-local
.\start-tools.ps1
```

Default URLs:

- Tool hub: http://127.0.0.1:8900/
- FAQ operations board: http://127.0.0.1:8899/board
- Conversation analysis: http://127.0.0.1:8910/

## Add A Tool

Add a `ToolEntry` in `web/app.py` under the `TOOLS` list. Fill in the title, description, port, and URLs.
