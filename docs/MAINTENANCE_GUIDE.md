# AI智绘客服机器人维护操作手册

本文档用于指导当前有效项目的日常维护，重点覆盖知识库维护、FAQ 截图入库、评测回归和常见异常处理。

当前有效链路为：

```text
OpenClaw Agent + workspace 知识库 + FAQ 维护工具 + eval 评测
```

`ai-zhihui-cs/` 当前不使用，不作为启动入口、能力来源或上线依据。

## 1. 目录边界

### 当前有效目录

```text
openclaw-local/
eval/
PROJECT_OVERVIEW.md
MAINTENANCE_GUIDE.md
```

### 关键路径

```text
openclaw-local/state/workspace/
```

Agent 工作区，保存身份、规则、工具说明、用户信息、记忆和知识库。

```text
openclaw-local/state/workspace/v1_0_3/
```

当前 AI智绘知识库正文。

```text
openclaw-local/scripts/faq-ingest/
```

FAQ 截图识别、草稿生成、审核看板、敏感词扫描和入库辅助工具。

```text
eval/
```

客服回答质量评测工具。

## 2. 日常维护场景

常见维护任务包括：

- 新增 FAQ。
- 根据客服反馈补充真实问法。
- 修正某个功能说明。
- 补充失败排查经验。
- 修改转人工规则。
- 更新版权、安全、套餐、API、私有化等边界说明。
- 将截图中的客服问答整理为可入库知识。
- 修改后运行评测回归。

## 3. FAQ 截图入库 SOP

### 3.1 准备截图

将需要处理的截图放入：

```text
openclaw-local/state/workspace/inbox/screenshots/
```

支持的常见格式：

```text
.png
.jpg
.jpeg
.webp
.bmp
```

截图应尽量清晰，避免大面积遮挡、压缩过度、聊天内容被截断。

### 3.2 启动 Web 工作台

在 PowerShell 中执行：

```powershell
cd F:\AI智绘客服机器人\openclaw-local
powershell -NoProfile -ExecutionPolicy Bypass -File scripts\faq-ingest\start-web.ps1
```

打开：

```text
http://127.0.0.1:8899
```

如需局域网访问，可使用：

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts\faq-ingest\start-web.ps1 -Lan
```

LAN 模式会监听 `0.0.0.0`，只应在可信内网使用，因为截图和草稿可能包含客户上下文。

### 3.3 上传与抽取

在 Web 页面中上传截图，然后启动处理。

处理后会写入：

```text
openclaw-local/state/workspace/inbox/ocr-cache/
openclaw-local/state/workspace/inbox/faq-drafts/
```

处理成功后，截图会进入：

```text
openclaw-local/state/workspace/inbox/screenshots/_done/
```

### 3.4 审核草稿

审核每张 FAQ 卡片时，至少确认：

- 问题是否保留用户真实表达。
- 回答是否能直接用于客服回复。
- 是否明确归属到正确功能或场景。
- 是否需要转人工。
- 是否包含客户名、群名、手机号、订单号、内部价格、合同信息等敏感内容。
- 是否存在绝对化承诺，例如“保证商用不侵权”“一定成功”“最低价格”。

### 3.5 敏感词扫描

使用 Web 工作台的扫描能力检查草稿内容。

敏感内容必须先脱敏或改写，再保存或入库。

建议处理方式：

- 客户公司名改为“客户公司”。
- 群名改为“客户群”。
- 人名改为“用户”或“客户”。
- 手机号、邮箱、订单号、合同号删除或打码。
- 报价和折扣统一改为“需转销售确认”。

### 3.6 分配正式 ID

草稿 ID 只用于审核，不是正式知识库 ID。

正式 ID 应使用：

```text
FAQ-Fxx-xxx
UQ-Fxx-xxx
```

示例：

```text
FAQ-F09-012
UQ-F01-008
```

不要保留：

```text
TODO-ID
DRAFT-...
```

### 3.7 保存草稿

保存前确认：

- 字段完整。
- 正式 ID 不重复。
- 归属文件正确。
- 敏感词扫描通过。
- 不应入库的内容已标记或删除。

### 3.8 命令行入库

入库只能通过命令行执行：

```powershell
cd F:\AI智绘客服机器人\openclaw-local
powershell -NoProfile -ExecutionPolicy Bypass -File scripts\faq-ingest\faq-ingest.ps1 -Commit
```

入库门禁条件：

- 状态为通过。
- 归属文件是 `openclaw-local/state/workspace/v1_0_3/` 下允许的编号文件。
- 建议 ID 已替换为正式 `FAQ-...` 或 `UQ-...`。
- ID 不重复。
- 不包含 `TODO`。
- 不需要转人工。
- 敏感词扫描通过。

### 3.9 入库后检查

入库后检查：

- 目标知识库文件中出现新 FAQ 或 UQ。
- `faq-ledger.jsonl` 台账状态更新。
- 原草稿状态与正式 ID 一致。
- 必要时运行 eval 回归。

## 4. 知识库手动维护 SOP

不经过截图工具、直接维护知识库时，按内容类型选择文件。

```text
01_产品基础信息.md
```

维护产品定位、名称、基础说明。

```text
03_功能编号总览.md
05_各功能详细说明.md
```

维护功能编号、功能名称、适用场景、输入输出、操作建议。

```text
09_高频_FAQ.md
10_用户真实问法库.md
```

维护 FAQ 和用户真实问法。

```text
11_效果优化与失败排查.md
```

维护失败原因、优化建议、排查方法。

```text
12_会员、套餐、权限说明.md
13_销售沟通话术.md
```

维护套餐、权限、销售转接和沟通话术。

```text
15_数据安全、商禁、版权说明.md
16_AI回答边界与禁止承诺内容.md
17_人工转接规则.md
```

维护风险、安全、版权、禁止承诺和转人工规则。

```text
18_同义词表与标签体系.md
```

维护同义词、功能别名、用户口语表达。

维护原则：

- 同一规则不要在多个文件中写出互相冲突的版本。
- 风险类内容优先写入边界、禁止承诺、转人工规则。
- FAQ 回答应尽量短、稳、可直接用于客服回复。
- 涉及报价、合同、版权、API、私有化、投诉等内容，默认需要人工确认。
- 修改知识库后应记录变更，并按需运行 eval 回归。

## 5. eval 回归 SOP

### 5.1 quick 模式

quick 模式用于快速检查规则和回答质量。

```powershell
cd F:\AI智绘客服机器人\eval
node runner.js --mode quick --force
node evaluator.js --mode quick
node report-gen.js --mode quick
```

报告输出：

```text
eval/report.quick.md
```

### 5.2 agent 模式

agent 模式更接近真实 Agent 行为。

```powershell
cd F:\AI智绘客服机器人\eval
node runner.js --mode agent --force
node evaluator.js --mode agent
node report-gen.js --mode agent
```

报告输出：

```text
eval/report.agent.md
```

### 5.3 单条用例回归

如果只修改了某个问题，可先跑单条：

```powershell
cd F:\AI智绘客服机器人\eval
node runner.js --mode quick --case TC-F09-002 --force
node evaluator.js --mode quick
node report-gen.js --mode quick
```

发布前仍建议跑完整集。

## 6. FAQ 异常处理表

| 异常 | 表现 | 可能原因 | 处理方式 |
|---|---|---|---|
| Web 工作台打不开 | `http://127.0.0.1:8899` 无响应 | 服务未启动、端口占用、Python 环境异常 | 重新执行 `start-web.ps1`；查看 PowerShell 报错；必要时换端口或关闭占用进程 |
| Web 页面打开但接口失败 | 页面能打开，上传/处理/保存失败 | 后端服务异常、路径权限问题、草稿格式错误 | 查看启动窗口错误；确认 `state/workspace/inbox/` 可写；按接口返回信息修正草稿 |
| 上传截图失败 | 上传接口返回 400 或页面提示失败 | 文件格式不支持、文件名异常、文件损坏 | 使用 `.png/.jpg/.jpeg/.webp/.bmp`；重命名文件；重新导出截图 |
| OCR 失败 | 处理任务失败、草稿为空、OCR 缓存未生成 | venv 未安装、PaddleOCR 依赖异常、截图不清晰 | 按 README 安装依赖；换清晰截图；必要时使用 `force_ocr` 重新处理 |
| OCR 结果乱码或错字多 | 草稿内容明显识别错误 | 截图压缩严重、字号太小、背景复杂 | 换高清截图；裁掉无关区域；人工修正草稿 |
| 处理后截图未进入 `_done` | 截图仍在 screenshots 目录 | 草稿生成失败或流程中断 | 查看任务状态；确认草稿是否生成；失败时修复后重新处理 |
| 草稿读取失败 | Web 草稿页报错 | Markdown 草稿结构被破坏 | 回退最近备份或手动修复字段结构 |
| 草稿保存失败 | 保存时报格式/校验错误 | 必填字段缺失、正式 ID 重复、字段格式不符合要求 | 补齐字段；检查 ID；重新保存 |
| 敏感词扫描命中 | scan 返回客户名、群名、联系方式等 | 截图含真实客户或内部信息 | 先脱敏再保存；不要将敏感信息写入知识库 |
| 正式 ID 冲突 | 保存或入库提示 ID 已存在 | 知识库或台账已有相同 ID | 使用 `next-id` 建议的新 ID；检查目标文件和台账 |
| `TODO-ID` 阻止入库 | commit blocked | 未替换正式 ID | 将 `TODO-ID` 改为正式 `FAQ-...` 或 `UQ-...` |
| 归属文件不允许 | commit blocked | 归属文件不是允许的编号知识库文件 | 改为 `v1_0_3` 下正确的目标文件 |
| 标记需要转人工导致不能入库 | commit blocked | 草稿属于报价、版权、合同、API、私有化、投诉等风险场景 | 不作为普通 FAQ 入库；改写为转人工规则或放入边界说明 |
| 入库后找不到内容 | 目标知识库文件未出现新增内容 | 选错归属文件、入库失败、台账状态未更新 | 检查 commit 输出；查看目标文件；查看 `faq-ledger.jsonl` |
| eval 失败 | report 中出现失败 case | 新知识与旧规则冲突、回答缺关键词、误触禁词 | 根据失败原因修正知识库或 Agent 规则，再单条回归 |
| 中文显示乱码 | PowerShell 输出中文异常 | 终端编码或字体问题 | 使用支持 UTF-8 的编辑器查看；不要仅凭终端乱码判断文件损坏 |
| `npm audit` 失败 | `ECONNRESET` 或 registry 请求失败 | 网络或 registry 问题 | 稍后重试；确认网络；必要时切换 registry 后再审计 |
| Python 依赖安装慢或失败 | pip 安装失败 | 网络问题、Python 版本不匹配 | 使用 Python 3.12 venv；重试安装；必要时配置可用镜像源 |
| LAN 模式访问风险 | 其他设备可打开工作台 | `-Lan` 暴露到局域网 | 仅在可信内网使用；处理完成后关闭服务 |

## 7. 发布与交接检查清单

每次知识库或 FAQ 变更后，按以下清单检查：

```text
[ ] 修改的知识库文件路径正确
[ ] 没有把客户敏感信息写入知识库
[ ] FAQ/UQ ID 没有重复
[ ] 草稿中的 TODO-ID 已替换
[ ] 需要转人工的内容没有当作普通 FAQ 入库
[ ] 风险类回答没有绝对化承诺
[ ] quick 评测已运行或说明不运行原因
[ ] agent 评测已运行或说明不运行原因
[ ] 失败 case 已修复或记录
[ ] 版本更新记录已按需补充
[ ] 未使用的 ai-zhihui-cs 没有被纳入当前链路
```
