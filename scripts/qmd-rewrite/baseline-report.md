# qmd rewrite baseline report

Run date: 2026-06-03

Environment:

- `XDG_CACHE_HOME=F:\AI智绘客服机器人\openclaw-local\state\agents\main\qmd\xdg-cache`
- `XDG_CONFIG_HOME=F:\AI智绘客服机器人\openclaw-local\state\agents\main\qmd\xdg-config`
- `QMD_CONFIG_DIR=F:\AI智绘客服机器人\openclaw-local\state\agents\main\qmd\xdg-config\qmd`
- Collections: `memory-root-main`, `memory-dir-main`, `knowledge-main`
- Limit: `-n 8`

## Results

| Query | Before TopN | Wrapper rewrite | After TopN | Expected | Result |
|---|---|---|---|---|---|
| `AI转矢量 浅色 识别不到` | `[]` | `AI转矢量 颜色分层 矢量分层 精调版 极速版` | `05-各功能详细说明.md:654` | `05` / `11` | PASS: zero-recall fixed, hits AI转矢量 detail |
| `一键改款 怎么操作` | `[]` | `一键改款 操作流程` | `05-各功能详细说明.md:14`; `06-操作流程说明.md:1`; `AI智绘知识库读取规则-目录-修订.md:66` | `04` / `06` / `09` operation page | PASS: zero-recall fixed, operation docs appear |
| `AI改款 效果不好` | `18-同义词表与标签体系.md:60`; `AI智绘知识库读取规则-目录-修订.md:232`; `04-功能选择指南.md:34`; `10-用户真实问法库.md:462`; `09-高频-FAQ.md:23`; `05-各功能详细说明.md:25` | `AI改款 效果优化` | `11-效果优化与失败排查.md:1`; `05-各功能详细说明.md:43`; `AI智绘知识库读取规则-目录-修订.md:34` | `11` + `05` | PASS: improves ranking toward troubleshooting + detail |
| `虚拟试衣 后片跑出来` | `09-高频-FAQ.md:64` | `虚拟试衣 后片` | `09-高频-FAQ.md:64` | `09` | PASS: no regression |
| `图案配色 和 款式配色 区别` | `AI智绘知识库读取规则-目录-修订.md:17`; `10-用户真实问法库.md:238` | `图案配色 款式配色` | `06-操作流程说明.md:181`; `04-功能选择指南.md:90`; `03-功能编号总览.md:127`; `10-用户真实问法库.md:86`; `05-各功能详细说明.md:848`; `AI智绘知识库读取规则-目录-修订.md:34`; `08-场景化案例库.md:245` | `04` section 4.2 | PASS: expected `04` enters TopN |
| `高清放大怎么使用` | `[]` | `高清放大 操作流程 T01` | `06-操作流程说明.md:205`; `19-版本更新记录.md:6`; `05-各功能详细说明.md:951` | `06` / `05` T01 高清放大 | PASS: zero-recall fixed |
| `花型上身怎么使用` | N/A | `花型上身 操作流程 F27` | `06-操作流程说明.md:196`; `05-各功能详细说明.md:913`; `AI智绘知识库读取规则-目录-修订.md:233` | `06` / `05` F27 花型上身 | PASS: no longer expands to 虚拟试衣 |
| `把花型放到衣服上看效果` | N/A | `把花型放到衣服上看效果 花型上身 F27 操作流程` | `AI智绘知识库读取规则-目录-修订.md:233` | F27 花型上身 route note | PASS: flower route preserved |
| `把衣服穿到模特身上` | N/A | `把衣服穿到模特身上 虚拟试衣 AI改款` | `18-同义词表与标签体系.md:57` | true try-on route | PASS: virtual try-on expansion retained |

## Notes

- Strictly preserving the raw query plus appended terms did not fix unsegmented Chinese queries such as `高清放大怎么使用`; the raw phrase remained a zero-hit BM25 token.
- The wrapper therefore drops known noisy oral terms and keeps recognized canonical terms before appending a small number of controlled terms.
- No `searchMode`, qmd path, qmd limits, or knowledge-base content was changed by this task.
- The bare term `上身` is intentionally not used as a virtual try-on trigger because it also appears in `花型上身`; flower/pattern-on-garment queries are handled by a dedicated F27 rule.
