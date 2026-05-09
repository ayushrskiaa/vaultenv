import { appendFileSync, readFileSync, existsSync } from 'fs';
import { join } from 'path';
import { homedir } from 'os';

const AUDIT_FILE = join(homedir(), '.secure-vault', 'audit.log');

export function log(entry) {
  const record = JSON.stringify({
    timestamp: new Date().toISOString(),
    ...entry,
  });
  appendFileSync(AUDIT_FILE, record + '\n', 'utf8');
}

export function readLog(tail = 0) {
  if (!existsSync(AUDIT_FILE)) return [];

  const lines = readFileSync(AUDIT_FILE, 'utf8')
    .split('\n')
    .filter(Boolean)
    .map((line) => {
      try { return JSON.parse(line); } catch { return null; }
    })
    .filter(Boolean);

  return tail > 0 ? lines.slice(-tail) : lines;
}

export function formatLogEntry(entry) {
  const time = new Date(entry.timestamp).toLocaleString();
  const action = entry.action.padEnd(16);
  const detail = buildDetail(entry);
  return `${time}  ${action}  ${detail}`;
}

function buildDetail(entry) {
  switch (entry.action) {
    case 'vault_init':    return 'vault created';
    case 'secret_set':    return `key: ${entry.key}`;
    case 'secret_delete': return `key: ${entry.key}`;
    case 'secret_rotate': return `key: ${entry.key}`;
    case 'vault_run':     return `command: ${entry.command}  (${entry.secretCount} secrets injected)`;
    case 'vault_lock':    return `trigger: ${entry.trigger}`;
    case 'vault_populate':return `registered: ${entry.registered}  skipped: ${entry.skipped}`;
    default:              return JSON.stringify(entry);
  }
}
