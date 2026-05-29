# OpenClaw Local

This folder contains a local OpenClaw CLI install for this workspace.

## Run

```powershell
cd F:\AI智绘客服机器人\openclaw-local
npm run local -- --help
```

## Configure

```powershell
npm run onboard
```

The local wrapper sets:

- `OPENCLAW_STATE_DIR=F:\AI智绘客服机器人\openclaw-local\state`
- `OPENCLAW_CONFIG_PATH=F:\AI智绘客服机器人\openclaw-local\state\openclaw.json`

## Useful Commands

```powershell
npm run local -- status
npm run local -- security audit
npm run local -- gateway run
npm run local -- dashboard
```

State, sessions, credentials, and channel logins live under `state`.
