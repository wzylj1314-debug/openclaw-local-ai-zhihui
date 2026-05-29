# TOOLS.md

本文件记录此机器的本地环境信息。Skills 的用法看对应的 `SKILL.md`；知识库内容在 `v1_0_3/`；行为规则在 `SOUL.md` 和 `AGENTS.md`。

## OpenClaw 环境

- **版本：** 2026.5.18
- **安装目录：** `F:\AI智绘客服机器人\openclaw-local`
- **Gateway 端口：** 18789（loopback）
- **配置文件：** `state\openclaw.json`
- **工作区路径：** `state\workspace\`
- **知识库路径：** `state\workspace\v1_0_3\`

## 模型配置

- **主模型：** openai/gpt-5.5
- **Fallback 顺序：** qwen/qwen3.5-plus → deepseek/deepseek-v4-flash
- **记忆后端：** QMD（已配置，索引目录 `v1_0_3\`）

## 钉钉连接

- **clientId：** dingmdbk7ensxguyexoe
- **连接状态：** 通过 dingtalk-connector 插件接入

## 已启用插件

- deepseek
- qwen
- dingtalk-connector
- codex

## 已知问题

- codex 插件报错 `listRegisteredPluginAgentPromptGuidance not found`，导致 gpt-5.5 每次 fallback，待执行 `npx openclaw plugins update codex` 修复。
- QMD 已配置，索引尚未建立，重启 OpenClaw 后首次搜索会自动触发。
