# AI智绘客服机器人项目总览

本文档用于明确当前项目边界，避免把历史代码、旁支实验或未使用目录误认为当前有效系统。

## 当前项目定位

当前项目不是自研 MCP 服务项目，也不以 `ai-zhihui-cs` 作为运行入口。

当前有效系统定位为：

```text
OpenClaw Agent + workspace 知识库 + FAQ 维护工具 + eval 评测
```

也就是说，当前项目主要用于维护 AI智绘客服知识、辅助 FAQ 入库，并通过评测脚本验证 Agent 回复质量。

## 当前有效链路

当前有效链路如下：

```text
用户问题
  -> OpenClaw Agent
  -> openclaw-local/state/workspace 工作区提示词与规则
  -> openclaw-local/state/workspace/v1_0_3 知识库
  -> Agent 生成客服回复
  -> eval 评测工具验证回复质量
```

FAQ 维护链路如下：

```text
钉钉/客服截图
  -> openclaw-local/scripts/faq-ingest
  -> OCR 与草稿生成
  -> 人工审核
  -> 知识库更新
  -> eval 回归评测
```

## 目录职责

### `openclaw-local/`

当前核心目录。

主要职责：

- 保存本地 OpenClaw CLI 运行环境。
- 保存当前 Agent workspace。
- 保存 AI智绘知识库。
- 提供 FAQ 截图入库辅助工具。

关键子目录：

- `openclaw-local/state/workspace/`：Agent 工作区，包括身份、规则、工具说明和知识库。
- `openclaw-local/state/workspace/v1_0_3/`：当前有效知识库正文。
- `openclaw-local/scripts/faq-ingest/`：FAQ 截图识别、草稿生成、审核看板和入库辅助工具。

### `eval/`

当前有效评测目录。

主要职责：

- 保存客服问答测试用例。
- 调用 OpenClaw gateway 或 Agent 获取回答。
- 基于关键词、禁词、转人工规则等生成评测结果。
- 输出评测报告。

关键文件：

- `eval/test-cases.json`：测试用例。
- `eval/runner.js`：执行测试问题。
- `eval/evaluator.js`：评估回答。
- `eval/report-gen.js`：生成报告。

### `ai-zhihui-cs/`

当前不使用。

如果该目录存在，它应视为历史代码、旁支实验或备用项目，不属于当前有效客服链路。不要把其中的 MCP 服务、健康检查、测试结果或实现状态作为当前系统能力来评估。

除非后续明确决定重新启用该目录，否则：

- 不以它作为启动入口。
- 不以它作为当前客服机器人能力来源。
- 不把它的测试通过情况作为当前上线依据。
- 不要求当前维护流程依赖它。

## 当前维护重点

当前维护应优先关注：

1. `openclaw-local/state/workspace/v1_0_3/` 的知识库内容是否准确、完整、可维护。
2. `openclaw-local/state/workspace/` 中的 Agent 规则是否清晰稳定。
3. `openclaw-local/scripts/faq-ingest/` 的 FAQ 入库流程是否可靠。
4. `eval/` 的测试集和报告是否能真实反映客服回答质量。

## 后续变更原则

新增功能或调整流程时，优先判断它属于哪一层：

- 知识内容变更：更新 `openclaw-local/state/workspace/v1_0_3/`。
- Agent 行为变更：更新 `openclaw-local/state/workspace/` 下的规则文件。
- FAQ 维护流程变更：更新 `openclaw-local/scripts/faq-ingest/`。
- 回复质量验证变更：更新 `eval/`。

不要在没有明确启用决策的情况下，把 `ai-zhihui-cs/` 纳入当前有效系统。
