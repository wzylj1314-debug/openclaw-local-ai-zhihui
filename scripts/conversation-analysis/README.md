# 客户对话分析平台 MVP

第一期闭环：

```text
粘贴通话文本 -> 自动识别标题/类型/客户/销售 -> GPT 分析 -> 业务版/产品版预览编辑 -> 钉钉分群发送 -> 历史留存
```

批量文本文件闭环：

```text
拖入或选择多个 .txt/.text/.md/.docx 文件 -> 逐个解析文本 -> 逐条调用 GPT -> 自动写入历史记录
```

## 启动

```powershell
cd F:\AI智绘客服机器人\openclaw-local\scripts\conversation-analysis
python -m venv venv
.\venv\Scripts\python.exe -m pip install -r requirements.txt
Copy-Item .env.example .env
notepad .env
.\start-web.ps1
```

默认地址：

```text
http://127.0.0.1:8910/
```

## 使用

单条分析：

1. 在首页粘贴录音转写文本。
2. 点击“开始分析”。
3. 系统自动识别标题、通话类型、客户名称、销售姓名。
4. 在结果页修改业务版、产品版或识别信息。
5. 保存后发送到钉钉业务群或产品群。

批量分析：

1. 把文件直接拖进顶部文件框，或点击文件框选择文件。
2. 一次选择多个 `.txt`、`.text`、`.md` 或 `.docx` 文件。
3. 点击“批量分析文件”。
4. 系统会按顺序分析每个文件，并把成功结果写入历史记录。

旧版 `.doc` 文件暂不支持，请先用 Word/WPS 另存为 `.docx`。

## 环境变量

- `OPENAI_API_KEY` / `APIYI_API_KEY`：API Key，只放后端；两者任选其一，优先读取 `OPENAI_API_KEY`。
- `OPENAI_BASE_URL`：默认 `https://api.apiyi.com/v1`，用于 API易 OpenAI 兼容网关。
- `OPENAI_ENDPOINT_MODE`：默认 `chat`，调用 `/v1/chat/completions`；如需 OpenAI 原生 Responses API 可改为 `responses`。
- `OPENAI_MODEL`：默认 `gemini-3.1-flash-lite`，适合批量客服对话分析，成本低且文档实测支持 `json_schema` 结构化输出。
- `DINGTALK_BUSINESS_WEBHOOK`：业务群钉钉机器人 Webhook。
- `DINGTALK_BUSINESS_SECRET`：业务群钉钉机器人加签密钥，可为空。
- `DINGTALK_PRODUCT_WEBHOOK`：产品群钉钉机器人 Webhook。
- `DINGTALK_PRODUCT_SECRET`：产品群钉钉机器人加签密钥，可为空。

应用会优先读取当前目录 `.env`，也会读取 `openclaw-local\.env`。系统环境变量优先级最高。

### API易模型建议

当前工具会强制要求模型返回 JSON，因此不要只按价格选模型，也要看 `response_format` / `json_schema` 兼容性。

- 日常批量分析：`gemini-3.1-flash-lite`，约 $0.25 输入 / $1.5 输出每 1M tokens，文档实测支持 `json_schema`。
- 高难度或高价值客户复核：`qwen3.8-max`，约 $1.65 输入 / $4.95 输出每 1M tokens，严格结构化能力强；为了控成本，建议配合 `reasoning_effort=none`。
- 更低成本备选：`gpt-5.6-luna` 或 `deepseek-v3.2`，价格更低，但上线前先用真实样本确认严格 JSON 输出稳定性。

## 数据

SQLite 数据库保存在：

```text
openclaw-local\state\conversation-analysis\analysis.db
```

运行日志如果通过 `Start-Process` 启动，会保存在本目录的 `server.log` 和 `server.err.log`，项目已忽略 `*.log`。
