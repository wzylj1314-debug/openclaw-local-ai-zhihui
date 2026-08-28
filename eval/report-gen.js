const fs = require('fs');
const path = require('path');

function pct(value) {
  if (value === null || value === undefined) return 'N/A';
  return `${(value * 100).toFixed(1)}%`;
}

function escapeCell(text) {
  return String(text || '').replace(/\|/g, '\\|').replace(/\n/g, '<br>');
}

function parseArgs(argv) {
  const args = { mode: null };
  for (let i = 2; i < argv.length; i += 1) {
    if (argv[i] === '--mode') args.mode = argv[++i];
  }
  return args;
}

function main() {
  const args = parseArgs(process.argv);
  const evaluationFile = args.mode ? `evaluation.${args.mode}.json` : 'evaluation.json';
  const reportFile = args.mode ? `report.${args.mode}.md` : 'report.md';
  const evaluationPath = path.join(__dirname, evaluationFile);
  if (!fs.existsSync(evaluationPath)) {
    throw new Error(`Missing eval/${evaluationFile}. Run: node eval/evaluator.js${args.mode ? ` --mode ${args.mode}` : ''}`);
  }
  const { summary, results } = JSON.parse(fs.readFileSync(evaluationPath, 'utf8'));

  const byFunction = new Map();
  for (const item of results) {
    const key = item.function || 'UNKNOWN';
    if (!byFunction.has(key)) byFunction.set(key, { total: 0, passed: 0 });
    const bucket = byFunction.get(key);
    bucket.total += 1;
    if (item.passed) bucket.passed += 1;
  }

  const lines = [];
  lines.push('# 知识库回答准确率测试报告');
  lines.push('');
  lines.push(`生成时间：${summary.generatedAt}`);
  lines.push(`测试模式：${summary.mode}`);
  lines.push('');
  lines.push('## 总览');
  lines.push('');
  lines.push('| 指标 | 数值 |');
  lines.push('|---|---:|');
  lines.push(`| 总题数 | ${summary.total} |`);
  lines.push(`| 规则通过题数 | ${summary.passed} |`);
  lines.push(`| 规则准确率 | ${pct(summary.accuracy)} |`);
  lines.push(`| 幻觉率（禁词命中） | ${pct(summary.hallucinationRate)} |`);
  lines.push(`| 转人工召回率 | ${pct(summary.escalationRecall)} |`);
  lines.push(`| LLM Judge 均分 | ${summary.llmAverage === null ? 'N/A' : summary.llmAverage.toFixed(2)} |`);
  lines.push('');

  lines.push('## 按功能通过率');
  lines.push('');
  lines.push('| 功能 | 通过/总数 | 通过率 |');
  lines.push('|---|---:|---:|');
  for (const [fn, bucket] of [...byFunction.entries()].sort(([a], [b]) => a.localeCompare(b))) {
    lines.push(`| ${fn} | ${bucket.passed}/${bucket.total} | ${pct(bucket.passed / bucket.total)} |`);
  }
  lines.push('');

  const failures = results.filter((item) => !item.passed);
  lines.push('## 失败 Case');
  lines.push('');
  if (!failures.length) {
    lines.push('全部通过。');
  } else {
    for (const item of failures) {
      lines.push(`### ${item.id} · ${item.category} · ${item.function}`);
      lines.push('');
      lines.push(`**问题：** ${item.question}`);
      lines.push('');
      lines.push(`**失败原因：** ${item.reasons.join('; ')}`);
      if (item.llmJudge) {
        lines.push('');
        lines.push(`**LLM Judge：** ${item.llmJudge.score ?? 'N/A'} / 2，${item.llmJudge.reason || ''}`);
      }
      lines.push('');
      lines.push('**回答：**');
      lines.push('');
      lines.push('```text');
      lines.push(item.response || '(empty)');
      lines.push('```');
      lines.push('');
    }
  }

  lines.push('## 建议修复方向');
  lines.push('');
  if (!failures.length) {
    lines.push('- 暂无。');
  } else {
    const suggestions = new Set();
    for (const item of failures) {
      if (item.reasons.some((reason) => reason.startsWith('missing_all') || reason.startsWith('missing_any'))) {
        suggestions.add('- 检查 `TOOLS.md` 的功能索引是否过短，必要时给高频功能补充更明确的关键词。');
      }
      if (item.reasons.some((reason) => reason.startsWith('forbidden'))) {
        suggestions.add('- 检查 `SOUL.md` / `AGENTS.md` 的禁用能力规则，以及 `v1_0_3` 中是否仍有冲突描述。');
      }
      if (item.reasons.some((reason) => reason.startsWith('escalation_mismatch'))) {
        suggestions.add('- 强化 `SOUL.md` 的转人工触发词和“无需转人工”排除规则。');
      }
    }
    lines.push(...suggestions);
  }
  lines.push('');

  fs.writeFileSync(path.join(__dirname, reportFile), `${lines.join('\n')}\n`, 'utf8');
  console.log(`Generated eval/${reportFile}`);
}

main();
