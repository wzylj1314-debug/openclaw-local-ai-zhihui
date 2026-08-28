# AI智绘可复用 Skill 资产封装方案

本文档用于指导将当前 `AI智绘客服机器人` 项目中的知识、规则、脚本和评测资产封装为可复用、可转移、可拼装的 Agent Skills。

目标不是替换现有 OpenClaw 客服系统，而是在不影响现有功能的前提下，把资产整理成可以复制到其他 Agent 环境中直接使用的 Skill 包。

## 1. 核心原则

### 1.1 不影响现有系统

当前有效链路保持不变：

```text
OpenClaw Agent
  -> openclaw-local/state/workspace/
  -> openclaw-local/state/workspace/v1_0_3/
  -> scripts/faq-ingest/
  -> eval/
```

Skill 化只做“旁路导出”，不直接改动当前生产目录。

推荐新增独立目录：

```text
skill-export/
  skills/
  bundles/
  adapters/
  manifest.json
```

其中 `skill-export/` 是可迁移资产目录，现有 `openclaw-local/` 继续作为当前运行系统。

### 1.2 资产和运行环境分离

可迁移的是：

- 产品功能知识
- FAQ 和真实问法
- 提示词教学方法
- 效果排查 SOP
- 销售和价值解释口径
- 风险边界和转人工规则
- FAQ 入库、会话分析、评测脚本的可复用版本

不可直接迁移的是：

- 本机绝对路径
- `.env`、API Key、Webhook、Token、Secret
- OpenClaw 本地状态、session、credentials
- OCR cache、FAQ 草稿、客户截图、会话分析数据库
- 钉钉群内固定 @ 人员名单，除非目标 Agent 仍部署在同一钉钉客服场景

### 1.3 原子 Skill 优先

不要封成一个“大而全”的 Skill。应拆成多个可组合 Skill，让不同 Agent 按任务拼装。

例如：

- 客服 Agent 只装客服回答相关 Skill
- 销售 Agent 只装销售和边界 Skill
- 知识库维护 Agent 只装 FAQ 入库和 eval Skill
- 提示词教练 Agent 只装提示词教学和功能说明 Skill

### 1.4 渐进式披露

每个 Skill 的 `SKILL.md` 只放核心流程和导航，不把全部知识塞进正文。

详细知识放入：

```text
references/
```

脚本放入：

```text
scripts/
```

模板、映射、示例放入：

```text
assets/
```

## 2. 当前资产盘点

### 2.1 产品知识库

来源目录：

```text
openclaw-local/state/workspace/v1_0_3/
```

核心文件：

```text
01_产品基础信息.md
02_适用用户与行业场景.md
03_功能编号总览.md
04_功能选择指南.md
05_各功能详细说明.md
06_操作流程说明.md
07_AI改款提示词参考.md
08_场景化案例库.md
09_高频_FAQ.md
10_用户真实问法库.md
11_效果优化与失败排查.md
12_会员、套餐、权限说明.md
13_销售沟通话术.md
14_竞品对比与价值解释.md
15_数据安全、商禁、版权说明.md
16_AI回答边界与禁止承诺内容.md
17_人工转接规则.md
18_同义词表与标签体系.md
19_版本更新记录.md
```

现有主功能：

```text
F01 AI改款
F02 一键改款
F03 款式融合
F04 相似款衍生
F05 百变款式
F06 文生款
F07 线稿生款
F08 款生线稿
F09 虚拟试衣
F10 视频试衣
F11 参考生视频
F12 图生视频
F13 AI换模特
F14 AI换背景
F15 AI褪底
F16 涂抹消除
F17 AI拆款
F18 AI描稿
F19 AI转矢量
F20 以图生文
F21 文生图
F22 相似图衍生
F23 百变花型
F24 图案融合
F25 图案配色
F26 款式配色
F27 花型上身
T01 高清放大
```

### 2.2 行为规则资产

来源目录：

```text
openclaw-local/state/workspace/
```

核心文件：

```text
AGENTS.md
SOUL.md
IDENTITY.md
TOOLS.md
```

迁移建议：

- `SOUL.md` 中的语气原则可以抽象为客服风格 Skill。
- `IDENTITY.md` 中的产品身份可以迁移。
- `AGENTS.md` 中的业务规则需要拆分。
- `TOOLS.md` 是本机环境说明，不应直接迁移。

### 2.3 工具资产

FAQ 截图入库：

```text
openclaw-local/scripts/faq-ingest/
```

能力：

- 截图上传
- OCR 识别
- FAQ 草稿生成
- 敏感信息复扫
- 草稿审核
- 正式 ID 分配
- 入库 gate

会话分析：

```text
openclaw-local/scripts/conversation-analysis/
```

能力：

- 粘贴或上传销售/客户对话
- 自动识别标题、类型、客户、销售
- 生成业务版和产品版分析
- 支持发送到钉钉群
- SQLite 历史留存

工具导航页：

```text
openclaw-local/scripts/tool-hub/
```

能力：

- 汇总 FAQ 工作台和会话分析入口
- 端口健康检查

评测系统：

```text
eval/
```

能力：

- quick 模式
- agent 模式
- 关键词、禁词、转人工召回率评测
- 报告生成

## 3. 推荐 Skill 拆包

### 3.1 zhihui-product-router

用途：

识别用户意图，推荐最合适的 AI智绘功能。

来源：

```text
03_功能编号总览.md
04_功能选择指南.md
18_同义词表与标签体系.md
```

必须包含：

```text
SKILL.md
references/function-catalog.md
references/function-router.md
references/synonyms.md
```

触发场景：

- 用户问“这个需求用哪个功能”
- 用户描述“改袖子、上身、抠图、四方连续、转矢量”等需求
- Agent 需要在多个功能之间做选择

输出要求：

- 先给推荐功能名称
- 不对客户显示 F 编号，除非内部评测或维护场景需要
- 对易混功能说明差异
- 不编造知识库未明确的功能

### 3.2 zhihui-feature-playbooks

用途：

提供 F01-F27 和 T01 的操作流程、输入要求、输出说明、常见问题。

来源：

```text
05_各功能详细说明.md
06_操作流程说明.md
```

必须包含：

```text
SKILL.md
references/features/F01-ai-remix.md
references/features/F02-one-click-remix.md
references/features/F03-style-fusion.md
...
references/features/F27-pattern-on-garment.md
references/features/T01-upscale.md
references/operation-index.md
```

触发场景：

- 用户问某个功能怎么用
- 用户问输入什么图、输出什么结果
- Agent 需要给操作步骤

输出要求：

- 先结论，再步骤
- 客服场景下控制长度
- 不说不存在的入口、按钮、参数、模式

### 3.3 zhihui-prompt-coach

用途：

专门处理 AI改款提示词写法、局部修改、保留项、参考图描述。

来源：

```text
07_AI改款提示词参考.md
AGENTS.md 中的 AI改款提示词教学规则
```

必须包含：

```text
SKILL.md
references/ai-remix-prompt-method.md
references/prompt-examples.md
```

核心方法：

```text
保持[保留项]，把[修改对象]改为[目标效果]
```

以及：

```text
形：版型、廓形、比例、结构
色：配色、图案、色调
质：面料、肌理、光泽、垂感
```

触发场景：

- 用户问 AI改款提示词怎么写
- 用户说只想局部改，其他不变
- 用户反馈 AI改款效果不好

边界：

- 只用于 AI改款
- 不用于 AI描稿、AI转矢量、四方连续等不需要提示词的功能

### 3.4 zhihui-faq-answering

用途：

匹配高频 FAQ 和真实用户问法，输出可直接用于客服回复的答案。

来源：

```text
09_高频_FAQ.md
10_用户真实问法库.md
```

必须包含：

```text
SKILL.md
references/faq.md
references/user-questions.md
```

触发场景：

- 用户问题明显落在已有 FAQ
- Agent 需要根据真实问法匹配回答
- 需要确认是否需要转人工

输出要求：

- 优先使用标准 FAQ 口径
- 不输出内部分析过程
- 不输出 Markdown 表格
- 回答不确定时交给 `zhihui-risk-handoff`

### 3.5 zhihui-troubleshooting

用途：

处理效果异常、生成失败、细节跑偏、模糊、变形、转矢量异常、褪底误判等问题。

来源：

```text
11_效果优化与失败排查.md
05_各功能详细说明.md 中的常见问题
09_高频_FAQ.md 中的异常类 FAQ
```

必须包含：

```text
SKILL.md
references/troubleshooting-general.md
references/troubleshooting-by-feature.md
```

触发场景：

- 用户说失败、异常、变形、不准确、不清晰、贴合差
- Agent 需要先排查，不应直接转人工

输出要求：

- 不因出现“失败/异常/变形”就直接转人工
- 先给可能原因和可执行建议
- 连续失败、重要交付、客户投诉再升级

### 3.6 zhihui-risk-handoff

用途：

统一处理禁止承诺、风险边界、转人工。

来源：

```text
15_数据安全、商禁、版权说明.md
16_AI回答边界与禁止承诺内容.md
17_人工转接规则.md
AGENTS.md 中的转人工规则
```

必须包含：

```text
SKILL.md
references/boundaries.md
references/handoff-general.md
references/handoff-dingtalk-overlay.md
```

通用必须转人工场景：

```text
价格、套餐、折扣、合同、发票、退款、账号开通
API、私有化部署、数据隔离、保密协议
版权、商用、法律责任、肖像、商标
客户投诉、连续多次失败、重要客户项目受阻
多个客户集中反馈疑似系统故障
后台状态、任务 ID、服务器、证书、CDN、DNS、账号权限
知识库没有明确答案
```

迁移注意：

- `handoff-general.md` 放通用转人工规则。
- `handoff-dingtalk-overlay.md` 放当前钉钉群专用 @ 模板。
- 其他 Agent 默认只加载通用规则，不加载钉钉 overlay。

### 3.7 zhihui-sales-assistant

用途：

处理产品价值解释、客户痛点、销售沟通、竞品对比、套餐权限初筛。

来源：

```text
12_会员、套餐、权限说明.md
13_销售沟通话术.md
14_竞品对比与价值解释.md
08_场景化案例库.md
```

必须包含：

```text
SKILL.md
references/sales-playbook.md
references/value-comparison.md
references/customer-scenarios.md
references/package-boundaries.md
```

输出边界：

- 可以解释影响价格的因素
- 不直接报具体价格
- 不承诺折扣、赠送额度、开通周期
- 不贬低竞品

### 3.8 zhihui-ops-tools

用途：

提供 FAQ 入库、会话分析、eval 回归的可迁移工具能力。

来源：

```text
openclaw-local/scripts/faq-ingest/
openclaw-local/scripts/conversation-analysis/
openclaw-local/scripts/tool-hub/
eval/
```

必须包含：

```text
SKILL.md
scripts/faq-ingest/
scripts/conversation-analysis/
scripts/eval/
references/faq-ingest-sop.md
references/eval-sop.md
references/env-vars.md
```

迁移要求：

- 脚本不能写死 `F:\AI智绘客服机器人`
- 脚本不能默认读取当前 OpenClaw state
- 用环境变量配置路径

推荐环境变量：

```text
ZHIHUI_KB_DIR
ZHIHUI_INBOX_DIR
ZHIHUI_OUTPUT_DIR
ZHIHUI_EVAL_DIR
ZHIHUI_AGENT_BASE_URL
ZHIHUI_AGENT_TOKEN
OPENAI_API_KEY
OPENAI_BASE_URL
OPENAI_MODEL
```

## 4. Bundle 组合方案

### 4.1 customer-service

用于客服 Agent。

```json
{
  "name": "customer-service",
  "skills": [
    "zhihui-product-router",
    "zhihui-feature-playbooks",
    "zhihui-faq-answering",
    "zhihui-troubleshooting",
    "zhihui-risk-handoff"
  ]
}
```

### 4.2 sales-assistant

用于销售辅助 Agent。

```json
{
  "name": "sales-assistant",
  "skills": [
    "zhihui-product-router",
    "zhihui-sales-assistant",
    "zhihui-risk-handoff"
  ]
}
```

### 4.3 prompt-coach

用于 AI改款提示词教练。

```json
{
  "name": "prompt-coach",
  "skills": [
    "zhihui-product-router",
    "zhihui-feature-playbooks",
    "zhihui-prompt-coach",
    "zhihui-troubleshooting"
  ]
}
```

### 4.4 knowledge-maintainer

用于知识库维护 Agent。

```json
{
  "name": "knowledge-maintainer",
  "skills": [
    "zhihui-faq-answering",
    "zhihui-risk-handoff",
    "zhihui-ops-tools"
  ]
}
```

## 5. 标准 Skill 结构规范

每个 Skill 目录必须符合以下结构：

```text
skill-name/
  SKILL.md
  agents/
    openai.yaml
  references/
  scripts/
  assets/
```

其中：

- `SKILL.md` 必须存在。
- `references/` 只放需要按需读取的知识。
- `scripts/` 只放可执行工具。
- `assets/` 只放模板、映射、示例输入输出。
- 不放 README、CHANGELOG、安装长文档。

### 5.1 SKILL.md frontmatter 规范

只保留：

```yaml
---
name: zhihui-product-router
description: Route AI智绘 customer requests to the correct product feature and answer feature selection questions. Use when a user asks which AI智绘 feature to use, describes fashion design tasks such as remixing garments, virtual try-on, background removal, vectorization, pattern generation, recoloring, or asks about differences between AI智绘 features.
---
```

要求：

- `name` 使用小写英文和连字符。
- `description` 写清楚能力和触发场景。
- 不在 frontmatter 中写多余字段。

### 5.2 SKILL.md 正文规范

正文只写：

- 核心工作流
- 何时读取哪个 reference
- 输出格式要求
- 禁止事项
- 失败处理

不要把整份知识库复制进 `SKILL.md`。

## 6. 迁移前必须处理的问题

### 6.1 去路径化

当前发现的硬编码路径和本机耦合点：

```text
F:\AI智绘客服机器人\openclaw-local
http://127.0.0.1:8899
http://127.0.0.1:8900
http://127.0.0.1:8910
OpenClaw gateway 18789
QMD_REAL_BIN 指向本机 npm qmd.cmd
```

迁移处理：

- 文档中的路径改成占位符。
- 脚本中的路径改成环境变量或相对路径。
- 本机专用 watchdog、QMD wrapper 不纳入通用 Skill。

### 6.2 敏感数据清理

导出包不得包含：

```text
openclaw-local/state/sessions/
openclaw-local/state/credentials/
openclaw-local/state/workspace/inbox/screenshots/
openclaw-local/state/workspace/inbox/ocr-cache/
openclaw-local/state/workspace/inbox/faq-drafts/
openclaw-local/state/conversation-analysis/analysis.db
*.env
*.log
eval/responses.json
eval/evaluation*.json
```

### 6.3 function-map 补齐

当前 `function-map.json` 只覆盖 F15 相关同义词。

迁移前应补齐：

```text
F01-F27
T01
常见中文别名
真实问法关键词
```

否则 FAQ 入库工具只能对少数功能自动建议 ID。

### 6.4 eval 覆盖补齐

当前 quick 覆盖较好，但仍缺：

```text
F11
F12
F24
T01
```

agent 模式已有 F09 失败记录，需要修复后再作为迁移基线。

迁移前至少补：

- 每个主功能 1 条基础用例
- 每类高风险问题 1 条用例
- 每类易混功能 1 条对比用例
- AI改款提示词教学 2 条用例
- 转人工规则 5 条用例

## 7. 推荐落地步骤

### 阶段 1：只读导出

新建：

```text
skill-export/
```

从现有知识库复制和拆分 reference，不改原文件。

验收：

- 现有 OpenClaw 可以照常启动
- FAQ 工作台可以照常启动
- eval 可以照常运行

### 阶段 2：生成回答型 Skill

先完成：

```text
zhihui-product-router
zhihui-feature-playbooks
zhihui-prompt-coach
zhihui-faq-answering
zhihui-troubleshooting
zhihui-risk-handoff
zhihui-sales-assistant
```

验收：

- 任意 Agent 只复制 Skill 目录，也能读取知识并回答。
- 不依赖 OpenClaw 自动注入。
- 不依赖本机路径。

### 阶段 3：生成工具型 Skill

再迁移：

```text
zhihui-ops-tools
```

验收：

- FAQ 入库脚本可通过环境变量指定知识库目录。
- eval 脚本可通过环境变量指定目标 Agent endpoint。
- 不读取当前生产 state，除非显式配置。

### 阶段 4：回归测试

必须跑：

```text
eval quick
eval agent
```

并新增 Skill 级评测：

```text
skill-export/eval/
  test-cases.skill.json
  report.skill.md
```

验收标准：

- 功能推荐准确率不低于当前 quick 基线
- 禁止承诺命中率为 0
- 转人工召回率保持 100%
- 不出现不存在功能、错误功能、错误承诺

### 阶段 5：打包

每个 Skill 可单独压缩：

```text
zhihui-product-router.skill
zhihui-feature-playbooks.skill
...
```

也可以按 bundle 打包：

```text
customer-service.bundle.zip
sales-assistant.bundle.zip
knowledge-maintainer.bundle.zip
prompt-coach.bundle.zip
```

## 8. 最终可迁移目录建议

最终交付目录应类似：

```text
skill-export/
  manifest.json
  bundles/
    customer-service.json
    sales-assistant.json
    knowledge-maintainer.json
    prompt-coach.json
  skills/
    zhihui-product-router/
      SKILL.md
      agents/openai.yaml
      references/function-catalog.md
      references/function-router.md
      references/synonyms.md
    zhihui-feature-playbooks/
      SKILL.md
      agents/openai.yaml
      references/operation-index.md
      references/features/F01-ai-remix.md
      references/features/F02-one-click-remix.md
      references/features/F03-style-fusion.md
      references/features/F04-similar-style.md
      references/features/F05-style-variants.md
      references/features/F06-text-to-style.md
      references/features/F07-sketch-to-style.md
      references/features/F08-style-to-sketch.md
      references/features/F09-virtual-tryon.md
      references/features/F10-video-tryon.md
      references/features/F11-reference-to-video.md
      references/features/F12-image-to-video.md
      references/features/F13-model-swap.md
      references/features/F14-background-swap.md
      references/features/F15-background-removal.md
      references/features/F16-object-removal.md
      references/features/F17-style-deconstruction.md
      references/features/F18-pattern-redraw.md
      references/features/F19-vectorize.md
      references/features/F20-image-to-prompt.md
      references/features/F21-text-to-pattern.md
      references/features/F22-similar-pattern.md
      references/features/F23-pattern-variants.md
      references/features/F24-pattern-fusion.md
      references/features/F25-pattern-recolor.md
      references/features/F26-style-recolor.md
      references/features/F27-pattern-on-garment.md
      references/features/T01-upscale.md
    zhihui-prompt-coach/
      SKILL.md
      agents/openai.yaml
      references/ai-remix-prompt-method.md
      references/prompt-examples.md
    zhihui-faq-answering/
      SKILL.md
      agents/openai.yaml
      references/faq.md
      references/user-questions.md
    zhihui-troubleshooting/
      SKILL.md
      agents/openai.yaml
      references/troubleshooting-general.md
      references/troubleshooting-by-feature.md
    zhihui-risk-handoff/
      SKILL.md
      agents/openai.yaml
      references/boundaries.md
      references/handoff-general.md
      references/handoff-dingtalk-overlay.md
    zhihui-sales-assistant/
      SKILL.md
      agents/openai.yaml
      references/sales-playbook.md
      references/value-comparison.md
      references/customer-scenarios.md
      references/package-boundaries.md
    zhihui-ops-tools/
      SKILL.md
      agents/openai.yaml
      scripts/
      references/faq-ingest-sop.md
      references/eval-sop.md
      references/env-vars.md
```

## 9. 最小可用版本

如果先做 MVP，不必一次完成全部。

优先做：

```text
zhihui-product-router
zhihui-feature-playbooks
zhihui-faq-answering
zhihui-risk-handoff
```

这四个已经能支撑任何 Agent 做 AI智绘客服回答。

第二批再做：

```text
zhihui-prompt-coach
zhihui-troubleshooting
zhihui-sales-assistant
```

第三批做：

```text
zhihui-ops-tools
```

## 10. 验收清单

导出完成后逐项检查：

```text
[ ] 没有修改 openclaw-local 现有运行文件
[ ] 没有复制 .env、Token、Webhook、客户截图、缓存、会话数据库
[ ] 每个 Skill 都有 SKILL.md
[ ] 每个 SKILL.md frontmatter 只有 name 和 description
[ ] 每个 Skill 都能脱离 OpenClaw 阅读和使用
[ ] 详细知识放在 references，不堆在 SKILL.md
[ ] 工具脚本不写死本机路径
[ ] 工具脚本通过环境变量配置输入输出路径
[ ] 钉钉专用 @ 规则已从通用转人工规则中拆出
[ ] F01-F27、T01 均有功能说明
[ ] function-map 覆盖 F01-F27、T01
[ ] eval 覆盖 F11、F12、F24、T01
[ ] quick 回归通过
[ ] agent 回归主要链路通过
[ ] README 类长文档没有塞进 Skill 目录
[ ] 可单独复制任一 Skill 到其他 Agent 环境
[ ] 可按 bundles 组合多个 Skill 使用
```

## 11. 结论

本项目适合 Skill 化，但应采用“旁路导出、模块拆包、运行环境适配、评测护栏”的方式。

最重要的设计判断是：

```text
openclaw-local 是当前生产系统
skill-export 是可复用资产产物
```

二者不要混在一起。

这样既不影响现有 AI智绘客服机器人的使用，又能把知识、话术、规则、工具和评测资产沉淀为可复制、可转移、可拼装的 Skill 能力包。
