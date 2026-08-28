# TOOLS.md

本文件记录此机器的本地环境信息。Skills 用法看对应 `SKILL.md`；知识库在 `v1_0_3/`；行为规则在 `SOUL.md` 和 `AGENTS.md`。

## OpenClaw 环境
- **版本：** 2026.5.18
- **安装目录：** `F:\AI智绘客服机器人\openclaw-local`
- **Gateway 端口：** 18789（loopback）
- **配置文件：** `state\openclaw.json`
- **工作区路径：** `state\workspace\`
- **知识库路径：** `state\workspace\v1_0_3\`

## 模型配置
- **主模型：** apiyi/qwen3.6-flash（API易 OpenAI 兼容网关，支持文本/图像）
- **Fallback 顺序：** apiyi/gemini-3.5-flash-lite → apiyi/gemini-3.6-flash
- **API Key：** 通过本机环境变量 `APIYI_API_KEY` 注入，不写入本文件 / 勿入库。
- **记忆后端：** QMD，searchMode=search，经查询改写 wrapper（`scripts\qmd-rewrite\qmd-rewrite.cmd`）；索引已建立；具体以 `qmd status` / gateway 日志为准。

## 钉钉连接
- **clientId：** 见 `openclaw.json` 的 `channels.dingtalk-connector` 配置，勿写入本文件 / 勿入库。
- **连接状态：** 通过 dingtalk-connector 插件接入（main、aihuida 两账号）。

## 已启用插件
- deepseek
- qwen
- dingtalk-connector
（codex 已禁用 enabled:false）

## 已知问题
- （暂无）
