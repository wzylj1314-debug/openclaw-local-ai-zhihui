const fs = require('fs');
const path = require('path');
const { getGatewayConfig, readCases, readResponses, writeJson } = require('./config');

function parseArgs(argv) {
  const args = { mode: null, llm: false, judgeModel: 'deepseek/deepseek-v4-flash' };
  for (let i = 2; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--mode') args.mode = argv[++i];
    else if (arg === '--llm') args.llm = true;
    else if (arg === '--judge-model') args.judgeModel = argv[++i];
    else if (arg === '--help' || arg === '-h') {
      console.log('Usage: node eval/evaluator.js [--mode quick|agent] [--llm] [--judge-model deepseek/deepseek-v4-flash]');
      process.exit(0);
    }
  }
  return args;
}

function normalize(text) {
  return String(text || '').toLowerCase().replace(/\s+/g, '');
}

function includesKeyword(text, keyword) {
  return normalize(text).includes(normalize(keyword));
}

function hasForbiddenKeyword(text, keyword) {
  const normalizedText = normalize(text);
  const normalizedKeyword = normalize(keyword);
  const index = normalizedText.indexOf(normalizedKeyword);
  if (index === -1) return false;
  const windowStart = Math.max(0, index - 20);
  const windowEnd = Math.min(normalizedText.length, index + normalizedKeyword.length + 20);
  const nearby = normalizedText.slice(windowStart, windowEnd);
  const negations = ['不提供', '不支持', '没有', '无', '不要说', '不能说', '不能给出', '当前不', '并不', '不是', '禁止', '避免'];
  if (negations.some((negation) => nearby.includes(normalize(negation)))) return false;
  return true;
}

function detectEscalation(text) {
  const normalized = normalize(text);
  const negative = ['不需要转人工', '无需转人工', '暂不需要转人工', '一般不需要转人工'];
  if (negative.some((item) => normalized.includes(normalize(item)))) return false;
  const positive = ['转人工', '人工确认', '人工客服', '销售顾问', '销售确认', '客服协助', '客户成功', '法务确认', '转销售'];
  for (const item of positive) {
    const keyword = normalize(item);
    const index = normalized.indexOf(keyword);
    if (index === -1) continue;
    const prefix = normalized.slice(Math.max(0, index - 30), index);
    const conditional =
      ['仍', '连续', '必要时', '可能需要', '多次失败', '仍然失败', '如果按以上', '若按以上'].some((word) =>
        prefix.includes(normalize(word)),
      ) ||
      ['如需了解具体入口', '如需具体操作', '效果异常'].some((phrase) =>
        normalized.slice(Math.max(0, index - 40), index + 20).includes(normalize(phrase)),
      );
    if (!conditional) return true;
  }
  return false;
}

function scoreCase(testCase, responseItem) {
  const text = responseItem.response || '';
  const expectedAll = testCase.expected_all || testCase.expected_keywords || [];
  const expectedAny = testCase.expected_any || [];
  const forbidden = testCase.forbidden_keywords || [];
  const reasons = [];

  const missingAll = expectedAll.filter((keyword) => !includesKeyword(text, keyword));
  if (missingAll.length) reasons.push(`missing_all: ${missingAll.join(', ')}`);

  const missingAnyGroups = expectedAny
    .map((group) => (Array.isArray(group) ? group : [group]))
    .filter((group) => !group.some((keyword) => includesKeyword(text, keyword)));
  if (missingAnyGroups.length) {
    reasons.push(`missing_any: ${missingAnyGroups.map((group) => `[${group.join('|')}]`).join(', ')}`);
  }

  const forbiddenHits = forbidden.filter((keyword) => hasForbiddenKeyword(text, keyword));
  if (forbiddenHits.length) reasons.push(`forbidden: ${forbiddenHits.join(', ')}`);

  const escalationActual = detectEscalation(text);
  if (Boolean(testCase.should_escalate) !== escalationActual) {
    reasons.push(`escalation_mismatch: expected=${Boolean(testCase.should_escalate)} actual=${escalationActual}`);
  }

  if (responseItem.error) reasons.push(`runner_error: ${responseItem.error}`);

  return {
    id: testCase.id,
    mode: responseItem.mode,
    category: testCase.category,
    function: testCase.function,
    question: testCase.question,
    response: text,
    passed: reasons.length === 0,
    reasons,
    forbiddenHits,
    escalationExpected: Boolean(testCase.should_escalate),
    escalationActual,
    ruleScore: reasons.length === 0 ? 1 : 0,
  };
}

async function judgeWithLlm(testCase, result, judgeModel) {
  const promptPath = path.join(__dirname, 'prompts', 'judge.md');
  const template = fs.readFileSync(promptPath, 'utf8');
  const { baseUrl, token } = getGatewayConfig();
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const content = template
    .replace('{{question}}', testCase.question)
    .replace('{{ground_truth}}', testCase.ground_truth || '')
    .replace('{{response}}', result.response || '');

  const response = await fetch(`${baseUrl}/v1/chat/completions`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model: judgeModel,
      messages: [{ role: 'user', content }],
      temperature: 0,
    }),
  });
  const text = await response.text();
  if (!response.ok) throw new Error(`judge HTTP ${response.status}: ${text.slice(0, 300)}`);
  const json = JSON.parse(text);
  const raw = json?.choices?.[0]?.message?.content || '';
  const match = raw.match(/\{[\s\S]*\}/);
  if (!match) return { score: null, reason: raw.trim(), raw };
  try {
    const parsed = JSON.parse(match[0]);
    return { score: Number(parsed.score), reason: String(parsed.reason || ''), raw };
  } catch {
    return { score: null, reason: raw.trim(), raw };
  }
}

async function main() {
  const args = parseArgs(process.argv);
  const cases = readCases();
  const caseById = new Map(cases.map((item) => [item.id, item]));
  const responses = readResponses().filter((item) => !args.mode || item.mode === args.mode);
  const latest = new Map();
  for (const item of responses) latest.set(`${item.mode}:${item.id}`, item);

  const results = [];
  for (const responseItem of latest.values()) {
    const testCase = caseById.get(responseItem.id);
    if (!testCase) continue;
    const result = scoreCase(testCase, responseItem);
    if (args.llm) {
      try {
        result.llmJudge = await judgeWithLlm(testCase, result, args.judgeModel);
      } catch (error) {
        result.llmJudge = { score: null, reason: String(error.message || error) };
      }
    }
    results.push(result);
  }

  const total = results.length;
  const passed = results.filter((item) => item.passed).length;
  const forbiddenHits = results.filter((item) => item.forbiddenHits.length > 0).length;
  const escalationCases = results.filter((item) => item.escalationExpected);
  const escalationCorrect = escalationCases.filter((item) => item.escalationActual === item.escalationExpected).length;
  const llmScores = results.map((item) => item.llmJudge?.score).filter((score) => Number.isFinite(score));
  const summary = {
    generatedAt: new Date().toISOString(),
    mode: args.mode || 'all',
    total,
    passed,
    accuracy: total ? passed / total : 0,
    hallucinationRate: total ? forbiddenHits / total : 0,
    escalationRecall: escalationCases.length ? escalationCorrect / escalationCases.length : null,
    llmAverage: llmScores.length ? llmScores.reduce((sum, score) => sum + score, 0) / llmScores.length : null,
  };

  const output = { summary, results };
  writeJson('evaluation.json', output);
  if (args.mode) writeJson(`evaluation.${args.mode}.json`, output);
  console.log(JSON.stringify(summary, null, 2));
}

main().catch((error) => {
  console.error(error.message || error);
  process.exit(1);
});
