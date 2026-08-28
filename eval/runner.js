const { execFile } = require('child_process');
const fs = require('fs');
const path = require('path');
const {
  openclawRoot,
  getGatewayConfig,
  readWorkspacePrompt,
  readCases,
  readResponses,
  writeJson,
} = require('./config');

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function parseArgs(argv) {
  const args = {
    mode: 'quick',
    model: null,
    caseId: null,
    limit: null,
    force: false,
    delayMs: 500,
    timeoutSec: 180,
  };
  for (let i = 2; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--mode') args.mode = argv[++i];
    else if (arg === '--model') args.model = argv[++i];
    else if (arg === '--case') args.caseId = argv[++i];
    else if (arg === '--limit') args.limit = Number(argv[++i]);
    else if (arg === '--force') args.force = true;
    else if (arg === '--delay-ms') args.delayMs = Number(argv[++i]);
    else if (arg === '--timeout-sec') args.timeoutSec = Number(argv[++i]);
    else if (arg === '--help' || arg === '-h') {
      console.log(`Usage:
  node eval/runner.js [--mode quick|agent] [--model qwen/qwen3.5-plus] [--limit 10]
                      [--case TC-F01-001] [--force] [--delay-ms 500]
`);
      process.exit(0);
    }
  }
  if (!['quick', 'agent'].includes(args.mode)) throw new Error('--mode must be quick or agent');
  if (!args.model) args.model = args.mode === 'quick' ? 'openclaw' : 'qwen/qwen3.5-plus';
  return args;
}

async function callQuick(caseItem, model) {
  const { baseUrl, token } = getGatewayConfig();
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(`${baseUrl}/v1/chat/completions`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model,
      messages: [
        {
          role: 'system',
          content: `${readWorkspacePrompt()}\n\n请严格基于本工作区 v1_0_3 知识库口径回答。若当前可见信息不足，说明“当前知识库未明确说明”，不要猜测。`,
        },
        { role: 'user', content: caseItem.question },
      ],
      temperature: 0.2,
    }),
  });

  const text = await response.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {}
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${text.slice(0, 500)}`);
  }
  return json?.choices?.[0]?.message?.content || json?.result?.payloads?.[0]?.text || text;
}

function execFilePromise(file, args, options) {
  return new Promise((resolve, reject) => {
    execFile(file, args, options, (error, stdout, stderr) => {
      if (error) {
        error.stdout = stdout;
        error.stderr = stderr;
        reject(error);
      } else {
        resolve({ stdout, stderr });
      }
    });
  });
}

async function callAgent(caseItem, model, timeoutSec) {
  const sessionId = `eval-${caseItem.id.toLowerCase()}`;
  const { stdout } = await execFilePromise(
    'powershell.exe',
    [
      '-NoProfile',
      '-ExecutionPolicy',
      'Bypass',
      '-File',
      path.join(openclawRoot, 'openclaw.ps1'),
      'agent',
      '--session-id',
      sessionId,
      '--message',
      caseItem.question,
      '--model',
      model,
      '--json',
      '--timeout',
      String(timeoutSec),
    ],
    {
      cwd: openclawRoot,
      windowsHide: true,
      maxBuffer: 20 * 1024 * 1024,
      timeout: (timeoutSec + 60) * 1000,
    },
  );
  const start = stdout.indexOf('{');
  const json = JSON.parse(stdout.slice(start));
  const payload = json?.result?.payloads?.[0]?.text;
  if (!payload) throw new Error(`Agent returned no text: ${stdout.slice(0, 500)}`);
  return payload;
}

async function main() {
  const args = parseArgs(process.argv);
  const allCases = readCases();
  let cases = allCases;
  if (args.caseId) cases = cases.filter((item) => item.id === args.caseId);
  if (args.limit) cases = cases.slice(0, args.limit);
  if (!cases.length) throw new Error('No test cases selected');

  const responsesPath = path.join(__dirname, 'responses.json');
  if (!fs.existsSync(responsesPath)) writeJson('responses.json', []);
  const responses = readResponses();
  const existing = new Set(responses.map((item) => `${item.mode}:${item.id}`));

  for (const caseItem of cases) {
    const key = `${args.mode}:${caseItem.id}`;
    if (!args.force && existing.has(key)) {
      console.log(`skip ${key}`);
      continue;
    }
    console.log(`run ${key}`);
    const startedAt = new Date().toISOString();
    const started = Date.now();
    let responseText = '';
    let error = null;
    try {
      responseText =
        args.mode === 'agent'
          ? await callAgent(caseItem, args.model, args.timeoutSec)
          : await callQuick(caseItem, args.model);
    } catch (err) {
      error = String(err.message || err);
    }
    responses.push({
      id: caseItem.id,
      mode: args.mode,
      model: args.model,
      question: caseItem.question,
      response: responseText,
      error,
      startedAt,
      durationMs: Date.now() - started,
    });
    writeJson('responses.json', responses);
    await sleep(args.delayMs);
  }
}

main().catch((error) => {
  console.error(error.message || error);
  process.exit(1);
});
