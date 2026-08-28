const fs = require('fs');
const path = require('path');

const repoRoot = path.resolve(__dirname, '..');
const openclawRoot = path.join(repoRoot, 'openclaw-local');
const stateDir = path.join(openclawRoot, 'state');
const workspaceDir = path.join(stateDir, 'workspace');
const configPath = path.join(stateDir, 'openclaw.json');

function readJson(filePath, fallback = null) {
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8').replace(/^\uFEFF/, ''));
  } catch (error) {
    if (fallback !== null) return fallback;
    throw error;
  }
}

function readOpenClawConfig() {
  return readJson(configPath);
}

function getGatewayConfig() {
  const cfg = readOpenClawConfig();
  const port = Number(cfg.gateway?.port || 18789);
  const token = String(cfg.gateway?.auth?.token || process.env.OPENCLAW_GATEWAY_TOKEN || '').trim();
  const baseUrl = `http://127.0.0.1:${port}`;
  return { port, token, baseUrl };
}

function readWorkspacePrompt() {
  const files = ['AGENTS.md', 'IDENTITY.md', 'SOUL.md', 'TOOLS.md'];
  return files
    .map((file) => {
      const filePath = path.join(workspaceDir, file);
      return `# ${file}\n\n${fs.readFileSync(filePath, 'utf8').trim()}`;
    })
    .join('\n\n---\n\n');
}

function readCases() {
  return readJson(path.join(__dirname, 'test-cases.json'), []);
}

function readResponses() {
  return readJson(path.join(__dirname, 'responses.json'), []);
}

function writeJson(fileName, value) {
  fs.writeFileSync(path.join(__dirname, fileName), `${JSON.stringify(value, null, 2)}\n`, 'utf8');
}

module.exports = {
  repoRoot,
  openclawRoot,
  stateDir,
  workspaceDir,
  configPath,
  getGatewayConfig,
  readWorkspacePrompt,
  readCases,
  readResponses,
  writeJson,
};
