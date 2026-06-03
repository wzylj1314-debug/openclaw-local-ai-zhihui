# qmd rewrite wrapper notes

## Verified OpenClaw contract

- `memory.qmd.command` is a string executable path, not an argv array.
- OpenClaw resolves the command with `splitShellArgs(rawCommand)?.[0]`, so a command like `node script.mjs` would be truncated to `node`.
- OpenClaw appends qmd arguments to the configured command. Search argv shape is:
  - `search <query> --json -n <limit> -c <collection> ...`
  - `query <query> --json -n <limit> -c <collection> ...`
  - `vsearch <query> --json -n <limit> -c <collection> ...`
- OpenClaw calls management commands such as `--help`, `status`, `update`, `embed`, and `collection ...` through the same command path. The wrapper therefore rewrites only `search/query/vsearch` and passes all other commands through unchanged.
- Rules may drop known noisy oral terms before appending controlled terms. This avoids keeping terms such as `怎么操作`, `识别不到`, or `区别` in BM25 queries when they are known to drag retrieval to zero or to the wrong document.
- Do not use the bare term `上身` as a virtual try-on trigger. It also matches `花型上身`; use dedicated F27 flower rules and narrower try-on phrases such as `试穿`, `穿到`, `穿在`, or `模特身上`.
- The real qmd binary is `C:\Users\wuzeyang\AppData\Roaming\npm\qmd.cmd`. The wrapper calls this absolute path to avoid recursive invocation.
- OpenClaw passes the qmd environment to the command, including `XDG_CACHE_HOME`, `XDG_CONFIG_HOME`, and `QMD_CONFIG_DIR`; the wrapper preserves `process.env`.

## Wiring

`state\openclaw.json` sets `memory.qmd.command` to:

```text
F:\AI智绘客服机器人\openclaw-local\scripts\qmd-rewrite\qmd-rewrite.cmd
```

The `.cmd` shim is required because OpenClaw keeps only the executable token from `memory.qmd.command`.

## Debug

Set `QMD_WRAPPER_DEBUG=1` in the gateway environment to print:

```text
[qmd-wrapper] <original query> -> <rewritten query>
```

## Rollback

Remove `memory.qmd.command` from `state\openclaw.json`, or restore the backup created before wiring, then restart the gateway.
