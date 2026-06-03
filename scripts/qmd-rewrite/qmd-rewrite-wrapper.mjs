#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const REAL_QMD = process.env.QMD_REAL_BIN || 'C:\\Users\\wuzeyang\\AppData\\Roaming\\npm\\qmd.cmd';
const REWRITE_COMMANDS = new Set(['search', 'query', 'vsearch']);
const here = dirname(fileURLToPath(import.meta.url));
const tablePath = join(here, 'qmd-rewrite-table.json');
const argv = process.argv.slice(2);

function run(args) {
  const result = spawnSync(REAL_QMD, args, {
    stdio: 'inherit',
    env: process.env,
    shell: true
  });
  process.exit(result.status ?? 0);
}

function findQueryIndex(args) {
  const sub = args[0];
  if (!REWRITE_COMMANDS.has(sub)) return -1;

  for (let i = 1; i < args.length; i++) {
    if (!args[i] || args[i].startsWith('-')) continue;
    return i;
  }
  return -1;
}

function loadTable() {
  const parsed = JSON.parse(readFileSync(tablePath, 'utf8'));
  if (!parsed || !Array.isArray(parsed.rules)) {
    throw new Error('rewrite table must contain a rules array');
  }
  return parsed;
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function rewriteQuery(query, table) {
  const cap = Number.isFinite(table.maxAppendTerms) ? table.maxAppendTerms : 6;
  const canonical = [];
  const additions = [];
  let baseQuery = query;

  for (const rule of table.rules) {
    if (!Array.isArray(rule.match) || !Array.isArray(rule.append)) continue;
    if (!rule.match.some((term) => typeof term === 'string' && term && query.includes(term))) continue;

    if (Array.isArray(rule.drop)) {
      for (const term of rule.drop) {
        if (typeof term !== 'string' || !term) continue;
        baseQuery = baseQuery.replace(new RegExp(escapeRegExp(term), 'g'), ' ');
      }
    }

    if (Array.isArray(rule.canonical)) {
      for (const term of rule.canonical) {
        if (typeof term !== 'string' || !term) continue;
        if (canonical.includes(term)) continue;
        canonical.push(term);
      }
    }

    for (const term of rule.append) {
      if (typeof term !== 'string' || !term) continue;
      if (query.includes(term) || additions.includes(term)) continue;
      additions.push(term);
    }
  }

  baseQuery = baseQuery.replace(/\s+/g, ' ').trim();
  const finalAdditions = additions.slice(0, Math.max(0, cap));
  const baseTerms = baseQuery ? [baseQuery] : canonical;
  const parts = [...baseTerms];
  for (const term of canonical) {
    if (parts.some((part) => part.includes(term)) || parts.includes(term)) continue;
    parts.push(term);
  }
  for (const term of finalAdditions) {
    if (parts.some((part) => part.includes(term)) || parts.includes(term)) continue;
    parts.push(term);
  }
  return parts.join(' ');
}

try {
  const queryIndex = findQueryIndex(argv);
  if (queryIndex === -1) run(argv);

  let table;
  try {
    table = loadTable();
  } catch (error) {
    console.error('[qmd-wrapper] table load failed, passthrough:', error.message);
    run(argv);
  }

  const originalQuery = argv[queryIndex];
  const rewrittenQuery = rewriteQuery(originalQuery, table);
  const out = argv.slice();
  out[queryIndex] = rewrittenQuery;

  if (process.env.QMD_WRAPPER_DEBUG === '1') {
    console.error('[qmd-wrapper]', originalQuery, '->', rewrittenQuery);
  }

  run(out);
} catch (error) {
  console.error('[qmd-wrapper] error, passthrough:', error.message);
  run(argv);
}
